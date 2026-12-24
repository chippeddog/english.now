/** 67 → "1:07" */
export function clock(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function shortDate(date: string, language: string) {
	return new Date(date).toLocaleDateString(language, {
		month: "short",
		day: "numeric",
	});
}
