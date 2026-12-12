import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router"
import { ChevronLeftIcon, Trash2Icon } from "lucide-react"
import {
  Controller,
  useForm,
  useWatch,
  type FieldError,
  type Resolver,
} from "react-hook-form"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import {
  Bidang,
  nilaiAwal,
  skemaDari,
  TIPE_DEPOSIT,
  YA_TIDAK,
  type IsianMaster,
} from "@/components/halaman-master"
import { TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { TabelIsian } from "@/components/tabel-isian"
import { GagalMuat } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/toast"
import { api, ApiError } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { KONFLIK, terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"

type Maskapai = components["schemas"]["maskapai"]
type Group = components["schemas"]["group_maskapai"]
type Nilai = Record<string, unknown>

const MENU = "MD.MASKAPAI"
const JENIS = ["DIRECT", "TRANSIT"] as const
const labelKode = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

const ISIAN_DATA: IsianMaster[] = [
  { jenis: "kode-otomatis", nama: "kode", label: "Kode" },
  { jenis: "port-aktif", nama: "port_id", label: "Port Center" },
  {
    jenis: "fk",
    nama: "group_maskapai_id",
    label: "Group",
    slug: "group-maskapai",
    labelFk: labelKode,
    wajib: true,
  },
  {
    jenis: "teks",
    nama: "nama",
    label: "Nama Maskapai",
    maks: 150,
    wajib: true,
  },
  {
    jenis: "teks",
    nama: "format_smu",
    label: "Format No. SMU",
    maks: 50,
    petunjuk: "Kosongkan untuk memakai format group",
  },
  {
    jenis: "teks",
    nama: "tampilan_report",
    label: "Tampilan Report",
    maks: 150,
    petunjuk: "Di desktop sama dengan nama group",
  },
  { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
]
const ISIAN_KETENTUAN: IsianMaster[] = [
  {
    jenis: "pilihan",
    nama: "pembulatan_berat_volume",
    label: "Pembulatan Berat Volume",
    opsi: [
      { value: "ROUND_UP", label: "Round Up" },
      { value: "ROUND_DOWN", label: "Round Down" },
      { value: "ROUND_HALF", label: "Round Half" },
    ],
    bawaan: "ROUND_UP",
    wajib: true,
  },
  {
    jenis: "teks",
    nama: "penghitungan_surcharge",
    label: "Penghitungan Surcharge",
    maks: 40,
    wajib: true,
    saran: ["Berdasarkan Jml Kg Terbesar"],
  },
  {
    jenis: "angka",
    nama: "berat_minim_kg",
    label: "Berat Minim Normal (Kg)",
    desimal: 3,
  },
  {
    jenis: "pilihan",
    nama: "tipe_hitung_smu_per_kg",
    label: "Penghitungan Biaya SMU per Kg",
    opsi: [
      { value: 1, label: "Tipe 1 (tanpa beda range kg)" },
      { value: 2, label: "Tipe 2 (range kg)" },
      { value: 3, label: "Tipe 3 (kelas A dan B)" },
    ],
    bawaan: 1,
  },
]
const ISIAN_FUEL: IsianMaster[] = [
  {
    jenis: "angka",
    nama: "fs_berat_minim_kg",
    label: "Berat Minim (Kg)",
    desimal: 3,
  },
]
const SEMUA_ISIAN = [...ISIAN_DATA, ...ISIAN_KETENTUAN, ...ISIAN_FUEL]
const KETENTUAN_PER_JENIS = [
  { nama: "max_koli_per_smu", label: "Jml. Max Koli per SMU", desimal: 0 },
  {
    nama: "berat_max_per_smu_kg",
    label: "Berat Max. per SMU (Kg)",
    desimal: 3,
  },
  {
    nama: "berat_max_per_koli_kg",
    label: "Berat Max. per Koli (Kg)",
    desimal: 3,
  },
]

const BAGIAN = [
  { kunci: "data", judul: "Data", galat: ISIAN_DATA.map((i) => i.nama) },
  {
    kunci: "specific",
    judul: "Surcharge Specific Cargo",
    galat: ["surcharge_specific"],
  },
  {
    kunci: "heavy",
    judul: "Surcharge Heavy Cargo",
    galat: ["surcharge_heavy"],
  },
  {
    kunci: "ketentuan",
    judul: "Ketentuan Cargo",
    galat: [
      "ketentuan",
      "berat_minim_khusus",
      "range_kg",
      ...ISIAN_KETENTUAN.map((i) => i.nama),
    ],
  },
  { kunci: "fuel", judul: "Fuel Surcharge", galat: ["fs_berat_minim_kg"] },
]

const ANGKA = z
  .string()
  .nullable()
  .transform((v) => v ?? "0")
const PERSEN = ANGKA.refine((v) => Number(v) <= 100, "Maksimal 100")
const unik =
  (kunci: string, pesan: string) =>
  (baris: Record<string, unknown>[], ctx: z.RefinementCtx) => {
    const ada = new Set<unknown>()
    baris.forEach((b, i) => {
      if (ada.has(b[kunci])) {
        ctx.addIssue({ code: "custom", path: [i, kunci], message: pesan })
      }
      ada.add(b[kunci])
    })
  }

const SKEMA = skemaDari(SEMUA_ISIAN)
  .extend({
    ketentuan: z.array(
      z.object({
        id: z.number().optional(),
        jenis: z.enum(JENIS),
        max_koli_per_smu: ANGKA,
        berat_max_per_smu_kg: ANGKA,
        berat_max_per_koli_kg: ANGKA,
      })
    ),
    surcharge_specific: z
      .array(
        z.object({
          id: z.number().optional(),
          jenis_specific_cargo_id: z.number({
            error: "Pilih jenis specific cargo",
          }),
          surcharge_persen: PERSEN,
        })
      )
      .superRefine(
        unik("jenis_specific_cargo_id", "Jenis sudah ada di baris lain")
      ),
    surcharge_heavy: z.array(
      z.object({
        id: z.number().optional(),
        berat_min_kg: ANGKA,
        berat_max_kg: ANGKA,
        surcharge_persen: PERSEN,
      })
    ),
    berat_minim_khusus: z
      .array(
        z.object({
          id: z.number().optional(),
          kota_id: z.number({ error: "Pilih kota tujuan" }),
          berat_minim_kg: ANGKA,
        })
      )
      .superRefine(unik("kota_id", "Tujuan sudah ada di baris lain")),
    range_kg: z.array(
      z.object({
        id: z.number().optional(),
        kode: z.string().trim().max(20, "Maksimal 20 karakter"),
        range_awal_kg: ANGKA,
        range_akhir_kg: ANGKA,
      })
    ),
  })
  .superRefine((d, ctx) => {
    if (Number(d.tipe_hitung_smu_per_kg) !== 2) return
    const ada = new Set<string>()
    ;(d.range_kg as { kode: string }[]).forEach((r, i) => {
      const pesan = !r.kode
        ? "Kode wajib diisi"
        : ada.has(r.kode)
          ? "Kode sudah ada di baris lain"
          : null
      if (pesan) {
        ctx.addIssue({
          code: "custom",
          path: ["range_kg", i, "kode"],
          message: pesan,
        })
      }
      ada.add(r.kode)
    })
  })

export const Route = createFileRoute("/$port/master-data/maskapai/$id")({
  staticData: { title: "Maskapai Penerbangan" },
  component: HalamanMaskapai,
})

function HalamanMaskapai() {
  const { id } = Route.useParams()
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Maskapai Penerbangan" />
  return id === "baru" ? (
    <FormMaskapai rekam={null} />
  ) : (
    <MuatMaskapai id={id} />
  )
}

function MuatMaskapai({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["maskapai", "detail", id],
    queryFn: () => api<Maskapai>(`/maskapai/${id}?include=children`),
  })
  if (q.status === "pending") {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    )
  }
  if (q.status === "error") {
    return q.error instanceof ApiError && q.error.status === 404 ? (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Maskapai tidak ditemukan</EmptyTitle>
          <EmptyDescription>
            Data sudah dihapus atau bukan milik port yang sedang aktif.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    ) : (
      <GagalMuat onCobaLagi={() => void q.refetch()} />
    )
  }
  return <FormMaskapai rekam={q.data} />
}

function InfoGroup({ groupId }: { groupId: number | null }) {
  const g = useQuery({
    queryKey: ["group-maskapai", groupId],
    queryFn: () => api<Group>(`/group-maskapai/${groupId}`),
    enabled: groupId != null,
    staleTime: 60_000,
  })
  const tipe = TIPE_DEPOSIT.find((t) => t.value === g.data?.tipe_deposit)?.label
  return (
    <>
      <Isian id="m-tipe-deposit" label="Tipe Deposit">
        <Input
          id="m-tipe-deposit"
          disabled
          value={g.data ? (tipe ?? "—") : ""}
        />
      </Isian>
      <Isian id="m-beli-vendor" label="Beli dari Vendor">
        <Input
          id="m-beli-vendor"
          disabled
          value={g.data ? YA_TIDAK(g.data.beli_dari_vendor) : ""}
        />
      </Isian>
      {g.data?.format_smu && (
        <p className="text-sm text-muted-foreground md:col-span-2">
          Format SMU group: {g.data.format_smu}
        </p>
      )}
    </>
  )
}

function FormMaskapai({ rekam }: { rekam: Maskapai | null }) {
  const bisa = useIzin()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const portId = me.port_akses.find((p) => p.inisial === port)!.id
  const baru = rekam === null
  const bisaSimpan = bisa(MENU, baru ? "ADD" : "EDIT")
  const [tanyaHapus, setTanyaHapus] = React.useState(false)
  const lewati = React.useRef(false)
  const lipat = useLipatan(
    BAGIAN.map((b) => b.kunci),
    baru ? ["data", "ketentuan"] : ["data"]
  )

  const nilai = (r: Maskapai | null): Nilai => ({
    ...nilaiAwal(SEMUA_ISIAN, r as never, portId),
    ketentuan: JENIS.map((jenis) => {
      const k = r?.ketentuan?.find((x) => x.jenis === jenis)
      return {
        id: k?.id,
        jenis,
        max_koli_per_smu: String(k?.max_koli_per_smu ?? 0),
        berat_max_per_smu_kg: k?.berat_max_per_smu_kg ?? "0",
        berat_max_per_koli_kg: k?.berat_max_per_koli_kg ?? "0",
      }
    }),
    surcharge_specific: (r?.surcharge_specific ?? []).map((s) => ({
      id: s.id,
      jenis_specific_cargo_id: s.jenis_specific_cargo_id,
      surcharge_persen: s.surcharge_persen,
    })),
    surcharge_heavy: (r?.surcharge_heavy ?? []).map((s) => ({
      id: s.id,
      berat_min_kg: s.berat_min_kg,
      berat_max_kg: s.berat_max_kg,
      surcharge_persen: s.surcharge_persen,
    })),
    berat_minim_khusus: (r?.berat_minim_khusus ?? []).map((b) => ({
      id: b.id,
      kota_id: b.kota_id,
      berat_minim_kg: b.berat_minim_kg,
    })),
    range_kg: (r?.range_kg ?? []).map((g) => ({
      id: g.id,
      kode: g.kode,
      range_awal_kg: g.range_awal_kg,
      range_akhir_kg: g.range_akhir_kg,
    })),
  })
  const form = useForm<Nilai>({
    resolver: zodResolver(SKEMA) as unknown as Resolver<Nilai>,
    defaultValues: nilai(rekam),
  })
  const galat = form.formState.errors as Record<string, FieldError | undefined>
  const galatKetentuan = form.formState.errors.ketentuan as unknown as
    Record<number, Record<string, FieldError | undefined>> | undefined
  const tipe = Number(
    useWatch({ control: form.control, name: "tipe_hitung_smu_per_kg" })
  )
  const groupId =
    (useWatch({ control: form.control, name: "group_maskapai_id" }) as
      number | null) ?? null
  const formBebas = form as never

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty && !lewati.current,
    enableBeforeUnload: () => form.formState.isDirty && !lewati.current,
    withResolver: true,
  })

  const keDaftar = () =>
    void navigate({ to: "/$port/master-data/maskapai", params: { port } })

  function fokusGalat() {
    setTimeout(() => {
      const nama = Object.keys(form.formState.errors).find((k) => k !== "root")
      if (nama) form.setFocus(nama)
    }, 0)
  }

  async function selesai(pesan: string) {
    lewati.current = true
    await queryClient.invalidateQueries({ queryKey: ["maskapai"] })
    toast.add({ title: pesan, type: "success" })
    keDaftar()
  }

  const simpan = useMutation({
    mutationFn: (d: Nilai) => {
      const body = {
        ...d,
        range_kg: Number(d.tipe_hitung_smu_per_kg) === 2 ? d.range_kg : [],
      }
      return baru
        ? api("/maskapai", { method: "POST", body })
        : api(`/maskapai/${rekam.id}`, { method: "PATCH", body })
    },
    onSuccess: () =>
      selesai(baru ? "Maskapai ditambahkan" : "Maskapai disimpan"),
    onError: (e) => {
      terapkanError(form, e)
      fokusGalat()
    },
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Maskapai>(`/maskapai/${rekam?.id}?include=children`),
    onSuccess: (terbaru) => {
      form.reset(nilai(terbaru))
      void queryClient.invalidateQueries({ queryKey: ["maskapai"] })
    },
    onError: (e) => terapkanError(form, e),
  })
  const hapus = useMutation({
    mutationFn: () => api(`/maskapai/${rekam?.id}`, { method: "DELETE" }),
    onSuccess: () => selesai("Maskapai dihapus"),
    onError: (e) => {
      setTanyaHapus(false)
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal menghapus.",
        type: "error",
      })
    },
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

  const isiBagian: Record<string, React.ReactNode> = {
    data: (
      <div className="grid gap-4 md:grid-cols-2">
        {bidang(ISIAN_DATA)}
        <InfoGroup groupId={groupId} />
      </div>
    ),
    specific: (
      <TabelIsian
        form={formBebas}
        nama="surcharge_specific"
        kolom={[
          {
            nama: "jenis_specific_cargo_id",
            label: "Jenis Specific Cargo",
            jenis: "fk",
            slug: "jenis-specific-cargo",
            labelFk: labelKode,
          },
          {
            nama: "surcharge_persen",
            label: "Surcharge (%)",
            jenis: "angka",
            lebar: "8rem",
          },
        ]}
        baru={{ jenis_specific_cargo_id: null, surcharge_persen: "0" }}
        kosong="Belum ada surcharge specific cargo."
        bisaSimpan={bisaSimpan}
      />
    ),
    heavy: (
      <TabelIsian
        form={formBebas}
        nama="surcharge_heavy"
        kolom={[
          {
            nama: "berat_min_kg",
            label: "Berat Min. (Kg)",
            jenis: "angka",
            desimal: 3,
          },
          {
            nama: "berat_max_kg",
            label: "Berat Max. (Kg)",
            jenis: "angka",
            desimal: 3,
          },
          { nama: "surcharge_persen", label: "Surcharge (%)", jenis: "angka" },
        ]}
        baru={{ berat_min_kg: "0", berat_max_kg: "0", surcharge_persen: "0" }}
        kosong="Belum ada surcharge heavy cargo. Rentang boleh bersentuhan, tidak boleh tumpang tindih."
        bisaSimpan={bisaSimpan}
      />
    ),
    ketentuan: (
      <div className="flex flex-col gap-4">
        <Tabs defaultValue="DIRECT">
          <TabsList>
            <TabsTrigger value="DIRECT">Direct</TabsTrigger>
            <TabsTrigger value="TRANSIT">Transit</TabsTrigger>
          </TabsList>
          {JENIS.map((jenis, idx) => (
            <TabsContent
              key={jenis}
              value={jenis}
              keepMounted
              className="grid gap-4 pt-2 md:grid-cols-3"
            >
              {KETENTUAN_PER_JENIS.map((k) => {
                const id = `ketentuan-${idx}-${k.nama}`
                return (
                  <Isian
                    key={k.nama}
                    id={id}
                    label={k.label}
                    galat={galatKetentuan?.[idx]?.[k.nama]}
                  >
                    <Controller
                      control={form.control}
                      name={`ketentuan.${idx}.${k.nama}`}
                      render={({ field }) => (
                        <InputAngka
                          id={id}
                          value={field.value as unknown as string | null}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          desimal={k.desimal}
                          disabled={!bisaSimpan}
                        />
                      )}
                    />
                  </Isian>
                )
              })}
              <p className="text-sm text-muted-foreground md:col-span-3">
                0 (nol) berarti tanpa batas.
              </p>
            </TabsContent>
          ))}
        </Tabs>
        <div className="grid gap-4 md:grid-cols-2">
          {bidang(ISIAN_KETENTUAN)}
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Berat Minim Khusus per Tujuan</h3>
          <TabelIsian
            form={formBebas}
            nama="berat_minim_khusus"
            kolom={[
              {
                nama: "kota_id",
                label: "Tujuan",
                jenis: "fk",
                slug: "kota",
                labelFk: labelKode,
              },
              {
                nama: "berat_minim_kg",
                label: "Berat Minim (Kg)",
                jenis: "angka",
                desimal: 3,
                lebar: "9rem",
              },
            ]}
            baru={{ kota_id: null, berat_minim_kg: "0" }}
            kosong="Belum ada berat minim khusus — semua tujuan memakai berat minim normal."
            bisaSimpan={bisaSimpan}
          />
        </div>
        {tipe === 2 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium">Range Kg (Tipe 2)</h3>
            <TabelIsian
              form={formBebas}
              nama="range_kg"
              kolom={[
                { nama: "kode", label: "Kode", jenis: "teks", lebar: "7rem" },
                {
                  nama: "range_awal_kg",
                  label: "Range Awal (Kg)",
                  jenis: "angka",
                  desimal: 3,
                },
                {
                  nama: "range_akhir_kg",
                  label: "Range Akhir (Kg)",
                  jenis: "angka",
                  desimal: 3,
                },
              ]}
              baru={{ kode: "", range_awal_kg: "0", range_akhir_kg: "0" }}
              kosong="Belum ada range kg. Rentang boleh bersentuhan, tidak boleh tumpang tindih."
              bisaSimpan={bisaSimpan}
            />
          </div>
        )}
      </div>
    ),
    fuel: <div className="grid gap-4 md:grid-cols-2">{bidang(ISIAN_FUEL)}</div>,
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Link
          to="/$port/master-data/maskapai"
          params={{ port }}
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          Maskapai Penerbangan
        </Link>
        <h1 className="text-lg font-semibold">
          {baru ? "Tambah Maskapai" : `${rekam.kode} — ${rekam.nama}`}
        </h1>
      </div>

      <form
        noValidate
        onSubmit={form.handleSubmit((d) => simpan.mutate(d), fokusGalat)}
        className="flex flex-col gap-3"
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
        <TombolLipatSemua
          semuaTerbuka={lipat.semuaTerbuka}
          onUbah={lipat.ubahSemua}
        />
        <fieldset disabled={!bisaSimpan} className="contents">
          {BAGIAN.map((b) => (
            <BagianLipat
              key={b.kunci}
              judul={b.judul}
              terbuka={lipat.terbuka(b.kunci)}
              onUbah={(v) => lipat.ubah(b.kunci, v)}
              galat={b.galat.some((n) => galat[n])}
            >
              {isiBagian[b.kunci]}
            </BagianLipat>
          ))}
        </fieldset>
        <div className="sticky bottom-0 -mx-4 flex items-center gap-2 border-t bg-background px-4 py-3 md:-mx-6 md:px-6">
          {!baru && bisa(MENU, "DELETE") && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setTanyaHapus(true)}
            >
              <Trash2Icon />
              Hapus
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={keDaftar}>
              {bisaSimpan ? "Batal" : "Kembali"}
            </Button>
            {bisaSimpan && (
              <Button type="submit" disabled={simpan.isPending}>
                {simpan.isPending && <Spinner />}
                Simpan
              </Button>
            )}
          </div>
        </div>
      </form>

      <Konfirmasi
        open={tanyaHapus}
        judul="Hapus maskapai?"
        deskripsi={
          <>
            <strong>{rekam?.nama}</strong> akan dihapus permanen beserta
            ketentuan dan surcharge-nya. Maskapai yang sudah dipakai tidak bisa
            dihapus — cukup nonaktifkan.
          </>
        }
        aksi="Hapus"
        destruktif
        memproses={hapus.isPending}
        onYa={() => hapus.mutate()}
        onBatal={() => setTanyaHapus(false)}
      />
      <Konfirmasi
        open={blocker.status === "blocked"}
        judul="Buang perubahan?"
        deskripsi="Perubahan data maskapai yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
