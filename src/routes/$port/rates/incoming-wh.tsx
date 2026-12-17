import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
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

type IncomingWh = components["schemas"]["rate_incoming_wh"]

const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const PORT: IsianMaster = {
  jenis: "port-aktif",
  nama: "port_id",
  label: "Port Center",
}
const KELOMPOK: { judul: string; isian: IsianMaster[] }[] = [
  {
    judul: "Harga Pokok",
    isian: [
      {
        jenis: "angka",
        nama: "pokok_biaya_admin",
        label: "Biaya Admin Warehouse",
      },
      {
        jenis: "angka",
        nama: "pokok_per_kg",
        label: "Biaya Warehouse per Kg",
      },
      {
        jenis: "angka",
        nama: "pokok_biaya_print_smu",
        label: "Biaya Print SMU",
      },
      {
        jenis: "ya-tidak",
        nama: "pakai_deposit",
        label: "Pakai Deposit",
        bawaan: false,
      },
    ],
  },
  {
    judul: "Harga Pokok PJKP2U/AP",
    isian: [
      { jenis: "angka", nama: "pokok_pjkp2u_per_kg", label: "Biaya per Kg" },
    ],
  },
  {
    judul: "Harga Jual",
    isian: [
      {
        jenis: "angka",
        nama: "jual_biaya_admin",
        label: "Biaya Admin Warehouse",
      },
      { jenis: "angka", nama: "jual_per_kg", label: "Biaya Warehouse per Kg" },
      {
        jenis: "angka",
        nama: "jual_tarif_berat_minim",
        label: "Tarif Berat Minim (Rp)",
        petunjuk:
          "Jika diisi, Biaya Admin Warehouse tidak dihitung untuk total berat ≤ 10 Kg",
      },
    ],
  },
]
const SEMUA_ISIAN = [PORT, ...KELOMPOK.flatMap((k) => k.isian)]

const BAGIAN = [
  { kunci: "rates", judul: "Rates", galat: SEMUA_ISIAN.map((i) => i.nama) },
  { kunci: "surcharge", judul: "Surcharge", galat: ["surcharge"] },
  { kunci: "handling", judul: "Handling Charge", galat: ["handling"] },
]

const KONFIG: KonfigTarif = {
  slug: "rate-incoming-wh",
  menu: "RT.IN.WAREHOUSE",
  judul: "Incoming Warehouse",
  keterangan: "Harga pokok dan harga jual warehouse incoming",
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
    handling: z
      .array(
        z.object({
          group_maskapai_id: z.number({ error: "Pilih group maskapai" }),
          handling_per_kg: ANGKA,
        })
      )
      .superRefine(unik("group_maskapai_id", "Group sudah ada di baris lain")),
  }),
  nilai: (r, portId) => {
    const o = r as IncomingWh | null
    return {
      ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
      surcharge: (o?.surcharge ?? []).map((s) => ({
        jenis_specific_cargo_id: s.jenis_specific_cargo_id,
        surcharge_persen: s.surcharge_persen,
      })),
      handling: (o?.handling ?? []).map((h) => ({
        group_maskapai_id: h.group_maskapai_id,
        handling_per_kg: h.handling_per_kg,
      })),
    }
  },
  Isi: IsiIncoming,
}

export const Route = createFileRoute("/$port/rates/incoming-wh")({
  staticData: { title: "Incoming Warehouse" },
  component: Halaman,
})

function Halaman() {
  return <HalamanTarifPort cfg={KONFIG} />
}

function IsiIncoming({ form, bisaSimpan, bidang }: KonteksTarif) {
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
    handling: (
      <TabelIsian
        form={formBebas}
        nama="handling"
        kolom={[
          {
            nama: "group_maskapai_id",
            label: "Group Maskapai",
            jenis: "fk",
            slug: "group-maskapai",
            labelFk: labelKode,
          },
          {
            nama: "handling_per_kg",
            label: "Handling Charge per Kg",
            jenis: "angka",
            lebar: "10rem",
          },
        ]}
        baru={{ group_maskapai_id: null, handling_per_kg: "0" }}
        kosong="Belum ada handling charge per group maskapai."
        bisaSimpan={bisaSimpan}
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
