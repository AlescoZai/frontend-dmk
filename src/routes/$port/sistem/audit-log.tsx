import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { XIcon } from "lucide-react"

import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { InputTanggal } from "@/components/input-tanggal"
import { StatusBadge, type Status } from "@/components/status-badge"
import { kolomUntuk, Paginasi, TabelData } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { apiDaftar } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import {
  batasHariUtc,
  formatTanggal,
  formatWaktu,
  labelZona,
  uraiTanggal,
} from "@/lib/format"
import { useIzin } from "@/lib/izin"

type AuditLog = components["schemas"]["AuditLog"]
type Cari = {
  page?: number
  kategori?: "DATA" | "AUTH"
  aksi?: string
  dari?: string
  sampai?: string
  user?: number
  tabel?: string
  record?: string
}

const MENU = "SYS.AUDIT_LOG"
const KEJADIAN: Record<string, string> = {
  TAMBAH: "Tambah",
  UBAH: "Ubah",
  HAPUS: "Hapus",
  LOGIN: "Login",
  LOGIN_GAGAL: "Login gagal",
  LOGIN_TERKUNCI: "Login saat terkunci",
  LOGIN_NONAKTIF: "Login akun nonaktif",
  LOGOUT: "Logout",
  REFRESH_DIPAKAI_ULANG: "Sesi dipakai ulang",
  GANTI_PASSWORD: "Ganti password",
  RESET_PASSWORD: "Reset password",
}
const KEAMANAN = new Set([
  "LOGIN_GAGAL",
  "LOGIN_TERKUNCI",
  "LOGIN_NONAKTIF",
  "REFRESH_DIPAKAI_ULANG",
])
const KATEGORI = [
  { value: "semua", label: "Semua kategori" },
  { value: "DATA", label: "Perubahan data" },
  { value: "AUTH", label: "Login & sesi" },
]
const PILIHAN_KEJADIAN = [
  { value: "semua", label: "Semua kejadian" },
  ...Object.entries(KEJADIAN).map(([value, label]) => ({ value, label })),
]
const ISO = /^\d{4}-\d{2}-\d{2}$/
const teksIso = (v: unknown) =>
  typeof v === "string" && ISO.test(v) ? v : undefined

export const Route = createFileRoute("/$port/sistem/audit-log")({
  staticData: { title: "Audit Log" },
  validateSearch: (s: Record<string, unknown>): Cari => ({
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
    kategori:
      s.kategori === "DATA" || s.kategori === "AUTH" ? s.kategori : undefined,
    aksi:
      typeof s.aksi === "string" && Object.hasOwn(KEJADIAN, s.aksi)
        ? s.aksi
        : undefined,
    dari: teksIso(s.dari),
    sampai: teksIso(s.sampai),
    user: Number(s.user) > 0 ? Math.floor(Number(s.user)) : undefined,
    tabel: typeof s.tabel === "string" && s.tabel ? s.tabel : undefined,
    record:
      s.record != null && String(s.record) !== ""
        ? String(s.record)
        : undefined,
  }),
  component: HalamanAuditLog,
})

const pelaku = (r: AuditLog) =>
  r.username ?? (r.user_id !== null ? `#${r.user_id}` : "—")
const dataLabel = (r: AuditLog) =>
  r.tabel ? `${r.tabel}${r.record_id ? ` #${r.record_id}` : ""}` : "—"

function Kejadian({ aksi }: { aksi: string }) {
  const label = KEJADIAN[aksi] ?? aksi
  return KEAMANAN.has(aksi) ? (
    <StatusBadge status={label as Status} />
  ) : (
    <>{label}</>
  )
}

function HalamanAuditLog() {
  const bisa = useIzin()
  return bisa(MENU, "VIEW") ? <DaftarAudit /> : <TanpaAkses nama="Audit Log" />
}

function DaftarAudit() {
  const cari = Route.useSearch()
  const navigate = Route.useNavigate()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const zona = me.port_akses.find((p) => p.inisial === port)!.zona_waktu
  const [buka, setBuka] = React.useState<AuditLog | null>(null)

  const params = {
    page: cari.page ?? 1,
    kategori: cari.kategori,
    aksi: cari.aksi,
    user_id: cari.user,
    tabel: cari.tabel,
    record_id: cari.record,
    dari: cari.dari && batasHariUtc(cari.dari, zona),
    sampai: cari.sampai && batasHariUtc(cari.sampai, zona, 1),
  }
  const daftar = useQuery({
    queryKey: ["audit_log", params],
    queryFn: () => apiDaftar<AuditLog>("/audit-log", params),
    placeholderData: keepPreviousData,
  })

  const inisialPort = React.useMemo(
    () => new Map(me.port_akses.map((p) => [p.id, p.inisial])),
    [me.port_akses]
  )
  const namaPort = React.useCallback(
    (id: number | null) =>
      id === null ? "—" : (inisialPort.get(id) ?? `#${id}`),
    [inisialPort]
  )
  const kolom = React.useMemo(() => {
    const k = kolomUntuk<AuditLog>()
    return k.columns([
      k.accessor("waktu", {
        header: "Waktu",
        cell: (c) => (
          <span className="whitespace-nowrap tabular-nums">
            {formatWaktu(c.getValue(), zona, { detik: true })} {labelZona(zona)}
          </span>
        ),
      }),
      k.display({
        id: "pelaku",
        header: "Pelaku",
        cell: (c) => pelaku(c.row.original),
      }),
      k.accessor("aksi", {
        header: "Kejadian",
        cell: (c) => <Kejadian aksi={c.getValue()} />,
      }),
      k.display({
        id: "data",
        header: "Data",
        cell: (c) => dataLabel(c.row.original),
      }),
      k.accessor("port_id", {
        header: "Port",
        cell: (c) => namaPort(c.getValue()),
      }),
    ])
  }, [zona, namaPort])

  const ubahCari = React.useCallback(
    (ubah: Partial<Cari>) =>
      void navigate({ search: (s) => ({ ...s, page: undefined, ...ubah }) }),
    [navigate]
  )
  const adaFilter = Object.entries(cari).some(
    ([k, v]) => k !== "page" && v !== undefined
  )
  const namaPelaku =
    daftar.data?.data.find((r) => r.user_id === cari.user)?.username ??
    `#${cari.user}`

  return (
    <HalamanList
      judul="Audit Log"
      filter={
        <>
          <Select
            items={KATEGORI}
            value={cari.kategori ?? "semua"}
            onValueChange={(v) =>
              ubahCari({
                kategori: v === "semua" ? undefined : (v as Cari["kategori"]),
              })
            }
          >
            <SelectTrigger aria-label="Filter kategori" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KATEGORI.map((k) => (
                <SelectItem key={k.value} value={k.value}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            items={PILIHAN_KEJADIAN}
            value={cari.aksi ?? "semua"}
            onValueChange={(v) =>
              ubahCari({ aksi: v === "semua" ? undefined : String(v) })
            }
          >
            <SelectTrigger aria-label="Filter kejadian" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PILIHAN_KEJADIAN.map((k) => (
                <SelectItem key={k.value} value={k.value}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FilterTanggal
            key={`dari-${cari.dari ?? ""}`}
            id="dari"
            label="Dari"
            nilai={cari.dari}
            onUbah={(dari) => ubahCari({ dari })}
          />
          <FilterTanggal
            key={`sampai-${cari.sampai ?? ""}`}
            id="sampai"
            label="Sampai"
            nilai={cari.sampai}
            onUbah={(sampai) => ubahCari({ sampai })}
          />
          {cari.user && (
            <Chip
              label={`Pelaku: ${namaPelaku}`}
              onHapus={() => ubahCari({ user: undefined })}
            />
          )}
          {cari.tabel && (
            <Chip
              label={`Data: ${cari.tabel}${cari.record ? ` #${cari.record}` : ""}`}
              onHapus={() => ubahCari({ tabel: undefined, record: undefined })}
            />
          )}
          {adaFilter && (
            <Button
              variant="ghost"
              onClick={() => void navigate({ search: {} })}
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
        onBaris={setBuka}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {adaFilter
                  ? "Tidak ada kejadian yang cocok"
                  : "Belum ada kejadian"}
              </EmptyTitle>
              <EmptyDescription>
                {adaFilter
                  ? "Ubah atau reset filter."
                  : "Perubahan data dan kejadian login akan tercatat di sini."}
              </EmptyDescription>
            </EmptyHeader>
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
      {buka && (
        <DetailAudit
          baris={buka}
          zona={zona}
          namaPort={namaPort}
          onTutup={() => setBuka(null)}
          onFilter={(filter) => {
            setBuka(null)
            void navigate({ search: filter })
          }}
        />
      )}
    </HalamanList>
  )
}

function FilterTanggal({
  id,
  label,
  nilai,
  onUbah,
}: {
  id: string
  label: string
  nilai?: string
  onUbah: (iso?: string) => void
}) {
  const [teks, setTeks] = React.useState(nilai ? formatTanggal(nilai) : "")
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="w-36">
        <InputTanggal
          id={id}
          value={teks}
          onChange={(t) => {
            setTeks(t)
            const iso = uraiTanggal(t)
            if (t === "" || iso) onUbah(iso ?? undefined)
          }}
        />
      </div>
    </div>
  )
}

function Chip({ label, onHapus }: { label: string; onHapus: () => void }) {
  return (
    <Button variant="secondary" size="sm" onClick={onHapus}>
      {label}
      <XIcon />
      <span className="sr-only">(hapus filter)</span>
    </Button>
  )
}

type Perubahan =
  | { jenis: "kosong" }
  | { jenis: "daftar"; diberikan: string[]; dicabut: string[] }
  | {
      jenis: "kolom"
      dua: boolean
      baris: { kolom: string; sebelum: unknown; sesudah: unknown }[]
    }

const DISEMBUNYIKAN = new Set(["updated_at", "updated_by"])
const objek = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v)

function bandingkan(sebelum: unknown, sesudah: unknown): Perubahan {
  if (Array.isArray(sebelum) || Array.isArray(sesudah)) {
    const lama = new Set((Array.isArray(sebelum) ? sebelum : []).map(String))
    const baru = new Set((Array.isArray(sesudah) ? sesudah : []).map(String))
    return {
      jenis: "daftar",
      diberikan: [...baru].filter((x) => !lama.has(x)),
      dicabut: [...lama].filter((x) => !baru.has(x)),
    }
  }
  const a = objek(sebelum) ? sebelum : null
  const b = objek(sesudah) ? sesudah : null
  if (!a && !b) return { jenis: "kosong" }
  const dua = Boolean(a && b)
  const kolom = [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])]
  return {
    jenis: "kolom",
    dua,
    baris: kolom
      .filter(
        (k) =>
          !dua ||
          (!DISEMBUNYIKAN.has(k) &&
            JSON.stringify(a?.[k]) !== JSON.stringify(b?.[k]))
      )
      .map((k) => ({ kolom: k, sebelum: a?.[k], sesudah: b?.[k] })),
  }
}

function teksNilai(v: unknown) {
  if (v === null || v === undefined) return "—"
  if (typeof v === "boolean") return v ? "Ya" : "Tidak"
  if (typeof v === "object") return JSON.stringify(v)
  return String(v)
}

function DetailAudit({
  baris,
  zona,
  namaPort,
  onTutup,
  onFilter,
}: {
  baris: AuditLog
  zona: string
  namaPort: (id: number | null) => string
  onTutup: () => void
  onFilter: (filter: Cari) => void
}) {
  const waktu = `${formatWaktu(baris.waktu, zona, { detik: true })} ${labelZona(zona)}`
  const perubahan = bandingkan(baris.sebelum, baris.sesudah)
  return (
    <Sheet
      open
      onOpenChange={(b) => {
        if (!b) onTutup()
      }}
    >
      <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>
            {KEJADIAN[baris.aksi] ?? baris.aksi}
            {baris.tabel && ` · ${dataLabel(baris)}`}
          </SheetTitle>
          <SheetDescription>
            {waktu} · {pelaku(baris)}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Waktu</dt>
            <dd className="tabular-nums">{waktu}</dd>
            <dt className="text-muted-foreground">Kejadian</dt>
            <dd>
              <Kejadian aksi={baris.aksi} />
            </dd>
            <dt className="text-muted-foreground">Pelaku</dt>
            <dd>
              {pelaku(baris)}
              {baris.username && baris.user_id !== null && (
                <span className="text-muted-foreground">
                  {" "}
                  (#{baris.user_id})
                </span>
              )}
            </dd>
            <dt className="text-muted-foreground">Port</dt>
            <dd>{namaPort(baris.port_id)}</dd>
            <dt className="text-muted-foreground">Data</dt>
            <dd>{dataLabel(baris)}</dd>
            <dt className="text-muted-foreground">IP</dt>
            <dd>{baris.ip ?? "—"}</dd>
            <dt className="text-muted-foreground">Request ID</dt>
            <dd className="font-mono text-xs break-all">
              {baris.request_id ?? "—"}
            </dd>
          </dl>
          <section className="flex flex-col gap-2 border-t pt-4">
            <h3 className="text-sm font-medium">Perubahan</h3>
            <IsiPerubahan perubahan={perubahan} />
          </section>
        </div>
        <SheetFooter className="flex-row flex-wrap items-center border-t">
          {baris.tabel && baris.record_id && (
            <Button
              variant="outline"
              onClick={() =>
                onFilter({ tabel: baris.tabel!, record: baris.record_id! })
              }
            >
              Riwayat data ini
            </Button>
          )}
          {baris.user_id !== null && (
            <Button
              variant="outline"
              onClick={() => onFilter({ user: baris.user_id! })}
            >
              Kejadian oleh {pelaku(baris)}
            </Button>
          )}
          <Button variant="outline" className="ml-auto" onClick={onTutup}>
            Tutup
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function IsiPerubahan({ perubahan }: { perubahan: Perubahan }) {
  if (perubahan.jenis === "kosong") {
    return (
      <p className="text-sm text-muted-foreground">
        Tidak ada perubahan data yang dicatat untuk kejadian ini.
      </p>
    )
  }
  if (perubahan.jenis === "daftar") {
    return (
      <div className="flex flex-col gap-3 text-sm">
        {(
          [
            ["Diberikan", perubahan.diberikan],
            ["Dicabut", perubahan.dicabut],
          ] as const
        ).map(([judul, isi]) => (
          <div key={judul} className="flex flex-col gap-1">
            <span className="text-muted-foreground">
              {judul} ({isi.length})
            </span>
            {isi.length ? (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-xs">
                {isi.map((x) => (
                  <li key={x}>{x.replace(":", " · ")}</li>
                ))}
              </ul>
            ) : (
              <span>—</span>
            )}
          </div>
        ))}
      </div>
    )
  }
  if (!perubahan.baris.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Tidak ada kolom yang berubah.
      </p>
    )
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Kolom</TableHead>
          {perubahan.dua ? (
            <>
              <TableHead>Sebelum</TableHead>
              <TableHead>Sesudah</TableHead>
            </>
          ) : (
            <TableHead>Nilai</TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {perubahan.baris.map((b) => (
          <TableRow key={b.kolom}>
            <TableCell className="font-mono text-xs">{b.kolom}</TableCell>
            {perubahan.dua ? (
              <>
                <TableCell className="break-all whitespace-normal">
                  {teksNilai(b.sebelum)}
                </TableCell>
                <TableCell className="break-all whitespace-normal">
                  {teksNilai(b.sesudah)}
                </TableCell>
              </>
            ) : (
              <TableCell className="break-all whitespace-normal">
                {teksNilai(b.sebelum ?? b.sesudah)}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
