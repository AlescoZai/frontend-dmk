import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { ComboboxFK } from "@/components/combobox-fk"
import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge } from "@/components/status-badge"
import {
  KotakCari,
  kolomUntuk,
  Paginasi,
  TabelData,
} from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { api, apiDaftar, ApiError } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { formatTanggal, tanggalOpsional, teksOpsional } from "@/lib/format"
import { KONFLIK, terapkanError, PESAN_TELEPON, emailValid, teleponValid } from "@/lib/form"
import { useIzin } from "@/lib/izin"

type Karyawan = components["schemas"]["employee"]
type Cari = {
  page?: number
  sort?: string
  order?: "desc"
  q?: string
  status?: "aktif" | "nonaktif"
}

const MENU = "SYS.KARYAWAN"
const URUT = ["nik", "nama", "jabatan"]
const STATUS = [
  { value: "semua", label: "Semua status" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
]

export const Route = createFileRoute("/$port/sistem/karyawan")({
  staticData: { title: "Karyawan" },
  validateSearch: (s: Record<string, unknown>): Cari => ({
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
    sort: URUT.includes(String(s.sort)) ? String(s.sort) : undefined,
    order: s.order === "desc" ? "desc" : undefined,
    q: s.q != null && String(s.q) !== "" ? String(s.q) : undefined,
    status:
      s.status === "aktif" || s.status === "nonaktif" ? s.status : undefined,
  }),
  component: HalamanKaryawan,
})

const kolom = kolomUntuk<Karyawan>()
const KOLOM = kolom.columns([
  kolom.accessor("nik", { header: "NIK" }),
  kolom.accessor("nama", { header: "Nama" }),
  kolom.accessor("jabatan", {
    header: "Jabatan",
    cell: (c) => c.getValue() ?? "—",
  }),
  kolom.accessor("no_hp", {
    header: "No. HP",
    cell: (c) => c.getValue() ?? "—",
  }),
  kolom.accessor("is_aktif", {
    header: "Status",
    cell: (c) => <StatusBadge status={c.getValue() ? "Aktif" : "Nonaktif"} />,
  }),
])

function HalamanKaryawan() {
  const bisa = useIzin()
  return bisa(MENU, "VIEW") ? (
    <DaftarKaryawan />
  ) : (
    <TanpaAkses nama="Karyawan" />
  )
}

function DaftarKaryawan() {
  const cari = Route.useSearch()
  const navigate = Route.useNavigate()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const bisa = useIzin()
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const [buka, setBuka] = React.useState<Karyawan | "baru" | null>(null)

  const sort = cari.sort ?? "nama"
  const order = cari.order ?? "asc"
  const params = {
    port_id: portId,
    page: cari.page ?? 1,
    sort,
    order,
    q: cari.q,
    is_aktif: cari.status ? cari.status === "aktif" : undefined,
  }
  const daftar = useQuery({
    queryKey: ["employee", params],
    queryFn: () => apiDaftar<Karyawan>("/employee", params),
    placeholderData: keepPreviousData,
  })

  const ubahCari = React.useCallback(
    (ubah: Partial<Cari>) =>
      void navigate({ search: (s) => ({ ...s, page: undefined, ...ubah }) }),
    [navigate]
  )
  const tambah = bisa(MENU, "ADD") && (
    <Button onClick={() => setBuka("baru")}>
      <PlusIcon />
      Tambah Karyawan
    </Button>
  )

  return (
    <HalamanList
      judul="Karyawan"
      aksi={tambah}
      filter={
        <>
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => ubahCari({ q: q || undefined })}
            placeholder="Cari NIK, nama, jabatan…"
          />
          <Select
            items={STATUS}
            value={cari.status ?? "semua"}
            onValueChange={(v) =>
              ubahCari({
                status: v === "semua" ? undefined : (v as Cari["status"]),
              })
            }
          >
            <SelectTrigger aria-label="Filter status" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
    >
      <TabelData
        kolom={KOLOM}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        urut={{ sort, order }}
        urutBisa={URUT}
        onUrut={(k) =>
          ubahCari({
            sort: k === "nama" ? undefined : k,
            order: sort === k && order === "asc" ? "desc" : undefined,
          })
        }
        onBaris={setBuka}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {cari.q || cari.status
                  ? "Tidak ada karyawan yang cocok"
                  : "Belum ada karyawan"}
              </EmptyTitle>
              <EmptyDescription>
                {cari.q || cari.status
                  ? "Ubah kata kunci atau filter status."
                  : `Karyawan port ${port} yang ditambahkan akan muncul di sini.`}
              </EmptyDescription>
            </EmptyHeader>
            {!cari.q && !cari.status && tambah && (
              <EmptyContent>{tambah}</EmptyContent>
            )}
          </Empty>
        }
      />
      <Paginasi
        meta={daftar.data?.meta}
        onHalaman={(p) =>
          void navigate({
            search: (s) => ({ ...s, page: p > 1 ? p : undefined }),
          })
        }
      />
      {buka !== null && (
        <FormKaryawan
          key={buka === "baru" ? "baru" : buka.id}
          karyawan={buka === "baru" ? null : buka}
          portId={portId}
          onTutup={() => setBuka(null)}
        />
      )}
    </HalamanList>
  )
}

const skema = z
  .object({
    nik: z
      .string()
      .trim()
      .min(1, "NIK wajib diisi")
      .max(30, "Maksimal 30 karakter"),
    nama: z
      .string()
      .trim()
      .min(1, "Nama wajib diisi")
      .max(150, "Maksimal 150 karakter"),
    port_id: z.number({ error: "Port wajib dipilih" }),
    jabatan: teksOpsional(100),
    supervisor_id: z.number().nullable(),
    no_hp: z
      .string()
      .trim()
      .min(1, "No. HP wajib diisi")
      .max(30, "Maksimal 30 karakter")
      .refine(teleponValid, PESAN_TELEPON),
    email: z
      .string()
      .trim()
      .min(1, "Email wajib diisi")
      .max(100, "Maksimal 100 karakter")
      .refine(emailValid, "Format email tidak valid"),
    tgl_masuk: tanggalOpsional,
    tgl_keluar: tanggalOpsional,
    is_aktif: z.boolean(),
    updated_at: z.string().nullable(),
  })
  .refine((d) => !d.tgl_masuk || !d.tgl_keluar || d.tgl_keluar >= d.tgl_masuk, {
    path: ["tgl_keluar"],
    message: "Tidak boleh sebelum Tgl Masuk",
  })

const nilaiAwal = (k: Karyawan | null, portId: number) => ({
  nik: k?.nik ?? "",
  nama: k?.nama ?? "",
  port_id: k?.port_id ?? portId,
  jabatan: k?.jabatan ?? "",
  supervisor_id: k?.supervisor_id ?? null,
  no_hp: k?.no_hp ?? "",
  email: k?.email ?? "",
  tgl_masuk: formatTanggal(k?.tgl_masuk),
  tgl_keluar: formatTanggal(k?.tgl_keluar),
  is_aktif: k?.is_aktif ?? true,
  updated_at: k?.updated_at ?? null,
})

function FormKaryawan({
  karyawan,
  portId,
  onTutup,
}: {
  karyawan: Karyawan | null
  portId: number
  onTutup: () => void
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const { me } = Route.useRouteContext()
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const baru = karyawan === null
  const bisaSimpan = bisa(MENU, baru ? "ADD" : "EDIT")
  const portItems = me.port_akses.map((p) => ({
    value: p.id,
    label: `${p.inisial} — ${p.nama}`,
  }))

  const form = useForm<z.input<typeof skema>, unknown, z.output<typeof skema>>({
    resolver: zodResolver(skema),
    defaultValues: nilaiAwal(karyawan, portId),
  })
  const { errors, isDirty } = form.formState

  async function selesai(pesan: string) {
    await queryClient.invalidateQueries({ queryKey: ["employee"] })
    toast.add({ title: pesan, type: "success" })
    onTutup()
  }

  const simpan = useMutation({
    mutationFn: (body: z.output<typeof skema>) =>
      baru
        ? api<Karyawan>("/employee", { method: "POST", body })
        : api<Karyawan>(`/employee/${karyawan.id}`, { method: "PATCH", body }),
    onSuccess: () =>
      selesai(baru ? "Karyawan ditambahkan" : "Karyawan disimpan"),
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Karyawan>(`/employee/${karyawan?.id}`),
    onSuccess: (terbaru) => {
      form.reset(nilaiAwal(terbaru, portId))
      void queryClient.invalidateQueries({ queryKey: ["employee"] })
    },
    onError: (e) => terapkanError(form, e),
  })
  const hapus = useMutation({
    mutationFn: () => api(`/employee/${karyawan?.id}`, { method: "DELETE" }),
    onSuccess: () => selesai("Karyawan dihapus"),
    onError: (e) => {
      setTanyaHapus(false)
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal menghapus.",
        type: "error",
      })
    },
  })

  return (
    <>
      <FormSheet
        open
        onTutup={onTutup}
        judul={
          baru ? "Tambah Karyawan" : bisaSimpan ? "Ubah Karyawan" : "Karyawan"
        }
        kotor={isDirty}
        menyimpan={simpan.isPending}
        bisaSimpan={bisaSimpan}
        galat={errors.root?.message}
        onMuatUlang={
          errors.root?.type === KONFLIK ? () => muatUlang.mutate() : undefined
        }
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
        aksiKiri={
          !baru &&
          bisa(MENU, "DELETE") && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setTanyaHapus(true)}
            >
              <Trash2Icon />
              Hapus
            </Button>
          )
        }
      >
        <fieldset disabled={!bisaSimpan} className="contents">
          <Isian id="nik" label="NIK" wajib galat={errors.nik}>
            <Input
              id="nik"
              aria-invalid={Boolean(errors.nik)}
              {...form.register("nik")}
            />
          </Isian>
          <Isian id="nama" label="Nama" wajib galat={errors.nama}>
            <Input
              id="nama"
              aria-invalid={Boolean(errors.nama)}
              {...form.register("nama")}
            />
          </Isian>
          <Isian id="port_id" label="Port" wajib galat={errors.port_id}>
            <Controller
              control={form.control}
              name="port_id"
              render={({ field }) => (
                <Select
                  items={portItems}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={!bisaSimpan}
                >
                  <SelectTrigger id="port_id" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {portItems.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Isian>
          <Isian id="jabatan" label="Jabatan" galat={errors.jabatan}>
            <Input
              id="jabatan"
              aria-invalid={Boolean(errors.jabatan)}
              {...form.register("jabatan")}
            />
          </Isian>
          <Isian id="supervisor_id" label="Atasan" galat={errors.supervisor_id}>
            <Controller
              control={form.control}
              name="supervisor_id"
              render={({ field }) => (
                <ComboboxFK<Karyawan>
                  id="supervisor_id"
                  slug="employee"
                  nilai={field.value}
                  onUbah={field.onChange}
                  label={(k) => `${k.nik} — ${k.nama}`}
                  filter={{ is_aktif: true, id__ne: karyawan?.id }}
                  disabled={!bisaSimpan}
                  invalid={Boolean(errors.supervisor_id)}
                />
              )}
            />
          </Isian>
          <Isian id="no_hp" label="No. HP" wajib galat={errors.no_hp}>
            <Input
              id="no_hp"
              type="tel"
              aria-invalid={Boolean(errors.no_hp)}
              {...form.register("no_hp")}
            />
          </Isian>
          <Isian id="email" label="Email" wajib galat={errors.email}>
            <Input
              id="email"
              type="email"
              aria-invalid={Boolean(errors.email)}
              {...form.register("email")}
            />
          </Isian>
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["tgl_masuk", "Tgl Masuk"],
                ["tgl_keluar", "Tgl Keluar"],
              ] as const
            ).map(([nama, label]) => (
              <Isian key={nama} id={nama} label={label} galat={errors[nama]}>
                <Controller
                  control={form.control}
                  name={nama}
                  render={({ field }) => (
                    <InputTanggal
                      id={nama}
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      disabled={!bisaSimpan}
                      invalid={Boolean(errors[nama])}
                    />
                  )}
                />
              </Isian>
            ))}
          </div>
          <Field orientation="horizontal">
            <Controller
              control={form.control}
              name="is_aktif"
              render={({ field }) => (
                <Switch
                  id="is_aktif"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!bisaSimpan}
                />
              )}
            />
            <FieldLabel htmlFor="is_aktif">Aktif</FieldLabel>
          </Field>
        </fieldset>
      </FormSheet>
      <Konfirmasi
        open={tanyaHapus}
        judul="Hapus karyawan?"
        deskripsi={
          <>
            <strong>{karyawan?.nama}</strong> akan dihapus permanen. Karyawan
            yang sudah keluar sebaiknya cukup dinonaktifkan.
          </>
        }
        aksi="Hapus"
        destruktif
        memproses={hapus.isPending}
        onYa={() => hapus.mutate()}
        onBatal={() => setTanyaHapus(false)}
      />
    </>
  )
}
