import { useTranslation } from "@english.now/i18n";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { LoaderIcon, RotateCcwIcon } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ResettableField =
	| "meaning"
	| "translation"
	| "literalTranslation"
	| "exampleUsage";

export interface EditPhraseValues {
	meaning?: string | null;
	exampleUsage?: string | null;
	translation?: string | null;
	literalTranslation?: string | null;
}

export interface EditPhraseTarget {
	text: string;
	meaning: string;
	exampleUsage: string | null;
	translation: string | null;
	literalTranslation: string | null;
	customMeaning: string | null;
	customExampleUsage: string | null;
	customTranslation: string | null;
	customLiteralTranslation: string | null;
}

export default function EditPhraseDialog({
	open,
	onOpenChange,
	target,
	onSubmit,
	isPending,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	target: EditPhraseTarget | null;
	onSubmit: (values: EditPhraseValues) => void;
	isPending: boolean;
}) {
	const { t } = useTranslation("app");
	const [meaning, setMeaning] = useState("");
	const [translation, setTranslation] = useState("");
	const [literalTranslation, setLiteralTranslation] = useState("");
	const [exampleUsage, setExampleUsage] = useState("");
	const [resetFields, setResetFields] = useState<Set<ResettableField>>(
		() => new Set(),
	);

	useEffect(() => {
		if (!target) return;
		setMeaning(target.meaning ?? "");
		setTranslation(target.translation ?? "");
		setLiteralTranslation(target.literalTranslation ?? "");
		setExampleUsage(target.exampleUsage ?? "");
		setResetFields(new Set());
	}, [target]);

	if (!target) return null;

	const toggleReset = (field: ResettableField) => {
		setResetFields((prev) => {
			const next = new Set(prev);
			if (next.has(field)) {
				next.delete(field);
			} else {
				next.add(field);
			}
			return next;
		});
	};

	const clearReset = (field: ResettableField) => {
		setResetFields((prev) => {
			if (!prev.has(field)) return prev;
			const next = new Set(prev);
			next.delete(field);
			return next;
		});
	};

	const handleSave = () => {
		const next: EditPhraseValues = {};

		if (resetFields.has("meaning")) {
			next.meaning = null;
		} else {
			const trimmedMeaning = meaning.trim();
			if (trimmedMeaning && trimmedMeaning !== (target.meaning ?? "")) {
				next.meaning = trimmedMeaning;
			} else if (!trimmedMeaning && target.customMeaning) {
				next.meaning = null;
			}
		}

		if (resetFields.has("translation")) {
			next.translation = null;
		} else {
			const trimmedTranslation = translation.trim();
			if (
				trimmedTranslation &&
				trimmedTranslation !== (target.translation ?? "")
			) {
				next.translation = trimmedTranslation;
			} else if (!trimmedTranslation && target.customTranslation) {
				next.translation = null;
			}
		}

		if (resetFields.has("literalTranslation")) {
			next.literalTranslation = null;
		} else {
			const trimmedLiteral = literalTranslation.trim();
			if (
				trimmedLiteral &&
				trimmedLiteral !== (target.literalTranslation ?? "")
			) {
				next.literalTranslation = trimmedLiteral;
			} else if (!trimmedLiteral && target.customLiteralTranslation) {
				next.literalTranslation = null;
			}
		}

		if (resetFields.has("exampleUsage")) {
			next.exampleUsage = null;
		} else {
			const trimmedExample = exampleUsage.trim();
			if (trimmedExample && trimmedExample !== (target.exampleUsage ?? "")) {
				next.exampleUsage = trimmedExample;
			} else if (!trimmedExample && target.customExampleUsage) {
				next.exampleUsage = null;
			}
		}

		onSubmit(next);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl border-[rgba(23,32,51,0.08)] p-6 sm:max-w-md">
				<DialogHeader className="text-left">
					<DialogTitle className="font-geist-serif font-normal text-2xl text-[#172033] leading-[1.15] tracking-[-0.025em] [overflow-wrap:anywhere]">
						{t("vocabulary.edit.phraseTitle", { text: target.text })}
					</DialogTitle>
				</DialogHeader>

				<form
					onSubmit={(e) => {
						e.preventDefault();
						if (!isPending) handleSave();
					}}
					className="space-y-4 pt-1"
				>
					<div className="space-y-1.5">
						<div className="flex items-center justify-between gap-2">
							<Label
								htmlFor="edit-phrase-meaning"
								className="text-[#172033] text-sm"
							>
								{t("vocabulary.edit.meaning")}
							</Label>
							{target.customMeaning ? (
								<button
									type="button"
									onClick={() => toggleReset("meaning")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("meaning")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("meaning") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Textarea
								id="edit-phrase-meaning"
								lang="en"
								dir="ltr"
								rows={2}
								value={meaning}
								onChange={(e) => {
									clearReset("meaning");
									setMeaning(e.target.value);
								}}
								className="rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25"
							/>
						)}
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between gap-2">
							<Label
								htmlFor="edit-phrase-translation"
								className="text-[#172033] text-sm"
							>
								{t("vocabulary.edit.translation")}
							</Label>
							{target.customTranslation ? (
								<button
									type="button"
									onClick={() => toggleReset("translation")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("translation")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("translation") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Input
								id="edit-phrase-translation"
								value={translation}
								onChange={(e) => {
									clearReset("translation");
									setTranslation(e.target.value);
								}}
								className="h-10 rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25"
							/>
						)}
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between gap-2">
							<Label
								htmlFor="edit-phrase-literal"
								className="text-[#172033] text-sm"
							>
								{t("vocabulary.edit.literalTranslation")}
							</Label>
							{target.customLiteralTranslation ? (
								<button
									type="button"
									onClick={() => toggleReset("literalTranslation")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("literalTranslation")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("literalTranslation") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Input
								id="edit-phrase-literal"
								value={literalTranslation}
								onChange={(e) => {
									clearReset("literalTranslation");
									setLiteralTranslation(e.target.value);
								}}
								className="h-10 rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25"
							/>
						)}
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between gap-2">
							<Label
								htmlFor="edit-phrase-example"
								className="text-[#172033] text-sm"
							>
								{t("vocabulary.edit.exampleUsage")}
							</Label>
							{target.customExampleUsage ? (
								<button
									type="button"
									onClick={() => toggleReset("exampleUsage")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("exampleUsage")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("exampleUsage") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Textarea
								id="edit-phrase-example"
								lang="en"
								dir="ltr"
								rows={2}
								value={exampleUsage}
								onChange={(e) => {
									clearReset("exampleUsage");
									setExampleUsage(e.target.value);
								}}
								className="rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25"
							/>
						)}
					</div>

					<DialogFooter className="pt-1">
						<DialogClose asChild>
							<Button
								type="button"
								variant="outline"
								className="cursor-pointer rounded-xl border-[rgba(23,32,51,0.12)] bg-white font-medium text-[#172033] hover:bg-[#F5F7FA]"
							>
								{t("vocabulary.edit.cancel")}
							</Button>
						</DialogClose>
						<Button
							type="submit"
							variant="gradientBlue"
							disabled={isPending}
							className="cursor-pointer rounded-xl font-semibold"
						>
							{isPending ? (
								<LoaderIcon className="size-4 motion-safe:animate-spin" />
							) : null}
							{isPending
								? t("vocabulary.edit.saving")
								: t("vocabulary.edit.save")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
