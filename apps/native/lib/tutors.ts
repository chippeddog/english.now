import type { CALL_TUTORS } from "@english.now/api/services/call-tutors";
import type { ImageSourcePropType } from "react-native";

export type TutorId = (typeof CALL_TUTORS)[number]["id"];

export const TUTOR_PORTRAITS: Record<TutorId, ImageSourcePropType> = {
	emma: require("../../web/public/images/home/tutor-emma.jpg"),
	jack: require("../../web/public/images/home/tutor-jack.jpg"),
	priya: require("../../web/public/images/home/tutor-priya.jpg"),
	leo: require("../../web/public/images/home/tutor-leo.jpg"),
};
