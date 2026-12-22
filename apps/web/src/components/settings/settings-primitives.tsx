import { useTranslation } from "@english.now/i18n";
import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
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

export function SettingsRow({
	label,
	value,
	onClick,
	href,
	disabled,
}: {
	label: string;
	value?: React.ReactNode;
	onClick?: () => void;
	href?: string;
	disabled?: boolean;
}) {
	const isInteractive = Boolean(onClick || href);
	const layout = cn(
		"flex min-h-[50px] w-full items-center gap-3 px-4 py-3 text-start text-[#172033] text-sm [overflow-wrap:anywhere] sm:px-5",
		value != null &&
			"grid grid-cols-[35%_minmax(0,1fr)_auto] sm:grid-cols-[9rem_minmax(0,1fr)_auto]",
	);
	const interactiveClassName = cn(
		layout,
		"group cursor-pointer touch-manipulation transition-colors hover:bg-[#F5F7FA] focus-visible:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-inset active:bg-[#EEF1F5] disabled:cursor-wait",
	);
	const content = (
		<>
			<span className={value == null ? "flex-1 font-medium" : "text-[#5B6478]"}>
				{label}
			</span>
			{value != null && (
				<span className={cn("min-w-0", !isInteractive && "col-span-2")}>
					{value}
				</span>
			)}
			{isInteractive && (
				<ChevronRightIcon
					aria-hidden="true"
					className="size-4 shrink-0 text-[#8892A4] group-hover:text-[#172033] rtl:rotate-180"
				/>
			)}
		</>
	);

	if (href) {
		return (
			<a href={href} className={interactiveClassName}>
				{content}
			</a>
		);
	}

	if (!onClick) return <div className={layout}>{content}</div>;

	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled}
			className={interactiveClassName}
		>
			{content}
		</button>
	);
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
	const trigger = useRef<HTMLElement | null>(null);

	// Sheets are opened by controlled rows, outside Radix's trigger context.
	function rememberTrigger(event: Event) {
		trigger.current =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		const content = event.currentTarget;
		if (!(content instanceof HTMLElement) || content.querySelector("input"))
			return;
		const selected = content.querySelector<HTMLElement>(
			'[aria-pressed="true"]',
		);
		if (selected) {
			event.preventDefault();
			selected.focus();
		}
	}

	function restoreFocus(event: Event) {
		if (trigger.current?.isConnected) {
			event.preventDefault();
			trigger.current.focus({ preventScroll: true });
		}
	}

	if (isMobile) {
		return (
			<Drawer open={open} onOpenChange={onOpenChange}>
				<DrawerContent
					onOpenAutoFocus={rememberTrigger}
					onCloseAutoFocus={restoreFocus}
					className={cn(
						"max-h-[88dvh] rounded-t-3xl bg-white pb-[calc(1rem+env(safe-area-inset-bottom))]",
						className,
					)}
				>
					<DrawerHeader className="px-5 pt-4 pb-2 text-start">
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
				onOpenAutoFocus={rememberTrigger}
				onCloseAutoFocus={restoreFocus}
				className={cn(
					"flex max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-3xl border border-[rgba(23,32,51,0.08)] bg-white p-0 shadow-[0_24px_60px_-15px_rgba(23,32,51,0.18)] sm:max-w-[440px] rtl:[&>button]:right-auto rtl:[&>button]:left-4",
					className,
				)}
			>
				<DialogHeader className="ps-6 pe-14 pt-6 pb-3 text-start sm:text-start">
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
	const wasOpen = useRef(false);

	useEffect(() => {
		if (open && !wasOpen.current) {
			setDraft(selected);
			setQuery("");
		}
		wasOpen.current = open;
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
			>
				{t("settings.common.cancel")}
			</Button>
			<Button
				type="button"
				variant="brand"
				loading={isSaving}
				onClick={() => {
					onSaveMultiple?.(draft);
				}}
			>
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
			<div className="space-y-3" aria-busy={isSaving}>
				{searchable ? (
					<div className="relative">
						<SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-[#8892A4]" />
						<Input
							aria-label={
								searchPlaceholder ?? t("settings.common.searchPlaceholder")
							}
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
									aria-pressed={isSelected}
									disabled={isSaving}
									onClick={() => toggleItem(option.id)}
									className={cn(
										"flex min-h-[50px] w-full cursor-pointer touch-manipulation items-center gap-3 px-3.5 py-2.5 text-start transition-colors [-webkit-tap-highlight-color:transparent] hover:bg-[#F5F7FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-inset active:bg-[#EEF2F7]",
										isSelected && "bg-[#F5FAFF] hover:bg-[#EEF7FF]",
										isSaving && "cursor-wait opacity-70",
									)}
								>
									{option.leading ? (
										<span className="flex shrink-0 items-center justify-center">
											{option.leading}
										</span>
									) : null}
									<span className="min-w-0 flex-1">
										<span className="block font-medium text-[#172033] text-sm">
											{option.label}
										</span>
										{option.description ? (
											<span className="mt-0.5 block text-[#5B6478] text-xs">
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
