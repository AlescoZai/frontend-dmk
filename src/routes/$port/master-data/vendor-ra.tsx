import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  ISIAN_ALAMAT,
  ISIAN_KONTAK,
  StatusAktif,
  strip,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { cariMaster } from "@/lib/cari"
import type { components } from "@/lib/api-schema"

type VendorRA = components["schemas"]["vendor_ra"]
const kolom = kolomUntuk<VendorRA>()

const URUT = ["kode", "nama"]

const KONFIG: KonfigMaster<VendorRA> = {
  slug: "vendor-ra",
  menu: "MD.VENDOR_RA",
  judul: "Vendor RA",
  nama: "Vendor RA",
  perPort: true,
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Nama" }),
    kolom.accessor("alamat", {
      header: "Alamat",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("kota", {
      header: "Kota",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("telp", {
      header: "Telp",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("email", {
      header: "E-mail",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("fax", { header: "Fax", cell: (c) => strip(c.getValue()) }),
    kolom.accessor("kontak_person", {
      header: "Kontak Person",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("no_hp1", {
      header: "HP 1",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("no_hp2", {
      header: "HP 2",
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
  isian: () => [
    { jenis: "kode-otomatis", nama: "kode", label: "Kode" },
    { jenis: "port-aktif", nama: "port_id", label: "Port Center" },
    { jenis: "teks", nama: "nama", label: "Nama", maks: 150, wajib: true },
    ...ISIAN_ALAMAT,
    ...ISIAN_KONTAK,
    { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
  ],
}

export const Route = createFileRoute("/$port/master-data/vendor-ra")({
  staticData: { title: "Vendor RA" },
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
