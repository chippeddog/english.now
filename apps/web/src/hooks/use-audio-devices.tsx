import { useEffect, useState } from "react";

export default function useAudioDevices(
	enabled: boolean,
	{ requestAccess = true } = {},
) {
	const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
	const [selectedDevice, setSelectedDevice] = useState<string>("");
	const [microphoneAccess, setMicrophoneAccess] = useState<
		"unknown" | "granted" | "denied"
	>("unknown");

	useEffect(() => {
		const getDevices = async () => {
			try {
				// The tutor opens its microphone only after a speaking gesture.
				const stream = requestAccess
					? await navigator.mediaDevices.getUserMedia({ audio: true })
					: null;
				let devices: MediaDeviceInfo[];
				try {
					devices = await navigator.mediaDevices.enumerateDevices();
				} finally {
					for (const track of stream?.getTracks() ?? []) track.stop();
				}

				const audioInputs = devices.filter(
					(device) => device.kind === "audioinput",
				);

				if (requestAccess) setMicrophoneAccess("granted");
				setAudioDevices(audioInputs);

				const hasSelectedDevice = audioInputs.some(
					(device) => device.deviceId === selectedDevice,
				);
				if (
					audioInputs.length > 0 &&
					!hasSelectedDevice &&
					(requestAccess || selectedDevice)
				) {
					setSelectedDevice(audioInputs[0]?.deviceId ?? "");
				}
			} catch (err) {
				setMicrophoneAccess("denied");
				setAudioDevices([]);
				console.error("Error getting audio devices:", err);
			}
		};

		if (enabled) {
			getDevices();
		}
	}, [enabled, selectedDevice, requestAccess]);

	return {
		audioDevices,
		selectedDevice,
		setSelectedDevice,
		microphoneAccess,
	};
}
