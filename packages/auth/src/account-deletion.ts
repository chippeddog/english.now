type BeforeAccountDelete = (userId: string) => Promise<void>;

let handler: BeforeAccountDelete | undefined;

/**
 * Deleting a user cascades through the database but leaves their stored files.
 * The API server owns the job queue, so it registers the cleanup here.
 */
export function onBeforeAccountDelete(next: BeforeAccountDelete) {
	handler = next;
}

export async function runBeforeAccountDelete(userId: string) {
	await handler?.(userId);
}
