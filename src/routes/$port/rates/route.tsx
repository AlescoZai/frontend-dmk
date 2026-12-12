import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/rates")({
  staticData: { title: "Rates" },
})
