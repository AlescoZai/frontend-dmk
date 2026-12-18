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

export function waktuUtc(teks: string) {
  return Date.parse(`${teks.replace(" ", "T")}Z`)
}

export function formatWaktu(
  teks: string | null | undefined,
  zona: string,
  { detik = false } = {}
) {
  if (!teks) return ""
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zona,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: detik ? "2-digit" : undefined,
      hourCycle: "h23",
    })
      .formatToParts(waktuUtc(teks))
      .map((x) => [x.type, x.value])
  )
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}${detik ? `:${p.second}` : ""}`
}

const ZONA: Record<string, { label: string; jam: number }> = {
  "Asia/Jakarta": { label: "WIB", jam: 7 },
  "Asia/Makassar": { label: "WITA", jam: 8 },
  "Asia/Jayapura": { label: "WIT", jam: 9 },
}

export const labelZona = (zona: string) => ZONA[zona]?.label ?? zona

export function batasHariUtc(iso: string, zona: string, tambahHari = 0) {
  const [y, m, d] = iso.split("-").map(Number)
  const t = Date.UTC(y, m - 1, d + tambahHari) - (ZONA[zona]?.jam ?? 0) * 36e5
  return new Date(t).toISOString().slice(0, 19).replace("T", " ")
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

export const hariIni = (zona: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: zona }).format(new Date())
