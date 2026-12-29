import type { PracticeMode } from "@english.now/api/services/vocabulary-drills";
import {
	loadVocabularyPages,
	selectPracticeCards,
} from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { Button } from "@/components/ui/button";
import {
	ArrowDownAZIcon,
	BookmarkIcon,
	CalendarClockIcon,
	CalendarPlusIcon,
	CompassIcon,
	ListFilterIcon,
	PlusIcon,
	RotateCcwIcon,
	SearchIcon,
	TargetIcon,
	XIcon,
} from "@/components/ui/icons";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import AddVocabularyDialog, {
	type SavedVocabulary,
} from "@/components/vocabulary/add-vocabulary-dialog";
import CardPreviewDialog from "@/components/vocabulary/card-preview";
import EditPhraseDialog, {
	type EditPhraseTarget,
	type EditPhraseValues,
} from "@/components/vocabulary/edit-phrase-dialog";
import EditWordDialog, {
	type EditWordTarget,
	type EditWordValues,
} from "@/components/vocabulary/edit-word-dialog";
import LexiconItemRow, {
	formatReviewTimeLabel,
	LexiconListSkeleton,
} from "@/components/vocabulary/lexicon-item-row";
import { VocabularyStatusIcon } from "@/components/vocabulary/mastery-indicator";
import PracticeSession, {
	type PracticeCard,
} from "@/components/vocabulary/practice-session";
import ReviewDeckCard, {
	ReviewDeckSkeleton,
} from "@/components/vocabulary/review-deck-card";
import {
	getNextUpcomingReviewAt,
	isReviewDue,
	itemToFlashcard,
	normalizeMastery,
	sortVocabItems,
	toIsoString,
	type VocabFilter,
	type VocabItem,
	type VocabPhraseItem,
	type VocabSort,
	type VocabTab,
	type VocabWordItem,
} from "@/components/vocabulary/types";
import { useVocabularyAudio } from "@/components/vocabulary/use-vocabulary-audio";
import {
	LexiconFilteredEmpty,
	VocabularyOnboardingEmpty,
} from "@/components/vocabulary/vocabulary-empty-state";
import { cn } from "@/lib/utils";
import { useTRPC, useTRPCClient } from "@/utils/trpc";

const VocabularyExplore = lazy(
	() => import("@/components/vocabulary/vocabulary-explore"),
);
const VALID_TABS: readonly VocabTab[] = ["all", "words", "phrases", "explore"];

export const Route = createFileRoute("/_dashboard/vocabulary")({
	component: VocabularyPage,
	validateSearch: (search: Record<string, unknown>): { tab?: VocabTab } => {
		const tab = search.tab;
		if (
			typeof tab === "string" &&
			VALID_TABS.includes(tab as VocabTab) &&
			tab !== "all"
		) {
			return { tab: tab as VocabTab };
		}
		return {};
	},
});

const FILTER_OPTIONS: readonly VocabFilter[] = [
	"all",
	"due",
	"new",
	"learning",
	"reviewing",
	"mastered",
];

const SORT_OPTIONS = [
	{ value: "due", icon: CalendarClockIcon },
	{ value: "recent", icon: CalendarPlusIcon },
	{ value: "alpha", icon: ArrowDownAZIcon },
	{ value: "weakest", icon: TargetIcon },
] as const;

function VocabularyPage() {
	const trpc = useTRPC();
	const trpcClient = useTRPCClient();
	const posthog = usePostHog();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { t } = useTranslation("app");
	const { tab } = Route.useSearch();

	const activeTab: VocabTab = tab ?? "all";
	const exploring = activeTab === "explore";

	// Lexicon state
	const [searchQuery, setSearchQuery] = useState("");
	const [listLimit, setListLimit] = useState(50);
	const [statusFilter, setStatusFilter] = useState<VocabFilter>("all");
	const [sortBy, setSortBy] = useState<VocabSort>("due");

	// Card preview: the key outlives closing, so the card can animate out.
	const [previewOpen, setPreviewOpen] = useState(false);
	const [previewKey, setPreviewKey] = useState<string | null>(null);
	const previewTrigger = useRef<HTMLElement | null>(null);

	// Add / Edit dialogs
	const [addOpen, setAddOpen] = useState(false);
	const [addText, setAddText] = useState("");
	const [editWordTarget, setEditWordTarget] = useState<
		(EditWordTarget & { userWordId: string }) | null
	>(null);
	const [editPhraseTarget, setEditPhraseTarget] = useState<
		(EditPhraseTarget & { userPhraseId: string }) | null
	>(null);

	const practiceTrigger = useRef<HTMLElement | null>(null);
	const [sessionState, setSessionState] = useState<{
		cards: PracticeCard[];
		mode: PracticeMode;
		retry: boolean;
		practiceOnly: boolean;
		key: number;
		kinds: Array<"word" | "phrase">;
	} | null>(null);

	useEffect(() => {
		if (sessionState) return;
		practiceTrigger.current?.focus({ preventScroll: true });
		practiceTrigger.current = null;
	}, [sessionState]);

	const audio = useVocabularyAudio();

	// Queries
	const wordsQuery = useQuery({
		queryKey: [...trpc.vocabulary.getWords.queryKey(), "library"],
		queryFn: ({ signal }) =>
			loadVocabularyPages(
				(input) => trpcClient.vocabulary.getWords.query(input, { signal }),
				200,
			),
	});
	const phrasesQuery = useQuery({
		queryKey: [...trpc.vocabulary.getPhrases.queryKey(), "library"],
		queryFn: ({ signal }) =>
			loadVocabularyPages(
				(input) => trpcClient.vocabulary.getPhrases.query(input, { signal }),
				100,
			),
	});

	const isLoading = wordsQuery.isLoading || phrasesQuery.isLoading;
	const hasError = wordsQuery.isError || phrasesQuery.isError;

	// Normalize server rows into unified VocabItem objects
	const wordItems = useMemo<VocabWordItem[]>(() => {
		return (wordsQuery.data ?? []).map((w) => ({
			kind: "word",
			id: w.userWordId,
			primaryText: w.lemma,
			translation: w.translation,
			definition: w.definition,
			exampleSentence: w.exampleSentence,
			partOfSpeech: w.partOfSpeech,
			ipa: w.ipa,
			audioUrl: w.audioUrl,
			level: w.level,
			mastery: normalizeMastery(w.mastery),
			source: w.source,
			repetition: w.repetition,
			intervalDays: w.intervalDays,
			easeFactor: w.easeFactor,
			lapses: w.lapses,
			lastReviewedAt: toIsoString(w.lastReviewedAt),
			nextReviewAt: toIsoString(w.nextReviewAt),
			addedAt: toIsoString(w.addedAt),
			isDue: w.isDue,
			customPartOfSpeech: w.customPartOfSpeech,
			customDefinition: w.customDefinition,
			customExampleSentence: w.customExampleSentence,
			customTranslation: w.customTranslation,
		}));
	}, [wordsQuery.data]);

	const phraseItems = useMemo<VocabPhraseItem[]>(() => {
		return (phrasesQuery.data ?? []).map((p) => ({
			kind: "phrase",
			id: p.userPhraseId,
			primaryText: p.text,
			translation: p.translation,
			meaning: p.meaning,
			exampleUsage: p.exampleUsage,
			ipa: p.ipa,
			audioUrl: p.audioUrl,
			level: p.level,
			mastery: normalizeMastery(p.mastery),
			source: p.source,
			repetition: p.repetition,
			intervalDays: p.intervalDays,
			easeFactor: p.easeFactor,
			lapses: p.lapses,
			lastReviewedAt: toIsoString(p.lastReviewedAt),
			nextReviewAt: toIsoString(p.nextReviewAt),
			addedAt: toIsoString(p.addedAt),
			isDue: p.isDue,
			customMeaning: p.customMeaning,
			customExampleUsage: p.customExampleUsage,
			customTranslation: p.customTranslation,
		}));
	}, [phrasesQuery.data]);

	const allItems = useMemo<VocabItem[]>(
		() => [...wordItems, ...phraseItems],
		[wordItems, phraseItems],
	);

	// Watch the full library so an item can enter a filtered list when it comes due.
	const nextUpcomingIso = useMemo(
		() => getNextUpcomingReviewAt(allItems),
		[allItems],
	);
	const masteredCount = useMemo(
		() => allItems.filter((item) => item.mastery === "mastered").length,
		[allItems],
	);

	useEffect(() => {
		if (!nextUpcomingIso) return;
		const delay = new Date(nextUpcomingIso).getTime() - Date.now();
		if (delay > 2_147_000_000) return;
		const timer = window.setTimeout(
			() =>
				void queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.pathKey(),
				}),
			Math.max(delay, 0) + 500,
		);
		return () => window.clearTimeout(timer);
	}, [nextUpcomingIso, queryClient, trpc]);

	// Items scoped by active tab
	const tabItems = useMemo<VocabItem[]>(() => {
		if (activeTab === "words") return wordItems;
		if (activeTab === "phrases") return phraseItems;
		return allItems;
	}, [activeTab, allItems, wordItems, phraseItems]);

	// Counts for the status filter inside the active tab
	const filterCounts = useMemo(() => {
		const counts: Record<VocabFilter, number> = {
			all: tabItems.length,
			due: 0,
			new: 0,
			learning: 0,
			reviewing: 0,
			mastered: 0,
		};
		for (const item of tabItems) {
			counts[item.mastery] += 1;
			if (isReviewDue(item)) counts.due += 1;
		}
		return counts;
	}, [tabItems]);

	// Filtered & sorted list for display
	const visibleItems = useMemo(() => {
		const normalizedQuery = searchQuery.trim().toLowerCase();

		const filtered = tabItems.filter((item) => {
			if (statusFilter === "due") {
				if (!isReviewDue(item)) return false;
			} else if (statusFilter !== "all" && item.mastery !== statusFilter) {
				return false;
			}

			if (!normalizedQuery) return true;

			const haystacks =
				item.kind === "word"
					? [
							item.primaryText,
							item.translation,
							item.definition,
							item.exampleSentence,
							item.ipa,
							item.partOfSpeech,
							item.level,
						]
					: [
							item.primaryText,
							item.translation,
							item.meaning,
							item.exampleUsage,
							item.level,
						];

			return haystacks.some(
				(field) => field?.toLowerCase().includes(normalizedQuery) ?? false,
			);
		});

		return sortVocabItems(filtered, sortBy);
	}, [tabItems, statusFilter, searchQuery, sortBy]);

	const nextUpcomingLabel = useMemo(
		() =>
			formatReviewTimeLabel(t, getNextUpcomingReviewAt(visibleItems), false),
		[visibleItems, t],
	);

	// Mutations
	const updateWordMutation = useMutation(
		trpc.vocabulary.updateWord.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getWords.queryKey(),
				});
				setEditWordTarget(null);
				toast.success(t("vocabulary.edit.wordUpdated"));
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	const updatePhraseMutation = useMutation(
		trpc.vocabulary.updatePhrase.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getPhrases.queryKey(),
				});
				setEditPhraseTarget(null);
				toast.success(t("vocabulary.edit.phraseUpdated"));
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	const removeWordMutation = useMutation(
		trpc.vocabulary.removeWord.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getWords.queryKey(),
				});
				toast.success(t("vocabulary.itemRow.removed"));
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	const removePhraseMutation = useMutation(
		trpc.vocabulary.removePhrase.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getPhrases.queryKey(),
				});
				toast.success(t("vocabulary.itemRow.removed"));
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	// Handlers
	const handleTabChange = (nextTab: VocabTab) => {
		audio.stop();
		navigate({
			to: "/vocabulary",
			search: nextTab === "all" ? {} : { tab: nextTab },
			replace: !exploring && nextTab !== "explore",
		});
	};

	const openAddDialog = (initialText = "") => {
		setAddText(initialText);
		setAddOpen(true);
	};

	const handleAddSaved = ({ status, kind, text }: SavedVocabulary) => {
		setAddOpen(false);
		if (status === "already_saved") {
			handleTabChange("all");
			setStatusFilter("all");
			setSearchQuery(text);
			return;
		}
		// Make sure the new card is visible in the list.
		setSearchQuery("");
		if (activeTab === (kind === "word" ? "phrases" : "words")) {
			handleTabChange("all");
		}
		if (statusFilter !== "new" && statusFilter !== "due") {
			setStatusFilter("all");
		}
	};

	function launchSession(
		cards: PracticeCard[],
		mode: PracticeMode,
		retry = false,
	) {
		if (!cards.length) return;
		audio.stop();
		const practiceOnly = retry || cards.every((card) => !card.isDue);
		const kinds = Array.from(new Set(cards.map((card) => card.type)));
		posthog.capture("vocabulary_practice_started", {
			card_count: cards.length,
			practice_only: practiceOnly,
			mode,
			retry,
			focus: kinds.map((k) => (k === "word" ? "words" : "phrases")),
		});
		setSessionState((prev) => ({
			cards,
			mode,
			retry,
			practiceOnly,
			key: (prev?.key ?? 0) + 1,
			kinds,
		}));
	}

	function startPractice(items: VocabItem[], mode: PracticeMode = "mixed") {
		// A menu item or preview button disappears when the session opens.
		// Return keyboard users to its trigger, including after a retry.
		const active = document.activeElement;
		const popup = active?.closest('[role="menu"], [role="dialog"]');
		practiceTrigger.current = popup?.id
			? document.querySelector<HTMLElement>(
					`button[aria-controls="${CSS.escape(popup.id)}"]`,
				)
			: active instanceof HTMLElement
				? active
				: null;
		launchSession(selectPracticeCards(items).map(itemToFlashcard), mode);
	}

	function openEditor(item: VocabItem) {
		if (item.kind === "word") {
			setEditWordTarget({
				userWordId: item.id,
				lemma: item.primaryText,
				partOfSpeech: item.partOfSpeech,
				definition: item.definition,
				exampleSentence: item.exampleSentence,
				translation: item.translation,
				customPartOfSpeech: item.customPartOfSpeech,
				customDefinition: item.customDefinition,
				customExampleSentence: item.customExampleSentence,
				customTranslation: item.customTranslation,
			});
		} else {
			setEditPhraseTarget({
				userPhraseId: item.id,
				text: item.primaryText,
				meaning: item.meaning,
				exampleUsage: item.exampleUsage,
				translation: item.translation,
				customMeaning: item.customMeaning,
				customExampleUsage: item.customExampleUsage,
				customTranslation: item.customTranslation,
			});
		}
	}

	const handleSaveEditWord = (values: EditWordValues) => {
		if (!editWordTarget) return;
		if (Object.keys(values).length === 0) {
			setEditWordTarget(null);
			return;
		}
		updateWordMutation.mutate({
			userWordId: editWordTarget.userWordId,
			...values,
		});
	};

	const handleSaveEditPhrase = (values: EditPhraseValues) => {
		if (!editPhraseTarget) return;
		if (Object.keys(values).length === 0) {
			setEditPhraseTarget(null);
			return;
		}
		updatePhraseMutation.mutate({
			userPhraseId: editPhraseTarget.userPhraseId,
			...values,
		});
	};

	const hasActiveFilters =
		searchQuery.trim().length > 0 || statusFilter !== "all";

	const resetFilters = () => {
		setSearchQuery("");
		setStatusFilter("all");
	};

	return (
		<>
			<div className="container relative z-10 mx-auto max-w-2xl px-4 pt-4 pb-16 md:pt-6">
				<header className="@container mb-3 flex items-center justify-between gap-4">
					<h1 className="wrap-anywhere font-geist-serif font-normal text-3xl leading-[1.1] tracking-[-0.03em] sm:text-4xl">
						{t("vocabulary.title")}
					</h1>

					<Button
						size="icon"
						variant="outline"
						className="@max-xs:size-10 @max-xs:p-0"
						aria-label={t("vocabulary.addButton")}
						onClick={() => openAddDialog()}
					>
						<PlusIcon className="size-4" />
						{/* <span className="@max-xs:sr-only">{t("vocabulary.addButton")}</span> */}
					</Button>
				</header>

				<nav
					aria-label={t("vocabulary.title")}
					className={cn("mb-5 flex gap-4 border-b sm:gap-6", RULE)}
				>
					{(
						[
							{
								id: "all",
								icon: BookmarkIcon,
								label: t("vocabulary.explore.library"),
							},
							{
								id: "explore",
								icon: CompassIcon,
								label: t("vocabulary.explore.title"),
							},
						] as const
					).map(({ id, icon: Icon, label }) => {
						const selected = exploring === (id === "explore");
						return (
							<button
								key={id}
								type="button"
								aria-pressed={selected}
								onClick={() => {
									if (!selected) handleTabChange(id);
								}}
								className={cn(
									"-mb-px flex min-h-11 cursor-pointer items-center gap-2 border-b-2 px-1 py-2 font-medium text-sm outline-none focus-visible:ring-2 focus-visible:ring-cobalt sm:px-2 sm:text-[15px]",
									selected
										? "border-cobalt text-cobalt"
										: "border-transparent text-[#5B6478] hover:text-ink",
								)}
							>
								<Icon
									variant={selected ? "filled" : "outlined"}
									aria-hidden
									className="size-[18px] shrink-0"
								/>
								{label}
							</button>
						);
					})}
				</nav>

				{hasError ? (
					<Panel className="p-6 text-center sm:p-8">
						<p className="font-semibold text-base">
							{t("vocabulary.errorTitle")}
						</p>
						<p className="mx-auto mt-1.5 max-w-[40ch] text-sm leading-relaxed">
							{t("vocabulary.errorBody")}
						</p>
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								void wordsQuery.refetch();
								void phrasesQuery.refetch();
							}}
							className="mt-5 cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium hover:bg-[#F5F7FA]"
						>
							<RotateCcwIcon className="size-4 text-[#5B6478]" />
							{t("vocabulary.retry")}
						</Button>
					</Panel>
				) : exploring ? (
					<Suspense fallback={<ExploreSkeleton />}>
						{isLoading ? (
							<ExploreSkeleton />
						) : (
							<VocabularyExplore items={allItems} onPractice={startPractice} />
						)}
					</Suspense>
				) : isLoading ? (
					<div className="flex flex-col gap-5">
						<ReviewDeckSkeleton />
						<Panel className="overflow-hidden">
							<div className="flex items-center justify-between gap-3 px-4 py-3">
								<div className="flex items-center gap-1.5">
									<div className="h-8 w-14 animate-pulse rounded-lg bg-[#F5F7FA]" />
									<div className="h-8 w-18 animate-pulse rounded-lg bg-[#F5F7FA]" />
									<div className="h-8 w-20 animate-pulse rounded-lg bg-[#F5F7FA]" />
								</div>
								<div className="h-8 w-24 animate-pulse rounded-lg bg-[#F5F7FA]" />
							</div>
							<LexiconListSkeleton count={6} />
						</Panel>
					</div>
				) : allItems.length === 0 ? (
					<VocabularyOnboardingEmpty onAdd={() => openAddDialog()} />
				) : (
					<div className="flex flex-col gap-5">
						<ReviewDeckCard
							items={visibleItems}
							filtered={hasActiveFilters || activeTab !== "all"}
							totalCount={allItems.length}
							masteredCount={masteredCount}
							nextUpcomingLabel={nextUpcomingLabel}
							onStart={startPractice}
						/>

						<Panel className="flex flex-col overflow-hidden">
							{/* Type tabs + filter & sort selects */}
							<div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2.5">
								<fieldset
									aria-label={t("vocabulary.title")}
									className="flex max-w-full items-center gap-0.5 overflow-x-auto sm:gap-1"
								>
									{(
										[
											{
												id: "all" as const,
												label: t("vocabulary.all"),
												count: allItems.length,
											},
											{
												id: "words" as const,
												label: t("vocabulary.words"),
												count: wordItems.length,
											},
											{
												id: "phrases" as const,
												label: t("vocabulary.phrases"),
												count: phraseItems.length,
											},
										] as const
									).map((option) => {
										const isActive = activeTab === option.id;
										return (
											<button
												key={option.id}
												type="button"
												aria-pressed={isActive}
												onClick={() => handleTabChange(option.id)}
												className={cn(
													"inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg px-2 font-medium text-sm outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
													isActive
														? "bg-[#EEF7FF] text-[#0062CC]"
														: "text-[#5B6478] hover:bg-[#F5F7FA] hover:text-[#172033]",
												)}
											>
												<span>{option.label}</span>
												<span
													className={cn(
														"tabular-nums",
														isActive ? "text-[#0062CC]" : "text-[#5B6478]",
													)}
												>
													{option.count}
												</span>
											</button>
										);
									})}
								</fieldset>

								<div className="flex max-w-full flex-wrap items-center gap-1.5">
									<Select
										value={statusFilter}
										onValueChange={(value) =>
											setStatusFilter(value as VocabFilter)
										}
									>
										<SelectTrigger
											size="sm"
											aria-label={t("vocabulary.filters.label")}
											className={cn(
												"gap-1.5 rounded-lg border-[rgba(23,32,51,0.1)] bg-white px-2.5 text-xs shadow-none hover:bg-[#F5F7FA] data-[size=sm]:h-10 sm:data-[size=sm]:h-9",
												statusFilter !== "all"
													? "border-[#28A4FE]/35 bg-[#EEF7FF] text-[#0062CC] hover:bg-[#E1F1FF] hover:text-[#0062CC]"
													: "text-[#5B6478]",
											)}
										>
											<SelectValue />
										</SelectTrigger>
										<SelectContent
											align="end"
											position="popper"
											className="min-w-44 rounded-2xl"
										>
											{FILTER_OPTIONS.map((option) => {
												const count = filterCounts[option];
												return (
													<SelectItem
														key={option}
														value={option}
														className="min-h-10 cursor-pointer"
													>
														{option === "all" ? (
															<ListFilterIcon
																aria-hidden
																className="size-4 text-[#5B6478]"
															/>
														) : (
															<VocabularyStatusIcon status={option} />
														)}
														<span>{t(`vocabulary.filters.${option}`)}</span>
														{option !== "all" && count > 0 ? (
															<span className="text-[#5B6478] text-xs tabular-nums">
																{count}
															</span>
														) : null}
													</SelectItem>
												);
											})}
										</SelectContent>
									</Select>

									<Select
										value={sortBy}
										onValueChange={(value) => setSortBy(value as VocabSort)}
									>
										<SelectTrigger
											size="sm"
											aria-label={t("vocabulary.sort.label")}
											className="gap-1.5 rounded-lg border-[rgba(23,32,51,0.1)] bg-white px-2.5 text-[#5B6478] text-xs shadow-none hover:bg-[#F5F7FA] data-[size=sm]:h-10 sm:data-[size=sm]:h-9"
										>
											<SelectValue />
										</SelectTrigger>
										<SelectContent
											align="end"
											position="popper"
											className="min-w-44 rounded-2xl"
										>
											{SORT_OPTIONS.map(({ value, icon: Icon }) => (
												<SelectItem
													key={value}
													value={value}
													className="min-h-10 cursor-pointer"
												>
													<Icon className="size-4 text-[#5B6478]" />
													{t(`vocabulary.sort.${value}`)}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>

							{/* Search input */}
							<div className="px-4 pb-3.5">
								<div className="relative">
									<SearchIcon
										aria-hidden="true"
										className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-[#8892A4]"
									/>
									<input
										type="search"
										value={searchQuery}
										onChange={(e) => setSearchQuery(e.target.value)}
										placeholder={t("vocabulary.searchPlaceholder")}
										aria-label={t("vocabulary.searchPlaceholder")}
										className="h-11 w-full rounded-[10px] border border-base-300/60 pr-9 pl-9 text-base outline-none transition-colors placeholder:text-[#5B6478] focus:border-[#28A4FE] focus:bg-white focus:ring-[#28A4FE]/20 focus:ring-[3px] sm:text-sm [&::-webkit-search-cancel-button]:hidden"
									/>
									{searchQuery ? (
										<button
											type="button"
											onClick={() => setSearchQuery("")}
											aria-label={t("vocabulary.clearSearch")}
											className="-translate-y-1/2 absolute top-1/2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-md text-[#8892A4] outline-none transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
										>
											<XIcon className="size-3.5" />
										</button>
									) : null}
								</div>
							</div>

							{statusFilter !== "all" && visibleItems.length > 0 && (
								<button
									type="button"
									onClick={resetFilters}
									className="mx-4 mb-2 min-h-10 cursor-pointer self-end rounded-lg px-2 text-slate-ink text-sm hover:bg-mist focus-visible:ring-2 focus-visible:ring-cobalt"
								>
									{t("vocabulary.empty.resetFilters")}
								</button>
							)}

							{/* Rows or filtered empty state */}
							{visibleItems.length === 0 ? (
								<LexiconFilteredEmpty
									searchQuery={searchQuery}
									hasFilters={hasActiveFilters}
									emptyTabKind={
										!hasActiveFilters && activeTab === "words"
											? "word"
											: !hasActiveFilters && activeTab === "phrases"
												? "phrase"
												: undefined
									}
									onAdd={openAddDialog}
									onResetFilters={resetFilters}
								/>
							) : (
								<ul
									className={cn(
										"divide-y border-t",
										RULE,
										"divide-[rgba(23,32,51,0.06)]",
									)}
								>
									{visibleItems.slice(0, listLimit).map((item) => {
										const itemKey = `${item.kind}:${item.id}`;
										return (
											<LexiconItemRow
												key={itemKey}
												item={item}
												audio={audio}
												onOpen={(trigger) => {
													audio.stop();
													previewTrigger.current = trigger;
													setPreviewKey(itemKey);
													setPreviewOpen(true);
												}}
												onPracticeSingle={() => startPractice([item])}
												onEdit={() => openEditor(item)}
												onDelete={() => {
													if (item.kind === "word") {
														removeWordMutation.mutate({ userWordId: item.id });
													} else {
														removePhraseMutation.mutate({
															userPhraseId: item.id,
														});
													}
												}}
											/>
										);
									})}
								</ul>
							)}
							{visibleItems.length > listLimit ? (
								<button
									type="button"
									className="min-h-12 cursor-pointer border-base-300/60 border-t font-medium text-[#0062CC] text-sm hover:bg-[#F5F7FA]"
									onClick={() => setListLimit((n) => n + 50)}
								>
									{t("vocabulary.showMore")}
								</button>
							) : null}
						</Panel>
					</div>
				)}
			</div>

			<CardPreviewDialog
				open={previewOpen}
				onOpenChange={(open) => {
					audio.stop();
					setPreviewOpen(open);
				}}
				item={
					allItems.find((item) => `${item.kind}:${item.id}` === previewKey) ??
					null
				}
				trigger={previewTrigger}
				audio={audio}
				onEdit={openEditor}
				onPractice={(item) => {
					startPractice([item]);
					practiceTrigger.current = previewTrigger.current;
				}}
			/>

			<AddVocabularyDialog
				open={addOpen}
				onOpenChange={setAddOpen}
				initialText={addText}
				onSaved={handleAddSaved}
			/>

			{/* Edit Word Dialog */}
			<EditWordDialog
				open={editWordTarget !== null}
				onOpenChange={(open) => {
					if (!open) setEditWordTarget(null);
				}}
				target={editWordTarget}
				onSubmit={handleSaveEditWord}
				isPending={updateWordMutation.isPending}
			/>

			{/* Edit Phrase Dialog */}
			<EditPhraseDialog
				open={editPhraseTarget !== null}
				onOpenChange={(open) => {
					if (!open) setEditPhraseTarget(null);
				}}
				target={editPhraseTarget}
				onSubmit={handleSaveEditPhrase}
				isPending={updatePhraseMutation.isPending}
			/>

			{/* Fullscreen SM-2 Review Session */}
			{sessionState ? (
				<PracticeSession
					key={sessionState.key}
					cards={sessionState.cards}
					items={allItems}
					mode={sessionState.mode}
					practiceOnly={sessionState.practiceOnly}
					onClose={() => setSessionState(null)}
					onRestart={(cards) => launchSession(cards, sessionState.mode, true)}
					onComplete={(correct, answered) => {
						posthog.capture("vocabulary_practice_completed", {
							card_count: sessionState.cards.length,
							practice_only: sessionState.practiceOnly,
							mode: sessionState.mode,
							retry: sessionState.retry,
							correct,
							answered,
							focus: sessionState.kinds.map((k) =>
								k === "word" ? "words" : "phrases",
							),
						});
					}}
				/>
			) : null}
		</>
	);
}

function ExploreSkeleton() {
	return (
		<div aria-hidden className="space-y-6">
			<div className="flex flex-col justify-between gap-3 sm:flex-row">
				<Skeleton className="h-10 rounded-xl motion-reduce:animate-none sm:w-82" />
				<Skeleton className="h-11 rounded-full motion-reduce:animate-none sm:w-36" />
			</div>
			{Array.from({ length: 3 }, (_, index) => (
				<div key={String(index)}>
					<Skeleton className="mb-2.5 h-5 w-32 motion-reduce:animate-none" />
					<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
						{Array.from({ length: 4 }, (_, card) => (
							<Skeleton
								key={String(card)}
								className="h-29 rounded-2xl motion-reduce:animate-none sm:h-[66px]"
							/>
						))}
					</div>
				</div>
			))}
		</div>
	);
}
