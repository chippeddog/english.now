import { BookOpenIcon, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { GrammarPickerDialog } from "@/components/practice/grammar/grammar-picker-dialog";

export default function Grammar() {
	const { t } = useTranslation("app");
	const [dialogOpen, setDialogOpen] = useState(false);

	return (
		<div className="overflow-hidden rounded-2xl border border-[rgba(23,32,51,0.08)] bg-white shadow-[0_1px_2px_rgba(23,32,51,0.04)] transition-colors hover:border-[rgba(23,32,51,0.14)] hover:bg-[#FAFBFD]">
			<GrammarPickerDialog open={dialogOpen} setOpen={setDialogOpen} />
			<button
				type="button"
				onClick={() => {
					setDialogOpen(true);
				}}
				className="group flex h-full w-full cursor-pointer items-center justify-between gap-3 p-3.5 text-left outline-none focus-visible:ring-[#28A4FE]/40 focus-visible:ring-[2px] sm:flex-col sm:items-start sm:justify-between sm:p-4"
			>
				<div className="flex min-w-0 flex-1 items-center gap-3 sm:w-full sm:flex-col sm:items-start">
					<div className="flex shrink-0 items-center justify-between sm:w-full">
						<div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E3D4FF] text-[#172033]">
							<BookOpenIcon className="size-4" />
						</div>
						<ChevronRight
							strokeWidth={2}
							className="hidden size-4 shrink-0 text-[#8892A4] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#172033] sm:block rtl:rotate-180"
						/>
					</div>
					<div className="min-w-0 flex-1 text-left">
						<h2 className="font-semibold text-[#172033] text-sm">
							{t("practice.grammar")}
						</h2>
						<p className="mt-0.5 text-[#5B6478] text-xs leading-snug">
							{t("practice.practiceYourGrammar")}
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

export { GrammarPickerDialog } from "@/components/practice/grammar/grammar-picker-dialog";
