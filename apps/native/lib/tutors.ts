import type { CALL_TUTORS } from "@english.now/api/services/call-tutors";
import type { ImageSourcePropType } from "react-native";

export type TutorId = (typeof CALL_TUTORS)[number]["id"];

export const TUTOR_PORTRAITS: Record<TutorId, ImageSourcePropType> = {
	emma: require("../../web/public/images/home/tutor-emma.jpg"),
	jack: require("../../web/public/images/home/tutor-jack.jpg"),
	priya: require("../../web/public/images/home/tutor-priya.jpg"),
	leo: require("../../web/public/images/home/tutor-leo.jpg"),
	maya: require("../../web/public/images/home/tutor-maya.jpg"),
	marcus: require("../../web/public/images/home/tutor-marcus.jpg"),
	chloe: require("../../web/public/images/home/tutor-chloe.jpg"),
	david: require("../../web/public/images/home/tutor-david.jpg"),
};

export const TUTOR_TRANSPARENT_PORTRAITS: Record<TutorId, ImageSourcePropType> =
	{
		emma: require("../../web/public/images/home/tutor-emma-transparent.png"),
		jack: require("../../web/public/images/home/tutor-jack-transparent.png"),
		priya: require("../../web/public/images/home/tutor-priya-transparent.png"),
		leo: require("../../web/public/images/home/tutor-leo-transparent.png"),
		maya: require("../../web/public/images/home/tutor-maya-transparent.png"),
		marcus: require("../../web/public/images/home/tutor-marcus-transparent.png"),
		chloe: require("../../web/public/images/home/tutor-chloe-transparent.png"),
		david: require("../../web/public/images/home/tutor-david-transparent.png"),
	};

export const TUTOR_POSE_PORTRAITS: Record<TutorId, ImageSourcePropType> = {
	emma: require("../../web/public/images/home/tutor-emma-pose.jpg"),
	jack: require("../../web/public/images/home/tutor-jack-pose.jpg"),
	priya: require("../../web/public/images/home/tutor-priya-pose.jpg"),
	leo: require("../../web/public/images/home/tutor-leo-pose.jpg"),
	maya: require("../../web/public/images/home/tutor-maya-pose.jpg"),
	marcus: require("../../web/public/images/home/tutor-marcus-pose.jpg"),
	chloe: require("../../web/public/images/home/tutor-chloe-pose.jpg"),
	david: require("../../web/public/images/home/tutor-david-pose.jpg"),
};

export const TUTOR_POSE_TRANSPARENT_PORTRAITS: Record<
	TutorId,
	ImageSourcePropType
> = {
	emma: require("../../web/public/images/home/tutor-emma-pose-transparent.png"),
	jack: require("../../web/public/images/home/tutor-jack-pose-transparent.png"),
	priya: require("../../web/public/images/home/tutor-priya-pose-transparent.png"),
	leo: require("../../web/public/images/home/tutor-leo-pose-transparent.png"),
	maya: require("../../web/public/images/home/tutor-maya-pose-transparent.png"),
	marcus: require("../../web/public/images/home/tutor-marcus-pose-transparent.png"),
	chloe: require("../../web/public/images/home/tutor-chloe-pose-transparent.png"),
	david: require("../../web/public/images/home/tutor-david-pose-transparent.png"),
};
