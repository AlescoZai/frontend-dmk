import { createFileRoute } from "@tanstack/react-router"

import {
  HalamanMaster,
  LabelFK,
  StatusAktif,
  strip,
  TIPE_DEPOSIT,
  YA_TIDAK,
  type KonfigMaster,
} from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import type { components } from "@/lib/api-schema"
import { cariMaster } from "@/lib/cari"

type Maskapai = components["schemas"]["maskapai"]
const kolom = kolomUntuk<Maskapai>()
const URUT = ["kode", "nama"]

const KONFIG: KonfigMaster<Maskapai> = {
  slug: "maskapai",
  menu: "MD.MASKAPAI",
  judul: "Maskapai Penerbangan",
  nama: "Maskapai",
  perPort: true,
  kolom: kolom.columns([
    kolom.accessor("kode", { header: "Kode" }),
    kolom.accessor("nama", { header: "Nama Maskapai" }),
    kolom.accessor("group_maskapai_id", {
      id: "tipe_deposit",
      header: "Tipe Deposit",
      cell: (c) => (
        <LabelFK
          slug="group-maskapai"
          id={c.getValue()}
          label={(g) =>
            TIPE_DEPOSIT.find((t) => t.value === g.tipe_deposit)?.label ?? "—"
          }
        />
      ),
    }),
    kolom.accessor("tampilan_report", {
      header: "Tampilan Report",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("format_smu", {
      header: "Format SMU",
      cell: (c) => strip(c.getValue()),
    }),
    kolom.accessor("group_maskapai_id", {
      id: "beli_dari_vendor",
      header: "Beli dari Vendor",
      cell: (c) => (
        <LabelFK
          slug="group-maskapai"
          id={c.getValue()}
          label={(g) => YA_TIDAK(g.beli_dari_vendor)}
        />
      ),
    }),
    kolom.accessor("is_aktif", {
      header: "Status",
      cell: (c) => <StatusAktif aktif={c.getValue()} />,
    }),
  ]),
  urut: URUT,
  urutBawaan: "kode",
  placeholderCari: "Cari kode, nama maskapai…",
  kolomNama: "nama",
  isian: () => [],
}

export const Route = createFileRoute("/$port/master-data/maskapai/")({
  staticData: { title: "Maskapai Penerbangan" },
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
      onBuka={(m) =>
        void navigate({
          to: "/$port/master-data/maskapai/$id",
          params: { port, id: m === "baru" ? "baru" : String(m.id) },
        })
      }
    />
  )
}
