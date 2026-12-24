import type { AppRouter } from "@english.now/api/routers/index";
import type { REPORT_SKILLS } from "@english.now/api/services/report-criteria";
import type { inferRouterOutputs } from "@trpc/server";

type Output = inferRouterOutputs<AppRouter>;
type ReportSkill = (typeof REPORT_SKILLS)[number];

export type ReviewResponse = Output["conversation"]["getReview"];
export type ReviewData = NonNullable<ReviewResponse["review"]>;
export type ReviewProblem = ReviewData["problems"][number];
export type ReviewMessage = ReviewResponse["messages"][number];
export type ReviewSkill = ReportSkill["skill"];
export type ReviewCriterion = ReportSkill["criteria"][number];
export type SessionBank = Output["mistakeBank"]["session"];
