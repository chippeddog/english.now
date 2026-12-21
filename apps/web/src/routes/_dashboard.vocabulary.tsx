import {
	loadVocabularyPages,
	VOCABULARY_SESSION_SIZE,
} from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	ArrowDownAZIcon,
	BookmarkIcon,
	CalendarClockIcon,
	CalendarPlusIcon,
	CompassIcon,
	LayersIcon,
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
	type AddVocabKind,
} from "@/components/vocabulary/add-vocabulary-dialog";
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
import PracticeSession from "@/components/vocabulary/practice-session";
import PracticeSetupDialog from "@/components/vocabulary/practice-setup-dialog";
import ReviewDeckCard, {
	ReviewDeckSkeleton,
} from "@/components/vocabulary/review-deck-card";
import {
	buildPracticeDeck,
	type FlashcardItem,
	getNextUpcomingReviewAt,
	isReviewDue,
	itemToFlashcard,
	normalizeMastery,
	type PracticeDirection,
	type PracticeScope,
	sortVocabItems,
	toIsoString,
	type VocabFilter,
	type VocabItem,
	type VocabMastery,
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
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();
	const { tab } = Route.useSearch();

	const activeTab: VocabTab = tab ?? "all";
	const exploring = activeTab === "explore";

	// Lexicon state
	const [searchQuery, setSearchQuery] = useState("");
	const [listLimit, setListLimit] = useState(50);
	const [statusFilter, setStatusFilter] = useState<VocabFilter>("all");
	const [sortBy, setSortBy] = useState<VocabSort>("due");

	// Add / Edit dialogs
	const [addOpen, setAddOpen] = useState(false);
	const [addKind, setAddKind] = useState<AddVocabKind>("word");
	const [addValue, setAddValue] = useState("");
	const [editWordTarget, setEditWordTarget] = useState<
		(EditWordTarget & { userWordId: string }) | null
	>(null);
	const [editPhraseTarget, setEditPhraseTarget] = useState<
		(EditPhraseTarget & { userPhraseId: string }) | null
	>(null);

	// Practice setup & active session
	const [setupOpen, setSetupOpen] = useState(false);
	const [practiceKinds, setPracticeKinds] = useState<Array<"word" | "phrase">>([
		"word",
		"phrase",
	]);
	const [practiceScope, setPracticeScope] = useState<PracticeScope>("due");
	const [practiceDirection, setPracticeDirection] =
		useState<PracticeDirection>("recall");
	const [practiceCount, setPracticeCount] = useState<number>(10);
	const [sessionState, setSessionState] = useState<{
		cards: FlashcardItem[];
		direction: PracticeDirection;
		key: number;
		kinds: Array<"word" | "phrase">;
	} | null>(null);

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
	const accessQuery = useQuery(trpc.vocabulary.getAccess.queryOptions());

	const isLoading =
		wordsQuery.isLoading || phrasesQuery.isLoading || accessQuery.isLoading;
	const hasError =
		wordsQuery.isError || phrasesQuery.isError || accessQuery.isError;

	const isPro = accessQuery.data?.isPro ?? false;
	const addsRemaining = accessQuery.data?.adds.remaining ?? null;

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
			literalTranslation: p.literalTranslation,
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
			customLiteralTranslation: p.customLiteralTranslation,
		}));
	}, [phrasesQuery.data]);

	const allItems = useMemo<VocabItem[]>(
		() => [...wordItems, ...phraseItems],
		[wordItems, phraseItems],
	);

	// Overall collection metrics
	const stats = useMemo(() => {
		const masteryCounts: Record<VocabMastery, number> = {
			new: 0,
			learning: 0,
			reviewing: 0,
			mastered: 0,
		};
		let dueReviewCount = 0;
		let wordsReady = 0;
		let phrasesReady = 0;

		for (const item of allItems) {
			masteryCounts[item.mastery] += 1;
			if (isReviewDue(item)) dueReviewCount += 1;
			if (item.isDue) {
				if (item.kind === "word") wordsReady += 1;
				else phrasesReady += 1;
			}
		}

		const nextUpcomingIso = getNextUpcomingReviewAt(allItems);

		return {
			totalCount: allItems.length,
			wordCount: wordItems.length,
			phraseCount: phraseItems.length,
			wordsReady,
			phrasesReady,
			newCount: masteryCounts.new,
			dueReviewCount,
			readyTotal: masteryCounts.new + dueReviewCount,
			masteryCounts,
			nextUpcomingIso,
		};
	}, [allItems, wordItems.length, phraseItems.length]);

	useEffect(() => {
		if (!stats.nextUpcomingIso) return;
		const delay = new Date(stats.nextUpcomingIso).getTime() - Date.now();
		if (delay > 2_147_000_000) return;
		const timer = window.setTimeout(
			() =>
				void queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.pathKey(),
				}),
			Math.max(delay, 0) + 500,
		);
		return () => window.clearTimeout(timer);
	}, [stats.nextUpcomingIso, queryClient, trpc]);

	const nextUpcomingLabel = useMemo(
		() => formatReviewTimeLabel(t, stats.nextUpcomingIso, false),
		[stats.nextUpcomingIso, t],
	);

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
							item.literalTranslation,
							item.exampleUsage,
							item.level,
						];

			return haystacks.some(
				(field) => field?.toLowerCase().includes(normalizedQuery) ?? false,
			);
		});

		return sortVocabItems(filtered, sortBy);
	}, [tabItems, statusFilter, searchQuery, sortBy]);

	// Keep practice scope sensible when user opens customizer with nothing due
	useEffect(() => {
		if (setupOpen && stats.readyTotal === 0 && practiceScope === "due") {
			setPracticeScope("all");
		}
	}, [setupOpen, stats.readyTotal, practiceScope]);

	// Available count in practice setup modal
	const setupAvailableCount = useMemo(() => {
		let count = 0;
		if (practiceKinds.includes("word")) {
			count += practiceScope === "due" ? stats.wordsReady : stats.wordCount;
		}
		if (practiceKinds.includes("phrase")) {
			count += practiceScope === "due" ? stats.phrasesReady : stats.phraseCount;
		}
		return count;
	}, [practiceKinds, practiceScope, stats]);

	// Mutations
	const addWordMutation = useMutation(
		trpc.vocabulary.addWord.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getWords.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getAccess.queryKey(),
				});
				setAddOpen(false);
				setAddValue("");
				setSearchQuery("");
				if (
					(addKind === "word" && activeTab === "phrases") ||
					(addKind === "phrase" && activeTab === "words")
				)
					handleTabChange("all");
				if (
					statusFilter !== "all" &&
					statusFilter !== "new" &&
					statusFilter !== "due"
				) {
					setStatusFilter("all");
				}
				toast.success(t("vocabulary.add.wordAdded"));
			},
			onError: (error) => {
				if (error.message.includes("FREE_VOCAB_ADD_LIMIT_REACHED")) {
					openUpgradeDialog();
					return;
				}
				if (error.data?.code !== "BAD_REQUEST") toast.error(error.message);
			},
		}),
	);

	const addPhraseMutation = useMutation(
		trpc.vocabulary.addPhrase.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getPhrases.queryKey(),
				});
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getAccess.queryKey(),
				});
				setAddOpen(false);
				setAddValue("");
				setSearchQuery("");
				if (
					(addKind === "word" && activeTab === "phrases") ||
					(addKind === "phrase" && activeTab === "words")
				)
					handleTabChange("all");
				if (
					statusFilter !== "all" &&
					statusFilter !== "new" &&
					statusFilter !== "due"
				) {
					setStatusFilter("all");
				}
				toast.success(t("vocabulary.add.phraseAdded"));
			},
			onError: (error) => {
				if (error.message.includes("FREE_VOCAB_ADD_LIMIT_REACHED")) {
					openUpgradeDialog();
					return;
				}
				if (error.data?.code !== "BAD_REQUEST") toast.error(error.message);
			},
		}),
	);

	const addMutation = addKind === "word" ? addWordMutation : addPhraseMutation;
	const resetAddError = () => {
		if (addWordMutation.isError) addWordMutation.reset();
		if (addPhraseMutation.isError) addPhraseMutation.reset();
	};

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

	const openAddDialog = (kind?: AddVocabKind, initialValue = "") => {
		const defaultKind: AddVocabKind =
			kind ?? (activeTab === "phrases" ? "phrase" : "word");
		resetAddError();
		setAddKind(defaultKind);
		setAddValue(initialValue);
		setAddOpen(true);
	};

	const handleSubmitAdd = (source: "manual" | "explore") => {
		const trimmed = addValue.trim().replace(/\s+/g, " ");
		if (!trimmed || addWordMutation.isPending || addPhraseMutation.isPending)
			return;
		const existing = allItems.find(
			(item) =>
				item.kind === addKind &&
				item.primaryText.toLowerCase() === trimmed.toLowerCase(),
		);
		if (existing) {
			setAddOpen(false);
			handleTabChange("all");
			setStatusFilter("all");
			setSearchQuery(existing.primaryText);
			toast.info(t("vocabulary.add.alreadySaved"));
			return;
		}
		if (addKind === "word") {
			addWordMutation.mutate({ word: trimmed, source });
		} else {
			addPhraseMutation.mutate({ phrase: trimmed, source });
		}
	};

	const handleQuickAddFromSearch = (query: string, kind: "word" | "phrase") => {
		openAddDialog(kind, query);
	};

	const quickCount = Math.min(
		stats.readyTotal || Math.min(10, stats.totalCount),
		VOCABULARY_SESSION_SIZE,
	);
	const filteredCount = Math.min(visibleItems.length, VOCABULARY_SESSION_SIZE);

	function launchSession(cards: FlashcardItem[]) {
		setSetupOpen(false);
		if (!cards.length) return;
		audio.stop();
		const kinds = Array.from(new Set(cards.map((card) => card.type)));
		posthog.capture("vocabulary_practice_started", {
			card_count: cards.length,
			focus: kinds.map((k) => (k === "word" ? "words" : "phrases")),
		});
		setSessionState((prev) => ({
			cards,
			direction: practiceDirection,
			key: (prev?.key ?? 0) + 1,
			kinds,
		}));
	}

	const handleQuickReview = () =>
		launchSession(
			buildPracticeDeck({
				items: allItems,
				includeKinds: ["word", "phrase"],
				scope: stats.readyTotal ? "due" : "all",
				maxCards: quickCount,
			}),
		);

	const handleStartCustomPractice = () =>
		launchSession(
			buildPracticeDeck({
				items: allItems,
				includeKinds: practiceKinds,
				scope: practiceScope,
				maxCards: practiceCount,
			}),
		);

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

	const togglePracticeKind = (kind: "word" | "phrase") => {
		setPracticeKinds((prev) =>
			prev.includes(kind) ? prev.filter((k) => k !== kind) : [...prev, kind],
		);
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
						type="button"
						variant="outline"
						className="@max-xs:size-10 @max-xs:p-0"
						onClick={() => openAddDialog()}
					>
						<PlusIcon className="size-4" />
						<span className="@max-xs:sr-only">{t("vocabulary.addButton")}</span>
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
								void accessQuery.refetch();
							}}
							className="mt-5 cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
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
							<VocabularyExplore
								items={allItems}
								addsRemaining={isPro ? null : addsRemaining}
								onPractice={(saved) =>
									launchSession(saved.map(itemToFlashcard))
								}
							/>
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
				) : stats.totalCount === 0 ? (
					<VocabularyOnboardingEmpty
						onAddWord={() => openAddDialog("word")}
						onAddPhrase={() => openAddDialog("phrase")}
					/>
				) : (
					<div className="flex flex-col gap-5">
						<ReviewDeckCard
							sessionCount={quickCount}
							totalCount={stats.totalCount}
							masteredCount={stats.masteryCounts.mastered}
							newCount={stats.newCount}
							dueReviewCount={stats.dueReviewCount}
							nextUpcomingLabel={nextUpcomingLabel}
							onQuickReview={handleQuickReview}
							onCustomize={() => setSetupOpen(true)}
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
												count: stats.totalCount,
											},
											{
												id: "words" as const,
												label: t("vocabulary.words"),
												count: stats.wordCount,
											},
											{
												id: "phrases" as const,
												label: t("vocabulary.phrases"),
												count: stats.phraseCount,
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
												"gap-1.5 rounded-lg border-[rgba(23,32,51,0.1)] bg-white px-2.5 text-xs shadow-none hover:bg-[#F5F7FA] hover:text-[#172033] data-[size=sm]:h-10 sm:data-[size=sm]:h-9",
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
											className="gap-1.5 rounded-lg border-[rgba(23,32,51,0.1)] bg-white px-2.5 text-[#5B6478] text-xs shadow-none hover:bg-[#F5F7FA] hover:text-[#172033] data-[size=sm]:h-10 sm:data-[size=sm]:h-9"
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
										className="h-11 w-full rounded-[10px] border border-[rgba(23,32,51,0.08)] pr-9 pl-9 text-[#172033] text-base outline-none transition-colors placeholder:text-[#5B6478] focus:border-[#28A4FE] focus:bg-white focus:ring-[#28A4FE]/20 focus:ring-[3px] sm:text-sm [&::-webkit-search-cancel-button]:hidden"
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

							{(hasActiveFilters ||
								activeTab !== "all" ||
								sortBy === "weakest") &&
							filteredCount > 0 ? (
								<div className="flex flex-wrap items-center justify-between gap-1 px-4 pb-2">
									<button
										type="button"
										className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 font-medium text-[#0062CC] text-sm outline-none hover:bg-[#EEF7FF] focus-visible:ring-2 focus-visible:ring-[#0062CC]"
										onClick={() =>
											launchSession(
												visibleItems
													.slice(0, filteredCount)
													.map(itemToFlashcard),
											)
										}
									>
										<LayersIcon className="size-4" />
										{t("vocabulary.practiceSelection", {
											count: filteredCount,
										})}
									</button>
									{hasActiveFilters ? (
										<button
											type="button"
											onClick={resetFilters}
											className="min-h-10 cursor-pointer rounded-lg px-2 text-[#5B6478] text-sm hover:bg-[#F5F7FA]"
										>
											{t("vocabulary.empty.resetFilters")}
										</button>
									) : null}
								</div>
							) : null}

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
									onAddForTab={(kind) => openAddDialog(kind)}
									onQuickAddQuery={handleQuickAddFromSearch}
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
												showKindTag={activeTab === "all"}
												audio={audio}
												onPracticeSingle={() =>
													launchSession([itemToFlashcard(item)])
												}
												onEdit={() => {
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
															literalTranslation: item.literalTranslation,
															customMeaning: item.customMeaning,
															customExampleUsage: item.customExampleUsage,
															customTranslation: item.customTranslation,
															customLiteralTranslation:
																item.customLiteralTranslation,
														});
													}
												}}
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
									className="min-h-12 cursor-pointer border-[rgba(23,32,51,0.08)] border-t font-medium text-[#0062CC] text-sm hover:bg-[#F5F7FA]"
									onClick={() => setListLimit((n) => n + 50)}
								>
									{t("vocabulary.showMore")}
								</button>
							) : null}
						</Panel>
					</div>
				)}
			</div>

			{/* Unified Add Dialog */}
			<AddVocabularyDialog
				open={addOpen}
				items={allItems}
				onOpenChange={setAddOpen}
				kind={addKind}
				onKindChange={(kind) => {
					resetAddError();
					setAddKind(kind);
				}}
				value={addValue}
				onValueChange={(value) => {
					resetAddError();
					setAddValue(value);
				}}
				invalid={addMutation.error?.data?.code === "BAD_REQUEST"}
				onSubmit={handleSubmitAdd}
				isPending={addWordMutation.isPending || addPhraseMutation.isPending}
				addsRemaining={addsRemaining}
				isPro={isPro}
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

			{/* Customize Practice Dialog */}
			<PracticeSetupDialog
				open={setupOpen}
				onOpenChange={setSetupOpen}
				includeKinds={practiceKinds}
				onToggleKind={togglePracticeKind}
				scope={practiceScope}
				onScopeChange={setPracticeScope}
				direction={practiceDirection}
				onDirectionChange={setPracticeDirection}
				cardCount={practiceCount}
				onCardCountChange={setPracticeCount}
				wordCounts={{ total: stats.wordCount, ready: stats.wordsReady }}
				phraseCounts={{ total: stats.phraseCount, ready: stats.phrasesReady }}
				availableCount={setupAvailableCount}
				onStart={handleStartCustomPractice}
			/>

			{/* Fullscreen SM-2 Review Session */}
			{sessionState ? (
				<PracticeSession
					key={sessionState.key}
					cards={sessionState.cards}
					direction={sessionState.direction}
					onClose={() => setSessionState(null)}
					onRestart={(cards) => launchSession(cards)}
					onComplete={() => {
						posthog.capture("vocabulary_practice_completed", {
							card_count: sessionState.cards.length,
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
		<div aria-hidden>
			<Skeleton className="mb-6 h-10 motion-reduce:animate-none" />
			<div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
				{Array.from({ length: 9 }, (_, index) => (
					<div key={String(index)}>
						<Skeleton className="aspect-2/1 rounded-2xl motion-reduce:animate-none" />
						<Skeleton className="mt-3 h-5 w-1/2 motion-reduce:animate-none" />
						<Skeleton className="mt-1 h-4 w-3/4 motion-reduce:animate-none" />
					</div>
				))}
			</div>
		</div>
	);
}
