import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  StatusAktif,
  strip,
  YA_TIDAK,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { cariMaster } from "@/lib/cari"
import type { components } from "@/lib/api-schema"

type GroupMaskapai = components["schemas"]["group_maskapai"]
const kolom = kolomUntuk<GroupMaskapai>()
const TIPE_DEPOSIT = [
  { value: "TANPA_DEPOSIT", label: "Tanpa Deposit" },
  { value: "DEPOSIT_CHECKLIST", label: "Deposit Checklist" },
  { value: "DEPOSIT_PENAGIHAN", label: "Deposit Penagihan" },
]

const URUT = ["kode", "nama"]

const KONFIG: KonfigMaster<GroupMaskapai> = {
  slug: "group-maskapai",
  menu: "MD.GROUP_MASKAPAI",
  judul: "Group Maskapai",
  nama: "Group Maskapai",
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Nama" }),
    kolom.accessor("format_smu", {
      header: "Format SMU",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("tipe_deposit", {
      header: "Tipe Deposit",
      cell: (c) =>
        TIPE_DEPOSIT.find((t) => t.value === c.getValue())?.label ?? "—",
    }),
    kolom.accessor("beli_dari_vendor", {
      header: "Beli dari Vendor",
      cell: (c) => YA_TIDAK(c.getValue()),
    }),
    kolom.accessor("ada_biaya_loading", {
      header: "Ada Biaya Loading",
      cell: (c) => YA_TIDAK(c.getValue()),
    }),
    kolom.accessor("divisor_berat_volume", {
      header: "Perhitungan Berat Volume",
      cell: (c) => c.getValue()?.toLocaleString("id-ID"),
    }),
    kolom.accessor("is_aktif", {
      header: "Status",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, nama group…",
  kolomNama: "nama",
  isian: () => [
    { jenis: "kode-otomatis", nama: "kode", label: "Kode" },
    {
      jenis: "teks",
      nama: "nama",
      label: "Nama Group",
      maks: 150,
      wajib: true,
    },
    {
      jenis: "teks",
      nama: "format_smu",
      label: "Format SMU",
      maks: 50,
      petunjuk:
        "Gunakan garis bawah (_) untuk digit yang diketik, mis. 990 ____ ____",
    },
    {
      jenis: "pilihan",
      nama: "tipe_deposit",
      label: "Tipe Deposit",
      opsi: TIPE_DEPOSIT,
      bawaan: "TANPA_DEPOSIT",
    },
    {
      jenis: "ya-tidak",
      nama: "beli_dari_vendor",
      label: "Beli dari Vendor",
      bawaan: false,
    },
    {
      jenis: "ya-tidak",
      nama: "ada_biaya_loading",
      label: "Ada Biaya Loading",
      bawaan: false,
    },
    {
      jenis: "pilihan",
      nama: "divisor_berat_volume",
      label: "Perhitungan Berat Volume",
      opsi: [
        { value: 5000, label: "5.000" },
        { value: 6000, label: "6.000" },
      ],
      bawaan: 6000,
      wajib: true,
    },
    { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
  ],
}

export const Route = createFileRoute("/$port/master-data/group-maskapai")({
  staticData: { title: "Group Maskapai" },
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
