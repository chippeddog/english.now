import { env } from "@english.now/env/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/utils/trpc";

export function useConversationVocabulary(sessionId: string) {
	const trpc = useTRPC();
	const queryClient = useQueryClient();

	const mutation = useMutation({
		mutationFn: async (input: { text: string }) => {
			const response = await fetch(
				`${env.VITE_SERVER_URL}/api/conversation/vocabulary`,
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					credentials: "include",
					body: JSON.stringify({
						sessionId,
						text: input.text,
					}),
				},
			);

			if (!response.ok) {
				const errorData = (await response.json().catch(() => null)) as {
					error?: string;
				} | null;
				throw new Error(errorData?.error ?? "Failed to queue vocabulary");
			}

			return response.json() as Promise<{
				status: "queued";
				jobId: string | null;
			}>;
		},
		onSuccess: (_data, variables) => {
			const refreshQueries = () => {
				queryClient.invalidateQueries({
					queryKey: trpc.vocabulary.pathKey(),
				});
			};

			refreshQueries();
			window.setTimeout(refreshQueries, 2500);
			window.setTimeout(refreshQueries, 8000);
			toast.success(`"${variables.text}" is being added in the background`);
		},
		onError: (err) => {
			toast.error(err.message);
		},
	});

	return {
		addVocabulary: mutation.mutate,
		addVocabularyAsync: mutation.mutateAsync,
		isPending: mutation.isPending,
	};
}
