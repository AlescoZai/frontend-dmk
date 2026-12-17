export type CariMaster = {
  page?: number
  sort?: string
  order?: "desc"
  q?: string
}

export const cariInduk = (s: Record<string, unknown>): { induk?: number } => ({
  induk: Number(s.induk) > 0 ? Math.floor(Number(s.induk)) : undefined,
})

export const cariMaster =
  (urut: string[]) =>
  (s: Record<string, unknown>): CariMaster => ({
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
    sort: urut.includes(String(s.sort)) ? String(s.sort) : undefined,
    order: s.order === "desc" ? "desc" : undefined,
    q: s.q != null && String(s.q) !== "" ? String(s.q) : undefined,
  })
