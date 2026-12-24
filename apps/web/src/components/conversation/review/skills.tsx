import { SKILL_TINT } from "@/components/dashboard/home/shared";
import {
	type AppIcon,
	BookAIcon,
	MessagesIcon,
	MicIcon,
	SquarePenIcon,
	WaveformIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { ReviewSkill } from "@/types/conversation-review";

const SKILLS: Record<ReviewSkill, { icon: AppIcon; tint: string }> = {
	pronunciation: { icon: MicIcon, tint: SKILL_TINT.pronunciation },
	vocabulary: { icon: BookAIcon, tint: SKILL_TINT.vocabulary },
	grammar: { icon: SquarePenIcon, tint: SKILL_TINT.grammar },
	fluency: { icon: WaveformIcon, tint: SKILL_TINT.conversation },
	coherence: { icon: MessagesIcon, tint: SKILL_TINT.review },
};

export function SkillChip({
	skill,
	className,
}: {
	skill: ReviewSkill;
	className?: string;
}) {
	const { icon: Icon, tint } = SKILLS[skill];
	return (
		<span
			aria-hidden
			className={cn(
				"grid size-9 shrink-0 place-items-center rounded-[10px] text-ink",
				tint,
				className,
			)}
		>
			<Icon className="size-[18px]" />
		</span>
	);
}
