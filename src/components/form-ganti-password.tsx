import type * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { api, ApiError, meQuery } from "@/lib/api"

const skema = z
  .object({
    password_lama: z.string().min(1, "Password lama wajib diisi"),
    password_baru: z.string().min(12, "Password baru minimal 12 karakter"),
    ulangi: z.string().min(1, "Ulangi password baru"),
  })
  .refine((d) => d.password_baru === d.ulangi, {
    path: ["ulangi"],
    message: "Tidak sama dengan password baru",
  })
  .refine((d) => d.password_baru !== d.password_lama, {
    path: ["password_baru"],
    message: "Tidak boleh sama dengan password lama",
  })
type Isian = z.infer<typeof skema>

const FIELD = [
  { nama: "password_lama", label: "Password Lama", auto: "current-password" },
  { nama: "password_baru", label: "Password Baru", auto: "new-password" },
  { nama: "ulangi", label: "Ulangi Password Baru", auto: "new-password" },
] as const

export function FormGantiPassword({
  username,
  onBerhasil,
  batal,
}: {
  username: string
  onBerhasil: () => void
  batal: React.ReactNode
}) {
  const queryClient = useQueryClient()
  const form = useForm<Isian>({
    resolver: zodResolver(skema),
    defaultValues: { password_lama: "", password_baru: "", ulangi: "" },
  })
  const { errors, isSubmitting } = form.formState

  async function simpan({ password_lama, password_baru }: Isian) {
    try {
      await api("/auth/ganti-password", {
        method: "POST",
        body: { password_lama, password_baru },
      })
      queryClient.setQueryData(
        meQuery.queryKey,
        (me) => me && { ...me, must_change_password: false }
      )
      onBerhasil()
    } catch (e) {
      if (e instanceof ApiError && e.details?.length) {
        e.details.forEach((d) =>
          form.setError(
            d.field as keyof Isian,
            { message: d.message },
            { shouldFocus: true }
          )
        )
        return
      }
      form.setError("root", {
        message: e instanceof ApiError ? e.message : "Terjadi kesalahan.",
      })
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(simpan)}
      noValidate
      className="flex flex-col gap-4"
    >
      <input
        type="text"
        autoComplete="username"
        value={username}
        readOnly
        hidden
      />
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      {FIELD.map((f) => (
        <Field key={f.nama} data-invalid={Boolean(errors[f.nama])}>
          <FieldLabel htmlFor={f.nama}>{f.label} *</FieldLabel>
          <Input
            id={f.nama}
            type="password"
            autoComplete={f.auto}
            aria-invalid={Boolean(errors[f.nama])}
            {...form.register(f.nama)}
          />
          <FieldError errors={[errors[f.nama]]} />
        </Field>
      ))}
      <div className="flex justify-end gap-2">
        {batal}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner />}
          Simpan
        </Button>
      </div>
    </form>
  )
}
