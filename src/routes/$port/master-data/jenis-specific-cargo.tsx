import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  StatusAktif,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { cariMaster } from "@/lib/cari"
import type { components } from "@/lib/api-schema"

type JenisSpecificCargo = components["schemas"]["jenis_specific_cargo"]
const kolom = kolomUntuk<JenisSpecificCargo>()

const URUT = ["kode", "nama"]

const KONFIG: KonfigMaster<JenisSpecificCargo> = {
  slug: "jenis-specific-cargo",
  menu: "MD.JENIS_SPECIFIC_CARGO",
  judul: "Jenis Specific Cargo",
  nama: "Jenis Specific Cargo",
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Jenis Specific Cargo" }),
    kolom.accessor("is_aktif", {
      header: "Status",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, jenis…",
  kolomNama: "nama",
  isian: () => [
    { jenis: "kode-otomatis", nama: "kode", label: "Kode" },
    {
      jenis: "teks",
      nama: "nama",
      label: "Jenis Specific Cargo",
      maks: 255,
      wajib: true,
    },
    { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
  ],
}

export const Route = createFileRoute("/$port/master-data/jenis-specific-cargo")(
  {
    staticData: { title: "Jenis Specific Cargo" },
    validateSearch: cariMaster(URUT),
    component: Halaman,
  }
)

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
