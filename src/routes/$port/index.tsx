import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Link } from "@tanstack/react-router"
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  CircleIcon,
  DatabaseIcon,
  PlaneIcon,
  Settings2Icon,
  SlidersHorizontalIcon,
  TagsIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { apiSemua } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { formatAngka } from "@/lib/angka"
import { formatTanggal, hariIni } from "@/lib/format"
import { RUTE_MENU, useIzin } from "@/lib/izin"

export const Route = createFileRoute("/$port/")({
  staticData: { title: "Beranda" },
  component: Beranda,
})

type TTKeluar = components["schemas"]["tt_outgoing"]
type TTMasuk = components["schemas"]["tt_incoming"]
type Penagihan = components["schemas"]["penagihan"]
type Pembayaran = components["schemas"]["pembayaran"]

const IKON_MODUL: Record<string, LucideIcon> = {
  MD: DatabaseIcon,
  RT: TagsIcon,
  CG: PlaneIcon,
  FN: WalletIcon,
  AC: BookOpenIcon,
  PF: SlidersHorizontalIcon,
  ABS: CalendarCheckIcon,
  SYS: Settings2Icon,
}
// Cargo dan Finance (pendapatan) tampil lebih dulu, sisanya mengikuti.
const URUT_MODUL = ["CG", "FN", "MD", "RT", "AC", "PF", "ABS", "SYS"]
const NAMA_BULAN = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
]

const STS_LABEL = {
  BELUM: "Belum",
  DITAGIH: "Ditagih",
  SEBAGIAN: "Sebagian",
  LUNAS: "Lunas",
} as const

const rupiah = (n: number) => `Rp${formatAngka(String(Math.round(n)), 0)}`
const angka = (n: number) => formatAngka(String(Math.round(n)), 0)

// Awal bulan "yyyy-mm-01" sejumlah bulan sebelum bulan dari tanggal iso.
function awalBulan(iso: string, mundur = 0) {
  const [y, m] = iso.split("-").map(Number)
  const t = new Date(Date.UTC(y, m - 1 - mundur, 1))
  return t.toISOString().slice(0, 10)
}

function KartuAngka({
  judul,
  nilai,
  keterangan,
  ikon: Ikon,
  memuat,
}: {
  judul: string
  nilai: string
  keterangan: string
  ikon: LucideIcon
  memuat: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{judul}</CardDescription>
        <CardAction>
          <Ikon className="size-5 text-muted-foreground" />
        </CardAction>
        {memuat ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <CardTitle className="text-2xl">{nilai}</CardTitle>
        )}
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{keterangan}</p>
      </CardContent>
    </Card>
  )
}

function Beranda() {
  const { port } = Route.useParams()
  const { me } = Route.useRouteContext()
  const bisa = useIzin()
  const p = me.port_akses.find((x) => x.inisial === port)!
  const hari = hariIni(p.zona_waktu)
  const bulanIni = awalBulan(hari)
  const enamBulan = awalBulan(hari, 5)

  const bolehCargo = bisa("CG.OUT.TT", "VIEW")
  const bolehTagih = me.menu.some(
    (m) => m.kode.startsWith("FN.TAGIH_PIUTANG") && bisa(m.kode, "VIEW")
  )
  const bolehBayar = bisa("FN.BAYAR_PIUTANG.KONSUMEN", "VIEW")

  // Angka dihitung dari daftar asli per port aktif, dibatasi 6 bulan
  // terakhir agar tidak menarik seluruh riwayat. Belum ada endpoint
  // agregat khusus dashboard di backend.
  const ttKeluar = useQuery({
    queryKey: ["dashboard", "tt-outgoing", p.id, enamBulan],
    queryFn: () =>
      apiSemua<TTKeluar>("/tt-outgoing", {
        port_id: p.id,
        is_void: 0,
        tgl_outgoing__gte: enamBulan,
        sort: "tgl_outgoing",
        order: "desc",
      }),
    enabled: bolehCargo,
  })
  const ttMasuk = useQuery({
    queryKey: ["dashboard", "tt-incoming", p.id, bulanIni],
    queryFn: () =>
      apiSemua<TTMasuk>("/tt-incoming", {
        port_id: p.id,
        tgl_incoming__gte: bulanIni,
      }),
    enabled: bisa("CG.IN.TT", "VIEW"),
  })
  const penagihan = useQuery({
    queryKey: ["dashboard", "penagihan", p.id, enamBulan],
    queryFn: () =>
      apiSemua<Penagihan>("/penagihan", {
        port_id: p.id,
        is_void: 0,
        tgl_penagihan__gte: enamBulan,
        sort: "tgl_penagihan",
        order: "desc",
      }),
    enabled: bolehTagih,
  })
  const pembayaran = useQuery({
    queryKey: ["dashboard", "pembayaran", p.id, bulanIni],
    queryFn: () =>
      apiSemua<Pembayaran>("/pembayaran", {
        port_id: p.id,
        jenis: "PIUTANG",
        is_void: 0,
        tgl_pembayaran__gte: bulanIni,
      }),
    enabled: bolehBayar,
  })

  const keluar = ttKeluar.data ?? []
  const keluarBulanIni = keluar.filter((t) => t.tgl_outgoing >= bulanIni)
  const kgBulanIni = keluarBulanIni.reduce(
    (s, t) => s + Number(t.total_berat_kg),
    0
  )
  const koliBulanIni = keluarBulanIni.reduce((s, t) => s + t.total_koli, 0)

  const piutang = (penagihan.data ?? []).filter((t) =>
    t.jenis.startsWith("PIUTANG")
  )
  const ditagihBulanIni = piutang
    .filter((t) => t.tgl_penagihan >= bulanIni)
    .reduce((s, t) => s + Number(t.total), 0)
  const sisaPiutang = piutang.reduce(
    (s, t) => s + Number(t.total) - Number(t.total_terbayar),
    0
  )
  const diterimaBulanIni = (pembayaran.data ?? []).reduce(
    (s, t) => s + Number(t.grand_total),
    0
  )

  // Tren TT Outgoing 6 bulan terakhir untuk grafik batang.
  const tren = Array.from({ length: 6 }, (_, i) => {
    const awal = awalBulan(hari, 5 - i)
    return {
      label: NAMA_BULAN[Number(awal.slice(5, 7)) - 1],
      jumlah: keluar.filter((t) => t.tgl_outgoing.slice(0, 7) === awal.slice(0, 7))
        .length,
      terakhir: i === 5,
    }
  })
  const trenMaks = Math.max(1, ...tren.map((t) => t.jumlah))

  // Grup modul dari menu berizin pengguna; tautan ke menu pertama tiap grup.
  const rute = RUTE_MENU as Record<string, string | undefined>
  const grup = me.menu
    .filter((m) => !m.induk)
    .map((modul) => {
      const anak = me.menu.filter((m) => m.induk === modul.kode)
      const daun = me.menu.filter(
        (m) => m.kode.startsWith(`${modul.kode}.`) && rute[m.kode]
      )
      return { modul, jumlah: anak.length, tujuan: daun[0] && rute[daun[0].kode] }
    })
    .filter((g) => g.tujuan)
    .sort(
      (a, b) =>
        URUT_MODUL.indexOf(a.modul.kode) - URUT_MODUL.indexOf(b.modul.kode)
    )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">
            Selamat datang, {me.nama ?? me.username}
          </h1>
          <p className="text-sm text-muted-foreground">
            {p.nama} ({p.inisial}) · {formatTanggal(hari)}
          </p>
        </div>
        <span className="rounded-lg bg-white px-2 py-1 ring-1 ring-foreground/10">
          <img src="/logo-dmk.png" alt="DMK Cargo & Freight Forwarding" className="h-9 w-auto" />
        </span>
      </div>

      {(bolehCargo || bolehTagih || bolehBayar) && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card className="bg-primary text-primary-foreground md:col-span-2">
            <CardHeader>
              <CardDescription className="text-primary-foreground/80">
                Pendapatan ditagihkan bulan ini
              </CardDescription>
              {penagihan.isPending && bolehTagih ? (
                <Skeleton className="h-9 w-40" />
              ) : (
                <CardTitle className="text-3xl">{rupiah(ditagihBulanIni)}</CardTitle>
              )}
            </CardHeader>
            <CardContent className="flex flex-wrap gap-x-8 gap-y-2">
              <div>
                <p className="text-sm text-primary-foreground/80">
                  Pembayaran diterima bulan ini
                </p>
                <p className="text-lg font-semibold">{rupiah(diterimaBulanIni)}</p>
              </div>
              <div>
                <p className="text-sm text-primary-foreground/80">
                  Sisa piutang (6 bulan terakhir)
                </p>
                <p className="text-lg font-semibold">{rupiah(sisaPiutang)}</p>
              </div>
            </CardContent>
          </Card>

          <KartuAngka
            judul="TT Outgoing bulan ini"
            nilai={angka(keluarBulanIni.length)}
            keterangan={`${angka(koliBulanIni)} koli · ${angka(kgBulanIni)} kg`}
            ikon={ArrowUpFromLineIcon}
            memuat={ttKeluar.isPending && bolehCargo}
          />
          <KartuAngka
            judul="TT Incoming bulan ini"
            nilai={angka(ttMasuk.data?.length ?? 0)}
            keterangan={`${angka((ttMasuk.data ?? []).reduce((s, t) => s + t.total_koli, 0))} koli diterima`}
            ikon={ArrowDownToLineIcon}
            memuat={ttMasuk.isPending}
          />
        </div>
      )}

      {bolehCargo && (
        <div className="grid gap-4 xl:grid-cols-5">
          <Card className="xl:col-span-3">
            <CardHeader>
              <CardTitle>TT Outgoing 6 bulan terakhir</CardTitle>
              <CardDescription>
                Jumlah tanda terima keluar per bulan di {p.nama}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {ttKeluar.isPending ? (
                <Skeleton className="h-40 w-full" />
              ) : (
                <div className="flex h-40 items-end gap-2 sm:gap-4">
                  {tren.map((t) => (
                    <div
                      key={t.label}
                      className="flex flex-1 flex-col items-center gap-2"
                    >
                      <span className="text-sm font-medium">{t.jumlah}</span>
                      <div
                        className={
                          t.terakhir
                            ? "w-full max-w-14 rounded-t-md bg-destructive"
                            : "w-full max-w-14 rounded-t-md bg-primary/70"
                        }
                        style={{
                          height: `${Math.max(4, (t.jumlah / trenMaks) * 100)}%`,
                        }}
                      />
                      <span className="text-xs text-muted-foreground">
                        {t.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle>TT Outgoing terakhir</CardTitle>
              <CardDescription>Pengiriman keluar paling baru</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {ttKeluar.isPending ? (
                <Skeleton className="h-40 w-full" />
              ) : keluar.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada TT Outgoing dalam 6 bulan terakhir.
                </p>
              ) : (
                keluar.slice(0, 5).map((t) => (
                  <Link
                    key={t.id}
                    to="/$port/cargo/tt-outgoing/$id"
                    params={{ port, id: String(t.id) }}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-accent"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{t.no_tt}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {formatTanggal(t.tgl_outgoing)} · SMU {t.no_smu} ·{" "}
                        {t.total_koli} koli
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-medium">
                        {rupiah(Number(t.grand_total))}
                      </span>
                      <Badge
                        variant={
                          t.sts_pembayaran === "LUNAS" ? "secondary" : "outline"
                        }
                      >
                        {STS_LABEL[t.sts_pembayaran]}
                      </Badge>
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Modul</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {grup.map(({ modul, jumlah, tujuan }) => {
            const Ikon = IKON_MODUL[modul.kode] ?? CircleIcon
            const utama = modul.kode === "CG" || modul.kode === "FN"
            return (
              <Link
                key={modul.kode}
                to={tujuan as never}
                params={{ port } as never}
                className="rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Card className="h-full transition-colors hover:bg-accent">
                  <CardHeader>
                    <span
                      className={
                        utama
                          ? "flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground"
                          : "flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"
                      }
                    >
                      <Ikon className="size-5" />
                    </span>
                    <CardTitle>{modul.nama}</CardTitle>
                    <CardDescription>
                      {jumlah} menu
                      {modul.kode === "CG" && " · pengiriman & SMU"}
                      {modul.kode === "FN" && " · penagihan & pembayaran"}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>

      {(bolehCargo || bolehTagih) && (
        <p className="text-xs text-muted-foreground">
          Angka dashboard dihitung dari data {p.nama} 6 bulan terakhir.
        </p>
      )}
    </div>
  )
}
