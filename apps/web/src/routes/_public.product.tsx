import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Start } from "@/components/home/start";
import {
	CallDemo,
	ConversationDemo,
	FeedbackDemo,
	HeroProductShot,
	LessonPathDemo,
	ProgressDemo,
	PronunciationDemo,
	VocabularyDemo,
} from "@/components/product/demos";
import { Button } from "@/components/ui/button";
import { usePaddlePlans } from "@/lib/paddle";
import { FREE_FEATURES, PRO_FEATURES } from "@/lib/plans";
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
		description: "Use it in a conversation, a call, or out loud.",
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

const DETAILS = [
	{
		title: "CEFR levels from A1 to C2",
		description:
			"Every lesson, topic, and reading is tagged with a level, so you always know where you stand.",
	},
	{
		title: "Interface in 14 languages",
		description:
			"Read menus and instructions in your own language while you practice English, including Arabic in right-to-left.",
	},
	{
		title: "No scheduling",
		description:
			"Practice at 6 a.m. or at midnight. There's no tutor's calendar to book and no class to miss.",
	},
	{
		title: "Sessions that fit a busy day",
		description:
			"Short lessons, quick chats, and bite-sized reviews make it easy to practice between meetings.",
	},
	{
		title: "Progress saved to your account",
		description:
			"Sign in on another device and pick up where you left off, streak included.",
	},
	{
		title: "Free to start",
		description:
			"Try lessons, conversations, and vocabulary review before you decide to upgrade. No card needed.",
	},
] as const;

function SectionHeading({
	step,
	label,
	children,
}: {
	step?: number;
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="max-w-3xl">
			<p className="flex items-center gap-2.5 font-medium text-[#5B6478] text-sm">
				{step ? (
					<span className="flex size-6 items-center justify-center rounded-full bg-white font-medium text-[#172033] text-xs tabular-nums shadow-[0_0_0_1px_rgba(23,32,51,0.12)]">
						{step}
					</span>
				) : null}
				{label}
			</p>
			<h2 className="mt-4 text-balance font-geist-serif font-normal text-[#172033] text-[clamp(2rem,4vw,3rem)] leading-[1.08] tracking-[-0.03em]">
				{children}
			</h2>
		</div>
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
				<h3 className="font-semibold text-[#172033] text-[1.5rem] leading-[1.25] tracking-[-0.015em]">
					{title}
				</h3>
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
				<li key={item} className="flex items-start gap-3 text-[#172033]">
					<Check className="mt-1 size-4 shrink-0 text-now-deep" />
					<span className="leading-[1.55]">{item}</span>
				</li>
			))}
		</ul>
	);
}

function ProductPage() {
	const { data } = usePaddlePlans();
	const monthly = data?.find((plan) => plan.key === "monthly");
	const yearly = data?.find((plan) => plan.key === "yearly");

	return (
		<div className="text-[#172033]">
			<section className="container mx-auto max-w-6xl px-4 pt-14 md:pt-20">
				<div className="grid gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-12">
					<h1 className="max-w-[14ch] text-balance font-geist-serif font-normal text-[clamp(2.5rem,5.6vw,4.5rem)] leading-[1.02] tracking-[-0.04em]">
						Learn English by speaking it, every day.
					</h1>
					<div className="md:pb-2">
						<p className="max-w-[46ch] text-[#5B6478] text-lg leading-[1.55]">
							English Now brings lessons, AI conversations, voice calls,
							pronunciation, grammar, and vocabulary into one place. What you
							learn turns into something you say, and your mistakes come back as
							practice.
						</p>
						<div className="mt-7 flex flex-wrap gap-2.5">
							<Button
								asChild
								size="lg"
								className="rounded-[10px] px-5 focus-visible:ring-[#007AFF]/40"
							>
								<Link to="/signup">Start for free</Link>
							</Button>
							<Button
								asChild
								size="lg"
								variant="outline"
								className="rounded-[10px] border-[rgba(23,32,51,0.14)] px-5 text-[#172033] shadow-none hover:bg-[#F5F7FA] focus-visible:ring-[#007AFF]/40"
							>
								<Link to="/pricing">See pricing</Link>
							</Button>
						</div>
					</div>
				</div>

				<div className="mt-14 md:mt-16">
					<HeroProductShot />
				</div>
			</section>

			<section className="container mx-auto max-w-6xl px-4 pb-8">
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

			<section
				id="learn"
				className="container mx-auto max-w-6xl scroll-mt-24 px-4 pt-20 md:pt-28"
			>
				<SectionHeading step={1} label="Learn">
					Start where you are, not at chapter one.
				</SectionHeading>
				<div className="mt-12 md:mt-16">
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
				</div>
			</section>

			<section
				id="speak"
				className="container mx-auto max-w-6xl scroll-mt-24 px-4 pt-20 md:pt-28"
			>
				<SectionHeading step={2} label="Speak">
					Speaking is the practice, not the reward at the end.
				</SectionHeading>
				<div className="mt-12 flex flex-col gap-20 md:mt-16 md:gap-28">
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
						title="Voice calls with a tutor"
						description="Call an AI tutor and talk in real time, like a phone call. Live captions help you follow along, and the tutor speaks at your level."
						demo={<CallDemo />}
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
							Calls last up to 3 minutes on Free and up to 20 minutes on Pro.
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
			</section>

			<section
				id="fix"
				className="container mx-auto max-w-6xl scroll-mt-24 px-4 pt-20 md:pt-28"
			>
				<SectionHeading step={3} label="Fix">
					Every mistake becomes your next exercise.
				</SectionHeading>
				<div className="mt-12 md:mt-16">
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
				</div>
			</section>

			<section
				id="remember"
				className="container mx-auto max-w-6xl scroll-mt-24 px-4 pt-20 md:pt-28"
			>
				<SectionHeading step={4} label="Remember">
					Keep the words you worked for.
				</SectionHeading>
				<div className="mt-12 md:mt-16">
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
				</div>
			</section>

			<section className="container mx-auto max-w-6xl px-4 pt-20 md:pt-28">
				<div className="rounded-3xl bg-[#F5F7FA] p-4 ring-1 ring-[rgba(23,32,51,0.06)] md:p-10">
					<div className="grid gap-6 px-2 pt-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:px-0 md:pt-0">
						<h2 className="max-w-[18ch] text-balance font-geist-serif font-normal text-[clamp(2rem,4vw,3rem)] leading-[1.08] tracking-[-0.03em]">
							See your English change, week by week.
						</h2>
						<p className="max-w-[42ch] text-[#5B6478] leading-[1.6] md:pb-1">
							Your streak, speaking time, words learned, and level live on one
							page, so you can see the effort adding up.
						</p>
					</div>
					<div className="mt-8 md:mt-10">
						<ProgressDemo />
					</div>
				</div>
			</section>

			<section className="container mx-auto max-w-6xl px-4 pt-20 md:pt-28">
				<h2 className="max-w-[24ch] font-semibold text-[2.25rem] leading-[1.12] tracking-[-0.022em]">
					Made for adults with busy days.{" "}
					<span className="text-[#5B6478]">
						The details that keep you practicing.
					</span>
				</h2>
				<div
					className={`mt-12 grid border-t sm:grid-cols-2 lg:grid-cols-3 ${RULE}`}
				>
					{DETAILS.map((item) => (
						<div key={item.title} className={`border-b py-7 sm:pr-8 ${RULE}`}>
							<h3 className="font-semibold text-[1.125rem] leading-[1.3] tracking-[-0.01em]">
								{item.title}
							</h3>
							<p className="mt-2 max-w-[40ch] text-[#5B6478] leading-[1.6]">
								{item.description}
							</p>
						</div>
					))}
				</div>
			</section>

			<section className="container mx-auto max-w-6xl px-4 pt-20 md:pt-28">
				<div className="grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
					<div>
						<h2 className="max-w-[16ch] font-semibold text-[2.25rem] leading-[1.12] tracking-[-0.022em]">
							Start free. Upgrade for unlimited practice.
						</h2>
						<p className="mt-4 text-[#5B6478] leading-[1.6]">
							{monthly && yearly && !monthly.discount && !yearly.discount
								? `Pro is ${monthly.totalFormatted} a month, or ${yearly.totalFormatted} a year. `
								: null}
							<Link
								to="/pricing"
								className="font-medium text-[#172033] underline underline-offset-2 hover:text-[#172033]/80"
							>
								Compare plans
							</Link>
						</p>
					</div>
					<div
						className={`grid rounded-2xl border sm:grid-cols-2 ${RULE} divide-y divide-[rgba(23,32,51,0.08)] sm:divide-x sm:divide-y-0`}
					>
						{[
							{ name: "Free", features: FREE_FEATURES },
							{ name: "Pro", features: PRO_FEATURES },
						].map((plan) => (
							<div key={plan.name} className="p-6 md:p-8">
								<h3 className="font-semibold text-[1.3125rem] leading-[1.3] tracking-[-0.012em]">
									{plan.name}
								</h3>
								<ul className="mt-5 space-y-3">
									{plan.features.map((feature) => (
										<li key={feature} className="flex items-start gap-3">
											<Check className="mt-1 size-4 shrink-0 text-[#5B6478]" />
											<span className="leading-[1.55]">{feature}</span>
										</li>
									))}
								</ul>
							</div>
						))}
					</div>
				</div>
			</section>

			<section className="container mx-auto max-w-6xl px-4 pt-20 md:pt-28">
				<div
					className={`flex flex-col gap-6 border-y py-10 md:flex-row md:items-center md:justify-between ${RULE}`}
				>
					<div>
						<h2 className="font-semibold text-[1.5rem] leading-[1.25] tracking-[-0.015em]">
							Training a team?
						</h2>
						<p className="mt-2 max-w-[56ch] text-[#5B6478] leading-[1.6]">
							English Now for Business adds role-specific practice, team groups,
							and progress reporting for managers.
						</p>
					</div>
					<div className="flex shrink-0 flex-wrap gap-2.5">
						<Button
							asChild
							variant="outline"
							className="h-10 rounded-[10px] border-[rgba(23,32,51,0.14)] bg-white px-5 text-[#172033] shadow-none hover:bg-[#F5F7FA] focus-visible:ring-[#007AFF]/40"
						>
							<Link to="/for-business">See English Now for Business</Link>
						</Button>
					</div>
				</div>
			</section>

			<div className="container mx-auto max-w-6xl px-4">
				<Start />
			</div>
		</div>
	);
}
