import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { konfigChecklistDo } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_smu", "tgl_checklist"]
const KONFIG = konfigChecklistDo(
  "FN.DEPOSIT.CHECKLIST_DO_IN",
  "Checklist DO Incoming",
  "INCOMING"
)

export const Route = createFileRoute("/$port/finance/checklist-do-incoming")({
  staticData: { title: "Checklist DO Incoming" },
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
