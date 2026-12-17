export type CariMaster = {
  page?: number
  sort?: string
  order?: "desc"
  q?: string
}

const idCari = (v: unknown) =>
  Number(v) > 0 ? Math.floor(Number(v)) : undefined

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
