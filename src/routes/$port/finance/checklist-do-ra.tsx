import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigChecklistDo } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_smu", "tgl_checklist"]
const KONFIG = konfigChecklistDo(
  "FN.DEPOSIT.CHECKLIST_DO_RA",
  "Checklist DO RA",
  "RA"
)

export const Route = createFileRoute("/$port/finance/checklist-do-ra")({
  staticData: { title: "Checklist DO RA" },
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
