import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useParams, useRouteContext } from "@tanstack/react-router"
import { PlusIcon, Trash2Icon } from "lucide-react"
import {
  Controller,
  useForm,
  useWatch,
  type FieldError,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form"
import { z } from "zod"

import { ComboboxFK } from "@/components/combobox-fk"
import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge } from "@/components/status-badge"
import { KotakCari, Paginasi, TabelData } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { api, apiDaftar, ApiError } from "@/lib/api"
import type { CariMaster } from "@/lib/cari"
import {
  formatTanggal,
  hariIni,
  tanggalOpsional,
  teksOpsional,
  uraiTanggal,
} from "@/lib/format"
import {
  KONFLIK,
  PESAN_TELEPON,
  teleponValid,
  terapkanError,
} from "@/lib/form"
import { useIzin } from "@/lib/izin"

export type Rekam = { id?: number; updated_at?: string | null } & Record<
  string,
  unknown
>
type Baris = { id: number } & Rekam
type Opsi = { value: string | number; label: string }
type Dasar = { nama: string; label: string; petunjuk?: string; wajib?: boolean }

export type IsianMaster = Dasar &
  (
    | { jenis: "kode-otomatis" }
    | {
        jenis: "teks"
        maks: number
        tipe?: "email" | "tel"
        saran?: string[]
      }
    | { jenis: "teks-panjang" }
    | { jenis: "pilihan"; opsi: Opsi[]; bawaan: string | number }
    | {
        jenis: "fk"
        slug: string
        labelFk: (r: Baris) => string
        filter?: Record<string, string | number | boolean | undefined>
        filterDari?: Record<string, string>
        nonaktif?: boolean
        perPort?: boolean
      }
    | { jenis: "ya-tidak"; bawaan?: boolean }
    | { jenis: "port-aktif" }
    | { jenis: "angka"; persen?: boolean; desimal?: number }
    | { jenis: "tanggal" }
  )

export type KonfigMaster<T extends Rekam> = {
  slug: string
  menu: string
  judul: string
  nama: string
  perPort?: boolean
  idDari?: (rekam: T) => string
  kolom: React.ComponentProps<typeof TabelData<T>>["kolom"]
  urut: string[]
  urutBawaan: string
  placeholderCari?: string
  kolomNama?: keyof T & string
  isian: (rekam: T | null) => IsianMaster[]
  kunci?: (rekam: T) => string | undefined
}

const idUrl = <T extends Rekam>(cfg: KonfigMaster<T>, rekam: T) =>
  cfg.idDari ? cfg.idDari(rekam) : String(rekam.id)

export const YA_TIDAK = (v: unknown) => (v ? "Ya" : "Tidak")

export function LabelFK({
  slug,
  id,
  label,
}: {
  slug: string
  id: number | null | undefined
  label: (r: Baris) => string
}) {
  const q = useQuery({
    queryKey: [slug, id],
    queryFn: () => api<Baris>(`/${slug}/${id}`),
    enabled: id != null,
    staleTime: 60_000,
  })
  if (id == null) return "—"
  return q.data ? label(q.data) : "…"
}

export function StatusAktif({ aktif }: { aktif: unknown }) {
  return <StatusBadge status={aktif ? "Aktif" : "Nonaktif"} />
}

export function skemaDari(isian: IsianMaster[]) {
  const bentuk: Record<string, z.ZodType> = {
    updated_at: z.string().nullable(),
  }
  for (const i of isian) {
    if (i.jenis === "teks" || i.jenis === "teks-panjang") {
      const maks = i.jenis === "teks" ? i.maks : 65535
      let s: z.ZodType = i.wajib
        ? z
            .string()
            .trim()
            .min(1, `${i.label} wajib diisi`)
            .max(maks, `Maksimal ${maks} karakter`)
        : teksOpsional(maks)
      if (i.jenis === "teks" && i.tipe === "email") {
        s = s.refine(
          (v) => !v || z.email().safeParse(v).success,
          "Format email tidak valid"
        )
      }
      if (i.jenis === "teks" && i.tipe === "tel") {
        s = s.refine((v) => !v || teleponValid(v as string), PESAN_TELEPON)
      }
      bentuk[i.nama] = s
    } else if (i.jenis === "fk") {
      bentuk[i.nama] = i.wajib
        ? z.number({ error: `${i.label} wajib dipilih` })
        : z.number().nullable()
    } else if (i.jenis === "pilihan") {
      bentuk[i.nama] = z.union([z.string(), z.number()])
    } else if (i.jenis === "ya-tidak") {
      bentuk[i.nama] = z.boolean()
    } else if (i.jenis === "port-aktif") {
      bentuk[i.nama] = z.number()
    } else if (i.jenis === "tanggal") {
      bentuk[i.nama] = i.wajib
        ? z
            .string()
            .trim()
            .refine((t) => uraiTanggal(t) !== null, "Format tanggal dd/mm/yyyy")
            .transform((t) => uraiTanggal(t))
        : tanggalOpsional
    } else if (i.jenis === "angka") {
      bentuk[i.nama] = z
        .string()
        .nullable()
        .transform((v) => v ?? "0")
        .refine((v) => !i.persen || Number(v) <= 100, "Maksimal 100")
    }
  }
  return z.object(bentuk)
}

export function nilaiAwal(
  isian: IsianMaster[],
  r: Baris | null,
  portId: number
) {
  const v: Record<string, unknown> = { updated_at: r?.updated_at ?? null }
  for (const i of isian) {
    const lama = r?.[i.nama]
    if (i.jenis === "teks" || i.jenis === "teks-panjang") v[i.nama] = lama ?? ""
    else if (i.jenis === "pilihan") v[i.nama] = lama ?? i.bawaan
    else if (i.jenis === "fk") v[i.nama] = lama ?? null
    else if (i.jenis === "ya-tidak") v[i.nama] = lama ?? i.bawaan ?? true
    else if (i.jenis === "port-aktif") v[i.nama] = lama ?? portId
    else if (i.jenis === "angka") v[i.nama] = lama ?? "0"
    else if (i.jenis === "tanggal")
      v[i.nama] = formatTanggal(
        (lama as string | undefined) ??
          hariIni(Intl.DateTimeFormat().resolvedOptions().timeZone)
      )
  }
  return v
}

type PropsDaftar<T extends Rekam> = {
  cfg: KonfigMaster<T>
  cari: CariMaster
  onCari: (ubah: Partial<CariMaster>) => void
  onBuka?: (rekam: T | "baru") => void
}

export function HalamanMaster<T extends Rekam>(props: PropsDaftar<T>) {
  const bisa = useIzin()
  if (!bisa(props.cfg.menu, "VIEW"))
    return <TanpaAkses nama={props.cfg.judul} />
  return <DaftarMaster {...props} />
}

function DaftarMaster<T extends Rekam>({
  cfg,
  cari,
  onCari,
  onBuka,
}: PropsDaftar<T>) {
  const bisa = useIzin()
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const [buka, setBuka] = React.useState<T | "baru" | null>(null)

  const sort = cari.sort ?? cfg.urutBawaan
  const order = cari.order ?? "asc"
  const params = {
    port_id: cfg.perPort ? portId : undefined,
    page: cari.page ?? 1,
    sort,
    order,
    q: cari.q,
  }
  const daftar = useQuery({
    queryKey: [cfg.slug, params],
    queryFn: () => apiDaftar<T>(`/${cfg.slug}`, params),
    placeholderData: keepPreviousData,
  })

  const tambah = bisa(cfg.menu, "ADD") && (
    <Button onClick={() => (onBuka ?? setBuka)("baru")}>
      <PlusIcon />
      Tambah {cfg.nama}
    </Button>
  )

  return (
    <HalamanList
      judul={cfg.judul}
      aksi={tambah}
      filter={
        cfg.placeholderCari && (
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => onCari({ q: q || undefined, page: undefined })}
            placeholder={cfg.placeholderCari}
          />
        )
      }
    >
      <TabelData
        kolom={cfg.kolom}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        urut={{ sort, order }}
        urutBisa={cfg.urut}
        onUrut={(k) =>
          onCari({
            sort: k === cfg.urutBawaan ? undefined : k,
            order: sort === k && order === "asc" ? "desc" : undefined,
            page: undefined,
          })
        }
        onBaris={onBuka ?? setBuka}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {cari.q
                  ? `Tidak ada ${cfg.nama.toLowerCase()} yang cocok`
                  : `Belum ada ${cfg.nama.toLowerCase()}`}
              </EmptyTitle>
              <EmptyDescription>
                {cari.q
                  ? "Ubah kata kunci pencarian."
                  : `${cfg.judul}${cfg.perPort ? ` port ${port}` : ""} yang ditambahkan akan muncul di sini.`}
              </EmptyDescription>
            </EmptyHeader>
            {!cari.q && tambah && <EmptyContent>{tambah}</EmptyContent>}
          </Empty>
        }
      />
      <Paginasi
        meta={daftar.data?.meta}
        onHalaman={(p) => onCari({ page: p > 1 ? p : undefined })}
      />
      {buka !== null && (
        <FormMaster
          key={buka === "baru" ? "baru" : idUrl(cfg, buka)}
          cfg={cfg}
          rekam={buka === "baru" ? null : buka}
          portId={portId}
          onTutup={() => setBuka(null)}
        />
      )}
    </HalamanList>
  )
}

function FormMaster<T extends Rekam>({
  cfg,
  rekam,
  portId,
  onTutup,
}: {
  cfg: KonfigMaster<T>
  rekam: T | null
  portId: number
  onTutup: () => void
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const [isian] = React.useState(() => cfg.isian(rekam))
  const baru = rekam === null
  const terkunci = rekam ? cfg.kunci?.(rekam) : undefined
  const bisaSimpan = bisa(cfg.menu, baru ? "ADD" : "EDIT") && !terkunci
  const baris = rekam as Baris | null
  const url = rekam && `/${cfg.slug}/${idUrl(cfg, rekam)}`

  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(skemaDari(isian)) as Resolver<
      Record<string, unknown>
    >,
    defaultValues: nilaiAwal(isian, baris, portId),
  })
  const { errors, isDirty } = form.formState

  async function selesai(pesan: string) {
    await queryClient.invalidateQueries({ queryKey: [cfg.slug] })
    toast.add({ title: pesan, type: "success" })
    onTutup()
  }

  const simpan = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      url
        ? api(url, { method: "PATCH", body })
        : api(`/${cfg.slug}`, { method: "POST", body }),
    onSuccess: () =>
      selesai(baru ? `${cfg.nama} ditambahkan` : `${cfg.nama} disimpan`),
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Baris>(url!),
    onSuccess: (terbaru) => {
      form.reset(nilaiAwal(isian, terbaru, portId))
      void queryClient.invalidateQueries({ queryKey: [cfg.slug] })
    },
    onError: (e) => terapkanError(form, e),
  })
  const hapus = useMutation({
    mutationFn: () => api(url!, { method: "DELETE" }),
    onSuccess: () => selesai(`${cfg.nama} dihapus`),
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
          baru
            ? `Tambah ${cfg.nama}`
            : bisaSimpan
              ? `Ubah ${cfg.nama}`
              : cfg.nama
        }
        kotor={isDirty}
        menyimpan={simpan.isPending}
        bisaSimpan={bisaSimpan}
        galat={errors.root?.message ?? terkunci}
        onMuatUlang={
          errors.root?.type === KONFLIK ? () => muatUlang.mutate() : undefined
        }
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
        aksiKiri={
          !baru &&
          !terkunci &&
          bisa(cfg.menu, "DELETE") && (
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
          {isian.map((i) => (
            <Bidang
              key={i.nama}
              isian={i}
              form={form}
              rekam={baris}
              galat={errors[i.nama] as FieldError | undefined}
              bisaSimpan={bisaSimpan}
            />
          ))}
        </fieldset>
      </FormSheet>
      <Konfirmasi
        open={tanyaHapus}
        judul={`Hapus ${cfg.nama.toLowerCase()}?`}
        deskripsi={
          <>
            {cfg.kolomNama ? (
              <strong>{String(baris?.[cfg.kolomNama] ?? "")}</strong>
            ) : (
              `${cfg.nama} ini`
            )}{" "}
            akan dihapus permanen.
            {isian.some((i) => i.nama === "is_aktif") &&
              " Data yang sudah dipakai tidak bisa dihapus — cukup nonaktifkan."}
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

export function Bidang({
  isian: i,
  form,
  rekam,
  galat,
  bisaSimpan,
}: {
  isian: IsianMaster
  form: UseFormReturn<Record<string, unknown>>
  rekam: Baris | null
  galat?: FieldError
  bisaSimpan: boolean
}) {
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const asal = i.jenis === "fk" ? (i.filterDari ?? {}) : {}
  const portId = me.port_akses.find((x) => x.inisial === port)?.id
  const nilaiAsal = useWatch({
    control: form.control,
    name: Object.values(asal),
    disabled: !Object.keys(asal).length,
  }) as unknown[] | undefined
  const id = `m-${i.nama}`
  const petunjuk = i.petunjuk && (
    <FieldDescription>{i.petunjuk}</FieldDescription>
  )

  if (i.jenis === "ya-tidak") {
    return (
      <Field orientation="horizontal">
        <Controller
          control={form.control}
          name={i.nama}
          render={({ field }) => (
            <Switch
              id={id}
              checked={Boolean(field.value)}
              onCheckedChange={field.onChange}
              disabled={!bisaSimpan}
            />
          )}
        />
        <FieldLabel htmlFor={id}>{i.label}</FieldLabel>
      </Field>
    )
  }

  let kendali: React.ReactNode
  if (i.jenis === "kode-otomatis") {
    kendali = (
      <Input
        id={id}
        disabled
        value={rekam ? String(rekam[i.nama]) : "Otomatis"}
      />
    )
  } else if (i.jenis === "port-aktif") {
    const p = me.port_akses.find((x) => x.inisial === port)
    kendali = <Input id={id} disabled value={`${p?.inisial} — ${p?.nama}`} />
  } else if (i.jenis === "teks") {
    kendali = (
      <>
        <Input
          id={id}
          type={i.tipe ?? "text"}
          list={i.saran && `${id}-saran`}
          autoComplete={i.saran && "off"}
          aria-invalid={Boolean(galat)}
          {...form.register(i.nama)}
        />
        {i.saran && (
          <datalist id={`${id}-saran`}>
            {i.saran.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        )}
      </>
    )
  } else if (i.jenis === "angka") {
    kendali = (
      <Controller
        control={form.control}
        name={i.nama}
        render={({ field }) => (
          <InputAngka
            id={id}
            value={field.value as string | null}
            onChange={field.onChange}
            onBlur={field.onBlur}
            desimal={i.desimal}
            invalid={Boolean(galat)}
            disabled={!bisaSimpan}
          />
        )}
      />
    )
  } else if (i.jenis === "tanggal") {
    kendali = (
      <Controller
        control={form.control}
        name={i.nama}
        render={({ field }) => (
          <InputTanggal
            id={id}
            value={field.value as string}
            onChange={field.onChange}
            onBlur={field.onBlur}
            disabled={!bisaSimpan}
            invalid={Boolean(galat)}
          />
        )}
      />
    )
  } else if (i.jenis === "teks-panjang") {
    kendali = (
      <Textarea
        id={id}
        aria-invalid={Boolean(galat)}
        {...form.register(i.nama)}
      />
    )
  } else if (i.jenis === "pilihan") {
    kendali = (
      <Controller
        control={form.control}
        name={i.nama}
        render={({ field }) => (
          <Select<string | number>
            items={i.opsi}
            value={field.value as string | number}
            onValueChange={field.onChange}
            disabled={!bisaSimpan}
          >
            <SelectTrigger id={id} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {i.opsi.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    )
  } else {
    kendali = (
      <Controller
        control={form.control}
        name={i.nama}
        render={({ field }) => (
          <ComboboxFK<Baris>
            id={id}
            slug={i.slug}
            nilai={(field.value as number | null) ?? null}
            onUbah={field.onChange}
            label={i.labelFk}
            filter={{
              ...i.filter,
              ...(i.perPort ? { port_id: portId } : {}),
              ...Object.fromEntries(
                Object.keys(asal).map((k, n) => [
                  k,
                  (nilaiAsal?.[n] as number | null) ?? undefined,
                ])
              ),
            }}
            disabled={!bisaSimpan || i.nonaktif}
            invalid={Boolean(galat)}
          />
        )}
      />
    )
  }

  return (
    <Isian id={id} label={i.label} wajib={i.wajib} galat={galat}>
      {kendali}
      {petunjuk}
    </Isian>
  )
}

export const strip = (v: unknown) => (v == null || v === "" ? "—" : String(v))

// Data sensitif wajib diisi (permintaan bos): telepon, nama kontak,
// email, dan No. HP 1. Fax dan No. HP 2 tetap opsional.
export const ISIAN_KONTAK: IsianMaster[] = [
  { jenis: "teks", nama: "telp", label: "Telp", maks: 50, tipe: "tel", wajib: true },
  { jenis: "teks", nama: "fax", label: "Fax", maks: 50, tipe: "tel" },
  {
    jenis: "teks",
    nama: "kontak_person",
    label: "Kontak Person",
    maks: 100,
    wajib: true,
  },
  {
    jenis: "teks",
    nama: "email",
    label: "E-mail",
    maks: 100,
    tipe: "email",
    wajib: true,
  },
  {
    jenis: "teks",
    nama: "no_hp1",
    label: "No. HP 1",
    maks: 30,
    tipe: "tel",
    wajib: true,
  },
  { jenis: "teks", nama: "no_hp2", label: "No. HP 2", maks: 30, tipe: "tel" },
]

export const ISIAN_ALAMAT: IsianMaster[] = [
  { jenis: "teks-panjang", nama: "alamat", label: "Alamat", wajib: true },
  {
    jenis: "teks",
    nama: "kota",
    label: "Kota",
    maks: 100,
    wajib: true,
    petunjuk: "Nama kota alamat (bukan kode rute)",
  },
]

export const PPN_KATEGORI = [
  { value: "TIDAK_ADA", label: "Tidak Ada" },
  { value: "BESARAN_TERTENTU", label: "1 / 1.1%" },
  { value: "UMUM", label: "10 / 11%" },
]

export const TIPE_DEPOSIT = [
  { value: "TANPA_DEPOSIT", label: "Tanpa Deposit" },
  { value: "DEPOSIT_CHECKLIST", label: "Deposit Checklist" },
  { value: "DEPOSIT_PENAGIHAN", label: "Deposit Penagihan" },
]

export const PPN_SMU_MODE = [
  { value: "TANPA_PPN", label: "Tanpa PPN" },
  { value: "TANPA_BIAYA_DOKUMEN", label: "Tanpa Biaya Dokumen" },
  { value: "TERMASUK_BIAYA_DOKUMEN", label: "Termasuk Biaya Dokumen" },
]
