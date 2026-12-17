import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import {
  HalamanTarifPort,
  type KonfigTarif,
  type KonteksTarif,
} from "@/components/form-tarif-port"
import {
  nilaiAwal,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import { TabelIsian } from "@/components/tabel-isian"
import type { components } from "@/lib/api-schema"
import { ANGKA, unik } from "@/lib/form"

type RaJual = components["schemas"]["rate_ra_jual"]

const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const ISIAN_GENERAL: IsianMaster[] = [
  { jenis: "port-aktif", nama: "port_id", label: "Port Center" },
  { jenis: "angka", nama: "general_per_kg", label: "Harga Jual per Kg" },
]
const ISIAN_HEAVY: IsianMaster[] = [
  {
    jenis: "angka",
    nama: "heavy_batas_kg",
    label: "Untuk berat barang yang melebihi (Kg)",
    desimal: 3,
  },
  { jenis: "angka", nama: "heavy_per_kg", label: "Harga Jual per Kg" },
]
const SEMUA_ISIAN = [...ISIAN_GENERAL, ...ISIAN_HEAVY]

const KONFIG: KonfigTarif = {
  slug: "rate-ra-jual",
  menu: "RT.OUT.RA_JUAL",
  judul: "RA Jual",
  keterangan: "Harga jual Regulated Agent per kg",
  skema: skemaDari(SEMUA_ISIAN).extend({
    specific: z
      .array(
        z.object({
          jenis_specific_cargo_id: z.number({
            error: "Pilih jenis specific cargo",
          }),
          harga_jual_per_kg: ANGKA,
        })
      )
      .superRefine(
        unik("jenis_specific_cargo_id", "Jenis sudah ada di baris lain")
      ),
  }),
  nilai: (r, portId) => ({
    ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
    specific: ((r as RaJual | null)?.specific ?? []).map((s) => ({
      jenis_specific_cargo_id: s.jenis_specific_cargo_id,
      harga_jual_per_kg: s.harga_jual_per_kg,
    })),
  }),
  Isi: IsiRaJual,
}

export const Route = createFileRoute("/$port/rates/ra-jual")({
  staticData: { title: "RA Jual" },
  component: Halaman,
})

function Halaman() {
  return <HalamanTarifPort cfg={KONFIG} />
}

function Bagian({
  judul,
  children,
}: {
  judul: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-medium">{judul}</h2>
      {children}
    </section>
  )
}

function IsiRaJual({ form, bisaSimpan, bidang }: KonteksTarif) {
  return (
    <div className="flex flex-col gap-6">
      <Bagian judul="General Cargo">
        <div className="grid gap-4 md:grid-cols-2">{bidang(ISIAN_GENERAL)}</div>
      </Bagian>
      <Bagian judul="Heavy Cargo">
        <div className="grid gap-4 md:grid-cols-2">{bidang(ISIAN_HEAVY)}</div>
      </Bagian>
      <Bagian judul="Specific Cargo">
        <TabelIsian
          form={form as never}
          nama="specific"
          kolom={[
            {
              nama: "jenis_specific_cargo_id",
              label: "Jenis Specific Cargo",
              jenis: "fk",
              slug: "jenis-specific-cargo",
              labelFk: labelKode,
            },
            {
              nama: "harga_jual_per_kg",
              label: "Hrg Jual per Kg",
              jenis: "angka",
              lebar: "10rem",
            },
          ]}
          baru={{ jenis_specific_cargo_id: null, harga_jual_per_kg: "0" }}
          kosong="Belum ada harga jual specific cargo."
          bisaSimpan={bisaSimpan}
        />
      </Bagian>
    </div>
  )
}
