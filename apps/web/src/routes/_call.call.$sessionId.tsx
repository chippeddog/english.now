import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_call/call/$sessionId")({
	beforeLoad: ({ params }) => {
		throw redirect({
			to: "/conversation/$sessionId",
			params,
			search: { voice: true },
			replace: true,
		});
	},
});
