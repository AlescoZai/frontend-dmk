import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigJurnal } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_jurnal", "tgl_transaksi"]
const KONFIG = konfigJurnal("AC.KAS", "Kas Masuk atau Keluar", "KAS")

export const Route = createFileRoute("/$port/accounting/kas")({
  staticData: { title: "Kas Masuk atau Keluar" },
  validateSearch: cariMaster(URUT),
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  return (
    <HalamanTransaksi
      cfg={KONFIG}
      cari={Route.useSearch()}
      onCari={(u) => void navigate({ search: (s) => ({ ...s, ...u }) })}
    />
  )
}
