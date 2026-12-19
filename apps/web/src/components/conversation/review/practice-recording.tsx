import { useTranslation } from "@english.now/i18n";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoaderIcon, MicIcon, StopIcon } from "@/components/ui/icons";
import useVoiceRecorder from "@/hooks/use-voice-recorder";
import { Listen, useReportAudio } from "./report-audio";

export function PracticeRecording({
	onPractice,
	scored,
	disabled,
}: {
	onPractice: (audio: Blob) => void | Promise<void>;
	scored?: boolean;
	disabled?: boolean;
}) {
	const { t } = useTranslation("app");
	const { isRecording, startRecording, stopRecording } = useVoiceRecorder();
	const { stop: stopAudio, recording, setRecording } = useReportAudio();
	const ownsMicrophone = useRef(false);
	const [busy, setBusy] = useState(false);
	const [clip, setClip] = useState<string>();
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			if (ownsMicrophone.current) setRecording(false);
		};
	}, [setRecording]);
	useEffect(
		() => () => {
			if (clip) URL.revokeObjectURL(clip);
		},
		[clip],
	);

	const finish = useCallback(async () => {
		setBusy(true);
		try {
			const audio = await stopRecording();
			if (!mounted.current) return;
			ownsMicrophone.current = false;
			setRecording(false);
			if (!audio?.size) {
				toast.error(t("tutor.recordError"));
				return;
			}
			setClip(URL.createObjectURL(audio));
			await onPractice(audio);
		} finally {
			if (mounted.current) setBusy(false);
		}
	}, [onPractice, stopRecording, setRecording, t]);
	const finishRef = useRef(finish);
	useEffect(() => {
		finishRef.current = finish;
	}, [finish]);
	useEffect(() => {
		if (!isRecording || busy) return;
		const timer = window.setTimeout(() => void finishRef.current(), 30000);
		return () => window.clearTimeout(timer);
	}, [isRecording, busy]);
	async function record() {
		if (isRecording) return finish();
		setBusy(true);
		stopAudio();
		ownsMicrophone.current = true;
		setRecording(true);
		if (await startRecording()) setClip(undefined);
		else if (mounted.current) {
			ownsMicrophone.current = false;
			setRecording(false);
			toast.error(t("tutor.recordError"));
		}
		if (mounted.current) setBusy(false);
	}
	return (
		<>
			<Button
				type="button"
				size="sm"
				className="h-10 cursor-pointer rounded-full bg-[#0062CC] px-4 text-white hover:bg-[#0056B3]"
				disabled={busy || ((disabled || recording) && !isRecording)}
				onClick={() => void record()}
			>
				{busy ? (
					<LoaderIcon className="motion-safe:animate-spin" />
				) : isRecording ? (
					<StopIcon variant="filled" className="size-4" />
				) : (
					<MicIcon className="size-4" />
				)}
				{t(
					isRecording
						? scored
							? "report.stopScore"
							: "tutor.stopRecording"
						: busy && scored && clip
							? "report.scoring"
							: clip
								? "tutor.retry"
								: "tutor.practiceAloud",
				)}
			</Button>
			{clip && (
				<Listen
					url={clip}
					id={clip}
					text=""
					label={t("tutor.yourRecording")}
					className="bg-white px-3"
				>
					{t("report.me")}
				</Listen>
			)}
		</>
	);
}
