export function VocabularyListIcon({ emoji = "📝" }: { emoji?: string }) {
	return (
		<span
			aria-hidden="true"
			className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mist text-lg leading-none"
		>
			{emoji}
		</span>
	);
}
