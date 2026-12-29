import { useTranslation } from "@english.now/i18n";
import { createFileRoute, Link } from "@tanstack/react-router";
import { TutorPracticeSetup } from "@/components/tutor/tutor-practice-setup";
import { ChevronLeftIcon } from "@/components/ui/icons";

export const Route = createFileRoute("/_dashboard/practice/tutor")({
	component: TutorPracticePage,
});

function TutorPracticePage() {
	const { t } = useTranslation("app");
	return (
		<div className="mx-auto w-full max-w-2xl px-4 pt-2 pb-6 text-ink sm:px-8 md:pb-12">
			<Link
				to="/dashboard"
				className="mb-4 hidden min-h-8 w-fit items-center gap-1 text-slate-ink text-sm hover:text-cobalt md:flex"
			>
				<ChevronLeftIcon className="size-4 rtl:rotate-180" />
				{t("nav.home")}
			</Link>
			<h1 className="sm:title-page mb-5 text-balance font-geist-serif text-[1.625rem] leading-tight tracking-tight sm:mb-7">
				{t("call.chooseTopic")}
			</h1>
			<TutorPracticeSetup />
		</div>
	);
}
