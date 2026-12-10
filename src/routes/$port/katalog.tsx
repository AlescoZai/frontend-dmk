import type * as React from "react"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { PlusIcon } from "lucide-react"

import { STATUS, StatusBadge, type Status } from "@/components/status-badge"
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
import { toast } from "@/components/ui/toast"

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

function Katalog() {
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
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Gagal memuat data</EmptyTitle>
              <EmptyDescription>
                Periksa koneksi lalu coba lagi.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button variant="outline">Coba lagi</Button>
            </EmptyContent>
          </Empty>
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
