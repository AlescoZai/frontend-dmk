import type { FieldValues, Path, UseFormReturn } from "react-hook-form"
import { z } from "zod"

import { ApiError } from "@/lib/api"

export const KONFLIK = "UPDATE_CONFLICT"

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
