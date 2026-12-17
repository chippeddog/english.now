import { useTranslation } from "@english.now/i18n";
import { Button } from "@/components/ui/button";

export function ProfileLoadError({ onRetry }: { onRetry: () => void }) {
	const { t } = useTranslation(["app", "common"]);

	return (
		<div
			role="alert"
			className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 text-[#5B6478] text-sm sm:px-5"
		>
			{t("common:errors.generic")}
			<Button
				type="button"
				variant="outline"
				onClick={onRetry}
				className="cursor-pointer rounded-[10px]"
			>
				{t("app:journey.retry")}
			</Button>
		</div>
	);
}
