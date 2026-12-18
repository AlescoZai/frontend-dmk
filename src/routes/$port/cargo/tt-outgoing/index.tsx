import { createFileRoute } from "@tanstack/react-router"

import { ComboboxFK } from "@/components/combobox-fk"
import { DaftarDokumen, SaringMaskapai, STS_BAYAR } from "@/components/dokumen"
import { LabelFK, strip } from "@/components/halaman-master"
import { StatusBadge } from "@/components/status-badge"
import { kolomUntuk } from "@/components/tabel-data"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { cariDokumen } from "@/lib/cari"
import { formatTanggal, formatWaktu } from "@/lib/format"

type TT = components["schemas"]["tt_outgoing"]
const kolom = kolomUntuk<TT>()
const kodeNama = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

export const Route = createFileRoute("/$port/cargo/tt-outgoing/")({
  staticData: { title: "Tanda Terima Outgoing" },
  validateSearch: cariDokumen,
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  const { port } = Route.useParams()
  const { me } = Route.useRouteContext()
  const p = me.port_akses.find((x) => x.inisial === port)!
  const cari = Route.useSearch()
  const onCari = (u: Partial<typeof cari>) =>
    void navigate({ search: (s) => ({ ...s, ...u }) })

  return (
    <DaftarDokumen<TT>
      judul="Tanda Terima Outgoing"
      nama="TT Outgoing"
      menu="CG.OUT.TT"
      slug="tt-outgoing"
      kolomTanggal="tgl_outgoing"
      cari={cari}
      onCari={onCari}
      params={{ maskapai_id: cari.maskapai, konsumen_id: cari.konsumen }}
      saringan={
        <>
          <SaringMaskapai
            nilai={cari.maskapai}
            portId={p.id}
            onUbah={(maskapai) => onCari({ maskapai, page: undefined })}
          />
          <div className="w-full sm:w-56">
            <ComboboxFK<{ id: number; kode: string; nama: string }>
              id="saring-konsumen"
              slug="konsumen"
              nilai={cari.konsumen ?? null}
              onUbah={(id) =>
                onCari({ konsumen: id ?? undefined, page: undefined })
              }
              label={kodeNama}
              filter={{ port_id: p.id }}
              placeholder="Semua konsumen"
            />
          </div>
        </>
      }
      onBuka={(r) =>
        void navigate({
          to: "/$port/cargo/tt-outgoing/$id",
          params: { port, id: r === "baru" ? "baru" : String(r.id) },
        })
      }
      kolom={kolom.columns([
        kolom.accessor("no_tt", { header: "No TT" }),
        kolom.accessor("tgl_outgoing", {
          header: "Tgl TT",
          cell: (c) => formatTanggal(c.getValue()),
        }),
        kolom.accessor("no_smu", { header: "No. SMU" }),
        kolom.accessor("maskapai_id", {
          header: "Maskapai Penerbangan",
          cell: (c) => (
            <LabelFK slug="maskapai" id={c.getValue()} label={kodeNama} />
          ),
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
        kolom.accessor("pengirim_nama", {
          header: "Pengirim",
          cell: (c) => strip(c.getValue()),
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
        kolom.accessor("vendor_id", {
          header: "Vendor",
          cell: (c) => (
            <LabelFK slug="vendor" id={c.getValue()} label={kodeNama} />
          ),
        }),
        kolom.accessor("is_void", {
          header: "Status Void",
          cell: (c) => (c.getValue() ? <StatusBadge status="VOID" /> : "—"),
        }),
        kolom.accessor("tgl_void", {
          header: "Tgl Void",
          cell: (c) => formatTanggal(c.getValue()) || "—",
        }),
        kolom.accessor("created_at", {
          header: "Tgl Simpan",
          cell: (c) => formatWaktu(c.getValue(), p.zona_waktu),
        }),
      ])}
    />
  )
}
