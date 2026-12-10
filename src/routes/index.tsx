import { createFileRoute, redirect } from "@tanstack/react-router"

import { meQuery, portSendiri } from "@/lib/api"

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch(() => null)
    if (!me) throw redirect({ to: "/login" })
    throw redirect({ to: "/$port", params: { port: portSendiri(me) } })
  },
})
