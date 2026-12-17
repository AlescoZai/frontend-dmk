import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { get, useWatch, type UseFormReturn } from "react-hook-form"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import { DaftarRincian } from "@/components/daftar-rincian"
import {
  MemuatTarif,
  type KonteksTarif,
  type Nilai,
} from "@/components/form-tarif-port"
import {
  nilaiAwal,
  PPN_SMU_MODE,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import {
  HalamanTarifInduk,
  type KonfigTarifInduk,
} from "@/components/halaman-tarif-induk"
import { GagalMuat } from "@/components/tabel-data"
import { TabelKota } from "@/components/tabel-kota"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatAngka } from "@/lib/angka"
import { api } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { cariInduk } from "@/lib/cari"
import { ANGKA } from "@/lib/form"

type MaskapaiJual = components["schemas"]["rate_maskapai_jual"]
type Maskapai = components["schemas"]["maskapai"]
type Segmen = { range_kg_id: number | null; kelas: string | null }

const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const KELOMPOK: { judul: string; isian: IsianMaster[] }[] = [
  {
    judul: "Harga SMU",
    isian: [
      { jenis: "angka", nama: "harga_pokok_dok", label: "Harga Pokok Dok." },
      { jenis: "angka", nama: "harga_jual_dok", label: "Harga Jual Dok." },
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
      { jenis: "angka", nama: "harga_jual_void", label: "Harga Jual Void" },
      {
        jenis: "pilihan",
        nama: "ppn_smu_mode",
        label: "PPN Harga Pokok SMU",
        opsi: PPN_SMU_MODE,
        bawaan: "TANPA_PPN",
      },
    ],
  },
  {
    judul: "Fuel Surcharge — Harga Pokok",
    isian: [
      {
        jenis: "angka",
        nama: "fs_pokok_tarif_minim",
        label: "Tarif Berat Minim",
      },
      {
        jenis: "angka",
        nama: "fs_pokok_tarif_diatas",
        label: "Tarif di atas Berat Minim per Kg",
      },
    ],
  },
  {
    judul: "Fuel Surcharge — Harga Jual",
    isian: [
      {
        jenis: "angka",
        nama: "fs_jual_tarif_minim",
        label: "Tarif Berat Minim",
      },
      {
        jenis: "angka",
        nama: "fs_jual_tarif_diatas",
        label: "Tarif di atas Berat Minim per Kg",
      },
    ],
  },
]
const SEMUA_ISIAN = KELOMPOK.flatMap((k) => k.isian)

const KOLOM_KOTA = [
  { nama: "harga_pokok", label: "H.Pokok" },
  { nama: "harga_jual_allin", label: "H.Jual All-In" },
  { nama: "harga_minimum", label: "H.Minimum" },
]
const KOLOM_SURCHARGE = [
  { nama: "harga_pokok_minim", label: "H.Pokok Minim" },
  { nama: "harga_pokok_normal", label: "H.Pokok Normal" },
  { nama: "harga_jual_minim", label: "H.Jual Minim" },
  { nama: "harga_jual_normal", label: "H.Jual Normal" },
]

const BAGIAN = [
  { kunci: "smu", galat: SEMUA_ISIAN.map((i) => i.nama) },
  { kunci: "kota", galat: ["kota"] },
  { kunci: "surcharge", galat: ["surcharge"] },
]

type GrupSurcharge = { jenis_specific_cargo_id: number; kota: Nilai[] }

const KONFIG: KonfigTarifInduk = {
  slug: "rate-maskapai-jual",
  menu: "RT.OUT.MASKAPAI_JUAL",
  judul: "Maskapai Jual",
  induk: {
    kolom: "maskapai_id",
    slug: "maskapai",
    judul: "Maskapai",
    perPort: true,
    keterangan: (i) =>
      Number(i.tipe_hitung_smu_per_kg) > 1
        ? `Tipe ${i.tipe_hitung_smu_per_kg}`
        : undefined,
  },
  saringan: [
    { param: "asal", kolom: "kota_asal_id", slug: "kota", judul: "Kota Asal" },
  ],
  salin: {
    syarat: "Tipe",
    cocok: (s, t) => s.tipe_hitung_smu_per_kg === t.tipe_hitung_smu_per_kg,
    sesuaikan: async (nilai, sumber, tujuan) => {
      const tipe = Number(tujuan.tipe_hitung_smu_per_kg)
      const peta = new Map<number, number>()
      if (tipe === 2) {
        const [a, b] = await Promise.all(
          [sumber.id, tujuan.id].map((id) =>
            api<Maskapai>(`/maskapai/${id}?include=children`)
          )
        )
        const keTujuan = new Map((b.range_kg ?? []).map((r) => [r.kode, r.id]))
        for (const r of a.range_kg ?? []) {
          const id = keTujuan.get(r.kode)
          if (id != null) peta.set(r.id, id)
        }
      }
      const kota = nilai.kota as Segmen[]
      const hasil = kota.flatMap((k) => {
        if (tipe === 2) {
          const id =
            k.kelas == null && k.range_kg_id != null
              ? peta.get(k.range_kg_id)
              : undefined
          return id != null ? [{ ...k, range_kg_id: id }] : []
        }
        const sah =
          k.range_kg_id == null &&
          (tipe === 3 ? k.kelas != null : k.kelas == null)
        return sah ? [k] : []
      })
      return {
        nilai: { ...nilai, kota: hasil },
        dilewati: kota.length - hasil.length,
      }
    },
  },
  skema: skemaDari(SEMUA_ISIAN).extend({
    port_id: z.number(),
    kota_asal_id: z.number(),
    maskapai_id: z.number(),
    kota: z.array(
      z.object({
        id: z.number().optional(),
        kota_id: z.number(),
        range_kg_id: z.number().nullable(),
        kelas: z.string().nullable(),
        harga_pokok: ANGKA,
        harga_jual_allin: ANGKA,
        harga_minimum: ANGKA,
      })
    ),
    surcharge: z.array(
      z.object({
        jenis_specific_cargo_id: z.number(),
        kota: z.array(
          z.object({
            id: z.number().optional(),
            kota_id: z.number(),
            harga_pokok_minim: ANGKA,
            harga_pokok_normal: ANGKA,
            harga_jual_minim: ANGKA,
            harga_jual_normal: ANGKA,
          })
        ),
      })
    ),
  }),
  nilai: (r, portId, indukId) => {
    const o = r as MaskapaiJual | null
    const surcharge: GrupSurcharge[] = []
    for (const s of o?.surcharge ?? []) {
      let grup = surcharge.find(
        (g) => g.jenis_specific_cargo_id === s.jenis_specific_cargo_id
      )
      if (!grup) {
        grup = { jenis_specific_cargo_id: s.jenis_specific_cargo_id, kota: [] }
        surcharge.push(grup)
      }
      grup.kota.push({
        id: s.id,
        kota_id: s.kota_id,
        harga_pokok_minim: s.harga_pokok_minim,
        harga_pokok_normal: s.harga_pokok_normal,
        harga_jual_minim: s.harga_jual_minim,
        harga_jual_normal: s.harga_jual_normal,
      })
    }
    return {
      ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
      port_id: portId,
      maskapai_id: indukId,
      kota: (o?.kota ?? []).map((k) => ({
        id: k.id,
        kota_id: k.kota_id,
        range_kg_id: k.range_kg_id ?? null,
        kelas: k.kelas ?? null,
        harga_pokok: k.harga_pokok,
        harga_jual_allin: k.harga_jual_allin,
        harga_minimum: k.harga_minimum,
      })),
      surcharge,
    }
  },
  kirim: (d) => ({
    ...d,
    surcharge: (d.surcharge as GrupSurcharge[]).flatMap((s) =>
      s.kota.map((k) => ({
        ...k,
        jenis_specific_cargo_id: s.jenis_specific_cargo_id,
      }))
    ),
  }),
  Isi: IsiMaskapaiJual,
}

export const Route = createFileRoute("/$port/rates/maskapai-jual")({
  staticData: { title: "Maskapai Jual" },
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

function IsiMaskapaiJual({ form, bisaSimpan, bidang, induk }: KonteksTarif) {
  const lipat = useLipatan(
    BAGIAN.map((b) => b.kunci),
    ["smu"]
  )
  const errors = form.formState.errors
  const tipe = Number(induk?.tipe_hitung_smu_per_kg ?? 1)
  const judul: Record<string, string> = {
    smu: "SMU",
    kota: `SMU per Kg (Tipe ${tipe})`,
    surcharge: "Surcharge Specific Cargo",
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
      <SmuPerKg
        form={form}
        bisaSimpan={bisaSimpan}
        tipe={tipe}
        maskapaiId={Number(induk?.id)}
      />
    ),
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
            kolom={KOLOM_SURCHARGE}
            kosong="Belum ada tarif per kota tujuan untuk jenis ini. Jenis tanpa kota tidak ikut tersimpan."
            bisaSimpan={bisaSimpan}
          />
        )}
      />
    ),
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
          judul={judul[b.kunci]}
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

const kunciSegmen = (s: Segmen) => `${s.range_kg_id ?? "-"}|${s.kelas ?? "-"}`

function SmuPerKg({
  form,
  bisaSimpan,
  tipe,
  maskapaiId,
}: {
  form: UseFormReturn<Nilai>
  bisaSimpan: boolean
  tipe: number
  maskapaiId: number
}) {
  const maskapai = useQuery({
    queryKey: ["maskapai", "detail", String(maskapaiId)],
    queryFn: () => api<Maskapai>(`/maskapai/${maskapaiId}?include=children`),
    enabled: tipe === 2,
  })
  const baris = (useWatch({ control: form.control, name: "kota" }) ??
    []) as Segmen[]
  const [pilih, setPilih] = React.useState<string>()

  if (tipe === 2 && maskapai.status === "pending") return <MemuatTarif />
  if (tipe === 2 && maskapai.status === "error") {
    return <GagalMuat onCobaLagi={() => void maskapai.refetch()} />
  }

  const harap: { label: string; segmen: Segmen }[] =
    tipe === 2
      ? (maskapai.data?.range_kg ?? []).map((r) => ({
          label: `${r.kode} (${formatAngka(r.range_awal_kg, 0)}–${formatAngka(r.range_akhir_kg, 0)} kg)`,
          segmen: { range_kg_id: r.id, kelas: null },
        }))
      : tipe === 3
        ? ["A", "B"].map((k) => ({
            label: `Kelas ${k}`,
            segmen: { range_kg_id: null, kelas: k },
          }))
        : [{ label: "Tipe 1", segmen: { range_kg_id: null, kelas: null } }]
  const dikenal = new Set(harap.map((h) => kunciSegmen(h.segmen)))
  const lain = [
    ...new Map(
      baris
        .map((b) => ({
          range_kg_id: b.range_kg_id ?? null,
          kelas: b.kelas ?? null,
        }))
        .filter((s) => !dikenal.has(kunciSegmen(s)))
        .map((s) => [kunciSegmen(s), s])
    ).values(),
  ].map((s) => ({
    label: `Tidak sesuai Tipe (${s.range_kg_id != null ? `range #${s.range_kg_id}` : s.kelas != null ? `kelas ${s.kelas}` : "Tipe 1"})`,
    segmen: s,
  }))
  const semua = [...harap, ...lain]
  const aktif = semua.some((s) => kunciSegmen(s.segmen) === pilih)
    ? pilih
    : semua[0] && kunciSegmen(semua[0].segmen)

  const tabel = (segmen: Segmen) => (
    <TabelKota
      form={form}
      nama="kota"
      kolom={KOLOM_KOTA}
      segmen={segmen}
      kosong="Belum ada harga SMU per kota tujuan."
      bisaSimpan={bisaSimpan}
    />
  )

  return (
    <div className="flex flex-col gap-3">
      {tipe === 2 && harap.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Maskapai ini Tipe 2 tetapi belum punya Range Kg. Isi Range Kg di
          Master Data Maskapai dulu.
        </p>
      )}
      {tipe === 1 && lain.length === 0 ? (
        tabel(harap[0].segmen)
      ) : semua.length > 0 ? (
        <Tabs value={aktif} onValueChange={(v) => setPilih(String(v))}>
          <TabsList className="h-auto flex-wrap">
            {semua.map((s) => (
              <TabsTrigger
                key={kunciSegmen(s.segmen)}
                value={kunciSegmen(s.segmen)}
              >
                {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {semua.map((s) => (
            <TabsContent
              key={kunciSegmen(s.segmen)}
              value={kunciSegmen(s.segmen)}
              className="pt-3"
            >
              {tabel(s.segmen)}
            </TabsContent>
          ))}
        </Tabs>
      ) : null}
    </div>
  )
}
