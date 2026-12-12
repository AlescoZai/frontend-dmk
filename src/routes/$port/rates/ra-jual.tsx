import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useBlocker } from "@tanstack/react-router"
import { useForm, type FieldError, type Resolver } from "react-hook-form"
import { z } from "zod"

import {
  Bidang,
  nilaiAwal,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import { TanpaAkses } from "@/components/halaman-list"
import { Konfirmasi } from "@/components/konfirmasi"
import { TabelIsian } from "@/components/tabel-isian"
import { GagalMuat } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { api, ApiError } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { KONFLIK, terapkanError, unik } from "@/lib/form"
import { useIzin } from "@/lib/izin"

type RaJual = components["schemas"]["rate_ra_jual"]
type Nilai = Record<string, unknown>

const MENU = "RT.OUT.RA_JUAL"
const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const ISIAN_GENERAL: IsianMaster[] = [
  { jenis: "port-aktif", nama: "port_id", label: "Port Center" },
  { jenis: "angka", nama: "general_per_kg", label: "Harga Jual per Kg" },
]
const ISIAN_HEAVY: IsianMaster[] = [
  {
    jenis: "angka",
    nama: "heavy_batas_kg",
    label: "Untuk berat barang yang melebihi (Kg)",
    desimal: 3,
  },
  { jenis: "angka", nama: "heavy_per_kg", label: "Harga Jual per Kg" },
]
const SEMUA_ISIAN = [...ISIAN_GENERAL, ...ISIAN_HEAVY]

const SKEMA = skemaDari(SEMUA_ISIAN).extend({
  specific: z
    .array(
      z.object({
        jenis_specific_cargo_id: z.number({
          error: "Pilih jenis specific cargo",
        }),
        harga_jual_per_kg: z
          .string()
          .nullable()
          .transform((v) => v ?? "0"),
      })
    )
    .superRefine(
      unik("jenis_specific_cargo_id", "Jenis sudah ada di baris lain")
    ),
})

export const Route = createFileRoute("/$port/rates/ra-jual")({
  staticData: { title: "RA Jual" },
  component: Halaman,
})

function Halaman() {
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="RA Jual" />
  return <MuatRaJual />
}

function MuatRaJual() {
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const q = useQuery({
    queryKey: ["rate-ra-jual", portId],
    queryFn: async () => {
      try {
        return await api<RaJual>(`/rate-ra-jual/${portId}?include=children`)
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
    <FormRaJual
      key={`${portId}-${q.data ? "ada" : "baru"}`}
      rekam={q.data}
      portId={portId}
    />
  )
}

function Bagian({
  judul,
  children,
}: {
  judul: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-medium">{judul}</h2>
      {children}
    </section>
  )
}

function FormRaJual({
  rekam,
  portId,
}: {
  rekam: RaJual | null
  portId: number
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const { port } = Route.useParams()
  const baru = rekam === null
  const bisaSimpan = bisa(MENU, baru ? "ADD" : "EDIT")
  const kunci = ["rate-ra-jual", portId]

  const nilai = (r: RaJual | null): Nilai => ({
    ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
    specific: (r?.specific ?? []).map((s) => ({
      jenis_specific_cargo_id: s.jenis_specific_cargo_id,
      harga_jual_per_kg: s.harga_jual_per_kg,
    })),
  })
  const form = useForm<Nilai>({
    resolver: zodResolver(SKEMA) as unknown as Resolver<Nilai>,
    defaultValues: nilai(rekam),
  })
  const galat = form.formState.errors as Record<string, FieldError | undefined>
  const { isDirty } = form.formState
  const formBebas = form as never

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty,
    enableBeforeUnload: () => form.formState.isDirty,
    withResolver: true,
  })

  function terima(data: RaJual) {
    form.reset(nilai(data))
    queryClient.setQueryData(kunci, data)
  }

  const simpan = useMutation({
    mutationFn: (body: Nilai) =>
      baru
        ? api<RaJual>("/rate-ra-jual", { method: "POST", body })
        : api<RaJual>(`/rate-ra-jual/${portId}`, { method: "PATCH", body }),
    onSuccess: (data) => {
      terima(data)
      toast.add({ title: "Tarif RA Jual disimpan", type: "success" })
    },
    onError: (e) => terapkanError(form, e),
  })
  const muatUlang = useMutation({
    mutationFn: () => api<RaJual>(`/rate-ra-jual/${portId}?include=children`),
    onSuccess: terima,
    onError: (e) => terapkanError(form, e),
  })

  const bidang = (daftar: IsianMaster[]) =>
    daftar.map((i) => (
      <Bidang
        key={i.nama}
        isian={i}
        form={formBebas}
        rekam={rekam as never}
        galat={galat[i.nama]}
        bisaSimpan={bisaSimpan}
      />
    ))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">RA Jual</h1>
        <p className="text-sm text-muted-foreground">
          {baru
            ? `Tarif RA Jual port ${port} belum diisi.`
            : `Harga jual Regulated Agent per kg untuk port ${port}.`}
        </p>
      </div>

      <form
        noValidate
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
        className="flex flex-col gap-6"
      >
        {form.formState.errors.root?.message && (
          <div role="alert" className="flex flex-col items-start gap-2">
            <p className="text-sm text-destructive">
              {form.formState.errors.root.message}
            </p>
            {form.formState.errors.root.type === KONFLIK && (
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
          <Bagian judul="General Cargo">
            <div className="grid gap-4 md:grid-cols-2">
              {bidang(ISIAN_GENERAL)}
            </div>
          </Bagian>
          <Bagian judul="Heavy Cargo">
            <div className="grid gap-4 md:grid-cols-2">
              {bidang(ISIAN_HEAVY)}
            </div>
          </Bagian>
          <Bagian judul="Specific Cargo">
            <TabelIsian
              form={formBebas}
              nama="specific"
              kolom={[
                {
                  nama: "jenis_specific_cargo_id",
                  label: "Jenis Specific Cargo",
                  jenis: "fk",
                  slug: "jenis-specific-cargo",
                  labelFk: labelKode,
                },
                {
                  nama: "harga_jual_per_kg",
                  label: "Hrg Jual per Kg",
                  jenis: "angka",
                  lebar: "10rem",
                },
              ]}
              baru={{ jenis_specific_cargo_id: null, harga_jual_per_kg: "0" }}
              kosong="Belum ada harga jual specific cargo."
              bisaSimpan={bisaSimpan}
            />
          </Bagian>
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
        deskripsi="Perubahan tarif RA Jual yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
