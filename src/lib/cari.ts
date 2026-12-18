export type CariMaster = {
  page?: number
  sort?: string
  order?: "desc"
  q?: string
}

const idCari = (v: unknown) =>
  Number(v) > 0 ? Math.floor(Number(v)) : undefined

const ISO = /^\d{4}-\d{2}-\d{2}$/
export const teksIso = (v: unknown) =>
  typeof v === "string" && ISO.test(v) ? v : undefined
const teks = (v: unknown) =>
  v != null && String(v) !== "" ? String(v) : undefined

export type CariDokumen = {
  page?: number
  q?: string
  dari?: string
  sampai?: string
  maskapai?: number
  konsumen?: number
  asal?: number
  tujuan?: number
  status?: string
  status2?: string
}

export const cariDokumen = (s: Record<string, unknown>): CariDokumen => ({
  page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
  q: teks(s.q),
  dari: teksIso(s.dari),
  sampai: teksIso(s.sampai),
  maskapai: idCari(s.maskapai),
  konsumen: idCari(s.konsumen),
  asal: idCari(s.asal),
  tujuan: idCari(s.tujuan),
  status: teks(s.status),
  status2: teks(s.status2),
})

export type CariInduk = { induk?: number; asal?: number; vendor?: number }

export const cariInduk = (s: Record<string, unknown>): CariInduk => ({
  induk: idCari(s.induk),
  asal: idCari(s.asal),
  vendor: idCari(s.vendor),
})

export const cariMaster =
  (urut: string[]) =>
  (s: Record<string, unknown>): CariMaster => ({
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
    sort: urut.includes(String(s.sort)) ? String(s.sort) : undefined,
    order: s.order === "desc" ? "desc" : undefined,
    q: s.q != null && String(s.q) !== "" ? String(s.q) : undefined,
  })
