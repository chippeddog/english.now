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
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { LEVELS } from "@/components/onboarding/onboarding-data";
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
import {
	CheckIcon,
	ChevronRightIcon,
	LayersIcon,
	PlusIcon,
	SparklesIcon,
} from "@/components/ui/icons";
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
import {
	SET_LEVELS,
	type VocabularySet,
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

function useSetSave(addsRemaining: number | null) {
	const { t } = useTranslation("app");
	const client = useTRPCClient();
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const { openDialog } = useUpgradeDialog();
	const [completed, setCompleted] = useState(0);
	const mutationKey = [...trpc.vocabulary.pathKey(), "addSet"];
	const busy = useIsMutating({ mutationKey }) > 0;
	const save = useMutation({
		mutationKey,
		onMutate: () => {
			toast.dismiss("vocabulary-set-error");
			setCompleted(0);
			return { addsRemaining };
		},
		mutationFn: async (entries: Entry[]) => {
			// Each add uses the same server quota as a manual save. Stop on the
			// first failure and refresh even a partially saved set.
			for (const [index, entry] of entries.entries()) {
				if (entry.kind === "word") {
					await client.vocabulary.addWord.mutate({
						word: entry.text,
						source: "explore",
					});
				} else {
					await client.vocabulary.addPhrase.mutate({
						phrase: entry.text,
						source: "explore",
					});
				}
				setCompleted(index + 1);
			}
		},
		onError: (error) => {
			if (error.message.includes("FREE_VOCAB_ADD_LIMIT_REACHED")) {
				openDialog();
			} else {
				toast.error(t("vocabulary.explore.saveError"), {
					id: "vocabulary-set-error",
				});
			}
		},
		onSettled: () =>
			queryClient.invalidateQueries({ queryKey: trpc.vocabulary.pathKey() }),
	});
	const pending = save.isPending ? save.variables : [];
	const initialAllowance = save.isPending ? save.context?.addsRemaining : null;
	return {
		add: save.mutate,
		busy,
		remaining:
			initialAllowance == null
				? addsRemaining
				: Math.max(0, initialAllowance - completed),
		batch: pending.length > 1,
		current: pending[completed]?.text,
		added: new Set(pending.slice(0, completed).map(({ text }) => text)),
	};
}

function Cover({
	position,
	className,
}: {
	position: string;
	className?: string;
}) {
	// The WebP is a 3 × 3 sheet. Inset each scene by 0.5% to avoid edge bleed.
	return (
		<span
			aria-hidden
			className={cn(
				"block aspect-2/1 rounded-2xl bg-[url(/images/vocabulary-topics.webp)] bg-mist bg-size-[303%_303%] bg-no-repeat",
				className,
			)}
			style={{ backgroundPosition: position }}
		/>
	);
}

type ExploreProps = {
	items: VocabItem[];
	addsRemaining: number | null;
	onPractice: (items: VocabItem[]) => void;
};

export default function VocabularyExplore({
	items,
	addsRemaining,
	onPractice,
}: ExploreProps) {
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
	const save = useSetSave(addsRemaining);

	const setProps = { save, addsRemaining, onPractice };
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
							variant={level === code ? "default" : "outline"}
							aria-pressed={level === code}
							onClick={() => setSelection(code)}
							className={cn(
								"min-h-10 rounded-[10px] px-1 tabular-nums sm:w-12",
								level !== code && "text-[#5B6478]",
							)}
						>
							{code}
						</Button>
					))}
				</fieldset>
				<CreateListDialog key={level} level={level} renderList={renderList} />
			</div>
			<CustomLists level={level} renderList={renderList} />
			<div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-6">
				{vocabularyTopics.map(({ id, position, sets }) => {
					const set = sets[level];
					return (
						<Topic
							key={id}
							{...setProps}
							level={level}
							title={t(`vocabulary.explore.topics.${id}`)}
							position={position}
							cards={getCards(entriesForSet(set))}
							preview={[
								Object.keys(set.words)[0],
								Object.keys(set.phrases)[0],
							].join(", ")}
						/>
					);
				})}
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
	position?: string;
	level: CefrLevel;
};

function countSaved({ cards, save }: SetProps) {
	return cards.filter(({ item, text }) => item || save.added.has(text)).length;
}

function Topic({
	preview,
	position,
	...props
}: SetContentProps & { position: string; preview: string }) {
	const { t } = useTranslation("app");
	return (
		<Dialog>
			<DialogTrigger asChild>
				<button
					type="button"
					className="group min-w-0 cursor-pointer self-start rounded-2xl text-start outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-4"
				>
					<Cover position={position} />
					<span className="mt-2 flex items-center gap-1 ps-0.5 sm:pe-1">
						<span className="min-w-0 flex-1">
							<span className="wrap-anywhere block font-semibold text-base text-ink leading-tight tracking-[-0.02em] group-hover:text-cobalt sm:text-lg">
								{props.title}
							</span>
							<span className="wrap-anywhere mt-0.5 block text-pretty text-[#5B6478] text-[13px] leading-snug sm:text-sm">
								<bdi lang="en" dir="ltr">
									{preview}
								</bdi>
							</span>
						</span>
						{countSaved(props) === props.cards.length ? (
							<CheckIcon
								className="size-[18px] shrink-0 text-emerald-700"
								aria-label={t("vocabulary.add.alreadySaved")}
							/>
						) : (
							<ChevronRightIcon
								aria-hidden
								className="size-[18px] shrink-0 text-[#5B6478] group-hover:text-cobalt rtl:rotate-180"
							/>
						)}
					</span>
				</button>
			</DialogTrigger>
			<SetContent {...props} position={position} />
		</Dialog>
	);
}

function SetContent({ title, position, level, ...props }: SetContentProps) {
	const { t } = useTranslation("app");
	return (
		<DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
			<DialogHeader
				className={cn(
					"flex-row items-center gap-3 border-b px-4 py-4 pe-14 sm:ps-5",
					RULE,
				)}
			>
				{position ? (
					<Cover
						position={position}
						className="w-16 shrink-0 rounded-[10px] sm:w-24"
					/>
				) : (
					<span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF7FF] text-cobalt">
						<SparklesIcon aria-hidden className="size-5" />
					</span>
				)}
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

function SetCards({ cards, save, addsRemaining, onPractice }: SetProps) {
	const { t } = useTranslation("app");
	const { openDialog } = useUpgradeDialog();
	const audio = useVocabularyAudio();
	const missing = cards.filter(({ item }) => !item);
	const saved = cards.flatMap(({ item }) => (item ? [item] : []));
	const canAddAll = addsRemaining === null || addsRemaining >= missing.length;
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
										onAdd={() =>
											addsRemaining === 0 ? openDialog() : save.add([entry])
										}
									/>
								))}
							</ul>
						</section>
					);
				})}
			</div>
			<div className={cn("space-y-2 border-t p-4 sm:px-5", RULE)}>
				{save.remaining !== null && missing.length > 0 && (
					<p className="text-center text-[#5B6478] text-sm">
						{save.remaining === 0
							? t("vocabulary.add.limitReached")
							: t("vocabulary.explore.remaining", { count: save.remaining })}
					</p>
				)}
				<div className="flex flex-wrap gap-2">
					{saved.length > 0 && (
						<DialogClose asChild>
							<Button
								size="lg"
								variant={missing.length && canAddAll ? "outline" : "default"}
								className="flex-1"
								disabled={save.busy}
								onClick={() => onPractice(saved)}
							>
								<LayersIcon />
								{t("vocabulary.explore.practice", { count: saved.length })}
							</Button>
						</DialogClose>
					)}
					{missing.length > 0 && canAddAll && (
						<Button
							size="lg"
							className="flex-1"
							disabled={save.busy}
							loading={save.batch}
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
