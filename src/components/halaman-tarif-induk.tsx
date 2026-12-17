import * as React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Link,
  useNavigate,
  useParams,
  useRouteContext,
} from "@tanstack/react-router"
import { ChevronLeftIcon } from "lucide-react"

import { ComboboxFK } from "@/components/combobox-fk"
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
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { api, apiSemua } from "@/lib/api"
import type { CariInduk } from "@/lib/cari"
import { useIzin } from "@/lib/izin"
import { cn } from "@/lib/utils"

type Induk = { id: number; kode: string; nama: string } & Record<
  string,
  unknown
>

type Saringan = {
  param: "asal" | "vendor"
  kolom: string
  slug: string
  judul: string
  perPort?: boolean
}

export type KonfigTarifInduk = IntiTarif & {
  slug: string
  induk: {
    kolom: string
    slug: string
    judul: string
    perPort?: boolean
    keterangan?: (induk: Induk) => string | undefined
  }
  saringan?: Saringan[]
  nilai: (rekam: Nilai | null, portId: number, indukId: number) => Nilai
}

type Props = {
  cfg: KonfigTarifInduk
  from: string
  indukId?: number
  pilihan?: Omit<CariInduk, "induk">
}

const labelKode = (r: Induk) => `${r.kode} — ${r.nama}`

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

function DuaPanel({ cfg, from, indukId, pilihan = {} }: Props) {
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const navigate = useNavigate()
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const [cari, setCari] = React.useState("")
  const daftarInduk = useQuery({
    queryKey: [cfg.induk.slug, "semua", cfg.induk.perPort ? portId : null],
    queryFn: () =>
      apiSemua<Induk>(`/${cfg.induk.slug}`, {
        port_id: cfg.induk.perPort ? portId : undefined,
        sort: "kode",
      }),
  })
  const daftarTarif = useQuery({
    queryKey: [cfg.slug, "daftar", portId],
    queryFn: () => apiSemua<Nilai>(`/${cfg.slug}`, { port_id: portId }),
  })

  const saringan = cfg.saringan ?? []
  const nilaiSaringan = (s: Saringan) => {
    if (pilihan[s.param]) return pilihan[s.param]
    const dipakai = new Set(daftarTarif.data?.map((t) => t[s.kolom] as number))
    return dipakai.size === 1 ? [...dipakai][0] : undefined
  }
  const kunciPilihan = Object.fromEntries(
    saringan.map((s) => [s.kolom, nilaiSaringan(s)])
  )
  const kurang = saringan.filter((s) => kunciPilihan[s.kolom] == null)
  const tarifDari = new Map(
    (daftarTarif.data ?? [])
      .filter((t) =>
        saringan.every((s) => t[s.kolom] === kunciPilihan[s.kolom])
      )
      .map((t) => [t[cfg.induk.kolom], t])
  )
  const siap =
    daftarInduk.status === "success" && daftarTarif.status === "success"
  const q = cari.trim().toLowerCase()
  const tampil = (daftarInduk.data ?? []).filter(
    (i) => !q || `${i.kode} ${i.nama}`.toLowerCase().includes(q)
  )
  const terpilih = daftarInduk.data?.find((i) => i.id === indukId)
  const tautan = (id?: number) => ({
    from: from as never,
    to: "." as const,
    search: ((c: CariInduk) => ({ ...c, induk: id })) as never,
  })
  const pilih = (s: Saringan, id: number | null) =>
    void navigate({
      from: from as never,
      to: ".",
      search: ((c: CariInduk) => ({
        ...c,
        [s.param]: id ?? undefined,
      })) as never,
    })

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">{cfg.judul}</h1>
      {saringan.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {saringan.map((s) => (
            <div key={s.param} className="flex w-full flex-col gap-1 sm:w-72">
              <label
                htmlFor={`pilih-${s.param}`}
                className="text-sm font-medium"
              >
                {s.judul}
              </label>
              <ComboboxFK<Induk>
                id={`pilih-${s.param}`}
                slug={s.slug}
                nilai={(kunciPilihan[s.kolom] as number | undefined) ?? null}
                onUbah={(id) => pilih(s, id)}
                label={labelKode}
                filter={s.perPort ? { port_id: portId } : undefined}
              />
            </div>
          ))}
        </div>
      )}

      {siap && kurang.length > 0 ? (
        <Kosong
          judul={`Pilih ${kurang.map((s) => s.judul).join(" dan ")} dulu`}
          teks={`Daftar ${cfg.induk.judul} dan tarifnya tampil setelah dipilih.`}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:items-start">
          <nav
            aria-label={`Daftar ${cfg.induk.judul}`}
            className={cn(indukId && "max-md:hidden")}
          >
            {daftarInduk.status === "error" ||
            daftarTarif.status === "error" ? (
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
            ) : daftarInduk.data.length === 0 ? (
              <Kosong
                judul={`Belum ada ${cfg.induk.judul}`}
                teks={`Tambahkan ${cfg.induk.judul} di Master Data dulu.`}
              />
            ) : (
              <div className="flex flex-col gap-2">
                {daftarInduk.data.length > 10 && (
                  <>
                    <label htmlFor="cari-induk" className="sr-only">
                      Cari {cfg.induk.judul}
                    </label>
                    <Input
                      id="cari-induk"
                      type="search"
                      value={cari}
                      onChange={(e) => setCari(e.target.value)}
                      placeholder="Cari kode atau nama"
                    />
                  </>
                )}
                {tampil.length === 0 ? (
                  <p className="px-3 text-sm text-muted-foreground">
                    Tidak ada {cfg.induk.judul} yang cocok dengan “{cari}”.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {tampil.map((i) => {
                      const ket = cfg.induk.keterangan?.(i)
                      return (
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
                              {ket && ` · ${ket}`}
                              {!tarifDari.has(i.id) && " · Belum diisi"}
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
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
                key={[terpilih.id, ...Object.values(kunciPilihan)].join("-")}
                cfg={cfg}
                induk={terpilih}
                tarif={tarifDari.get(terpilih.id)}
                portId={portId}
                pilihan={kunciPilihan}
              />
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function MuatTarifInduk({
  cfg,
  induk,
  tarif,
  portId,
  pilihan,
}: {
  cfg: KonfigTarifInduk
  induk: Induk
  tarif?: Nilai
  portId: number
  pilihan: Record<string, unknown>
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
      nilai={(r) => ({ ...cfg.nilai(r, portId, induk.id), ...pilihan })}
      urlTambah={`/${cfg.slug}`}
      urlRekam={(r) => `/${cfg.slug}/${r.id}`}
      onTersimpan={async (data) => {
        queryClient.setQueryData([cfg.slug, "detail", data.id], data)
        await queryClient.invalidateQueries({ queryKey: [cfg.slug, "daftar"] })
      }}
      penuh={false}
      induk={induk}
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
