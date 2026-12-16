import type { AppRouter } from "@english.now/api/routers/index";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

export type ReviewResponse =
	inferRouterOutputs<AppRouter>["conversation"]["getReview"];
export type ReviewData = NonNullable<ReviewResponse["review"]>;
export type ReviewProblem = ReviewData["problems"][number];
export type ReviewTask = ReviewData["tasks"][number];
export type ReviewAttempt = ReviewResponse["attempts"][number];
export type SaveReviewResult = Omit<
	inferRouterInputs<AppRouter>["conversation"]["saveReviewTaskResult"],
	"sessionId"
>;
