import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import { ComboboxFK } from "@/components/combobox-fk"
import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { STATUS, StatusBadge, type Status } from "@/components/status-badge"
import {
  KotakCari,
  kolomUntuk,
  Paginasi,
  TabelData,
  type Urut,
} from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { formatTanggal, tanggalOpsional, uraiTanggal } from "@/lib/format"

export const Route = createFileRoute("/$port/katalog")({
  staticData: { title: "Katalog Komponen" },
  beforeLoad: () => {
    if (!import.meta.env.DEV) throw notFound()
  },
  component: Katalog,
})

const WARNA = [
  { nama: "primary", kelas: "bg-primary" },
  { nama: "secondary", kelas: "bg-secondary" },
  { nama: "muted", kelas: "bg-muted" },
  { nama: "destructive", kelas: "bg-destructive" },
  { nama: "success", kelas: "bg-success" },
  { nama: "warning", kelas: "bg-warning" },
  { nama: "info", kelas: "bg-info" },
]

const TOAST = [
  { label: "Berhasil", type: "success", title: "Pengguna disimpan" },
  { label: "Info", type: "info", title: "Data diperbarui oleh pengguna lain" },
  { label: "Peringatan", type: "warning", title: "Sesi akan berakhir" },
  { label: "Gagal", type: "error", title: "Gagal menyimpan" },
]

type Contoh = {
  id: number
  kode: string
  nama: string
  nilai: string
  aktif: boolean
}
const CONTOH: Contoh[] = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  kode: `C${String(i + 1).padStart(3, "0")}`,
  nama: `Contoh ${["Alfa", "Beta", "Gama", "Delta"][i % 4]} ${i + 1}`,
  nilai: (1234567.89 * (i + 1)).toLocaleString("id-ID", {
    minimumFractionDigits: 2,
  }),
  aktif: i % 5 !== 0,
}))
const kolom = kolomUntuk<Contoh>()
const KOLOM = kolom.columns([
  kolom.accessor("kode", { header: "Kode" }),
  kolom.accessor("nama", { header: "Nama" }),
  kolom.accessor("nilai", {
    header: "Nilai",
    cell: (c) => (
      <span className="block text-right tabular-nums">{c.getValue()}</span>
    ),
  }),
  kolom.accessor("aktif", {
    header: "Status",
    cell: (c) => <StatusBadge status={c.getValue() ? "Aktif" : "Nonaktif"} />,
  }),
])
const KEADAAN = ["Normal", "Memuat", "Kosong", "Gagal"] as const

function Katalog() {
  const [tanggal, setTanggal] = React.useState("")

  return (
    <div className="flex max-w-4xl flex-col gap-8">
      <h1 className="text-lg font-semibold">Katalog Komponen</h1>

      <Bagian judul="Warna">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {WARNA.map((w) => (
            <div key={w.nama} className="flex items-center gap-2 text-sm">
              <span className={`size-8 rounded-md border ${w.kelas}`} />
              {w.nama}
            </div>
          ))}
        </div>
      </Bagian>

      <Bagian judul="Tipografi">
        <p className="text-lg font-semibold">Judul halaman</p>
        <p className="text-base font-medium">Judul bagian</p>
        <p className="text-sm">Isi, label, sel tabel</p>
        <p className="text-xs text-muted-foreground">Keterangan</p>
        <p className="w-40 text-right text-sm tabular-nums">1.234.567,89</p>
      </Bagian>

      <Bagian judul="Tombol">
        <div className="flex flex-wrap gap-2">
          <Button>Simpan</Button>
          <Button variant="secondary">Cetak</Button>
          <Button variant="outline">Batal</Button>
          <Button variant="ghost">Filter</Button>
          <Button variant="destructive">Hapus</Button>
          <Button variant="link">Tautan</Button>
          <Button disabled>Nonaktif</Button>
          <Button disabled>
            <Spinner /> Menyimpan…
          </Button>
        </div>
      </Bagian>

      <Bagian judul="Status">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(STATUS) as Status[]).map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </Bagian>

      <Bagian judul="Field">
        <div className="grid max-w-md gap-4">
          <Field>
            <FieldLabel htmlFor="k-username">Username *</FieldLabel>
            <Input id="k-username" placeholder="mis. budi" />
            <FieldDescription>Huruf kecil tanpa spasi.</FieldDescription>
          </Field>
          <Field data-invalid>
            <FieldLabel htmlFor="k-password">Password *</FieldLabel>
            <Input
              id="k-password"
              type="password"
              defaultValue="pendek"
              aria-invalid
            />
            <FieldError>Password minimal 12 karakter.</FieldError>
          </Field>
          <Field data-disabled>
            <FieldLabel htmlFor="k-port">Port</FieldLabel>
            <Input id="k-port" defaultValue="SUB01" disabled />
          </Field>
        </div>
      </Bagian>

      <Bagian judul="Input Tanggal">
        <div className="grid max-w-md gap-2">
          <Isian
            id="k-tanggal"
            label="Tanggal"
            galat={
              tanggal && !uraiTanggal(tanggal)
                ? { type: "format", message: "Format tanggal dd/mm/yyyy" }
                : undefined
            }
          >
            <InputTanggal
              id="k-tanggal"
              value={tanggal}
              onChange={setTanggal}
              invalid={Boolean(tanggal && !uraiTanggal(tanggal))}
            />
          </Isian>
          <p className="text-xs text-muted-foreground">
            Dikirim ke API: {uraiTanggal(tanggal) ?? "—"} · ditampilkan:{" "}
            {formatTanggal(uraiTanggal(tanggal)) || "—"}
          </p>
          <InputTanggal
            id="k-tanggal-nonaktif"
            value="11/12/2026"
            onChange={() => {}}
            disabled
          />
        </div>
      </Bagian>

      <ContohAngka />
      <ContohLipat />
      <ContohTabel />
      <ContohForm />

      <Bagian judul="Keadaan">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-2/3" />
          </div>
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Belum ada pengguna</EmptyTitle>
              <EmptyDescription>
                Pengguna yang ditambahkan akan muncul di sini.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button>
                <PlusIcon /> Tambah Pengguna
              </Button>
            </EmptyContent>
          </Empty>
          <TanpaAkses nama="Audit Log" />
        </div>
      </Bagian>

      <Bagian judul="Toast">
        <div className="flex flex-wrap gap-2">
          {TOAST.map((t) => (
            <Button
              key={t.type}
              variant="outline"
              onClick={() => toast.add({ title: t.title, type: t.type })}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </Bagian>
    </div>
  )
}

function ContohTabel() {
  const [keadaan, setKeadaan] =
    React.useState<(typeof KEADAAN)[number]>("Normal")
  const [q, setQ] = React.useState("")
  const [urut, setUrut] = React.useState<Urut>({ sort: "kode", order: "asc" })
  const [page, setPage] = React.useState(1)
  const cari = React.useCallback((v: string) => {
    setQ(v)
    setPage(1)
  }, [])

  const tersaring = CONTOH.filter((c) =>
    c.nama.toLowerCase().includes(q.toLowerCase())
  ).sort((a, b) => {
    const k = urut.sort as "kode" | "nama"
    return (a[k] < b[k] ? -1 : 1) * (urut.order === "asc" ? 1 : -1)
  })
  const limit = 10
  const meta = {
    page,
    limit,
    total: tersaring.length,
    totalPages: Math.max(1, Math.ceil(tersaring.length / limit)),
  }
  const data =
    keadaan === "Kosong"
      ? []
      : tersaring.slice((page - 1) * limit, page * limit)

  return (
    <Bagian judul="Tabel Data (contoh data fiktif)">
      <div className="flex flex-wrap gap-2">
        {KEADAAN.map((k) => (
          <Button
            key={k}
            size="sm"
            variant={keadaan === k ? "default" : "outline"}
            onClick={() => setKeadaan(k)}
          >
            {k}
          </Button>
        ))}
      </div>
      <HalamanList
        judul="Daftar Contoh"
        aksi={
          <Button>
            <PlusIcon />
            Tambah Contoh
          </Button>
        }
        filter={<KotakCari nilai={q} onCari={cari} placeholder="Cari nama…" />}
      >
        <TabelData
          kolom={KOLOM}
          data={keadaan === "Memuat" ? undefined : data}
          status={
            keadaan === "Memuat"
              ? "pending"
              : keadaan === "Gagal"
                ? "error"
                : "success"
          }
          onCobaLagi={() => setKeadaan("Normal")}
          urut={urut}
          urutBisa={["kode", "nama"]}
          onUrut={(k) =>
            setUrut((u) => ({
              sort: k,
              order: u.sort === k && u.order === "asc" ? "desc" : "asc",
            }))
          }
          onBaris={(c) => toast.add({ title: `Baris ${c.kode} dibuka` })}
          kosong={
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>Belum ada data</EmptyTitle>
                <EmptyDescription>
                  Data yang ditambahkan akan muncul di sini.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          }
        />
        {keadaan === "Normal" && <Paginasi meta={meta} onHalaman={setPage} />}
      </HalamanList>
    </Bagian>
  )
}

const skemaContoh = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi"),
  tanggal: tanggalOpsional,
  atasan: z.number().nullable(),
  aktif: z.boolean(),
})

function ContohForm() {
  const [buka, setBuka] = React.useState(false)
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const form = useForm<
    z.input<typeof skemaContoh>,
    unknown,
    z.output<typeof skemaContoh>
  >({
    resolver: zodResolver(skemaContoh),
    defaultValues: { nama: "", tanggal: "", atasan: null, aktif: true },
  })
  const { errors, isDirty } = form.formState

  function tutup() {
    setBuka(false)
    form.reset()
  }

  return (
    <Bagian judul="Form Sheet & Konfirmasi">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setBuka(true)}>
          Buka form contoh
        </Button>
        <Button variant="destructive" onClick={() => setTanyaHapus(true)}>
          Konfirmasi hapus
        </Button>
      </div>
      <FormSheet
        open={buka}
        onTutup={tutup}
        judul="Tambah Contoh"
        deskripsi="Klik Simpan dengan Nama kosong untuk melihat error; ubah isian lalu Batal untuk konfirmasi buang perubahan."
        kotor={isDirty}
        menyimpan={false}
        bisaSimpan
        onSubmit={form.handleSubmit((d) => {
          toast.add({
            title: `Tersimpan (contoh): ${d.nama}, ${d.tanggal ?? "tanpa tanggal"}`,
            type: "success",
          })
          tutup()
        })}
      >
        <Isian id="k-nama" label="Nama" wajib galat={errors.nama}>
          <Input
            id="k-nama"
            aria-invalid={Boolean(errors.nama)}
            {...form.register("nama")}
          />
        </Isian>
        <Isian id="k-tgl" label="Tanggal" galat={errors.tanggal}>
          <Controller
            control={form.control}
            name="tanggal"
            render={({ field }) => (
              <InputTanggal
                id="k-tgl"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={Boolean(errors.tanggal)}
              />
            )}
          />
        </Isian>
        <Isian
          id="k-atasan"
          label="Atasan (data karyawan sungguhan)"
          galat={errors.atasan}
        >
          <Controller
            control={form.control}
            name="atasan"
            render={({ field }) => (
              <ComboboxFK<{ id: number; nik: string; nama: string }>
                id="k-atasan"
                slug="employee"
                nilai={field.value}
                onUbah={field.onChange}
                label={(k) => `${k.nik} — ${k.nama}`}
              />
            )}
          />
        </Isian>
        <Field orientation="horizontal">
          <Controller
            control={form.control}
            name="aktif"
            render={({ field }) => (
              <Switch
                id="k-aktif"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
          <FieldLabel htmlFor="k-aktif">Aktif</FieldLabel>
        </Field>
      </FormSheet>
      <Konfirmasi
        open={tanyaHapus}
        judul="Hapus contoh?"
        deskripsi={
          <>
            <strong>Contoh Alfa 1</strong> akan dihapus permanen.
          </>
        }
        aksi="Hapus"
        destruktif
        onYa={() => {
          setTanyaHapus(false)
          toast.add({ title: "Terhapus (contoh)", type: "success" })
        }}
        onBatal={() => setTanyaHapus(false)}
      />
    </Bagian>
  )
}

function ContohAngka() {
  const [uang, setUang] = React.useState<string | null>("1500000.0000")
  const [persen, setPersen] = React.useState<string | null>("2.5")
  const [bulat, setBulat] = React.useState<string | null>("6000")

  return (
    <Bagian judul="Isian Angka">
      <div className="grid max-w-md gap-4">
        <Isian id="k-uang" label="Batas Max. Piutang (Rp)">
          <InputAngka id="k-uang" value={uang} onChange={setUang} />
        </Isian>
        <Isian id="k-persen" label="Diskon (%)">
          <InputAngka id="k-persen" value={persen} onChange={setPersen} />
        </Isian>
        <Isian id="k-bulat" label="Perhitungan Berat Volume (tanpa desimal)">
          <InputAngka
            id="k-bulat"
            value={bulat}
            onChange={setBulat}
            desimal={0}
          />
        </Isian>
        <p className="text-xs text-muted-foreground">
          Dikirim ke API: {JSON.stringify(uang)} · {JSON.stringify(persen)} ·{" "}
          {JSON.stringify(bulat)}
        </p>
        <InputAngka value="12.3456" onChange={() => {}} invalid />
        <InputAngka value="1500000" onChange={() => {}} disabled />
      </div>
    </Bagian>
  )
}

const LIPAT = ["data", "outgoing", "pajak"]

function ContohLipat() {
  const lipat = useLipatan(LIPAT, ["data"])
  const [galat, setGalat] = React.useState(false)

  return (
    <Bagian judul="Bagian yang Bisa Dilipat">
      <div className="flex max-w-xl flex-col gap-3">
        <Field orientation="horizontal">
          <Switch id="k-galat" checked={galat} onCheckedChange={setGalat} />
          <FieldLabel htmlFor="k-galat">
            Simulasikan galat di bagian Informasi Pajak
          </FieldLabel>
        </Field>
        <TombolLipatSemua
          semuaTerbuka={lipat.semuaTerbuka}
          onUbah={lipat.ubahSemua}
        />
        <BagianLipat
          judul="Data"
          terbuka={lipat.terbuka("data")}
          onUbah={(b) => lipat.ubah("data", b)}
        >
          <Isian id="k-l-nama" label="Nama" wajib>
            <Input id="k-l-nama" defaultValue="PT CONTOH JAYA" />
          </Isian>
        </BagianLipat>
        <BagianLipat
          judul="Outgoing"
          terbuka={lipat.terbuka("outgoing")}
          onUbah={(b) => lipat.ubah("outgoing", b)}
        >
          <Isian id="k-l-batas" label="Batas Max. Piutang (Rp)">
            <Input id="k-l-batas" defaultValue="0" />
          </Isian>
        </BagianLipat>
        <BagianLipat
          judul="Informasi Pajak"
          terbuka={lipat.terbuka("pajak")}
          onUbah={(b) => lipat.ubah("pajak", b)}
          galat={galat}
        >
          <Isian
            id="k-l-npwp"
            label="Nomor NPWP / KTP"
            galat={
              galat
                ? { type: "contoh", message: "Format NPWP tidak valid" }
                : undefined
            }
          >
            <Input id="k-l-npwp" aria-invalid={galat} defaultValue="12.3" />
          </Isian>
        </BagianLipat>
      </div>
    </Bagian>
  )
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
