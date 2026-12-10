import { useTranslation } from "@english.now/i18n";
import { ArrowRight, Star } from "lucide-react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type Cefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

type Testimonial = {
	name: string;
	flag: string;
	country: string;
	quote: string;
	rating: 4 | 5;
	from: Cefr;
	to: Cefr;
	tone: string;
};

const CEFR_BADGE: Record<Cefr, string> = {
	A1: "bg-emerald-50 text-emerald-700",
	A2: "bg-teal-50 text-teal-700",
	B1: "bg-blue-50 text-blue-700",
	B2: "bg-indigo-50 text-indigo-700",
	C1: "bg-purple-50 text-purple-700",
	C2: "bg-rose-50 text-rose-700",
};

const RATING = { score: "4.8", reviews: "2,400+", countries: "120+" };

const TESTIMONIALS: readonly Testimonial[] = [
	{
		name: "Mariana Costa",
		flag: "🇧🇷",
		country: "Brazil",
		quote:
			"I used to freeze in meetings. After two months of calls with Leo, I gave my first status update in English without notes.",
		rating: 5,
		from: "A2",
		to: "B1",
		tone: "bg-sky-200",
	},
	{
		name: "Kenji Watanabe",
		flag: "🇯🇵",
		country: "Japan",
		quote:
			"The corrections arrive while I'm still talking, so I actually remember them. Textbooks never did that for me.",
		rating: 5,
		from: "B1",
		to: "B2",
		tone: "bg-amber-200",
	},
	{
		name: "Olena Kovalenko",
		flag: "🇺🇦",
		country: "Ukraine",
		quote:
			"No judgement, no waiting for a tutor's calendar. I practice at 6 a.m. before work and it just fits.",
		rating: 5,
		from: "B1",
		to: "B2",
		tone: "bg-violet-200",
	},
	{
		name: "Ahmed Hassan",
		flag: "🇪🇬",
		country: "Egypt",
		quote:
			"Pronunciation scores showed me I was dropping the “th” in every word. Fixed it in a week.",
		rating: 5,
		from: "A2",
		to: "B1",
		tone: "bg-orange-200",
	},
	{
		name: "Lucía Fernández",
		flag: "🇪🇸",
		country: "Spain",
		quote:
			"Role-plays for job interviews were exactly what I needed. I got the offer, and the interview was in English.",
		rating: 5,
		from: "B2",
		to: "C1",
		tone: "bg-emerald-200",
	},
	{
		name: "Minh Tran",
		flag: "🇻🇳",
		country: "Vietnam",
		quote:
			"Every word I tapped in a conversation came back in my reviews a few days later. My vocabulary list is finally useful.",
		rating: 4,
		from: "A1",
		to: "A2",
		tone: "bg-rose-200",
	},
	{
		name: "Piotr Nowak",
		flag: "🇵🇱",
		country: "Poland",
		quote:
			"Feels like talking to a patient friend who happens to be a teacher. Priya never rushes me.",
		rating: 5,
		from: "A2",
		to: "B1",
		tone: "bg-sky-200",
	},
	{
		name: "Aylin Demir",
		flag: "🇹🇷",
		country: "Turkey",
		quote:
			"I tried four apps. This is the only one where I speak more than I tap. Fifteen minutes a day and it adds up.",
		rating: 5,
		from: "B1",
		to: "B2",
		tone: "bg-amber-200",
	},
	{
		name: "Rahul Mehta",
		flag: "🇮🇳",
		country: "India",
		quote:
			"The feedback after each session is gold: what I said, a better way to say it, and why. Simple and clear.",
		rating: 5,
		from: "B2",
		to: "C1",
		tone: "bg-violet-200",
	},
	{
		name: "Sophie Laurent",
		flag: "🇫🇷",
		country: "France",
		quote:
			"I moved to Dublin for work and needed small talk fast. The café and office role-plays got me there.",
		rating: 4,
		from: "B1",
		to: "B2",
		tone: "bg-orange-200",
	},
	{
		name: "Jae-won Park",
		flag: "🇰🇷",
		country: "South Korea",
		quote:
			"Hints save me when I'm stuck, but I can still finish the sentence myself. That balance is perfect.",
		rating: 5,
		from: "A2",
		to: "B1",
		tone: "bg-emerald-200",
	},
	{
		name: "Isabella Rossi",
		flag: "🇮🇹",
		country: "Italy",
		quote:
			"My streak is at 94 days. I didn't think I'd ever say that about learning English.",
		rating: 5,
		from: "B1",
		to: "B2",
		tone: "bg-rose-200",
	},
];

const ROWS = [TESTIMONIALS.slice(0, 6), TESTIMONIALS.slice(6)] as const;

function Stars({ rating, className }: { rating: number; className?: string }) {
	return (
		<span
			role="img"
			aria-label={`${rating} out of 5 stars`}
			className={cn("flex gap-0.5", className)}
		>
			{[1, 2, 3, 4, 5].map((star) => (
				<Star
					key={star}
					aria-hidden="true"
					className={cn(
						"size-4",
						star <= rating
							? "fill-[#FFB020] text-[#FFB020]"
							: "fill-[#E4E8EE] text-[#E4E8EE]",
					)}
				/>
			))}
		</span>
	);
}

function initials(name: string) {
	return name
		.split(" ")
		.map((part) => part[0])
		.join("")
		.slice(0, 2);
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
	return (
		<figure className="mr-4 flex w-[300px] shrink-0 flex-col rounded-3xl bg-white p-6 shadow-[0_1px_2px_rgba(23,32,51,0.04)] ring-1 ring-[rgba(23,32,51,0.06)] md:w-[360px]">
			<Stars rating={testimonial.rating} />
			<blockquote className="mt-4 text-[#172033] text-[15px] leading-[1.6]">
				“{testimonial.quote}”
			</blockquote>
			<figcaption className="mt-auto flex items-center gap-3 pt-6">
				<span
					aria-hidden="true"
					className={cn(
						"flex size-10 shrink-0 items-center justify-center rounded-full font-semibold text-[#172033] text-[13px]",
						testimonial.tone,
					)}
				>
					{initials(testimonial.name)}
				</span>
				<span className="min-w-0 flex-1">
					<span className="block truncate font-semibold text-[#172033] text-sm">
						{testimonial.name}
					</span>
					<span className="block truncate text-[#5B6478] text-[13px]">
						<span aria-hidden="true">{testimonial.flag}</span>{" "}
						{testimonial.country}
					</span>
				</span>
			</figcaption>
		</figure>
	);
}

function MarqueeRow({
	items,
	duration,
	reverse = false,
}: {
	items: readonly Testimonial[];
	duration: string;
	reverse?: boolean;
}) {
	return (
		<div className="group flex overflow-hidden py-1">
			<div
				className={cn(
					"flex w-max animate-marquee motion-reduce:animate-none group-hover:[animation-play-state:paused]",
					reverse && "[animation-direction:reverse]",
				)}
				style={{ "--marquee-duration": duration } as CSSProperties}
			>
				<div className="flex">
					{items.map((testimonial) => (
						<TestimonialCard key={testimonial.name} testimonial={testimonial} />
					))}
				</div>
				<div aria-hidden="true" className="flex">
					{items.map((testimonial) => (
						<TestimonialCard key={testimonial.name} testimonial={testimonial} />
					))}
				</div>
			</div>
		</div>
	);
}

export function SocialProof() {
	const { t } = useTranslation("home");

	return (
		<section className="relative mx-[calc(50%-50vw)] mt-20 border-[rgba(23,32,51,0.06)] py-16 md:mt-28 md:py-24">
			<div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-12">
				<h2 className="max-w-[18ch] text-balance font-geist-serif font-normal text-[#172033] text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] tracking-[-0.035em]">
					{t("socialProof.title", { countries: RATING.countries })}
				</h2>
				<div className="flex items-center gap-4 md:pb-1.5">
					<span aria-hidden="true" className="-space-x-2.5 flex shrink-0">
						{TESTIMONIALS.slice(0, 4).map((testimonial) => (
							<span
								key={testimonial.name}
								className={cn(
									"flex size-10 items-center justify-center rounded-full font-semibold text-[#172033] text-[12px] ring-[#F5F7FA] ring-[3px]",
									testimonial.tone,
								)}
							>
								{initials(testimonial.name)}
							</span>
						))}
					</span>
					<div>
						<p className="flex items-center gap-2">
							<span className="font-semibold text-[#172033] text-[1.75rem] tabular-nums leading-none tracking-[-0.02em]">
								{RATING.score}
							</span>
							<Stars rating={5} />
						</p>
						<p className="mt-1 text-[#5B6478] text-sm">
							{t("socialProof.subtitle", { reviews: RATING.reviews })}
						</p>
					</div>
				</div>
			</div>

			<div className="mt-10 flex flex-col gap-4 [mask-image:linear-gradient(90deg,transparent,black_7%,black_93%,transparent)] md:mt-14">
				<MarqueeRow items={ROWS[0]} duration="80s" />
				<MarqueeRow items={ROWS[1]} duration="90s" reverse />
			</div>
		</section>
	);
}
