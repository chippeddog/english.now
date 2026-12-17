import { db, eq, userActivity, userProfile } from "@english.now/db";

import type { DbExecutor } from "./feature-usage";

export async function recordActivity(
	userId: string,
	activityType: string,
	durationSeconds?: number,
	executor: DbExecutor = db,
) {
	const now = new Date();

	await executor.insert(userActivity).values({
		id: crypto.randomUUID(),
		userId,
		activityType,
		durationSeconds: durationSeconds ?? null,
		completedAt: now,
		activityAt: now,
	});

	const [profile] = await executor
		.select({
			currentStreak: userProfile.currentStreak,
			longestStreak: userProfile.longestStreak,
			lastActivityAt: userProfile.lastActivityAt,
			timezone: userProfile.timezone,
		})
		.from(userProfile)
		.where(eq(userProfile.userId, userId))
		.limit(1);

	if (!profile) return;

	const timezone = profile.timezone || "UTC";

	const todayInTz = new Date(
		now.toLocaleString("en-US", { timeZone: timezone }),
	);
	const lastActivityInTz = new Date(
		profile.lastActivityAt.toLocaleString("en-US", { timeZone: timezone }),
	);

	const todayDate = new Date(
		todayInTz.getFullYear(),
		todayInTz.getMonth(),
		todayInTz.getDate(),
	);
	const lastActivityDate = new Date(
		lastActivityInTz.getFullYear(),
		lastActivityInTz.getMonth(),
		lastActivityInTz.getDate(),
	);

	const diffDays = Math.floor(
		(todayDate.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24),
	);

	let newStreak: number;

	if (diffDays === 0) {
		newStreak = Math.max(profile.currentStreak, 1);
	} else if (diffDays === 1) {
		newStreak = profile.currentStreak + 1;
	} else {
		newStreak = 1;
	}

	const newLongest = Math.max(newStreak, profile.longestStreak);

	await executor
		.update(userProfile)
		.set({
			currentStreak: newStreak,
			longestStreak: newLongest,
			lastActivityAt: now,
			updatedAt: now,
		})
		.where(eq(userProfile.userId, userId));
}
