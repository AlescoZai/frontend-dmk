const RIBUAN = /\B(?=(\d{3})+(?!\d))/g

function pecah(nilai: string) {
  const [bulat, pecahan = ""] = nilai.split(".")
  return {
    bulat: bulat.replace(/^0+(?=\d)/, "") || "0",
    pecahan: pecahan.replace(/0+$/, ""),
  }
}

export function formatAngka(nilai: string | null | undefined, desimal = 2) {
  if (nilai == null || nilai === "") return ""
  const { bulat, pecahan } = pecah(nilai)
  const tampil =
    pecahan.length > desimal ? pecahan : pecahan.padEnd(desimal, "0")
  return bulat.replace(RIBUAN, ".") + (tampil ? `,${tampil}` : "")
}

export function teksEdit(nilai: string | null | undefined) {
  if (nilai == null || nilai === "") return ""
  const { bulat, pecahan } = pecah(nilai)
  return pecahan ? `${bulat},${pecahan}` : bulat
}

export function bacaKetikan(teks: string, desimal = 2): string | null {
  const t = teks.replace(/[.\s]/g, "")
  if (!/^\d*(,\d*)?$/.test(t) || (desimal === 0 && t.includes(","))) return null
  const [bulat, pecahan] = t.split(",")
  return pecahan === undefined ? bulat : `${bulat},${pecahan.slice(0, desimal)}`
}

export function keNilai(teks: string): string | null {
  const [bulat, pecahan = ""] = teks.split(",")
  if (!bulat && !pecahan) return null
  const p = pecah(`${bulat || "0"}.${pecahan}`)
  return p.pecahan ? `${p.bulat}.${p.pecahan}` : p.bulat
}
