// A URL selects the voice controls. Only an explicit start in this tab may
// also open the microphone. This one-use request cannot survive a reload.
let requestedSession: string | null = null;

export function requestVoiceStart(sessionId: string) {
	requestedSession = sessionId;
}

export function consumeVoiceStart(sessionId: string) {
	if (sessionId !== requestedSession) return false;
	requestedSession = null;
	return true;
}
