import { useTranslation } from "@english.now/i18n";
import { CornerDownLeft, Lightbulb, Loader2 } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { Listen } from "@/components/conversation/review/report-audio";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Exercise, type Item, wordHint } from "./lesson";
import { Slip } from "./slip";

export const primary =
	"h-auto min-h-12 max-w-full cursor-pointer whitespace-normal rounded-xl bg-[#0062CC] px-6 py-3 text-base text-white hover:bg-[#0056B3] has-[>svg]:px-5";
const sentence =
	"font-medium text-[22px] leading-relaxed tracking-[-0.015em] sm:text-[26px]";
export const exerciseTitle =
	"mt-4 mb-6 text-balance font-geist-serif text-[30px] leading-[1.16] tracking-[-0.03em] outline-none sm:mb-7 sm:text-[38px]";

export function Correction({ item }: { item: Item }) {
	const { t } = useTranslation("app");
	return (
		<div className="flex items-center justify-between gap-3 rounded-2xl border border-[#28A4FE]/25 bg-[#EEF7FF] py-3 ps-4 pe-3">
			<p
				lang="en"
				dir="ltr"
				className="min-w-0 text-lg leading-relaxed sm:text-xl"
			>
				{item.gap.before}
				<strong className="font-semibold text-[#0062CC]">
					{item.gap.answer}
				</strong>
				{item.gap.after}
			</p>
			<Listen
				id={item.key}
				text={item.correction}
				label={t("bank.listen")}
				className="bg-white"
			/>
		</div>
	);
}

export function Original({ item }: { item: Item }) {
	const { t } = useTranslation("app");
	return (
		<div>
			<p className="mb-1.5 font-medium text-[#5B6478]">
				{t(
					item.sourceType === "conversation"
						? "report.youSaid"
						: "journey.answer",
				)}
			</p>
			<p id="exercise-quote" lang="en" dir="ltr" className={sentence}>
				“{item.kind === "phrase" ? item.source : <Slip item={item} />}”
			</p>
		</div>
	);
}

export function Writing({
	item,
	task,
	pending = false,
	submit,
	clearError,
}: {
	item: Item;
	task: Exclude<Exercise["task"], "speak"> | "retry";
	pending?: boolean;
	submit: (text: string) => void;
	clearError?: () => void;
}) {
	const { t } = useTranslation("app");
	const [text, setText] = useState("");
	const [hint, setHint] = useState(false);
	const field = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
	const { before, after, answer } = item.gap;
	const fill = task === "fill" || task === "retry";
	const recall = task === "recall";
	const canSubmit = !pending && Boolean(text.trim());
	useEffect(() => {
		if (window.matchMedia("(pointer: fine)").matches) {
			field.current?.focus({ preventScroll: true });
		}
	}, []);
	const common = {
		ref: (element: HTMLTextAreaElement | HTMLInputElement | null) => {
			field.current = element;
		},
		lang: "en",
		dir: "ltr",
		autoComplete: "off",
		autoCapitalize: "off",
		autoCorrect: "off",
		spellCheck: false,
		"aria-describedby": "exercise-prompt exercise-quote",
		maxLength: 5000,
		disabled: pending,
		value: text,
		onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
			clearError?.();
			setText(event.target.value);
		},
	};
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				if (canSubmit) submit(text.trim());
			}}
		>
			{fill && /[\p{L}\p{N}]/u.test(before + after) ? (
				<span id="exercise-quote" className="sr-only" lang="en" dir="ltr">
					{before} … {after}
				</span>
			) : (
				<Original item={item} />
			)}
			{fill ? (
				<p className={cn(sentence, "py-6 leading-[2.2]")} lang="en" dir="ltr">
					{before}
					<input
						{...common}
						aria-label={t("bank.answer")}
						size={Math.max(6, Math.min(28, text.length + 1))}
						className="max-w-full rounded-t-lg border-[#0062CC] border-b-2 bg-[#EEF7FF] px-2 text-center text-[#0062CC] leading-[1.8] caret-[#0062CC] outline-none focus:ring-2 focus:ring-[#0062CC]/20"
					/>
					{after}
				</p>
			) : (
				<label className="mt-7 block font-medium sm:mt-10">
					{t(recall ? "report.draft" : "report.correction")}
					<textarea
						{...common}
						rows={3}
						placeholder={t("grammar.answerPlaceholder")}
						className="mt-3 block max-h-64 min-h-28 w-full resize-none rounded-2xl border-2 border-[#172033]/20 p-4 font-normal text-lg leading-7 outline-none [field-sizing:content] placeholder:text-[#5B6478] focus:border-[#0062CC] focus:ring-4 focus:ring-[#EEF7FF] sm:min-h-30 sm:text-xl"
						onKeyDown={(event) => {
							if (
								event.key === "Enter" &&
								!event.shiftKey &&
								!event.nativeEvent.isComposing
							) {
								event.preventDefault();
								if (!event.repeat) event.currentTarget.form?.requestSubmit();
							}
						}}
					/>
				</label>
			)}
			{hint && (
				<div
					className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#F5F7FA] py-2 ps-4 pe-2"
					aria-live="polite"
				>
					<p lang="en" dir="ltr" className="min-w-0 text-lg">
						{before}
						<span className="font-medium text-[#0062CC] tracking-wide">
							{wordHint(answer)}
						</span>
						{after}
					</p>
					{task !== "retry" && (
						<Listen
							id="hint"
							text={item.correction}
							label={t("bank.listen")}
							className="bg-white"
						/>
					)}
				</div>
			)}
			<div className="mt-5 flex flex-wrap items-center justify-between gap-3 sm:mt-6">
				<button
					type="button"
					className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg font-medium text-[#0062CC] focus-visible:outline-[#0062CC]"
					aria-expanded={hint}
					onClick={() => {
						setHint(!hint);
						field.current?.focus({ preventScroll: true });
					}}
				>
					<Lightbulb className="size-5" aria-hidden />
					{t(hint ? "vocabulary.session.hideHint" : "grammar.hint.show")}
				</button>
				<Button
					size="lg"
					type="submit"
					disabled={!canSubmit}
					className={cn(primary, "ms-auto")}
				>
					{pending && <Loader2 className="motion-safe:animate-spin" />}
					{t(recall || task === "retry" ? "bank.reveal" : "bank.check")}
					<CornerDownLeft className="hidden size-4 sm:block" aria-hidden />
				</Button>
			</div>
		</form>
	);
}

export function Attempt({ text }: { text: string }) {
	const { t } = useTranslation("app");
	return (
		<div>
			<p className="mb-1.5 font-medium text-[#5B6478]">
				{t("grammar.yourAnswer")}
			</p>
			<p lang="en" dir="ltr" className={sentence}>
				{text}
			</p>
		</div>
	);
}
