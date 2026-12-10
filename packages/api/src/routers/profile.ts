import { and, db, eq, sql, userActivity, userProfile } from "@english.now/db";
import { z } from "zod";
import { protectedProcedure, router } from "../index";
import { timeZoneSchema } from "../lib/timezone";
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
			const rows = await db
				.selectDistinct({
					date: sql<string>`to_char((${userActivity.activityAt} AT TIME ZONE ${input.timezone})::date, 'YYYY-MM-DD')`.as(
						"date",
					),
				})
				.from(userActivity)
				.where(
					and(
						eq(userActivity.userId, ctx.session.user.id),
						sql`${userActivity.activityAt} >= DATE_TRUNC('week', NOW() AT TIME ZONE ${input.timezone})::timestamptz`,
					),
				);

			return rows.map((r) => r.date);
		}),
	getDailyPracticeTime: protectedProcedure
		.input(z.object({ timezone: timeZoneSchema }))
		.query(async ({ ctx, input }) => {
			const rows = await db
				.select({
					date: sql<string>`to_char((${userActivity.activityAt} AT TIME ZONE ${input.timezone})::date, 'YYYY-MM-DD')`.as(
						"date",
					),
					seconds:
						sql<number>`COALESCE(SUM(${userActivity.durationSeconds}), 0)`.as(
							"seconds",
						),
				})
				.from(userActivity)
				.where(
					and(
						eq(userActivity.userId, ctx.session.user.id),
						sql`${userActivity.activityAt} >= DATE_TRUNC('week', NOW() AT TIME ZONE ${input.timezone})::timestamptz`,
					),
				)
				.groupBy(sql`1`);

			return rows.map((r) => ({ date: r.date, seconds: Number(r.seconds) }));
		}),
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

			await db
				.update(userProfile)
				.set(updates)
				.where(eq(userProfile.userId, ctx.session.user.id));

			return { success: true };
		}),
});

export type ProfileRouter = typeof profileRouter;
