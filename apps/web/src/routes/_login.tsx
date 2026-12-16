import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getUser } from "@/functions/get-user";

export const Route = createFileRoute("/_login")({
	beforeLoad: async () => {
		const session = await getUser();
		if (session) {
			throw redirect({
				to: "/dashboard",
			});
		}
	},
	component: LoginLayout,
});

function LoginLayout() {
	return (
		<main className="flex min-h-dvh items-center justify-center bg-white px-5 py-8 text-[#172033] sm:px-10">
			<div className="w-full min-w-0 max-w-[384px]">
				<Outlet />
			</div>
		</main>
	);
}
