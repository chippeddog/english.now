import { getPreferredLanguage, useTranslation } from "@english.now/i18n";
import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { LanguageFlag } from "./language-flag";
import { LANGUAGES, OPTION_CARD_SHADOW } from "./onboarding-data";

export default function NativeLanguageStep({
	selected,
	onSelect,
}: {
	selected: string;
	onSelect: (id: string) => void;
}) {
	const [search, setSearch] = useState("");
	const { t } = useTranslation("onboarding");

	const suggestedLangId = useMemo(() => {
		const preferred = getPreferredLanguage();
		return LANGUAGES.some((lang) => lang.id === preferred) ? preferred : null;
	}, []);

	const orderedLanguages = useMemo(() => {
		const query = search.trim().toLowerCase();
		const list = LANGUAGES.filter(
			(lang) =>
				!query ||
				lang.name.toLowerCase().includes(query) ||
				lang.nativeName.toLowerCase().includes(query) ||
				lang.id.toLowerCase() === query,
		);

		if (query || !suggestedLangId) return list;

		return [...list].sort((a, b) => {
			if (a.id === suggestedLangId) return -1;
			if (b.id === suggestedLangId) return 1;
			return 0;
		});
	}, [search, suggestedLangId]);

	return (
		<div className="flex flex-col">
			<div className="mb-7 text-center">
				<h1 className="font-geist-serif font-normal leading-[1.12] tracking-[-0.035em]">
					{t("nativeLanguage.title")}
				</h1>
			</div>

			<div className="relative mb-4">
				<Search
					aria-hidden="true"
					className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-4 text-[#5B6478]"
				/>
				<input
					type="text"
					placeholder={t("nativeLanguage.searchPlaceholder")}
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					className="h-11 w-full rounded-xl border border-[rgba(23,32,51,0.12)] bg-white pr-9 pl-10 text-[#172033] text-sm outline-none transition-all placeholder:text-[#8892A4] focus:border-[#28A4FE] focus:ring-3 focus:ring-[#28A4FE]/15"
				/>
				{search ? (
					<button
						type="button"
						onClick={() => setSearch("")}
						aria-label={t("nativeLanguage.clearSearch")}
						className="-translate-y-1/2 absolute top-1/2 right-2.5 flex size-6 cursor-pointer items-center justify-center rounded-md text-[#5B6478] hover:bg-neutral-100 hover:text-[#172033]"
					>
						<X className="size-3.5" />
					</button>
				) : null}
			</div>

			<fieldset className="flex flex-col gap-2.5">
				<legend className="sr-only">{t("nativeLanguage.title")}</legend>
				{orderedLanguages.map((lang) => {
					const isSelected = selected === lang.id;
					const isSuggested =
						!search.trim() && suggestedLangId === lang.id && !isSelected;

					return (
						<button
							key={lang.id}
							type="button"
							aria-pressed={isSelected}
							onClick={() => onSelect(lang.id)}
							className={cn(
								"group relative flex cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]/60 active:scale-[0.99]",
								isSelected
									? "border-[#28A4FE] bg-[#EEF7FF]/80 shadow-[0_0_0_1px_#28A4FE]"
									: cn(
											"border-transparent bg-white hover:bg-[#FAFBFD]",
											OPTION_CARD_SHADOW,
										),
							)}
						>
							<LanguageFlag code={lang.id} className="size-9" />
							<div className="min-w-0 flex-1">
								<div className="flex items-center gap-1.5">
									<span className="truncate font-semibold text-[#172033] text-sm">
										{lang.name}
									</span>
									{isSuggested ? (
										<span className="rounded-md bg-[#EEF7FF] px-1.5 py-0.5 font-medium text-[#0062CC] text-[10px]">
											{t("nativeLanguage.suggested")}
										</span>
									) : null}
								</div>
								<span className="block truncate text-[#5B6478] text-xs">
									{lang.nativeName}
								</span>
							</div>
							<span
								className={cn(
									"flex size-5 shrink-0 items-center justify-center rounded-full border transition-all",
									isSelected
										? "border-[#1D92FB] bg-[#1D92FB] text-white"
										: "border-[rgba(23,32,51,0.18)] bg-white group-hover:border-[rgba(23,32,51,0.3)]",
								)}
							>
								{isSelected ? (
									<Check className="size-3" strokeWidth={3} />
								) : null}
							</span>
						</button>
					);
				})}
			</fieldset>

			{orderedLanguages.length === 0 ? (
				<div className="mt-4 rounded-2xl border border-[rgba(23,32,51,0.12)] border-dashed bg-white/70 px-4 py-8 text-center">
					<p className="text-[#5B6478] text-sm">
						{t("nativeLanguage.noLanguagesFound", { query: search })}
					</p>
					<button
						type="button"
						onClick={() => setSearch("")}
						className="mt-2 cursor-pointer font-medium text-[#0062CC] text-xs hover:underline"
					>
						{t("nativeLanguage.clearSearch")}
					</button>
				</div>
			) : null}
		</div>
	);
}
