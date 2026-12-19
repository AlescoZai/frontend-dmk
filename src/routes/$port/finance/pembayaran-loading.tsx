import { createFileRoute } from "@tanstack/react-router"

import { HalamanTransaksi } from "@/components/halaman-transaksi"
import {
  konfigPembayaran,
  PIHAK_PENAGIHAN,
} from "@/components/konfig-transaksi"
import { cariMaster } from "@/lib/cari"

const URUT = ["no_pembayaran", "tgl_pembayaran"]
const KONFIG = konfigPembayaran(
  "FN.BAYAR_HUTANG.LOADING",
  "Pembayaran Loading",
  "HUTANG",
  PIHAK_PENAGIHAN.VENDOR_RA
)

export const Route = createFileRoute("/$port/finance/pembayaran-loading")({
  staticData: { title: "Pembayaran Loading" },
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
