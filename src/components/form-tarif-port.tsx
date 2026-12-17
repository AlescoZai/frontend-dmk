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

export type Nilai = Record<string, unknown>

export type KonteksTarif = {
  form: UseFormReturn<Nilai>
  bisaSimpan: boolean
  portId: number
  bidang: (daftar: IsianMaster[]) => React.ReactNode
}

export type KonfigTarif = {
  slug: string
  menu: string
  judul: string
  keterangan: string
  skema: z.ZodType<Nilai, Nilai>
  nilai: (rekam: Nilai | null, portId: number) => Nilai
  Isi: React.ComponentType<KonteksTarif>
}

export function HalamanTarifPort({ cfg }: { cfg: KonfigTarif }) {
  const bisa = useIzin()
  if (!bisa(cfg.menu, "VIEW")) return <TanpaAkses nama={cfg.judul} />
  return <MuatTarif cfg={cfg} />
}

function MuatTarif({ cfg }: { cfg: KonfigTarif }) {
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const q = useQuery({
    queryKey: [cfg.slug, portId],
    queryFn: async () => {
      try {
        return await api<Nilai>(`/${cfg.slug}/${portId}?include=children`)
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null
        throw e
      }
    },
  })
  if (q.status === "pending") {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }
  if (q.status === "error") {
    return <GagalMuat onCobaLagi={() => void q.refetch()} />
  }
  return (
    <FormTarif
      key={`${portId}-${q.data ? "ada" : "baru"}`}
      cfg={cfg}
      rekam={q.data}
      portId={portId}
      port={port}
    />
  )
}

function FormTarif({
  cfg,
  rekam,
  portId,
  port,
}: {
  cfg: KonfigTarif
  rekam: Nilai | null
  portId: number
  port: string
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const baru = rekam === null
  const bisaSimpan = bisa(cfg.menu, baru ? "ADD" : "EDIT")

  const form = useForm<Nilai>({
    resolver: zodResolver(cfg.skema) as unknown as Resolver<Nilai>,
    defaultValues: cfg.nilai(rekam, portId),
  })
  const { isDirty, errors } = form.formState

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty,
    enableBeforeUnload: () => form.formState.isDirty,
    withResolver: true,
  })

  function terima(data: Nilai) {
    form.reset(cfg.nilai(data, portId))
    queryClient.setQueryData([cfg.slug, portId], data)
  }

  const simpan = useMutation({
    mutationFn: (body: Nilai) =>
      baru
        ? api<Nilai>(`/${cfg.slug}`, { method: "POST", body })
        : api<Nilai>(`/${cfg.slug}/${portId}`, { method: "PATCH", body }),
    onSuccess: (data) => {
      terima(data)
      toast.add({ title: `Tarif ${cfg.judul} disimpan`, type: "success" })
    },
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Nilai>(`/${cfg.slug}/${portId}?include=children`),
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
  const { Isi } = cfg

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">{cfg.judul}</h1>
        <p className="text-sm text-muted-foreground">
          {baru
            ? `Tarif ${cfg.judul} port ${port} belum diisi.`
            : `${cfg.keterangan} untuk port ${port}.`}
        </p>
      </div>

      <form
        noValidate
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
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
          />
        </fieldset>
        {bisaSimpan && (
          <div className="sticky bottom-0 -mx-4 flex items-center gap-2 border-t bg-background px-4 py-3 md:-mx-6 md:px-6">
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
        deskripsi={`Perubahan tarif ${cfg.judul} yang belum disimpan akan hilang.`}
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
