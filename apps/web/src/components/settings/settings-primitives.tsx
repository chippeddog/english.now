import { useTranslation } from "@english.now/i18n";
import { Loader2 } from "lucide-react";
import type * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Drawer,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	CheckIcon,
	ChevronRightIcon,
	SearchIcon,
	XIcon,
} from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function useIsMobileSheet() {
	const [isMobile, setIsMobile] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return;
		const media = window.matchMedia("(max-width: 639px)");
		const update = () => setIsMobile(media.matches);
		update();
		media.addEventListener("change", update);
		return () => media.removeEventListener("change", update);
	}, []);

	return isMobile;
}

export function SettingsGroup({
	id,
	title,
	children,
	className,
}: {
	id?: string;
	title?: string;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<section id={id} className={cn("scroll-mt-8", className)}>
			{title ? (
				<h2 className="mb-2 px-1 font-medium text-[#5B6478] text-[13px] leading-none">
					{title}
				</h2>
			) : null}
			<div className="divide-y divide-[rgba(23,32,51,0.06)] overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)]">
				{children}
			</div>
		</section>
	);
}

export function SettingsRow({
	icon,
	label,
	description,
	value,
	valueLeading,
	trailing,
	onClick,
	href,
	external = false,
	destructive = false,
	isLoading = false,
	showChevron,
	disabled = false,
	className,
}: {
	icon?: React.ReactNode;
	label: string;
	description?: string;
	value?: React.ReactNode;
	valueLeading?: React.ReactNode;
	trailing?: React.ReactNode;
	onClick?: () => void;
	href?: string;
	external?: boolean;
	destructive?: boolean;
	isLoading?: boolean;
	showChevron?: boolean;
	disabled?: boolean;
	className?: string;
}) {
	const isInteractive = Boolean(onClick || href);
	const shouldShowChevron = showChevron ?? (isInteractive && !destructive);

	const rowClassName = cn(
		"group flex min-h-[54px] w-full touch-manipulation items-center gap-3.5 px-4 py-3 text-left transition-colors [-webkit-tap-highlight-color:transparent]",
		isInteractive &&
			!disabled &&
			"cursor-pointer hover:bg-[#F5F7FA] focus-visible:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/40 focus-visible:ring-inset active:bg-[#EEF2F7]",
		disabled && "cursor-not-allowed opacity-60",
		className,
	);

	const content = (
		<>
			{icon ? (
				<span
					aria-hidden="true"
					className={cn(
						"flex size-5 shrink-0 items-center justify-center",
						destructive ? "text-red-600" : "text-[#5B6478]",
					)}
				>
					{icon}
				</span>
			) : null}

			<span className="min-w-0 flex-1">
				<span
					className={cn(
						"block truncate font-medium text-[15px] leading-snug",
						destructive ? "text-red-600" : "text-[#172033]",
					)}
				>
					{label}
				</span>
				{description ? (
					<span className="mt-0.5 block truncate text-[#5B6478] text-[13px] leading-snug">
						{description}
					</span>
				) : null}
			</span>

			<span className="flex max-w-[52%] shrink-0 items-center gap-2">
				{valueLeading}
				{value !== undefined && value !== null && value !== "" ? (
					<span className="truncate text-[#5B6478] text-sm">{value}</span>
				) : null}
				{trailing}
				{isLoading ? (
					<Loader2 className="size-4 shrink-0 animate-spin text-[#8892A4]" />
				) : shouldShowChevron ? (
					<ChevronRightIcon className="size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5" />
				) : null}
			</span>
		</>
	);

	if (href) {
		return (
			<a
				href={href}
				target={external ? "_blank" : undefined}
				rel={external ? "noopener noreferrer" : undefined}
				className={rowClassName}
			>
				{content}
			</a>
		);
	}

	if (onClick) {
		return (
			<button
				type="button"
				onClick={onClick}
				disabled={disabled || isLoading}
				className={rowClassName}
			>
				{content}
			</button>
		);
	}

	return <div className={rowClassName}>{content}</div>;
}

export function SettingsSheet({
	open,
	onOpenChange,
	title,
	description,
	footer,
	children,
	className,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	footer?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}) {
	const isMobile = useIsMobileSheet();

	if (isMobile) {
		return (
			<Drawer open={open} onOpenChange={onOpenChange}>
				<DrawerContent
					className={cn(
						"max-h-[88dvh] rounded-t-3xl bg-white pb-[calc(1rem+env(safe-area-inset-bottom))]",
						className,
					)}
				>
					<DrawerHeader className="px-5 pt-4 pb-2 text-left">
						<DrawerTitle className="font-semibold text-[#172033] text-lg">
							{title}
						</DrawerTitle>
						{description ? (
							<DrawerDescription className="text-[#5B6478] text-sm">
								{description}
							</DrawerDescription>
						) : (
							<DrawerDescription className="sr-only">{title}</DrawerDescription>
						)}
					</DrawerHeader>
					<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">
						{children}
					</div>
					{footer ? (
						<DrawerFooter className="px-5 pt-3 pb-1">{footer}</DrawerFooter>
					) : null}
				</DrawerContent>
			</Drawer>
		);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className={cn(
					"flex max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-3xl border border-[rgba(23,32,51,0.08)] bg-white p-0 shadow-[0_24px_60px_-15px_rgba(23,32,51,0.18)] sm:max-w-[440px]",
					className,
				)}
			>
				<DialogHeader className="px-6 pt-6 pb-3 text-left">
					<DialogTitle className="font-semibold text-[#172033] text-lg">
						{title}
					</DialogTitle>
					{description ? (
						<DialogDescription className="text-[#5B6478] text-sm">
							{description}
						</DialogDescription>
					) : (
						<DialogDescription className="sr-only">{title}</DialogDescription>
					)}
				</DialogHeader>
				<div className="min-h-0 flex-1 overflow-y-auto px-6 py-2">
					{children}
				</div>
				{footer ? (
					<DialogFooter className="border-[rgba(23,32,51,0.06)] border-t px-6 py-4">
						{footer}
					</DialogFooter>
				) : (
					<div className="h-4 shrink-0" />
				)}
			</DialogContent>
		</Dialog>
	);
}

export type PickerOption = {
	id: string;
	label: string;
	description?: string;
	keywords?: string;
	leading?: React.ReactNode;
	trailing?: React.ReactNode;
};

export function OptionPickerSheet({
	open,
	onOpenChange,
	title,
	description,
	options,
	selected,
	multiple = false,
	searchable = false,
	searchPlaceholder,
	headerSlot,
	isSaving = false,
	onSelectSingle,
	onSaveMultiple,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	options: PickerOption[];
	selected: string[];
	multiple?: boolean;
	searchable?: boolean;
	searchPlaceholder?: string;
	headerSlot?: React.ReactNode;
	isSaving?: boolean;
	onSelectSingle?: (id: string) => void;
	onSaveMultiple?: (next: string[]) => void;
}) {
	const { t } = useTranslation("app");
	const [query, setQuery] = useState("");
	const [draft, setDraft] = useState<string[]>(selected);

	useEffect(() => {
		if (open) {
			setDraft(selected);
			setQuery("");
		}
	}, [open, selected]);

	const filteredOptions = useMemo(() => {
		const trimmed = query.trim().toLowerCase();
		if (!trimmed) return options;
		return options.filter((option) => {
			const haystack =
				`${option.label} ${option.description ?? ""} ${option.keywords ?? ""} ${option.id}`.toLowerCase();
			return haystack.includes(trimmed);
		});
	}, [options, query]);

	const toggleItem = (id: string) => {
		if (!multiple) {
			onSelectSingle?.(id);
			onOpenChange(false);
			return;
		}
		setDraft((current) =>
			current.includes(id)
				? current.filter((item) => item !== id)
				: [...current, id],
		);
	};

	const activeSet = useMemo(
		() => new Set(multiple ? draft : selected),
		[draft, multiple, selected],
	);

	const footer = multiple ? (
		<div className="flex w-full items-center justify-end gap-2">
			<Button
				type="button"
				variant="outline"
				onClick={() => onOpenChange(false)}
				className="rounded-xl"
			>
				{t("settings.common.cancel")}
			</Button>
			<Button
				type="button"
				variant="gradientBlue"
				disabled={isSaving}
				onClick={() => {
					onSaveMultiple?.(draft);
				}}
				className="rounded-xl"
			>
				{isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
				{t("settings.common.save")}
			</Button>
		</div>
	) : undefined;

	return (
		<SettingsSheet
			open={open}
			onOpenChange={onOpenChange}
			title={title}
			description={description}
			footer={footer}
		>
			<div className="space-y-3">
				{searchable ? (
					<div className="relative">
						<SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-[#8892A4]" />
						<Input
							value={query}
							onChange={(event) => setQuery(event.target.value)}
							placeholder={
								searchPlaceholder ?? t("settings.common.searchPlaceholder")
							}
							className="h-10 rounded-xl border-[rgba(23,32,51,0.1)] bg-[#F5F7FA] pr-9 pl-9 text-sm shadow-none focus-visible:bg-white"
						/>
						{query ? (
							<button
								type="button"
								onClick={() => setQuery("")}
								aria-label={t("settings.common.cancel")}
								className="-translate-y-1/2 absolute top-1/2 right-2.5 flex size-5 cursor-pointer items-center justify-center rounded-full text-[#8892A4] hover:bg-[rgba(23,32,51,0.08)] hover:text-[#172033]"
							>
								<XIcon className="size-3.5" />
							</button>
						) : null}
					</div>
				) : null}

				{headerSlot}

				{filteredOptions.length === 0 ? (
					<p className="py-8 text-center text-[#5B6478] text-sm">
						{t("settings.common.noResults")}
					</p>
				) : (
					<div className="divide-y divide-[rgba(23,32,51,0.06)] overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white">
						{filteredOptions.map((option) => {
							const isSelected = activeSet.has(option.id);
							return (
								<button
									key={option.id}
									type="button"
									onClick={() => toggleItem(option.id)}
									className={cn(
										"flex min-h-[50px] w-full cursor-pointer touch-manipulation items-center gap-3 px-3.5 py-2.5 text-left transition-colors [-webkit-tap-highlight-color:transparent] hover:bg-[#F5F7FA] active:bg-[#EEF2F7]",
										isSelected && "bg-[#F5FAFF] hover:bg-[#EEF7FF]",
									)}
								>
									{option.leading ? (
										<span className="flex shrink-0 items-center justify-center">
											{option.leading}
										</span>
									) : null}
									<span className="min-w-0 flex-1">
										<span className="block truncate font-medium text-[#172033] text-sm">
											{option.label}
										</span>
										{option.description ? (
											<span className="mt-0.5 block truncate text-[#5B6478] text-xs">
												{option.description}
											</span>
										) : null}
									</span>
									{option.trailing}
									{multiple ? (
										<span
											className={cn(
												"flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
												isSelected
													? "border-[#1D92FB] bg-[#1D92FB] text-white"
													: "border-[rgba(23,32,51,0.2)] bg-white",
											)}
										>
											{isSelected ? <CheckIcon className="size-3.5" /> : null}
										</span>
									) : isSelected ? (
										<CheckIcon className="size-4 shrink-0 text-[#1D92FB]" />
									) : null}
								</button>
							);
						})}
					</div>
				)}
			</div>
		</SettingsSheet>
	);
}
