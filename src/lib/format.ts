import { z } from "zod"

export function formatTanggal(iso: string | null | undefined) {
  if (!iso) return ""
  const [y, m, d] = iso.split("-")
  return `${d}/${m}/${y}`
}

export function uraiTanggal(teks: string) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(teks.trim())
  if (!m) return null
  const [d, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const t = new Date(Date.UTC(y, b - 1, d))
  if (
    t.getUTCFullYear() !== y ||
    t.getUTCMonth() !== b - 1 ||
    t.getUTCDate() !== d
  ) {
    return null
  }
  return `${y}-${String(b).padStart(2, "0")}-${String(d).padStart(2, "0")}`
}

export const tanggalOpsional = z
  .string()
  .trim()
  .refine(
    (s) => s === "" || uraiTanggal(s) !== null,
    "Format tanggal dd/mm/yyyy"
  )
  .transform((s) => (s === "" ? null : uraiTanggal(s)))

export const teksOpsional = (maks: number) =>
  z
    .string()
    .trim()
    .max(maks, `Maksimal ${maks} karakter`)
    .transform((s) => s || null)
