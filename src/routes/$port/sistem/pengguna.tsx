import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { CheckIcon, CopyIcon, KeyRoundIcon, PlusIcon } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { ComboboxFK } from "@/components/combobox-fk"
import { FormSheet } from "@/components/form-sheet"
import { HalamanList, TanpaAkses } from "@/components/halaman-list"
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
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/toast"
import { api, apiDaftar, ApiError, daftarRoleQuery } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { formatWaktu, waktuUtc } from "@/lib/format"
import { terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"

type AppUser = components["schemas"]["app_user"]
type Pengguna = components["schemas"]["Pengguna"]
type PenggunaBaru = components["schemas"]["PenggunaBaru"]
type Karyawan = components["schemas"]["employee"]
type PortTambahan = components["schemas"]["user_port_access"]
type Sandi = { username: string; password: string }
type Cari = {
  page?: number
  sort?: "last_login_at"
  order?: "desc"
  q?: string
  status?: "aktif" | "nonaktif"
  role?: number
}

const MENU = "SYS.PENGGUNA"
const URUT = ["username", "last_login_at"]
const STATUS_FILTER = [
  { value: "semua", label: "Semua status" },
  { value: "aktif", label: "Aktif" },
  { value: "nonaktif", label: "Nonaktif" },
]

export const Route = createFileRoute("/$port/sistem/pengguna")({
  staticData: { title: "Pengguna" },
  validateSearch: (s: Record<string, unknown>): Cari => ({
    page: Number(s.page) > 1 ? Math.floor(Number(s.page)) : undefined,
    sort: s.sort === "last_login_at" ? "last_login_at" : undefined,
    order: s.order === "desc" ? "desc" : undefined,
    q: s.q != null && String(s.q) !== "" ? String(s.q) : undefined,
    status:
      s.status === "aktif" || s.status === "nonaktif" ? s.status : undefined,
    role: Number(s.role) > 0 ? Math.floor(Number(s.role)) : undefined,
  }),
  component: HalamanPengguna,
})

const terkunci = (u: AppUser) =>
  u.locked_until !== null && waktuUtc(u.locked_until) > Date.now()

function statusPengguna(u: AppUser): Status {
  if (!u.is_aktif) return "Nonaktif"
  if (terkunci(u)) return "Terkunci"
  if (u.must_change_password) return "Wajib ganti password"
  return "Aktif"
}

function usulkanUsername(nama: string) {
  const kata = nama
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  return (
    kata.length > 1 ? `${kata[0]}.${kata.at(-1)}` : (kata[0] ?? "")
  ).slice(0, 50)
}

function HalamanPengguna() {
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Pengguna" />
  const kurang = [
    !bisa("SYS.ROLE", "VIEW") && "Role & Hak Akses",
    !bisa("SYS.KARYAWAN", "VIEW") && "Karyawan",
  ].filter(Boolean)
  if (kurang.length) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Akses Anda belum lengkap untuk layar Pengguna</EmptyTitle>
          <EmptyDescription>
            Layar ini juga membutuhkan izin Lihat pada {kurang.join(" dan ")}.
            Hubungi admin untuk menambahkannya ke role Anda.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return <DaftarPengguna />
}

function DaftarPengguna() {
  const cari = Route.useSearch()
  const navigate = Route.useNavigate()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const bisa = useIzin()
  const portAktif = me.port_akses.find((p) => p.inisial === port)!
  const [buka, setBuka] = React.useState<AppUser | "baru" | null>(null)
  const [sandi, setSandi] = React.useState<Sandi | null>(null)

  const sort = cari.sort ?? "username"
  const order = cari.order ?? "asc"
  const params = {
    port_id: portAktif.id,
    page: cari.page ?? 1,
    sort,
    order,
    q: cari.q,
    is_aktif: cari.status ? cari.status === "aktif" : undefined,
    role_id: cari.role,
  }
  const daftar = useQuery({
    queryKey: ["app_user", params],
    queryFn: () => apiDaftar<AppUser>("/app-user", params),
    placeholderData: keepPreviousData,
  })
  const roles = useQuery(daftarRoleQuery)
  const daftarRole = React.useMemo(() => roles.data?.data ?? [], [roles.data])

  const kolom = React.useMemo(() => {
    const k = kolomUntuk<AppUser>()
    const namaRole = new Map(daftarRole.map((r) => [r.id, r.nama]))
    return k.columns([
      k.accessor("username", { header: "Username" }),
      k.accessor("role_id", {
        header: "Role",
        cell: (c) => namaRole.get(c.getValue() ?? 0) ?? "—",
      }),
      k.accessor("last_login_at", {
        header: "Login terakhir",
        cell: (c) => formatWaktu(c.getValue(), portAktif.zona_waktu) || "—",
      }),
      k.display({
        id: "status",
        header: "Status",
        cell: (c) => <StatusBadge status={statusPengguna(c.row.original)} />,
      }),
    ])
  }, [daftarRole, portAktif.zona_waktu])

  const ubahCari = React.useCallback(
    (ubah: Partial<Cari>) =>
      void navigate({ search: (s) => ({ ...s, page: undefined, ...ubah }) }),
    [navigate]
  )
  const roleFilter = [
    { value: "semua", label: "Semua role" },
    ...daftarRole.map((r) => ({ value: String(r.id), label: r.nama })),
  ]
  const tambah = bisa(MENU, "ADD") && (
    <Button onClick={() => setBuka("baru")}>
      <PlusIcon />
      Tambah Pengguna
    </Button>
  )
  const adaFilter = Boolean(cari.q || cari.status || cari.role)

  return (
    <HalamanList
      judul="Pengguna"
      aksi={tambah}
      filter={
        <>
          <KotakCari
            nilai={cari.q ?? ""}
            onCari={(q) => ubahCari({ q: q || undefined })}
            placeholder="Cari username…"
          />
          <Select
            items={roleFilter}
            value={cari.role ? String(cari.role) : "semua"}
            onValueChange={(v) =>
              ubahCari({ role: v === "semua" ? undefined : Number(v) })
            }
          >
            <SelectTrigger aria-label="Filter role" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roleFilter.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            items={STATUS_FILTER}
            value={cari.status ?? "semua"}
            onValueChange={(v) =>
              ubahCari({
                status: v === "semua" ? undefined : (v as Cari["status"]),
              })
            }
          >
            <SelectTrigger aria-label="Filter status" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTER.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
    >
      <TabelData
        kolom={kolom}
        data={daftar.data?.data}
        status={daftar.status}
        onCobaLagi={() => void daftar.refetch()}
        urut={{ sort, order }}
        urutBisa={URUT}
        onUrut={(k) =>
          ubahCari({
            sort: k === "username" ? undefined : (k as Cari["sort"]),
            order: sort === k && order === "asc" ? "desc" : undefined,
          })
        }
        onBaris={setBuka}
        kosong={
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>
                {adaFilter
                  ? "Tidak ada pengguna yang cocok"
                  : "Belum ada pengguna"}
              </EmptyTitle>
              <EmptyDescription>
                {adaFilter
                  ? "Ubah kata kunci atau filter."
                  : `Pengguna port ${port} yang ditambahkan akan muncul di sini.`}
              </EmptyDescription>
            </EmptyHeader>
            {!adaFilter && tambah && <EmptyContent>{tambah}</EmptyContent>}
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
      {buka !== null && (
        <FormPengguna
          key={buka === "baru" ? "baru" : buka.id}
          pengguna={buka === "baru" ? null : buka}
          portId={portAktif.id}
          zona={portAktif.zona_waktu}
          onTutup={() => setBuka(null)}
          onSandi={setSandi}
        />
      )}
      <DialogSandi sandi={sandi} onTutup={() => setSandi(null)} />
    </HalamanList>
  )
}

function FormPengguna(props: {
  pengguna: AppUser | null
  portId: number
  zona: string
  onTutup: () => void
  onSandi: (s: Sandi) => void
}) {
  const id = props.pengguna?.id
  const tambahan = useQuery({
    queryKey: ["user_port_access", id],
    queryFn: () =>
      apiDaftar<PortTambahan>("/user-port-access", { user_id: id, limit: 100 }),
    enabled: id !== undefined,
  })
  if (id !== undefined && tambahan.isPending) return null
  return (
    <IsiFormPengguna
      {...props}
      portAkses={tambahan.data?.data.map((r) => r.port_id) ?? []}
      gagalMuat={tambahan.isError}
    />
  )
}

const skema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[A-Za-z0-9._-]{3,50}$/,
      "3–50 karakter: huruf, angka, titik, minus, atau garis bawah"
    ),
  employee_id: z.number().nullable(),
  role_id: z
    .number()
    .nullable()
    .refine((v) => v !== null, "Role wajib dipilih"),
  port_id: z.number({ error: "Port wajib dipilih" }),
  is_head_office: z.boolean(),
  port_akses: z.array(z.number()),
  is_aktif: z.boolean(),
})

function IsiFormPengguna({
  pengguna,
  portId,
  zona,
  portAkses,
  gagalMuat,
  onTutup,
  onSandi,
}: {
  pengguna: AppUser | null
  portId: number
  zona: string
  portAkses: number[]
  gagalMuat: boolean
  onTutup: () => void
  onSandi: (s: Sandi) => void
}) {
  const bisa = useIzin()
  const queryClient = useQueryClient()
  const { me } = Route.useRouteContext()
  const roles = useQuery(daftarRoleQuery)
  const [tanyaReset, setTanyaReset] = React.useState(false)
  const baru = pengguna === null
  const sendiri = pengguna?.id === me.id
  const bisaSimpan = bisa(MENU, baru ? "ADD" : "EDIT") && !gagalMuat
  const terkunciKolom = !bisaSimpan || sendiri

  const form = useForm<z.input<typeof skema>, unknown, z.output<typeof skema>>({
    resolver: zodResolver(skema),
    defaultValues: {
      username: pengguna?.username ?? "",
      employee_id: pengguna?.employee_id ?? null,
      role_id: pengguna?.role_id ?? null,
      port_id: pengguna?.port_id ?? portId,
      is_head_office: pengguna?.is_head_office ?? false,
      port_akses: portAkses,
      is_aktif: pengguna?.is_aktif ?? true,
    },
  })
  const { errors, isDirty } = form.formState
  const [employeeId, portTerpilih] = useWatch({
    control: form.control,
    name: ["employee_id", "port_id"],
  })
  const akunKaryawan = useQuery({
    queryKey: ["app_user", "karyawan", employeeId],
    queryFn: () =>
      apiDaftar<AppUser>("/app-user", { employee_id: employeeId!, limit: 5 }),
    enabled: employeeId !== null,
  })
  const akunLain =
    akunKaryawan.data?.data.filter((u) => u.id !== pengguna?.id) ?? []
  const portLain = me.port_akses.filter((p) => p.id !== portTerpilih)
  const roleItems = (roles.data?.data ?? []).map((r) => ({
    value: r.id,
    label: r.is_aktif ? r.nama : `${r.nama} (nonaktif)`,
    disabled: !r.is_aktif,
  }))
  const portItems = me.port_akses.map((p) => ({
    value: p.id,
    label: `${p.inisial} — ${p.nama}`,
  }))

  async function segarkan() {
    await queryClient.invalidateQueries({ queryKey: ["app_user"] })
    await queryClient.invalidateQueries({ queryKey: ["user_port_access"] })
  }

  const simpan = useMutation({
    mutationFn: (
      d: z.output<typeof skema>
    ): Promise<PenggunaBaru | Pengguna> => {
      const port_akses = d.port_akses.filter((p) => p !== d.port_id)
      if (baru) {
        return api<PenggunaBaru>("/pengguna", {
          method: "POST",
          body: {
            username: d.username,
            employee_id: d.employee_id,
            role_id: d.role_id,
            port_id: d.port_id,
            is_head_office: d.is_head_office,
            port_akses,
          },
        })
      }
      return api<Pengguna>(`/pengguna/${pengguna.id}`, {
        method: "PATCH",
        body: sendiri
          ? { employee_id: d.employee_id }
          : {
              employee_id: d.employee_id,
              role_id: d.role_id,
              port_id: d.port_id,
              is_head_office: d.is_head_office,
              is_aktif: d.is_aktif,
              port_akses,
            },
      })
    },
    onSuccess: async (hasil) => {
      await segarkan()
      onTutup()
      if ("password_sementara" in hasil) {
        onSandi({
          username: hasil.pengguna.username,
          password: hasil.password_sementara,
        })
      } else {
        toast.add({ title: "Pengguna disimpan", type: "success" })
      }
    },
    onError: (e) => terapkanError(form, e),
  })
  const reset = useMutation({
    mutationFn: () =>
      api<components["schemas"]["PasswordSementara"]>(
        `/pengguna/${pengguna?.id}/reset-password`,
        { method: "POST" }
      ),
    onSuccess: async (hasil) => {
      setTanyaReset(false)
      await segarkan()
      onTutup()
      onSandi({
        username: pengguna!.username,
        password: hasil.password_sementara,
      })
    },
    onError: (e) => {
      setTanyaReset(false)
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal mereset password.",
        type: "error",
      })
    },
  })

  return (
    <>
      <FormSheet
        open
        onTutup={onTutup}
        judul={
          baru ? "Tambah Pengguna" : bisaSimpan ? "Ubah Pengguna" : "Pengguna"
        }
        kotor={isDirty}
        menyimpan={simpan.isPending}
        bisaSimpan={bisaSimpan}
        galat={
          gagalMuat
            ? "Gagal memuat port tambahan. Tutup lalu buka lagi."
            : errors.root?.message
        }
        onSubmit={form.handleSubmit((d) => simpan.mutate(d))}
        aksiKiri={
          !baru &&
          !sendiri &&
          bisa(MENU, "EDIT") && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setTanyaReset(true)}
            >
              <KeyRoundIcon />
              Reset Password
            </Button>
          )
        }
      >
        {sendiri && (
          <p className="text-sm text-muted-foreground">
            Ini akun Anda — role, port, head office, port tambahan, dan status
            hanya bisa diubah pengguna lain.
          </p>
        )}
        <fieldset disabled={!bisaSimpan} className="contents">
          <Isian id="employee_id" label="Karyawan" galat={errors.employee_id}>
            <Controller
              control={form.control}
              name="employee_id"
              render={({ field }) => (
                <ComboboxFK<Karyawan>
                  id="employee_id"
                  slug="employee"
                  nilai={field.value}
                  onUbah={(nilai, k) => {
                    field.onChange(nilai)
                    if (baru && k && !form.getFieldState("username").isDirty) {
                      form.setValue("username", usulkanUsername(k.nama))
                    }
                  }}
                  label={(k) => `${k.nik} — ${k.nama}`}
                  filter={{ is_aktif: true }}
                  disabled={!bisaSimpan}
                />
              )}
            />
            {akunLain.length > 0 && (
              <FieldDescription>
                Karyawan ini sudah punya akun:{" "}
                {akunLain.map((u) => u.username).join(", ")}
              </FieldDescription>
            )}
          </Isian>
          <Isian id="username" label="Username" wajib galat={errors.username}>
            <Input
              id="username"
              readOnly={!baru}
              autoComplete="off"
              aria-invalid={Boolean(errors.username)}
              {...form.register("username")}
            />
            <FieldDescription>
              {baru
                ? "Diusulkan dari nama karyawan; boleh diubah. Tidak bisa diubah setelah dibuat."
                : "Username tidak bisa diubah."}
            </FieldDescription>
          </Isian>
          <Isian id="role_id" label="Role" wajib galat={errors.role_id}>
            <Controller
              control={form.control}
              name="role_id"
              render={({ field }) => (
                <Select
                  items={roleItems}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={terkunciKolom}
                >
                  <SelectTrigger
                    id="role_id"
                    className="w-full"
                    aria-invalid={Boolean(errors.role_id)}
                  >
                    <SelectValue placeholder="Pilih role" />
                  </SelectTrigger>
                  <SelectContent>
                    {roleItems.map((r) => (
                      <SelectItem
                        key={r.value}
                        value={r.value}
                        disabled={r.disabled}
                      >
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Isian>
          <Isian id="port_id" label="Port" wajib galat={errors.port_id}>
            <Controller
              control={form.control}
              name="port_id"
              render={({ field }) => (
                <Select
                  items={portItems}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={terkunciKolom}
                >
                  <SelectTrigger id="port_id" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {portItems.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Isian>
          <Field
            orientation="horizontal"
            data-invalid={Boolean(errors.is_head_office)}
          >
            <Controller
              control={form.control}
              name="is_head_office"
              render={({ field }) => (
                <Switch
                  id="is_head_office"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={terkunciKolom}
                />
              )}
            />
            <FieldLabel htmlFor="is_head_office">Head office</FieldLabel>
          </Field>
          <FieldDescription>
            Juga mengakses semua port di bawah port ini.
          </FieldDescription>
          <FieldError errors={[errors.is_head_office]} />
          {portLain.length > 0 && (
            <FieldSet data-invalid={Boolean(errors.port_akses)}>
              <FieldLegend variant="label">Port tambahan</FieldLegend>
              <Controller
                control={form.control}
                name="port_akses"
                render={({ field }) => (
                  <div className="flex flex-col gap-2">
                    {portLain.map((p) => (
                      <label
                        key={p.id}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Checkbox
                          checked={field.value.includes(p.id)}
                          onCheckedChange={(c) =>
                            field.onChange(
                              c
                                ? [...field.value, p.id]
                                : field.value.filter((x) => x !== p.id)
                            )
                          }
                          disabled={terkunciKolom}
                        />
                        {p.inisial} — {p.nama}
                      </label>
                    ))}
                  </div>
                )}
              />
              <FieldError errors={[errors.port_akses]} />
            </FieldSet>
          )}
          {!baru && (
            <>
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
                      disabled={terkunciKolom}
                    />
                  )}
                />
                <FieldLabel htmlFor="is_aktif">Aktif</FieldLabel>
              </Field>
              <FieldDescription>
                Pengguna nonaktif tidak bisa login; sesi yang berjalan langsung
                diakhiri.
              </FieldDescription>
              <FieldError errors={[errors.is_aktif]} />
            </>
          )}
        </fieldset>
        {pengguna && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t pt-4 text-sm">
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <StatusBadge status={statusPengguna(pengguna)} />
            </dd>
            {terkunci(pengguna) && (
              <>
                <dt className="text-muted-foreground">Terkunci sampai</dt>
                <dd>
                  {formatWaktu(pengguna.locked_until, zona)} — reset password
                  untuk membuka kunci
                </dd>
              </>
            )}
            <dt className="text-muted-foreground">Login terakhir</dt>
            <dd>{formatWaktu(pengguna.last_login_at, zona) || "—"}</dd>
            <dt className="text-muted-foreground">Password diganti</dt>
            <dd>{formatWaktu(pengguna.password_changed_at, zona) || "—"}</dd>
            <dt className="text-muted-foreground">Gagal login</dt>
            <dd className="tabular-nums">{pengguna.failed_login_count}×</dd>
            <dt className="text-muted-foreground">Dibuat</dt>
            <dd>{formatWaktu(pengguna.created_at, zona)}</dd>
          </dl>
        )}
      </FormSheet>
      <Konfirmasi
        open={tanyaReset}
        judul="Reset password?"
        deskripsi={
          <>
            Password sementara baru dibuat untuk{" "}
            <strong>{pengguna?.username}</strong> dan semua sesinya diakhiri.
            Kunci login (bila ada) ikut dibuka.
          </>
        }
        aksi="Reset Password"
        destruktif
        memproses={reset.isPending}
        onYa={() => reset.mutate()}
        onBatal={() => setTanyaReset(false)}
      />
    </>
  )
}

function DialogSandi({
  sandi,
  onTutup,
}: {
  sandi: Sandi | null
  onTutup: () => void
}) {
  const [tersalin, setTersalin] = React.useState(false)

  function salin() {
    if (!sandi) return
    navigator.clipboard.writeText(sandi.password).then(
      () => setTersalin(true),
      () =>
        toast.add({
          title: "Gagal menyalin. Pilih teks password lalu salin manual.",
          type: "error",
        })
    )
  }

  return (
    <Dialog
      open={sandi !== null}
      onOpenChange={(b) => {
        if (!b) {
          setTersalin(false)
          onTutup()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Password sementara</DialogTitle>
          <DialogDescription>
            Berikan ke <strong>{sandi?.username}</strong>. Password ini hanya
            ditampilkan sekali dan wajib diganti saat login pertama.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <code className="flex-1 rounded-md border bg-muted px-3 py-2 font-mono text-sm break-all select-all">
            {sandi?.password}
          </code>
          <Button variant="outline" onClick={salin}>
            {tersalin ? <CheckIcon /> : <CopyIcon />}
            {tersalin ? "Tersalin" : "Salin"}
          </Button>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              setTersalin(false)
              onTutup()
            }}
          >
            Selesai
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
