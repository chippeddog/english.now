import { createFileRoute } from "@tanstack/react-router";

// Legacy call links redirect into the authenticated conversation layout.
export const Route = createFileRoute("/_call")({});
