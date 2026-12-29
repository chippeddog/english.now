import type { ConversationSessionContext } from "@english.now/db";
import { describe, expect, it } from "vitest";
import { buildConversationSessionFromPayload } from "../prompts/conversation/session";
import {
	CALL_TUTORS,
	getCallTutor,
	getSessionTutor,
	tutorInstructions,
} from "./call-tutors";
import { startTutorSchema } from "./start-tutor-session";
import { resolveTutorActivity, TUTOR_ACTIVITIES } from "./tutor-activities";

describe("tutor activities", () => {
	it("rejects empty and oversized topics", () => {
		expect(
			startTutorSchema.safeParse({ scenario: "  ", scenarioType: "custom" })
				.success,
		).toBe(false);
		expect(
			startTutorSchema.safeParse({
				scenario: "x".repeat(201),
				scenarioType: "custom",
			}).success,
		).toBe(false);
	});
	it("ignores obsolete channel options on older clients", () => {
		const input = { scenario: "free", scenarioType: "preset" };
		for (const channel of ["messages", "live"]) {
			expect(startTutorSchema.parse({ ...input, channel })).toEqual(input);
		}
	});
	it("builds each preset with the right tutor mode and goal", () => {
		for (const item of TUTOR_ACTIVITIES) {
			const activity = resolveTutorActivity({
				scenario: item.id,
				scenarioType: "preset",
			});
			if (!activity) throw new Error(item.id);
			const session = buildConversationSessionFromPayload(
				activity,
				"intermediate",
			);
			expect(session.mode).toBe(item.mode);
			expect(session.context.modeConfig.kind).toBe(item.mode);
			expect(session.sessionLabel).toBe(item.name);
			expect(session.context.systemPrompt).toContain(item.description);
			if (item.mode === "roleplay") {
				expect(session.context.participants.aiRole).toBe(item.aiRole);
			}
		}
	});
	it("teaches the previewed phrase before guided and independent practice", () => {
		const lessons = TUTOR_ACTIVITIES.filter(
			(item) => item.mode === "mini-class",
		);
		expect(lessons.length).toBeGreaterThan(0);
		for (const lesson of lessons) {
			const activity = resolveTutorActivity({
				scenario: lesson.id,
				scenarioType: "preset",
			});
			if (!activity) throw new Error(lesson.id);
			const { context } = buildConversationSessionFromPayload(
				activity,
				"beginner",
			);
			expect(context.modeConfig).toMatchObject({
				kind: "mini-class",
				lessonId: lesson.id,
				objective: lesson.description,
				steps: [
					expect.stringContaining(lesson.example),
					expect.stringContaining(lesson.practice),
					expect.stringContaining(lesson.challenge),
				],
			});
			expect(context.systemPrompt).toContain(lesson.phrase);
			expect(context.systemPrompt).toContain(lesson.example);
		}
	});
	it("distinguishes Free Talk from a custom topic with the same title", () => {
		for (const scenarioType of ["preset", "custom"] as const) {
			const activity = resolveTutorActivity({
				scenario: scenarioType === "preset" ? "free" : "Free talk",
				scenarioType,
			});
			if (!activity) throw new Error(scenarioType);
			const { context } = buildConversationSessionFromPayload(
				activity,
				"beginner",
			);
			expect(context.modeConfig).toMatchObject({
				kind: "general-conversation",
				topicId: scenarioType === "preset" ? "free" : "custom",
			});
		}
	});
	it("rejects activities that are not in the catalog", () => {
		expect(
			resolveTutorActivity({ scenario: "books", scenarioType: "preset" }),
		).toBeNull();
	});
	it("treats a custom title as discussion material even if it matches a preset id", () => {
		expect(
			resolveTutorActivity({ scenario: "interview", scenarioType: "custom" }),
		).toMatchObject({
			scenarioType: "topic",
			scenarioName: "interview",
			scenario: "custom",
		});
	});
});

describe("tutor continuity", () => {
	it("leaves the tutor to the profile unless a legacy client supplies one", () => {
		const input = { scenario: "free", scenarioType: "preset" };
		expect(startTutorSchema.parse(input).tutorId).toBeUndefined();
		expect(startTutorSchema.parse({ ...input, tutorId: "jack" }).tutorId).toBe(
			"jack",
		);
		expect(
			startTutorSchema.safeParse({ ...input, tutorId: "unknown" }).success,
		).toBe(false);
	});
	it("supports saved preferences and falls back for new or retired tutors", () => {
		expect(getCallTutor("priya").name).toBe("Priya");
		expect(getCallTutor(null).id).toBe("emma");
		expect(getCallTutor("retired").id).toBe("emma");
	});
	const startedAt = new Date("2026-01-02T14:00:00Z");
	const legacy: ConversationSessionContext = {
		mode: "phone-call",
		display: { title: "Travel", subtitle: "" },
		participants: { aiRole: "Jack" },
		goals: [],
		systemPrompt: "Travel",
		modeConfig: {
			kind: "phone-call",
			tutorId: "jack",
			connectedAt: startedAt.toISOString(),
			maxSeconds: 180,
		},
	};
	it("resolves legacy tutors but prefers the session selection", () => {
		expect(getSessionTutor({ context: legacy, tutorId: null }).id).toBe("jack");
		expect(getSessionTutor({ context: legacy, tutorId: "priya" }).id).toBe(
			"priya",
		);
		expect(getSessionTutor({ context: null, tutorId: null }).id).toBe("emma");
	});
	it("gives every tutor a voice of their own", () => {
		const voices = CALL_TUTORS.map(({ voice }) => voice);
		expect(CALL_TUTORS).toHaveLength(8);
		expect(new Set(voices).size).toBe(CALL_TUTORS.length);
	});
	it("keeps the selected personality and level in a speech-friendly prompt", () => {
		const prompt = tutorInstructions(getCallTutor("leo"), "intermediate");
		expect(prompt).toContain("Leo");
		expect(prompt).toContain("B1");
		expect(prompt).toContain("plain spoken English");
	});
});
