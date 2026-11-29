import { ScrollView } from "react-native";
import { Card } from "@/components/ui/card";
import { BillingSection } from "@/screens/settings/components/billing-section";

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
