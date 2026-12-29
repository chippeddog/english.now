import { VOCABULARY_SESSION_SIZE } from "@english.now/api/services/vocabulary-practice";
import { useTranslation } from "@english.now/i18n";
import {
	useIsMutating,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CefrBadge, RULE } from "@/components/dashboard/home/shared";
import { LEVELS } from "@/components/onboarding/onboarding-data";
import { cefrBadgeClass } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { CheckIcon, LayersIcon, PlusIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { CefrLevel } from "@/types/lesson";
import { useTRPC, useTRPCClient } from "@/utils/trpc";
import { ListenButton } from "./card-example";
import {
	CreateListDialog,
	CustomLists,
	type VocabularyList,
} from "./custom-vocabulary-lists";
import type { VocabItem } from "./types";
import { useVocabularyAudio } from "./use-vocabulary-audio";
import { VocabularyListIcon } from "./vocabulary-list-icon";
import {
	SET_LEVELS,
	type VocabularySet,
	vocabularyLists,
	vocabularyTopics,
} from "./vocabulary-sets";

type Entry = VocabularyList["entries"][number];

type SetCard = Entry & { item?: VocabItem };

function entriesForSet(set: VocabularySet): Entry[] {
	return [
		...Object.entries(set.words).map(([text, meaning]) => ({
			kind: "word" as const,
			text,
			meaning,
		})),
		...Object.entries(set.phrases).map(([text, meaning]) => ({
			kind: "phrase" as const,
			text,
			meaning,
		})),
	];
}

function normalize(text: string) {
	return text.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
}

function entryKey(kind: VocabItem["kind"], text: string) {
	return `${kind}:${normalize(text).replace(/[.!?]+$/, "")}`;
}

function useSetSave() {
	const { t } = useTranslation("app");
	const client = useTRPCClient();
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const [completed, setCompleted] = useState(0);
	const mutationKey = [...trpc.vocabulary.pathKey(), "addSet"];
	const busy = useIsMutating({ mutationKey }) > 0;
	const save = useMutation({
		mutationKey,
		onMutate: () => {
			toast.dismiss("vocabulary-set-error");
			setCompleted(0);
		},
		mutationFn: async (entries: Entry[]) => {
			// Stop on the first failure and refresh even a partially saved set.
			for (const [index, entry] of entries.entries()) {
				const { status } = await client.vocabulary.add.mutate({
					text: entry.text,
					source: "explore",
				});
				if (status === "rejected") throw new Error("Unknown vocabulary");
				setCompleted(index + 1);
			}
		},
		onError: () => {
			toast.error(t("vocabulary.explore.saveError"), {
				id: "vocabulary-set-error",
			});
		},
		onSettled: () =>
			queryClient.invalidateQueries({ queryKey: trpc.vocabulary.pathKey() }),
	});
	const pending = save.isPending ? save.variables : [];
	return {
		add: save.mutate,
		busy,
		isSaving: (cards: SetCard[]) =>
			cards.some(({ text }) => text === pending[0]?.text),
		batch: pending.length > 1,
		current: pending[completed]?.text,
		added: new Set(pending.slice(0, completed).map(({ text }) => text)),
	};
}

type ExploreProps = {
	items: VocabItem[];
	onPractice: (items: VocabItem[]) => void;
};

export default function VocabularyExplore({ items, onPractice }: ExploreProps) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const [selection, setSelection] = useState<CefrLevel>();
	const level =
		selection ??
		LEVELS.find((option) => option.id === profile?.level)?.cefr ??
		SET_LEVELS.find((code) => code === profile?.level?.toUpperCase()) ??
		"A1";
	const library = useMemo(
		() =>
			new Map(
				items.map((item) => [entryKey(item.kind, item.primaryText), item]),
			),
		[items],
	);
	const save = useSetSave();

	const setProps = { save, onPractice };
	function getCards(entries: Entry[]) {
		return entries.map((entry) => ({
			...entry,
			item: library.get(entryKey(entry.kind, entry.text)),
		}));
	}
	function renderList(list: VocabularyList) {
		return (
			<SetContent
				{...setProps}
				title={list.title}
				level={list.level}
				cards={getCards(list.entries)}
			/>
		);
	}

	return (
		<section aria-label={t("vocabulary.explore.title")}>
			<div className="mb-5 flex flex-col flex-wrap justify-between gap-3 sm:mb-6 sm:flex-row sm:items-center">
				<fieldset
					aria-label={t("vocabulary.explore.level")}
					className="grid min-w-0 grid-cols-6 gap-2 sm:flex"
					dir="ltr"
				>
					{SET_LEVELS.map((code) => (
						<Button
							key={code}
							variant="ghost"
							aria-pressed={level === code}
							onClick={() => setSelection(code)}
							className={cn(
								cefrBadgeClass(code),
								"min-h-10 rounded-xl px-1 hover:bg-current/5 aria-pressed:ring-2 aria-pressed:ring-current/75 sm:w-12",
								"focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:ring-0",
							)}
						>
							{code}
						</Button>
					))}
				</fieldset>
				<CreateListDialog key={level} level={level} renderList={renderList} />
			</div>
			<CustomLists level={level} renderList={renderList} />
			<div className="space-y-6">
				{vocabularyTopics.map(({ id, lists }) => (
					<section key={id} aria-labelledby={`topic-${id}`}>
						<div className="mb-2.5 flex items-center justify-between gap-2">
							<h2
								id={`topic-${id}`}
								className="font-semibold text-ink text-lg leading-tight tracking-[-0.015em]"
							>
								{t(`vocabulary.explore.topics.${id}`)}
							</h2>
							<span className="shrink-0 rounded-full bg-mist px-2 py-0.5 font-medium text-slate-ink text-xs tabular-nums">
								{t("vocabulary.explore.listCount", { count: lists.length })}
							</span>
						</div>
						<div className="grid grid-cols-2 gap-2.5 sm:gap-3">
							{lists.map((listId) => {
								const { emoji, sets } = vocabularyLists[listId];
								return (
									<ListCard
										key={listId}
										{...setProps}
										level={level}
										title={t(`vocabulary.explore.lists.${listId}`)}
										emoji={emoji}
										cards={getCards(entriesForSet(sets[level]))}
									/>
								);
							})}
						</div>
					</section>
				))}
			</div>
		</section>
	);
}

type SetProps = Omit<ExploreProps, "items"> & {
	cards: SetCard[];
	save: ReturnType<typeof useSetSave>;
};

type SetContentProps = SetProps & {
	title: string;
	emoji?: string;
	level: CefrLevel;
};

function countSaved({ cards, save }: SetProps) {
	return cards.filter(({ item, text }) => item || save.added.has(text)).length;
}

function ListSummary({
	cards,
	level,
	saved,
}: {
	cards: SetCard[];
	level: CefrLevel;
	saved: number;
}) {
	const { t } = useTranslation("app");
	if (saved > 0) {
		return (
			<span
				className={cn(
					"text-xs tabular-nums",
					saved === cards.length ? "text-emerald-700" : "text-cobalt",
				)}
			>
				{t("vocabulary.explore.saved", { count: saved, total: cards.length })}
			</span>
		);
	}

	const word = cards.find((card) => card.kind === "word");
	const phrase = cards.find((card) => card.kind === "phrase");
	return (
		<span className="flex items-center gap-2 text-slate-ink text-xs">
			<span className="shrink-0 tabular-nums sm:border-rule-strong sm:border-e sm:pe-2">
				{t("vocabulary.explore.cardCount", { count: cards.length })}
			</span>
			<CefrBadge level={level} className="h-4 px-1 text-[10px] sm:hidden" />
			{/* Wrap the entire phrase out of view when only the word fits. */}
			<bdi
				lang="en"
				dir="ltr"
				className="hidden h-4 min-w-0 flex-wrap overflow-hidden whitespace-nowrap leading-4 sm:flex rtl:justify-end"
			>
				<span>{word?.text}</span>
				<span>, {phrase?.text}</span>
			</bdi>
		</span>
	);
}

function ListCard(props: SetContentProps & { emoji: string }) {
	const { t } = useTranslation("app");
	const { cards, emoji, level, save, title } = props;
	const saved = countSaved(props);
	const complete = saved === cards.length;
	const addLabel = complete
		? t("vocabulary.add.alreadySaved")
		: t("vocabulary.explore.add", { text: title });
	return (
		<Dialog>
			<div
				className={cn(
					"relative flex min-w-0 rounded-2xl border bg-white hover:border-rule-strong",
					RULE,
				)}
			>
				<DialogTrigger asChild>
					<button
						type="button"
						className="group flex min-w-0 flex-1 cursor-pointer flex-col items-start gap-3 rounded-2xl p-3 text-start outline-none hover:bg-[#FAFBFD] focus-visible:ring-2 focus-visible:ring-signal sm:flex-row sm:items-center sm:ps-3.5 sm:pe-14"
					>
						<VocabularyListIcon emoji={emoji} />
						<span className="flex w-full min-w-0 flex-1 flex-col justify-end gap-1">
							<span className="wrap-anywhere font-semibold text-[15px] text-ink leading-tight tracking-[-0.012em] group-hover:text-cobalt">
								{title}
							</span>
							<ListSummary cards={cards} level={level} saved={saved} />
						</span>
					</button>
				</DialogTrigger>
				<Button
					variant="ghost"
					size="icon"
					className={cn(
						"sm:-translate-y-1/2 absolute end-1.5 top-1.5 rounded-full sm:end-2 sm:top-1/2",
						complete
							? "text-emerald-700 disabled:opacity-100"
							: "text-slate-ink hover:bg-ice hover:text-cobalt",
					)}
					aria-label={addLabel}
					title={addLabel}
					disabled={complete || save.busy}
					loading={save.isSaving(cards)}
					onClick={() => save.add(cards.filter(({ item }) => !item))}
				>
					<span
						className={cn(
							"grid size-7 place-items-center rounded-full",
							complete ? "bg-emerald-50" : "bg-mist",
						)}
					>
						{complete ? <CheckIcon /> : <PlusIcon />}
					</span>
				</Button>
			</div>
			<SetContent {...props} />
		</Dialog>
	);
}

function SetContent({ title, emoji, level, ...props }: SetContentProps) {
	const { t } = useTranslation("app");
	return (
		<DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
			<DialogHeader
				className={cn(
					"flex-row items-center gap-3 border-b px-4 py-4 pe-14 sm:ps-5",
					RULE,
				)}
			>
				<VocabularyListIcon emoji={emoji} />
				<div className="min-w-0">
					<DialogTitle className="wrap-anywhere flex flex-wrap items-center gap-2 leading-tight group-data-[close-button=true]/dialog:pe-0">
						<bdi className="line-clamp-2 min-w-0" title={title}>
							{title}
						</bdi>
						<CefrBadge level={level} />
					</DialogTitle>
					<DialogDescription aria-live="polite" className="mt-0.5 tabular-nums">
						{t("vocabulary.explore.saved", {
							count: countSaved(props),
							total: props.cards.length,
						})}
					</DialogDescription>
				</div>
			</DialogHeader>
			<SetCards {...props} />
		</DialogContent>
	);
}

function SetCards({ cards, save, onPractice }: SetProps) {
	const { t } = useTranslation("app");
	const audio = useVocabularyAudio();
	const missing = cards.filter(({ item }) => !item);
	const saved = cards.flatMap(({ item }) => (item ? [item] : []));
	const practiceCount = Math.min(
		saved.filter((item) => item.isDue).length || saved.length,
		VOCABULARY_SESSION_SIZE,
	);
	return (
		<>
			<div className="min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-5">
				{(["word", "phrase"] as const).map((kind) => {
					const group = cards.filter((entry) => entry.kind === kind);
					if (!group.length) return null;
					return (
						<section key={kind} className="pt-4 pb-1">
							<h3 className="font-semibold text-[#5B6478] text-sm">
								{t(kind === "word" ? "vocabulary.words" : "vocabulary.phrases")}
							</h3>
							<ul className="divide-y divide-ink/[0.06]">
								{group.map((entry) => (
									<EntryRow
										key={entry.text}
										entry={entry}
										audio={audio}
										save={save}
										onAdd={() => save.add([entry])}
									/>
								))}
							</ul>
						</section>
					);
				})}
			</div>
			<div className={cn("space-y-2 border-t p-4 sm:px-5", RULE)}>
				<div className="flex flex-wrap gap-2">
					{saved.length > 0 && (
						<DialogClose asChild>
							<Button
								size="lg"
								variant={missing.length ? "outline" : "default"}
								className="flex-1"
								disabled={save.busy}
								onClick={() => onPractice(saved)}
							>
								<LayersIcon />
								{t("vocabulary.explore.practice", { count: practiceCount })}
							</Button>
						</DialogClose>
					)}
					{missing.length > 0 && (
						<Button
							size="lg"
							className="flex-1"
							disabled={save.busy}
							loading={save.batch && save.isSaving(cards)}
							onClick={() => save.add(missing)}
						>
							<PlusIcon />
							{t("vocabulary.explore.addAll", { count: missing.length })}
						</Button>
					)}
				</div>
			</div>
		</>
	);
}

function EntryRow({
	entry,
	audio,
	save,
	onAdd,
}: {
	entry: SetCard;
	audio: ReturnType<typeof useVocabularyAudio>;
	save: SetProps["save"];
	onAdd: () => void;
}) {
	const { t } = useTranslation("app");
	const { text, item, meaning } = entry;
	const added = !!item || save.added.has(text);
	const label = added
		? t("vocabulary.add.alreadySaved")
		: t("vocabulary.explore.add", { text });
	const translation = item?.translation?.trim();
	return (
		<li className="flex items-center gap-2 py-2.5 sm:gap-3">
			<ListenButton
				audio={audio}
				clip={{ id: text, text, audioUrl: item?.audioUrl }}
				className="size-10"
			/>
			<div className="wrap-anywhere min-w-0 flex-1">
				<p className="font-semibold text-[15px]">
					<bdi lang="en" dir="ltr">
						{text}
					</bdi>
				</p>
				<p className="text-[#5B6478] text-sm">
					{translation && normalize(translation) !== normalize(text) ? (
						<bdi>{translation}</bdi>
					) : (
						<bdi lang="en">{meaning}</bdi>
					)}
				</p>
			</div>
			<Button
				size="icon"
				variant={added ? "ghost" : "outline"}
				title={label}
				aria-label={label}
				disabled={save.busy || added}
				loading={save.current === text}
				className={cn(
					"rounded-full",
					added && "text-emerald-700 disabled:opacity-100",
				)}
				onClick={onAdd}
			>
				{added ? <CheckIcon /> : <PlusIcon />}
			</Button>
		</li>
	);
}
