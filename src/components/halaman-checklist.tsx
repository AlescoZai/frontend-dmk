import * as React from "react"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useBlocker, useParams, useRouteContext } from "@tanstack/react-router"

import {
  SaringMaskapai,
  SaringPeriode,
  SaringPilihan,
} from "@/components/dokumen"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge, type Status } from "@/components/status-badge"
import {
  KotakCari,
  kolomUntuk,
  Paginasi,
  TabelData,
} from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { api, apiDaftar, ApiError } from "@/lib/api"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import type { CariDokumen } from "@/lib/cari"
import { formatTanggal, formatWaktu } from "@/lib/format"
import { KONFLIK } from "@/lib/form"
import { useIzin } from "@/lib/izin"

type Baris = components["schemas"]["BarisChecklistOutgoing"]
type StatusWh = Baris["status_warehouse"]
type Ubahan = {
  complete: boolean
  status: StatusWh
  keterangan: string
  versi: string | null
}
export type ModeChecklist = "outgoing" | "warehouse" | "monitoring"

const KONFIG = {
  outgoing: {
    judul: "Checklist Outgoing",
    menu: "CG.OUT.CHECKLIST",
    url: "/checklist-outgoing",
  },
  warehouse: {
    judul: "Checklist Warehouse",
    menu: "CG.OUT.CHECKLIST_WH",
    url: "/checklist-warehouse",
  },
  monitoring: {
    judul: "Monitoring Outgoing",
    menu: "CG.OUT.MONITORING",
    url: "/monitoring-outgoing",
  },
} as const
const LABEL_OUT: Record<Baris["status_outgoing"], Status> = {
  IN_PROGRESS: "In Progress",
  COMPLETE: "Complete",
}
const LABEL_WH: Record<StatusWh, Status> = {
  IN_PROGRESS: "In Progress",
  BERANGKAT: "Berangkat",
  TUNDA: "Tunda",
  GAGAL_BERANGKAT: "Gagal Berangkat",
}
const OPSI_WH = Object.entries(LABEL_WH).map(([value, label]) => ({
  value,
  label,
}))
const SEMUA = { value: "semua", label: "Semua status" }
const SARING_OUT = [
  SEMUA,
  ...Object.entries(LABEL_OUT).map(([value, label]) => ({ value, label })),
]
const SARING_WH = [
  SEMUA,
  { value: "TERBUKA", label: "In Progress & Tunda" },
  ...OPSI_WH,
  { value: "COMPLETE", label: "Complete" },
]
const kolom = kolomUntuk<Baris>()

type Props = {
  mode: ModeChecklist
  cari: CariDokumen
  onCari: (u: Partial<CariDokumen>) => void
}

export function HalamanChecklist(props: Props) {
  const bisa = useIzin()
  const cfg = KONFIG[props.mode]
  if (!bisa(cfg.menu, "VIEW")) return <TanpaAkses nama={cfg.judul} />
  return <IsiChecklist {...props} />
}

function IsiChecklist({ mode, cari, onCari }: Props) {
  const cfg = KONFIG[mode]
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const p = me.port_akses.find((x) => x.inisial === port)!
  const bisaUbah = mode !== "monitoring" && bisa(cfg.menu, "EDIT")
  const [ubahan, setUbahan] = React.useState<Map<number, Ubahan>>(new Map())
  const [konflik, setKonflik] = React.useState<string | null>(null)

  const status =
    cari.status ??
    (mode === "outgoing"
      ? "IN_PROGRESS"
      : mode === "warehouse"
        ? "TERBUKA"
        : "semua")
  const status2 = cari.status2 ?? "semua"
  const saring = (v: string) => (v === "semua" ? undefined : v)
  const params = {
    page: cari.page ?? 1,
    limit: 100,
    dari: cari.dari,
    sampai: cari.sampai,
    no_smu: cari.q,
    maskapai_id: cari.maskapai,
    status_outgoing: mode === "warehouse" ? undefined : saring(status),
    status_warehouse:
      mode === "warehouse"
        ? saring(status)
        : mode === "monitoring"
          ? saring(status2)
          : undefined,
  }
  const daftar = useQuery({
    queryKey: [cfg.url, params],
    queryFn: () => apiDaftar<Baris>(cfg.url, params),
    placeholderData: keepPreviousData,
  })

  const blocker = useBlocker({
    shouldBlockFn: () => ubahan.size > 0,
    enableBeforeUnload: () => ubahan.size > 0,
    withResolver: true,
  })

  const asal = (b: Baris): Ubahan => ({
    complete: b.complete_outgoing,
    status: b.status_warehouse,
    keterangan:
      (mode === "outgoing" ? b.keterangan_outgoing : b.keterangan_warehouse) ??
      "",
    versi:
      (mode === "outgoing" ? b.tgl_update_outgoing : b.tgl_update_warehouse) ??
      null,
  })
  const nilai = (b: Baris) => ubahan.get(b.tt_outgoing_id) ?? asal(b)
  function ubah(b: Baris, isi: Partial<Ubahan>) {
    setUbahan((m) => {
      const n = new Map(m)
      const awal = asal(b)
      const baru = { ...nilai(b), ...isi }
      const sama =
        baru.complete === awal.complete &&
        baru.status === awal.status &&
        baru.keterangan.trim() === awal.keterangan.trim()
      if (sama) n.delete(b.tt_outgoing_id)
      else n.set(b.tt_outgoing_id, baru)
      return n
    })
  }

  const simpan = useMutation({
    mutationFn: () =>
      api(cfg.url, {
        method: "PUT",
        body: {
          baris: [...ubahan].map(([id, u]) => ({
            tt_outgoing_id: id,
            ...(mode === "outgoing"
              ? { is_complete: u.complete }
              : { status: u.status }),
            keterangan: u.keterangan.trim() || null,
            tgl_update: u.versi,
          })),
        },
      }),
    onSuccess: async () => {
      const n = ubahan.size
      setUbahan(new Map())
      setKonflik(null)
      await queryClient.invalidateQueries({
        predicate: (q) =>
          typeof q.queryKey[0] === "string" &&
          [
            "/checklist-outgoing",
            "/checklist-warehouse",
            "/monitoring-outgoing",
          ].includes(q.queryKey[0]),
      })
      toast.add({ title: `${n} baris disimpan`, type: "success" })
    },
    onError: (e) => {
      if (e instanceof ApiError && e.code === KONFLIK) {
        setKonflik(e.message)
        return
      }
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal menyimpan.",
        type: "error",
      })
    },
  })
  const muatUlang = () => {
    setUbahan(new Map())
    setKonflik(null)
    void daftar.refetch()
  }

  const tgl = (v: string | null | undefined) =>
    formatWaktu(v, p.zona_waktu) || "—"
  const dasar = [
    kolom.accessor("tgl_outgoing", {
      header: "Tgl Outgoing",
      cell: (c) => formatTanggal(c.getValue()),
    }),
    kolom.accessor("no_tt", { header: "No. Outgoing" }),
    kolom.accessor("maskapai_nama", { header: "Maskapai" }),
    kolom.accessor("no_smu", { header: "No. SMU" }),
    kolom.accessor("is_void", {
      header: "Void",
      cell: (c) => (c.getValue() ? <StatusBadge status="VOID" /> : "—"),
    }),
  ]
  const ekor = [
    kolom.accessor("pengirim_nama", {
      header: "Nama Pengirim",
      cell: (c) => c.getValue() ?? "—",
    }),
    kolom.accessor("kota_tujuan_kode", { header: "Tujuan" }),
    kolom.accessor("total_koli", {
      header: () => <div className="text-right">Koli</div>,
      cell: (c) => (
        <div className="text-right tabular-nums">{c.getValue()}</div>
      ),
    }),
    kolom.accessor("berat_dikenakan_kg", {
      header: () => <div className="text-right">Berat (Kg)</div>,
      cell: (c) => (
        <div className="text-right tabular-nums">
          {formatAngka(c.getValue(), 0)}
        </div>
      ),
    }),
  ]
  const keterangan = kolom.display({
    id: "keterangan",
    header: "Keterangan",
    cell: (c) => {
      const b = c.row.original
      const v = nilai(b)
      return bisaUbah && !b.is_void ? (
        <Input
          aria-label={`Keterangan SMU ${b.no_smu}`}
          className="min-w-40"
          value={v.keterangan}
          maxLength={65535}
          onChange={(e) => ubah(b, { keterangan: e.target.value })}
        />
      ) : (
        v.keterangan || "—"
      )
    },
  })
  const tglUpdate = kolom.display({
    id: "tgl_update",
    header: "Tgl Update",
    cell: (c) => tgl(asal(c.row.original).versi),
  })

  const kolomMode =
    mode === "outgoing"
      ? kolom.columns([
          ...dasar,
          kolom.display({
            id: "complete",
            header: "Complete",
            cell: (c) => {
              const b = c.row.original
              return (
                <Checkbox
                  aria-label={`Complete SMU ${b.no_smu}`}
                  checked={nilai(b).complete}
                  disabled={!bisaUbah || b.is_void}
                  onCheckedChange={(v) => ubah(b, { complete: Boolean(v) })}
                />
              )
            },
          }),
          tglUpdate,
          keterangan,
          ...ekor,
        ])
      : mode === "warehouse"
        ? kolom.columns([
            ...dasar,
            kolom.display({
              id: "status",
              header: "Status",
              cell: (c) => {
                const b = c.row.original
                return bisaUbah && !b.is_void ? (
                  <Select
                    items={OPSI_WH}
                    value={nilai(b).status}
                    onValueChange={(v) => ubah(b, { status: v as StatusWh })}
                  >
                    <SelectTrigger
                      aria-label={`Status SMU ${b.no_smu}`}
                      className="w-40"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OPSI_WH.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <StatusBadge status={LABEL_WH[b.status_warehouse]} />
                )
              },
            }),
            tglUpdate,
            keterangan,
            ...ekor,
          ])
        : kolom.columns([
            kolom.accessor("tgl_outgoing", {
              header: "Tgl Outgoing",
              cell: (c) => formatTanggal(c.getValue()),
            }),
            kolom.accessor("no_smu", { header: "No. SMU" }),
            kolom.accessor("maskapai_nama", { header: "Maskapai" }),
            kolom.accessor("is_void", {
              header: "Status Void",
              cell: (c) => (c.getValue() ? <StatusBadge status="VOID" /> : "—"),
            }),
            kolom.accessor("status_outgoing", {
              header: "Status Outgoing",
              cell: (c) => <StatusBadge status={LABEL_OUT[c.getValue()]} />,
            }),
            kolom.accessor("tgl_checklist_outgoing", {
              header: "Tgl Checklist",
              cell: (c) => formatTanggal(c.getValue()) || "—",
            }),
            kolom.accessor("keterangan_outgoing", {
              header: "Keterangan",
              cell: (c) => c.getValue() ?? "—",
            }),
            kolom.accessor("status_warehouse", {
              header: "Status TT Warehouse",
              cell: (c) => <StatusBadge status={LABEL_WH[c.getValue()]} />,
            }),
            kolom.accessor("tgl_update_warehouse", {
              header: "Tgl Update",
              cell: (c) => tgl(c.getValue()),
            }),
            kolom.accessor("keterangan_warehouse", {
              header: "Keterangan",
              cell: (c) => c.getValue() ?? "—",
            }),
          ])

  return (
    <HalamanList
      judul={cfg.judul}
      filter={
        <>
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => onCari({ q: q || undefined, page: undefined })}
            placeholder="Cari no. SMU…"
          />
          <SaringPeriode cari={cari} onCari={onCari} />
          <SaringMaskapai
            nilai={cari.maskapai}
            onUbah={(maskapai) => onCari({ maskapai, page: undefined })}
          />
          <SaringPilihan
            label={mode === "monitoring" ? "Status Outgoing" : "Filter status"}
            nilai={status}
            opsi={mode === "warehouse" ? SARING_WH : SARING_OUT}
            onUbah={(v) => onCari({ status: v, page: undefined })}
          />
          {mode === "monitoring" && (
            <SaringPilihan
              label="Status TT Warehouse"
              nilai={status2}
              opsi={SARING_WH}
              onUbah={(v) => onCari({ status2: v, page: undefined })}
            />
          )}
        </>
      }
    >
      {konflik && (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-destructive">
            {konflik} Perubahan Anda yang belum tersimpan akan dibuang saat
            memuat ulang.
          </p>
          <Button variant="outline" size="sm" onClick={muatUlang}>
            Muat ulang data
          </Button>
        </div>
      )}
      <TabelData
        kolom={kolomMode}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Tidak ada TT Outgoing</EmptyTitle>
              <EmptyDescription>
                Ubah filter untuk melihat TT lain.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        }
      />
      <Paginasi
        meta={daftar.data?.meta}
        onHalaman={(pg) => onCari({ page: pg > 1 ? pg : undefined })}
      />
      {bisaUbah && (
        <div className="sticky bottom-0 -mx-4 flex items-center gap-2 border-t bg-background px-4 py-3 md:-mx-6 md:px-6">
          <span className="text-sm text-muted-foreground">
            {ubahan.size} perubahan belum disimpan
          </span>
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              disabled={ubahan.size === 0 || simpan.isPending}
              onClick={() => setUbahan(new Map())}
            >
              Batalkan
            </Button>
            <Button
              disabled={ubahan.size === 0 || simpan.isPending}
              onClick={() => simpan.mutate()}
            >
              {simpan.isPending && <Spinner />}
              Simpan
            </Button>
          </div>
        </div>
      )}
      <Konfirmasi
        open={blocker.status === "blocked"}
        judul="Buang perubahan?"
        deskripsi={`${ubahan.size} perubahan checklist yang belum disimpan akan hilang.`}
        aksi="Buang"
        destruktif
        onYa={() => {
          setUbahan(new Map())
          blocker.proceed?.()
        }}
        onBatal={() => blocker.reset?.()}
      />
    </HalamanList>
  )
}
