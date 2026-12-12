import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  StatusAktif,
  strip,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { cariMaster } from "@/lib/cari"
import type { components } from "@/lib/api-schema"

type Kota = components["schemas"]["kota"]
const kolom = kolomUntuk<Kota>()

const URUT = ["kode", "nama"]

const KONFIG: KonfigMaster<Kota> = {
  slug: "kota",
  menu: "MD.KOTA",
  judul: "Kota",
  nama: "Kota",
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Nama Kota" }),
    kolom.accessor("mail_to", {
      header: "Mail To",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("is_aktif", {
      header: "Status",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, nama kota…",
  kolomNama: "nama",
  isian: () => [
    {
      jenis: "teks",
      nama: "kode",
      label: "Kode",
      maks: 10,
      wajib: true,
      petunjuk: "Kode rute, mis. AAP1",
    },
    { jenis: "teks", nama: "nama", label: "Nama", maks: 150, wajib: true },
    { jenis: "teks-panjang", nama: "mail_to", label: "Mail To" },
    { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
  ],
}

export const Route = createFileRoute("/$port/master-data/kota")({
  staticData: { title: "Kota" },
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
