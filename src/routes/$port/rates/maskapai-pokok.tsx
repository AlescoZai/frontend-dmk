import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { get } from "react-hook-form"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import { DaftarRincian } from "@/components/daftar-rincian"
import type { KonteksTarif } from "@/components/form-tarif-port"
import {
  nilaiAwal,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import {
  HalamanTarifInduk,
  type KonfigTarifInduk,
} from "@/components/halaman-tarif-induk"
import { TabelIsian } from "@/components/tabel-isian"
import { TabelKota } from "@/components/tabel-kota"
import type { components } from "@/lib/api-schema"
import { cariInduk } from "@/lib/cari"
import { ANGKA } from "@/lib/form"

type MaskapaiPokok = components["schemas"]["rate_maskapai_pokok"]

const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const KELOMPOK: { judul: string; isian: IsianMaster[] }[] = [
  {
    judul: "Harga SMU",
    isian: [
      { jenis: "angka", nama: "harga_pokok_dok", label: "Harga Pokok Dok." },
      {
        jenis: "angka",
        nama: "potongan_persen",
        label: "Potongan dari Maskapai (%)",
        persen: true,
      },
      {
        jenis: "angka",
        nama: "ppn_smu_persen",
        label: "PPN SMU (%)",
        persen: true,
      },
      {
        jenis: "angka",
        nama: "ppn_komisi_persen",
        label: "PPN Komisi (%)",
        persen: true,
      },
      {
        jenis: "angka",
        nama: "pph_komisi_persen",
        label: "PPH Komisi (%)",
        persen: true,
      },
      { jenis: "angka", nama: "harga_pokok_void", label: "Harga Pokok Void" },
      {
        jenis: "pilihan",
        nama: "ppn_smu_mode",
        label: "PPN SMU",
        opsi: [
          { value: "TANPA_PPN", label: "Tanpa PPN" },
          { value: "TANPA_BIAYA_DOKUMEN", label: "Tanpa Biaya Dokumen" },
          { value: "TERMASUK_BIAYA_DOKUMEN", label: "Termasuk Biaya Dokumen" },
        ],
        bawaan: "TANPA_PPN",
      },
    ],
  },
  {
    judul: "Fuel Surcharge",
    isian: [
      {
        jenis: "angka",
        nama: "fs_berat_minim_kg",
        label: "Berat Minim (Kg)",
        desimal: 3,
      },
      {
        jenis: "angka",
        nama: "fs_tarif_berat_minim",
        label: "Tarif Berat Minim",
      },
      {
        jenis: "angka",
        nama: "fs_tarif_diatas_per_kg",
        label: "Tarif di atas Berat Minim per Kg",
      },
    ],
  },
  {
    judul: "Dangerous Goods",
    isian: [
      { jenis: "angka", nama: "dg_tarif_per_smu", label: "Tarif per SMU" },
    ],
  },
]
const SEMUA_ISIAN = KELOMPOK.flatMap((k) => k.isian)

const JENIS_CHARGE = ["CHC", "THC", "MY"] as const
const PERHITUNGAN_BERAT = [
  { value: "TIDAK_ADA", label: "Tidak Ada" },
  { value: "BERAT_VOLUME", label: "Berat Volume (Seperti TT)" },
  { value: "BERAT_ACTUAL", label: "Berat Actual (Gross Weight)" },
]

const BAGIAN = [
  { kunci: "smu", judul: "SMU", galat: SEMUA_ISIAN.map((i) => i.nama) },
  { kunci: "kota", judul: "SMU per Kg (Tipe 1)", galat: ["kota"] },
  { kunci: "premi", judul: "Premi", galat: ["premi"] },
  { kunci: "chc", judul: "Cargo Handling Charge", galat: ["charge.0"] },
  { kunci: "thc", judul: "Transit Handling Charge", galat: ["charge.1"] },
  {
    kunci: "surcharge",
    judul: "Surcharge Specific Cargo",
    galat: ["surcharge"],
  },
  { kunci: "my", judul: "MY", galat: ["charge.2"] },
]

const KONFIG: KonfigTarifInduk = {
  slug: "rate-maskapai-pokok",
  menu: "RT.OUT.MASKAPAI_POKOK",
  judul: "Maskapai Pokok",
  induk: {
    kolom: "group_maskapai_id",
    slug: "group-maskapai",
    judul: "Group Maskapai",
  },
  skema: skemaDari(SEMUA_ISIAN).extend({
    port_id: z.number(),
    group_maskapai_id: z.number(),
    kota: z.array(
      z.object({
        id: z.number().optional(),
        kota_id: z.number(),
        harga_pokok: ANGKA,
      })
    ),
    premi: z.array(
      z.object({
        id: z.number().optional(),
        range_min: ANGKA,
        range_max: ANGKA,
        biaya: ANGKA,
      })
    ),
    charge: z.array(
      z.object({
        id: z.number().optional(),
        jenis: z.enum(JENIS_CHARGE),
        perhitungan_berat: z.enum([
          "TIDAK_ADA",
          "BERAT_VOLUME",
          "BERAT_ACTUAL",
        ]),
        biaya_outgoing: ANGKA,
        biaya_incoming: ANGKA,
        ada_ppn_smu: z.boolean(),
        kota: z.array(z.object({ kota_id: z.number() })),
      })
    ),
    surcharge: z.array(
      z.object({
        id: z.number().optional(),
        jenis_specific_cargo_id: z.number(),
        kota: z.array(
          z.object({
            kota_id: z.number(),
            harga_minim: ANGKA,
            harga_normal: ANGKA,
          })
        ),
      })
    ),
  }),
  nilai: (r, portId, indukId) => {
    const o = r as MaskapaiPokok | null
    return {
      ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
      port_id: portId,
      group_maskapai_id: indukId,
      kota: (o?.kota ?? []).map((k) => ({
        id: k.id,
        kota_id: k.kota_id,
        harga_pokok: k.harga_pokok,
      })),
      premi: (o?.premi ?? []).map((p) => ({
        id: p.id,
        range_min: p.range_min,
        range_max: p.range_max,
        biaya: p.biaya,
      })),
      charge: JENIS_CHARGE.map((jenis) => {
        const c = o?.charge?.find((x) => x.jenis === jenis)
        return {
          id: c?.id,
          jenis,
          perhitungan_berat: c?.perhitungan_berat ?? "TIDAK_ADA",
          biaya_outgoing: c?.biaya_outgoing ?? "0",
          biaya_incoming: c?.biaya_incoming ?? "0",
          ada_ppn_smu: c?.ada_ppn_smu ?? false,
          kota: (c?.kota ?? []).map((k) => ({ kota_id: k.kota_id })),
        }
      }),
      surcharge: (o?.surcharge ?? []).map((s) => ({
        id: s.id,
        jenis_specific_cargo_id: s.jenis_specific_cargo_id,
        kota: (s.kota ?? []).map((k) => ({
          kota_id: k.kota_id,
          harga_minim: k.harga_minim,
          harga_normal: k.harga_normal,
        })),
      })),
    }
  },
  Isi: IsiMaskapaiPokok,
}

export const Route = createFileRoute("/$port/rates/maskapai-pokok")({
  staticData: { title: "Maskapai Pokok" },
  validateSearch: cariInduk,
  component: Halaman,
})

function Halaman() {
  const { induk } = Route.useSearch()
  return (
    <HalamanTarifInduk cfg={KONFIG} from={Route.fullPath} indukId={induk} />
  )
}

function IsiMaskapaiPokok({ form, bisaSimpan, bidang }: KonteksTarif) {
  const lipat = useLipatan(
    BAGIAN.map((b) => b.kunci),
    ["smu"]
  )
  const errors = form.formState.errors

  const isiCharge = (idx: number) => {
    const jalur = `charge.${idx}`
    const jenis = JENIS_CHARGE[idx]
    const isian: IsianMaster[] = [
      {
        jenis: "pilihan",
        nama: `${jalur}.perhitungan_berat`,
        label: "Perhitungan Berat",
        opsi: PERHITUNGAN_BERAT,
        bawaan: "TIDAK_ADA",
      },
      {
        jenis: "angka",
        nama: `${jalur}.biaya_outgoing`,
        label: "Biaya Outgoing (Rp)",
      },
      jenis === "CHC"
        ? {
            jenis: "angka",
            nama: `${jalur}.biaya_incoming`,
            label: "Biaya Incoming (Rp)",
          }
        : { jenis: "ya-tidak", nama: `${jalur}.ada_ppn_smu`, label: "PPN SMU" },
    ]
    return (
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 md:grid-cols-2">{bidang(isian)}</div>
        {jenis !== "MY" && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Kota yang dikenakan</h3>
            <TabelKota
              form={form}
              nama={`${jalur}.kota`}
              kolom={[]}
              judulKota="Kota Tujuan"
              kosong="Belum ada kota yang dikenakan."
              bisaSimpan={bisaSimpan}
            />
          </div>
        )}
      </div>
    )
  }

  const isi: Record<string, React.ReactNode> = {
    smu: (
      <div className="flex flex-col gap-6">
        {KELOMPOK.map((k) => (
          <fieldset key={k.judul} className="grid gap-4 md:grid-cols-2">
            <legend className="mb-3 text-sm font-medium">{k.judul}</legend>
            {bidang(k.isian)}
          </fieldset>
        ))}
      </div>
    ),
    kota: (
      <TabelKota
        form={form}
        nama="kota"
        kolom={[{ nama: "harga_pokok", label: "H.Pokok" }]}
        kosong="Belum ada harga pokok SMU per kota tujuan."
        bisaSimpan={bisaSimpan}
      />
    ),
    premi: (
      <TabelIsian
        form={form as never}
        nama="premi"
        kolom={[
          { nama: "range_min", label: "Range Min. (Rp/Kg)", jenis: "angka" },
          { nama: "range_max", label: "Range Max. (Rp/Kg)", jenis: "angka" },
          { nama: "biaya", label: "Biaya (Rp)", jenis: "angka" },
        ]}
        baru={{ range_min: "0", range_max: "0", biaya: "0" }}
        kosong="Belum ada premi. Rentang boleh bersentuhan, tidak boleh tumpang tindih."
        bisaSimpan={bisaSimpan}
      />
    ),
    chc: isiCharge(0),
    thc: isiCharge(1),
    surcharge: (
      <DaftarRincian
        form={form}
        nama="surcharge"
        kunci="jenis_specific_cargo_id"
        slug="jenis-specific-cargo"
        labelFk={labelKode}
        labelTambah="Tambah jenis specific cargo"
        baru={(id) => ({ jenis_specific_cargo_id: id, kota: [] })}
        kosong="Belum ada surcharge specific cargo."
        bisaSimpan={bisaSimpan}
        rincian={(jalur) => (
          <TabelKota
            form={form}
            nama={`${jalur}.kota`}
            kolom={[
              { nama: "harga_minim", label: "H.Minim" },
              { nama: "harga_normal", label: "H.Normal" },
            ]}
            kosong="Belum ada tarif per kota tujuan untuk jenis ini."
            bisaSimpan={bisaSimpan}
          />
        )}
      />
    ),
    my: isiCharge(2),
  }

  return (
    <div className="flex flex-col gap-3">
      <TombolLipatSemua
        semuaTerbuka={lipat.semuaTerbuka}
        onUbah={lipat.ubahSemua}
      />
      {BAGIAN.map((b) => (
        <BagianLipat
          key={b.kunci}
          judul={b.judul}
          terbuka={lipat.terbuka(b.kunci)}
          onUbah={(v) => lipat.ubah(b.kunci, v)}
          galat={b.galat.some((n) => get(errors, n) != null)}
        >
          {isi[b.kunci]}
        </BagianLipat>
      ))}
    </div>
  )
}
