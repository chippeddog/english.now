import { getCallTutor } from "@english.now/api/services/call-tutors";
import { useTranslation } from "@english.now/i18n";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AudioLines } from "lucide-react";
import { Button } from "@/components/ui/button";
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
	const tutor = getCallTutor(
		active?.type === "conversation"
			? active.tutorId
			: profile?.preferredTutorId,
	);

	return (
		<section className="relative isolate flex min-h-52 overflow-hidden rounded-3xl bg-[#EEF7FF] text-[#172033] ring-1 ring-[#172033]/6">
			<img
				className="-z-10 absolute inset-y-0 end-0 h-full w-[38%] object-cover object-[50%_18%] sm:w-[36%]"
				src={`/images/home/tutor-${tutor.id}.jpg`}
				alt=""
			/>
			<div className="-z-10 absolute inset-0 bg-linear-to-r from-[#F5FAFF] via-[#EEF7FF] via-[65%] to-75% to-transparent rtl:bg-linear-to-l" />
			<div className="flex w-[68%] flex-col items-start gap-2 p-5 pe-2 sm:p-7">
				<h2 className="text-balance font-semibold text-[22px] leading-tight tracking-[-0.024em] sm:text-2xl">
					{t("tutor.title")}
				</h2>
				<p className="line-clamp-3 max-w-[36ch] text-[#5B6478] text-sm leading-relaxed [overflow-wrap:anywhere] sm:text-[15px]">
					{active
						? t("tutor.resumeTopic", { name: tutor.name, topic: active.title })
						: t("tutor.intro")}
				</p>
				<div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3">
					<Button
						asChild
						size="lg"
						className="rounded-full bg-[#0062CC] shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] hover:bg-[#0056B3]"
					>
						{active ? (
							<Link
								to="/conversation/$sessionId"
								params={{ sessionId: active.id }}
							>
								<AudioLines />
								{t("tutor.resume")}
							</Link>
						) : (
							<Link to="/practice/tutor">
								<AudioLines />
								{t("call.practiceWith", { name: tutor.name })}
							</Link>
						)}
					</Button>
					{active && (
						<Link
							to="/practice/tutor"
							className="py-2 font-medium text-[#0062CC] text-sm hover:underline"
						>
							{t("tutor.new")}
						</Link>
					)}
				</div>
			</div>
		</section>
	);
}
