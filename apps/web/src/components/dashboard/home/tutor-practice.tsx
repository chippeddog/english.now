import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AudioLines } from "lucide-react";
import { TutorCard, TutorCardButton } from "@/components/tutor/tutor-card";
import { useTRPC } from "@/utils/trpc";

export default function TutorPractice() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const { data: profile } = useQuery(trpc.profile.get.queryOptions());
	const { data } = useQuery(
		trpc.practice.getRecentSessions.queryOptions({
			type: "conversation",
			limit: 3,
		}),
	);
	const active = data?.items.find((item) => item.status === "active");
	const tutor = getCallTutor(profile?.preferredTutorId);
	const activeTutor =
		active?.type === "conversation" ? getCallTutor(active.tutorId) : tutor;

	return (
		<TutorCard
			tutorId={tutor.id}
			title={t("tutor.title")}
			description={
				active
					? t("tutor.resumeTopic", {
							name: activeTutor.name,
							topic: active.title,
						})
					: t("tutor.intro")
			}
		>
			<TutorCardButton asChild>
				{active ? (
					<Link to="/conversation/$sessionId" params={{ sessionId: active.id }}>
						<AudioLines />
						{t("tutor.resume")}
					</Link>
				) : (
					<Link to="/practice/tutor">
						<AudioLines />
						{t("call.practiceWith", { name: tutor.name })}
					</Link>
				)}
			</TutorCardButton>
			{active && (
				<Link
					to="/practice/tutor"
					className="py-2 font-medium text-[#0062CC] text-sm hover:underline"
				>
					{t("tutor.new")}
				</Link>
			)}
		</TutorCard>
	);
}
