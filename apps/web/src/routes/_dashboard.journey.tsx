import { useTranslation } from "@english.now/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useRef } from "react";
import { Path } from "@/components/journey/path";
import { Practice } from "@/components/journey/practice";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { createTitle, PAGE_TITLE } from "@/utils/title";
import { useTRPC } from "@/utils/trpc";

export const Route = createFileRoute("/_dashboard/journey")({
	component: Journey,
	head: () => ({ meta: [{ title: createTitle(PAGE_TITLE.journey) }] }),
});

export function Journey() {
	const { t } = useTranslation("app");
	const trpc = useTRPC();
	const client = useQueryClient();
	const trigger = useRef<Element | null>(null);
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
	function open(key: string) {
		if (start.isPending) return;
		trigger.current = document.activeElement;
		start.mutate({ key });
	}
	function close() {
		start.reset();
		void client.invalidateQueries({ queryKey: trpc.journey.pathKey() });
		requestAnimationFrame(() => {
			const target = trigger.current?.isConnected
				? trigger.current
				: container.current?.querySelector(
						"[aria-current=step] button, section button",
					);
			if (target instanceof HTMLElement) target.focus();
		});
	}
	return (
		<div
			className="container mx-auto w-full max-w-[800px] px-4 pt-4 pb-12 text-[#172033] md:pt-6"
			ref={container}
		>
			{course.isPending ? (
				<div aria-live="polite" className="grid gap-5">
					<span className="sr-only">{t("journey.loading")}</span>
					<Skeleton className="h-10 w-48" />
					<Skeleton className="h-60 rounded-3xl" />
					<Skeleton className="mt-2 h-14 w-2/5" />
					<Skeleton className="ms-14 h-44 rounded-2xl" />
					<Skeleton className="ms-14 h-12 w-1/2" />
				</div>
			) : course.data ? (
				<Path course={course.data} open={open} />
			) : (
				<div
					role="alert"
					className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F5F7FA] p-5"
				>
					{t("journey.error")}
					<Button variant="outline" onClick={() => void course.refetch()}>
						{t("journey.retry")}
					</Button>
				</div>
			)}
			{start.isPending && (
				<output className="fixed inset-x-0 bottom-28 z-40 mx-auto flex w-fit items-center gap-2 rounded-full border bg-white px-4 py-3 text-sm shadow-sm">
					<Loader2 aria-hidden className="size-4 motion-safe:animate-spin" />
					{t("journey.opening")}
				</output>
			)}
			{start.isError && (
				<div
					role="alert"
					className="fixed inset-x-4 bottom-28 z-40 mx-auto flex max-w-md flex-wrap items-center justify-between gap-2 rounded-2xl border bg-white p-4 shadow-lg"
				>
					{t("journey.openError")}
					<Button variant="outline" onClick={() => start.reset()}>
						{t("journey.dismiss")}
					</Button>
				</div>
			)}
			{start.data && <Practice initial={start.data} close={close} />}
		</div>
	);
}
