import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigPenagihan, PIHAK_PENAGIHAN } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_penagihan", "tgl_penagihan"]
const KONFIG = konfigPenagihan(
  "FN.TAGIH_PIUTANG.WH_OUTGOING",
  "Penagihan Piutang Warehouse Outgoing",
  "PIUTANG_WH_OUTGOING",
  PIHAK_PENAGIHAN.KONSUMEN
)

export const Route = createFileRoute("/$port/finance/penagihan-wh-outgoing")({
  staticData: { title: "Penagihan Piutang Warehouse Outgoing" },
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
