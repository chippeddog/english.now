import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import {
	ConversationDemo,
	FeedbackDemo,
	HandsFreeDemo,
	HeroProductShot,
	LessonPathDemo,
	ProgressDemo,
	PronunciationDemo,
	VocabularyDemo,
} from "@/components/product/demos";
import { Section, SectionHeader } from "@/components/section";
import { Button } from "@/components/ui/button";
import { usePaddlePlans } from "@/lib/paddle";
import { PUBLIC_PAGES, seo } from "@/utils/seo";

export const Route = createFileRoute("/_public/product")({
	component: ProductPage,
	head: () => seo(PUBLIC_PAGES.product),
});

const RULE = "border-[rgba(23,32,51,0.08)]";

const DAY_STEPS = [
	{
		id: "learn",
		title: "Learn",
		description: "Take a short lesson at your level.",
	},
	{
		id: "speak",
		title: "Speak",
		description: "Practice in conversation or read aloud.",
	},
	{
		id: "fix",
		title: "Fix",
		description: "See each mistake, a better version, and the rule.",
	},
	{
		id: "remember",
		title: "Remember",
		description: "Review new words right before you'd forget them.",
	},
] as const;

const TUTORS = [
	{ name: "Emma", tagline: "Warm and encouraging", tone: "bg-sky-200" },
	{ name: "Jack", tagline: "Casual everyday chat", tone: "bg-amber-200" },
	{ name: "Priya", tagline: "Patient and clear", tone: "bg-orange-200" },
	{ name: "Leo", tagline: "Work and interview coach", tone: "bg-violet-200" },
] as const;

function StepLabel({ step, children }: { step: number; children: string }) {
	return (
		<>
			<span className="flex size-6 items-center justify-center rounded-full bg-white font-medium text-ink text-xs tabular-nums shadow-[0_0_0_1px_rgba(23,32,51,0.12)]">
				{step}
			</span>
			{children}
		</>
	);
}

function FeatureRow({
	title,
	description,
	children,
	demo,
}: {
	title: string;
	description: string;
	children?: ReactNode;
	demo: ReactNode;
}) {
	return (
		<div className="grid items-center gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
			<div className="max-w-md">
				<h3 className="title-block">{title}</h3>
				<p className="mt-3 text-[#5B6478] leading-[1.6]">{description}</p>
				{children ? <div className="mt-6">{children}</div> : null}
			</div>
			{demo}
		</div>
	);
}

function CheckList({ items }: { items: readonly string[] }) {
	return (
		<ul className="space-y-2.5">
			{items.map((item) => (
				<li key={item} className="flex items-start gap-3">
					<Check className="mt-1 size-4 shrink-0 text-now-deep" />
					<span className="leading-[1.55]">{item}</span>
				</li>
			))}
		</ul>
	);
}

function ProductPage() {
	return (
		<div className="container mx-auto max-w-6xl px-4 pt-14 md:pt-20">
			<section>
				<SectionHeader
					as="h1"
					title="Learn English by speaking it, every day."
					description="What you learn turns into something you say, and your mistakes come back as practice."
					action={
						<div className="flex flex-wrap gap-2.5 pt-3">
							<Button asChild variant="cobalt">
								<Link to="/signup">Start for free</Link>
							</Button>
							<Button asChild variant="outline">
								<Link to="/pricing">See pricing</Link>
							</Button>
						</div>
					}
					className="md:items-start"
				/>

				<HeroProductShot />
			</section>

			<section>
				<h2 className="sr-only">How a day with English Now works</h2>
				<ol
					className={`grid border-y sm:grid-cols-2 lg:grid-cols-4 ${RULE} divide-y divide-[rgba(23,32,51,0.08)] sm:divide-y-0`}
				>
					{DAY_STEPS.map((step, index) => (
						<li
							key={step.id}
							className="sm:even:pl-6 lg:border-[rgba(23,32,51,0.08)] lg:border-l lg:px-6 lg:first:border-l-0 lg:first:pl-0"
						>
							<a
								href={`#${step.id}`}
								className="group flex h-full flex-col gap-3 rounded-sm py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
							>
								<span className="flex size-7 items-center justify-center rounded-full bg-[#F5F7FA] font-medium text-sm tabular-nums">
									{index + 1}
								</span>
								<span className="font-semibold text-[1.125rem] tracking-[-0.01em] group-hover:underline group-hover:underline-offset-4">
									{step.title}
								</span>
								<span className="text-[#5B6478] leading-[1.55]">
									{step.description}
								</span>
							</a>
						</li>
					))}
				</ol>
			</section>

			<Section id="learn" className="scroll-mt-28">
				<SectionHeader
					align="stacked"
					eyebrow={<StepLabel step={1}>Learn</StepLabel>}
					title="Start where you are, not at chapter one."
				/>
				<FeatureRow
					title="Lessons and a learning path"
					description="When you sign up, you pick your level, your goal, and what you want to work on. English Now builds a path through CEFR topics and picks today's lesson for you."
					demo={<LessonPathDemo />}
				>
					<CheckList
						items={[
							"Short lessons with explanations, examples, and exercises",
							"New topics open as you finish the ones they build on",
							"Practice speaking, grammar, and review whenever you are ready",
						]}
					/>
				</FeatureRow>
			</Section>

			<Section id="speak" className="scroll-mt-28">
				<SectionHeader
					align="stacked"
					eyebrow={<StepLabel step={2}>Speak</StepLabel>}
					title="Speaking is the practice, not the reward at the end."
				/>
				<div className="flex flex-col gap-20 md:gap-28">
					<FeatureRow
						title="AI conversations"
						description="Pick a role-play, an open topic, or a mini-class. Reply by typing or speaking, and get corrections as you go without stopping the conversation."
						demo={<ConversationDemo />}
					>
						<CheckList
							items={[
								"Role-plays for travel, work, and everyday life",
								"A feedback report when the session ends",
								"New words saved to your vocabulary list",
							]}
						/>
					</FeatureRow>

					<FeatureRow
						title="Speak at your own pace"
						description="Hold to talk or turn on hands-free practice. Your tutor reads each reply aloud."
						demo={<HandsFreeDemo />}
					>
						<ul
							className={`divide-y border-y ${RULE} divide-[rgba(23,32,51,0.08)]`}
						>
							{TUTORS.map((tutor) => (
								<li key={tutor.name} className="flex items-center gap-3 py-3">
									<span
										aria-hidden="true"
										className={`flex size-8 shrink-0 items-center justify-center rounded-full font-semibold text-[#172033] text-sm ${tutor.tone}`}
									>
										{tutor.name[0]}
									</span>
									<span className="font-medium">{tutor.name}</span>
									<span className="text-[#5B6478]">{tutor.tagline}</span>
								</li>
							))}
						</ul>
						<p className="mt-4 text-[#5B6478] text-sm leading-[1.55]">
							Your spoken and typed replies appear together in one transcript.
						</p>
					</FeatureRow>

					<FeatureRow
						title="Pronunciation coach"
						description="Read a short paragraph out loud. You get a score for every word and a tip for each sound that needs work."
						demo={<PronunciationDemo />}
					>
						<CheckList
							items={[
								"Paragraphs written for your CEFR level",
								"Hear the paragraph read clearly, then try again",
								"Sounds you miss in conversations show up in your review",
							]}
						/>
					</FeatureRow>
				</div>
			</Section>

			<Section id="fix" className="scroll-mt-28">
				<SectionHeader
					align="stacked"
					eyebrow={<StepLabel step={3}>Fix</StepLabel>}
					title="Every mistake becomes your next exercise."
				/>
				<FeatureRow
					title="Feedback and grammar practice"
					description="After each session you see what you said, a better way to say it, and the rule behind it. Then practice that rule until it sticks."
					demo={<FeedbackDemo />}
				>
					<CheckList
						items={[
							"Grammar topics from A1 to C2, with explanations and exercises",
							"Review sessions built from your own past mistakes",
							"Fixes for grammar, word choice, and pronunciation in one report",
						]}
					/>
				</FeatureRow>
			</Section>

			<Section id="remember" className="scroll-mt-28">
				<SectionHeader
					align="stacked"
					eyebrow={<StepLabel step={4}>Remember</StepLabel>}
					title="Keep the words you worked for."
				/>
				<FeatureRow
					title="Vocabulary with spaced repetition"
					description="Words and phrases from your lessons and conversations land in one list. English Now brings each one back for review just before you'd forget it, using the SM-2 method."
					demo={<VocabularyDemo />}
				>
					<CheckList
						items={[
							"Flip a card, then mark it Know or Don't know",
							"Hear every word and see it in an example sentence",
							"Add your own words whenever you find one",
						]}
					/>
				</FeatureRow>
			</Section>

			<Section>
				<div className="rounded-3xl bg-[#F5F7FA] p-4 ring-1 ring-[rgba(23,32,51,0.06)] md:p-10">
					<SectionHeader
						title="See your English change, week by week."
						description="Your streak, speaking time, words learned, and level live on one page, so you can see the effort adding up."
						className="mb-8 px-2 pt-4 md:mb-10 md:px-0 md:pt-0"
					/>
					<ProgressDemo />
				</div>
			</Section>
		</div>
	);
}
