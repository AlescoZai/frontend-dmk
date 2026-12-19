import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigPenagihan, PIHAK_PENAGIHAN } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_penagihan", "tgl_penagihan"]
const KONFIG = konfigPenagihan(
  "FN.TAGIH_HUTANG.LOADING",
  "Penagihan Loading",
  "HUTANG_LOADING",
  PIHAK_PENAGIHAN.VENDOR_RA
)

export const Route = createFileRoute("/$port/finance/penagihan-loading")({
  staticData: { title: "Penagihan Loading" },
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
