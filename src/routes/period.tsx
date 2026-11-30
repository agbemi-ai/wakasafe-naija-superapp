import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/period")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
