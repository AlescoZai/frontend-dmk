import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/finance")({
  staticData: { title: "Finance" },
})
