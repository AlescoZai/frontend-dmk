import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import { KONFIG_CHECKLIST_MASKAPAI } from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_smu", "tgl_checklist"]
const KONFIG = KONFIG_CHECKLIST_MASKAPAI

export const Route = createFileRoute("/$port/finance/checklist-maskapai")({
  staticData: { title: "Checklist Maskapai" },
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
