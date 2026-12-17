import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useParams, useRouteContext } from "@tanstack/react-router"
import { ChevronLeftIcon } from "lucide-react"

import {
  FormTarif,
  MemuatTarif,
  type IntiTarif,
  type Nilai,
} from "@/components/form-tarif-port"
import { TanpaAkses } from "@/components/halaman-list"
import { GagalMuat } from "@/components/tabel-data"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { api, apiDaftar } from "@/lib/api"
import { useIzin } from "@/lib/izin"
import { cn } from "@/lib/utils"

type Induk = { id: number; kode: string; nama: string }

export type KonfigTarifInduk = IntiTarif & {
  slug: string
  induk: { kolom: string; slug: string; judul: string; perPort?: boolean }
  nilai: (rekam: Nilai | null, portId: number, indukId: number) => Nilai
}

type Props = { cfg: KonfigTarifInduk; from: string; indukId?: number }

export function HalamanTarifInduk(props: Props) {
  const bisa = useIzin()
  if (!bisa(props.cfg.menu, "VIEW"))
    return <TanpaAkses nama={props.cfg.judul} />
  return <DuaPanel {...props} />
}

function Kosong({ judul, teks }: { judul: string; teks: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{judul}</EmptyTitle>
        <EmptyDescription>{teks}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function DuaPanel({ cfg, from, indukId }: Props) {
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const daftarInduk = useQuery({
    queryKey: [cfg.induk.slug, "semua", cfg.induk.perPort ? portId : null],
    queryFn: () =>
      apiDaftar<Induk>(`/${cfg.induk.slug}`, {
        port_id: cfg.induk.perPort ? portId : undefined,
        sort: "kode",
        limit: 100,
      }),
  })
  const daftarTarif = useQuery({
    queryKey: [cfg.slug, "daftar", portId],
    queryFn: () =>
      apiDaftar<Nilai>(`/${cfg.slug}`, { port_id: portId, limit: 100 }),
  })
  const tarifDari = new Map(
    (daftarTarif.data?.data ?? []).map((t) => [t[cfg.induk.kolom], t])
  )
  const siap =
    daftarInduk.status === "success" && daftarTarif.status === "success"
  const terpilih = daftarInduk.data?.data.find((i) => i.id === indukId)
  const tautan = (id?: number) => ({
    from: from as never,
    to: "." as const,
    search: { induk: id } as never,
  })

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">{cfg.judul}</h1>
      <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:items-start">
        <nav
          aria-label={`Daftar ${cfg.induk.judul}`}
          className={cn(indukId && "max-md:hidden")}
        >
          {daftarInduk.status === "error" || daftarTarif.status === "error" ? (
            <GagalMuat
              onCobaLagi={() => {
                void daftarInduk.refetch()
                void daftarTarif.refetch()
              }}
            />
          ) : !siap ? (
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : daftarInduk.data.data.length === 0 ? (
            <Kosong
              judul={`Belum ada ${cfg.induk.judul}`}
              teks={`Tambahkan ${cfg.induk.judul} di Master Data dulu.`}
            />
          ) : (
            <ul className="flex flex-col gap-1">
              {daftarInduk.data.data.map((i) => (
                <li key={i.id}>
                  <Link
                    {...tautan(i.id)}
                    aria-current={i.id === indukId ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-0.5 rounded-md px-3 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      i.id === indukId && "bg-muted"
                    )}
                  >
                    <span className="font-medium">{i.nama}</span>
                    <span className="text-xs text-muted-foreground">
                      {i.kode}
                      {!tarifDari.has(i.id) && " · Belum diisi"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>

        <section className={cn("min-w-0", !indukId && "max-md:hidden")}>
          {indukId && (
            <Link
              {...tautan()}
              className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:hidden"
            >
              <ChevronLeftIcon className="size-4" />
              Semua {cfg.induk.judul}
            </Link>
          )}
          {!indukId ? (
            <Kosong
              judul={`Pilih ${cfg.induk.judul} di kiri`}
              teks="Tarif yang dipilih akan tampil di sini."
            />
          ) : !siap ? (
            <MemuatTarif />
          ) : !terpilih ? (
            <Kosong
              judul={`${cfg.induk.judul} tidak ditemukan`}
              teks="Data ini mungkin sudah dihapus atau bukan milik port yang sedang aktif."
            />
          ) : (
            <MuatTarifInduk
              key={terpilih.id}
              cfg={cfg}
              induk={terpilih}
              tarif={tarifDari.get(terpilih.id)}
              portId={portId}
            />
          )}
        </section>
      </div>
    </div>
  )
}

function MuatTarifInduk({
  cfg,
  induk,
  tarif,
  portId,
}: {
  cfg: KonfigTarifInduk
  induk: Induk
  tarif?: Nilai
  portId: number
}) {
  const queryClient = useQueryClient()
  const q = useQuery({
    queryKey: [cfg.slug, "detail", tarif?.id],
    queryFn: () => api<Nilai>(`/${cfg.slug}/${tarif!.id}?include=children`),
    enabled: tarif != null,
  })
  if (tarif && q.status === "pending") return <MemuatTarif />
  if (tarif && q.status === "error") {
    return <GagalMuat onCobaLagi={() => void q.refetch()} />
  }
  const rekam = tarif ? (q.data ?? null) : null

  return (
    <FormTarif
      key={rekam ? "ada" : "baru"}
      inti={cfg}
      rekam={rekam}
      portId={portId}
      nilai={(r) => cfg.nilai(r, portId, induk.id)}
      urlTambah={`/${cfg.slug}`}
      urlRekam={(r) => `/${cfg.slug}/${r.id}`}
      onTersimpan={async (data) => {
        queryClient.setQueryData([cfg.slug, "detail", data.id], data)
        await queryClient.invalidateQueries({ queryKey: [cfg.slug, "daftar"] })
      }}
      penuh={false}
      kepala={
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-medium">
            {induk.kode} — {induk.nama}
          </h2>
          {!rekam && (
            <p className="text-sm text-muted-foreground">Tarif belum diisi.</p>
          )}
        </div>
      }
    />
  )
}
