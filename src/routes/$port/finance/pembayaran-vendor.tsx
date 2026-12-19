import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import {
  konfigPembayaran,
  PIHAK_PENAGIHAN,
} from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_pembayaran", "tgl_pembayaran"]
const KONFIG = konfigPembayaran(
  "FN.BAYAR_HUTANG.VENDOR",
  "Pembayaran Vendor",
  "HUTANG",
  PIHAK_PENAGIHAN.VENDOR
)

export const Route = createFileRoute("/$port/finance/pembayaran-vendor")({
  staticData: { title: "Pembayaran Vendor" },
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
