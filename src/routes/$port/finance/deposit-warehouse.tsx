import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigDeposit } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_bukti", "tgl_deposit"]
const KONFIG = konfigDeposit(
  "FN.DEPOSIT.WAREHOUSE",
  "Deposit Warehouse",
  "WAREHOUSE",
  null
)

export const Route = createFileRoute("/$port/finance/deposit-warehouse")({
  staticData: { title: "Deposit Warehouse" },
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
