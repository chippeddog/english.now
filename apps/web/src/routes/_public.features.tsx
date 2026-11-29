import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/features")({
	beforeLoad: () => {
		throw redirect({ to: "/product", statusCode: 301 });
	},
});
