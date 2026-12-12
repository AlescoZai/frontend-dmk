import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  ISIAN_ALAMAT,
  ISIAN_KONTAK,
  LabelFK,
  StatusAktif,
  strip,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { cariMaster } from "@/lib/cari"
import type { components } from "@/lib/api-schema"

type Port = components["schemas"]["port"]
const kolom = kolomUntuk<Port>()
const KATEGORI = [
  { value: "CENTER", label: "Port Center" },
  { value: "AGENT", label: "Port Agent" },
]
const labelPort = (p: Record<string, unknown>) => `${p.inisial} — ${p.nama}`

const URUT = ["kode", "inisial", "nama"]

const KONFIG: KonfigMaster<Port> = {
  slug: "port",
  menu: "MD.PORT",
  judul: "Port",
  nama: "Port",
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("inisial", { header: "Inisial" }),
    kolom.accessor("kategori", {
      header: "Kategori",
      cell: (c) => KATEGORI.find((k) => k.value === c.getValue())?.label,
    }),
    kolom.accessor("head_office_id", {
      header: "Head Office",
      cell: (c) => (
        <LabelFK
          slug="port"
          id={c.getValue()}
          label={(p) => String(p.inisial)}
        />
      ),
    }),
    kolom.accessor("nama", { header: "Nama" }),
    kolom.accessor("kota", {
      header: "Kota",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("telp", {
      header: "Telp",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("is_aktif", {
      header: "Sts Aktif",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, inisial, nama…",
  kolomNama: "inisial",
  isian: (p) => [
    { jenis: "kode-otomatis", nama: "kode", label: "Kode" },
    {
      jenis: "teks",
      nama: "inisial",
      label: "Inisial",
      maks: 10,
      wajib: true,
      petunjuk: "Dipakai di nomor dokumen & alamat halaman, mis. SUB01",
    },
    {
      jenis: "pilihan",
      nama: "kategori",
      label: "Kategori",
      opsi: KATEGORI,
      bawaan: "CENTER",
    },
    {
      jenis: "fk",
      nama: "head_office_id",
      label: "Head Office",
      slug: "port",
      labelFk: labelPort,
      filter: { kategori: "CENTER", id__ne: p?.id },
      wajib: !p || p.head_office_id != null,
      petunjuk:
        "Harus Port Center. Menentukan port mana yang ikut melihat data port ini",
    },
    { jenis: "teks", nama: "nama", label: "Nama", maks: 150, wajib: true },
    ...ISIAN_ALAMAT,
    ...ISIAN_KONTAK,
    {
      jenis: "pilihan",
      nama: "zona_waktu",
      label: "Zona Waktu",
      opsi: [
        { value: "Asia/Jakarta", label: "WIB" },
        { value: "Asia/Makassar", label: "WITA" },
        { value: "Asia/Jayapura", label: "WIT" },
      ],
      bawaan: "Asia/Jakarta",
    },
    { jenis: "ya-tidak", nama: "is_aktif", label: "Sts Aktif" },
  ],
}

export const Route = createFileRoute("/$port/master-data/port")({
  staticData: { title: "Port" },
  validateSearch: cariMaster(URUT),
  component: Halaman,
})

function Halaman() {
  const navigate = Route.useNavigate()
  return (
    <HalamanMaster
      cfg={KONFIG}
      cari={Route.useSearch()}
      onCari={(u) => void navigate({ search: (s) => ({ ...s, ...u }) })}
    />
  )
}
