import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import type { KonteksTarif } from "@/components/form-tarif-port"
import {
  nilaiAwal,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import {
  HalamanTarifInduk,
  type Induk,
  type KonfigTarifInduk,
} from "@/components/halaman-tarif-induk"
import { TabelKota } from "@/components/tabel-kota"
import { apiSemua } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { cariInduk } from "@/lib/cari"
import { ANGKA } from "@/lib/form"

type MaskapaiVendor = components["schemas"]["rate_maskapai_vendor"]

const ISIAN: IsianMaster[] = [
  { jenis: "angka", nama: "harga_pokok_dok", label: "Harga Pokok Dok." },
  { jenis: "angka", nama: "harga_pokok_void", label: "Harga Pokok Void" },
]

async function maskapaiBeliDariVendor(portId: number) {
  const [maskapai, group] = await Promise.all([
    apiSemua<Induk>("/maskapai", { port_id: portId, sort: "kode" }),
    apiSemua<{ id: number }>("/group-maskapai", { beli_dari_vendor: true }),
  ])
  const boleh = new Set(group.map((g) => g.id))
  return maskapai.filter((m) => boleh.has(m.group_maskapai_id as number))
}

const KONFIG: KonfigTarifInduk = {
  slug: "rate-maskapai-vendor",
  menu: "RT.OUT.MASKAPAI_VENDOR",
  judul: "Maskapai Vendor",
  induk: {
    kolom: "maskapai_id",
    slug: "maskapai",
    judul: "Maskapai",
    perPort: true,
    ambil: maskapaiBeliDariVendor,
    kosong:
      "Belum ada maskapai port ini yang group-nya Beli dari Vendor. Atur di Master Data Group Maskapai.",
  },
  saringan: [
    { param: "asal", kolom: "kota_asal_id", slug: "kota", judul: "Kota Asal" },
    {
      param: "vendor",
      kolom: "vendor_id",
      slug: "vendor",
      judul: "Vendor",
      perPort: true,
    },
  ],
  salin: {},
  skema: skemaDari(ISIAN).extend({
    port_id: z.number(),
    kota_asal_id: z.number(),
    vendor_id: z.number(),
    maskapai_id: z.number(),
    kota: z.array(z.object({ kota_id: z.number(), harga_pokok: ANGKA })),
  }),
  nilai: (r, portId, indukId) => ({
    ...nilaiAwal(ISIAN, r as never, portId),
    port_id: portId,
    maskapai_id: indukId,
    kota: ((r as MaskapaiVendor | null)?.kota ?? []).map((k) => ({
      kota_id: k.kota_id,
      harga_pokok: k.harga_pokok,
    })),
  }),
  Isi: IsiMaskapaiVendor,
}

export const Route = createFileRoute("/$port/rates/maskapai-vendor")({
  staticData: { title: "Maskapai Vendor" },
  validateSearch: cariInduk,
  component: Halaman,
})

function Halaman() {
  const { induk, ...pilihan } = Route.useSearch()
  return (
    <HalamanTarifInduk
      cfg={KONFIG}
      from={Route.fullPath}
      indukId={induk}
      pilihan={pilihan}
    />
  )
}

function IsiMaskapaiVendor({ form, bisaSimpan, bidang }: KonteksTarif) {
  return (
    <div className="flex flex-col gap-6">
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-3 text-sm font-medium">Harga SMU</legend>
        {bidang(ISIAN)}
      </fieldset>
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">SMU per Kg (Tipe 1)</h3>
        <TabelKota
          form={form}
          nama="kota"
          kolom={[{ nama: "harga_pokok", label: "H.Pokok" }]}
          kosong="Belum ada harga pokok SMU per kota tujuan."
          bisaSimpan={bisaSimpan}
        />
      </section>
    </div>
  )
}
