import * as React from "react"
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router"

import { FormGantiPassword } from "@/components/form-ganti-password"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { toast } from "@/components/ui/toast"
import { ApiError, logout, meQuery, portSendiri } from "@/lib/api"

export const Route = createFileRoute("/ganti-password")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch(() => null)
    if (!me) throw redirect({ to: "/login" })
    if (!me.must_change_password) {
      throw redirect({ to: "/$port", params: { port: portSendiri(me) } })
    }
    return { me }
  },
  component: HalamanGantiPassword,
})

function HalamanGantiPassword() {
  const { me } = Route.useRouteContext()
  const router = useRouter()

  React.useEffect(() => {
    document.title = "Ganti Password · DMK"
  }, [])

  function keluar() {
    logout().catch((e: unknown) =>
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal keluar.",
        type: "error",
      })
    )
  }

  function berhasil() {
    toast.add({ title: "Password berhasil diganti", type: "success" })
    void router.navigate({ to: "/$port", params: { port: portSendiri(me) } })
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-lg">Ganti Password</CardTitle>
          <CardDescription>
            Password Anda masih sementara. Ganti dulu sebelum melanjutkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormGantiPassword
            username={me.username}
            onBerhasil={berhasil}
            batal={
              <Button type="button" variant="outline" onClick={keluar}>
                Keluar
              </Button>
            }
          />
        </CardContent>
      </Card>
    </main>
  )
}
