import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/feedback/$sessionId")({
	beforeLoad: ({ params }) => {
		throw redirect({
			to: "/conversation/$sessionId",
			params,
			replace: true,
		});
	},
});
