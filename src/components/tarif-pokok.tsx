import { z } from "zod"

import type { KonteksTarif, Nilai } from "@/components/form-tarif-port"
import {
  nilaiAwal,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import type { KonfigTarifInduk } from "@/components/halaman-tarif-induk"
import { TabelIsian } from "@/components/tabel-isian"
import { ANGKA, unik } from "@/lib/form"

const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const KELOMPOK: { judul: string; isian: IsianMaster[] }[] = [
  {
    judul: "General Cargo",
    isian: [
      { jenis: "angka", nama: "general_per_kg", label: "Harga Pokok per Kg" },
    ],
  },
  {
    judul: "Heavy Cargo",
    isian: [
      { jenis: "angka", nama: "heavy_per_kg", label: "Harga Pokok per Kg" },
    ],
  },
]
const SEMUA_ISIAN = KELOMPOK.flatMap((k) => k.isian)

export function konfigTarifPokok(o: {
  slug: string
  menu: string
  judul: string
  induk: KonfigTarifInduk["induk"]
  salin?: KonfigTarifInduk["salin"]
}): KonfigTarifInduk {
  return {
    ...o,
    skema: skemaDari(SEMUA_ISIAN).extend({
      port_id: z.number(),
      [o.induk.kolom]: z.number(),
      specific: z
        .array(
          z.object({
            jenis_specific_cargo_id: z.number({
              error: "Pilih jenis specific cargo",
            }),
            harga_pokok_per_kg: ANGKA,
          })
        )
        .superRefine(
          unik("jenis_specific_cargo_id", "Jenis sudah ada di baris lain")
        ),
    }),
    nilai: (r, portId, indukId) => ({
      ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
      port_id: portId,
      [o.induk.kolom]: indukId,
      specific: ((r?.specific as Nilai[] | undefined) ?? []).map((s) => ({
        jenis_specific_cargo_id: s.jenis_specific_cargo_id,
        harga_pokok_per_kg: s.harga_pokok_per_kg,
      })),
    }),
    Isi: IsiPokok,
  }
}

function IsiPokok({ form, bisaSimpan, bidang }: KonteksTarif) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-2">
        {KELOMPOK.map((k) => (
          <fieldset key={k.judul} className="grid gap-4">
            <legend className="mb-3 text-sm font-medium">{k.judul}</legend>
            {bidang(k.isian)}
          </fieldset>
        ))}
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Specific Cargo</h3>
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
              nama: "harga_pokok_per_kg",
              label: "Hrg Pokok per Kg",
              jenis: "angka",
              lebar: "10rem",
            },
          ]}
          baru={{ jenis_specific_cargo_id: null, harga_pokok_per_kg: "0" }}
          kosong="Belum ada harga pokok specific cargo."
          bisaSimpan={bisaSimpan}
        />
      </section>
    </div>
  )
}
