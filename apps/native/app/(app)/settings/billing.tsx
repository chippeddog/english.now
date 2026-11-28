import { ScrollView } from "react-native";
import { BillingSection } from "@/components/settings/billing-section";
import { Card } from "@/components/ui/card";

export default function BillingScreen() {
	return (
		<ScrollView
			className="flex-1 bg-canvas"
			contentContainerClassName="p-4 pb-10"
		>
			<Card className="p-5">
				<BillingSection />
			</Card>
		</ScrollView>
	);
}
