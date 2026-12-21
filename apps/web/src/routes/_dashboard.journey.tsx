import { useTranslation } from "@english.now/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { Path, PathSkeleton } from "@/components/journey/path";
import { Practice } from "@/components/journey/practice";
import { Button } from "@/components/ui/button";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard/journey")({
	component: Journey,
});

export function Journey() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const client = useQueryClient();
	const trigger = useRef<HTMLButtonElement | null>(null);
	const container = useRef<HTMLDivElement>(null);
	const start = useMutation(
		trpc.journey.start.mutationOptions({
			onError: () =>
				void client.invalidateQueries({ queryKey: trpc.journey.pathKey() }),
		}),
	);
	const course = useQuery({
		...trpc.journey.get.queryOptions(),
		staleTime: 0,
		retry: 1,
		refetchOnWindowFocus: !start.data,
	});

	function open(key: string, button: HTMLButtonElement) {
		if (start.isPending) return;
		trigger.current = button;
		start.mutate({ key });
	}

	function close() {
		start.reset();
		void client.invalidateQueries({ queryKey: trpc.journey.pathKey() });
	}

	function restoreFocus(event: Event) {
		const current = container.current?.querySelector<HTMLElement>(
			"button[aria-current=step], output",
		);
		// Reviews return to the chosen lesson. Finishing a lesson can unlock a new unit or level.
		const target = start.data?.task
			? (current ?? trigger.current)
			: (trigger.current ?? current);
		if (!target?.isConnected) return;
		event.preventDefault();
		target.scrollIntoView({
			block: target instanceof HTMLOutputElement ? "center" : "nearest",
		});
		target.focus({ preventScroll: true });
	}

	const empty = !course.data?.sections.some((section) =>
		section.units.some((unit) => unit.lessons.length > 0),
	);
	return (
		<>
			<div className="flex items-center justify-center">
				<p className="text-ink">SOON</p>
			</div>
			{/* <div aria-hidden className="absolute inset-0" />
			<div
				className="relative mx-auto w-full max-w-[736px] px-4 pt-3 pb-12 text-ink lg:pt-0 lg:pb-24"
				ref={container}
			>
				{course.isPending ? (
					<PathSkeleton />
				) : course.data && !empty ? (
					<Path
						course={course.data}
						open={open}
						opening={start.isPending ? start.variables.key : undefined}
					/>
				) : (
					<div
						role="alert"
						className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5"
					>
						{t(course.isError ? "journey.error" : "lessons.noLessons")}
						<Button
							variant="outline"
							loading={course.isFetching}
							onClick={() => void course.refetch()}
						>
							{t("journey.retry")}
						</Button>
					</div>
				)}
				{start.isPending && (
					<output className="sr-only">{t("journey.opening")}</output>
				)}
				{start.isError && (
					<div
						role="alert"
						className="fixed inset-x-4 bottom-28 z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink/10 bg-white p-4 shadow-[0_12px_32px_-8px_rgba(23,32,51,.15)] lg:start-64 lg:bottom-8"
					>
						{t("journey.openError")}
						<Button variant="outline" onClick={() => start.reset()}>
							{t("journey.dismiss")}
						</Button>
					</div>
				)}
				{start.data && (
					<Practice
						initial={start.data}
						close={close}
						restoreFocus={restoreFocus}
					/>
				)}
			</div> */}
		</>
	);
}
