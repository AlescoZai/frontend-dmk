import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  LabelFK,
  StatusAktif,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { cariMaster } from "@/lib/cari"
import type { components } from "@/lib/api-schema"

type Area = components["schemas"]["area"]
const kolom = kolomUntuk<Area>()
const labelKota = (k: Record<string, unknown>) => `${k.kode} — ${k.nama}`

const URUT = ["kode", "nama"]

const KONFIG: KonfigMaster<Area> = {
  slug: "area",
  menu: "MD.AREA",
  judul: "Area",
  nama: "Area",
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Nama Area" }),
    kolom.accessor("kota_id", {
      header: "Kota",
      cell: (c) => <LabelFK slug="kota" id={c.getValue()} label={labelKota} />,
    }),
    kolom.accessor("is_aktif", {
      header: "Status",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, nama area…",
  kolomNama: "nama",
  isian: () => [
    { jenis: "teks", nama: "kode", label: "Kode", maks: 20, wajib: true },
    { jenis: "teks", nama: "nama", label: "Nama Area", maks: 150, wajib: true },
    {
      jenis: "fk",
      nama: "kota_id",
      label: "Kota",
      slug: "kota",
      labelFk: labelKota,
      wajib: true,
      petunjuk: "Kota rute tempat area ini berada",
    },
    { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
  ],
}

export const Route = createFileRoute("/$port/master-data/area")({
  staticData: { title: "Area" },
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
