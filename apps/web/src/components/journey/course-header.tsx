import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	BookAIcon,
	BookTextIcon,
	CheckCircleIcon,
	ChevronsUpDownIcon,
	SettingsIcon,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import type { Course, Section } from "./path";

const link =
	"inline-flex min-h-10 items-center gap-1.5 rounded-xl font-medium text-[13px] text-[#5B6478] hover:text-cobalt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal sm:text-sm";

function completed(unit: Section["units"][number]) {
	return unit.lessons.filter((lesson) => lesson.status === "done").length;
}

export function CourseHeader({
	course,
	section,
	select,
	opening,
}: {
	course: Course;
	section: Section;
	select: (code: Section["code"]) => void;
	opening: boolean;
}) {
	const { t, i18n } = useTranslation("app");
	const done = section.units.reduce((sum, unit) => sum + completed(unit), 0);
	const count = section.units.reduce(
		(sum, unit) => sum + unit.lessons.length,
		0,
	);

	return (
		<header className="rounded-[28px] bg-white px-4 pt-3 pb-1 shadow-[0_12px_28px_-12px_rgba(23,32,51,0.09)] max-[380px]:px-3 sm:px-6 sm:pt-4 sm:pb-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h1 className="wrap-break-word min-w-min max-w-full flex-1 text-balance font-semibold text-lg leading-tight tracking-[-0.025em] sm:text-[22px]">
					<span className="sr-only">{t("journey.title")} </span>
					{t(`journey.goal.${course.goal}`, {
						defaultValue: t("journey.goal.personal"),
					})}
				</h1>
				<DropdownMenu dir={i18n.dir()}>
					<DropdownMenuTrigger
						disabled={opening}
						className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-mist px-2.5 font-medium text-sm outline-none hover:bg-track focus-visible:ring-2 focus-visible:ring-signal sm:px-3"
						aria-label={`${t("journey.level")} ${section.code} ${section.name}`}
					>
						<span className="font-semibold text-cobalt">{section.code}</span>
						<span className="hidden sm:inline">{section.name}</span>
						<ChevronsUpDownIcon className="size-4 text-[#5B6478]" />
					</DropdownMenuTrigger>
					<DropdownMenuContent
						align="end"
						sideOffset={8}
						collisionPadding={12}
						className="w-64 rounded-2xl border-ink/10 bg-white p-1.5 text-ink shadow-[0_12px_32px_-8px_rgba(23,32,51,.15)] motion-reduce:animate-none!"
					>
						<DropdownMenuLabel className="text-[#5B6478] text-xs">
							{t("journey.level")}
						</DropdownMenuLabel>
						<DropdownMenuRadioGroup value={section.code}>
							{course.sections.map((level) => (
								<DropdownMenuRadioItem
									key={level.code}
									value={level.code}
									onSelect={() => select(level.code)}
									className="min-h-11 cursor-pointer rounded-xl focus:bg-mist data-[state=checked]:text-cobalt"
								>
									<span className="w-6 font-semibold">{level.code}</span>
									{level.name}
									{level.code === course.level &&
									level.code !== section.code &&
									course.current ? (
										<span
											className="ms-auto size-2 rounded-full bg-sky-bottom"
											aria-label={t("journey.title")}
											role="img"
										/>
									) : level.units.every(
											(unit) => completed(unit) === unit.lessons.length,
										) ? (
										<CheckCircleIcon
											className="ms-auto size-4 text-emerald-700"
											aria-label={t("journey.levelComplete", {
												level: level.code,
											})}
										/>
									) : null}
								</DropdownMenuRadioItem>
							))}
						</DropdownMenuRadioGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			<div className="mt-2 flex flex-col gap-2 sm:mt-3 sm:flex-row sm:items-center sm:gap-4">
				<p dir="auto" className="text-[#5B6478] text-[13px] tabular-nums">
					{t("journey.completed", { done, count })}
				</p>
				<div className="flex grow gap-1" aria-hidden>
					{section.units.map((unit) => (
						<div
							key={unit.key}
							className="h-1.5 flex-1 overflow-hidden rounded-full bg-track"
						>
							<div
								className="h-full rounded-full bg-sky-bottom motion-safe:transition-[width]"
								style={{
									width: `${(100 * completed(unit)) / unit.lessons.length}%`,
								}}
							/>
						</div>
					))}
				</div>
			</div>
			<div className="mt-2 flex flex-wrap items-center gap-x-4 max-[380px]:gap-x-2 sm:gap-x-5">
				<Link to="/vocabulary" className={link}>
					<BookAIcon className="size-4.5" />
					{t("nav.vocabulary")}
				</Link>
				<Link to="/mistake-bank" className={link}>
					<BookTextIcon className="size-4.5" />
					{t("bank.title")}
				</Link>
				<Link
					to="/settings"
					search={{ tab: "learning" }}
					className={cn(link, "ms-auto max-sm:min-w-10 max-sm:justify-center")}
				>
					<SettingsIcon className="size-4.5" />
					<span className="max-sm:sr-only">{t("nav.settings")}</span>
				</Link>
			</div>
		</header>
	);
}
