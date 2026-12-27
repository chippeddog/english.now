import type { AddVocabularyResult } from "@english.now/api/services/vocabulary-catalog";
import { useTranslation } from "@english.now/i18n";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import { PlusIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useIsMobileSheet } from "@/hooks/use-is-mobile-sheet";
import { useTRPC } from "@/utils/trpc";

export type SavedVocabulary = Exclude<
	AddVocabularyResult,
	{ status: "rejected" }
>;

type AddFormProps = {
	initialText: string;
	onSaved: (item: SavedVocabulary) => void;
	onCancel: () => void;
};

const TITLE_CLASS =
	"font-geist-serif font-normal text-2xl leading-[1.15] tracking-[-0.025em] [overflow-wrap:anywhere]";

export default function AddVocabularyDialog({
	open,
	onOpenChange,
	...formProps
}: Omit<AddFormProps, "onCancel"> & {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { t } = useTranslation("app");
	const isMobile = useIsMobileSheet(open);

	// Mounted with the dialog, so every opening starts fresh.
	const form = <AddForm {...formProps} onCancel={() => onOpenChange(false)} />;

	if (isMobile) {
		return (
			<Drawer open={open} onOpenChange={onOpenChange} autoFocus>
				<DrawerContent className="mx-auto w-full max-w-lg pb-[env(safe-area-inset-bottom)]">
					<div className="overflow-y-auto overscroll-contain px-5 pt-4 pb-5">
						<DrawerHeader className="p-0 pb-5 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-start">
							<DrawerTitle className={TITLE_CLASS}>
								{t("vocabulary.add.title")}
							</DrawerTitle>
							<DrawerDescription>
								{t("vocabulary.add.description")}
							</DrawerDescription>
						</DrawerHeader>
						{form}
					</div>
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
				<DialogHeader>
					<DialogTitle className={TITLE_CLASS}>
						{t("vocabulary.add.title")}
					</DialogTitle>
					<DialogDescription>
						{t("vocabulary.add.description")}
					</DialogDescription>
				</DialogHeader>
				{form}
			</DialogContent>
		</Dialog>
	);
}

function AddForm({ initialText, onSaved, onCancel }: AddFormProps) {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const queryClient = useQueryClient();
	const [text, setText] = useState(initialText);

	const add = useMutation(
		trpc.vocabulary.add.mutationOptions({
			// These also run when the learner closed the dialog while it was saving.
			onSuccess: (result) => {
				if (result.status === "rejected") return;
				void queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.pathKey(),
				});
				if (result.status === "added") {
					toast.success(t("vocabulary.add.added", { text: result.text }));
				} else {
					toast.info(t("vocabulary.add.alreadySaved"));
				}
			},
			onError: () => {
				toast.error(t("vocabulary.add.error"));
			},
		}),
	);
	const rejected = add.data?.status === "rejected" ? add.data : null;
	const suggestion = rejected?.suggestion;

	function submit(value: string) {
		if (!value.trim() || add.isPending) return;
		add.mutate(
			{ text: value, source: "manual" },
			{
				onSuccess: (result) => {
					if (result.status !== "rejected") onSaved(result);
				},
			},
		);
	}

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				submit(text);
			}}
			className="space-y-4"
		>
			<div className="space-y-2">
				<Label htmlFor="add-vocab-input" className="font-medium text-sm">
					{t("vocabulary.add.label")}
				</Label>
				<Input
					id="add-vocab-input"
					aria-invalid={Boolean(rejected) && !suggestion}
					aria-describedby={rejected ? "add-vocab-feedback" : undefined}
					lang="en"
					dir="auto"
					autoComplete="off"
					autoCapitalize="none"
					maxLength={300}
					placeholder={t("vocabulary.add.placeholder")}
					value={text}
					onChange={(event) => {
						if (!add.isIdle) add.reset();
						setText(event.target.value);
					}}
					readOnly={add.isPending}
					className="h-11 rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] text-base placeholder:text-[#5B6478] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25 sm:text-sm"
				/>
				{suggestion ? (
					<div
						id="add-vocab-feedback"
						role="alert"
						className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF] py-1 ps-3 pe-1 text-sm"
					>
						<span className="wrap-anywhere min-w-0 py-1 text-[#172033]">
							{t("vocabulary.add.didYouMean", { text: suggestion })}
						</span>
						<button
							type="button"
							onClick={() => {
								setText(suggestion);
								submit(suggestion);
							}}
							className="ms-auto min-h-9 shrink-0 cursor-pointer rounded-lg px-2 font-semibold text-[#0062CC] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-cobalt"
						>
							{t("vocabulary.add.acceptSuggestion")}
						</button>
					</div>
				) : rejected ? (
					<p
						id="add-vocab-feedback"
						role="alert"
						className="text-red-700 text-sm"
					>
						{t("vocabulary.add.invalid")}
					</p>
				) : null}
			</div>

			<DialogFooter>
				<Button type="button" variant="outline" size="lg" onClick={onCancel}>
					{t("vocabulary.add.cancel")}
				</Button>
				<Button
					type="submit"
					variant="cobalt"
					size="lg"
					disabled={!text.trim()}
					loading={add.isPending}
				>
					<PlusIcon className="size-4" />
					{t("vocabulary.add.submit")}
				</Button>
			</DialogFooter>
		</form>
	);
}
