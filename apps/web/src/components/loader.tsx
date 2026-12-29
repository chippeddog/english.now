import { LoaderIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

interface RouteLoaderProps {
	className?: string;
}

export function RouteLoader({ className }: RouteLoaderProps) {
	return (
		<div
			className={cn("flex h-dvh w-full items-center justify-center", className)}
			aria-live="polite"
		>
			<LoaderIcon aria-hidden="true" className="size-6 text-neutral-900" />
			<span className="sr-only">Loading page</span>
		</div>
	);
}

export default function Loader() {
	return <RouteLoader />;
}
