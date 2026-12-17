import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useBlocker, useParams, useRouteContext } from "@tanstack/react-router"
import {
  get,
  useForm,
  type FieldError,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form"
import type { z } from "zod"

import { Bidang, type IsianMaster } from "@/components/halaman-master"
import { TanpaAkses } from "@/components/halaman-list"
import { Konfirmasi } from "@/components/konfirmasi"
import { GagalMuat } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { api, ApiError } from "@/lib/api"
import { KONFLIK, terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"
import { cn } from "@/lib/utils"

export type Nilai = Record<string, unknown>

export type KonteksTarif = {
  form: UseFormReturn<Nilai>
  bisaSimpan: boolean
  portId: number
  bidang: (daftar: IsianMaster[]) => React.ReactNode
  induk?: Record<string, unknown>
}

export type IntiTarif = {
  menu: string
  judul: string
  skema: z.ZodType<Nilai, Nilai>
  kirim?: (nilai: Nilai) => Nilai
  Isi: React.ComponentType<KonteksTarif>
}

export type KonfigTarif = IntiTarif & {
  slug: string
  keterangan: string
  nilai: (rekam: Nilai | null, portId: number) => Nilai
}

export function MemuatTarif() {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-10" />
      ))}
    </div>
  )
}

export function HalamanTarifPort({ cfg }: { cfg: KonfigTarif }) {
  const bisa = useIzin()
  if (!bisa(cfg.menu, "VIEW")) return <TanpaAkses nama={cfg.judul} />
  return <MuatTarif cfg={cfg} />
}

function MuatTarif({ cfg }: { cfg: KonfigTarif }) {
  const queryClient = useQueryClient()
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const kunci = [cfg.slug, portId]
  const q = useQuery({
    queryKey: kunci,
    queryFn: async () => {
      try {
        return await api<Nilai>(`/${cfg.slug}/${portId}?include=children`)
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      }
    },
  })
  if (q.status === "pending") return <MemuatTarif />
  if (q.status === "error") {
    return <GagalMuat onCobaLagi={() => void q.refetch()} />
  }
  return (
    <FormTarif
      key={`${portId}-${q.data ? "ada" : "baru"}`}
      inti={cfg}
      rekam={q.data}
      portId={portId}
      nilai={(r) => cfg.nilai(r, portId)}
      urlTambah={`/${cfg.slug}`}
      urlRekam={() => `/${cfg.slug}/${portId}`}
      onTersimpan={(data) => queryClient.setQueryData(kunci, data)}
      kepala={
        <div className="flex flex-col gap-1">
          <h1 className="text-lg font-semibold">{cfg.judul}</h1>
          <p className="text-sm text-muted-foreground">
            {q.data
              ? `${cfg.keterangan} untuk port ${port}.`
              : `Tarif ${cfg.judul} port ${port} belum diisi.`}
          </p>
        </div>
      }
    />
  )
}

export function FormTarif({
  inti,
  rekam,
  portId,
  nilai,
  urlTambah,
  urlRekam,
  onTersimpan,
  kepala,
  penuh = true,
  induk,
}: {
  inti: IntiTarif
  rekam: Nilai | null
  portId: number
  nilai: (rekam: Nilai | null) => Nilai
  urlTambah: string
  urlRekam: (rekam: Nilai) => string
  onTersimpan: (data: Nilai) => unknown
  kepala:
    | React.ReactNode
    | ((k: {
        form: UseFormReturn<Nilai>
        bisaSimpan: boolean
      }) => React.ReactNode)
  penuh?: boolean
  induk?: Record<string, unknown>
}) {
  const bisa = useIzin()
  const bisaSimpan = bisa(inti.menu, rekam ? "EDIT" : "ADD")

  const form = useForm<Nilai>({
    resolver: zodResolver(inti.skema) as unknown as Resolver<Nilai>,
    defaultValues: nilai(rekam),
  })
  const { isDirty, errors } = form.formState

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty,
    enableBeforeUnload: () => form.formState.isDirty,
    withResolver: true,
  })

  async function terima(data: Nilai) {
    form.reset(nilai(data))
    await onTersimpan(data)
  }

  const simpan = useMutation({
    mutationFn: (body: Nilai) =>
      rekam
        ? api<Nilai>(urlRekam(rekam), { method: "PATCH", body })
        : api<Nilai>(urlTambah, { method: "POST", body }),
    onSuccess: async (data) => {
      await terima(data)
      toast.add({ title: `Tarif ${inti.judul} disimpan`, type: "success" })
    },
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Nilai>(`${urlRekam(rekam!)}?include=children`),
    onSuccess: terima,
    onError: (e) => terapkanError(form, e),
  })

  const bidang = (daftar: IsianMaster[]) =>
    daftar.map((i) => (
      <Bidang
        key={i.nama}
        isian={i}
        form={form}
        rekam={rekam as never}
        galat={get(errors, i.nama) as FieldError | undefined}
        bisaSimpan={bisaSimpan}
      />
    ))
  const { Isi } = inti

  return (
    <div className="flex flex-col gap-4">
      {typeof kepala === "function" ? kepala({ form, bisaSimpan }) : kepala}

      <form
        noValidate
        onSubmit={form.handleSubmit((d) =>
          simpan.mutate(inti.kirim ? inti.kirim(d) : d)
        )}
        className="flex flex-col gap-4"
      >
        {errors.root?.message && (
          <div role="alert" className="flex flex-col items-start gap-2">
            <p className="text-sm text-destructive">{errors.root.message}</p>
            {errors.root.type === KONFLIK && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => muatUlang.mutate()}
              >
                Muat ulang data
              </Button>
            )}
          </div>
        )}
        <fieldset disabled={!bisaSimpan} className="contents">
          <Isi
            form={form}
            bisaSimpan={bisaSimpan}
            portId={portId}
            bidang={bidang}
            induk={induk}
          />
        </fieldset>
        {bisaSimpan && (
          <div
            className={cn(
              "sticky bottom-0 flex items-center gap-2 border-t bg-background py-3",
              penuh && "-mx-4 px-4 md:-mx-6 md:px-6"
            )}
          >
            <div className="ml-auto flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || simpan.isPending}
                onClick={() => form.reset()}
              >
                Batalkan
              </Button>
              <Button type="submit" disabled={simpan.isPending}>
                {simpan.isPending && <Spinner />}
                Simpan
              </Button>
            </div>
          </div>
        )}
      </form>

      <Konfirmasi
        open={blocker.status === "blocked"}
        judul="Buang perubahan?"
        deskripsi={`Perubahan tarif ${inti.judul} yang belum disimpan akan hilang.`}
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
