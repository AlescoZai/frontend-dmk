import { z } from "zod"

import {
  ANGKA,
  PERSEN,
  PESAN_TELEPON,
  emailValid,
  teleponValid,
} from "@/lib/form"
import { tanggalOpsional, teksOpsional } from "@/lib/format"

const wajib = (label: string, maks: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(maks, `Maksimal ${maks} karakter`)
const ADA = z
  .string()
  .nullable()
  .refine((v) => v !== null, "Wajib diisi")
  .transform((v) => v ?? "0")
// Data sensitif pengirim/penerima wajib diisi (permintaan bos).
const emailWajib = z
  .string()
  .trim()
  .min(1, "Email wajib diisi")
  .max(100, "Maksimal 100 karakter")
  .refine(emailValid, "Format email tidak valid")
const teleponWajib = (label: string, maks: number) =>
  wajib(label, maks).refine(teleponValid, PESAN_TELEPON)
const teleponOpsional = (maks: number) =>
  teksOpsional(maks).refine(
    (v) => !v || teleponValid(v),
    PESAN_TELEPON
  )

export const SKEMA_TTO = z
  .object({
    updated_at: z.string().nullable(),
    tgl_outgoing: tanggalOpsional,
    konsumen_id: z.number().nullable(),
    maskapai_id: z.number({ error: "Maskapai wajib dipilih" }),
    no_smu: wajib("No. SMU", 30),
    flight: teksOpsional(50),
    beli_dari_vendor: z.boolean(),
    vendor_id: z.number().nullable(),
    jenis_cargo: z.enum(["GENERAL", "SPECIFIC"]),
    jenis_specific_cargo_id: z.number().nullable(),
    layanan_pengiriman: wajib("Layanan Pengiriman", 30),
    kota_asal_id: z.number({ error: "Kota Asal wajib dipilih" }),
    area_asal_id: z.number().nullable(),
    kota_tujuan_id: z.number({ error: "Kota Tujuan wajib dipilih" }),
    area_tujuan_id: z.number().nullable(),
    is_transit: z.boolean(),
    pengirim_nama: wajib("Nama Pengirim", 150),
    pengirim_alamat: wajib("Alamat Pengirim", 65535),
    pengirim_telp: teleponOpsional(50),
    pengirim_hp: teleponWajib("No. HP", 30),
    pengirim_email: emailWajib,
    penerima_nama: wajib("Nama Penerima", 150),
    penerima_alamat: wajib("Alamat Penerima", 65535),
    penerima_telp: teleponOpsional(50),
    penerima_hp: teleponWajib("No. HP", 30),
    penerima_email: emailWajib,
    catatan: teksOpsional(65535),
    barang: z
      .array(
        z.object({
          jumlah_koli: ADA.refine((v) => Number(v) >= 1, "Minimal 1"),
          jenis_barang: wajib("Jenis Barang", 150),
          panjang_cm: ADA,
          lebar_cm: ADA,
          tinggi_cm: ADA,
          berat_kg: ADA.refine((v) => Number(v) > 0, "Wajib diisi"),
          sc_heavy_persen: PERSEN,
          keterangan: teksOpsional(65535),
        })
      )
      .min(1, "Isi paling sedikit satu baris barang"),
    tambahan: z.array(
      z.object({ komponen: z.string(), qty: ANGKA, tarif: ANGKA })
    ),
    manual: z.array(z.object({ komponen: z.string(), jual: ANGKA })),
    diskon: ANGKA,
    is_pph_dipotong: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.beli_dari_vendor && v.vendor_id === null) {
      ctx.addIssue({
        code: "custom",
        path: ["vendor_id"],
        message: "Vendor wajib dipilih",
      })
    }
    if (v.jenis_cargo === "SPECIFIC" && v.jenis_specific_cargo_id === null) {
      ctx.addIssue({
        code: "custom",
        path: ["jenis_specific_cargo_id"],
        message: "Jenis Specific Cargo wajib dipilih",
      })
    }
  })
export type NilaiTTO = z.input<typeof SKEMA_TTO>
export type KeluarTTO = z.output<typeof SKEMA_TTO>

export const SKEMA_TTI = z.object({
  updated_at: z.string().nullable(),
  tgl_incoming: tanggalOpsional,
  penerima_nama: wajib("Penerima", 150),
  penerima_alamat: wajib("Alamat Penerima", 65535),
  penerima_telp: teleponOpsional(50),
  penerima_hp: teleponWajib("No. HP", 30),
  penerima_email: emailWajib,
  catatan: teksOpsional(65535),
  is_pph_dipotong: z.boolean(),
  smu: z
    .array(
      z.object({
        checklist_incoming_id: z.number().nullable(),
        no_smu: z.string(),
        maskapai_id: z.number(),
        flight: z.string().nullable(),
        konsumen_id: z.number().nullable(),
        jenis_cargo: z.string().nullable(),
        jenis_specific_cargo_id: z.number().nullable(),
        jumlah_koli: z.number(),
        jumlah_kg: z.string(),
        pengirim_nama: wajib("Pengirim", 150),
        pengirim_alamat: wajib("Alamat", 65535),
        print_smu: z.boolean(),
        jasa_door_qty: ANGKA,
        jasa_door_tarif: ANGKA,
        jasa_tampung_qty: ANGKA,
        jasa_tampung_tarif: ANGKA,
        jasa_lain_qty: ANGKA,
        jasa_lain_tarif: ANGKA,
      })
    )
    .min(1, "Pilih paling sedikit satu SMU"),
})
export type NilaiTTI = z.input<typeof SKEMA_TTI>
export type KeluarTTI = z.output<typeof SKEMA_TTI>

const BULAT = z.string().nullable()
export const SKEMA_STOK = z
  .object({
    tanggal: tanggalOpsional,
    maskapai_id: z.number({ error: "Maskapai wajib dipilih" }),
    format_input: z
      .string()
      .trim()
      .min(1, "Format Input wajib diisi")
      .max(50, "Maksimal 50 karakter")
      .refine(
        (v) => v.includes("#"),
        "Isikan tanda # pada bagian yang akan diberi nomor urut"
      ),
    maks_poin: BULAT,
    cara: z.enum(["RANGE", "JUMLAH"]),
    nilai_awal: BULAT.refine((v) => v !== null, "Nilai Awal wajib diisi"),
    nilai_akhir: BULAT,
    jumlah: BULAT,
  })
  .superRefine((v, ctx) => {
    if (v.cara === "RANGE" && v.nilai_akhir === null) {
      ctx.addIssue({
        code: "custom",
        path: ["nilai_akhir"],
        message: "Nilai Akhir wajib diisi",
      })
    }
    if (v.cara === "JUMLAH" && !Number(v.jumlah)) {
      ctx.addIssue({
        code: "custom",
        path: ["jumlah"],
        message: "Jumlah wajib diisi",
      })
    }
  })
export type NilaiSTOK = z.input<typeof SKEMA_STOK>
export type KeluarSTOK = z.output<typeof SKEMA_STOK>
