import { useTranslation } from "@english.now/i18n";
import { Link } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Input } from "../ui/input";

export const authLink =
	"rounded-sm font-medium text-[#0062CC] underline-offset-4 hover:underline";
export const secondaryAction =
	"flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#D8DFE9] bg-white px-4 py-2 font-medium text-[15px] transition-colors hover:bg-[#F5F8FC] disabled:opacity-60 [&_svg]:size-5";

export function AuthHeading({
	centered = false,
	title,
	children,
}: {
	centered?: boolean;
	title: string;
	children: ReactNode;
}) {
	return (
		<header className={centered ? "mb-6 text-center" : "mb-6"}>
			<h1 className="mb-2 font-geist-serif text-3xl leading-tight tracking-[-0.03em] sm:text-4xl">
				{title}
			</h1>
			<div className="text-[#5B6478] text-[15px] leading-relaxed">
				{children}
			</div>
		</header>
	);
}

export function BackToLogin() {
	const { t } = useTranslation("common");
	return (
		<div className="mt-5 text-center text-sm">
			<Link className={authLink} to="/login">
				{t("auth.forgot.backToLogin")}
			</Link>
		</div>
	);
}

export function AuthAction({
	busy,
	children,
	disabled,
	...props
}: ComponentProps<"button"> & { busy: boolean }) {
	return (
		<button
			type="submit"
			{...props}
			disabled={busy || disabled}
			aria-busy={busy}
			className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0062CC] px-4 py-2 font-semibold text-[15px] text-white transition-colors hover:bg-[#0054B0] disabled:cursor-wait disabled:opacity-65"
		>
			{busy && <Loader2 aria-hidden className="size-4 animate-spin" />}
			{children}
		</button>
	);
}

type FieldProps = {
	field: {
		name: "name" | "password" | "confirmPassword" | "email";
		state: {
			value: string;
			meta: { errors: (undefined | { message: string })[] };
		};
		handleChange: (value: string) => void;
		handleBlur: () => void;
	};
	login?: boolean;
};
export function AuthField({ field, login }: FieldProps) {
	const { t } = useTranslation("common");
	const [visible, setVisible] = useState(false);
	const { name, state } = field;
	const password = name === "password" || name === "confirmPassword";
	const error = state.meta.errors[0]?.message;
	const hint =
		name === "password" && !login ? t("auth.validation.passwordMin") : null;
	return (
		<div>
			<div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
				<label htmlFor={name} className="font-medium">
					{t(`auth.fields.${name}`)}
				</label>
				{password && login && (
					<Link to="/forgot-password" className={authLink}>
						{t("auth.forgotPassword")}
					</Link>
				)}
			</div>
			<div className="relative">
				<Input
					required
					id={name}
					name={name}
					type={
						password && !visible
							? "password"
							: name === "email"
								? "email"
								: "text"
					}
					autoComplete={
						password ? (login ? "current-password" : "new-password") : name
					}
					className={`h-12 rounded-xl border-[#D8DFE9] bg-white shadow-none focus-visible:border-[#007AFF] focus-visible:ring-[#007AFF]/15 md:text-base ${password ? "pe-12" : ""}`}
					aria-invalid={!!error}
					aria-describedby={error || hint ? `${name}-detail` : undefined}
					value={state.value}
					onBlur={field.handleBlur}
					onChange={(e) => field.handleChange(e.target.value)}
				/>
				{password && (
					<button
						type="button"
						aria-label={t(visible ? "auth.hidePassword" : "auth.showPassword")}
						aria-controls={name}
						onClick={() => setVisible(!visible)}
						className="absolute inset-y-0 end-0 grid w-12 cursor-pointer place-items-center rounded-xl text-[#5B6478] hover:text-[#0062CC]"
					>
						{visible ? (
							<EyeOff className="size-5" />
						) : (
							<Eye className="size-5" />
						)}
					</button>
				)}
			</div>
			{(error || hint) && (
				<p
					id={`${name}-detail`}
					role={error ? "alert" : undefined}
					className={
						error
							? "mt-1.5 text-red-700 text-sm"
							: "mt-1.5 text-[#5B6478] text-xs"
					}
				>
					{error || hint}
				</p>
			)}
		</div>
	);
}
