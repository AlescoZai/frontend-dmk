import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  StatusAktif,
  strip,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import type { components } from "@/lib/api-schema"
import { cariMaster } from "@/lib/cari"

type Konsumen = components["schemas"]["konsumen"]
const kolom = kolomUntuk<Konsumen>()
const URUT = ["kode", "nama", "nama_tagihan"]

const KONFIG: KonfigMaster<Konsumen> = {
  slug: "konsumen",
  menu: "MD.KONSUMEN",
  judul: "Konsumen",
  nama: "Konsumen",
  perPort: true,
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Nama Konsumen" }),
    kolom.accessor("nama_tagihan", {
      header: "Nama Tagihan",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("kota", {
      header: "Kota",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("no_hp1", {
      header: "No. HP",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("email", {
      header: "Email",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("is_aktif", {
      header: "Status",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, nama, kota…",
  kolomNama: "nama",
  isian: () => [],
}

export const Route = createFileRoute("/$port/master-data/konsumen/")({
  staticData: { title: "Konsumen" },
  validateSearch: cariMaster(URUT),
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  const { port } = Route.useParams()
  return (
    <HalamanMaster
      cfg={KONFIG}
      cari={Route.useSearch()}
      onCari={(u) => void navigate({ search: (s) => ({ ...s, ...u }) })}
      onBuka={(k) =>
        void navigate({
          to: "/$port/master-data/konsumen/$id",
          params: { port, id: k === "baru" ? "baru" : String(k.id) },
        })
      }
    />
  )
}
