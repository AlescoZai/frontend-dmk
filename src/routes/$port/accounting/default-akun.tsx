import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import {
  KONFIG_DEFAULT_AKUN,
  KONFIG_DEFAULT_KAS_BANK,
} from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["kode_setting", "jenis", "urutan"]

export const Route = createFileRoute("/$port/accounting/default-akun")({
  staticData: { title: "Default Akun" },
  validateSearch: cariMaster(URUT),
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  const cari = Route.useSearch()
  const onCari = (u: Partial<typeof cari>) =>
    void navigate({ search: (s) => ({ ...s, ...u }) })
  return (
    <div className="flex flex-col gap-10">
      <HalamanTransaksi cfg={KONFIG_DEFAULT_AKUN} cari={cari} onCari={onCari} />
      <HalamanTransaksi
        cfg={KONFIG_DEFAULT_KAS_BANK}
        cari={cari}
        onCari={onCari}
      />
    </div>
  )
}
