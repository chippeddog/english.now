import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Zap } from "lucide-react";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/utils/trpc";
import { Panel, ProgressBar } from "./shared";

type Limit = { used: number; limit: number | null };

function UsageRow({ label, usage }: { label: string; usage: Limit }) {
	const limit = usage.limit ?? 0;
	const used = Math.min(usage.used, limit);
	const isMaxed = limit > 0 && used >= limit;

	return (
		<div>
			<div className="flex items-baseline justify-between gap-3 text-sm">
				<span className="text-[#172033]">{label}</span>
				<span className="text-[#5B6478] text-xs tabular-nums">
					{used}/{limit}
				</span>
			</div>
			<ProgressBar
				className="mt-1.5"
				value={limit > 0 ? (used / limit) * 100 : 0}
				label={label}
				fillClassName={isMaxed ? "bg-[#172033]" : "bg-[#3479D7]"}
			/>
		</div>
	);
}

export default function PlanUsage() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const { openDialog } = useUpgradeDialog();
	const { data } = useQuery(trpc.profile.getUsageLimits.queryOptions());

	if (!data || data.isPro) return null;

	return (
		<Panel className="p-4">
			<div className="flex items-center justify-between gap-3">
				<h2 className="font-semibold text-[#172033] text-[15px]">
					{t("home.usage.title")}
				</h2>
				<span className="rounded-md bg-[#F5F7FA] px-2 py-0.5 font-medium text-[#5B6478] text-xs">
					{t("home.usage.free")}
				</span>
			</div>
			<div className="mt-4 space-y-3.5">
				<UsageRow label={t("home.usage.practice")} usage={data.conversation} />
				<UsageRow label={t("home.usage.lessons")} usage={data.lessonStarts} />
				<UsageRow
					label={t("home.usage.reviews")}
					usage={data.vocabularyReviews}
				/>
			</div>
			<Button
				type="button"
				variant="gradientBlue"
				onClick={openDialog}
				className="mt-5 h-9 w-full rounded-[10px] text-sm"
			>
				<Zap className="size-4" />
				{t("home.usage.upgrade")}
			</Button>
		</Panel>
	);
}
