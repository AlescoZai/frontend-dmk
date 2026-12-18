import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/cargo")({
  staticData: { title: "Cargo" },
})
