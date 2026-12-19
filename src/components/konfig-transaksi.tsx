import { useWatch, type UseFormReturn } from "react-hook-form"
import { z } from "zod"

import {
  badgeVoid,
  labelAkun,
  labelKode,
  tanggalSel,
  uang,
  type AnakTransaksi,
  type IsianTransaksi,
  type KonfigTransaksi,
} from "@/components/halaman-transaksi"
import { LabelFK, strip } from "@/components/halaman-master"
import { kolomUntuk } from "@/components/tabel-data"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { teksOpsional } from "@/lib/format"

// Konfigurasi halaman Finance & Accounting. Field mengikuti
// api-schema.d.ts / resources.js backend supervisor; pihak wajib per
// jenis mengikuti aturan backend (aturanFinance). Filter daftar memakai
// parameter query resource (jenis/tipe tetap per halaman menu).

type Penagihan = components["schemas"]["penagihan"]
type Pembayaran = components["schemas"]["pembayaran"]
type PembayaranTunai = components["schemas"]["pembayaran_tunai"]
type Deposit = components["schemas"]["deposit"]
type ChecklistMaskapai = components["schemas"]["checklist_maskapai"]
type ChecklistDo = components["schemas"]["checklist_do"]
type Jurnal = components["schemas"]["jurnal"]
type Rekonsiliasi = components["schemas"]["rekonsiliasi_bank"]
type DefaultAkun = components["schemas"]["default_akun"]
type DefaultAkunKasBank = components["schemas"]["default_akun_kas_bank"]

type Pihak = {
  kolom: "konsumen_id" | "maskapai_id" | "vendor_id" | "vendor_ra_id"
  label: string
  slug: string
}
const KONSUMEN: Pihak = {
  kolom: "konsumen_id",
  label: "Konsumen",
  slug: "konsumen",
}
const MASKAPAI: Pihak = {
  kolom: "maskapai_id",
  label: "Maskapai",
  slug: "maskapai",
}
const VENDOR: Pihak = { kolom: "vendor_id", label: "Vendor", slug: "vendor" }
const VENDOR_RA: Pihak = {
  kolom: "vendor_ra_id",
  label: "Vendor RA",
  slug: "vendor-ra",
}

const fkPihak = (p: Pihak, wajib = true): IsianTransaksi => ({
  jenis: "fk",
  nama: p.kolom,
  label: p.label,
  slug: p.slug,
  labelFk: labelKode,
  wajib,
  filterDari: { port_id: "port_id" },
})
const fkAkun = (
  nama: string,
  label: string,
  wajib = false,
  nonaktif = false
): IsianTransaksi => ({
  jenis: "fk",
  nama,
  label,
  slug: "akun",
  labelFk: labelAkun,
  wajib,
  nonaktif,
  filter: { is_postable: true, is_aktif: true },
})
const angka = (
  nama: string,
  label: string,
  desimal?: number
): IsianTransaksi => ({
  jenis: "angka",
  nama,
  label,
  desimal,
})
const teks = (
  nama: string,
  label: string,
  maks: number,
  wajib = false
): IsianTransaksi => ({
  jenis: "teks",
  nama,
  label,
  maks,
  wajib,
})
const tanggal = (
  nama: string,
  label: string,
  wajib = false
): IsianTransaksi => ({
  jenis: "tanggal",
  nama,
  label,
  wajib,
})
const portAktif: IsianTransaksi = {
  jenis: "port-aktif",
  nama: "port_id",
  label: "Port Center",
}

const CARA_BAYAR = [
  { value: "TUNAI", label: "Tunai" },
  { value: "DEBIT", label: "Debit" },
  { value: "TRANSFER", label: "Transfer" },
  { value: "CEK_GIRO", label: "Cek/Giro" },
]
const labelCaraBayar = (v: string | null) =>
  CARA_BAYAR.find((c) => c.value === v)?.label ?? "—"

const angkaBaris = z
  .string()
  .nullable()
  .transform((v) => v ?? "0")
const teksBaris = (maks: number) => teksOpsional(maks)

// ---------------------------------------------------------------- Penagihan

const kolomPenagihan = kolomUntuk<Penagihan>()

export function konfigPenagihan(
  menu: string,
  judul: string,
  jenis: Penagihan["jenis"],
  pihak: Pihak
): KonfigTransaksi<Penagihan> {
  return {
    slug: "penagihan",
    menu,
    judul,
    nama: "Penagihan",
    filterTetap: { jenis },
    voidField: "is_void",
    kolom: kolomPenagihan.columns([
      kolomPenagihan.accessor("no_penagihan", { header: "No. Penagihan" }),
      kolomPenagihan.accessor("tgl_penagihan", {
        header: "Tanggal",
        cell: (c) => tanggalSel(c.getValue()),
      }),
      kolomPenagihan.accessor(pihak.kolom, {
        header: pihak.label,
        cell: (c) => (
          <LabelFK slug={pihak.slug} id={c.getValue()} label={labelKode} />
        ),
      }),
      kolomPenagihan.accessor("no_invoice", {
        header: "No. Invoice",
        cell: (c) => strip(c.getValue()),
      }),
      kolomPenagihan.accessor("total", {
        header: "Total",
        cell: (c) => uang(c.getValue()),
      }),
      kolomPenagihan.accessor("total_terbayar", {
        header: "Terbayar",
        cell: (c) => uang(c.getValue()),
      }),
      kolomPenagihan.accessor("is_void", {
        header: "Status",
        cell: (c) => badgeVoid(c.getValue()),
      }),
    ]),
    urut: ["no_penagihan", "tgl_penagihan"],
    urutBawaan: "tgl_penagihan",
    urutArahBawaan: "desc",
    placeholderCari: "Cari no. penagihan, no. invoice…",
    kolomNama: "no_penagihan",
    isian: () => [
      { jenis: "tetap", nama: "jenis", nilai: jenis },
      portAktif,
      teks("no_penagihan", "No. Penagihan", 50, true),
      tanggal("tgl_penagihan", "Tanggal Penagihan", true),
      fkPihak(pihak),
      tanggal("periode_dari", "Periode Dari"),
      tanggal("periode_sampai", "Periode Sampai"),
      angka("week", "Week", 0),
      teks("no_invoice", "No. Invoice", 50),
      angka("sub_total", "Sub Total"),
      angka("ppn", "PPN"),
      angka("pph", "PPh"),
      angka("total", "Total"),
      angka("total_terbayar", "Total Terbayar"),
      angka("lebih_tagih", "Lebih Tagih"),
    ],
    anak: [
      {
        nama: "detail",
        label: "Detail Penagihan",
        kolom: [
          { nama: "no_smu", label: "No. SMU", jenis: "teks", lebar: "9rem" },
          {
            nama: "maskapai_id",
            label: "Maskapai",
            jenis: "fk",
            slug: "maskapai",
            labelFk: labelKode,
          },
          {
            nama: "kota_asal_id",
            label: "Kota Asal",
            jenis: "fk",
            slug: "kota",
            labelFk: labelKode,
            lebar: "10rem",
          },
          {
            nama: "kota_tujuan_id",
            label: "Kota Tujuan",
            jenis: "fk",
            slug: "kota",
            labelFk: labelKode,
            lebar: "10rem",
          },
          {
            nama: "jml_koli",
            label: "Koli",
            jenis: "angka",
            desimal: 0,
            lebar: "6rem",
          },
          {
            nama: "jml_kg",
            label: "Kg",
            jenis: "angka",
            desimal: 3,
            lebar: "7rem",
          },
          {
            nama: "harga_per_kg",
            label: "Hrg/Kg",
            jenis: "angka",
            lebar: "9rem",
          },
          {
            nama: "harga_per_koli",
            label: "Hrg/Koli",
            jenis: "angka",
            lebar: "9rem",
          },
          {
            nama: "sub_total",
            label: "Sub Total",
            jenis: "angka",
            lebar: "10rem",
          },
          { nama: "diskon", label: "Diskon", jenis: "angka", lebar: "9rem" },
          {
            nama: "total_jasa",
            label: "Total Jasa",
            jenis: "angka",
            lebar: "10rem",
          },
          { nama: "ppn", label: "PPN", jenis: "angka", lebar: "9rem" },
          { nama: "nilai", label: "Nilai", jenis: "angka", lebar: "10rem" },
        ],
        baru: {
          no_smu: "",
          maskapai_id: null,
          kota_asal_id: null,
          kota_tujuan_id: null,
          jml_koli: "0",
          jml_kg: "0",
          harga_per_kg: "0",
          harga_per_koli: "0",
          sub_total: "0",
          diskon: "0",
          total_jasa: "0",
          ppn: "0",
          nilai: "0",
        },
        kosong: "Belum ada detail penagihan.",
        skemaBaris: z.object({
          no_smu: teksBaris(50),
          maskapai_id: z.number().nullable(),
          kota_asal_id: z.number().nullable(),
          kota_tujuan_id: z.number().nullable(),
          jml_koli: angkaBaris,
          jml_kg: angkaBaris,
          harga_per_kg: angkaBaris,
          harga_per_koli: angkaBaris,
          sub_total: angkaBaris,
          diskon: angkaBaris,
          total_jasa: angkaBaris,
          ppn: angkaBaris,
          nilai: angkaBaris,
        }),
      },
      {
        nama: "koreksi",
        label: "Koreksi Penagihan",
        kolom: [
          {
            nama: "no_koreksi",
            label: "No. Koreksi",
            jenis: "teks",
            lebar: "10rem",
          },
          {
            nama: "nilai_semula",
            label: "Nilai Semula",
            jenis: "angka",
            lebar: "11rem",
          },
          {
            nama: "nilai_koreksi",
            label: "Nilai Koreksi",
            jenis: "angka",
            lebar: "11rem",
          },
          { nama: "selisih", label: "Selisih", jenis: "angka", lebar: "11rem" },
          { nama: "alasan", label: "Alasan", jenis: "teks" },
        ],
        baru: {
          no_koreksi: "",
          nilai_semula: "0",
          nilai_koreksi: "0",
          selisih: "0",
          alasan: "",
        },
        kosong: "Belum ada koreksi.",
        skemaBaris: z.object({
          no_koreksi: z
            .string()
            .trim()
            .min(1, "No. koreksi wajib diisi")
            .max(50),
          nilai_semula: angkaBaris,
          nilai_koreksi: angkaBaris,
          selisih: angkaBaris,
          alasan: teksBaris(255),
        }),
        // Koreksi anak penagihan butuh port_id + tgl_koreksi (wajib di
        // backend); diisi dari header saat dikirim.
        keBody: (baris, header) =>
          baris.map((b) => ({
            ...b,
            port_id: header.port_id,
            tgl_koreksi: header.tgl_penagihan,
          })),
      },
    ],
  }
}

export const PIHAK_PENAGIHAN = { KONSUMEN, MASKAPAI, VENDOR, VENDOR_RA }

// ---------------------------------------------------------------- Pembayaran

const kolomPembayaran = kolomUntuk<Pembayaran>()

export function konfigPembayaran(
  menu: string,
  judul: string,
  jenis: Pembayaran["jenis"],
  pihak: Pihak
): KonfigTransaksi<Pembayaran> {
  return {
    slug: "pembayaran",
    menu,
    judul,
    nama: "Pembayaran",
    // Hutang dibedakan pihak: hanya baris yang pihak ini terisi.
    filterTetap:
      jenis === "HUTANG" ? { jenis, [`${pihak.kolom}__gt`]: 0 } : { jenis },
    voidField: "is_void",
    kolom: kolomPembayaran.columns([
      kolomPembayaran.accessor("no_pembayaran", { header: "No. Pembayaran" }),
      kolomPembayaran.accessor("tgl_pembayaran", {
        header: "Tanggal",
        cell: (c) => tanggalSel(c.getValue()),
      }),
      kolomPembayaran.accessor(pihak.kolom, {
        header: pihak.label,
        cell: (c) => (
          <LabelFK slug={pihak.slug} id={c.getValue()} label={labelKode} />
        ),
      }),
      kolomPembayaran.accessor("cara_pembayaran", {
        header: "Cara Bayar",
        cell: (c) => labelCaraBayar(c.getValue()),
      }),
      kolomPembayaran.accessor("grand_total", {
        header: "Grand Total",
        cell: (c) => uang(c.getValue()),
      }),
      kolomPembayaran.accessor("total_sisa", {
        header: "Sisa",
        cell: (c) => uang(c.getValue()),
      }),
      kolomPembayaran.accessor("is_void", {
        header: "Status",
        cell: (c) => badgeVoid(c.getValue()),
      }),
    ]),
    urut: ["no_pembayaran", "tgl_pembayaran"],
    urutBawaan: "tgl_pembayaran",
    urutArahBawaan: "desc",
    placeholderCari: "Cari no. pembayaran…",
    kolomNama: "no_pembayaran",
    isian: () => [
      { jenis: "tetap", nama: "jenis", nilai: jenis },
      portAktif,
      teks("no_pembayaran", "No. Pembayaran", 50, true),
      tanggal("tgl_pembayaran", "Tanggal Pembayaran", true),
      fkPihak(pihak),
      {
        jenis: "pilihan",
        nama: "cara_pembayaran",
        label: "Cara Pembayaran",
        opsi: CARA_BAYAR,
        bawaan: "TUNAI",
      },
      fkAkun("akun_id", "Akun Kas/Bank"),
      angka("total", "Total"),
      angka("total_penyesuaian", "Total Penyesuaian"),
      angka("diskon", "Diskon"),
      angka("grand_total", "Grand Total"),
      angka("total_sisa", "Total Sisa"),
    ],
    anak: [
      {
        nama: "detail",
        label: "Detail Pelunasan Penagihan",
        kolom: [
          {
            nama: "penagihan_id",
            label: "Penagihan",
            jenis: "fk",
            slug: "penagihan",
            labelFk: (r) => String(r.no_penagihan ?? r.id),
          },
          {
            nama: "nilai_penagihan",
            label: "Nilai Penagihan",
            jenis: "angka",
            lebar: "11rem",
          },
          {
            nama: "nilai_pembayaran",
            label: "Nilai Pembayaran",
            jenis: "angka",
            lebar: "11rem",
          },
          {
            nama: "penyesuaian",
            label: "Penyesuaian",
            jenis: "angka",
            lebar: "10rem",
          },
          {
            nama: "terbayar",
            label: "Terbayar",
            jenis: "angka",
            lebar: "10rem",
          },
          { nama: "sisa", label: "Sisa", jenis: "angka", lebar: "10rem" },
        ],
        baru: {
          penagihan_id: null,
          nilai_penagihan: "0",
          nilai_pembayaran: "0",
          penyesuaian: "0",
          terbayar: "0",
          sisa: "0",
        },
        kosong: "Belum ada penagihan yang dilunasi.",
        skemaBaris: z.object({
          penagihan_id: z.number({ error: "Pilih penagihan" }),
          nilai_penagihan: angkaBaris,
          nilai_pembayaran: angkaBaris,
          penyesuaian: angkaBaris,
          terbayar: angkaBaris,
          sisa: angkaBaris,
        }),
      },
      {
        nama: "rincian",
        label: "Rincian Cara Bayar",
        kolom: [
          {
            nama: "no_cek_giro",
            label: "No. Cek/Giro",
            jenis: "teks",
            lebar: "10rem",
          },
          {
            nama: "akun_id",
            label: "Akun",
            jenis: "fk",
            slug: "akun",
            labelFk: labelAkun,
          },
          { nama: "nilai", label: "Nilai", jenis: "angka", lebar: "11rem" },
          { nama: "keterangan", label: "Keterangan", jenis: "teks" },
        ],
        baru: { no_cek_giro: "", akun_id: null, nilai: "0", keterangan: "" },
        kosong: "Belum ada rincian cara bayar.",
        skemaBaris: z.object({
          no_cek_giro: teksBaris(50),
          akun_id: z.number().nullable(),
          nilai: angkaBaris,
          keterangan: teksBaris(255),
        }),
        // Rincian butuh cara_pembayaran (wajib); diambil dari header.
        keBody: (baris, header) =>
          baris.map((b) => ({ ...b, cara_pembayaran: header.cara_pembayaran })),
      },
    ],
  }
}

// ------------------------------------------------------------ Pembayaran Tunai

const kolomTunai = kolomUntuk<PembayaranTunai>()

export const KONFIG_TUNAI: KonfigTransaksi<PembayaranTunai> = {
  slug: "pembayaran-tunai",
  menu: "FN.TUNAI",
  judul: "Pembayaran Tunai",
  nama: "Nota Tunai",
  voidField: "is_void",
  kolom: kolomTunai.columns([
    kolomTunai.accessor("no_nota", { header: "No. Nota" }),
    kolomTunai.accessor("tgl_nota", {
      header: "Tanggal",
      cell: (c) => tanggalSel(c.getValue()),
    }),
    kolomTunai.accessor("konsumen_id", {
      header: "Konsumen",
      cell: (c) => (
        <LabelFK slug="konsumen" id={c.getValue()} label={labelKode} />
      ),
    }),
    kolomTunai.accessor("cara_pembayaran", {
      header: "Cara Bayar",
      cell: (c) => labelCaraBayar(c.getValue()),
    }),
    kolomTunai.accessor("total", {
      header: "Total",
      cell: (c) => uang(c.getValue()),
    }),
    kolomTunai.accessor("is_void", {
      header: "Status",
      cell: (c) => badgeVoid(c.getValue()),
    }),
  ]),
  urut: ["no_nota", "tgl_nota"],
  urutBawaan: "tgl_nota",
  urutArahBawaan: "desc",
  placeholderCari: "Cari no. nota…",
  kolomNama: "no_nota",
  isian: () => [
    portAktif,
    teks("no_nota", "No. Nota", 50, true),
    tanggal("tgl_nota", "Tanggal Nota", true),
    fkPihak(KONSUMEN, false),
    {
      jenis: "pilihan",
      nama: "cara_pembayaran",
      label: "Cara Pembayaran",
      opsi: CARA_BAYAR,
      bawaan: "TUNAI",
    },
    teks("penerima_pengirim", "Penerima/Pengirim", 100),
    fkAkun("akun_id", "Akun Kas/Bank"),
    angka("total", "Total"),
  ],
  anak: [
    {
      nama: "detail",
      label: "Detail Nota",
      kolom: [
        { nama: "arah", label: "Arah (IN/OUT)", jenis: "teks", lebar: "8rem" },
        {
          nama: "jml_koli",
          label: "Koli",
          jenis: "angka",
          desimal: 0,
          lebar: "6rem",
        },
        {
          nama: "jml_kg",
          label: "Kg",
          jenis: "angka",
          desimal: 3,
          lebar: "8rem",
        },
        { nama: "jml_biaya", label: "Biaya", jenis: "angka", lebar: "11rem" },
      ],
      baru: { arah: "OUT", jml_koli: "0", jml_kg: "0", jml_biaya: "0" },
      kosong: "Belum ada detail nota.",
      skemaBaris: z.object({
        arah: z.enum(["IN", "OUT"], { error: "Arah harus IN atau OUT" }),
        jml_koli: angkaBaris,
        jml_kg: angkaBaris,
        jml_biaya: angkaBaris,
      }),
    },
  ],
}

// ------------------------------------------------------------------- Deposit

const kolomDeposit = kolomUntuk<Deposit>()
const TIPE_DEPOSIT_TX = [
  { value: "DEPOSIT", label: "Deposit" },
  { value: "PEMAKAIAN_INCOMING", label: "Pemakaian Incoming" },
  { value: "PEMAKAIAN_OUTGOING", label: "Pemakaian Outgoing" },
  { value: "KOREKSI", label: "Koreksi" },
]

export function konfigDeposit(
  menu: string,
  judul: string,
  jenis: Deposit["jenis"],
  pihak: Pihak | null
): KonfigTransaksi<Deposit> {
  return {
    slug: "deposit",
    menu,
    judul,
    nama: "Deposit",
    filterTetap: { jenis },
    kolom: kolomDeposit.columns([
      kolomDeposit.accessor("no_bukti", { header: "No. Bukti" }),
      kolomDeposit.accessor("tgl_deposit", {
        header: "Tanggal",
        cell: (c) => tanggalSel(c.getValue()),
      }),
      kolomDeposit.accessor("tipe", {
        header: "Tipe",
        cell: (c) =>
          TIPE_DEPOSIT_TX.find((t) => t.value === c.getValue())?.label ??
          c.getValue(),
      }),
      ...(pihak
        ? [
            kolomDeposit.accessor(
              pihak.kolom as "konsumen_id" | "maskapai_id" | "vendor_ra_id",
              {
                header: pihak.label,
                cell: (c) => (
                  <LabelFK
                    slug={pihak.slug}
                    id={c.getValue()}
                    label={labelKode}
                  />
                ),
              }
            ),
          ]
        : []),
      kolomDeposit.accessor("jumlah", {
        header: "Jumlah",
        cell: (c) => uang(c.getValue()),
      }),
      kolomDeposit.accessor("is_pending", {
        header: "Pending",
        cell: (c) => (c.getValue() ? "Ya" : "Tidak"),
      }),
    ]),
    urut: ["no_bukti", "tgl_deposit"],
    urutBawaan: "tgl_deposit",
    urutArahBawaan: "desc",
    placeholderCari: "Cari no. bukti…",
    kolomNama: "no_bukti",
    isian: () => [
      { jenis: "tetap", nama: "jenis", nilai: jenis },
      portAktif,
      teks("no_bukti", "No. Bukti", 50, true),
      tanggal("tgl_deposit", "Tanggal Deposit", true),
      {
        jenis: "pilihan",
        nama: "tipe",
        label: "Tipe",
        opsi: TIPE_DEPOSIT_TX,
        bawaan: "DEPOSIT",
      },
      ...(pihak ? [fkPihak(pihak)] : []),
      angka("jumlah", "Jumlah"),
      fkAkun("akun_id", "Akun Kas/Bank"),
      fkAkun("akun_insentif_id", "Akun Insentif"),
      teks("ref_no_smu", "Ref. No. SMU", 50),
      {
        jenis: "ya-tidak",
        nama: "is_pending",
        label: "Pending",
        bawaan: false,
      },
      { jenis: "teks-panjang", nama: "keterangan", label: "Keterangan" },
    ],
  }
}

// ----------------------------------------------------------------- Checklist

const kolomChecklistMaskapai = kolomUntuk<ChecklistMaskapai>()

export const KONFIG_CHECKLIST_MASKAPAI: KonfigTransaksi<ChecklistMaskapai> = {
  slug: "checklist-maskapai",
  menu: "FN.DEPOSIT.CHECKLIST_MASKAPAI",
  judul: "Checklist Maskapai",
  nama: "Checklist Maskapai",
  kolom: kolomChecklistMaskapai.columns([
    kolomChecklistMaskapai.accessor("no_smu", { header: "No. SMU" }),
    kolomChecklistMaskapai.accessor("tgl_checklist", {
      header: "Tgl Checklist",
      cell: (c) => tanggalSel(c.getValue()),
    }),
    kolomChecklistMaskapai.accessor("maskapai_id", {
      header: "Maskapai",
      cell: (c) => (
        <LabelFK slug="maskapai" id={c.getValue()} label={labelKode} />
      ),
    }),
    kolomChecklistMaskapai.accessor("konsumen_id", {
      header: "Konsumen",
      cell: (c) => (
        <LabelFK slug="konsumen" id={c.getValue()} label={labelKode} />
      ),
    }),
    kolomChecklistMaskapai.accessor("total", {
      header: "Total",
      cell: (c) => uang(c.getValue()),
    }),
    kolomChecklistMaskapai.accessor("status", {
      header: "Status",
      cell: (c) =>
        c.getValue() === "SUDAH_PROSES" ? "Sudah Proses" : "Pending",
    }),
  ]),
  urut: ["no_smu", "tgl_checklist"],
  urutBawaan: "tgl_checklist",
  urutArahBawaan: "desc",
  placeholderCari: "Cari no. SMU…",
  kolomNama: "no_smu",
  isian: () => [
    portAktif,
    teks("no_smu", "No. SMU", 50, true),
    tanggal("tgl_checklist", "Tanggal Checklist"),
    tanggal("tgl_tt", "Tanggal TT"),
    fkPihak(MASKAPAI),
    teks("flight", "Flight", 20),
    fkPihak(KONSUMEN, false),
    {
      jenis: "fk",
      nama: "kota_tujuan_id",
      label: "Kota Tujuan",
      slug: "kota",
      labelFk: labelKode,
    },
    teks("penerima_nama", "Nama Penerima", 100),
    angka("jml_koli", "Jumlah Koli", 0),
    angka("jml_kg", "Jumlah Kg", 3),
    angka("harga_per_kg", "Harga per Kg"),
    angka("biaya_kg", "Biaya Kg"),
    angka("biaya_dok_smu", "Biaya Dokumen SMU"),
    angka("surcharge", "Surcharge"),
    angka("ins_premi", "Insentif/Premi"),
    angka("ohc", "OHC"),
    angka("ihc", "IHC"),
    angka("thc", "THC"),
    angka("biaya_my", "Biaya MY"),
    angka("fuel_surcharge", "Fuel Surcharge"),
    angka("ppn", "PPN"),
    angka("komisi", "Komisi"),
    angka("ppn_komisi", "PPN Komisi"),
    angka("pph_komisi", "PPh Komisi"),
    angka("nta", "NTA"),
    angka("total", "Total"),
    {
      jenis: "pilihan",
      nama: "status",
      label: "Status",
      opsi: [
        { value: "PENDING", label: "Pending" },
        { value: "SUDAH_PROSES", label: "Sudah Proses" },
      ],
      bawaan: "PENDING",
    },
    tanggal("tgl_proses", "Tanggal Proses"),
  ],
}

const kolomChecklistDo = kolomUntuk<ChecklistDo>()

export function konfigChecklistDo(
  menu: string,
  judul: string,
  jenis: ChecklistDo["jenis"]
): KonfigTransaksi<ChecklistDo> {
  return {
    slug: "checklist-do",
    menu,
    judul,
    nama: "Checklist DO",
    filterTetap: { jenis },
    kolom: kolomChecklistDo.columns([
      kolomChecklistDo.accessor("no_smu", { header: "No. SMU" }),
      kolomChecklistDo.accessor("tgl_checklist", {
        header: "Tgl Checklist",
        cell: (c) => tanggalSel(c.getValue()),
      }),
      kolomChecklistDo.accessor("maskapai_id", {
        header: "Maskapai",
        cell: (c) => (
          <LabelFK slug="maskapai" id={c.getValue()} label={labelKode} />
        ),
      }),
      kolomChecklistDo.accessor("konsumen_id", {
        header: "Konsumen",
        cell: (c) => (
          <LabelFK slug="konsumen" id={c.getValue()} label={labelKode} />
        ),
      }),
      kolomChecklistDo.accessor("total_biaya", {
        header: "Total Biaya",
        cell: (c) => uang(c.getValue()),
      }),
      kolomChecklistDo.accessor("is_pending", {
        header: "Pending",
        cell: (c) => (c.getValue() ? "Ya" : "Tidak"),
      }),
    ]),
    urut: ["no_smu", "tgl_checklist"],
    urutBawaan: "tgl_checklist",
    urutArahBawaan: "desc",
    placeholderCari: "Cari no. SMU…",
    kolomNama: "no_smu",
    isian: () => [
      { jenis: "tetap", nama: "jenis", nilai: jenis },
      portAktif,
      teks("no_smu", "No. SMU", 50, true),
      tanggal("tgl_checklist", "Tanggal Checklist", true),
      tanggal("tgl_smu", "Tanggal SMU"),
      tanggal("tgl_tt", "Tanggal TT"),
      fkPihak(MASKAPAI, false),
      teks("flight", "Flight", 20),
      fkPihak(KONSUMEN, false),
      fkPihak(VENDOR_RA, false),
      {
        jenis: "fk",
        nama: "kota_asal_id",
        label: "Kota Asal",
        slug: "kota",
        labelFk: labelKode,
      },
      {
        jenis: "fk",
        nama: "kota_tujuan_id",
        label: "Kota Tujuan",
        slug: "kota",
        labelFk: labelKode,
      },
      teks("penerima_nama", "Nama Penerima", 100),
      {
        jenis: "fk",
        nama: "jenis_specific_cargo_id",
        label: "Jenis Specific Cargo",
        slug: "jenis-specific-cargo",
        labelFk: labelKode,
      },
      angka("berat_kg", "Berat Kg", 3),
      angka("berat_tt_kg", "Berat TT Kg", 3),
      angka("tarif_per_kg", "Tarif per Kg"),
      angka("biaya", "Biaya"),
      angka("jml_koli", "Jumlah Koli", 0),
      angka("biaya_admin", "Biaya Admin"),
      angka("surcharge_wh_persen", "Surcharge WH (%)"),
      angka("surcharge_wh", "Surcharge WH"),
      angka("handling_kg", "Handling Kg", 3),
      angka("handling_tarif", "Tarif Handling"),
      angka("handling_charge", "Handling Charge"),
      angka("biaya_print_smu", "Biaya Print SMU"),
      angka("jasa_timbun_hari", "Jasa Timbun (hari)", 0),
      angka("jasa_timbun_biaya", "Biaya Jasa Timbun"),
      angka("pjkp2u_qty", "PJKP2U Qty", 3),
      angka("pjkp2u_tarif", "Tarif PJKP2U"),
      angka("pjkp2u_biaya", "Biaya PJKP2U"),
      angka("total_biaya", "Total Biaya"),
      {
        jenis: "ya-tidak",
        nama: "is_pending",
        label: "Pending",
        bawaan: false,
      },
    ],
  }
}

// -------------------------------------------------------------------- Jurnal

const kolomJurnal = kolomUntuk<Jurnal>()

function TotalJurnal({
  form,
}: {
  form: UseFormReturn<Record<string, unknown>>
}) {
  const detail = useWatch({ control: form.control, name: "detail" }) as
    Record<string, unknown>[] | undefined
  const jumlah = (kunci: string) =>
    (detail ?? []).reduce((s, b) => s + (Number(b[kunci]) || 0), 0)
  const debit = jumlah("debit")
  const kredit = jumlah("kredit")
  const selisih = debit - kredit
  const tampil = (n: number) => formatAngka(n.toFixed(2))
  return (
    <div className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
      <div className="flex justify-between">
        <span>Total Debit</span>
        <span className="tabular-nums">{tampil(debit)}</span>
      </div>
      <div className="flex justify-between">
        <span>Total Kredit</span>
        <span className="tabular-nums">{tampil(kredit)}</span>
      </div>
      <div className="flex justify-between font-medium">
        <span>Selisih</span>
        <span
          className={
            Math.abs(selisih) > 0.0001
              ? "text-destructive tabular-nums"
              : "tabular-nums"
          }
        >
          {tampil(selisih)}
          {Math.abs(selisih) > 0.0001 ? " (belum seimbang)" : " (seimbang)"}
        </span>
      </div>
    </div>
  )
}

const ANAK_JURNAL: AnakTransaksi = {
  nama: "detail",
  label: "Baris Jurnal",
  kolom: [
    {
      nama: "akun_id",
      label: "Akun",
      jenis: "fk",
      slug: "akun",
      labelFk: labelAkun,
      filter: { is_postable: true, is_aktif: true },
    },
    { nama: "debit", label: "Debit", jenis: "angka", lebar: "11rem" },
    { nama: "kredit", label: "Kredit", jenis: "angka", lebar: "11rem" },
    { nama: "deskripsi", label: "Deskripsi", jenis: "teks" },
    { nama: "reference", label: "Referensi", jenis: "teks", lebar: "9rem" },
  ],
  baru: {
    akun_id: null,
    debit: "0",
    kredit: "0",
    deskripsi: "",
    reference: "",
  },
  kosong: "Belum ada baris jurnal. Jurnal wajib minimal dua baris seimbang.",
  skemaBaris: z.object({
    akun_id: z.number({ error: "Pilih akun" }),
    debit: angkaBaris,
    kredit: angkaBaris,
    deskripsi: teksBaris(255),
    reference: teksBaris(100),
  }),
  // Baris jurnal butuh line_no, port_id, tgl_transaksi (wajib di backend);
  // diisi dari header saat dikirim.
  keBody: (baris, header) =>
    baris.map((b, i) => ({
      ...b,
      line_no: i + 1,
      port_id: header.port_id,
      tgl_transaksi: header.tgl_transaksi,
    })),
}

export function konfigJurnal(
  menu: string,
  judul: string,
  tipe: Jurnal["tipe"],
  bacaSaja = false
): KonfigTransaksi<Jurnal> {
  const kasBank = tipe === "KAS" || tipe === "BANK"
  return {
    slug: "jurnal",
    menu,
    judul,
    nama: "Jurnal",
    filterTetap: { tipe },
    bacaSaja,
    voidField: bacaSaja ? undefined : "is_void",
    kolom: kolomJurnal.columns([
      kolomJurnal.accessor("no_jurnal", { header: "No. Jurnal" }),
      kolomJurnal.accessor("tgl_transaksi", {
        header: "Tanggal",
        cell: (c) => tanggalSel(c.getValue()),
      }),
      ...(kasBank
        ? [
            kolomJurnal.accessor("akun_kas_bank_id", {
              header: tipe === "KAS" ? "Akun Kas" : "Akun Bank",
              cell: (c) => (
                <LabelFK slug="akun" id={c.getValue()} label={labelAkun} />
              ),
            }),
          ]
        : []),
      kolomJurnal.accessor("catatan", {
        header: "Catatan",
        cell: (c) => strip(c.getValue()),
      }),
      kolomJurnal.accessor("is_void", {
        header: "Status",
        cell: (c) => badgeVoid(c.getValue()),
      }),
    ]),
    urut: ["no_jurnal", "tgl_transaksi"],
    urutBawaan: "tgl_transaksi",
    urutArahBawaan: "desc",
    placeholderCari: "Cari no. jurnal, catatan…",
    kolomNama: "no_jurnal",
    isian: () => [
      { jenis: "tetap", nama: "tipe", nilai: tipe },
      portAktif,
      teks("no_jurnal", "No. Jurnal", 50, true),
      tanggal("tgl_transaksi", "Tanggal Transaksi", true),
      ...(kasBank
        ? [
            fkAkun(
              "akun_kas_bank_id",
              tipe === "KAS" ? "Akun Kas" : "Akun Bank",
              true
            ),
          ]
        : []),
      teks("arah", "Arah", 20),
      { jenis: "teks-panjang", nama: "catatan", label: "Catatan" },
    ],
    anak: [ANAK_JURNAL],
    kakiForm: (form) => <TotalJurnal form={form} />,
  }
}

// -------------------------------------------------------------- Rekonsiliasi

const kolomRekonsiliasi = kolomUntuk<Rekonsiliasi>()

export const KONFIG_REKONSILIASI: KonfigTransaksi<Rekonsiliasi> = {
  slug: "rekonsiliasi-bank",
  menu: "AC.REKONSILIASI",
  judul: "Rekonsiliasi Bank",
  nama: "Rekonsiliasi",
  kolom: kolomRekonsiliasi.columns([
    kolomRekonsiliasi.accessor("tgl_rekonsiliasi", {
      header: "Tanggal",
      cell: (c) => tanggalSel(c.getValue()),
    }),
    kolomRekonsiliasi.accessor("akun_bank_id", {
      header: "Akun Bank",
      cell: (c) => <LabelFK slug="akun" id={c.getValue()} label={labelAkun} />,
    }),
    kolomRekonsiliasi.accessor("saldo_awal", {
      header: "Saldo Awal",
      cell: (c) => uang(c.getValue()),
    }),
    kolomRekonsiliasi.accessor("saldo_akhir", {
      header: "Saldo Akhir",
      cell: (c) => uang(c.getValue()),
    }),
    kolomRekonsiliasi.accessor("total_outstanding", {
      header: "Outstanding",
      cell: (c) => uang(c.getValue()),
    }),
  ]),
  urut: ["tgl_rekonsiliasi"],
  urutBawaan: "tgl_rekonsiliasi",
  urutArahBawaan: "desc",
  isian: () => [
    portAktif,
    fkAkun("akun_bank_id", "Akun Bank", true),
    tanggal("tgl_rekonsiliasi", "Tanggal Rekonsiliasi", true),
    angka("saldo_awal", "Saldo Awal"),
    angka("total_debit", "Total Debit"),
    angka("total_kredit", "Total Kredit"),
    angka("saldo_akhir", "Saldo Akhir"),
    angka("total_outstanding", "Total Outstanding"),
    angka("jumlah_transaksi", "Jumlah Transaksi", 0),
  ],
  anak: [
    {
      nama: "detail",
      label: "Baris yang Direkonsiliasi",
      kolom: [
        {
          nama: "jurnal_detail_id",
          label: "Baris Jurnal (ID)",
          jenis: "angka",
          desimal: 0,
          lebar: "10rem",
        },
        {
          nama: "no_cek_giro",
          label: "No. Cek/Giro",
          jenis: "teks",
          lebar: "10rem",
        },
        { nama: "keterangan", label: "Keterangan", jenis: "teks" },
      ],
      baru: { jurnal_detail_id: "0", no_cek_giro: "", keterangan: "" },
      kosong: "Belum ada baris yang direkonsiliasi.",
      skemaBaris: z.object({
        jurnal_detail_id: z
          .string()
          .nullable()
          .transform((v) => Number(v ?? 0))
          .refine((v) => v > 0, "Isi ID baris jurnal"),
        no_cek_giro: teksBaris(50),
        keterangan: teksBaris(255),
      }),
    },
  ],
}

// --------------------------------------------------------------- Default Akun

const kolomDefaultAkun = kolomUntuk<DefaultAkun>()

export const KONFIG_DEFAULT_AKUN: KonfigTransaksi<DefaultAkun> = {
  slug: "default-akun",
  menu: "PF.DEFAULT_AKUN",
  judul: "Default Akun",
  nama: "Default Akun",
  idDari: (r) => `${r.port_id},${r.kode_setting}`,
  kunci: ["kode_setting"],
  kolom: kolomDefaultAkun.columns([
    kolomDefaultAkun.accessor("kode_setting", { header: "Kode Setting" }),
    kolomDefaultAkun.accessor("akun_id", {
      header: "Akun",
      cell: (c) => <LabelFK slug="akun" id={c.getValue()} label={labelAkun} />,
    }),
  ]),
  urut: ["kode_setting"],
  urutBawaan: "kode_setting",
  placeholderCari: "Cari kode setting…",
  kolomNama: "kode_setting",
  isian: () => [
    portAktif,
    teks("kode_setting", "Kode Setting", 50, true),
    fkAkun("akun_id", "Akun", true),
  ],
}

const kolomDefaultKasBank = kolomUntuk<DefaultAkunKasBank>()

export const KONFIG_DEFAULT_KAS_BANK: KonfigTransaksi<DefaultAkunKasBank> = {
  slug: "default-akun-kas-bank",
  menu: "PF.DEFAULT_AKUN",
  judul: "Default Akun Kas/Bank",
  nama: "Akun Kas/Bank",
  idDari: (r) => `${r.port_id},${r.jenis},${r.akun_id}`,
  kunci: ["jenis"],
  kolom: kolomDefaultKasBank.columns([
    kolomDefaultKasBank.accessor("jenis", {
      header: "Jenis",
      cell: (c) => (c.getValue() === "KAS" ? "Kas" : "Bank"),
    }),
    kolomDefaultKasBank.accessor("akun_id", {
      header: "Akun",
      cell: (c) => <LabelFK slug="akun" id={c.getValue()} label={labelAkun} />,
    }),
    kolomDefaultKasBank.accessor("urutan", {
      header: "Urutan",
      cell: (c) => strip(c.getValue()),
    }),
  ]),
  urut: ["jenis", "urutan"],
  urutBawaan: "jenis",
  isian: (rekam) => [
    portAktif,
    {
      jenis: "pilihan",
      nama: "jenis",
      label: "Jenis",
      opsi: [
        { value: "KAS", label: "Kas" },
        { value: "BANK", label: "Bank" },
      ],
      bawaan: "KAS",
    },
    fkAkun("akun_id", "Akun", true, rekam !== null),
    angka("urutan", "Urutan", 0),
  ],
}
