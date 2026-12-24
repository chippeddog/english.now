import type { AppRouter } from "@english.now/api/routers/index";
import { env } from "@english.now/env/client";
import {
	getPreferredLanguage,
	initI18n,
	isLanguageSupported,
	type SupportedLanguage,
} from "@english.now/i18n";
import * as Sentry from "@sentry/tanstackstart-react";
import {
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { toast } from "sonner";
import Loader from "@/components/loader";
import NotFound from "@/components/not-found";
import { routeTree } from "./routeTree.gen";
import { TRPCProvider } from "./utils/trpc";

// Get saved language from cookie/localStorage, or fall back to browser preference
function getSavedLanguage(): SupportedLanguage {
	if (typeof document !== "undefined") {
		const match = document.cookie.match(/(?:^|;\s*)interface-language=([^;]+)/);
		const cookieLang = match?.[1];
		if (cookieLang && isLanguageSupported(cookieLang)) {
			return cookieLang;
		}
	}
	if (typeof localStorage !== "undefined") {
		const saved = localStorage.getItem("interface-language");
		if (saved && isLanguageSupported(saved)) {
			return saved;
		}
	}
	return getPreferredLanguage();
}

export const getRouter = async () => {
	if (typeof window !== "undefined") {
		await initI18n(getSavedLanguage());
	}

	const queryClient = new QueryClient({
		queryCache: new QueryCache({
			onError: (error) => {
				if (typeof window !== "undefined") {
					toast.error(error.message, {
						action: {
							label: "retry",
							onClick: () => {
								queryClient.invalidateQueries();
							},
						},
					});
				}
			},
		}),
		defaultOptions: { queries: { staleTime: 60 * 1000 } },
	});

	const trpcClient = createTRPCClient({
		router: routerType<AppRouter>(),
		links: [
			httpBatchLink({
				url: `${env.VITE_SERVER_URL}/trpc`,
				fetch(url, options) {
					return fetch(url, {
						...options,
						credentials: "include",
					});
				},
			}),
		],
	});

	const trpc = createTRPCOptionsProxy({
		client: trpcClient,
		queryClient,
	});

	const router = createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		defaultPreloadStaleTime: 0,
		context: { trpc, queryClient },
		defaultPendingComponent: () => <Loader />,
		defaultNotFoundComponent: () => <NotFound />,
		Wrap: ({ children }) => (
			<QueryClientProvider client={queryClient}>
				<TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
					{children}
				</TRPCProvider>
			</QueryClientProvider>
		),
	});

	if (!router.isServer && env.VITE_SENTRY_DSN && !Sentry.isEnabled()) {
		Sentry.init({
			dsn: env.VITE_SENTRY_DSN,
			environment: import.meta.env.DEV ? "development" : "production",
		});
	}

	return router;
};

declare module "@tanstack/react-router" {
	interface Register {
		router: Awaited<ReturnType<typeof getRouter>>;
	}
}
