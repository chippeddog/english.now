import { Button } from "@/components/ui/button";

type ContinueButtonProps = {
	label?: string;
	onPress: () => void;
	disabled?: boolean;
	isLoading?: boolean;
};

export function ContinueButton({
	label = "Continue",
	onPress,
	disabled = false,
	isLoading = false,
}: ContinueButtonProps) {
	return (
		<Button
			label={label}
			onPress={onPress}
			variant="accent"
			size="lg"
			icon="arrow-forward"
			iconPosition="trailing"
			disabled={disabled}
			isLoading={isLoading}
		/>
	);
}
