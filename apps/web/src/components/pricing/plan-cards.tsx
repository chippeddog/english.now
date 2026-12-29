import type { PaddlePlan } from "@english.now/api/services/paddle-pricing";
import { useTranslation } from "@english.now/i18n";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { openCheckout, usePaddlePlans } from "@/lib/paddle";
import { getPublicPlanPricing, monthlyPriceParts } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { DiscountLabel } from "./discount-badge";
import { RenewalNote } from "./renewal-note";

type Heading = "h2" | "h3";
const nameStyle =
	"wrap-anywhere font-semibold text-xl leading-8 tracking-tight";
const currencyStyle =
	"static me-0.5 align-top text-slate-ink text-sm dark:text-slate-400";

function PlanCard({
	tier,
	heading,
	offer,
	pending,
	price,
	children,
}: {
	tier: "free" | "pro" | "business";
	heading: Heading;
	offer?: ReactNode;
	pending?: boolean;
	price: ReactNode;
	children: ReactNode;
}) {
	const { t } = useTranslation("home");
	const pro = tier === "pro";
	const name = t(`pricing.plans.${tier}.name`);
	const features = t(`pricing.plans.${tier}.features`, {
		returnObjects: true,
	}) as string[];

	return (
		<article
			aria-busy={pending}
			className={cn(
				"grid min-w-0 gap-y-6 rounded-3xl border bg-background p-5 text-ink shadow-[0_1px_2px_rgb(23_32_51/0.04),0_12px_28px_-12px_rgb(23_32_51/0.12)] lg:row-span-5 lg:grid-rows-subgrid xl:p-7 min-[375px]:p-6 dark:text-foreground",
				pro
					? "border-sky-top bg-linear-to-b from-ice to-50% to-background ring-1 ring-sky-top/20 max-lg:order-first dark:from-sky-top/15"
					: "border-rule dark:border-border",
			)}
		>
			<header className="flex flex-wrap items-center gap-x-2 gap-y-1.5 self-start">
				{heading === "h2" ? (
					<h2 className={nameStyle}>{name}</h2>
				) : (
					<h3 className={nameStyle}>{name}</h3>
				)}
				{offer && (
					<span className="rounded-full bg-sky-top/15 px-2 py-0.5 font-semibold text-cobalt text-xs tabular-nums dark:text-sky-top">
						{offer}
					</span>
				)}
				{pro && (
					<div className="-space-x-2 ms-auto flex shrink-0 rtl:space-x-reverse">
						{["emma", "jack", "priya"].map((tutor) => (
							<img
								key={tutor}
								src={`/images/home/tutor-${tutor}.jpg`}
								alt=""
								width={32}
								height={32}
								loading="lazy"
								className="size-8 rounded-full border-2 border-background bg-mist object-cover object-[50%_18%]"
							/>
						))}
					</div>
				)}
				{/* <p className="basis-full text-[15px] text-slate-ink leading-snug dark:text-slate-400">
					{t(`pricing.plans.${tier}.description`)}
				</p> */}
			</header>

			{price}
			{children}

			<div className="grid gap-y-4 border-rule border-t pt-5 lg:row-span-2 lg:grid-rows-subgrid dark:border-border">
				<p className="font-semibold text-[15px]">
					{tier === "free"
						? t("pricing.whatsIncluded")
						: t(`pricing.plans.${tier}.includedLabel`)}
				</p>
				<ul className="space-y-3 text-sm">
					{features.map((feature) => (
						<li className="flex items-start gap-2.5" key={feature}>
							<Check
								aria-hidden="true"
								strokeWidth={2.5}
								className={cn(
									"mt-0.5 size-4 shrink-0",
									pro
										? "text-sky-bottom"
										: "text-slate-ink dark:text-slate-400",
								)}
							/>
							{feature}
						</li>
					))}
				</ul>
			</div>
		</article>
	);
}

function PlanPrice({
	amount,
	suffix,
	original,
	children,
}: {
	amount: ReactNode;
	suffix?: string;
	original?: string;
	children: ReactNode;
}) {
	return (
		<div className="text-slate-ink text-sm tabular-nums dark:text-slate-400">
			<div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
				<bdi className="wrap-anywhere text-balance font-normal text-[1.75rem] text-ink leading-8 dark:text-foreground">
					{amount}
				</bdi>
				{suffix && (
					<span className="whitespace-nowrap pt-1 text-base">
						{suffix.replace(/^\//, "/ ")}
					</span>
				)}
				{original && (
					<del className="ms-1 pt-1">
						<bdi>{original}</bdi>
					</del>
				)}
			</div>
			<p className="mt-1.5">{children}</p>
		</div>
	);
}

function ProPrice({
	plan,
	original,
}: {
	plan: PaddlePlan;
	original?: PaddlePlan;
}) {
	const { t, i18n } = useTranslation("home");
	const locale = i18n.resolvedLanguage ?? "en";
	const price = plan.totalFormatted;
	const billingNote =
		plan.key === "yearly"
			? t("pricing.billedNote.yearly", { price })
			: plan.key === "three_months"
				? t("app:upgrade.billedThreeMonths", { price })
				: t("pricing.billedNote.monthly");

	return (
		<PlanPrice
			amount={monthlyPriceParts(plan, locale).map(({ type, value }) =>
				type === "currency" ? (
					<sup key={type} className={currencyStyle}>
						{value}
					</sup>
				) : (
					value
				),
			)}
			suffix={t("pricing.priceSuffix.month")}
			original={
				original &&
				monthlyPriceParts(original, locale, true)
					.map(({ value }) => value)
					.join("")
			}
		>
			{billingNote}
			{plan.discount?.cycles && (
				<span className="block">
					<RenewalNote plan={plan} />
				</span>
			)}
		</PlanPrice>
	);
}

function ProCard({ heading }: { heading: Heading }) {
	const { t } = useTranslation("home");
	const { data: session } = authClient.useSession();
	const navigate = useNavigate();
	const [checkingOut, setCheckingOut] = useState(false);
	const { data, isPending, refetch } = usePaddlePlans();
	const { selected, original, savings } = getPublicPlanPricing(data);

	async function selectPro() {
		if (!selected) {
			void refetch();
			return;
		}
		if (!session?.user) {
			navigate({ to: "/signup" });
			return;
		}
		setCheckingOut(true);
		try {
			if (!(await openCheckout(selected, session.user.email))) {
				void refetch();
			}
		} finally {
			setCheckingOut(false);
		}
	}

	const offer = selected?.discount ? (
		<span dir="ltr">
			<DiscountLabel discount={selected.discount} />
		</span>
	) : savings > 0 ? (
		t("pricing.billing.save", { percent: savings })
	) : null;

	return (
		<PlanCard
			tier="pro"
			heading={heading}
			offer={offer}
			pending={isPending}
			price={
				<div aria-live="polite">
					{isPending ? (
						<div aria-hidden="true" className="space-y-3.5 py-0.5">
							<Skeleton className="h-6 w-2/5 bg-ink/10 motion-reduce:animate-none dark:bg-white/10" />
							<Skeleton className="h-4 w-1/2 bg-ink/10 motion-reduce:animate-none dark:bg-white/10" />
						</div>
					) : selected ? (
						<ProPrice plan={selected} original={original} />
					) : (
						<p className="flex min-h-[3.625rem] items-center text-sm">
							{t("app:upgrade.unavailable")}
						</p>
					)}
				</div>
			}
		>
			{isPending ? (
				<Skeleton
					aria-hidden="true"
					className="h-10 rounded-xl bg-sky-top/20 motion-reduce:animate-none"
				/>
			) : (
				<Button
					variant="brand"
					size="lg"
					loading={checkingOut}
					onClick={selectPro}
				>
					{!selected
						? t("app:upgrade.retry")
						: selected.trialDays === 7
							? t("pricing.startTrial")
							: t("pricing.getStarted")}
				</Button>
			)}
		</PlanCard>
	);
}

export function PlanCards({ heading = "h3" }: { heading?: Heading }) {
	const { t } = useTranslation("home");
	return (
		<div className="mx-auto grid max-w-md gap-5 [reading-flow:grid-rows] lg:max-w-none lg:grid-cols-3 lg:gap-y-6">
			<PlanCard
				tier="free"
				heading={heading}
				price={
					<PlanPrice
						amount={
							<>
								<sup className={currencyStyle}>$</sup>0
							</>
						}
						suffix={t("pricing.priceSuffix.forever")}
					>
						{t("pricing.billedNote.free")}
					</PlanPrice>
				}
			>
				<Button variant="outline" size="lg" asChild>
					<Link to="/signup">{t("pricing.getStarted")}</Link>
				</Button>
			</PlanCard>
			<ProCard heading={heading} />
			<PlanCard
				tier="business"
				heading={heading}
				price={
					<PlanPrice amount={t("pricing.customPrice")}>
						{t("pricing.billedNote.custom")}
					</PlanPrice>
				}
			>
				<Button variant="outline" size="lg" asChild>
					<Link to="/for-business">{t("pricing.contactSales")}</Link>
				</Button>
			</PlanCard>
		</div>
	);
}
