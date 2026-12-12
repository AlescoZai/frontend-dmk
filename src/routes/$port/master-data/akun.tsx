import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { ChevronRightIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { Controller, useForm, type FieldError } from "react-hook-form"
import { z } from "zod"

import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge } from "@/components/status-badge"
import { GagalMuat, KotakCari } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { api, apiDaftar, ApiError } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { cariMaster } from "@/lib/cari"
import { KONFLIK, terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"
import { cn } from "@/lib/utils"

type Akun = components["schemas"]["akun"]
type Simpul = { akun: Akun; anak: Simpul[] }
type Buka = { ubah: Akun } | { tambah: { tipe: number; induk: Akun | null } }

const MENU = "MD.AKUN"
const TIPE = ["Aset", "Kewajiban", "Ekuitas", "Pendapatan", "Beban"]
const labelTipe = (t: number) => `${t} - ${TIPE[t - 1]}`

export const Route = createFileRoute("/$port/master-data/akun")({
  staticData: { title: "Kode Akun" },
  validateSearch: cariMaster([]),
  component: HalamanAkun,
})

async function semuaAkun() {
  const hasil: Akun[] = []
  for (let page = 1; ; page++) {
    const { data, meta } = await apiDaftar<Akun>("/akun", { limit: 100, page })
    hasil.push(...data)
    if (page >= meta.totalPages) return hasil
  }
}

function bandingNo(a: Akun, b: Akun) {
  const x = a.no_akun.split(".").map(Number)
  const y = b.no_akun.split(".").map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const beda = (x[i] ?? -1) - (y[i] ?? -1)
    if (beda) return beda
  }
  return 0
}

function susun(akun: Akun[]) {
  const anakDari = new Map<number | null, Akun[]>()
  for (const a of akun) {
    const k = a.parent_id ?? null
    anakDari.set(k, [...(anakDari.get(k) ?? []), a])
  }
  const bangun = (induk: number | null): Simpul[] =>
    [...(anakDari.get(induk) ?? [])]
      .sort(bandingNo)
      .map((a) => ({ akun: a, anak: bangun(a.id) }))
  return bangun(null)
}

function saring(pohon: Simpul[], kata: string): Simpul[] {
  return pohon.flatMap((s) => {
    const anak = saring(s.anak, kata)
    const cocok =
      s.akun.no_akun.includes(kata) || s.akun.nama.toLowerCase().includes(kata)
    return cocok || anak.length ? [{ akun: s.akun, anak }] : []
  })
}

const semuaInduk = (pohon: Simpul[]): number[] =>
  pohon.flatMap((s) =>
    s.anak.length ? [s.akun.id, ...semuaInduk(s.anak)] : []
  )

function TombolTambah({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        <PlusIcon />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function HalamanAkun() {
  const bisa = useIzin()
  return bisa(MENU, "VIEW") ? <PohonAkun /> : <TanpaAkses nama="Kode Akun" />
}

function PohonAkun() {
  const bisa = useIzin()
  const cari = Route.useSearch()
  const navigate = Route.useNavigate()
  const [tertutup, setTertutup] = React.useState<Set<number>>(new Set())
  const [buka, setBuka] = React.useState<Buka | null>(null)
  const daftar = useQuery({ queryKey: ["akun", "semua"], queryFn: semuaAkun })

  const pohon = React.useMemo(() => susun(daftar.data ?? []), [daftar.data])
  const kata = cari.q?.trim().toLowerCase() ?? ""
  const tampil = kata ? saring(pohon, kata) : pohon
  const induk = semuaInduk(pohon)
  const bisaTambah = bisa(MENU, "ADD")

  const lipat = (id: number) =>
    setTertutup((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const baris = (s: Simpul, level: number): React.ReactNode => {
    const tutup = !kata && tertutup.has(s.akun.id)
    return (
      <li key={s.akun.id}>
        <div
          className="flex items-center gap-1 border-b py-1 pr-2 hover:bg-muted/50"
          style={{ paddingLeft: level * 20 }}
        >
          {s.anak.length ? (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-expanded={!tutup}
              aria-label={`${tutup ? "Buka" : "Tutup"} ${s.akun.no_akun} ${s.akun.nama}`}
              onClick={() => lipat(s.akun.id)}
            >
              <ChevronRightIcon
                className={cn("transition-transform", !tutup && "rotate-90")}
              />
            </Button>
          ) : (
            <span className="size-7 shrink-0" />
          )}
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setBuka({ ubah: s.akun })}
          >
            <span className="w-28 shrink-0 tabular-nums">{s.akun.no_akun}</span>
            <span className="truncate">{s.akun.nama}</span>
            {!s.akun.is_aktif && <StatusBadge status="Nonaktif" />}
          </button>
          {bisaTambah && (
            <TombolTambah
              label={`Tambah sub-akun ${s.akun.no_akun}`}
              onClick={() =>
                setBuka({ tambah: { tipe: s.akun.tipe_akun, induk: s.akun } })
              }
            />
          )}
        </div>
        {s.anak.length > 0 && !tutup && (
          <ul>{s.anak.map((a) => baris(a, level + 1))}</ul>
        )}
      </li>
    )
  }

  return (
    <HalamanList
      judul="Kode Akun"
      aksi={
        induk.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setTertutup(tertutup.size ? new Set() : new Set(induk))
            }
          >
            {tertutup.size ? "Buka semua" : "Tutup semua"}
          </Button>
        )
      }
      filter={
        <KotakCari
          nilai={cari.q ?? ""}
          onCari={(q) =>
            void navigate({ search: (s) => ({ ...s, q: q || undefined }) })
          }
          placeholder="Cari no. akun, nama akun…"
        />
      }
    >
      {daftar.status === "error" ? (
        <GagalMuat onCobaLagi={() => void daftar.refetch()} />
      ) : daftar.status === "pending" ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </div>
      ) : (
        <ul className="rounded-lg border">
          {TIPE.map((_, i) => {
            const tipe = i + 1
            const akar = tampil.filter((s) => s.akun.tipe_akun === tipe)
            if (kata && !akar.length) return null
            return (
              <li key={tipe}>
                <div className="flex items-center justify-between border-b bg-muted/40 py-1 pr-2 pl-3">
                  <span className="text-sm font-semibold uppercase">
                    {labelTipe(tipe)}
                  </span>
                  {bisaTambah && (
                    <TombolTambah
                      label={`Tambah akun ${labelTipe(tipe)}`}
                      onClick={() => setBuka({ tambah: { tipe, induk: null } })}
                    />
                  )}
                </div>
                <ul>{akar.map((s) => baris(s, 1))}</ul>
              </li>
            )
          })}
          {kata && !tampil.length && (
            <li className="p-4 text-sm text-muted-foreground">
              Tidak ada akun yang cocok dengan “{cari.q}”.
            </li>
          )}
        </ul>
      )}
      {buka && (
        <FormAkun
          key={"ubah" in buka ? buka.ubah.id : "baru"}
          buka={buka}
          onTutup={() => setBuka(null)}
        />
      )}
    </HalamanList>
  )
}

const skemaUbah = z.object({
  nama: z
    .string()
    .trim()
    .min(1, "Nama akun wajib diisi")
    .max(150, "Maksimal 150 karakter"),
  is_aktif: z.boolean(),
  updated_at: z.string().nullable(),
})
const skemaAkun = (baru: boolean) =>
  skemaUbah.extend({
    akhiran: baru
      ? z.string().trim().regex(/^\d+$/, "Isi angka saja, mis. 01")
      : z.string(),
  })
type Nilai = z.infer<ReturnType<typeof skemaAkun>>

function FormAkun({ buka, onTutup }: { buka: Buka; onTutup: () => void }) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const akun = "ubah" in buka ? buka.ubah : null
  const baru = akun === null
  const tipe = akun ? akun.tipe_akun : "tambah" in buka ? buka.tambah.tipe : 1
  const induk = "tambah" in buka ? buka.tambah.induk : null
  const awalan = induk ? induk.no_akun : String(tipe)
  const bisaSimpan = bisa(MENU, baru ? "ADD" : "EDIT")

  const nilaiAwal = (a: Akun | null): Nilai => ({
    nama: a?.nama ?? "",
    is_aktif: a?.is_aktif ?? true,
    updated_at: a?.updated_at ?? null,
    akhiran: "",
  })
  const form = useForm<Nilai>({
    resolver: zodResolver(skemaAkun(baru)),
    defaultValues: nilaiAwal(akun),
  })
  const { errors, isDirty } = form.formState
  const galatServer = errors as Record<string, FieldError | undefined>

  const indukAkun = useQuery({
    queryKey: ["akun", akun?.parent_id],
    queryFn: () => api<Akun>(`/akun/${akun?.parent_id}`),
    enabled: akun?.parent_id != null,
  })
  const labelInduk = (a?: Akun | null) =>
    a ? `${a.no_akun} — ${a.nama}` : "— (akun teratas)"

  async function selesai(pesan: string) {
    await queryClient.invalidateQueries({ queryKey: ["akun"] })
    toast.add({ title: pesan, type: "success" })
    onTutup()
  }

  const simpan = useMutation({
    mutationFn: (d: Nilai) =>
      baru
        ? api("/akun", {
            method: "POST",
            body: {
              no_akun: `${awalan}.${d.akhiran}`,
              nama: d.nama,
              parent_id: induk?.id ?? null,
              tipe_akun: tipe,
              is_aktif: d.is_aktif,
            },
          })
        : api(`/akun/${akun.id}`, {
            method: "PATCH",
            body: {
              nama: d.nama,
              is_aktif: d.is_aktif,
              updated_at: d.updated_at,
            },
          }),
    onSuccess: () => selesai(baru ? "Akun ditambahkan" : "Akun disimpan"),
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Akun>(`/akun/${akun?.id}`),
    onSuccess: (terbaru) => {
      form.reset(nilaiAwal(terbaru))
      void queryClient.invalidateQueries({ queryKey: ["akun"] })
    },
    onError: (e) => terapkanError(form, e),
  })
  const hapus = useMutation({
    mutationFn: () => api(`/akun/${akun?.id}`, { method: "DELETE" }),
    onSuccess: () => selesai("Akun dihapus"),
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
            ? induk
              ? "Tambah Sub-akun"
              : "Tambah Akun"
            : bisaSimpan
              ? "Ubah Akun"
              : "Akun"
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
          <Isian id="a-tipe" label="Tipe Akun" galat={galatServer.tipe_akun}>
            <Input id="a-tipe" disabled value={labelTipe(tipe)} />
          </Isian>
          <Isian id="a-induk" label="Induk" galat={galatServer.parent_id}>
            <Input
              id="a-induk"
              disabled
              value={labelInduk(baru ? induk : indukAkun.data)}
            />
          </Isian>
          <Isian
            id="a-no"
            label="No. Akun"
            wajib={baru}
            galat={errors.akhiran ?? galatServer.no_akun}
          >
            {baru ? (
              <InputGroup>
                <InputGroupAddon>
                  <InputGroupText className="tabular-nums">
                    {awalan}.
                  </InputGroupText>
                </InputGroupAddon>
                <InputGroupInput
                  id="a-no"
                  inputMode="numeric"
                  aria-invalid={Boolean(errors.akhiran ?? galatServer.no_akun)}
                  {...form.register("akhiran")}
                />
              </InputGroup>
            ) : (
              <Input id="a-no" disabled value={akun.no_akun} />
            )}
          </Isian>
          <Isian id="a-nama" label="Nama Akun" wajib galat={errors.nama}>
            <Input
              id="a-nama"
              aria-invalid={Boolean(errors.nama)}
              {...form.register("nama")}
            />
          </Isian>
          <Field orientation="horizontal">
            <Controller
              control={form.control}
              name="is_aktif"
              render={({ field }) => (
                <Switch
                  id="a-aktif"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!bisaSimpan}
                />
              )}
            />
            <FieldLabel htmlFor="a-aktif">Aktif</FieldLabel>
          </Field>
          {akun && (
            <p className="text-sm text-muted-foreground">
              Saldo normal {akun.normal_balance === "D" ? "Debit" : "Kredit"} ·{" "}
              {akun.statement === "B" ? "Neraca" : "Laba Rugi"} · level{" "}
              {akun.level} ·{" "}
              {akun.is_postable
                ? "bisa diposting"
                : "akun induk, tidak bisa diposting"}
            </p>
          )}
        </fieldset>
      </FormSheet>
      <Konfirmasi
        open={tanyaHapus}
        judul="Hapus akun?"
        deskripsi={
          <>
            <strong>
              {akun?.no_akun} {akun?.nama}
            </strong>{" "}
            akan dihapus permanen. Akun yang punya sub-akun atau sudah dipakai
            tidak bisa dihapus — cukup nonaktifkan.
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
