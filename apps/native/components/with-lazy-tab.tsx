import { useIsFocused } from "expo-router";
import { type ComponentType, useEffect, useState } from "react";

// Native tabs mount all routes up front. Start each screen's queries on its
// first visit and keep its local state and scroll position on later switches.
export function withLazyTab(Screen: ComponentType) {
	return function TabRoute() {
		const focused = useIsFocused();
		const [visited, setVisited] = useState(focused);

		useEffect(() => {
			if (focused) setVisited(true);
		}, [focused]);

		return focused || visited ? <Screen /> : null;
	};
}
