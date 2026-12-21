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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const PART_OF_SPEECH_OPTIONS = [
	"noun",
	"verb",
	"adjective",
	"adverb",
	"pronoun",
	"preposition",
	"conjunction",
	"interjection",
	"determiner",
	"other",
] as const;

type ResettableField =
	| "partOfSpeech"
	| "translation"
	| "definition"
	| "exampleSentence";

export interface EditWordValues {
	partOfSpeech?: string | null;
	definition?: string | null;
	exampleSentence?: string | null;
	translation?: string | null;
}

export interface EditWordTarget {
	lemma: string;
	partOfSpeech: string | null;
	definition: string;
	exampleSentence: string | null;
	translation: string | null;
	customPartOfSpeech: string | null;
	customDefinition: string | null;
	customExampleSentence: string | null;
	customTranslation: string | null;
}

export default function EditWordDialog({
	open,
	onOpenChange,
	target,
	onSubmit,
	isPending,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	target: EditWordTarget | null;
	onSubmit: (values: EditWordValues) => void;
	isPending: boolean;
}) {
	const { t } = useTranslation("app");
	const [partOfSpeech, setPartOfSpeech] = useState("");
	const [definition, setDefinition] = useState("");
	const [exampleSentence, setExampleSentence] = useState("");
	const [translation, setTranslation] = useState("");
	const [resetFields, setResetFields] = useState<Set<ResettableField>>(
		() => new Set(),
	);

	useEffect(() => {
		if (!target) return;
		setPartOfSpeech(target.partOfSpeech ?? "");
		setDefinition(target.definition ?? "");
		setExampleSentence(target.exampleSentence ?? "");
		setTranslation(target.translation ?? "");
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
		const next: EditWordValues = {};

		if (resetFields.has("partOfSpeech")) {
			next.partOfSpeech = null;
		} else {
			const trimmedPos = partOfSpeech.trim();
			const effectivePos = target.partOfSpeech ?? "";
			if (trimmedPos && trimmedPos !== effectivePos) {
				next.partOfSpeech = trimmedPos;
			} else if (!trimmedPos && target.customPartOfSpeech) {
				next.partOfSpeech = null;
			}
		}

		if (resetFields.has("definition")) {
			next.definition = null;
		} else {
			const trimmedDef = definition.trim();
			if (trimmedDef && trimmedDef !== (target.definition ?? "")) {
				next.definition = trimmedDef;
			} else if (!trimmedDef && target.customDefinition) {
				next.definition = null;
			}
		}

		if (resetFields.has("exampleSentence")) {
			next.exampleSentence = null;
		} else {
			const trimmedExample = exampleSentence.trim();
			if (trimmedExample && trimmedExample !== (target.exampleSentence ?? "")) {
				next.exampleSentence = trimmedExample;
			} else if (!trimmedExample && target.customExampleSentence) {
				next.exampleSentence = null;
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

		onSubmit(next);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl border-[rgba(23,32,51,0.08)] p-6 sm:max-w-md">
				<DialogHeader className="text-left">
					<DialogTitle className="font-geist-serif font-normal text-2xl text-[#172033] leading-[1.15] tracking-[-0.025em] [overflow-wrap:anywhere]">
						{t("vocabulary.edit.wordTitle", { text: target.lemma })}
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
							<Label htmlFor="edit-word-pos" className="text-[#172033] text-sm">
								{t("vocabulary.edit.partOfSpeech")}
							</Label>
							{target.customPartOfSpeech ? (
								<button
									type="button"
									onClick={() => toggleReset("partOfSpeech")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("partOfSpeech")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("partOfSpeech") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Select
								value={partOfSpeech}
								onValueChange={(value) => {
									clearReset("partOfSpeech");
									setPartOfSpeech(value);
								}}
							>
								<SelectTrigger
									id="edit-word-pos"
									className="h-10 w-full rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033]"
								>
									<SelectValue
										placeholder={t("vocabulary.edit.partOfSpeechPlaceholder")}
									/>
								</SelectTrigger>
								<SelectContent className="rounded-xl">
									{PART_OF_SPEECH_OPTIONS.map((pos) => (
										<SelectItem key={pos} value={pos}>
											{pos}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						)}
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between gap-2">
							<Label
								htmlFor="edit-word-translation"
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
								id="edit-word-translation"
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
								htmlFor="edit-word-definition"
								className="text-[#172033] text-sm"
							>
								{t("vocabulary.edit.definition")}
							</Label>
							{target.customDefinition ? (
								<button
									type="button"
									onClick={() => toggleReset("definition")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("definition")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("definition") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Textarea
								id="edit-word-definition"
								lang="en"
								dir="ltr"
								rows={2}
								value={definition}
								onChange={(e) => {
									clearReset("definition");
									setDefinition(e.target.value);
								}}
								className="rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white text-[#172033] focus-visible:border-[#28A4FE] focus-visible:ring-[#28A4FE]/25"
							/>
						)}
					</div>

					<div className="space-y-1.5">
						<div className="flex items-center justify-between gap-2">
							<Label
								htmlFor="edit-word-example"
								className="text-[#172033] text-sm"
							>
								{t("vocabulary.edit.exampleSentence")}
							</Label>
							{target.customExampleSentence ? (
								<button
									type="button"
									onClick={() => toggleReset("exampleSentence")}
									className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#0062CC] text-xs hover:underline"
								>
									<RotateCcwIcon className="size-3" />
									{resetFields.has("exampleSentence")
										? t("vocabulary.edit.undoReset")
										: t("vocabulary.edit.resetDefault")}
								</button>
							) : null}
						</div>
						{resetFields.has("exampleSentence") ? (
							<p className="rounded-[10px] border border-[#28A4FE]/25 bg-[#EEF7FF] px-3 py-2 text-[#0062CC] text-xs">
								{t("vocabulary.edit.resetPendingHint")}
							</p>
						) : (
							<Textarea
								id="edit-word-example"
								lang="en"
								dir="ltr"
								rows={2}
								value={exampleSentence}
								onChange={(e) => {
									clearReset("exampleSentence");
									setExampleSentence(e.target.value);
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
