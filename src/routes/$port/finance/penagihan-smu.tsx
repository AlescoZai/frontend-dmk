import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigPenagihan, PIHAK_PENAGIHAN } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_penagihan", "tgl_penagihan"]
const KONFIG = konfigPenagihan(
  "FN.TAGIH_PIUTANG.SMU",
  "Penagihan Piutang SMU",
  "PIUTANG_SMU",
  PIHAK_PENAGIHAN.KONSUMEN
)

export const Route = createFileRoute("/$port/finance/penagihan-smu")({
  staticData: { title: "Penagihan Piutang SMU" },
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
