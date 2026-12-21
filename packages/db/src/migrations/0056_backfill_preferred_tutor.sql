-- Keep the tutor learners last practiced with before the preference existed.
UPDATE "user_profile" AS profile
SET "preferred_tutor_id" = recent."tutor_id"
FROM (
	SELECT DISTINCT ON ("user_id") "user_id", "tutor_id"
	FROM "conversation_session"
	WHERE "deleted_at" IS NULL AND "tutor_id" IS NOT NULL
	ORDER BY "user_id", "created_at" DESC, "id" DESC
) AS recent
WHERE profile."user_id" = recent."user_id"
	AND profile."preferred_tutor_id" IS NULL;
