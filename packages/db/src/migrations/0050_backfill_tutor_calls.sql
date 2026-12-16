-- Calls created before tutor sessions kept the tutor and the first voice
-- connection in modeConfig. Their transcripts consist entirely of live turns.
WITH legacy_calls AS (
	UPDATE "conversation_session"
	SET "tutor_id" = "context" #>> '{modeConfig,tutorId}',
		"voice_limit_seconds" = ("context" #>> '{modeConfig,maxSeconds}')::integer,
		"voice_started_at" = ("context" #>> '{modeConfig,connectedAt}')::timestamptz
	WHERE "mode" = 'phone-call'
		AND "tutor_id" IS NULL
		AND "context" #>> '{modeConfig,kind}' = 'phone-call'
	RETURNING "id"
)
UPDATE "conversation_message" AS message
SET "channel" = 'live'
FROM legacy_calls
WHERE message."session_id" = legacy_calls."id";
