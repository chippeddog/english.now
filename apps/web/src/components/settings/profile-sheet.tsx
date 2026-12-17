import { env } from "@english.now/env/client";
import { useTranslation } from "@english.now/i18n";
import { useNavigate } from "@tanstack/react-router";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ProfileAvatar } from "@/components/profile/identity";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { SettingsSheet } from "./settings-primitives";

export function ProfileSheet({
	user,
	open,
	onOpenChange,
}: {
	user: { name: string; email: string; image?: string | null };
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const { t } = useTranslation("app");
	const [name, setName] = useState(user.name);
	const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
	const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
	const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (open) setName(user.name);
		else setAvatarPreview(null);
	}, [open, user.name]);

	useEffect(() => {
		if (!avatarPreview) return;
		return () => URL.revokeObjectURL(avatarPreview);
	}, [avatarPreview]);

	const trimmedName = name.trim();
	const hasNameChanges = trimmedName !== user.name;
	const nameMissing = hasNameChanges && !trimmedName;

	const handleUpdateProfile = async (e: React.FormEvent) => {
		e.preventDefault();
		if (
			!hasNameChanges ||
			nameMissing ||
			isUpdatingProfile ||
			isUploadingAvatar
		)
			return;

		setIsUpdatingProfile(true);
		try {
			const { error } = await authClient.updateUser({ name: trimmedName });
			if (error) throw error;
			toast.success(t("settings.profile.toasts.profileUpdated"));
			onOpenChange(false);
		} catch (error) {
			toast.error(t("settings.profile.toasts.profileUpdateError"));
			console.error(error);
		} finally {
			setIsUpdatingProfile(false);
		}
	};

	const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			toast.error(t("settings.profile.toasts.invalidImageType"));
			return;
		}

		if (file.size > 5 * 1024 * 1024) {
			toast.error(t("settings.profile.toasts.imageTooLarge"));
			return;
		}

		setAvatarPreview(URL.createObjectURL(file));

		setIsUploadingAvatar(true);
		try {
			const formData = new FormData();
			formData.append("file", file);

			const response = await fetch(`${env.VITE_SERVER_URL}/api/upload/avatar`, {
				method: "POST",
				credentials: "include",
				body: formData,
			});

			if (!response.ok) {
				const error = (await response.json()) as { error?: string };
				throw new Error(
					error.error || t("settings.profile.toasts.avatarUploadError"),
				);
			}

			const { publicUrl } = (await response.json()) as { publicUrl: string };

			const { error } = await authClient.updateUser({ image: publicUrl });
			if (error) throw error;

			toast.success(t("settings.profile.toasts.avatarUpdated"));
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: t("settings.profile.toasts.avatarUploadError"),
			);
			console.error(error);
			setAvatarPreview(null);
		} finally {
			setIsUploadingAvatar(false);
		}
	};

	const currentAvatar = avatarPreview || user.image;

	return (
		<SettingsSheet
			open={open}
			onOpenChange={onOpenChange}
			title={t("settings.profile.title")}
			description={t("settings.profile.description")}
			footer={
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
						type="submit"
						form="settings-profile-form"
						variant="gradientBlue"
						disabled={
							!hasNameChanges ||
							nameMissing ||
							isUpdatingProfile ||
							isUploadingAvatar
						}
						className="rounded-xl"
					>
						{isUpdatingProfile ? (
							<Loader2 className="size-4 animate-spin" />
						) : null}
						{t("settings.common.save")}
					</Button>
				</div>
			}
		>
			<form
				id="settings-profile-form"
				onSubmit={handleUpdateProfile}
				className="space-y-5 py-1"
			>
				<div className="flex items-center gap-4 rounded-2xl border border-[rgba(23,32,51,0.08)] bg-[#F9FAFC] p-3.5">
					<button
						type="button"
						onClick={() => fileInputRef.current?.click()}
						disabled={isUploadingAvatar || isUpdatingProfile}
						aria-label={t("settings.profile.avatarHelp")}
						className="group relative size-14 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-[rgba(23,32,51,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28A4FE]"
					>
						<ProfileAvatar
							name={user.name}
							image={currentAvatar}
							className="size-full"
						/>
						<div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100 group-disabled:opacity-100">
							{isUploadingAvatar ? (
								<Loader2 className="size-5 animate-spin text-white" />
							) : (
								<Camera className="size-5 text-white" />
							)}
						</div>
					</button>
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						onChange={handleFileSelect}
						className="hidden"
					/>
					<div className="min-w-0 flex-1">
						<button
							type="button"
							onClick={() => fileInputRef.current?.click()}
							disabled={isUploadingAvatar || isUpdatingProfile}
							className="cursor-pointer font-medium text-[#0062CC] text-sm hover:underline disabled:opacity-60"
						>
							{t("settings.profile.avatarHelp")}
						</button>
						<p className="mt-0.5 text-[#5B6478] text-xs">
							{t("settings.profile.avatarRequirements")}
						</p>
					</div>
				</div>

				<div className="space-y-2">
					<Label htmlFor="settings-name" className="text-[#172033] text-sm">
						{t("settings.profile.nameLabel")}
					</Label>
					<Input
						id="settings-name"
						disabled={isUpdatingProfile}
						aria-invalid={nameMissing}
						aria-describedby={nameMissing ? "settings-name-error" : undefined}
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder={t("settings.profile.namePlaceholder")}
						className="h-10 rounded-xl border-[rgba(23,32,51,0.12)] shadow-none"
					/>
					{nameMissing && (
						<p
							id="settings-name-error"
							role="alert"
							className="text-red-700 text-sm"
						>
							{t("settings.profile.toasts.nameRequired")}
						</p>
					)}
				</div>

				<div className="space-y-2">
					<Label htmlFor="settings-email" className="text-[#172033] text-sm">
						{t("settings.profile.emailLabel")}
					</Label>
					<Input
						id="settings-email"
						value={user.email}
						readOnly
						className="h-10 rounded-xl border-[rgba(23,32,51,0.08)] bg-[#F5F7FA] text-[#5B6478] shadow-none"
					/>
					<p className="text-[#5B6478] text-xs">
						{t("settings.profile.emailHelp")}
					</p>
				</div>
			</form>
		</SettingsSheet>
	);
}

export function DeleteAccountDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const navigate = useNavigate();
	const { t } = useTranslation("app");
	const [deleteConfirmation, setDeleteConfirmation] = useState("");
	const [isDeleting, setIsDeleting] = useState(false);
	const deleteKeyword = "DELETE";

	useEffect(() => {
		if (!open) {
			setDeleteConfirmation("");
		}
	}, [open]);

	const handleDeleteAccount = async () => {
		if (deleteConfirmation !== deleteKeyword) {
			toast.error(
				t("settings.profile.toasts.deleteKeywordRequired", {
					keyword: deleteKeyword,
				}),
			);
			return;
		}

		setIsDeleting(true);
		try {
			const { error } = await authClient.deleteUser();
			if (error) {
				if (error.code === "SESSION_EXPIRED") {
					toast.error(t("settings.profile.toasts.accountDeleteReauth"));
				} else if (error.code === "ACTIVE_SUBSCRIPTION") {
					toast.error(
						t("settings.profile.toasts.accountDeleteActiveSubscription"),
					);
				} else {
					toast.error(t("settings.profile.toasts.accountDeleteError"));
					console.error(error);
				}
				return;
			}
			toast.success(t("settings.profile.toasts.accountDeleted"));
			onOpenChange(false);
			navigate({ to: "/" });
		} catch (error) {
			toast.error(t("settings.profile.toasts.accountDeleteError"));
			console.error(error);
		} finally {
			setIsDeleting(false);
		}
	};

	const confirmParts = t("settings.profile.deleteDialog.confirmLabel", {
		keyword: deleteKeyword,
	}).split(deleteKeyword);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="rounded-3xl border border-[rgba(23,32,51,0.08)] sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle className="text-red-600">
						{t("settings.profile.deleteDialog.title")}
					</DialogTitle>
					<DialogDescription>
						{t("settings.profile.deleteDialog.description")}
					</DialogDescription>
				</DialogHeader>
				<div className="py-2">
					<Label htmlFor="confirm-delete" className="text-[#172033] text-sm">
						{confirmParts[0]}
						<span className="font-mono font-semibold">{deleteKeyword}</span>
						{confirmParts[1]}
					</Label>
					<Input
						id="confirm-delete"
						value={deleteConfirmation}
						onChange={(e) => setDeleteConfirmation(e.target.value)}
						placeholder={deleteKeyword}
						className="mt-2 h-10 rounded-xl"
					/>
				</div>
				<DialogFooter>
					<Button
						type="button"
						variant="outline"
						className="rounded-xl"
						onClick={() => onOpenChange(false)}
					>
						{t("settings.profile.deleteDialog.cancel")}
					</Button>
					<Button
						type="button"
						variant="destructive"
						className="rounded-xl"
						onClick={handleDeleteAccount}
						disabled={deleteConfirmation !== deleteKeyword || isDeleting}
					>
						{isDeleting ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<Trash2 className="size-4" />
						)}
						{t("settings.profile.deleteDialog.confirmButton")}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
