import { LoaderIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface RouteLoaderProps {
	className?: string;
}

export function RouteLoader({ className }: RouteLoaderProps) {
	return (
		<div
			className={cn(
				"flex h-dvh w-full items-center justify-center bg-neutral-50 dark:bg-neutral-900",
				className,
			)}
			aria-live="polite"
		>
			<LoaderIcon
				aria-hidden="true"
				className="size-6 text-neutral-900 dark:text-neutral-100"
			/>
			<span className="sr-only">Loading page</span>
		</div>
	);
}

export default function Loader() {
	return <RouteLoader />;
}
