import { useTranslation } from "@english.now/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, History } from "lucide-react";
import { TutorPicker } from "@/components/tutor/tutor-picker";
import { createTitle } from "@/utils/title";

export const Route = createFileRoute("/_dashboard/practice/tutor")({
	component: TutorPracticePage,
	head: () => ({ meta: [{ title: createTitle("AI tutor") }] }),
});

function TutorPracticePage() {
	const { t } = useTranslation("app");
	return (
		<div className="mx-auto w-full max-w-5xl px-4 pt-2 pb-6 text-[#172033] sm:px-8 md:py-5">
			<div className="mb-4 flex items-center justify-between text-[#5B6478] text-sm md:mb-5">
				<Link
					to="/dashboard"
					className="hidden min-h-10 items-center gap-1 hover:text-[#0062CC] md:flex"
				>
					<ChevronLeft className="size-4 rtl:rotate-180" />
					{t("nav.home")}
				</Link>
				<h1 className="font-geist-serif text-2xl text-[#172033] leading-tight tracking-tight md:hidden">
					{t("tutor.title")}
				</h1>
				<Link
					aria-label={t("tutor.history")}
					to="/sessions"
					search={{ type: "conversation" }}
					className="flex min-h-10 min-w-10 items-center justify-center gap-2 hover:text-[#0062CC]"
				>
					<History className="size-5 md:size-4" />
					<span className="hidden md:inline">{t("tutor.history")}</span>
				</Link>
			</div>
			<h1 className="mb-6 hidden font-geist-serif text-3xl leading-tight tracking-[-0.03em] sm:text-4xl md:block">
				{t("tutor.title")}
			</h1>
			<TutorPicker />
		</div>
	);
}
