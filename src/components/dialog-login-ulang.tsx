import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { useRouteContext, useRouter } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, login, meQuery, pasangLoginUlang } from "@/lib/api"

const skema = z.object({ password: z.string().min(1, "Password wajib diisi") })
type Isian = z.infer<typeof skema>

export function DialogLoginUlang() {
  const { me } = useRouteContext({ from: "/$port" })
  const queryClient = useQueryClient()
  const router = useRouter()
  const [selesai, setSelesai] = React.useState<(() => void) | null>(null)
  const form = useForm<Isian>({
    resolver: zodResolver(skema),
    defaultValues: { password: "" },
  })
  const { errors, isSubmitting } = form.formState

  React.useEffect(
    () =>
      pasangLoginUlang(
        () => new Promise<void>((resolve) => setSelesai(() => resolve))
      ),
    []
  )

  async function masuk({ password }: Isian) {
    try {
      const user = await login(me.username, password)
      queryClient.setQueryData(meQuery.queryKey, user)
      form.reset()
      selesai?.()
      setSelesai(null)
      if (user.must_change_password) {
        void router.navigate({ to: "/ganti-password" })
      }
    } catch (e) {
      form.setError(
        "password",
        { message: e instanceof ApiError ? e.message : "Terjadi kesalahan." },
        { shouldFocus: true }
      )
    }
  }

  return (
    <AlertDialog open={selesai !== null}>
      <AlertDialogContent>
        <form
          onSubmit={form.handleSubmit(masuk)}
          noValidate
          className="flex flex-col gap-4"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Sesi berakhir</AlertDialogTitle>
            <AlertDialogDescription>
              Masuk lagi sebagai <strong>{me.username}</strong> untuk
              melanjutkan. Isian yang belum disimpan tetap aman.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <input
            type="text"
            autoComplete="username"
            value={me.username}
            readOnly
            hidden
          />
          <Field data-invalid={Boolean(errors.password)}>
            <FieldLabel htmlFor="password-ulang">Password *</FieldLabel>
            <Input
              id="password-ulang"
              type="password"
              autoComplete="current-password"
              autoFocus
              aria-invalid={Boolean(errors.password)}
              {...form.register("password")}
            />
            <FieldError errors={[errors.password]} />
          </Field>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => window.location.assign("/login")}
            >
              Masuk sebagai pengguna lain
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner />}
              Masuk
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
