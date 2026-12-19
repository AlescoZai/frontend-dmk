import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigDeposit, PIHAK_PENAGIHAN } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_bukti", "tgl_deposit"]
const KONFIG = konfigDeposit(
  "FN.DEPOSIT.KONSUMEN",
  "Deposit Konsumen",
  "KONSUMEN",
  PIHAK_PENAGIHAN.KONSUMEN
)

export const Route = createFileRoute("/$port/finance/deposit-konsumen")({
  staticData: { title: "Deposit Konsumen" },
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
