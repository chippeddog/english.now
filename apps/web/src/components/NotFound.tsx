import { Trans, useTranslation } from "@english.now/i18n";
import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { LogoMark } from "./logo";
import { Button } from "./ui/button";

export default function NotFound() {
	const { t } = useTranslation("common");
	const router = useRouter();
	const canGoBack = useCanGoBack();

	const handleGoBack = () => {
		if (canGoBack) {
			router.history.back();
			return;
		}
		void router.navigate({ to: "/" });
	};

	return (
		<main className="container mx-auto flex min-h-dvh flex-col items-center justify-center px-6 py-12">
			<div className="mb-5">
				<Link
					to="/"
					aria-label="English Now"
					className="relative inline-flex rounded-4xl transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
				>
					<LogoMark className="size-12" />
				</Link>
			</div>

			<div className="flex max-w-md flex-col items-center text-center">
				<p className="mb-1.5 font-mono text-muted-foreground/75 text-xs tracking-widest">
					404
				</p>
				<h1 className="mb-3 font-geist-serif font-normal text-3xl tracking-[-0.03em] sm:text-4xl">
					{t("notFound.title")}
				</h1>
				<p className="text-balance text-muted-foreground text-sm leading-relaxed sm:text-base">
					<Trans
						i18nKey="notFound.description"
						ns="common"
						components={{
							contact: (
								// biome-ignore lint/a11y/useAnchorContent: Content is injected by react-i18next Trans
								<a
									className="text-blue-600 underline underline-offset-4 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
									href="mailto:support@english.now"
								/>
							),
						}}
					/>
				</p>

				<Button
					type="button"
					variant="link"
					size="xl"
					className="mt-5 cursor-pointer gap-1.5"
					onClick={handleGoBack}
				>
					{t("notFound.goBack")}
				</Button>
			</div>
		</main>
	);
}
