import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { login, meQuery, portSendiri } from "@/lib/api"
import { terapkanError } from "@/lib/form"

const skema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
})
type Isian = z.infer<typeof skema>

function tujuanAman(tujuan?: string) {
  return tujuan?.startsWith("/") && !tujuan.startsWith("//")
    ? tujuan
    : undefined
}

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof s.redirect === "string" ? s.redirect : undefined,
  }),
  beforeLoad: async ({ context, search }) => {
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch(() => null)
    if (me) {
      throw redirect({
        href: tujuanAman(search.redirect) ?? `/${portSendiri(me)}`,
      })
    }
  },
  component: HalamanLogin,
})

function HalamanLogin() {
  const { redirect: tujuan } = Route.useSearch()
  const router = useRouter()
  const queryClient = useQueryClient()
  const form = useForm<Isian>({
    resolver: zodResolver(skema),
    defaultValues: { username: "", password: "" },
  })
  const { errors, isSubmitting } = form.formState

  React.useEffect(() => {
    document.title = "Masuk · DMK"
  }, [])

  async function masuk(isian: Isian) {
    try {
      const me = await login(isian.username, isian.password)
      queryClient.setQueryData(meQuery.queryKey, me)
      await router.navigate({
        href: tujuanAman(tujuan) ?? `/${portSendiri(me)}`,
      })
    } catch (e) {
      terapkanError(form, e)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <span className="mb-2 w-fit rounded-md bg-white px-2 py-1 ring-1 ring-foreground/10">
            <img
              src="/logo-dmk.png"
              alt="DMK Cargo & Freight Forwarding"
              className="h-10 w-auto"
            />
          </span>
          <CardTitle className="text-lg">Masuk ke DMK</CardTitle>
          <CardDescription>Gunakan akun yang diberikan admin.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={form.handleSubmit(masuk)}
            noValidate
            className="flex flex-col gap-4"
          >
            {errors.root && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.message}
              </p>
            )}
            <Field data-invalid={Boolean(errors.username)}>
              <FieldLabel htmlFor="username">Username *</FieldLabel>
              <Input
                id="username"
                autoComplete="username"
                autoFocus
                aria-invalid={Boolean(errors.username)}
                {...form.register("username")}
              />
              <FieldError errors={[errors.username]} />
            </Field>
            <Field data-invalid={Boolean(errors.password)}>
              <FieldLabel htmlFor="password">Password *</FieldLabel>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                {...form.register("password")}
              />
              <FieldError errors={[errors.password]} />
            </Field>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              Masuk
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
