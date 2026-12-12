import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  LabelFK,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { cariMaster } from "@/lib/cari"

type DoorKirim = components["schemas"]["rate_door_kirim"]
const kolom = kolomUntuk<DoorKirim>()
const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`
const uang = (v: string) => (
  <span className="block text-right tabular-nums">{formatAngka(v)}</span>
)

const KONFIG: KonfigMaster<DoorKirim> = {
  slug: "rate-door-kirim",
  menu: "RT.DOOR.KIRIM",
  judul: "Kirim ke Door",
  nama: "Tarif",
  perPort: true,
  idDari: (r) => `${r.port_id},${r.kota_id},${r.area_id}`,
  kolom: kolom.columns([
    kolom.accessor("kota_id", {
      header: "Kota Tujuan",
      cell: (c) => <LabelFK slug="kota" id={c.getValue()} label={labelKode} />,
    }),
    kolom.accessor("area_id", {
      header: "Area",
      cell: (c) => <LabelFK slug="area" id={c.getValue()} label={labelKode} />,
    }),
    kolom.accessor("harga_pokok", {
      header: "Harga Pokok",
      cell: (c) => uang(c.getValue()),
    }),
    kolom.accessor("harga_jual", {
      header: "Harga Jual",
      cell: (c) => uang(c.getValue()),
    }),
  ]),
  urut: [],
  urutBawaan: "kota_id",
  isian: (rekam) => [
    { jenis: "port-aktif", nama: "port_id", label: "Port Center" },
    {
      jenis: "fk",
      nama: "kota_id",
      label: "Kota Tujuan",
      slug: "kota",
      labelFk: labelKode,
      wajib: true,
      nonaktif: rekam !== null,
    },
    {
      jenis: "fk",
      nama: "area_id",
      label: "Area",
      slug: "area",
      labelFk: labelKode,
      filterDari: { kota_id: "kota_id" },
      wajib: true,
      nonaktif: rekam !== null,
      petunjuk: "Daftar area mengikuti kota tujuan yang dipilih",
    },
    {
      jenis: "angka",
      nama: "harga_pokok",
      label: "Harga Pokok (Rp)",
      wajib: true,
    },
    {
      jenis: "angka",
      nama: "harga_jual",
      label: "Harga Jual (Rp)",
      wajib: true,
    },
  ],
}

export const Route = createFileRoute("/$port/rates/door-kirim")({
  staticData: { title: "Kirim ke Door" },
  validateSearch: cariMaster([]),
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
