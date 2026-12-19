import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { KONFIG_REKONSILIASI } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["tgl_rekonsiliasi"]
const KONFIG = KONFIG_REKONSILIASI

export const Route = createFileRoute("/$port/accounting/rekonsiliasi-bank")({
  staticData: { title: "Rekonsiliasi Bank" },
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
