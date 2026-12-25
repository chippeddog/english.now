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
	it("keeps existing topic starts compatible and rejects empty topics", () => {
		expect(
			startTutorSchema.parse({ scenario: "books", scenarioType: "topic" }),
		).toEqual({
			scenario: "books",
			scenarioType: "topic",
		});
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
	it("builds distinct conversations and roleplays from the catalog", () => {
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
			expect(session.mode).toBe(
				item.aiRole ? "roleplay" : "general-conversation",
			);
			expect(session.sessionLabel).toBe(item.name);
			expect(session.context.systemPrompt).toContain(item.description);
			if (item.aiRole) {
				expect(session.context.participants.aiRole).toBe(item.aiRole);
			}
		}
	});
	it("looks up personalized choices in the selected group only", () => {
		const suggestions = {
			topics: [
				{
					id: "books",
					name: "Books",
					icon: "book",
					description: "Describe a novel.",
				},
			],
			roleplays: [],
		};
		expect(
			resolveTutorActivity(
				{ scenario: "books", scenarioType: "topic" },
				suggestions,
			)?.scenarioName,
		).toBe("Books");
		expect(
			resolveTutorActivity(
				{ scenario: "books", scenarioType: "roleplay" },
				suggestions,
			),
		).toBeNull();
		expect(
			resolveTutorActivity({ scenario: "books", scenarioType: "topic" }),
		).toBeNull();
		expect(
			resolveTutorActivity(
				{ scenario: "books", scenarioType: "preset" },
				suggestions,
			),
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
