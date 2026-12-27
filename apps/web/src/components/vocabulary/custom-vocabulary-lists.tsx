import type { AppRouter } from "@english.now/api/routers/index";
import { useTranslation } from "@english.now/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import { type ReactNode, useId, useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	LayersIcon,
	LoaderIcon,
	SparklesIcon,
	TrashIcon,
} from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { CefrLevel } from "@/types/lesson";
import { useTRPC } from "@/utils/trpc";

export type VocabularyList =
	inferRouterOutputs<AppRouter>["vocabulary"]["getLists"][number];

type ListProps = {
	level: CefrLevel;
	renderList: (list: VocabularyList) => ReactNode;
};

const formats = ["words", "phrases", "mixed"] as const;

export function CreateListDialog({ level, renderList }: ListProps) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const topicId = useId();
	const [topic, setTopic] = useState("");
	const [format, setFormat] = useState<(typeof formats)[number]>("mixed");
	const create = useMutation(
		trpc.vocabulary.createList.mutationOptions({
			onSuccess: (list) => {
				void queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.getLists.queryKey({ level: list.level }),
				});
			},
		}),
	);

	return (
		<Dialog
			onOpenChange={(open) => {
				if (open && !create.isPending) {
					if (create.isSuccess) setTopic("");
					create.reset();
				}
			}}
		>
			<DialogTrigger asChild>
				<Button
					variant="cobalt"
					size="lg"
					className="rounded-full shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]"
				>
					<SparklesIcon aria-hidden />
					{t("vocabulary.explore.createButton")}
				</Button>
			</DialogTrigger>
			{create.data ? (
				renderList(create.data)
			) : (
				<DialogContent className="max-h-[90dvh] overflow-y-auto p-5 sm:max-w-md sm:p-6">
					<DialogHeader>
						<DialogTitle>{t("vocabulary.explore.create")}</DialogTitle>
						<DialogDescription>
							{t("vocabulary.explore.description", { level })}
						</DialogDescription>
					</DialogHeader>
					<form
						className="flex min-w-0 flex-col gap-5"
						onSubmit={(event) => {
							event.preventDefault();
							if (!topic.trim() || create.isPending) return;
							create.mutate({ topic: topic.trim(), level, format });
						}}
					>
						<div className="space-y-2">
							<label
								htmlFor={topicId}
								className="block font-medium text-ink text-sm"
							>
								{t("vocabulary.explore.topic")}
							</label>
							<Input
								id={topicId}
								value={topic}
								onChange={(event) => setTopic(event.target.value)}
								placeholder={t("vocabulary.explore.example")}
								dir="auto"
								required
								maxLength={100}
								disabled={create.isPending}
								className="h-11 rounded-[10px] border-rule-strong shadow-none focus-visible:border-cobalt focus-visible:ring-signal/25"
							/>
						</div>
						<fieldset className="min-w-0" disabled={create.isPending}>
							<legend className="mb-2 font-medium text-ink text-sm">
								{t("vocabulary.explore.include")}
							</legend>
							<div className="grid grid-cols-3 gap-1 rounded-xl bg-mist p-1">
								{formats.map((value) => (
									<Button
										key={value}
										variant="ghost"
										className={cn(
											"px-1 text-[#5B6478]",
											format === value &&
												"bg-white text-cobalt shadow-sm hover:bg-white hover:text-cobalt",
										)}
										aria-pressed={format === value}
										onClick={() => setFormat(value)}
									>
										{value === "mixed"
											? t("vocabulary.explore.both")
											: t(`vocabulary.${value}`)}
									</Button>
								))}
							</div>
						</fieldset>
						{create.isError && (
							<p role="alert" className="text-destructive text-sm">
								{create.error.data?.code === "TOO_MANY_REQUESTS"
									? t("vocabulary.explore.rateLimit")
									: t("vocabulary.explore.createError")}
							</p>
						)}
						<Button
							type="submit"
							variant="cobalt"
							size="lg"
							disabled={!topic.trim() || create.isPending}
							aria-busy={create.isPending}
						>
							{create.isPending ? (
								<LoaderIcon aria-hidden className="motion-safe:animate-spin" />
							) : (
								<SparklesIcon aria-hidden />
							)}
							<span aria-live="polite">
								{create.isPending
									? t("vocabulary.explore.creating")
									: t("vocabulary.explore.generate")}
							</span>
						</Button>
					</form>
				</DialogContent>
			)}
		</Dialog>
	);
}

export function CustomLists({ level, renderList }: ListProps) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const options = trpc.vocabulary.getLists.queryOptions({ level });
	const lists = useQuery(options);
	const remove = useMutation(
		trpc.vocabulary.deleteList.mutationOptions({
			onSuccess: () =>
				queryClient.invalidateQueries({ queryKey: options.queryKey }),
			onError: () => toast.error(t("vocabulary.explore.deleteError")),
		}),
	);

	if (lists.isError && !lists.data) {
		return (
			<Button
				variant="outline"
				className="mb-5"
				onClick={() => lists.refetch()}
			>
				{t("vocabulary.explore.retryLists")}
			</Button>
		);
	}
	if (!lists.data?.length) return null;
	return (
		<section className="mb-6">
			<h2 className="mb-3 font-semibold text-ink text-lg">
				{t("vocabulary.explore.myLists")}
			</h2>
			<ul className="grid gap-2 sm:grid-cols-2">
				{lists.data.map((list) => (
					<li
						key={list.id}
						className="flex min-w-0 items-center rounded-2xl border border-rule-strong pe-1 sm:only:col-span-full"
					>
						<Dialog>
							<DialogTrigger asChild>
								<button
									type="button"
									className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl p-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-signal"
								>
									<span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF7FF] text-cobalt">
										<LayersIcon className="size-5" aria-hidden />
									</span>
									<span className="min-w-0">
										<bdi className="block truncate font-semibold text-[15px] text-ink group-hover:text-cobalt">
											{list.title}
										</bdi>
										<bdi
											lang="en"
											dir="ltr"
											className="block truncate text-[#5B6478] text-sm"
										>
											{list.entries
												.slice(0, 2)
												.map((entry) => entry.text)
												.join(", ")}
										</bdi>
									</span>
								</button>
							</DialogTrigger>
							{renderList(list)}
						</Dialog>
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button
									size="icon"
									variant="ghost"
									className="text-[#5B6478] hover:text-destructive"
									disabled={remove.isPending}
									aria-label={t("vocabulary.explore.remove", {
										title: list.title,
									})}
								>
									<TrashIcon aria-hidden />
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle className="wrap-anywhere">
										{t("vocabulary.explore.remove", { title: list.title })}
									</AlertDialogTitle>
									<AlertDialogDescription>
										{t("vocabulary.explore.removeHint")}
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel>
										{t("vocabulary.itemRow.cancel")}
									</AlertDialogCancel>
									<AlertDialogAction
										variant="destructive"
										onClick={() => remove.mutate({ id: list.id })}
									>
										{t("vocabulary.itemRow.delete")}
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					</li>
				))}
			</ul>
		</section>
	);
}
