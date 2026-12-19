import type { FieldValues, Path, UseFormReturn } from "react-hook-form"
import { z } from "zod"

import { ApiError } from "@/lib/api"

export const KONFLIK = "UPDATE_CONFLICT"

// Data sensitif (nama, telepon, email) wajib diisi dan formatnya
// diperiksa di form, walau kolomnya nullable di database.
export const PESAN_TELEPON =
  "Nomor telepon tidak valid (8-15 digit, boleh diawali +)"
export const teleponValid = (v: string | null | undefined) => {
  if (!v) return false
  if (!/^[+()\d][\d\s().-]*$/.test(v.trim())) return false
  const digit = v.replace(/\D/g, "")
  return digit.length >= 8 && digit.length <= 15
}
export const emailValid = (v: string | null | undefined) =>
  Boolean(v) && z.email().safeParse(v).success

export const ANGKA = z
  .string()
  .nullable()
  .transform((v) => v ?? "0")
export const PERSEN = ANGKA.refine((v) => Number(v) <= 100, "Maksimal 100")

export const unik =
  (kunci: string, pesan: string) =>
  (baris: Record<string, unknown>[], ctx: z.RefinementCtx) => {
    const ada = new Set<unknown>()
    baris.forEach((b, i) => {
      if (ada.has(b[kunci])) {
        ctx.addIssue({ code: "custom", path: [i, kunci], message: pesan })
      }
      ada.add(b[kunci])
    })
  }

export function terapkanError<T extends FieldValues>(
  form: UseFormReturn<T, unknown, unknown>,
  e: unknown
) {
  if (e instanceof ApiError && e.code === KONFLIK) {
    form.setError("root", {
      type: KONFLIK,
      message:
        "Data ini sudah diubah pengguna lain sejak Anda membukanya. Muat ulang data untuk melihat versi terbaru — isian Anda yang belum tersimpan akan dibuang.",
    })
    return
  }
  if (e instanceof ApiError && e.details?.length) {
    e.details.forEach((d, i) =>
      form.setError(
        d.field as Path<T>,
        { message: d.message },
        { shouldFocus: i === 0 }
      )
    )
    return
  }
  form.setError("root", {
    message: e instanceof ApiError ? e.message : "Terjadi kesalahan.",
  })
}
