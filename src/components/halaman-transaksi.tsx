import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useParams, useRouteContext } from "@tanstack/react-router"
import { BanIcon, PlusIcon, Trash2Icon } from "lucide-react"
import {
  Controller,
  useForm,
  type FieldError,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form"
import { z } from "zod"

import {
  Bidang,
  nilaiAwal,
  skemaDari,
  type IsianMaster,
  type Rekam,
} from "@/components/halaman-master"
import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge } from "@/components/status-badge"
import { KotakCari, Paginasi, TabelData } from "@/components/tabel-data"
import { TabelIsian, type KolomIsian } from "@/components/tabel-isian"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { FieldDescription } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import { formatAngka } from "@/lib/angka"
import { api, apiDaftar, ApiError } from "@/lib/api"
import type { CariMaster } from "@/lib/cari"
import { formatTanggal, tanggalOpsional, uraiTanggal } from "@/lib/format"
import { KONFLIK, terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"

// Halaman transaksi (Finance/Accounting): daftar terfilter jenis/tipe tetap
// per halaman menu + form header-detail di sheet, mengikuti pola
// HalamanMaster dan rates/ra-jual. Komponen supervisor tidak diubah;
// field tanggal dan nilai tetap (jenis/tipe) ditangani di sini.

export type IsianTransaksi =
  | IsianMaster
  | {
      jenis: "tanggal"
      nama: string
      label: string
      wajib?: boolean
      petunjuk?: string
    }
  | { jenis: "tetap"; nama: string; nilai: string | number | boolean | null }

export type AnakTransaksi = {
  nama: string
  label: string
  kolom: KolomIsian[]
  baru: Record<string, unknown>
  kosong: string
  skemaBaris: z.ZodType
  dariRekam?: (rekam: Rekam) => Record<string, unknown>[]
  keBody?: (
    baris: Record<string, unknown>[],
    header: Record<string, unknown>
  ) => unknown
}

export type KonfigTransaksi<T extends Rekam> = {
  slug: string
  menu: string
  judul: string
  nama: string
  perPort?: boolean
  /** Filter tetap daftar, mis. { jenis: "PIUTANG_OUTGOING" }. */
  filterTetap?: Record<string, string | number | boolean | undefined>
  idDari?: (rekam: T) => string
  kolom: React.ComponentProps<typeof TabelData<T>>["kolom"]
  urut: string[]
  urutBawaan: string
  urutArahBawaan?: "asc" | "desc"
  placeholderCari?: string
  kolomNama?: keyof T & string
  /** Nama field kunci (PK) yang tidak boleh diubah saat edit. */
  kunci?: string[]
  /** Baca-saja: tanpa tambah/ubah/hapus (mis. History Akun). */
  bacaSaja?: boolean
  /** Field void, mis. "is_void"; tombol Void tampil bila izin VOID ada. */
  voidField?: string
  isian: (rekam: T | null) => IsianTransaksi[]
  anak?: AnakTransaksi[]
  kakiForm?: (form: UseFormReturn<Record<string, unknown>>) => React.ReactNode
}

type Baris = { id: number } & Rekam

const idUrl = <T extends Rekam>(cfg: KonfigTransaksi<T>, rekam: T) =>
  cfg.idDari ? cfg.idDari(rekam) : String(rekam.id)

export const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`
export const labelAkun = (r: Record<string, unknown>) =>
  `${r.no_akun} — ${r.nama}`
export const uang = (v: string | null | undefined) => (
  <span className="block text-right tabular-nums">{formatAngka(v)}</span>
)
export const tanggalSel = (v: string | null | undefined) =>
  v ? formatTanggal(v) : "—"
export const badgeVoid = (v: unknown) =>
  v ? <StatusBadge status="VOID" /> : "—"

const tanggalWajib = (label: string) =>
  z
    .string()
    .trim()
    .refine((s) => uraiTanggal(s) !== null, `${label} wajib diisi (dd/mm/yyyy)`)
    .transform((s) => uraiTanggal(s))

function hariIni() {
  const t = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(t.getDate())}/${pad(t.getMonth() + 1)}/${t.getFullYear()}`
}

function skemaTransaksi(isian: IsianTransaksi[], anak: AnakTransaksi[]) {
  const master = isian.filter(
    (i): i is IsianMaster => i.jenis !== "tanggal" && i.jenis !== "tetap"
  )
  const bentuk: Record<string, z.ZodType> = {}
  for (const i of isian) {
    if (i.jenis === "tanggal")
      bentuk[i.nama] = i.wajib ? tanggalWajib(i.label) : tanggalOpsional
    else if (i.jenis === "tetap")
      bentuk[i.nama] = z.union([z.string(), z.number(), z.boolean(), z.null()])
  }
  for (const a of anak) bentuk[a.nama] = z.array(a.skemaBaris)
  return skemaDari(master).extend(bentuk)
}

function nilaiAwalTransaksi<T extends Rekam>(
  cfg: KonfigTransaksi<T>,
  isian: IsianTransaksi[],
  rekam: T | null,
  portId: number
) {
  const master = isian.filter(
    (i): i is IsianMaster => i.jenis !== "tanggal" && i.jenis !== "tetap"
  )
  const v: Record<string, unknown> = nilaiAwal(
    master,
    rekam as Baris | null,
    portId
  )
  // Field angka integer dari API berbentuk number; form memakai string.
  for (const i of master)
    if (i.jenis === "angka" && typeof v[i.nama] === "number")
      v[i.nama] = String(v[i.nama])
  for (const i of isian) {
    if (i.jenis === "tanggal") {
      const lama = rekam?.[i.nama] as string | null | undefined
      v[i.nama] = lama
        ? formatTanggal(lama)
        : i.wajib && !rekam
          ? hariIni()
          : ""
    } else if (i.jenis === "tetap") {
      v[i.nama] = rekam?.[i.nama] ?? i.nilai
    }
  }
  for (const a of cfg.anak ?? []) {
    v[a.nama] = rekam
      ? a.dariRekam
        ? a.dariRekam(rekam)
        : ((rekam[a.nama] as Record<string, unknown>[] | undefined) ?? []).map(
            (r) =>
              Object.fromEntries(
                a.kolom.map((k) => {
                  const nilai = r[k.nama] ?? null
                  // Kolom angka integer (INT/BIGINT, mis. jml_koli,
                  // jurnal_detail_id) datang dari API sebagai number,
                  // sedangkan InputAngka/formatAngka memakai string
                  // (kolom DECIMAL memang sudah string). Samakan di sini,
                  // seperti konversi field angka header di atas.
                  return [
                    k.nama,
                    k.jenis === "angka" && typeof nilai === "number"
                      ? String(nilai)
                      : nilai,
                  ]
                })
              )
          )
      : []
  }
  return v
}

export function HalamanTransaksi<T extends Rekam>({
  cfg,
  cari,
  onCari,
}: {
  cfg: KonfigTransaksi<T>
  cari: CariMaster
  onCari: (ubah: Partial<CariMaster>) => void
}) {
  const bisa = useIzin()
  if (!bisa(cfg.menu, "VIEW")) return <TanpaAkses nama={cfg.judul} />
  return <DaftarTransaksi cfg={cfg} cari={cari} onCari={onCari} />
}

function DaftarTransaksi<T extends Rekam>({
  cfg,
  cari,
  onCari,
}: {
  cfg: KonfigTransaksi<T>
  cari: CariMaster
  onCari: (ubah: Partial<CariMaster>) => void
}) {
  const bisa = useIzin()
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const [buka, setBuka] = React.useState<T | "baru" | null>(null)

  const sort = cari.sort ?? cfg.urutBawaan
  const order = cari.order ?? cfg.urutArahBawaan ?? "asc"
  const params = {
    port_id: cfg.perPort === false ? undefined : portId,
    ...cfg.filterTetap,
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

  const tambah = !cfg.bacaSaja && bisa(cfg.menu, "ADD") && (
    <Button onClick={() => setBuka("baru")}>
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
        onBaris={setBuka}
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
                  : `${cfg.judul} port ${port} yang ditambahkan akan muncul di sini.`}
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
        <MuatForm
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

function MuatForm<T extends Rekam>({
  cfg,
  rekam,
  portId,
  onTutup,
}: {
  cfg: KonfigTransaksi<T>
  rekam: T | null
  portId: number
  onTutup: () => void
}) {
  const perluAnak = rekam !== null && (cfg.anak?.length ?? 0) > 0
  const detail = useQuery({
    queryKey: [cfg.slug, rekam && idUrl(cfg, rekam), "anak"],
    queryFn: () =>
      api<T>(`/${cfg.slug}/${idUrl(cfg, rekam!)}?include=children`),
    enabled: perluAnak,
  })
  if (perluAnak && detail.status === "pending") {
    return <FormSheetMuat judul={cfg.nama} onTutup={onTutup} pesan="Memuat…" />
  }
  if (perluAnak && detail.status === "error") {
    return (
      <FormSheetMuat
        judul={cfg.nama}
        onTutup={onTutup}
        pesan="Gagal memuat detail. Tutup lalu coba lagi."
      />
    )
  }
  return (
    <FormTransaksi
      cfg={cfg}
      rekam={detail.data ?? rekam}
      portId={portId}
      onTutup={onTutup}
    />
  )
}

function FormSheetMuat({
  judul,
  pesan,
  onTutup,
}: {
  judul: string
  pesan: string
  onTutup: () => void
}) {
  return (
    <div
      role="status"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/60"
    >
      <div className="flex flex-col items-center gap-3 rounded-lg border bg-background p-6">
        <p className="text-sm">
          {judul}: {pesan}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onTutup}>
          Tutup
        </Button>
      </div>
    </div>
  )
}

function FormTransaksi<T extends Rekam>({
  cfg,
  rekam,
  portId,
  onTutup,
}: {
  cfg: KonfigTransaksi<T>
  rekam: T | null
  portId: number
  onTutup: () => void
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const [tanyaVoid, setTanyaVoid] = React.useState(false)
  const [isian] = React.useState(() => cfg.isian(rekam))
  const baru = rekam === null
  const bisaSimpan = !cfg.bacaSaja && bisa(cfg.menu, baru ? "ADD" : "EDIT")
  const baris = rekam as Baris | null
  const url = rekam && `/${cfg.slug}/${idUrl(cfg, rekam)}`
  const sudahVoid = Boolean(cfg.voidField && rekam?.[cfg.voidField])

  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(skemaTransaksi(isian, cfg.anak ?? [])) as Resolver<
      Record<string, unknown>
    >,
    defaultValues: nilaiAwalTransaksi(cfg, isian, rekam, portId),
  })
  const { errors, isDirty } = form.formState

  async function selesai(pesan: string) {
    await queryClient.invalidateQueries({ queryKey: [cfg.slug] })
    toast.add({ title: pesan, type: "success" })
    onTutup()
  }

  const simpan = useMutation({
    mutationFn: (data: Record<string, unknown>) => {
      const body: Record<string, unknown> = { ...data }
      for (const a of cfg.anak ?? []) {
        if (a.keBody)
          body[a.nama] = a.keBody(
            data[a.nama] as Record<string, unknown>[],
            data
          )
      }
      return url
        ? api(url, { method: "PATCH", body })
        : api(`/${cfg.slug}`, { method: "POST", body })
    },
    onSuccess: () =>
      selesai(baru ? `${cfg.nama} ditambahkan` : `${cfg.nama} disimpan`),
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () =>
      api<T>(
        `/${cfg.slug}/${idUrl(cfg, rekam!)}${cfg.anak?.length ? "?include=children" : ""}`
      ),
    onSuccess: (terbaru) => {
      form.reset(nilaiAwalTransaksi(cfg, isian, terbaru, portId))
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
  const voidkan = useMutation({
    mutationFn: () =>
      api(url!, {
        method: "PATCH",
        body: {
          [cfg.voidField!]: true,
          updated_at: rekam?.updated_at ?? null,
        },
      }),
    onSuccess: () => selesai(`${cfg.nama} di-void`),
    onError: (e) => {
      setTanyaVoid(false)
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal mem-void.",
        type: "error",
      })
    },
  })

  return (
    <>
      <FormSheet
        open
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
        galat={errors.root?.message}
        onMuatUlang={
          errors.root?.type === KONFLIK ? () => muatUlang.mutate() : undefined
        }
        onTutup={onTutup}
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
        aksiKiri={
          !baru && (
            <>
              {cfg.voidField && !sudahVoid && bisa(cfg.menu, "VOID") && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setTanyaVoid(true)}
                >
                  <BanIcon />
                  Void
                </Button>
              )}
              {!cfg.bacaSaja && bisa(cfg.menu, "DELETE") && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setTanyaHapus(true)}
                >
                  <Trash2Icon />
                  Hapus
                </Button>
              )}
            </>
          )
        }
      >
        <fieldset disabled={!bisaSimpan} className="contents">
          {isian.map((i) =>
            i.jenis === "tetap" ? null : i.jenis === "tanggal" ? (
              <Isian
                key={i.nama}
                id={`t-${i.nama}`}
                label={i.label}
                wajib={i.wajib}
                galat={errors[i.nama] as FieldError | undefined}
              >
                <Controller
                  control={form.control}
                  name={i.nama}
                  render={({ field }) => (
                    <InputTanggal
                      id={`t-${i.nama}`}
                      value={(field.value as string) ?? ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      disabled={!bisaSimpan}
                      invalid={Boolean(errors[i.nama])}
                    />
                  )}
                />
                {i.petunjuk && (
                  <FieldDescription>{i.petunjuk}</FieldDescription>
                )}
              </Isian>
            ) : !baru && cfg.kunci?.includes(i.nama) ? (
              <Isian
                key={i.nama}
                id={`t-${i.nama}`}
                label={i.label}
                wajib={i.wajib}
              >
                <Input
                  id={`t-${i.nama}`}
                  disabled
                  value={String(baris?.[i.nama] ?? "")}
                />
              </Isian>
            ) : (
              <Bidang
                key={i.nama}
                isian={i}
                form={form}
                rekam={baris}
                galat={errors[i.nama] as FieldError | undefined}
                bisaSimpan={bisaSimpan}
              />
            )
          )}
          {(cfg.anak ?? []).map((a) => (
            <section key={a.nama} className="flex flex-col gap-3">
              <h3 className="text-sm font-medium">{a.label}</h3>
              <TabelIsian
                form={form as never}
                nama={a.nama}
                kolom={a.kolom}
                baru={a.baru}
                kosong={a.kosong}
                bisaSimpan={bisaSimpan}
              />
            </section>
          ))}
          {cfg.kakiForm?.(form)}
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
          </>
        }
        aksi="Hapus"
        destruktif
        memproses={hapus.isPending}
        onYa={() => hapus.mutate()}
        onBatal={() => setTanyaHapus(false)}
      />
      <Konfirmasi
        open={tanyaVoid}
        judul={`Void ${cfg.nama.toLowerCase()}?`}
        deskripsi={
          <>
            {cfg.kolomNama ? (
              <strong>{String(baris?.[cfg.kolomNama] ?? "")}</strong>
            ) : (
              `${cfg.nama} ini`
            )}{" "}
            akan ditandai VOID dan tidak dihitung lagi.
          </>
        }
        aksi="Void"
        destruktif
        memproses={voidkan.isPending}
        onYa={() => voidkan.mutate()}
        onBatal={() => setTanyaVoid(false)}
      />
    </>
  )
}
