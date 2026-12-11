import { useTranslation } from "@english.now/i18n";
import { ArrowLeft, LogOut } from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type OnboardingStepId, QUESTION_STEP_IDS } from "./onboarding-data";

export function OnboardingHeader({
	stepId,
	canGoBack,
	isEditingFromPlan,
	onBack,
	onSignOut,
	isScrolled,
}: {
	stepId: OnboardingStepId;
	canGoBack: boolean;
	isEditingFromPlan: boolean;
	onBack: () => void;
	onSignOut: () => void;
	isScrolled: boolean;
}) {
	const { t } = useTranslation("onboarding");
	const { t: tCommon } = useTranslation("common");

	const questionIndex = QUESTION_STEP_IDS.indexOf(stepId);
	const isQuestionStep = questionIndex !== -1;

	const backLabel = isEditingFromPlan
		? t("header.backToPlan")
		: tCommon("actions.back");

	const backButton = canGoBack ? (
		<button
			type="button"
			onClick={onBack}
			aria-label={backLabel}
			title={backLabel}
			className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center focus-visible:outline-none"
		>
			<ArrowLeft className="size-4" />
		</button>
	) : null;

	return (
		<header
			className={cn(
				"sticky top-0 z-40 transition-colors duration-200",
				isScrolled
					? "border-[rgba(23,32,51,0.08)] border-b bg-[#F7F8FA]/85 backdrop-blur-md"
					: "border-transparent border-b bg-transparent",
			)}
		>
			<div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
				<div className="flex min-w-0 flex-1 items-center gap-2.5">
					<div className="flex items-center gap-2">
						<LogoMark className="size-8" />
					</div>
					{!isQuestionStep ? backButton : null}
				</div>

				{isQuestionStep ? (
					<div className="flex flex-1 items-center justify-center gap-3">
						{backButton}
						<div
							role="progressbar"
							aria-valuemin={1}
							aria-valuemax={QUESTION_STEP_IDS.length}
							aria-valuenow={questionIndex + 1}
							aria-label={t("header.stepOf", {
								current: questionIndex + 1,
								total: QUESTION_STEP_IDS.length,
							})}
							className="flex w-full max-w-md items-center gap-3"
						>
							{QUESTION_STEP_IDS.map((id, idx) => {
								const isCompleted = idx < questionIndex;
								const isCurrent = idx === questionIndex;
								return (
									<div
										key={id}
										className="h-1 flex-1 overflow-hidden rounded-full bg-[rgba(23,32,51,0.1)]"
									>
										<div
											className={cn(
												"h-full rounded-full transition-all duration-300 ease-out",
												isCompleted
													? "w-full bg-[#172033]"
													: isCurrent
														? "w-full bg-linear-to-r from-[#1D92FB] to-[#28A4FE]"
														: "w-0",
											)}
										/>
									</div>
								);
							})}
						</div>
					</div>
				) : (
					<div className="hidden flex-1 sm:block" />
				)}

				<div className="flex flex-1 items-center justify-end gap-1.5">
					<LanguageSwitcher className="h-9" />
					<Button
						variant="outline"
						size="icon"
						aria-label={t("header.signOut")}
						title={t("header.signOut")}
						className="size-9 cursor-pointer rounded-xl border-[rgba(23,32,51,0.08)] bg-white text-[#5B6478] shadow-none hover:bg-[#F5F7FA] hover:text-[#172033]"
						onClick={onSignOut}
					>
						<LogOut className="size-4" />
					</Button>
				</div>
			</div>
		</header>
	);
}
