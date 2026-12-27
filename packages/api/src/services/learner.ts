/** Optional answers about the learner. Null means they chose not to say. */
export const LEARNER_GENDERS = ["female", "male", "other"] as const;
export type LearnerGender = (typeof LEARNER_GENDERS)[number];

export const LEARNER_AGES = [
	"under-18",
	"18-24",
	"25-34",
	"35-44",
	"45-plus",
] as const;
export type LearnerAge = (typeof LEARNER_AGES)[number];

/** Many languages change words with the gender of the person spoken to. */
export function learnerGenderNote(gender: string | null | undefined) {
	switch (gender) {
		case "female":
			return "The learner is a woman. Wherever the language marks gender, use feminine forms for the learner.";
		case "male":
			return "The learner is a man. Wherever the language marks gender, use masculine forms for the learner.";
		case "other":
			return "Wherever the language marks gender, choose wording that does not state the learner's gender.";
		default:
			return null;
	}
}

export function learnerAgeNote(age: string | null | undefined) {
	if (age === "under-18")
		return "The learner is a teenager. Keep every topic, example and joke suitable for school age. Steer away from alcohol, drugs, gambling, violence and romance, even if asked.";
	if (!LEARNER_AGES.some((range) => range === age)) return null;
	return `The learner's age range is ${age === "45-plus" ? "45 or older" : age}. Choose examples that fit an adult of that age. Do not assume their interests and never mention their age.`;
}
