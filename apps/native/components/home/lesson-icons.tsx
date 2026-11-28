import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import type { IconName } from "@/lib/onboarding-options";
import { useThemeColors } from "@/lib/theme";

export type LessonStatus = "completed" | "current" | "available" | "locked";
export type UnitStatus = "completed" | "active" | "locked";

const LESSON_TYPE_ICONS: Record<string, IconName> = {
	grammar: "create-outline",
	vocabulary: "book-outline",
	reading: "document-text-outline",
	listening: "volume-medium-outline",
	speaking: "play-outline",
	writing: "school-outline",
	input: "book-outline",
	teach: "create-outline",
	practice: "play-outline",
	review: "checkmark",
	assessment: "school-outline",
};

function Circle({
	className,
	icon,
	color,
	size = 14,
}: {
	className: string;
	icon: IconName;
	color: string;
	size?: number;
}) {
	return (
		<View
			className={`size-7 items-center justify-center rounded-full border ${className}`}
		>
			<Ionicons name={icon} size={size} color={color} />
		</View>
	);
}

const COMPLETED = (
	<Circle
		className="border-emerald-600 bg-emerald-600"
		icon="checkmark"
		color="#fff"
		size={16}
	/>
);
function Locked() {
	const colors = useThemeColors();
	return (
		<Circle
			className="border-line bg-surface"
			icon="lock-closed"
			color={colors.inkFaint}
			size={12}
		/>
	);
}

export function LessonIcon({ status, type }: { status: string; type: string }) {
	const colors = useThemeColors();
	if (status === "completed") return COMPLETED;
	if (status === "locked") return <Locked />;
	const icon = LESSON_TYPE_ICONS[type] ?? "book-outline";
	return status === "current" ? (
		<Circle
			className="border-lime-300 bg-lime-200"
			icon={icon}
			color="#4d7c0f"
		/>
	) : (
		<Circle
			className="border-line bg-surface"
			icon={icon}
			color={colors.inkFaint}
		/>
	);
}

export function UnitStatusIcon({ status }: { status: string }) {
	if (status === "completed") return COMPLETED;
	if (status === "locked") return <Locked />;
	return (
		<Circle
			className="border-lime-300 bg-lime-200"
			icon="play"
			color="#4d7c0f"
		/>
	);
}
