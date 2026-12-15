import {
	changeLanguage,
	getCurrentLanguage,
	languageNames,
	type SupportedLanguage,
	supportedLanguages,
	useTranslation,
} from "@english.now/i18n";
import { Check, ChevronDown } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const interfaceLanguages = supportedLanguages.map((code) => ({
	value: code,
	label: languageNames[code],
}));

export function LanguageSwitcher({ className }: { className?: string }) {
	const { i18n } = useTranslation();
	const [interfaceLang, setInterfaceLang] = React.useState<SupportedLanguage>(
		getCurrentLanguage(),
	);

	// Sync with i18n when language changes externally
	React.useEffect(() => {
		const handleLanguageChanged = (lng: string) => {
			setInterfaceLang(lng as SupportedLanguage);
		};
		i18n.on("languageChanged", handleLanguageChanged);
		return () => {
			i18n.off("languageChanged", handleLanguageChanged);
		};
	}, [i18n]);

	const interfaceLabel = languageNames[interfaceLang] ?? languageNames.en;

	const handleSelectLanguage = async (lang: SupportedLanguage) => {
		if (lang === interfaceLang) return;
		await changeLanguage(lang);
		setInterfaceLang(lang);
	};

	return (
		<DropdownMenu modal={false}>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="sm"
					className={cn(
						"group flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 font-medium text-foreground/90 shadow-none transition-colors hover:bg-accent/80 hover:text-foreground data-[state=open]:bg-accent/80 data-[state=open]:text-foreground",
						className,
					)}
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						viewBox="0 0 20 20"
						aria-hidden="true"
						className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground group-data-[state=open]:text-foreground"
					>
						<path
							d="m6.25 6.013.675 1.8h-1.35zm1.86 1.443c.777-1.022 1.896-1.762 3.28-2.147C10.576 3.534 8.76 2.5 6.25 2.5 2.778 2.5.625 4.475.625 7.656c0 1.622.563 2.928 1.572 3.819L.625 13.047l.469.703a5.6 5.6 0 0 0 3.378-1.134 7.8 7.8 0 0 0 1.778.197c.256 0 .503-.016.747-.035a7.7 7.7 0 0 1-.122-1.372c0-.853.134-1.634.381-2.344h-2.15l-.35.938H3.437l1.876-5h1.875zm5.64 4.206c.31-.28.575-.621.75-1.037h-1.497c.175.416.44.756.75 1.037zm4.053 3.563 1.572 1.572-.469.703a5.6 5.6 0 0 1-3.378-1.134 7.8 7.8 0 0 1-1.778.197c-3.472 0-5.625-1.975-5.625-5.157S10.278 6.25 13.75 6.25s5.625 1.975 5.625 5.156c0 1.622-.562 2.928-1.572 3.819m-1.24-5.85h-2.188v-.937h-1.25v.937h-2.187v1.25h.778a4.4 4.4 0 0 0 1.006 1.725c-.863.425-1.681.544-1.681.544l.437 1.172a6.3 6.3 0 0 0 2.269-.87 6.3 6.3 0 0 0 2.269.87l.437-1.172s-.819-.119-1.681-.544a4.3 4.3 0 0 0 1.006-1.725h.778v-1.25z"
							fill="currentColor"
						/>
					</svg>
					<span>{interfaceLabel}</span>
					<ChevronDown
						className="size-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
						strokeWidth={2.25}
					/>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				sideOffset={6}
				className="max-h-72 w-44 rounded-2xl border-[rgba(23,32,51,0.09)] bg-popover p-1.5 shadow-[0_12px_32px_-8px_rgba(23,32,51,0.12),0_2px_6px_-1px_rgba(23,32,51,0.05)] dark:border-white/10"
			>
				<div className="flex flex-col gap-0.5">
					{interfaceLanguages.map((lang) => {
						const isSelected = interfaceLang === lang.value;
						return (
							<DropdownMenuItem
								key={lang.value}
								aria-current={isSelected ? "true" : undefined}
								onSelect={() => handleSelectLanguage(lang.value)}
								className={cn(
									"h-9 cursor-pointer justify-between rounded-xl px-2.5 text-start text-sm transition-colors focus:bg-accent focus:text-accent-foreground",
									isSelected
										? "bg-accent/70 font-medium text-foreground"
										: "text-foreground/85",
								)}
							>
								<span className="truncate">{lang.label}</span>
								{isSelected ? (
									<Check
										className="ms-auto size-4 shrink-0 text-foreground"
										strokeWidth={2.25}
									/>
								) : null}
							</DropdownMenuItem>
						);
					})}
				</div>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
