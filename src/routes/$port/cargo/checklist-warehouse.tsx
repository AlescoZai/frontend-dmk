import { createFileRoute } from "@tanstack/react-router"

import { HalamanChecklist } from "@/components/halaman-checklist"
import { cariDokumen } from "@/lib/cari"

export const Route = createFileRoute("/$port/cargo/checklist-warehouse")({
  staticData: { title: "Checklist Warehouse" },
  validateSearch: cariDokumen,
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  return (
    <HalamanChecklist
      mode="warehouse"
      cari={Route.useSearch()}
      onCari={(u) => void navigate({ search: (s) => ({ ...s, ...u }) })}
    />
  )
}
