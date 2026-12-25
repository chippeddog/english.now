/** "10 minutes" or "14 hours", with the right plural in every language. */
export function formatUnit(
	locale: string,
	value: number,
	unit: "minute" | "hour" | "week",
) {
	return new Intl.NumberFormat(`${locale}-u-nu-latn`, {
		style: "unit",
		unit,
		unitDisplay: "long",
	}).format(value);
}
