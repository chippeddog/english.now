import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ChevronRight, MicIcon, RefreshCwIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useUpgradeDialog } from "@/components/dashboard/upgrade-dialog";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogFooter,
} from "@/components/ui/dialog";
import { LoaderIcon } from "@/components/ui/icons";
import {
	getPracticeTypeGateState,
	isFreePracticeLimitError,
} from "@/lib/feature-gating";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/utils/trpc";

type ParagraphPreview = {
	text: string;
	topic: string;
	icon: string;
	cefrLevel: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
	wordCount: number;
	focusAreas: string[];
	tips: string;
};

function SkeletonText() {
	return (
		<div className="flex flex-col gap-2 pt-3">
			<div className="h-3.5 w-full animate-pulse rounded bg-neutral-100" />
			<div className="h-3.5 w-full animate-pulse rounded bg-neutral-100" />
			<div className="h-3.5 w-[90%] animate-pulse rounded bg-neutral-100" />
			<div className="h-3.5 w-[75%] animate-pulse rounded bg-neutral-100" />
			<div className="h-3.5 w-full animate-pulse rounded bg-neutral-100" />
			<div className="h-3.5 w-[90%] animate-pulse rounded bg-neutral-100" />
		</div>
	);
}

function DialogTopicsPronunciation({
	open,
	setOpen,
	onUpgradeClick,
}: {
	open: boolean;
	setOpen: (open: boolean) => void;
	onUpgradeClick: () => void;
}) {
	const trpc = useTRPC();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { t } = useTranslation("app");
	const [preview, setPreview] = useState<ParagraphPreview | null>(null);

	const { data: access } = useQuery({
		...trpc.practice.getAccess.queryOptions(),
		enabled: open,
	});

	const generatePreview = useMutation(
		trpc.pronunciation.generatePreview.mutationOptions({
			onSuccess: (data) => {
				setPreview(data.paragraph);
			},
		}),
	);

	const {
		mutate: requestPreview,
		isPending: isGenerating,
		isError: hasPreviewError,
	} = generatePreview;

	useEffect(() => {
		if (open && !preview && !isGenerating && !hasPreviewError) {
			requestPreview();
		}
	}, [open, preview, isGenerating, hasPreviewError, requestPreview]);

	const startSession = useMutation(
		trpc.pronunciation.startSession.mutationOptions({
			onSuccess: (data) => {
				queryClient.invalidateQueries({
					queryKey: trpc.practice.getAccess.queryKey(),
				});
				setOpen(false);
				navigate({
					to: "/pronunciation/$sessionId",
					params: { sessionId: data.sessionId },
				});
			},
		}),
	);

	const gateState = getPracticeTypeGateState(access, "pronunciation");
	const resumeSessionId =
		gateState === "resume"
			? (access?.pronunciation.latestResourceId ?? null)
			: null;

	const handleStart = async () => {
		if (!preview) return;

		if (gateState === "locked") {
			onUpgradeClick();
			return;
		}

		if (gateState === "resume" && resumeSessionId) {
			setOpen(false);
			navigate({
				to: "/pronunciation/$sessionId",
				params: { sessionId: resumeSessionId },
			});
			return;
		}

		try {
			await startSession.mutateAsync({ paragraph: preview });
		} catch (error) {
			if (isFreePracticeLimitError(error)) {
				onUpgradeClick();
				return;
			}

			throw error;
		}
	};

	const previewKey = preview?.text ?? (isGenerating ? "loading" : "empty");

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent showCloseButton={false}>
				<div className="mb-8 flex flex-col gap-2 text-center">
					<h1 className="font-geist-serif font-normal text-3xl tracking-tight">
						{t("practice.pronunciation")}
					</h1>
					<p className="text-md text-muted-foreground">
						{t("practice.practiceYourPronunciationDescription")}
					</p>
				</div>
				<div className="relative">
					<div className="-top-4.5 absolute right-0 left-0 mx-auto h-[200px] w-[80%] rounded-t-2xl bg-white shadow ring-1 ring-black/5" />
					<div className="-top-2 absolute right-0 left-0 mx-auto h-[200px] w-[87%] rounded-t-2xl bg-white shadow ring-1 ring-black/5" />
					<div className="relative z-10 overflow-hidden border-neutral-200 border-b border-dashed px-2 pt-0.5 pb-0 md:px-4">
						<AnimatePresence initial={false} mode="popLayout">
							<motion.div
								key={previewKey}
								initial={{ x: 36, rotate: 2, opacity: 0, scale: 0.98 }}
								animate={{ x: 0, rotate: 0, opacity: 1, scale: 1 }}
								exit={{ x: -36, rotate: -2, opacity: 0, scale: 0.97 }}
								transition={{
									type: "spring",
									stiffness: 280,
									damping: 26,
									mass: 0.9,
								}}
								className="relative min-h-48 rounded-t-2xl border-neutral-200 border-b-0 bg-white p-4 shadow"
								style={{
									boxShadow:
										"0 0 0 1px rgba(0,0,0,.05),0 10px 10px -5px rgba(0,0,0,.04),0 20px 25px -5px rgba(0,0,0,.04),0 20px 32px -12px rgba(0,0,0,.04)",
								}}
							>
								<button
									type="button"
									onClick={() => requestPreview()}
									disabled={isGenerating}
									aria-label="Generate another pronunciation text"
									className="absolute top-4 right-4 z-10 flex size-6 shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-lg bg-linear-to-t from-[#202020] to-[#2F2F2F] font-base text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)] outline-none backdrop-blur transition-all hover:opacity-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:from-[rgb(192,192,192)] dark:to-[rgb(255,255,255)] dark:shadow-[inset_0_1px_4px_0_rgba(128,128,128,0.2)] dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none"
								>
									<RefreshCwIcon
										className={cn("size-3.5", isGenerating && "animate-spin")}
									/>
								</button>
								<div className="pt-1">
									<h3 className="font-semibold text-sm italic">Read Aloud</h3>
									{isGenerating && !preview ? (
										<SkeletonText />
									) : preview ? (
										<div className={cn("pt-4", isGenerating && "opacity-50")}>
											<p className="text-sm leading-relaxed">{preview.text}</p>
											<div className="mt-3 flex items-center gap-2">
												<span className="rounded-md bg-radial from-[#EFFF9B] to-[#D8FF76] px-1.5 py-0.5 font-medium text-lime-900 text-xs normal-case tracking-normal md:py-[0.165rem] md:text-xs">
													{preview.cefrLevel}
												</span>
												<span className="text-muted-foreground text-xs">
													{preview.topic}
												</span>
											</div>
										</div>
									) : (
										<p className="pt-3 text-muted-foreground text-sm">
											Could not generate a paragraph right now. Try refreshing.
										</p>
									)}
								</div>
							</motion.div>
						</AnimatePresence>
					</div>
				</div>
				<DialogFooter>
					<DialogClose asChild>
						<Button
							variant="ghost"
							className="flex-1 rounded-xl italic sm:flex-none"
						>
							{t("practice.cancel")}
						</Button>
					</DialogClose>
					<Button
						onClick={handleStart}
						disabled={!preview || isGenerating || startSession.isPending}
						className="relative flex shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-xl bg-linear-to-t from-[#202020] to-[#2F2F2F] font-base text-white italic shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)] outline-none backdrop-blur transition-all hover:opacity-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:from-[rgb(192,192,192)] dark:to-[rgb(255,255,255)] dark:shadow-[inset_0_1px_4px_0_rgba(128,128,128,0.2)] dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none"
					>
						{startSession.isPending && <LoaderIcon className="size-4" />}
						{gateState === "resume" && resumeSessionId
							? "Resume Practice"
							: "Start Practice"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export default function Pronunciation() {
	const { t } = useTranslation("app");
	const [dialogOpen, setDialogOpen] = useState(false);
	const navigate = useNavigate();
	const trpc = useTRPC();
	const { openDialog: openUpgradeDialog } = useUpgradeDialog();
	const { data: access } = useQuery(trpc.practice.getAccess.queryOptions());
	const gateState = getPracticeTypeGateState(access, "pronunciation");
	const resumeSessionId =
		gateState === "resume"
			? (access?.pronunciation.latestResourceId ?? null)
			: null;

	const handleCardClick = () => {
		if (gateState === "locked") {
			openUpgradeDialog();
			return;
		}

		if (gateState === "resume" && resumeSessionId) {
			navigate({
				to: "/pronunciation/$sessionId",
				params: { sessionId: resumeSessionId },
			});
			return;
		}

		setDialogOpen(true);
	};

	return (
		<div className="overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)] transition-colors hover:border-[rgba(23,32,51,0.14)] hover:bg-[#FAFBFD]">
			<DialogTopicsPronunciation
				open={dialogOpen}
				setOpen={setDialogOpen}
				onUpgradeClick={openUpgradeDialog}
			/>
			<button
				onClick={handleCardClick}
				type="button"
				className="group flex h-full w-full cursor-pointer items-center justify-between gap-3 p-3.5 text-left outline-none focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] sm:flex-col sm:items-start sm:justify-between sm:p-4"
			>
				<div className="flex min-w-0 flex-1 items-center gap-3 sm:w-full sm:flex-col sm:items-start">
					<div className="flex shrink-0 items-center justify-between sm:w-full">
						<div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FFD0B5] text-[#172033]">
							<MicIcon className="size-4" />
						</div>
						<ChevronRight
							strokeWidth={2}
							className="hidden size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#172033] sm:block rtl:rotate-180"
						/>
					</div>
					<div className="min-w-0 flex-1 text-left">
						<h2 className="font-semibold text-[#172033] text-sm">
							{t("practice.pronunciation")}
						</h2>
						<p className="mt-0.5 text-[#5B6478] text-xs leading-snug">
							{t("practice.practiceYourPronunciation")}
						</p>
					</div>
				</div>
				<ChevronRight
					strokeWidth={2}
					className="size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#172033] sm:hidden rtl:rotate-180"
				/>
			</button>
		</div>
	);
}
