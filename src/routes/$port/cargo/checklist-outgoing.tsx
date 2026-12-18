import { createFileRoute } from "@tanstack/react-router"

import { HalamanChecklist } from "@/components/halaman-checklist"
import { cariDokumen } from "@/lib/cari"

export const Route = createFileRoute("/$port/cargo/checklist-outgoing")({
  staticData: { title: "Checklist Outgoing" },
  validateSearch: cariDokumen,
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  return (
    <HalamanChecklist
      mode="outgoing"
      cari={Route.useSearch()}
      onCari={(u) => void navigate({ search: (s) => ({ ...s, ...u }) })}
    />
  )
}
