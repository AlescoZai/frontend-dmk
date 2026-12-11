import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { StatusBadge } from "@/components/status-badge"
import { GagalMuat } from "@/components/tabel-data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { api, ApiError, daftarRoleQuery } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { teksOpsional } from "@/lib/format"
import { terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"
import { cn } from "@/lib/utils"

type Role = components["schemas"]["app_role"]
type Matriks = components["schemas"]["MatriksHakAkses"]
type MenuMatriks = components["schemas"]["MenuMatriks"]

const MENU = "SYS.ROLE"
const SETARA_ADMIN: Record<string, string> = {
  "SYS.ROLE": "Ubah",
  "SYS.PENGGUNA": "Tambah/Ubah",
}

export const Route = createFileRoute("/$port/sistem/role")({
  staticData: { title: "Role & Hak Akses" },
  validateSearch: (s: Record<string, unknown>): { role?: number } => ({
    role: Number(s.role) > 0 ? Math.floor(Number(s.role)) : undefined,
  }),
  component: HalamanRole,
})

function HalamanRole() {
  const bisa = useIzin()
  return bisa(MENU, "VIEW") ? (
    <DuaPanelRole />
  ) : (
    <TanpaAkses nama="Role & Hak Akses" />
  )
}

function DuaPanelRole() {
  const { role: roleId } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { me } = Route.useRouteContext()
  const bisa = useIzin()
  const [buka, setBuka] = React.useState<Role | "baru" | null>(null)

  const daftar = useQuery(daftarRoleQuery)
  const terpilih = daftar.data?.data.find((r) => r.id === roleId)
  const pilih = (id?: number) => void navigate({ search: { role: id } })

  return (
    <HalamanList
      judul="Role & Hak Akses"
      aksi={
        bisa(MENU, "ADD") && (
          <Button onClick={() => setBuka("baru")}>
            <PlusIcon />
            Tambah Role
          </Button>
        )
      }
    >
      <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:items-start">
        <nav aria-label="Daftar role" className={cn(roleId && "max-md:hidden")}>
          {daftar.status === "pending" ? (
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : daftar.status === "error" ? (
            <GagalMuat onCobaLagi={() => void daftar.refetch()} />
          ) : (
            <ul className="flex flex-col gap-1">
              {daftar.data.data.map((r) => (
                <li key={r.id}>
                  <Link
                    from={Route.fullPath}
                    to="."
                    search={{ role: r.id }}
                    aria-current={r.id === roleId ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-0.5 rounded-md px-3 py-2 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                      r.id === roleId && "bg-muted"
                    )}
                  >
                    <span className="flex flex-wrap items-center gap-2 font-medium">
                      {r.nama}
                      {r.id === me.role?.id && (
                        <Badge variant="outline">Role Anda</Badge>
                      )}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      {r.kode}
                      {!r.is_aktif && <StatusBadge status="Nonaktif" />}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>

        <section className={cn("min-w-0", !roleId && "max-md:hidden")}>
          {roleId && (
            <Link
              from={Route.fullPath}
              to="."
              search={{}}
              className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground md:hidden"
            >
              <ChevronLeftIcon className="size-4" />
              Semua role
            </Link>
          )}
          {!roleId ? (
            <Kosong
              judul="Pilih role di kiri"
              teks="Hak akses role yang dipilih akan tampil di sini."
            />
          ) : daftar.status === "pending" ? (
            <Skeleton className="h-24" />
          ) : !terpilih ? (
            daftar.status === "success" && (
              <Kosong
                judul="Role tidak ditemukan"
                teks="Role ini mungkin sudah dihapus."
              />
            )
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <h2 className="text-base font-medium">{terpilih.nama}</h2>
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    {terpilih.kode}
                    <StatusBadge
                      status={terpilih.is_aktif ? "Aktif" : "Nonaktif"}
                    />
                  </p>
                  {terpilih.keterangan && (
                    <p className="text-sm text-muted-foreground">
                      {terpilih.keterangan}
                    </p>
                  )}
                </div>
                {(bisa(MENU, "EDIT") || bisa(MENU, "DELETE")) && (
                  <Button variant="outline" onClick={() => setBuka(terpilih)}>
                    <PencilIcon />
                    Ubah Role
                  </Button>
                )}
              </div>
              <PanelMatriks
                key={terpilih.id}
                role={terpilih}
                roleSendiri={terpilih.id === me.role?.id}
              />
            </div>
          )}
        </section>
      </div>

      {buka !== null && (
        <FormRole
          key={buka === "baru" ? "baru" : buka.id}
          role={buka === "baru" ? null : buka}
          roleSendiri={buka !== "baru" && buka.id === me.role?.id}
          onTutup={() => setBuka(null)}
          onPilih={pilih}
        />
      )}
    </HalamanList>
  )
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

function PanelMatriks({
  role,
  roleSendiri,
}: {
  role: Role
  roleSendiri: boolean
}) {
  const matriks = useQuery({
    queryKey: ["hak_akses", role.id],
    queryFn: () => api<Matriks>(`/hak-akses/matriks?role_id=${role.id}`),
    staleTime: Infinity,
  })
  if (matriks.status === "pending") {
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-11" />
        ))}
      </div>
    )
  }
  if (matriks.status === "error") {
    return <GagalMuat onCobaLagi={() => void matriks.refetch()} />
  }
  return (
    <EditorMatriks
      key={matriks.dataUpdatedAt}
      role={role}
      menu={matriks.data.menu}
      roleSendiri={roleSendiri}
    />
  )
}

const kunci = (menu: string, aksi: string) => `${menu}:${aksi}`

type Baris = { menu: MenuMatriks; dalam: boolean }

function susunModul(menu: MenuMatriks[]) {
  const anak = new Map<string | null, MenuMatriks[]>()
  for (const m of menu) anak.set(m.induk, [...(anak.get(m.induk) ?? []), m])
  const turun = (kode: string, dalam: boolean): Baris[] =>
    (anak.get(kode) ?? []).flatMap((m) => [
      { menu: m, dalam },
      ...turun(m.kode, true),
    ])
  return (anak.get(null) ?? []).map((akar) => {
    const baris = turun(akar.kode, false)
    return {
      akar,
      baris,
      daun: baris.map((b) => b.menu).filter((m) => m.aksi.length),
    }
  })
}

function EditorMatriks({
  role,
  menu,
  roleSendiri,
}: {
  role: Role
  menu: MenuMatriks[]
  roleSendiri: boolean
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const bisaUbah = bisa(MENU, "EDIT") && !roleSendiri
  const modul = React.useMemo(() => susunModul(menu), [menu])
  const awal = React.useMemo(
    () =>
      new Set(
        menu.flatMap((m) =>
          m.aksi.filter((a) => a.diizinkan).map((a) => kunci(m.kode, a.kode))
        )
      ),
    [menu]
  )
  const [pilihan, setPilihan] = React.useState(awal)
  const [terbuka, setTerbuka] = React.useState<Set<string>>(() => new Set())
  const perubahan =
    [...pilihan].filter((k) => !awal.has(k)).length +
    [...awal].filter((k) => !pilihan.has(k)).length
  const kotor = perubahan > 0

  const blocker = useBlocker({
    shouldBlockFn: () => kotor,
    enableBeforeUnload: () => kotor,
    withResolver: true,
  })

  const simpan = useMutation({
    mutationFn: () => {
      const izin: Record<string, string[]> = {}
      for (const k of pilihan) {
        const [m, a] = k.split(":")
        ;(izin[m] ??= []).push(a)
      }
      return api(`/hak-akses/role/${role.id}`, {
        method: "PUT",
        body: { izin },
      })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["hak_akses", role.id] })
      toast.add({ title: `Hak akses ${role.nama} disimpan`, type: "success" })
    },
    onError: (e) =>
      toast.add({
        title:
          e instanceof ApiError
            ? (e.details?.[0]?.message ?? e.message)
            : "Gagal menyimpan.",
        type: "error",
      }),
  })

  function ubah(m: MenuMatriks, aksi: string, centang: boolean) {
    setPilihan((lama) => {
      const baru = new Set(lama)
      if (centang) {
        baru.add(kunci(m.kode, aksi))
        baru.add(kunci(m.kode, "VIEW"))
      } else if (aksi === "VIEW") {
        for (const a of m.aksi) baru.delete(kunci(m.kode, a.kode))
      } else {
        baru.delete(kunci(m.kode, aksi))
      }
      return baru
    })
  }

  function isiModul(daun: MenuMatriks[], isi: boolean) {
    setPilihan((lama) => {
      const baru = new Set(lama)
      for (const m of daun) {
        for (const a of m.aksi) {
          if (isi) baru.add(kunci(m.kode, a.kode))
          else baru.delete(kunci(m.kode, a.kode))
        }
      }
      return baru
    })
  }

  function lipat(kode: string) {
    setTerbuka((lama) => {
      const baru = new Set(lama)
      if (!baru.delete(kode)) baru.add(kode)
      return baru
    })
  }

  return (
    <div className="flex flex-col gap-2">
      {!bisaUbah && (
        <p className="text-sm text-muted-foreground">
          {roleSendiri
            ? "Ini role Anda — hak aksesnya hanya bisa diubah oleh pengguna dengan role lain."
            : "Anda hanya bisa melihat hak akses role ini."}
        </p>
      )}

      {modul.map(({ akar, baris, daun }) => {
        const total = daun.reduce((n, m) => n + m.aksi.length, 0)
        const terisi = daun.reduce(
          (n, m) =>
            n + m.aksi.filter((a) => pilihan.has(kunci(m.kode, a.kode))).length,
          0
        )
        const buka = terbuka.has(akar.kode)
        return (
          <section key={akar.kode} className="rounded-lg border">
            <div className="flex flex-wrap items-center gap-1 p-1">
              <Button
                variant="ghost"
                className="min-w-48 flex-1 justify-start"
                aria-expanded={buka}
                aria-controls={`modul-${akar.kode}`}
                onClick={() => lipat(akar.kode)}
              >
                {buka ? <ChevronDownIcon /> : <ChevronRightIcon />}
                <span className="font-medium">{akar.nama}</span>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {terisi} / {total} izin
                </span>
              </Button>
              {bisaUbah && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Centang semua izin ${akar.nama}`}
                    onClick={() => isiModul(daun, true)}
                  >
                    Semua
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Kosongkan izin ${akar.nama}`}
                    onClick={() => isiModul(daun, false)}
                  >
                    Kosongkan
                  </Button>
                </>
              )}
            </div>
            {buka && (
              <div
                id={`modul-${akar.kode}`}
                className="flex flex-col gap-3 border-t px-4 py-3"
              >
                {baris.map(({ menu: m, dalam }) =>
                  m.aksi.length === 0 ? (
                    <p
                      key={m.kode}
                      className="pt-1 text-xs font-medium text-muted-foreground"
                    >
                      {m.nama}
                    </p>
                  ) : (
                    <div
                      key={m.kode}
                      className={cn(
                        "flex flex-col gap-1.5 sm:flex-row sm:items-start",
                        dalam && "sm:pl-4"
                      )}
                    >
                      <span className="flex flex-wrap items-center gap-2 text-sm sm:w-48 sm:shrink-0">
                        {m.nama}
                        {SETARA_ADMIN[m.kode] && (
                          <Badge variant="outline">
                            {SETARA_ADMIN[m.kode]} setara admin
                          </Badge>
                        )}
                      </span>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                        {m.aksi.map((a) => (
                          <label
                            key={a.kode}
                            className="flex items-center gap-1.5 text-sm"
                          >
                            <Checkbox
                              aria-label={`${m.nama}: ${a.nama}`}
                              checked={pilihan.has(kunci(m.kode, a.kode))}
                              onCheckedChange={(c) => ubah(m, a.kode, c)}
                              readOnly={!bisaUbah}
                            />
                            {a.nama}
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        )
      })}

      {bisaUbah && (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t bg-background py-3">
          <span className="text-sm text-muted-foreground">
            {kotor
              ? `${perubahan} perubahan belum disimpan`
              : "Tidak ada perubahan"}
          </span>
          <div className="ml-auto flex gap-2">
            <Button
              variant="outline"
              disabled={!kotor || simpan.isPending}
              onClick={() => setPilihan(awal)}
            >
              Batalkan
            </Button>
            <Button
              disabled={!kotor || simpan.isPending}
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
        deskripsi="Perubahan hak akses yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}

const skema = z.object({
  kode: z
    .string()
    .trim()
    .min(1, "Kode wajib diisi")
    .max(30, "Maksimal 30 karakter"),
  nama: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi")
    .max(100, "Maksimal 100 karakter"),
  keterangan: teksOpsional(65535),
  is_aktif: z.boolean(),
})

function FormRole({
  role,
  roleSendiri,
  onTutup,
  onPilih,
}: {
  role: Role | null
  roleSendiri: boolean
  onTutup: () => void
  onPilih: (id?: number) => void
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const baru = role === null
  const bisaSimpan = bisa(MENU, baru ? "ADD" : "EDIT")

  const form = useForm<z.input<typeof skema>, unknown, z.output<typeof skema>>({
    resolver: zodResolver(skema),
    defaultValues: {
      kode: role?.kode ?? "",
      nama: role?.nama ?? "",
      keterangan: role?.keterangan ?? "",
      is_aktif: role?.is_aktif ?? true,
    },
  })
  const { errors, isDirty } = form.formState

  const simpan = useMutation({
    mutationFn: ({ kode, ...ubahan }: z.output<typeof skema>) =>
      baru
        ? api<Role>("/app-role", { method: "POST", body: { kode, ...ubahan } })
        : api<Role>(`/app-role/${role.id}`, { method: "PATCH", body: ubahan }),
    onSuccess: async (r) => {
      await queryClient.invalidateQueries({ queryKey: ["app_role"] })
      toast.add({
        title: baru ? "Role ditambahkan" : "Role disimpan",
        type: "success",
      })
      onTutup()
      if (baru) onPilih(r.id)
    },
    onError: (e) => terapkanError(form, e),
  })
  const hapus = useMutation({
    mutationFn: () => api(`/app-role/${role?.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      onPilih()
      onTutup()
      await queryClient.invalidateQueries({ queryKey: ["app_role"] })
      toast.add({ title: "Role dihapus", type: "success" })
    },
    onError: (e) => {
      setTanyaHapus(false)
      toast.add({
        title:
          e instanceof ApiError && e.code === "STILL_REFERENCED"
            ? "Role masih dipakai pengguna. Pindahkan penggunanya ke role lain, atau nonaktifkan role ini."
            : e instanceof ApiError
              ? e.message
              : "Gagal menghapus.",
        type: "error",
      })
    },
  })

  return (
    <>
      <FormSheet
        open
        onTutup={onTutup}
        judul={baru ? "Tambah Role" : bisaSimpan ? "Ubah Role" : "Role"}
        kotor={isDirty}
        menyimpan={simpan.isPending}
        bisaSimpan={bisaSimpan}
        galat={errors.root?.message}
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
        aksiKiri={
          !baru &&
          !roleSendiri &&
          bisa(MENU, "DELETE") && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setTanyaHapus(true)}
            >
              <Trash2Icon />
              Hapus
            </Button>
          )
        }
      >
        <fieldset disabled={!bisaSimpan} className="contents">
          <Isian id="kode" label="Kode" wajib galat={errors.kode}>
            <Input
              id="kode"
              readOnly={!baru}
              aria-invalid={Boolean(errors.kode)}
              {...form.register("kode")}
            />
            {!baru && (
              <FieldDescription>
                Kode tidak bisa diubah setelah role dibuat.
              </FieldDescription>
            )}
          </Isian>
          <Isian id="nama" label="Nama" wajib galat={errors.nama}>
            <Input
              id="nama"
              aria-invalid={Boolean(errors.nama)}
              {...form.register("nama")}
            />
          </Isian>
          <Isian id="keterangan" label="Keterangan" galat={errors.keterangan}>
            <Textarea
              id="keterangan"
              aria-invalid={Boolean(errors.keterangan)}
              {...form.register("keterangan")}
            />
          </Isian>
          <Field
            orientation="horizontal"
            data-invalid={Boolean(errors.is_aktif)}
          >
            <Controller
              control={form.control}
              name="is_aktif"
              render={({ field }) => (
                <Switch
                  id="is_aktif"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={!bisaSimpan || roleSendiri}
                />
              )}
            />
            <FieldLabel htmlFor="is_aktif">Aktif</FieldLabel>
          </Field>
          <FieldDescription>
            {roleSendiri
              ? "Role Anda sendiri tidak bisa dinonaktifkan."
              : "Pengguna dengan role ini langsung kehilangan semua akses bila role dinonaktifkan."}
          </FieldDescription>
          <FieldError errors={[errors.is_aktif]} />
        </fieldset>
      </FormSheet>
      <Konfirmasi
        open={tanyaHapus}
        judul="Hapus role?"
        deskripsi={
          <>
            <strong>{role?.nama}</strong> beserta seluruh hak aksesnya akan
            dihapus permanen. Role yang masih dipakai pengguna tidak bisa
            dihapus.
          </>
        }
        aksi="Hapus"
        destruktif
        memproses={hapus.isPending}
        onYa={() => hapus.mutate()}
        onBatal={() => setTanyaHapus(false)}
      />
    </>
  )
}
