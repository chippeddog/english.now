import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_dashboard/journey")({
	component: RouteComponent,
});

function RouteComponent() {
	return <div>Hello "/_dashboard/journey"!</div>;
}
