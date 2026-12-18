import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useParams, useRouteContext } from "@tanstack/react-router"
import type { RowData } from "@tanstack/react-table"
import { PlusIcon } from "lucide-react"

import { ComboboxFK } from "@/components/combobox-fk"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { FilterTanggal } from "@/components/input-tanggal"
import { StatusBadge } from "@/components/status-badge"
import {
  GagalMuat,
  KotakCari,
  Paginasi,
  TabelData,
} from "@/components/tabel-data"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { api, apiDaftar, ApiError } from "@/lib/api"
import { formatAngka } from "@/lib/angka"
import type { CariDokumen } from "@/lib/cari"
import { useIzin } from "@/lib/izin"

export const STS_BAYAR = {
  BELUM: "Belum",
  DITAGIH: "Ditagih",
  SEBAGIAN: "Sebagian",
  LUNAS: "Lunas",
} as const

export function StatusDokumen({
  rekam,
}: {
  rekam: { is_void: boolean; sts_pembayaran: keyof typeof STS_BAYAR }
}) {
  return rekam.is_void ? (
    <StatusBadge status="VOID" />
  ) : (
    <StatusBadge status={STS_BAYAR[rekam.sts_pembayaran]} />
  )
}

export function MuatDokumen<
  T extends { updated_at: string | null; is_void: boolean },
>({
  slug,
  id,
  children,
}: {
  slug: string
  id: string
  children: (rekam: T) => React.ReactNode
}) {
  const q = useQuery({
    queryKey: [slug, "detail", id],
    queryFn: () => api<T>(`/${slug}/${id}?include=children`),
  })
  if (q.status === "pending") {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }
  if (q.status === "error") {
    return q.error instanceof ApiError && q.error.status === 404 ? (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Dokumen tidak ditemukan</EmptyTitle>
          <EmptyDescription>
            Data tidak ada atau bukan milik port yang bisa Anda akses.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    ) : (
      <GagalMuat onCobaLagi={() => void q.refetch()} />
    )
  }
  return (
    <React.Fragment key={`${q.data.updated_at ?? ""}-${q.data.is_void}`}>
      {children(q.data)}
    </React.Fragment>
  )
}

export function KepalaDokumen({
  kembali,
  judul,
  status,
  aksi,
}: {
  kembali: React.ReactNode
  judul: string
  status?: React.ReactNode
  aksi?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      {kembali}
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-semibold">{judul}</h1>
        {status}
        <div className="ml-auto flex gap-2">{aksi}</div>
      </div>
    </div>
  )
}

export function DialogVoid({
  open,
  nomor,
  memproses,
  galat,
  onVoid,
  onBatal,
}: {
  open: boolean
  nomor: string
  memproses: boolean
  galat?: string
  onVoid: (alasan: string) => void
  onBatal: () => void
}) {
  const [alasan, setAlasan] = React.useState("")
  const [kosong, setKosong] = React.useState(false)
  return (
    <AlertDialog
      open={open}
      onOpenChange={(buka) => {
        if (!buka && !memproses) onBatal()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Void TT {nomor}?</AlertDialogTitle>
          <AlertDialogDescription>
            TT tidak bisa dipakai lagi dan jurnalnya dibalik. Tindakan ini tidak
            bisa dibatalkan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Field data-invalid={kosong || Boolean(galat)}>
          <FieldLabel htmlFor="alasan-void">Alasan void *</FieldLabel>
          <Textarea
            id="alasan-void"
            value={alasan}
            aria-invalid={kosong}
            onChange={(e) => {
              setAlasan(e.target.value)
              setKosong(false)
            }}
          />
          <FieldError
            errors={[
              kosong ? { message: "Alasan wajib diisi" } : undefined,
              galat ? { message: galat } : undefined,
            ]}
          />
        </Field>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onBatal} disabled={memproses}>
            Batal
          </Button>
          <Button
            variant="destructive"
            disabled={memproses}
            onClick={() =>
              alasan.trim() ? onVoid(alasan.trim()) : setKosong(true)
            }
          >
            {memproses && <Spinner />}
            Void
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export type BarisBiaya = {
  label: string
  qty?: string
  tarif?: string
  nilai: string
}

export function RincianBiaya({
  baris,
  total,
}: {
  baris: BarisBiaya[]
  total: { label: string; nilai: string; utama?: boolean }[]
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Komponen</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Tarif</TableHead>
              <TableHead className="text-right">Nilai</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {baris.map((b) => (
              <TableRow key={b.label}>
                <TableCell>{b.label}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatAngka(b.qty, 0)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatAngka(b.tarif)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatAngka(b.nilai)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <dl className="ml-auto grid w-full grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm md:w-96">
        {total.map((t) => (
          <React.Fragment key={t.label}>
            <dt className={t.utama ? "font-semibold" : "text-muted-foreground"}>
              {t.label}
            </dt>
            <dd
              className={`text-right tabular-nums ${t.utama ? "font-semibold" : ""}`}
            >
              {formatAngka(t.nilai)}
            </dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  )
}

export function SaringPilihan({
  label,
  nilai,
  opsi,
  onUbah,
}: {
  label: string
  nilai: string
  opsi: { value: string; label: string }[]
  onUbah: (v: string) => void
}) {
  return (
    <Select items={opsi} value={nilai} onValueChange={(v) => onUbah(String(v))}>
      <SelectTrigger aria-label={label} className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {opsi.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function SaringMaskapai({
  nilai,
  onUbah,
  portId,
}: {
  nilai?: number
  onUbah: (id?: number) => void
  portId?: number
}) {
  return (
    <div className="w-full sm:w-56">
      <ComboboxFK<{ id: number; kode: string; nama: string }>
        id="saring-maskapai"
        slug="maskapai"
        nilai={nilai ?? null}
        onUbah={(id) => onUbah(id ?? undefined)}
        label={(m) => `${m.kode} — ${m.nama}`}
        filter={{ port_id: portId }}
        placeholder="Semua maskapai"
      />
    </div>
  )
}

export function SaringPeriode({
  cari,
  onCari,
}: {
  cari: CariDokumen
  onCari: (u: Partial<CariDokumen>) => void
}) {
  return (
    <>
      <FilterTanggal
        key={`dari-${cari.dari ?? ""}`}
        id="dari"
        label="Dari"
        nilai={cari.dari}
        onUbah={(dari) => onCari({ dari, page: undefined })}
      />
      <FilterTanggal
        key={`sampai-${cari.sampai ?? ""}`}
        id="sampai"
        label="Sampai"
        nilai={cari.sampai}
        onUbah={(sampai) => onCari({ sampai, page: undefined })}
      />
    </>
  )
}

const STATUS_VOID = [
  { value: "semua", label: "Semua status" },
  { value: "aktif", label: "Aktif" },
  { value: "void", label: "Void" },
]

type PropsDaftar<T extends RowData> = {
  judul: string
  nama: string
  menu: string
  slug: string
  kolomTanggal: string
  kolom: React.ComponentProps<typeof TabelData<T>>["kolom"]
  cari: CariDokumen
  onCari: (u: Partial<CariDokumen>) => void
  onBuka: (rekam: T | "baru") => void
  saringan?: React.ReactNode
  params?: Record<string, string | number | undefined>
}

export function DaftarDokumen<T extends RowData>(props: PropsDaftar<T>) {
  const bisa = useIzin()
  if (!bisa(props.menu, "VIEW")) return <TanpaAkses nama={props.judul} />
  return <IsiDaftar {...props} />
}

function IsiDaftar<T extends RowData>({
  judul,
  nama,
  menu,
  slug,
  kolomTanggal,
  kolom,
  cari,
  onCari,
  onBuka,
  saringan,
  params: tambahan,
}: PropsDaftar<T>) {
  const bisa = useIzin()
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const params = {
    port_id: portId,
    page: cari.page ?? 1,
    sort: "id",
    order: "desc",
    q: cari.q,
    [`${kolomTanggal}__gte`]: cari.dari,
    [`${kolomTanggal}__lte`]: cari.sampai,
    is_void:
      cari.status === "void" ? 1 : cari.status === "aktif" ? 0 : undefined,
    ...tambahan,
  }
  const daftar = useQuery({
    queryKey: [slug, params],
    queryFn: () => apiDaftar<T>(`/${slug}`, params),
    placeholderData: keepPreviousData,
  })
  const adaFilter = Boolean(
    cari.q ||
    cari.dari ||
    cari.sampai ||
    cari.status ||
    cari.maskapai ||
    cari.konsumen
  )
  const tambah = bisa(menu, "ADD") && (
    <Button onClick={() => onBuka("baru")}>
      <PlusIcon />
      Tambah {nama}
    </Button>
  )

  return (
    <HalamanList
      judul={judul}
      aksi={tambah}
      filter={
        <>
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => onCari({ q: q || undefined, page: undefined })}
            placeholder="Cari no. TT, SMU, nama…"
          />
          <SaringPeriode cari={cari} onCari={onCari} />
          <SaringPilihan
            label="Filter status"
            nilai={cari.status ?? "semua"}
            opsi={STATUS_VOID}
            onUbah={(v) =>
              onCari({ status: v === "semua" ? undefined : v, page: undefined })
            }
          />
          {saringan}
          {adaFilter && (
            <Button
              variant="ghost"
              onClick={() =>
                onCari({
                  q: undefined,
                  dari: undefined,
                  sampai: undefined,
                  status: undefined,
                  maskapai: undefined,
                  konsumen: undefined,
                  page: undefined,
                })
              }
            >
              Reset filter
            </Button>
          )}
        </>
      }
    >
      <TabelData
        kolom={kolom}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        onBaris={onBuka}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {adaFilter
                  ? `Tidak ada ${nama} yang cocok`
                  : `Belum ada ${nama}`}
              </EmptyTitle>
              <EmptyDescription>
                {adaFilter
                  ? "Ubah atau reset filter."
                  : `${nama} port ${port} yang disimpan akan muncul di sini.`}
              </EmptyDescription>
            </EmptyHeader>
            {!adaFilter && tambah && <EmptyContent>{tambah}</EmptyContent>}
          </Empty>
        }
      />
      <Paginasi
        meta={daftar.data?.meta}
        onHalaman={(p) => onCari({ page: p > 1 ? p : undefined })}
      />
    </HalamanList>
  )
}
