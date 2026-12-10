import { createFileRoute, redirect } from "@tanstack/react-router"

import { AppShell } from "@/components/app-shell"
import { meQuery, portSendiri } from "@/lib/api"

export const Route = createFileRoute("/$port")({
  beforeLoad: async ({ context, params, location }) => {
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch(() => null)
    if (!me) {
      throw redirect({ to: "/login", search: { redirect: location.href } })
    }
    if (me.must_change_password) throw redirect({ to: "/ganti-password" })
    if (!me.port_akses.some((p) => p.inisial === params.port)) {
      throw redirect({ to: "/$port", params: { port: portSendiri(me) } })
    }
    return { me }
  },
  component: AppShell,
})
