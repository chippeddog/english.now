import { useTranslation } from "@english.now/i18n";
import {
	type TutorId,
	TutorPicker,
	useVoiceSample,
} from "@/components/tutor/tutor-picker";
import { getGoal } from "./onboarding-data";
import { StepHeading } from "./step-heading";

export default function TutorStep({
	goal,
	selected,
	onSelect,
}: {
	goal: string;
	selected: TutorId;
	onSelect: (id: TutorId) => void;
}) {
	const { t } = useTranslation("onboarding");
	const sample = useVoiceSample();
	return (
		<>
			<StepHeading title={t("tutor.title")}>{t("tutor.subtitle")}</StepHeading>
			<TutorPicker
				selected={selected}
				onSelect={onSelect}
				sample={sample}
				suggestedId={getGoal(goal).tutorId}
				className="sm:grid-cols-4"
			/>
		</>
	);
}
