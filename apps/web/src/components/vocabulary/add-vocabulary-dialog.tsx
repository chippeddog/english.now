import { useTranslation } from "@english.now/i18n";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { LoaderIcon, PlusIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import Explore from "./explore";
import type { VocabItem } from "./types";

export type AddVocabKind = "word" | "phrase";

export default function AddVocabularyDialog({
	open,
	items,
	onOpenChange,
	kind,
	onKindChange,
	value,
	onValueChange,
	invalid,
	onSubmit,
	isPending,
	addsRemaining,
	isPro,
}: {
	open: boolean;
	items: VocabItem[];
	onOpenChange: (open: boolean) => void;
	kind: AddVocabKind;
	onKindChange: (kind: AddVocabKind) => void;
	value: string;
	onValueChange: (value: string) => void;
	invalid: boolean;
	onSubmit: (source: "manual" | "explore") => void;
	isPending: boolean;
	addsRemaining: number | null;
	isPro: boolean;
}) {
	const { t } = useTranslation("app");
	const inputRef = useRef<HTMLInputElement>(null);
	const picked = useRef<string | null>(null);

	useEffect(() => {
		if (!open) {
			picked.current = null;
			return;
		}
		const id = window.requestAnimationFrame(() => {
			inputRef.current?.focus();
		});
		return () => window.cancelAnimationFrame(id);
	}, [open, kind]);

	const trimmed = value.trim();
	const hasMultipleWords = /\s+/.test(trimmed);
	const showPhraseSuggestion = kind === "word" && hasMultipleWords;
	const showWordSuggestion =
		kind === "phrase" && trimmed.length > 0 && !hasMultipleWords;

	const quotaText =
		isPro || addsRemaining == null
			? null
			: addsRemaining === 0
				? t("vocabulary.add.limitReached")
				: t("vocabulary.add.addsLeft", { count: addsRemaining });

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl border-[rgba(23,32,51,0.08)] p-6 sm:max-w-md">
				<DialogHeader className="text-left">
					<DialogTitle className="font-geist-serif font-normal text-2xl text-[#172033] leading-[1.15] tracking-[-0.025em] [overflow-wrap:anywhere]">
						{t("vocabulary.add.title")}
					</DialogTitle>
					<DialogDescription className="text-[#5B6478] text-sm leading-relaxed">
						{t("vocabulary.add.description")}
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={(e) => {
						e.preventDefault();
						if (trimmed && !isPending)
							onSubmit(picked.current === trimmed ? "explore" : "manual");
					}}
					className="space-y-4 pt-1"
				>
					<fieldset
						aria-label={t("vocabulary.add.title")}
						className="grid grid-cols-2 gap-1 rounded-xl bg-[#F5F7FA] p-1"
					>
						{(["word", "phrase"] as const).map((option) => {
							const active = kind === option;
							return (
								<button
									key={option}
									type="button"
									disabled={isPending}
									aria-pressed={active}
									onClick={() => onKindChange(option)}
									className={cn(
										"h-8.5 cursor-pointer rounded-lg font-medium text-sm outline-none transition-all focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px]",
										active
											? "bg-white text-[#172033] shadow-[0_1px_2px_rgba(23,32,51,0.08)]"
											: "text-[#5B6478] hover:text-[#172033]",
									)}
								>
									{option === "word"
										? t("vocabulary.add.typeWord")
										: t("vocabulary.add.typePhrase")}
								</button>
							);
						})}
					</fieldset>

					<div className="space-y-2">
						<Label
							htmlFor="add-vocab-input"
							className="font-medium text-[#172033] text-sm"
						>
							{kind === "word"
								? t("vocabulary.add.wordLabel")
								: t("vocabulary.add.phraseLabel")}
						</Label>
						<Input
							ref={inputRef}
							id="add-vocab-input"
							aria-invalid={invalid}
							aria-describedby={invalid ? "add-vocab-error" : undefined}
							lang="en"
							dir="ltr"
							autoComplete="off"
							placeholder={
								kind === "word"
									? t("vocabulary.add.wordPlaceholder")
									: t("vocabulary.add.phrasePlaceholder")
							}
							value={value}
							onChange={(e) => onValueChange(e.target.value)}
							disabled={isPending}
							className="h-11 rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] text-base placeholder:text-[#5B6478] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25 sm:text-sm"
						/>

						{invalid ? (
							<p
								id="add-vocab-error"
								role="alert"
								className="text-red-700 text-sm"
							>
								{kind === "word"
									? t("vocabulary.add.invalidWord")
									: t("vocabulary.add.invalidPhrase")}
							</p>
						) : null}
						{showPhraseSuggestion ? (
							<div className="flex items-center justify-between gap-2 rounded-xl border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-xs">
								<span className="text-[#0062CC]">
									{t("vocabulary.add.switchToPhraseHint")}
								</span>
								<button
									type="button"
									onClick={() => onKindChange("phrase")}
									className="shrink-0 cursor-pointer font-semibold text-[#0062CC] underline underline-offset-2"
								>
									{t("vocabulary.add.switchAction")}
								</button>
							</div>
						) : showWordSuggestion ? (
							<div className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(23,32,51,0.08)] bg-[#F5F7FA] px-3 py-2 text-xs">
								<span className="text-[#5B6478]">
									{t("vocabulary.add.switchToWordHint")}
								</span>
								<button
									type="button"
									onClick={() => onKindChange("word")}
									className="shrink-0 cursor-pointer font-semibold text-[#172033] underline underline-offset-2"
								>
									{t("vocabulary.add.switchAction")}
								</button>
							</div>
						) : null}

						{!trimmed ? (
							<Explore
								kind={kind}
								items={items}
								onPick={(text) => {
									picked.current = text;
									onValueChange(text);
									inputRef.current?.focus();
								}}
							/>
						) : null}
						{quotaText ? (
							<p className="text-[#5B6478] text-xs">{quotaText}</p>
						) : null}
					</div>

					<DialogFooter className="pt-1">
						<DialogClose asChild>
							<Button
								type="button"
								variant="outline"
								className="cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
							>
								{t("vocabulary.add.cancel")}
							</Button>
						</DialogClose>
						<Button
							type="submit"
							disabled={!trimmed || isPending}
							className="h-11 cursor-pointer rounded-xl bg-[#0062CC] font-semibold text-white hover:bg-[#0056B3]"
						>
							{isPending ? (
								<LoaderIcon className="size-4 motion-safe:animate-spin" />
							) : (
								<PlusIcon className="size-4" />
							)}
							{isPending
								? t("vocabulary.add.adding")
								: kind === "word"
									? t("vocabulary.add.submitWord")
									: t("vocabulary.add.submitPhrase")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
