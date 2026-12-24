import type { CallTutor } from "@english.now/api/services/call-tutors";
import { Link, useLinkProps } from "@tanstack/react-router";
import { type ComponentProps, createContext, useContext } from "react";
import type { Entry } from "@/components/mistake-bank/lesson";
import type {
	ReviewData,
	ReviewMessage,
	ReviewProblem,
	SessionBank,
} from "@/types/conversation-review";

export type BankEntry =
	| SessionBank["patterns"][number]
	| SessionBank["phrases"][number]
	| SessionBank["sounds"][number];

/** A place in the report: one of its two views, and an element there. */
export type Place = { view?: "feedback"; id?: string };

type Report = {
	sessionId: string;
	tutor: CallTutor;
	view: Place["view"];
	/** Scrolls to a place once it is on the page. */
	goTo: (place: Place) => void;
	review: ReviewData;
	/** In the order the current view shows them. */
	problems: ReviewProblem[];
	/** What the learner said. */
	replies: ReviewMessage[];
	/** The mistake bank entry behind each correction, by the correction's id. */
	bank: Map<string, BankEntry>;
	/** What the practice button covers. Undefined while the bank loads. */
	lesson?: Entry[];
};

export const ReportContext = createContext<Report | null>(null);

export function useReport() {
	const value = useContext(ReportContext);
	if (!value) throw new Error("ReportContext provider required");
	return value;
}

// The page scrolls inside <main>, where the router can't follow a link. The
// screen scrolls by itself instead.
const ownScroll = { resetScroll: false, hashScrollIntoView: false } as const;

export function ReportLink({
	view,
	id,
	...props
}: Omit<ComponentProps<"a">, "href" | "id" | "onClick"> & Place) {
	const { goTo } = useReport();
	const link = useLinkProps({
		...props,
		...ownScroll,
		from: "/conversation/$sessionId",
		to: ".",
		search: { view },
		hash: id,
		onClick: (event) => {
			// A click with a modifier key opens a new tab.
			if (event.metaKey || event.ctrlKey || event.shiftKey) return;
			goTo({ view, id });
		},
	});
	// To the router, every link to this page is the current one.
	return <a {...link} aria-current={props["aria-current"]} />;
}

/** Opens a correction. It lives in the URL, so one can be linked to. */
export function CorrectionLink({
	id,
	...props
}: Omit<ComponentProps<"a">, "href" | "id"> & { id: string }) {
	return (
		<Link
			{...props}
			{...ownScroll}
			from="/conversation/$sessionId"
			to="."
			search={(previous) => ({ ...previous, item: id })}
			replace
		/>
	);
}
