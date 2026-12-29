import type { CallTutor } from "@english.now/api/services/call-tutors";
import {
	TUTOR_ACTIVITIES,
	type TutorActivity,
	type TutorActivityInput,
} from "@english.now/api/services/tutor-activities";
import { useTranslation } from "@english.now/i18n";
import { type ReactElement, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	ArrowRightIcon,
	ChevronRightIcon,
	LockIcon,
	TargetIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { TopicIcon } from "./topic-icon";

const topicOptions = [
	...TUTOR_ACTIVITIES.filter((item) => item.mode === "general-conversation"),
	"custom",
] as const;
const sections = [
	{
		id: "mini-lessons",
		title: "tutor.miniLessons",
		items: TUTOR_ACTIVITIES.filter((item) => item.mode === "mini-class"),
	},
	{
		id: "roleplay",
		title: "tutor.roleplays",
		items: TUTOR_ACTIVITIES.filter((item) => item.mode === "roleplay"),
	},
] as const;

type PracticeProps = {
	tutor: CallTutor;
	locked: boolean;
	loading: boolean;
	starting: boolean;
	failed: boolean;
	request?: TutorActivityInput;
	onReset: () => void;
	onStart: (input: TutorActivityInput) => void;
};

function artwork(item: TutorActivity) {
	return `/images/tutor/${item.id}.webp`;
}

const focusStyle =
	"cursor-pointer text-start outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-4";

export function TutorPracticeLibrary(props: PracticeProps) {
	const { t } = useTranslation("app");

	return (
		<div className="space-y-8 sm:space-y-11">
			<TopicPicker practice={props} />

			{sections.map(({ id, title, items }) => (
				<section key={id} aria-labelledby={id}>
					<h2 id={id} className="title-block mb-3 sm:mb-4">
						{t(title)}
					</h2>
					<ul
						className={
							id === "roleplay"
								? "grid grid-cols-2 gap-3 sm:gap-4"
								: "grid divide-y divide-rule sm:grid-cols-2 sm:gap-5 sm:divide-none"
						}
					>
						{items.map((item) => (
							<li key={item.id}>
								<ActivityPreview practice={props} item={item}>
									{item.mode === "roleplay" ? (
										<SceneCard item={item} />
									) : (
										<LessonCard item={item} />
									)}
								</ActivityPreview>
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}

function TopicPicker({ practice }: { practice: PracticeProps }) {
	const { t } = useTranslation("app");
	const [topic, setTopic] = useState<(typeof topicOptions)[number]>(
		topicOptions[0],
	);
	const [custom, setCustom] = useState("");
	const input: TutorActivityInput =
		topic === "custom"
			? { scenarioType: "custom", scenario: custom.trim() }
			: { scenarioType: "preset", scenario: topic.id };

	return (
		<section aria-labelledby="free-talk">
			<h2 id="free-talk" className="title-block mb-3 text-pretty sm:mb-4">
				{t("call.chooseTopic")}
			</h2>
			<fieldset
				aria-labelledby="free-talk"
				disabled={practice.starting}
				className="flex min-w-0 flex-wrap gap-2"
			>
				{topicOptions.map((option) => {
					const value = option === "custom" ? option : option.id;
					return (
						<label key={value} className="relative max-w-full">
							<input
								className="peer sr-only"
								type="radio"
								name="topic"
								value={value}
								checked={topic === option}
								onChange={() => {
									setTopic(option);
									practice.onReset();
								}}
							/>
							<span
								lang={option === "custom" ? undefined : "en"}
								className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-rule-strong bg-white px-3 py-2 font-medium text-ink text-sm shadow-[0_1px_2px_rgba(23,32,51,0.05)] transition-colors hover:bg-mist peer-checked:border-signal peer-checked:bg-ice peer-checked:text-cobalt peer-checked:shadow-none peer-focus-visible:ring-2 peer-focus-visible:ring-signal peer-focus-visible:ring-offset-2 peer-disabled:cursor-wait motion-reduce:transition-none sm:gap-2 sm:px-4"
							>
								<TopicIcon topic={value} />
								{option === "custom" ? t("tutor.custom") : option.name}
							</span>
						</label>
					);
				})}
			</fieldset>
			<div className="my-4 sm:mb-5">
				{topic === "custom" ? (
					<textarea
						className="block w-full resize-none rounded-2xl border border-rule-strong p-3 text-base focus-visible:outline-signal"
						autoComplete="off"
						aria-label={t("tutor.ownTopic")}
						placeholder={t("tutor.customExample")}
						value={custom}
						disabled={practice.starting}
						rows={3}
						maxLength={200}
						required
						onChange={(event) => {
							setCustom(event.target.value);
							practice.onReset();
						}}
					/>
				) : (
					<p
						lang="en"
						dir="ltr"
						aria-live="polite"
						className="text-pretty text-[15px] text-slate-ink leading-relaxed"
					>
						{topic.description}
					</p>
				)}
			</div>
			<StartPractice {...practice} input={input} />
		</section>
	);
}

function SceneCard({
	item,
	...buttonProps
}: { item: TutorActivity } & React.ComponentProps<"button">) {
	return (
		<button
			{...buttonProps}
			type="button"
			className={cn(
				focusStyle,
				"group relative isolate flex aspect-[1.3] w-full items-end justify-between gap-2 overflow-hidden rounded-2xl bg-night p-3 text-white sm:aspect-[1.55] sm:rounded-[20px] sm:p-4 xl:p-5",
			)}
		>
			<img
				alt=""
				className="-z-20 absolute inset-0 size-full object-cover object-[center_22%] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.04]"
				src={artwork(item)}
				loading="lazy"
			/>
			<span className="-z-10 absolute inset-0 bg-linear-to-t from-night/90 via-30% via-night/45 to-65% to-transparent" />
			<span
				lang="en"
				className="mb-0.5 font-semibold text-base leading-tight tracking-tight sm:text-xl"
			>
				{item.name}
			</span>
			<span className="hidden size-8 shrink-0 place-items-center rounded-full border border-white/40 bg-black/15 transition-colors group-hover:bg-white group-hover:text-ink sm:grid">
				<ArrowRightIcon className="size-4 rtl:rotate-180" />
			</span>
		</button>
	);
}

function LessonCard({
	item,
	...buttonProps
}: {
	item: Extract<TutorActivity, { mode: "mini-class" }>;
} & React.ComponentProps<"button">) {
	return (
		<button
			{...buttonProps}
			type="button"
			className={cn(
				focusStyle,
				"group flex h-full w-full items-center gap-3 rounded-xl py-3 sm:flex-col sm:items-stretch sm:justify-start sm:py-0",
			)}
		>
			<span className="relative aspect-[1.32] w-20 shrink-0 overflow-hidden rounded-xl bg-mist sm:aspect-[1.85] sm:w-full sm:rounded-[18px]">
				<img
					className="absolute inset-0 size-full object-cover object-[center_20%] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.05]"
					src={artwork(item)}
					alt=""
					loading="lazy"
				/>
			</span>
			<span className="flex min-w-0 flex-1 items-center justify-between gap-2">
				<span lang="en" className="block">
					<span className="block font-semibold text-base leading-snug tracking-tight group-hover:text-cobalt xl:text-[17px]">
						{item.name}
					</span>
					<span
						dir="ltr"
						className="mt-0.5 block text-pretty text-[13px] text-slate-ink leading-snug sm:text-sm"
					>
						{item.phrase}
					</span>
				</span>
				<ChevronRightIcon className="size-4 shrink-0 text-slate-ink group-hover:text-cobalt sm:hidden rtl:rotate-180" />
			</span>
		</button>
	);
}

function ActivityPreview({
	item,
	practice,
	children,
}: {
	item: Exclude<TutorActivity, { mode: "general-conversation" }>;
	practice: PracticeProps;
	children: ReactElement;
}) {
	const { t } = useTranslation("app");
	const [open, setOpen] = useState(false);
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (practice.starting) return;
				practice.onReset();
				setOpen(next);
			}}
		>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto border-0 p-0 sm:max-w-md">
				<img
					alt=""
					className="aspect-[1.85] w-full object-cover object-[center_18%]"
					src={artwork(item)}
				/>
				<div className="p-5 sm:p-6">
					<DialogTitle lang="en" className="text-2xl">
						{item.name}
					</DialogTitle>
					{item.mode === "roleplay" && (
						<>
							<p className="mt-1 text-slate-ink text-sm">
								{t("tutor.role", {
									name: practice.tutor.name,
									role: item.aiRole,
								})}
							</p>
							<h3 className="mt-5 flex items-center gap-2 font-semibold text-sm">
								<TargetIcon className="size-4 text-cobalt" />
								{t("tutor.goal")}
							</h3>
						</>
					)}
					<DialogDescription
						lang="en"
						dir="ltr"
						className="mt-2 mb-5 text-[15px]"
					>
						{item.description}
					</DialogDescription>
					{item.mode === "mini-class" && (
						<blockquote
							lang="en"
							dir="ltr"
							className="mb-5 rounded-2xl bg-ice px-4 py-3 font-medium text-cobalt leading-relaxed"
						>
							“{item.example}”
						</blockquote>
					)}
					<StartPractice
						{...practice}
						input={{ scenarioType: "preset", scenario: item.id }}
						onStart={(input) => {
							if (practice.locked) setOpen(false);
							practice.onStart(input);
						}}
					/>
				</div>
			</DialogContent>
		</Dialog>
	);
}

function StartPractice({
	tutor,
	starting,
	failed,
	request,
	locked,
	loading,
	onStart,
	input,
}: PracticeProps & { input: TutorActivityInput }) {
	const { t } = useTranslation("app");
	const isCurrent =
		request?.scenarioType === input.scenarioType &&
		request.scenario === input.scenario;
	return (
		<>
			{failed && isCurrent && (
				<p role="alert" className="mb-3 text-center text-red-700 text-sm">
					{t("tutor.startError")}
				</p>
			)}
			<Button
				type="button"
				variant="cobalt"
				size="xl"
				className="min-h-13 w-full rounded-2xl text-base"
				disabled={!input.scenario || starting || loading}
				loading={starting && isCurrent}
				onClick={() => onStart(input)}
			>
				{locked ? (
					<LockIcon />
				) : (
					<img
						alt=""
						src={`/images/home/tutor-${tutor.id}.jpg`}
						loading="lazy"
						className="size-7 rounded-full object-cover object-top ring-1 ring-white/50"
					/>
				)}
				{locked
					? t("home.continue.unlockPro")
					: t("tutor.start", { name: tutor.name })}
			</Button>
		</>
	);
}
