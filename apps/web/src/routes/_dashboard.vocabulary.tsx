import { useTranslation } from "@english.now/i18n";
import { usePostHog } from "@posthog/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	ArrowUpDown,
	ListFilter,
	Plus,
	RotateCcw,
	Search,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Panel, RULE } from "@/components/dashboard/home/shared";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
import PracticeSession from "@/components/vocabulary/practice-session";
import PracticeSetupDialog from "@/components/vocabulary/practice-setup-dialog";
import ReviewDeckCard, {
	ReviewDeckSkeleton,
} from "@/components/vocabulary/review-deck-card";
import {
	buildPracticeDeck,
	type FlashcardItem,
	getNextUpcomingReviewAt,
	isItemReadyForReview,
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
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

const VALID_TABS: readonly VocabTab[] = ["all", "words", "phrases"];

export const Route = createFileRoute("/_dashboard/vocabulary")({
	component: VocabularyPage,
	head: () => ({
		meta: [
			{
				title: createTitle(PAGE_TITLE.vocabulary),
			},
		],
	}),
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

function VocabularyPage() {
	const trpc = useTRPC();
	const posthog = usePostHog();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const { t } = useTranslation("app");
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();
	const { tab } = Route.useSearch();

	const activeTab: VocabTab = tab ?? "all";

	// Lexicon state
	const [searchQuery, setSearchQuery] = useState("");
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
		lastConfig: {
			includeKinds: Array<"word" | "phrase">;
			scope: PracticeScope;
			maxCards: number;
			direction: PracticeDirection;
		};
	} | null>(null);

	const {
		activeId: activeAudioId,
		loadingId: loadingAudioId,
		play: playAudio,
		stop: stopAudio,
	} = useVocabularyAudio();

	// Queries
	const wordsQuery = useQuery(
		trpc.vocabulary.getWords.queryOptions({ limit: 200 }),
	);
	const phrasesQuery = useQuery(
		trpc.vocabulary.getPhrases.queryOptions({ limit: 100 }),
	);
	const accessQuery = useQuery(trpc.vocabulary.getAccess.queryOptions());

	const isLoading = wordsQuery.isLoading || phrasesQuery.isLoading;
	const hasError = wordsQuery.isError || phrasesQuery.isError;

	const isPro = accessQuery.data?.isPro ?? false;
	const addsRemaining = accessQuery.data?.adds.remaining ?? null;
	const reviewsRemaining = accessQuery.data?.reviews.remaining ?? null;
	const hasReviewAccess = accessQuery.data?.reviews.hasAccess ?? true;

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
			const ready = isItemReadyForReview(item);
			if (ready) {
				if (item.kind === "word") wordsReady += 1;
				else phrasesReady += 1;
				if (item.mastery !== "new") {
					dueReviewCount += 1;
				}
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

	// Counts per status chip inside the active tab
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
			if (isItemReadyForReview(item)) {
				counts.due += 1;
			}
		}
		return counts;
	}, [tabItems]);

	// Filtered & sorted list for display
	const visibleItems = useMemo(() => {
		const normalizedQuery = searchQuery.trim().toLowerCase();

		const filtered = tabItems.filter((item) => {
			if (statusFilter === "due") {
				if (!isItemReadyForReview(item)) return false;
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
				toast.error(error.message);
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
				toast.error(error.message);
			},
		}),
	);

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
		navigate({
			to: "/vocabulary",
			search: nextTab === "all" ? {} : { tab: nextTab },
			replace: true,
		});
	};

	const openAddDialog = (kind?: AddVocabKind, initialValue = "") => {
		const defaultKind: AddVocabKind =
			kind ?? (activeTab === "phrases" ? "phrase" : "word");
		setAddKind(defaultKind);
		setAddValue(initialValue);
		setAddOpen(true);
	};

	const handleSubmitAdd = () => {
		const trimmed = addValue.trim();
		if (!trimmed) return;
		if (addKind === "word") {
			addWordMutation.mutate({ word: trimmed, source: "manual" });
		} else {
			addPhraseMutation.mutate({ phrase: trimmed, source: "manual" });
		}
	};

	const handleQuickAddFromSearch = (query: string, kind: "word" | "phrase") => {
		openAddDialog(kind, query);
	};

	const launchSession = ({
		cards,
		direction,
		includeKinds,
		scope,
		maxCards,
	}: {
		cards: FlashcardItem[];
		direction: PracticeDirection;
		includeKinds: Array<"word" | "phrase">;
		scope: PracticeScope;
		maxCards: number;
	}) => {
		if (!isPro && !hasReviewAccess) {
			openUpgradeDialog();
			return;
		}
		if (cards.length === 0) return;

		stopAudio();
		posthog.capture("vocabulary_practice_started", {
			card_count: cards.length,
			focus: includeKinds.map((k) => (k === "word" ? "words" : "phrases")),
		});

		setSetupOpen(false);
		setSessionState((prev) => ({
			cards,
			direction,
			key: (prev?.key ?? 0) + 1,
			lastConfig: { includeKinds, scope, maxCards, direction },
		}));
	};

	const handleQuickReview = () => {
		const scope: PracticeScope = stats.readyTotal > 0 ? "due" : "all";
		const includeKinds: Array<"word" | "phrase"> = ["word", "phrase"];
		const desired =
			scope === "due" ? Math.min(20, Math.max(1, stats.readyTotal)) : 10;
		const maxCards =
			!isPro && reviewsRemaining != null
				? Math.min(desired, reviewsRemaining)
				: desired;

		const cards = buildPracticeDeck({
			items: allItems,
			includeKinds,
			scope,
			maxCards: Math.max(1, maxCards),
		});

		launchSession({
			cards,
			direction: practiceDirection,
			includeKinds,
			scope,
			maxCards,
		});
	};

	const handleStartCustomPractice = () => {
		const maxCards =
			!isPro && reviewsRemaining != null
				? Math.min(practiceCount, reviewsRemaining)
				: practiceCount;

		const cards = buildPracticeDeck({
			items: allItems,
			includeKinds: practiceKinds,
			scope: practiceScope,
			maxCards: Math.max(1, maxCards),
		});

		launchSession({
			cards,
			direction: practiceDirection,
			includeKinds: practiceKinds,
			scope: practiceScope,
			maxCards,
		});
	};

	const handlePracticeSingleItem = (item: VocabItem) => {
		launchSession({
			cards: [itemToFlashcard(item)],
			direction: practiceDirection,
			includeKinds: [item.kind],
			scope: "all",
			maxCards: 1,
		});
	};

	const handleRestartSession = () => {
		if (!sessionState) return;
		const { includeKinds, scope, maxCards, direction } =
			sessionState.lastConfig;

		if (!isPro && !hasReviewAccess) {
			setSessionState(null);
			openUpgradeDialog();
			return;
		}

		const capped =
			!isPro && reviewsRemaining != null
				? Math.min(maxCards, reviewsRemaining)
				: maxCards;

		const nextCards = buildPracticeDeck({
			items: allItems,
			includeKinds,
			scope,
			maxCards: Math.max(1, capped),
		});

		if (nextCards.length === 0) {
			const fallbackCards = buildPracticeDeck({
				items: allItems,
				includeKinds,
				scope: "all",
				maxCards: Math.max(1, capped),
			});
			if (fallbackCards.length === 0) {
				setSessionState(null);
				return;
			}
			setSessionState((prev) => ({
				cards: fallbackCards,
				direction,
				key: (prev?.key ?? 0) + 1,
				lastConfig: { includeKinds, scope: "all", maxCards: capped, direction },
			}));
			return;
		}

		setSessionState((prev) => ({
			cards: nextCards,
			direction,
			key: (prev?.key ?? 0) + 1,
			lastConfig: { includeKinds, scope, maxCards: capped, direction },
		}));
	};

	const handleReviewMissed = (missedCards: FlashcardItem[]) => {
		if (!sessionState || missedCards.length === 0) return;
		if (!isPro && !hasReviewAccess) {
			setSessionState(null);
			openUpgradeDialog();
			return;
		}
		setSessionState((prev) =>
			prev
				? {
						...prev,
						cards: missedCards,
						key: prev.key + 1,
					}
				: null,
		);
	};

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
				<header className="mb-6 flex items-center justify-between gap-4">
					<h1 className="font-geist-serif font-normal text-3xl text-[#172033] leading-[1.1] tracking-[-0.03em] sm:text-4xl">
						{t("vocabulary.title")}
					</h1>

					<button
						type="button"
						onClick={() => openAddDialog()}
						className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[rgba(23,32,51,0.1)] bg-white px-3.5 font-medium text-[#172033] text-sm shadow-[0_1px_2px_rgba(23,32,51,0.04)] outline-none transition-colors hover:bg-[#F5F7FA] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] active:scale-[0.98]"
					>
						<Plus className="size-4 text-[#5B6478]" />
						<span>{t("vocabulary.addButton")}</span>
					</button>
				</header>

				{hasError ? (
					<Panel className="p-6 text-center sm:p-8">
						<p className="font-semibold text-[#172033] text-base">
							{t("vocabulary.errorTitle")}
						</p>
						<p className="mx-auto mt-1.5 max-w-[40ch] text-[#5B6478] text-sm leading-relaxed">
							{t("vocabulary.errorBody")}
						</p>
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								void wordsQuery.refetch();
								void phrasesQuery.refetch();
							}}
							className="mt-5 cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
						>
							<RotateCcw className="size-4 text-[#5B6478]" />
							{t("vocabulary.retry")}
						</Button>
					</Panel>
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
							newCount={stats.newCount}
							dueReviewCount={stats.dueReviewCount}
							nextUpcomingLabel={nextUpcomingLabel}
							reviewsRemaining={reviewsRemaining}
							isPro={isPro}
							onQuickReview={handleQuickReview}
							onCustomize={() => setSetupOpen(true)}
						/>

						<Panel className="flex flex-col overflow-hidden">
							{/* Type tabs + filter & sort selects */}
							<div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 pb-2.5">
								<div
									role="tablist"
									aria-label={t("vocabulary.title")}
									className="flex items-center gap-1"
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
												role="tab"
												aria-selected={isActive}
												onClick={() => handleTabChange(option.id)}
												className={cn(
													"inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-medium text-xs outline-none transition-colors focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
													isActive
														? "bg-[#EAF2FF] text-[#2458D3]"
														: "text-[#5B6478] hover:bg-[#F5F7FA] hover:text-[#172033]",
												)}
											>
												<span>{option.label}</span>
												<span
													className={cn(
														"tabular-nums",
														isActive ? "text-[#2458D3]/80" : "text-[#8892A4]",
													)}
												>
													{option.count}
												</span>
											</button>
										);
									})}
								</div>

								<div className="flex items-center gap-1.5">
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
												"h-8 gap-1.5 rounded-lg border-[rgba(23,32,51,0.1)] bg-white px-2.5 text-xs shadow-none hover:bg-[#F5F7FA] hover:text-[#172033]",
												statusFilter !== "all"
													? "border-[#28A4FE]/35 bg-[#EEF7FF] text-[#0062CC] hover:bg-[#E1F1FF] hover:text-[#0062CC]"
													: "text-[#5B6478]",
											)}
										>
											<ListFilter
												className={cn(
													"size-3.5 shrink-0",
													statusFilter !== "all"
														? "text-[#0062CC]"
														: "text-[#8892A4]",
												)}
											/>
											<SelectValue />
										</SelectTrigger>
										<SelectContent
											align="end"
											position="popper"
											className="rounded-xl"
										>
											{FILTER_OPTIONS.map((option) => {
												const count = filterCounts[option];
												return (
													<SelectItem key={option} value={option}>
														<span className="flex items-center gap-1.5">
															<span>{t(`vocabulary.filters.${option}`)}</span>
															{option !== "all" && count > 0 ? (
																<span className="text-[#8892A4] text-xs tabular-nums">
																	{count}
																</span>
															) : null}
														</span>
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
											className="h-8 gap-1.5 rounded-lg border-[rgba(23,32,51,0.1)] bg-white px-2.5 text-[#5B6478] text-xs shadow-none hover:bg-[#F5F7FA] hover:text-[#172033]"
										>
											<ArrowUpDown className="size-3.5 shrink-0 text-[#8892A4]" />
											<SelectValue />
										</SelectTrigger>
										<SelectContent
											align="end"
											position="popper"
											className="rounded-xl"
										>
											<SelectItem value="due">
												{t("vocabulary.sort.due")}
											</SelectItem>
											<SelectItem value="recent">
												{t("vocabulary.sort.recent")}
											</SelectItem>
											<SelectItem value="alpha">
												{t("vocabulary.sort.alpha")}
											</SelectItem>
											<SelectItem value="weakest">
												{t("vocabulary.sort.weakest")}
											</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>

							{/* Search input */}
							<div className="px-4 pb-3.5">
								<div className="relative">
									<Search
										aria-hidden="true"
										className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-[#8892A4]"
									/>
									<input
										type="search"
										value={searchQuery}
										onChange={(e) => setSearchQuery(e.target.value)}
										placeholder={t("vocabulary.searchPlaceholder")}
										aria-label={t("vocabulary.searchPlaceholder")}
										className="h-9.5 w-full rounded-[10px] border border-[rgba(23,32,51,0.08)] bg-[#F5F7FA] pr-9 pl-9 text-[#172033] text-sm outline-none transition-colors placeholder:text-[#8892A4] focus:border-[#28A4FE] focus:bg-white focus:ring-[#28A4FE]/20 focus:ring-[3px] [&::-webkit-search-cancel-button]:hidden"
									/>
									{searchQuery ? (
										<button
											type="button"
											onClick={() => setSearchQuery("")}
											aria-label={t("vocabulary.clearSearch")}
											className="-translate-y-1/2 absolute top-1/2 right-2 flex size-6 cursor-pointer items-center justify-center rounded-md text-[#8892A4] outline-none transition-colors hover:bg-[rgba(23,32,51,0.06)] hover:text-[#172033] focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]"
										>
											<X className="size-3.5" />
										</button>
									) : null}
								</div>
							</div>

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
									{visibleItems.map((item) => {
										const itemKey = `${item.kind}:${item.id}`;
										return (
											<LexiconItemRow
												key={itemKey}
												item={item}
												showKindTag={activeTab === "all"}
												activeAudioId={activeAudioId}
												loadingAudioId={loadingAudioId}
												onPlayAudio={playAudio}
												onPracticeSingle={() => handlePracticeSingleItem(item)}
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
						</Panel>
					</div>
				)}
			</div>

			{/* Unified Add Dialog */}
			<AddVocabularyDialog
				open={addOpen}
				onOpenChange={setAddOpen}
				kind={addKind}
				onKindChange={setAddKind}
				value={addValue}
				onValueChange={setAddValue}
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
				reviewsRemaining={reviewsRemaining}
				isPro={isPro}
				onStart={handleStartCustomPractice}
			/>

			{/* Fullscreen SM-2 Review Session */}
			{sessionState ? (
				<PracticeSession
					key={sessionState.key}
					cards={sessionState.cards}
					direction={sessionState.direction}
					onClose={() => setSessionState(null)}
					onRestart={handleRestartSession}
					onReviewMissed={handleReviewMissed}
					onLimitReached={() => {
						setSessionState(null);
						openUpgradeDialog();
					}}
					onComplete={() => {
						posthog.capture("vocabulary_practice_completed", {
							card_count: sessionState.cards.length,
							focus: sessionState.lastConfig.includeKinds.map((k) =>
								k === "word" ? "words" : "phrases",
							),
						});
					}}
				/>
			) : null}
		</>
	);
}
