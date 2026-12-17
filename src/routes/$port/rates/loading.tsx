import { createFileRoute } from "@tanstack/react-router"

import { HalamanTarifInduk } from "@/components/halaman-tarif-induk"
import { konfigTarifPokok } from "@/components/tarif-pokok"
import { cariInduk } from "@/lib/cari"

const KONFIG = konfigTarifPokok({
  slug: "rate-loading",
  menu: "RT.OUT.LOADING",
  judul: "Loading",
  induk: {
    kolom: "group_maskapai_id",
    slug: "group-maskapai",
    judul: "Group Maskapai",
  },
  salin: {},
})

export const Route = createFileRoute("/$port/rates/loading")({
  staticData: { title: "Loading" },
  validateSearch: cariInduk,
  component: Halaman,
})

function Halaman() {
  const { induk } = Route.useSearch()
  return (
    <HalamanTarifInduk cfg={KONFIG} from={Route.fullPath} indukId={induk} />
  )
}
