import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/preferences")({
  staticData: { title: "Preferences" },
})
