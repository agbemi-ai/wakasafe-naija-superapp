import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/drugs")({
  beforeLoad: () => {
    throw redirect({ to: "/nafdac-verify" });
  },
});
