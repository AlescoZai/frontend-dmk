import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/accounting")({
  staticData: { title: "Accounting" },
})
