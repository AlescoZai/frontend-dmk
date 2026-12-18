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
import { Controller, useForm, useWatch } from "react-hook-form"

import { ComboboxFK } from "@/components/combobox-fk"
import {
  SaringMaskapai,
  SaringPeriode,
  SaringPilihan,
} from "@/components/dokumen"
import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge, type Status } from "@/components/status-badge"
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
import { FieldDescription } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { api, apiDaftar, ApiError } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { cariDokumen } from "@/lib/cari"
import { terapkanError } from "@/lib/form"
import { formatTanggal, formatWaktu, hariIni } from "@/lib/format"
import { useIzin } from "@/lib/izin"

import {
  SKEMA_STOK as SKEMA,
  type KeluarSTOK as Keluar,
  type NilaiSTOK as Nilai,
} from "./-skema"

type Stok = components["schemas"]["BarisStokSmu"]
type Maskapai = components["schemas"]["maskapai"]
const MENU = "CG.OUT.STOK_SMU"
const LABEL: Record<Stok["status"], Status> = {
  TERSEDIA: "Tersedia",
  TERPAKAI: "Terpakai",
  VOID: "VOID",
}
const SARING = [
  { value: "semua", label: "Semua status" },
  { value: "TERSEDIA", label: "Tersedia" },
  { value: "TERPAKAI", label: "Terpakai" },
  { value: "VOID", label: "Void" },
]
const CARA = [
  { value: "RANGE", label: "Berdasarkan Range" },
  { value: "JUMLAH", label: "Berdasarkan Jumlah" },
]
const kolom = kolomUntuk<Stok>()

function pratinjau(v: Partial<Nilai>) {
  const tanda = /#+/.exec(v.format_input ?? "")
  if (!tanda || v.nilai_awal == null) return null
  const awal = Number(v.nilai_awal)
  const akhir =
    v.cara === "RANGE"
      ? Number(v.nilai_akhir ?? NaN)
      : awal + Number(v.jumlah ?? NaN) - 1
  if (!Number.isFinite(akhir) || akhir < awal) return null
  const nomor = (n: number) =>
    v.format_input!.replace(tanda[0], String(n).padStart(tanda[0].length, "0"))
  return { awal: nomor(awal), akhir: nomor(akhir), jumlah: akhir - awal + 1 }
}

export const Route = createFileRoute("/$port/cargo/stok-smu")({
  staticData: { title: "Stok SMU" },
  validateSearch: cariDokumen,
  component: Halaman,
})

function Halaman() {
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Stok SMU" />
  return <Daftar />
}

function Daftar() {
  const bisa = useIzin()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const cari = Route.useSearch()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const p = me.port_akses.find((x) => x.inisial === port)!
  const [tambah, setTambah] = React.useState(false)
  const [hapus, setHapus] = React.useState<Stok | null>(null)
  const onCari = (u: Partial<typeof cari>) =>
    void navigate({ search: (s) => ({ ...s, ...u }) })

  const params = {
    page: cari.page ?? 1,
    limit: 50,
    q: cari.q,
    dari: cari.dari,
    sampai: cari.sampai,
    status: cari.status,
    maskapai_id: cari.maskapai,
  }
  const daftar = useQuery({
    queryKey: ["daftar-stok-smu", params],
    queryFn: () => apiDaftar<Stok>("/daftar-stok-smu", params),
    placeholderData: keepPreviousData,
  })
  const buang = useMutation({
    mutationFn: (s: Stok) => api(`/stok-smu/${s.id}`, { method: "DELETE" }),
    onSuccess: async (_, s) => {
      setHapus(null)
      await queryClient.invalidateQueries({ queryKey: ["daftar-stok-smu"] })
      toast.add({ title: `SMU ${s.no_smu} dihapus`, type: "success" })
    },
    onError: (e) => {
      setHapus(null)
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal menghapus.",
        type: "error",
      })
    },
  })

  const tombolTambah = bisa(MENU, "ADD") && (
    <Button onClick={() => setTambah(true)}>
      <PlusIcon />
      Tambah Stok
    </Button>
  )
  const KOLOM = kolom.columns([
    kolom.accessor("tanggal", {
      header: "Tanggal",
      cell: (c) => formatTanggal(c.getValue()),
    }),
    kolom.accessor("no_smu", { header: "No SMU" }),
    kolom.accessor("maskapai_nama", { header: "Maskapai" }),
    kolom.accessor("status", {
      header: "Status",
      cell: (c) => <StatusBadge status={LABEL[c.getValue()]} />,
    }),
    kolom.accessor("no_tt", {
      header: "No. TT",
      cell: (c) => c.getValue() ?? "—",
    }),
    kolom.accessor("username", {
      header: "Username",
      cell: (c) => c.getValue() ?? "—",
    }),
    kolom.accessor("created_at", {
      header: "Tgl Simpan",
      cell: (c) => formatWaktu(c.getValue(), p.zona_waktu),
    }),
    kolom.display({
      id: "aksi",
      header: () => <span className="sr-only">Aksi</span>,
      cell: (c) => {
        const s = c.row.original
        if (s.status !== "TERSEDIA" || !bisa(MENU, "DELETE")) return null
        return (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus SMU ${s.no_smu}`}
                  onClick={() => setHapus(s)}
                />
              }
            >
              <Trash2Icon />
            </TooltipTrigger>
            <TooltipContent>Hapus SMU {s.no_smu}</TooltipContent>
          </Tooltip>
        )
      },
    }),
  ])

  return (
    <HalamanList
      judul="Stok SMU"
      aksi={tombolTambah}
      filter={
        <>
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => onCari({ q: q || undefined, page: undefined })}
            placeholder="Cari no. SMU, maskapai…"
          />
          <SaringPeriode cari={cari} onCari={onCari} />
          <SaringMaskapai
            nilai={cari.maskapai}
            portId={p.id}
            onUbah={(maskapai) => onCari({ maskapai, page: undefined })}
          />
          <SaringPilihan
            label="Filter status"
            nilai={cari.status ?? "semua"}
            opsi={SARING}
            onUbah={(v) =>
              onCari({ status: v === "semua" ? undefined : v, page: undefined })
            }
          />
        </>
      }
    >
      <TabelData
        kolom={KOLOM}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Belum ada stok SMU</EmptyTitle>
              <EmptyDescription>
                TT Outgoing tidak wajib memakai stok — SMU yang ada di stok
                ditandai terpakai saat TT disimpan.
              </EmptyDescription>
            </EmptyHeader>
            {tombolTambah && <EmptyContent>{tombolTambah}</EmptyContent>}
          </Empty>
        }
      />
      <Paginasi
        meta={daftar.data?.meta}
        onHalaman={(pg) => onCari({ page: pg > 1 ? pg : undefined })}
      />
      {tambah && (
        <FormStok
          portId={p.id}
          hari={hariIni(p.zona_waktu)}
          onTutup={() => setTambah(false)}
        />
      )}
      <Konfirmasi
        open={hapus !== null}
        judul={`Hapus SMU ${hapus?.no_smu ?? ""}?`}
        deskripsi="Nomor ini dihapus dari stok. Hanya SMU yang masih tersedia yang bisa dihapus."
        aksi="Hapus"
        destruktif
        memproses={buang.isPending}
        onYa={() => hapus && buang.mutate(hapus)}
        onBatal={() => setHapus(null)}
      />
    </HalamanList>
  )
}

function FormStok({
  portId,
  hari,
  onTutup,
}: {
  portId: number
  hari: string
  onTutup: () => void
}) {
  const queryClient = useQueryClient()
  const [format, setFormat] = React.useState<string | null>(null)
  const form = useForm<Nilai, unknown, Keluar>({
    resolver: zodResolver(SKEMA),
    defaultValues: {
      tanggal: formatTanggal(hari),
      maskapai_id: null as unknown as number,
      format_input: "",
      maks_poin: null,
      cara: "RANGE",
      nilai_awal: null,
      nilai_akhir: null,
      jumlah: null,
    },
  })
  const { errors, isDirty } = form.formState
  const kini = useWatch({ control: form.control })
  const contoh = pratinjau(kini)

  const simpan = useMutation({
    mutationFn: (v: Keluar) =>
      api("/stok-smu", {
        method: "POST",
        body: {
          port_id: portId,
          tanggal: v.tanggal,
          maskapai_id: v.maskapai_id,
          format_input: v.format_input,
          maks_poin: v.maks_poin === null ? null : Number(v.maks_poin),
          nilai_awal: Number(v.nilai_awal),
          nilai_akhir: v.cara === "RANGE" ? Number(v.nilai_akhir) : null,
          jumlah: v.cara === "JUMLAH" ? Number(v.jumlah) : null,
        },
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["daftar-stok-smu"] })
      toast.add({
        title: `${contoh?.jumlah ?? ""} nomor SMU ditambahkan`,
        type: "success",
      })
      onTutup()
    },
    onError: (e) => terapkanError(form, e),
  })

  const angka = (
    nama: "maks_poin" | "nilai_awal" | "nilai_akhir" | "jumlah",
    label: string,
    wajib?: boolean
  ) => (
    <Isian id={`stok-${nama}`} label={label} wajib={wajib} galat={errors[nama]}>
      <Controller
        control={form.control}
        name={nama}
        render={({ field }) => (
          <InputAngka
            id={`stok-${nama}`}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            desimal={0}
            invalid={Boolean(errors[nama])}
          />
        )}
      />
    </Isian>
  )

  return (
    <FormSheet
      open
      onTutup={onTutup}
      judul="Tambah Stok SMU"
      kotor={isDirty}
      menyimpan={simpan.isPending}
      bisaSimpan
      galat={errors.root?.message}
      onSubmit={form.handleSubmit((v) => simpan.mutate(v))}
    >
      <Isian id="stok-tanggal" label="Tanggal" galat={errors.tanggal}>
        <Controller
          control={form.control}
          name="tanggal"
          render={({ field }) => (
            <InputTanggal
              id="stok-tanggal"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              invalid={Boolean(errors.tanggal)}
            />
          )}
        />
      </Isian>
      <Isian
        id="stok-maskapai"
        label="Maskapai"
        wajib
        galat={errors.maskapai_id}
      >
        <Controller
          control={form.control}
          name="maskapai_id"
          render={({ field }) => (
            <ComboboxFK<Maskapai>
              id="stok-maskapai"
              slug="maskapai"
              nilai={field.value ?? null}
              onUbah={(id, m) => {
                field.onChange(id)
                setFormat(m?.format_smu ?? null)
              }}
              label={(m) => `${m.kode} — ${m.nama}`}
              filter={{ port_id: portId }}
              invalid={Boolean(errors.maskapai_id)}
            />
          )}
        />
        <FieldDescription>Format Database: {format ?? "—"}</FieldDescription>
      </Isian>
      <Isian
        id="stok-format"
        label="Format Input"
        wajib
        galat={errors.format_input}
      >
        <Input
          id="stok-format"
          placeholder="126 1467 ###"
          autoComplete="off"
          aria-invalid={Boolean(errors.format_input)}
          {...form.register("format_input")}
        />
        <FieldDescription>
          Isikan tanda # pada bagian yang akan diberi nomor urut.
        </FieldDescription>
      </Isian>
      {angka("maks_poin", "Maks. Poin")}
      <Isian id="stok-cara" label="Cara">
        <Controller
          control={form.control}
          name="cara"
          render={({ field }) => (
            <Select
              items={CARA}
              value={field.value}
              onValueChange={field.onChange}
            >
              <SelectTrigger id="stok-cara" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARA.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </Isian>
      {angka("nilai_awal", "Nilai Awal", true)}
      {kini.cara === "RANGE"
        ? angka("nilai_akhir", "Nilai Akhir", true)
        : angka("jumlah", "Jumlah", true)}
      <p className="text-sm text-muted-foreground" role="status">
        {contoh
          ? `Pratinjau: ${contoh.awal} … ${contoh.akhir} (${contoh.jumlah.toLocaleString("id-ID")} nomor)`
          : "Pratinjau muncul setelah Format Input dan nilai diisi."}
      </p>
    </FormSheet>
  )
}
