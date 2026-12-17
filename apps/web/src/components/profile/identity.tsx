import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";

function getInitials(name?: string | null) {
	return (name ?? "?")
		.split(" ")
		.map((part) => part[0])
		.filter(Boolean)
		.slice(0, 2)
		.join("")
		.toUpperCase();
}

export function ProfileAvatar({
	name,
	image,
	className,
}: {
	name?: string | null;
	image?: string | null;
	className?: string;
}) {
	const [failedImage, setFailedImage] = useState<string>();
	const style = cn(
		"size-11 shrink-0 rounded-full object-cover ring-1 ring-[rgba(23,32,51,0.08)]",
		className,
	);
	return image && image !== failedImage ? (
		<img
			src={image}
			alt=""
			className={style}
			onError={() => setFailedImage(image)}
		/>
	) : (
		<span
			aria-hidden="true"
			className={cn(
				style,
				"flex select-none items-center justify-center bg-[#172033] font-semibold text-sm text-white",
			)}
		>
			{getInitials(name) || "?"}
		</span>
	);
}

export function ProfileIdentity({
	user,
	detail,
	badge,
	action,
}: {
	user: { name: string; image?: string | null };
	detail: string;
	badge?: ReactNode;
	action?: ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center gap-3 p-4 sm:gap-x-4 sm:p-5">
			<ProfileAvatar name={user.name} image={user.image} />
			<div className="min-w-0 flex-1 basis-32 [overflow-wrap:anywhere]">
				<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
					<span className="font-semibold text-base tracking-[-0.012em]">
						{user.name}
					</span>
					{badge}
				</div>
				<p className="mt-0.5 text-pretty text-[#5B6478] text-sm">{detail}</p>
			</div>
			{action}
		</div>
	);
}
