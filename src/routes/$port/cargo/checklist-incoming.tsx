import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  LabelFK,
  strip,
  type KonfigMaster,
} from "@/components/halaman-master"
import { StatusBadge } from "@/components/status-badge"
import { kolomUntuk } from "@/components/tabel-data"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { cariMaster } from "@/lib/cari"
import { formatTanggal } from "@/lib/format"

type Checklist = components["schemas"]["checklist_incoming"]
const kolom = kolomUntuk<Checklist>()
const URUT = ["tanggal", "no_smu"]
const kodeNama = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const KONFIG: KonfigMaster<Checklist> = {
  slug: "checklist-incoming",
  menu: "CG.IN.CHECKLIST",
  judul: "Checklist Incoming",
  nama: "Checklist",
  perPort: true,
  kolom: kolom.columns([
    kolom.accessor("tanggal", {
      header: "Tanggal",
      cell: (c) => formatTanggal(c.getValue()),
    }),
    kolom.accessor("no_smu", { header: "No. SMU" }),
    kolom.accessor("maskapai_id", {
      header: "Maskapai",
      cell: (c) => (
        <LabelFK slug="maskapai" id={c.getValue()} label={kodeNama} />
      ),
    }),
    kolom.accessor("flight", {
      header: "Flight",
      cell: (c) => strip(c.getValue()),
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
    kolom.accessor("kota_asal_id", {
      header: "Kota",
      cell: (c) => (
        <LabelFK slug="kota" id={c.getValue()} label={(k) => String(k.kode)} />
      ),
    }),
    kolom.accessor("penerima_nama", {
      header: "Penerima",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.display({
      id: "koli",
      header: () => <div className="text-right">Jml Koli</div>,
      cell: (c) => (
        <div className="text-right tabular-nums">
          {c.row.original.jml_koli_fisik} / {c.row.original.jml_koli_manifest}
        </div>
      ),
    }),
    kolom.display({
      id: "kg",
      header: () => <div className="text-right">Jml Kg</div>,
      cell: (c) => (
        <div className="text-right tabular-nums">
          {formatAngka(c.row.original.jml_kg_fisik, 0)} /{" "}
          {formatAngka(c.row.original.jml_kg_manifest, 0)}
        </div>
      ),
    }),
    kolom.accessor("sts_tt", {
      header: "Sts TT",
      cell: (c) => (
        <StatusBadge
          status={c.getValue() === "COMPLETE" ? "Complete" : "In Progress"}
        />
      ),
    }),
  ]),
  urut: URUT,
  urutBawaan: "tanggal",
  placeholderCari: "Cari no. SMU, penerima…",
  kolomNama: "no_smu",
  kunci: (r) =>
    r.tt_incoming_id != null
      ? "Sudah dibuatkan TT Incoming — tidak bisa diubah atau dihapus."
      : undefined,
  isian: () => [
    { jenis: "port-aktif", nama: "port_id", label: "Port" },
    { jenis: "tanggal", nama: "tanggal", label: "Tgl Checklist", wajib: true },
    {
      jenis: "fk",
      nama: "maskapai_id",
      label: "Maskapai",
      wajib: true,
      slug: "maskapai",
      labelFk: kodeNama,
      perPort: true,
    },
    { jenis: "teks", nama: "no_smu", label: "No. SMU", maks: 30, wajib: true },
    { jenis: "teks", nama: "flight", label: "Flight", maks: 50 },
    {
      jenis: "fk",
      nama: "konsumen_id",
      label: "Konsumen",
      slug: "konsumen",
      labelFk: kodeNama,
      perPort: true,
      petunjuk: "Kosong = UMUM",
    },
    {
      jenis: "fk",
      nama: "kota_asal_id",
      label: "Kota Asal",
      slug: "kota",
      labelFk: kodeNama,
    },
    {
      jenis: "pilihan",
      nama: "jenis_cargo",
      label: "Jenis Cargo",
      wajib: true,
      opsi: [
        { value: "GENERAL", label: "General" },
        { value: "SPECIFIC", label: "Specific" },
      ],
      bawaan: "GENERAL",
    },
    {
      jenis: "fk",
      nama: "jenis_specific_cargo_id",
      label: "Jenis Specific Cargo",
      slug: "jenis-specific-cargo",
      labelFk: kodeNama,
      petunjuk: "Hanya untuk cargo Specific",
    },
    {
      jenis: "teks",
      nama: "penerima_nama",
      label: "Penerima",
      maks: 150,
      wajib: true,
    },
    {
      jenis: "angka",
      nama: "jml_koli_manifest",
      label: "Total Koli",
      desimal: 0,
    },
    {
      jenis: "angka",
      nama: "jml_koli_fisik",
      label: "Jml Koli Diterima",
      desimal: 0,
    },
    { jenis: "angka", nama: "jml_kg_manifest", label: "Total Kg", desimal: 3 },
    {
      jenis: "angka",
      nama: "jml_kg_fisik",
      label: "Jml Kg Diterima",
      desimal: 3,
    },
  ],
}

export const Route = createFileRoute("/$port/cargo/checklist-incoming")({
  staticData: { title: "Checklist Incoming" },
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
