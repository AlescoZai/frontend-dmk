import { createFileRoute } from "@tanstack/react-router"

import { HalamanTarifInduk } from "@/components/halaman-tarif-induk"
import { konfigTarifPokok } from "@/components/tarif-pokok"
import { cariInduk } from "@/lib/cari"

const KONFIG = konfigTarifPokok({
  slug: "rate-ra-pokok",
  menu: "RT.OUT.RA_POKOK",
  judul: "RA Pokok",
  induk: {
    kolom: "vendor_ra_id",
    slug: "vendor-ra",
    judul: "Vendor RA",
    perPort: true,
  },
})

export const Route = createFileRoute("/$port/rates/ra-pokok")({
  staticData: { title: "RA Pokok" },
  validateSearch: cariInduk,
  component: Halaman,
})

function Halaman() {
  const { induk } = Route.useSearch()
  return (
    <HalamanTarifInduk cfg={KONFIG} from={Route.fullPath} indukId={induk} />
  )
}
