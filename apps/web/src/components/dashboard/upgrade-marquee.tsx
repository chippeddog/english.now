import {
	type CALL_TUTORS,
	getCallTutor,
} from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { AudioLines, BookOpen, Check, Volume2, X } from "lucide-react";
import { DialogClose } from "@/components/ui/dialog";

function TutorPortrait({ id }: { id: (typeof CALL_TUTORS)[number]["id"] }) {
	const tutor = getCallTutor(id);
	return (
		<div className="relative overflow-hidden rounded-2xl bg-mist">
			<img
				src={`/images/home/tutor-${tutor.id}.jpg`}
				alt=""
				className="size-full object-cover object-[50%_18%]"
			/>
			<div className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-night/55 to-transparent pt-8 pb-2.5">
				<span className="inline-flex items-center gap-1.5 rounded-full bg-night/65 px-3 py-1 font-semibold text-white text-xs ring-1 ring-white/35">
					<AudioLines className="size-3.5" />
					{tutor.name}
				</span>
			</div>
		</div>
	);
}

function PracticeStrip() {
	const { t } = useTranslation("home");
	return (
		<div className="grid h-[clamp(8.5rem,36cqi,11rem)] auto-cols-[calc((100cqi-1rem)/3)] grid-flow-col grid-rows-1 gap-2 pe-2">
			<TutorPortrait id="emma" />
			<div className="grid grid-rows-2 gap-2">
				<div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-cobalt text-white">
					<svg width="80" height="24" viewBox="0 0 80 24" aria-hidden="true">
						<path
							d="M2 11v2m5-6v10m5-13v16m5-12v8m5-6v4m5-8v12m5-16v20m5-17v14m5-10v6m5-8v10m5-14v18m5-15v12m5-10v8m5-6v4m5-7v10m5-6v2"
							stroke="currentColor"
							strokeWidth="3"
							strokeLinecap="round"
						/>
					</svg>
					<span
						dir="auto"
						className="px-1 text-center font-semibold text-xs leading-tight"
					>
						{t("features.cards.skills.chips.calls")}
					</span>
				</div>
				<div
					lang="en"
					className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-[#EEF7FF] text-sm"
				>
					<span className="text-[#5B6478]">
						I{" "}
						<span className="underline decoration-[#F43F5E] decoration-wavy underline-offset-2">
							goed
						</span>
					</span>
					<span className="inline-flex items-center gap-1 font-semibold text-cobalt">
						I went <Check className="size-4" strokeWidth={3} />
					</span>
				</div>
			</div>
			<TutorPortrait id="jack" />
			<TutorPortrait id="priya" />
			<div className="grid grid-rows-2 gap-2">
				<div className="flex flex-col items-center justify-center gap-1 rounded-2xl bg-[#EEF7FF] font-semibold text-cobalt">
					<BookOpen className="size-5" />
					A1 – C2
				</div>
				<div
					lang="en"
					className="flex flex-col items-center justify-center rounded-2xl bg-ink text-white"
				>
					<span className="inline-flex items-center gap-1.5 font-semibold text-sm">
						<Volume2 className="size-4" /> thought
					</span>
					<span className="text-white/85 text-xs">/θɔːt/</span>
				</div>
			</div>
			<TutorPortrait id="leo" />
		</div>
	);
}

export function UpgradeMarquee() {
	const { t } = useTranslation("app");
	return (
		<div className="@container relative mx-2 mt-2">
			<div
				aria-hidden="true"
				dir="ltr"
				className="overflow-hidden rounded-[20px]"
			>
				<div className="flex w-max animate-marquee select-none [--marquee-duration:46s] [animation-delay:1s] motion-reduce:animate-none">
					<PracticeStrip />
					<PracticeStrip />
				</div>
			</div>
			<DialogClose
				aria-label={t("upgrade.close")}
				className="after:-inset-1.5 absolute top-1.5 right-1.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-ink shadow-[0_1px_3px_rgb(23_32_51/0.14)] outline-none transition-colors after:absolute hover:bg-mist focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
			>
				<X className="size-5" />
			</DialogClose>
		</div>
	);
}
