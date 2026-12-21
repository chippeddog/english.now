import type { ConversationSessionContext } from "@english.now/db";
import { describe, expect, it } from "vitest";
import { buildConversationSessionFromPayload } from "../prompts/conversation/session";
import {
	buildVoiceInstructions,
	getCallTutor,
	getTutorSessionSettings,
	remainingVoiceSeconds,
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
			channel: "messages",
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
				expect(activity.opening).toBeTruthy();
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
	it("reads the original voice deadline and tutor on legacy calls", () => {
		const settings = getTutorSessionSettings({
			context: legacy,
			tutorId: null,
			voiceLimitSeconds: null,
			voiceStartedAt: null,
		});
		expect(settings).toMatchObject({
			tutor: { id: "jack" },
			startedAt,
			maxSeconds: 180,
		});
	});
	it("prefers the persisted session fields and leaves old text chats untimed", () => {
		expect(
			getTutorSessionSettings({
				context: legacy,
				tutorId: "priya",
				voiceLimitSeconds: 600,
				voiceStartedAt: startedAt,
			}),
		).toMatchObject({ tutor: { id: "priya" }, maxSeconds: 600 });
		expect(
			getTutorSessionSettings({
				context: null,
				tutorId: null,
				voiceLimitSeconds: null,
				voiceStartedAt: null,
			}),
		).toMatchObject({ tutor: { id: "emma" }, startedAt: null });
	});
	it("does not grant additional time on a reconnect or a clock change", () => {
		const now = (seconds: number) =>
			new Date(startedAt.getTime() + seconds * 1000);
		expect(remainingVoiceSeconds(180, null, now(200))).toBe(180);
		expect(remainingVoiceSeconds(180, startedAt, now(-2))).toBe(180);
		expect(remainingVoiceSeconds(180, startedAt, now(17.6))).toBe(163);
		expect(remainingVoiceSeconds(180, startedAt, now(181))).toBe(0);
	});
	it("carries tutor, proficiency and prior dialogue into live voice", () => {
		const base = tutorInstructions(getCallTutor("leo"), "intermediate");
		const history = [{ role: "user", content: "I like hiking." }];
		const instructions = buildVoiceInstructions(base, history);
		expect(instructions).toContain("Leo");
		expect(instructions).toContain("B1");
		expect(instructions).toContain(JSON.stringify(history));
		expect(instructions).toContain("without another greeting");
		expect(buildVoiceInstructions(base, [])).toContain("Open with");
	});
});
