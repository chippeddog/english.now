import { and, db, eq, sql, userActivity, userProfile } from "@english.now/db";
import { z } from "zod";
import { protectedProcedure, router } from "../index";
import { timeZoneSchema } from "../lib/timezone";
import { CALL_TUTORS } from "../services/call-tutors";
import {
	getLessonAccessSummary,
	getPracticeAccessSummary,
	getVocabularyAccessSummary,
} from "../services/feature-gating";
import { getTimeZoneUpdate } from "../services/profile-timezone";
import {
	getCurrentSubscription,
	getSubscriptionSummaryForUser,
} from "../services/subscription";

async function getPracticeDays(
	userId: string,
	timezone: string,
	month?: string,
) {
	const start = month
		? sql`${`${month}-01`}::timestamp`
		: sql`date_trunc('week', now() AT TIME ZONE ${timezone})`;
	const interval = month ? sql`interval '1 month'` : sql`interval '1 week'`;
	// activity_at stores UTC without a time zone. Convert each local boundary
	// separately so weeks and months that cross a DST change include the right days.
	const rows = await db
		.select({
			date: sql<string>`to_char(${userActivity.activityAt} AT TIME ZONE 'UTC' AT TIME ZONE ${timezone}, 'YYYY-MM-DD')`,
			seconds:
				sql<number>`coalesce(sum(${userActivity.durationSeconds}), 0)`.mapWith(
					Number,
				),
		})
		.from(userActivity)
		.where(
			and(
				eq(userActivity.userId, userId),
				sql`${userActivity.activityAt} >= (${start} AT TIME ZONE ${timezone}) AT TIME ZONE 'UTC'`,
				sql`${userActivity.activityAt} < ((${start} + ${interval}) AT TIME ZONE ${timezone}) AT TIME ZONE 'UTC'`,
			),
		)
		.groupBy(sql`1`);
	return rows;
}

export const profileRouter = router({
	get: protectedProcedure.query(async ({ ctx }) => {
		const [profile, subscription] = await Promise.all([
			db
				.select()
				.from(userProfile)
				.where(eq(userProfile.userId, ctx.session.user.id))
				.limit(1)
				.then(([result]) => result ?? null),
			getSubscriptionSummaryForUser(ctx.session.user.id),
		]);

		if (!profile) return null;

		return {
			...profile,
			subscription,
		};
	}),
	getStreakData: protectedProcedure.query(async ({ ctx }) => {
		const [profile] = await db
			.select({
				currentStreak: userProfile.currentStreak,
				longestStreak: userProfile.longestStreak,
				lastActivityAt: userProfile.lastActivityAt,
				timezone: userProfile.timezone,
			})
			.from(userProfile)
			.where(eq(userProfile.userId, ctx.session.user.id))
			.limit(1);
		return profile ?? null;
	}),
	getWeeklyActivity: protectedProcedure
		.input(z.object({ timezone: timeZoneSchema }))
		.query(async ({ ctx, input }) => {
			const rows = await getPracticeDays(ctx.session.user.id, input.timezone);
			return rows.map((r) => r.date);
		}),
	getDailyPracticeTime: protectedProcedure
		.input(
			z.object({
				timezone: timeZoneSchema,
				month: z
					.string()
					.regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/)
					.optional(),
			}),
		)
		.query(({ ctx, input }) =>
			getPracticeDays(ctx.session.user.id, input.timezone, input.month),
		),
	getSubscription: protectedProcedure.query(async ({ ctx }) => {
		return getCurrentSubscription(ctx.session.user.id);
	}),
	getBillingStatus: protectedProcedure.query(async ({ ctx }) => {
		return getSubscriptionSummaryForUser(ctx.session.user.id);
	}),
	getUsageLimits: protectedProcedure.query(async ({ ctx }) => {
		const [practice, lessons, vocabulary] = await Promise.all([
			getPracticeAccessSummary(ctx.session.user.id),
			getLessonAccessSummary(ctx.session.user.id),
			getVocabularyAccessSummary(ctx.session.user.id),
		]);

		return {
			isPro: practice.isPro,
			conversation: practice.conversation,
			pronunciation: practice.pronunciation,
			grammar: practice.grammar,
			lessonStarts: lessons.newLessonStarts,
			vocabularyAdds: vocabulary.adds,
			vocabularyReviews: vocabulary.reviews,
		};
	}),
	saveOnboarding: protectedProcedure
		.input(
			z.object({
				nativeLanguage: z.string().max(16),
				proficiencyLevel: z.string().max(32),
				dailyGoal: z.number().int().min(0).max(1440),
				focusAreas: z.array(z.string().max(64)).max(20),
				goal: z.string().max(200),
				timezone: timeZoneSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const timeZoneUpdate = await getTimeZoneUpdate(
				ctx.session.user.id,
				input.timezone,
			);

			await db
				.update(userProfile)
				.set({
					nativeLanguage: input.nativeLanguage,
					level: input.proficiencyLevel,
					dailyGoal: input.dailyGoal,
					focusAreas: input.focusAreas,
					goal: input.goal,
					...timeZoneUpdate,
					isOnboardingCompleted: true,
				})
				.where(eq(userProfile.userId, ctx.session.user.id));

			return { success: true };
		}),
	updateProfile: protectedProcedure
		.input(
			z.object({
				nativeLanguage: z.string().max(16).optional(),
				level: z.string().max(32).optional(),
				dailyGoal: z.number().int().min(0).max(1440).optional(),
				focusAreas: z.array(z.string().max(64)).max(20).optional(),
				interests: z.array(z.string().max(64)).max(20).optional(),
				goal: z.string().max(200).optional(),
				timezone: timeZoneSchema.optional(),
				voiceModel: z.string().max(64).optional(),
				preferredTutorId: z.enum(CALL_TUTORS.map(({ id }) => id)).optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const updates: Record<string, unknown> = {
				updatedAt: new Date(),
			};
			if (input.nativeLanguage !== undefined)
				updates.nativeLanguage = input.nativeLanguage;
			if (input.level !== undefined) updates.level = input.level;
			if (input.dailyGoal !== undefined) updates.dailyGoal = input.dailyGoal;
			if (input.focusAreas !== undefined) updates.focusAreas = input.focusAreas;
			if (input.interests !== undefined) updates.interests = input.interests;
			if (input.goal !== undefined) updates.goal = input.goal;
			if (input.timezone !== undefined) {
				Object.assign(
					updates,
					await getTimeZoneUpdate(ctx.session.user.id, input.timezone),
				);
			}
			if (input.voiceModel !== undefined) updates.voiceModel = input.voiceModel;
			if (input.preferredTutorId !== undefined)
				updates.preferredTutorId = input.preferredTutorId;

			await db
				.update(userProfile)
				.set(updates)
				.where(eq(userProfile.userId, ctx.session.user.id));

			return { success: true };
		}),
});

export type ProfileRouter = typeof profileRouter;
