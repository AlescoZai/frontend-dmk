import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { ComboboxFK } from "@/components/combobox-fk"
import { SaringMaskapai } from "@/components/dokumen"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import {
  KotakCari,
  kolomUntuk,
  Paginasi,
  TabelData,
} from "@/components/tabel-data"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { apiDaftar } from "@/lib/api"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { cariDokumen } from "@/lib/cari"
import { useIzin } from "@/lib/izin"

type Rate = components["schemas"]["BarisRateOutgoing"]
type Kota = { id: number; kode: string; nama: string }
const MENU = "CG.OUT.LIST_RATES"
const kolom = kolomUntuk<Rate>()
const uang = (judul: string, kunci: keyof Rate & `harga_${string}`) =>
  kolom.accessor(kunci, {
    header: () => <div className="text-right">{judul}</div>,
    cell: (c) => (
      <div className="text-right tabular-nums">
        {formatAngka(c.getValue() as string)}
      </div>
    ),
  })
const KOLOM = kolom.columns([
  kolom.accessor("maskapai_nama", { header: "Maskapai" }),
  kolom.accessor("kota_asal_kode", { header: "Kota Asal" }),
  kolom.accessor("kota_tujuan_kode", { header: "Kode Kota Tujuan" }),
  kolom.accessor("range_kg_kode", {
    header: "Range Kg",
    cell: (c) => c.getValue() ?? "—",
  }),
  uang("Hrg per Kg", "harga_jual_allin"),
  uang("Hrg Min.", "harga_minimum"),
  uang("Hrg Dok.", "harga_jual_dok"),
  uang("Hrg Void", "harga_jual_void"),
])

export const Route = createFileRoute("/$port/cargo/list-rates")({
  staticData: { title: "List Rates Outgoing" },
  validateSearch: cariDokumen,
  component: Halaman,
})

function Halaman() {
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="List Rates Outgoing" />
  return <Isi />
}

function Isi() {
  const navigate = Route.useNavigate()
  const cari = Route.useSearch()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const portId = me.port_akses.find((x) => x.inisial === port)!.id
  const onCari = (u: Partial<typeof cari>) =>
    void navigate({ search: (s) => ({ ...s, ...u, page: u.page }) })
  const params = {
    page: cari.page ?? 1,
    limit: 50,
    q: cari.q,
    maskapai_id: cari.maskapai,
    kota_asal_id: cari.asal,
    kota_tujuan_id: cari.tujuan,
  }
  const daftar = useQuery({
    queryKey: ["list-rates-outgoing", params],
    queryFn: () => apiDaftar<Rate>("/list-rates-outgoing", params),
    placeholderData: keepPreviousData,
  })
  const pilihKota = (
    id: string,
    nilai: number | undefined,
    kunci: "asal" | "tujuan",
    placeholder: string
  ) => (
    <div className="w-full sm:w-48">
      <ComboboxFK<Kota>
        id={id}
        slug="kota"
        nilai={nilai ?? null}
        onUbah={(v) => onCari({ [kunci]: v ?? undefined })}
        label={(k) => `${k.kode} — ${k.nama}`}
        placeholder={placeholder}
      />
    </div>
  )

  return (
    <HalamanList
      judul="Daftar Rates Outgoing"
      filter={
        <>
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => onCari({ q: q || undefined })}
            placeholder="Cari maskapai, kota…"
          />
          <SaringMaskapai
            nilai={cari.maskapai}
            portId={portId}
            onUbah={(maskapai) => onCari({ maskapai })}
          />
          {pilihKota("saring-asal", cari.asal, "asal", "Semua kota asal")}
          {pilihKota(
            "saring-tujuan",
            cari.tujuan,
            "tujuan",
            "Semua kota tujuan"
          )}
        </>
      }
    >
      <TabelData
        kolom={KOLOM}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Tidak ada tarif</EmptyTitle>
              <EmptyDescription>
                Tarif diambil dari Rates › Maskapai Jual port yang bisa Anda
                akses.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
      />
      <Paginasi
        meta={daftar.data?.meta}
        onHalaman={(p) => onCari({ page: p > 1 ? p : undefined })}
      />
    </HalamanList>
  )
}
