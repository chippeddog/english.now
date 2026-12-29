import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { SUPPORT_EMAIL } from "@/utils/seo";
import { AskAiLinks } from "./ask-ai-links";
import { LanguageSwitcher } from "./language-switcher";
import { LogoMark } from "./logo";

type FooterItem =
	| { label: string; to: string; href?: never }
	| { label: string; href: string; to?: never };

export default function Footer() {
	const { t } = useTranslation("common");
	const { t: tHome } = useTranslation("home");

	const navigation: { label: string; items: FooterItem[] }[] = [
		{
			label: tHome("footer.product"),
			items: [
				{ label: t("nav.home"), to: "/" },
				{ label: t("nav.product"), to: "/product" },
				{ label: t("nav.pricing"), to: "/pricing" },
			],
		},
		// {
		// 	label: "Resources",
		// 	items: [
		// 		{ label: "Feedback", to: "https://english.userjot.com/board" },
		// 		{ label: "Roadmap", to: "https://english.userjot.com/roadmap" },
		// 		{ label: "Updates", to: "https://english.userjot.com/updates" },
		// 	],
		// },
		{
			label: tHome("footer.company"),
			items: [
				{ label: t("nav.about"), to: "/about" },
				{ label: t("nav.blog"), to: "/blog" },
				{ label: tHome("footer.contact"), href: `mailto:${SUPPORT_EMAIL}` },
			],
		},
		{
			label: tHome("footer.social"),
			items: [
				{ label: "X", to: "https://x.com/tihunov" },
				{
					label: "GitHub",
					to: "https://github.com/Dmytro-Tihunov/english.now",
				},
			],
		},
		{
			label: tHome("footer.legal"),
			items: [
				{ label: tHome("footer.privacy"), to: "/privacy" },
				{ label: tHome("footer.terms"), to: "/terms" },
				{
					label: tHome("footer.cancellation"),
					to: "/refund",
				},
			],
		},
	];

	return (
		<footer>
			<div className="container relative z-10 mx-auto max-w-6xl px-4 pt-12 pb-6 md:pt-16 md:pb-8">
				<div className="grid grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
					<div className="flex flex-col lg:col-span-5">
						<div className="mb-4 flex items-center gap-2">
							<Link
								to="/"
								aria-label={t("nav.home")}
								className="flex items-center gap-3"
							>
								<LogoMark variant="neutral" />
							</Link>
						</div>
						<div className="max-w-sm space-y-1 text-muted-foreground">
							<p className="font-medium text-[13px] leading-5 tracking-[0.1px]">
								{tHome("footer.description")}
							</p>
							<p className="text-muted-foreground/85 text-xs leading-5 tracking-[0.1px]">
								{tHome("footer.descriptionNote")}
							</p>
						</div>
						<AskAiLinks className="mt-4" />
					</div>
					<div className="lg:col-span-7 lg:pt-2">
						<div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[1fr_1fr_0.85fr_1.3fr] sm:gap-x-6">
							{navigation.map(({ label, items }) => (
								<div key={label} className="flex flex-col">
									<h5 className="mb-2 font-semibold text-sm tracking-tight">
										{label}
									</h5>
									<ul className="wrap-anywhere flex flex-col hyphens-auto">
										{items.map((item) => (
											<li key={item.to ?? item.href}>
												{item.href ? (
													<a
														className="inline-flex min-h-8 items-center py-1.5 text-muted-foreground text-sm transition-colors hover:text-foreground"
														href={item.href}
													>
														{item.label}
													</a>
												) : (
													<Link
														className="inline-flex min-h-8 items-center py-1.5 text-muted-foreground text-sm transition-colors hover:text-foreground"
														to={item.to}
													>
														{item.label}
													</Link>
												)}
											</li>
										))}
									</ul>
								</div>
							))}
						</div>
					</div>
				</div>

				<div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-border/50 border-t pt-3 md:mt-10 md:pt-5">
					<div className="flex items-center">
						<div className="text-muted-foreground text-xs">
							© {new Date().getFullYear()} English Now.{" "}
							{tHome("footer.copyright")}{" "}
						</div>
						{/* <div className="flex flex-col items-center gap-1">
							<div className="flex items-center gap-1">
								<svg
									className="size-3.5"
									viewBox="0 0 17 16"
									fill="none"
									xmlns="http://www.w3.org/2000/svg"
									aria-hidden="true"
								>
									<path
										fillRule="evenodd"
										clipRule="evenodd"
										d="M8.98112 0.833374C8.60699 0.833374 8.30219 0.990781 8.02485 1.20243C7.76505 1.40063 7.47849 1.68721 7.14325 2.02249L7.11967 2.04607C6.77656 2.38917 6.47745 2.52421 6.01584 2.52421C5.95799 2.52421 5.88498 2.52216 5.80253 2.51984C5.59118 2.51389 5.31777 2.5062 5.07855 2.52689C4.72864 2.55715 4.29133 2.6529 3.95942 2.9876C3.63005 3.31974 3.53663 3.75525 3.50727 4.10297C3.48727 4.34001 3.49495 4.61138 3.50089 4.82123C3.50323 4.90389 3.50531 4.97703 3.50531 5.03475C3.50531 5.49636 3.37026 5.79547 3.02713 6.1386L3.00357 6.16217C2.66829 6.49741 2.38171 6.78397 2.18351 7.04371C1.97187 7.32111 1.81446 7.62591 1.81445 8.00004C1.81446 8.37411 1.97187 8.67891 2.18351 8.95631C2.38175 9.21617 2.66839 9.50277 3.00375 9.83811L3.02716 9.86151C3.2496 10.0839 3.35453 10.2282 3.414 10.3643C3.47191 10.4969 3.50531 10.6648 3.50531 10.9653C3.50531 11.0232 3.50325 11.0962 3.50093 11.1786C3.49499 11.39 3.48729 11.6634 3.50798 11.9026C3.53825 12.2525 3.63401 12.6898 3.96871 13.0218C4.30086 13.3511 4.73637 13.4445 5.08407 13.4738C5.3211 13.4939 5.59247 13.4862 5.80231 13.4802C5.88499 13.4779 5.95812 13.4758 6.01583 13.4758C6.30997 13.4758 6.47529 13.5054 6.60542 13.5591C6.73543 13.6128 6.87449 13.7088 7.08395 13.9183C7.12865 13.963 7.18754 14.0261 7.25547 14.0989C7.40878 14.2632 7.60826 14.477 7.79445 14.6398C8.07692 14.8867 8.48219 15.1667 8.98112 15.1667C9.48012 15.1667 9.88532 14.8867 10.1679 14.6398C10.354 14.477 10.5533 14.2634 10.7066 14.0991C10.7746 14.0262 10.8336 13.963 10.8783 13.9182C11.0877 13.7088 11.2268 13.6128 11.3568 13.5591C11.4869 13.5054 11.6523 13.4758 11.9464 13.4758C12.0041 13.4758 12.0773 13.4779 12.1599 13.4802C12.3698 13.4862 12.6411 13.4939 12.8782 13.4738C13.2259 13.4445 13.6614 13.3511 13.9935 13.0218C14.3283 12.6898 14.424 12.2525 14.4543 11.9026C14.4749 11.6634 14.4673 11.39 14.4613 11.1786C14.459 11.0962 14.4569 11.0231 14.4569 10.9653C14.4569 10.6648 14.4903 10.4969 14.5483 10.3643C14.6077 10.2282 14.7127 10.0839 14.9351 9.86151L14.9585 9.83811C15.2939 9.50277 15.5805 9.21617 15.7787 8.95631C15.9904 8.67891 16.1478 8.37411 16.1478 8.00004C16.1478 7.62591 15.9904 7.32111 15.7787 7.04371C15.5805 6.78397 15.294 6.49742 14.9587 6.16219L14.9351 6.1386C14.7127 5.91615 14.6077 5.7719 14.5483 5.63573C14.4903 5.50316 14.4569 5.33529 14.4569 5.03475C14.4569 4.97693 14.459 4.90399 14.4613 4.82161C14.4673 4.61026 14.4749 4.33668 14.4543 4.09747C14.424 3.74757 14.3283 3.31026 13.9936 2.97835C13.6615 2.64897 13.2259 2.55554 12.8782 2.52618C12.6411 2.50617 12.3698 2.51385 12.1599 2.5198C12.0773 2.52214 12.0041 2.52421 11.9464 2.52421C11.4847 2.52421 11.1856 2.38911 10.8426 2.04607L10.819 2.02249C10.4837 1.68721 10.1972 1.40063 9.93739 1.20243C9.66005 0.990781 9.35525 0.833374 8.98112 0.833374ZM11.2891 6.92477C11.6157 6.75471 11.7425 6.35211 11.5725 6.02555C11.4024 5.699 10.9998 5.57215 10.6733 5.74223C9.72125 6.23805 8.94459 7.18724 8.43139 7.93564C8.28679 8.14657 8.15819 8.34884 8.04765 8.53157C7.97219 8.46771 7.89939 8.41031 7.83219 8.35971C7.68865 8.25164 7.55959 8.16644 7.46532 8.10764L7.30047 8.01017L7.2994 8.00957C6.97585 7.83384 6.57111 7.95364 6.39537 8.27724C6.21967 8.60071 6.33962 9.00544 6.66299 9.18124C6.75883 9.24184 6.96643 9.37544 7.03018 9.42484C7.25257 9.59231 7.47917 9.80251 7.61664 10.0214C7.74579 10.227 7.97652 10.3462 8.21892 10.3324C8.46125 10.3187 8.67712 10.1741 8.78219 9.95531C8.81632 9.88664 8.90285 9.71684 8.97639 9.58704C9.10645 9.35311 9.29552 9.03311 9.53099 8.68971C10.0178 7.97977 10.6411 7.26231 11.2891 6.92477Z"
										fill="#02B96C"
									/>
								</svg>
								<span className="text-xs">CEFR Aligned</span>
							</div>
						</div> */}
					</div>

					<div className="-ms-2.5 flex items-center gap-2 sm:ms-0">
						<LanguageSwitcher />
						{/* <div className="flex items-center gap-1 text-muted-foreground text-xs">
							<span>Payments by</span>
							<img src="/paddle-logo.svg" alt="Paddle" className="size-10" />
						</div> */}
					</div>
				</div>
			</div>
		</footer>
	);
}
