import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import Logo from "@/components/logo";
import { Button } from "./ui/button";

export default function Navbar() {
	const { t } = useTranslation("common");
	const [isScrolled, setIsScrolled] = useState(false);
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

	const _links = [
		{
			to: "/product",
			label: t("nav.product"),
		},
		{
			to: "/for-business",
			label: t("nav.b2b"),
		},
		{
			to: "/pricing",
			label: t("nav.pricing"),
		},
		{
			to: "/blog",
			label: t("nav.blog"),
		},
	];

	useEffect(() => {
		const handleScroll = () => {
			setIsScrolled(window.scrollY > 0);
		};
		window.addEventListener("scroll", handleScroll);
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	return (
		<div
			className={`sticky top-0 right-0 left-0 z-50 bg-white/70 backdrop-blur-md transition-[border-color] duration-200 dark:bg-neutral-900/70 ${
				isScrolled ? "border-border/50" : "border-transparent"
			}`}
		>
			<div className="container relative z-10 mx-auto max-w-7xl px-4">
				<nav className="flex items-center justify-between py-3 md:grid md:grid-cols-[1fr_auto_1fr] md:py-4">
					<div className="flex items-center">
						<Logo />
					</div>
					<div className="hidden items-center justify-center gap-1.5 md:flex">
						{_links.map((link) => (
							<Link
								key={link.to}
								to={link.to}
								className="w-auto rounded-lg px-2.5 py-1.5 font-medium transition-all duration-300 hover:bg-neutral-200/60 md:inline-flex md:items-center md:justify-center md:text-sm"
							>
								{link.label}
							</Link>
						))}
					</div>
					<div className="relative z-50 flex items-center justify-end gap-2">
						<Button
							asChild
							variant="ghost"
							size="sm"
							className="px-2.5 py-2 font-medium hover:bg-neutral-200/60"
						>
							<Link to="/login" className="text-sm">
								{t("auth.signIn")}
							</Link>
						</Button>
						<Button
							asChild
							size="sm"
							className="relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap text-white outline-none transition-all hover:opacity-90 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 has-[>svg]:px-2.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:from-[rgb(192,192,192)] dark:to-[rgb(255,255,255)] dark:shadow-[inset_0_1px_4px_0_rgba(128,128,128,0.2)] dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none"
						>
							<Link to="/signup">{t("auth.signUp")} </Link>
						</Button>
						<button
							type="button"
							onClick={() => setIsMobileMenuOpen((prev) => !prev)}
							className="inline-flex items-center justify-center rounded-xl p-2 transition-colors hover:bg-neutral-200/60 md:hidden"
							aria-label="Toggle menu"
							aria-expanded={isMobileMenuOpen}
						>
							{isMobileMenuOpen ? (
								<X className="size-5" />
							) : (
								<svg
									className="size-5"
									viewBox="0 0 20 20"
									xmlns="http://www.w3.org/2000/svg"
									aria-hidden="true"
								>
									<line
										x1="17"
										y1="7"
										x2="3"
										y2="7"
										fill="none"
										stroke="currentColor"
										stroke-linecap="round"
										stroke-linejoin="round"
										stroke-width="2"
									/>
									<line
										x1="17"
										y1="13"
										x2="3"
										y2="13"
										fill="none"
										stroke="currentColor"
										stroke-linecap="round"
										stroke-linejoin="round"
										stroke-width="2"
									/>
								</svg>
							)}
						</button>
					</div>
				</nav>

				{isMobileMenuOpen && (
					<div className="fade-in slide-in-from-top-2 animate-in border-border/50 border-t pb-6 md:hidden">
						<div className="flex flex-col gap-1 pt-4">
							{_links.map((link) => (
								<Link
									key={link.to}
									to={link.to}
									onClick={() => setIsMobileMenuOpen(false)}
									className="rounded-xl px-3 py-2.5 font-medium transition-colors hover:bg-neutral-200/60"
								>
									{link.label}
								</Link>
							))}
						</div>
						{/* <div className="mt-4 flex flex-col gap-2 px-3">
							<Button
								asChild
								variant="ghost"
								className="w-full justify-center rounded-xl font-medium hover:bg-neutral-200/60"
							>
								<Link to="/login" onClick={() => setIsMobileMenuOpen(false)}>
									{t("auth.signIn")}
								</Link>
							</Button>
							<Button
								asChild
								className="w-full justify-center rounded-xl bg-linear-to-t from-[#202020] to-[#2F2F2F] font-base text-white shadow-[inset_0_1px_4px_0_rgba(255,255,255,0.4)] hover:opacity-90 dark:from-[rgb(192,192,192)] dark:to-[rgb(255,255,255)] dark:shadow-[inset_0_1px_4px_0_rgba(128,128,128,0.2)]"
							>
								<Link to="/signup" onClick={() => setIsMobileMenuOpen(false)}>
									{t("auth.signUp")}{" "}
									<span className="text-neutral-500 text-sm">-</span>
									<span className="font-lyon text-lg text-neutral-500 italic">
										free
									</span>
								</Link>
							</Button>
						</div> */}
						{/* <LanguageSwitcher /> */}
					</div>
				)}
			</div>
		</div>
	);
}
