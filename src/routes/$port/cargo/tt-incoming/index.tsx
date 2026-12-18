import { createFileRoute } from "@tanstack/react-router"

import { DaftarDokumen, STS_BAYAR } from "@/components/dokumen"
import { LabelFK, strip } from "@/components/halaman-master"
import { StatusBadge } from "@/components/status-badge"
import { kolomUntuk } from "@/components/tabel-data"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { cariDokumen } from "@/lib/cari"
import { formatTanggal, formatWaktu } from "@/lib/format"

type TT = components["schemas"]["tt_incoming"]
const kolom = kolomUntuk<TT>()
const kodeNama = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

export const Route = createFileRoute("/$port/cargo/tt-incoming/")({
  staticData: { title: "Tanda Terima Incoming" },
  validateSearch: cariDokumen,
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  const { port } = Route.useParams()
  const { me } = Route.useRouteContext()
  const zona = me.port_akses.find((x) => x.inisial === port)!.zona_waktu
  return (
    <DaftarDokumen<TT>
      judul="Tanda Terima Incoming"
      nama="TT Incoming"
      menu="CG.IN.TT"
      slug="tt-incoming"
      kolomTanggal="tgl_incoming"
      cari={Route.useSearch()}
      onCari={(u) => void navigate({ search: (s) => ({ ...s, ...u }) })}
      onBuka={(r) =>
        void navigate({
          to: "/$port/cargo/tt-incoming/$id",
          params: { port, id: r === "baru" ? "baru" : String(r.id) },
        })
      }
      kolom={kolom.columns([
        kolom.accessor("no_tt", { header: "No Penerimaan" }),
        kolom.accessor("tgl_incoming", {
          header: "Tgl Penerimaan",
          cell: (c) => formatTanggal(c.getValue()),
        }),
        kolom.accessor("konsumen_id", {
          header: "Konsumen",
          cell: (c) =>
            c.getValue() == null ? (
              "UMUM"
            ) : (
              <LabelFK slug="konsumen" id={c.getValue()} label={kodeNama} />
            ),
        }),
        kolom.accessor("penerima_nama", {
          header: "Penerima",
          cell: (c) => strip(c.getValue()),
        }),
        kolom.accessor("penerima_alamat", {
          header: "Alamat",
          cell: (c) => strip(c.getValue()),
        }),
        kolom.accessor("jenis_cargo", {
          header: "Jenis Cargo",
          cell: (c) => strip(c.getValue()),
        }),
        kolom.accessor("jenis_specific_cargo_id", {
          header: "Specific Cargo",
          cell: (c) => (
            <LabelFK
              slug="jenis-specific-cargo"
              id={c.getValue()}
              label={kodeNama}
            />
          ),
        }),
        kolom.accessor("grand_total", {
          header: () => <div className="text-right">Jml Biaya</div>,
          cell: (c) => (
            <div className="text-right tabular-nums">
              {formatAngka(c.getValue())}
            </div>
          ),
        }),
        kolom.accessor("sts_pembayaran", {
          header: "Sts Pembayaran",
          cell: (c) => <StatusBadge status={STS_BAYAR[c.getValue()]} />,
        }),
        kolom.accessor("is_void", {
          header: "Status Void",
          cell: (c) => (c.getValue() ? <StatusBadge status="VOID" /> : "—"),
        }),
        kolom.accessor("created_at", {
          header: "Tgl Simpan",
          cell: (c) => formatWaktu(c.getValue(), zona),
        }),
      ])}
    />
  )
}
