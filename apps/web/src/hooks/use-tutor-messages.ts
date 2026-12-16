import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import type { CallCaption } from "./use-realtime-call";

export type TutorMessage = {
	id: string;
	role: string;
	content: string;
	metadata?: { voiceReplyId?: string } | null;
	pending?: boolean;
	startedAt: number;
};

export function useTutorMessages(
	sessionId: string,
	history: Omit<TutorMessage, "startedAt" | "pending">[],
	captions: CallCaption[],
) {
	const { t } = useTranslation("app");
	const { openDialog } = useUpgradeDialog();
	const [draft, setDraft] = useState("");
	const [turns, setTurns] = useState<TutorMessage[]>([]);
	const [sending, setSending] = useState(false);
	const busy = useRef(false);
	const [initial] = useState(() =>
		history.map(({ id, role, content, metadata }) => ({
			id,
			role,
			content,
			metadata,
			startedAt: 0,
		})),
	);
	const messages = useMemo<TutorMessage[]>(() => {
		const live = captions.map(
			({ id, role, text, startedAt, final, voiceReplyId }) => ({
				id,
				role,
				content: text,
				metadata: { voiceReplyId },
				startedAt,
				pending: !final,
			}),
		);
		return [
			...initial,
			...[...live, ...turns].sort((a, b) => a.startedAt - b.startedAt),
		];
	}, [initial, turns, captions]);

	async function sendMessage(
		value: string,
		inputType: "text" | "voice" = "text",
		audioUrl?: string,
	) {
		const content = value.trim();
		if (!content || busy.current) return;
		busy.current = true;
		setSending(true);
		if (inputType === "text") setDraft("");
		const user = {
			id: crypto.randomUUID(),
			role: "user",
			content,
			startedAt: Date.now(),
		};
		const reply = {
			id: crypto.randomUUID(),
			role: "assistant",
			content: "",
			startedAt: Date.now(),
			pending: true,
		};
		setTurns((prev) => [...prev, user, reply]);
		try {
			const response = await fetch(
				`${env.VITE_SERVER_URL}/api/conversation/send`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify({
						sessionId,
						content,
						inputType,
						audioUrl,
						includeAudio: false,
					}),
				},
			);
			if (response.status === 403) openDialog();
			if (!response.ok || !response.body) throw new Error("Message rejected");
			const reader = response.body
				.pipeThrough(new TextDecoderStream())
				.getReader();
			let text = "";
			while (true) {
				const { done, value: chunk } = await reader.read();
				if (!done) text += chunk;
				if (text.endsWith("\n__TUTOR_ERROR__") || (done && !text.trim()))
					throw new Error("Tutor unavailable");
				const current = text;
				setTurns((prev) =>
					prev.map((message) =>
						message.id === reply.id
							? { ...message, content: current, pending: !done }
							: message,
					),
				);
				if (done) break;
			}
		} catch {
			setTurns((prev) =>
				prev.filter(
					(message) => message.id !== reply.id && message.id !== user.id,
				),
			);
			setDraft(content);
			toast.error(t("tutor.sendError"));
		} finally {
			busy.current = false;
			setSending(false);
		}
	}
	return { messages, draft, setDraft, sending, sendMessage };
}
