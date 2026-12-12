import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/master-data")({
  staticData: { title: "Master Data" },
})
