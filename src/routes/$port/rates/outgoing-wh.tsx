import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import { DaftarRincian } from "@/components/daftar-rincian"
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
import { ANGKA, PERSEN, unik } from "@/lib/form"

type OutgoingWh = components["schemas"]["rate_outgoing_wh"]

const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const PORT: IsianMaster = {
  jenis: "port-aktif",
  nama: "port_id",
  label: "Port Center",
}
const KELOMPOK: { judul: string; isian: IsianMaster[] }[] = [
  {
    judul: "Harga Pokok Warehouse / Jasa Terkait (Jaster)",
    isian: [
      { jenis: "angka", nama: "pokok_biaya_admin", label: "Biaya Admin" },
      { jenis: "angka", nama: "pokok_per_kg", label: "Biaya per Kg" },
    ],
  },
  {
    judul: "Harga Pokok Void",
    isian: [
      { jenis: "angka", nama: "pokok_void_dokumen", label: "Void Dokumen" },
      { jenis: "angka", nama: "pokok_void_per_kg", label: "Void per Kg" },
    ],
  },
  {
    judul: "Harga Pokok PJKP2U/AP",
    isian: [
      { jenis: "angka", nama: "pokok_pjkp2u_per_kg", label: "Biaya per Kg" },
    ],
  },
  {
    judul: "Harga Jual Umum",
    isian: [
      {
        jenis: "angka",
        nama: "jual_umum_per_kg",
        label: "Biaya Warehouse per Kg",
        petunjuk: "Hanya untuk perhitungan Surcharge WH",
      },
    ],
  },
]
const SEMUA_ISIAN = [PORT, ...KELOMPOK.flatMap((k) => k.isian)]

const BAGIAN = [
  { kunci: "rates", judul: "Rates", galat: SEMUA_ISIAN.map((i) => i.nama) },
  { kunci: "khusus", judul: "Harga Jual Khusus", galat: ["jual_khusus"] },
  { kunci: "surcharge", judul: "Surcharge", galat: ["surcharge"] },
  {
    kunci: "hpokok",
    judul: "Handling Charge Pokok",
    galat: ["handling_pokok"],
  },
  { kunci: "hjual", judul: "Handling Charge Jual", galat: ["handling_jual"] },
]

const GROUP = {
  nama: "group_maskapai_id",
  label: "Group Maskapai",
  jenis: "fk",
  slug: "group-maskapai",
  labelFk: labelKode,
} as const

const KONFIG: KonfigTarif = {
  slug: "rate-outgoing-wh",
  menu: "RT.OUT.WAREHOUSE",
  judul: "Outgoing Warehouse",
  keterangan: "Harga pokok dan harga jual warehouse outgoing",
  skema: skemaDari(SEMUA_ISIAN).extend({
    surcharge: z
      .array(
        z.object({
          jenis_specific_cargo_id: z.number({
            error: "Pilih jenis specific cargo",
          }),
          surcharge_persen: PERSEN,
        })
      )
      .superRefine(
        unik("jenis_specific_cargo_id", "Jenis sudah ada di baris lain")
      ),
    handling_pokok: z
      .array(
        z.object({
          group_maskapai_id: z.number({ error: "Pilih group maskapai" }),
          handling_per_kg: ANGKA,
        })
      )
      .superRefine(unik("group_maskapai_id", "Group sudah ada di baris lain")),
    handling_jual: z.array(
      z.object({
        id: z.number().optional(),
        maskapai_id: z.number(),
        biaya_umum: ANGKA,
        kota: z
          .array(
            z.object({
              kota_id: z.number({ error: "Pilih kota tujuan" }),
              handling_per_kg: ANGKA,
            })
          )
          .superRefine(unik("kota_id", "Kota sudah ada di baris lain")),
      })
    ),
    jual_khusus: z.array(
      z.object({
        id: z.number().optional(),
        konsumen_id: z.number(),
        biaya_wh_per_kg: ANGKA,
        admin: z
          .array(
            z.object({
              group_maskapai_id: z.number({ error: "Pilih group maskapai" }),
              biaya_admin: ANGKA,
            })
          )
          .superRefine(
            unik("group_maskapai_id", "Group sudah ada di baris lain")
          ),
      })
    ),
  }),
  nilai: (r, portId) => {
    const o = r as OutgoingWh | null
    return {
      ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
      surcharge: (o?.surcharge ?? []).map((s) => ({
        jenis_specific_cargo_id: s.jenis_specific_cargo_id,
        surcharge_persen: s.surcharge_persen,
      })),
      handling_pokok: (o?.handling_pokok ?? []).map((h) => ({
        group_maskapai_id: h.group_maskapai_id,
        handling_per_kg: h.handling_per_kg,
      })),
      handling_jual: (o?.handling_jual ?? []).map((h) => ({
        id: h.id,
        maskapai_id: h.maskapai_id,
        biaya_umum: h.biaya_umum,
        kota: (h.kota ?? []).map((k) => ({
          kota_id: k.kota_id,
          handling_per_kg: k.handling_per_kg,
        })),
      })),
      jual_khusus: (o?.jual_khusus ?? []).map((j) => ({
        id: j.id,
        konsumen_id: j.konsumen_id,
        biaya_wh_per_kg: j.biaya_wh_per_kg,
        admin: (j.admin ?? []).map((a) => ({
          group_maskapai_id: a.group_maskapai_id,
          biaya_admin: a.biaya_admin,
        })),
      })),
    }
  },
  Isi: IsiOutgoing,
}

export const Route = createFileRoute("/$port/rates/outgoing-wh")({
  staticData: { title: "Outgoing Warehouse" },
  component: Halaman,
})

function Halaman() {
  return <HalamanTarifPort cfg={KONFIG} />
}

function IsiOutgoing({ form, bisaSimpan, portId, bidang }: KonteksTarif) {
  const lipat = useLipatan(
    BAGIAN.map((b) => b.kunci),
    ["rates"]
  )
  const galat = form.formState.errors as Record<string, unknown>
  const formBebas = form as never

  const isi: Record<string, React.ReactNode> = {
    rates: (
      <div className="flex flex-col gap-6">
        <div className="grid gap-4 md:grid-cols-2">{bidang([PORT])}</div>
        {KELOMPOK.map((k) => (
          <fieldset key={k.judul} className="grid gap-4 md:grid-cols-2">
            <legend className="mb-3 text-sm font-medium">{k.judul}</legend>
            {bidang(k.isian)}
          </fieldset>
        ))}
      </div>
    ),
    khusus: (
      <DaftarRincian
        form={form}
        nama="jual_khusus"
        kunci="konsumen_id"
        slug="konsumen"
        labelFk={labelKode}
        filter={{ port_id: portId }}
        labelTambah="Tambah konsumen"
        baru={(id) => ({ konsumen_id: id, biaya_wh_per_kg: "0", admin: [] })}
        kosong="Belum ada konsumen dengan harga jual khusus."
        bisaSimpan={bisaSimpan}
        rincian={(jalur) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {bidang([
                {
                  jenis: "angka",
                  nama: `${jalur}.biaya_wh_per_kg`,
                  label: "Biaya WH per Kg",
                },
              ])}
            </div>
            <div className="flex flex-col gap-2">
              <h4 className="text-sm font-medium">
                Biaya Admin per Group Maskapai
              </h4>
              <TabelIsian
                form={formBebas}
                nama={`${jalur}.admin`}
                kolom={[
                  GROUP,
                  {
                    nama: "biaya_admin",
                    label: "WH Admin",
                    jenis: "angka",
                    lebar: "10rem",
                  },
                ]}
                baru={{ group_maskapai_id: null, biaya_admin: "0" }}
                kosong="Belum ada biaya admin per group maskapai."
                bisaSimpan={bisaSimpan}
              />
            </div>
          </>
        )}
      />
    ),
    surcharge: (
      <TabelIsian
        form={formBebas}
        nama="surcharge"
        kolom={[
          {
            nama: "jenis_specific_cargo_id",
            label: "Jenis Specific Cargo",
            jenis: "fk",
            slug: "jenis-specific-cargo",
            labelFk: labelKode,
          },
          {
            nama: "surcharge_persen",
            label: "Surcharge (%)",
            jenis: "angka",
            lebar: "8rem",
          },
        ]}
        baru={{ jenis_specific_cargo_id: null, surcharge_persen: "0" }}
        kosong="Belum ada surcharge specific cargo."
        bisaSimpan={bisaSimpan}
      />
    ),
    hpokok: (
      <TabelIsian
        form={formBebas}
        nama="handling_pokok"
        kolom={[
          GROUP,
          {
            nama: "handling_per_kg",
            label: "Handling Charge per Kg",
            jenis: "angka",
            lebar: "10rem",
          },
        ]}
        baru={{ group_maskapai_id: null, handling_per_kg: "0" }}
        kosong="Belum ada maskapai yang dikenakan biaya handling charge."
        bisaSimpan={bisaSimpan}
      />
    ),
    hjual: (
      <DaftarRincian
        form={form}
        nama="handling_jual"
        kunci="maskapai_id"
        slug="maskapai"
        labelFk={labelKode}
        filter={{ port_id: portId }}
        labelTambah="Tambah maskapai"
        baru={(id) => ({ maskapai_id: id, biaya_umum: "0", kota: [] })}
        kosong="Belum ada maskapai dengan handling charge jual."
        bisaSimpan={bisaSimpan}
        rincian={(jalur) => (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {bidang([
                {
                  jenis: "angka",
                  nama: `${jalur}.biaya_umum`,
                  label: "Biaya Handling Charge Umum (Rp)",
                },
              ])}
            </div>
            <div className="flex flex-col gap-2">
              <h4 className="text-sm font-medium">Khusus per Kota</h4>
              <TabelIsian
                form={formBebas}
                nama={`${jalur}.kota`}
                kolom={[
                  {
                    nama: "kota_id",
                    label: "Kota Tujuan",
                    jenis: "fk",
                    slug: "kota",
                    labelFk: labelKode,
                  },
                  {
                    nama: "handling_per_kg",
                    label: "Handling Charge per Kg",
                    jenis: "angka",
                    lebar: "10rem",
                  },
                ]}
                baru={{ kota_id: null, handling_per_kg: "0" }}
                kosong="Belum ada handling charge khusus per kota — semua kota memakai biaya umum."
                bisaSimpan={bisaSimpan}
              />
            </div>
          </>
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
          judul={b.judul}
          terbuka={lipat.terbuka(b.kunci)}
          onUbah={(v) => lipat.ubah(b.kunci, v)}
          galat={b.galat.some((n) => galat[n])}
        >
          {isi[b.kunci]}
        </BagianLipat>
      ))}
    </div>
  )
}
