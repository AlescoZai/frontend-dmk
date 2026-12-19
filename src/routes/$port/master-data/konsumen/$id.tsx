import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router"
import { ChevronLeftIcon, PlusIcon, Trash2Icon } from "lucide-react"
import {
  Controller,
  useFieldArray,
  useForm,
  type Control,
  type FieldError,
  type FieldErrors,
  type Resolver,
} from "react-hook-form"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import { ComboboxFK } from "@/components/combobox-fk"
import {
  Bidang,
  ISIAN_ALAMAT,
  ISIAN_KONTAK,
  nilaiAwal,
  PPN_KATEGORI,
  skemaDari,
  type IsianMaster,
} from "@/components/halaman-master"
import { TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { Konfirmasi } from "@/components/konfirmasi"
import { GagalMuat } from "@/components/tabel-data"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { api, ApiError } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { KONFLIK, terapkanError } from "@/lib/form"
import { useIzin } from "@/lib/izin"

type Konsumen = components["schemas"]["konsumen"]
type Maskapai = components["schemas"]["maskapai"]
type Diskon = {
  id?: number
  maskapai_id: number | null
  diskon_persen: string | null
}
type Nilai = Record<string, unknown> & { maskapai_diskon: Diskon[] }

const MENU = "MD.KONSUMEN"
const SARAN_TT = [
  "SMU, WH, & RA",
  "SMU",
  "Warehouse & RA",
  "Warehouse Saja",
  "RA Saja",
]

const BAGIAN: { kunci: string; judul: string; isian: IsianMaster[] }[] = [
  {
    kunci: "data",
    judul: "Data",
    isian: [
      { jenis: "kode-otomatis", nama: "kode", label: "Kode" },
      { jenis: "port-aktif", nama: "port_id", label: "Port Center" },
      { jenis: "teks", nama: "nama", label: "Nama", maks: 150, wajib: true },
      {
        jenis: "teks",
        nama: "nama_tagihan",
        label: "Nama Tagihan",
        maks: 150,
        wajib: true,
      },
      ...ISIAN_ALAMAT,
      ...ISIAN_KONTAK,
      {
        jenis: "teks",
        nama: "tipe_konsumen",
        label: "Tipe Konsumen",
        maks: 40,
        saran: ["Umum (SMU Hrg Jual)"],
      },
      { jenis: "ya-tidak", nama: "is_aktif", label: "Aktif" },
    ],
  },
  {
    kunci: "outgoing",
    judul: "Outgoing",
    isian: [
      {
        jenis: "ya-tidak",
        nama: "kena_harga_minim_outgoing",
        label: "Kena Harga Minim Outgoing",
        bawaan: true,
      },
      {
        jenis: "teks",
        nama: "tampilan_tt_outgoing",
        label: "Tampilan TT Outgoing",
        maks: 30,
        saran: SARAN_TT,
      },
      {
        jenis: "teks",
        nama: "tampilan_biaya_dok_wh",
        label: "Tampilan Biaya Dok. WH",
        maks: 30,
        saran: ["Tampilkan Sendiri"],
      },
      {
        jenis: "ya-tidak",
        nama: "cetak_tt_incoming",
        label: "Cetak Tanda Terima TT Incoming",
        bawaan: false,
      },
      {
        jenis: "ya-tidak",
        nama: "cetak_tt_outgoing",
        label: "Cetak Tanda Terima TT Outgoing",
        bawaan: false,
      },
      {
        jenis: "ya-tidak",
        nama: "pisah_tt_oug_smu_wh",
        label: "Pisah TT Oug SMU & WH",
        bawaan: false,
      },
      {
        jenis: "pilihan",
        nama: "input_berat",
        label: "Input Berat",
        opsi: [
          { value: "RINCI", label: "Rinci" },
          { value: "GLOBAL", label: "Global" },
        ],
        bawaan: "RINCI",
      },
      {
        jenis: "angka",
        nama: "batas_max_piutang",
        label: "Batas Max. Piutang (Rp)",
        petunjuk: "0 = tanpa batas",
      },
      {
        jenis: "pilihan",
        nama: "ppn_kategori",
        label: "Persentase PPN",
        opsi: PPN_KATEGORI,
        bawaan: "BESARAN_TERTENTU",
      },
      {
        jenis: "teks",
        nama: "perhitungan_ppn_outgoing",
        label: "Perhitungan PPN Outgoing",
        maks: 30,
        saran: ["Semua"],
      },
      {
        jenis: "pilihan",
        nama: "pph_handling_mode",
        label: "Pot. PPh Handling (2%)",
        opsi: [
          { value: "TIDAK_ADA", label: "Tidak Ada" },
          { value: "PERSEN_2", label: "2%" },
          { value: "MANUAL", label: "Manual" },
        ],
        bawaan: "TIDAK_ADA",
        petunjuk: "Manual = dicentang per TT",
      },
      {
        jenis: "teks",
        nama: "perhitungan_pph_outgoing",
        label: "Perhitungan PPh Outgoing",
        maks: 30,
        saran: ["Jasa Saja"],
      },
      {
        jenis: "ya-tidak",
        nama: "update_ra_sesuai_vendor",
        label: "Update RA sesuai Vendor",
        bawaan: false,
      },
      {
        jenis: "ya-tidak",
        nama: "tampilkan_biaya_ra",
        label: "Tampilkan Biaya RA",
        bawaan: true,
      },
    ],
  },
  {
    kunci: "incoming",
    judul: "Incoming",
    isian: [
      {
        jenis: "teks",
        nama: "perhitungan_ppn_incoming",
        label: "Perhitungan PPN Incoming",
        maks: 30,
        saran: ["Jasa + Dok. Jasa"],
      },
      {
        jenis: "ya-tidak",
        nama: "potong_pph_incoming",
        label: "Potongan PPh Incoming 2%",
        bawaan: false,
      },
      {
        jenis: "ya-tidak",
        nama: "tampilkan_handling_incoming",
        label: "Tampilkan Handling Charge Incoming",
        bawaan: true,
      },
    ],
  },
  {
    kunci: "diskon-umum",
    judul: "Diskon Konsumen Umum",
    isian: [
      {
        jenis: "angka",
        nama: "disk_admin_wh_incoming",
        label: "Incoming — Biaya Admin Warehouse (Rp)",
      },
      {
        jenis: "angka",
        nama: "disk_wh_per_kg_incoming",
        label: "Incoming — Biaya Warehouse per Kg (Rp)",
      },
      {
        jenis: "angka",
        nama: "disk_smu_per_kg_persen",
        label: "Outgoing — Biaya SMU per Kg (%)",
        persen: true,
      },
      {
        jenis: "angka",
        nama: "disk_allin_per_kg",
        label: "Outgoing — Biaya All-In per Kg (Rp)",
      },
    ],
  },
  {
    kunci: "diskon-khusus",
    judul: "Diskon Konsumen Khusus",
    isian: [
      {
        jenis: "angka",
        nama: "disk_khusus_smu_persen",
        label: "Outgoing — Biaya SMU per Kg (%)",
        persen: true,
      },
    ],
  },
  {
    kunci: "deposit",
    judul: "Deposit",
    isian: [
      {
        jenis: "ya-tidak",
        nama: "pakai_deposit",
        label: "Pakai Deposit",
        bawaan: false,
        petunjuk: "Saldo awal deposit tidak diisi di sini",
      },
    ],
  },
  {
    kunci: "handling",
    judul: "Biaya Handling Outgoing",
    isian: [
      {
        jenis: "angka",
        nama: "handling_outgoing_persen",
        label: "Persentase (%)",
        persen: true,
      },
      {
        jenis: "ya-tidak",
        nama: "handling_outgoing_tampil",
        label: "Tampilkan",
        bawaan: false,
      },
    ],
  },
  { kunci: "maskapai", judul: "Maskapai", isian: [] },
  {
    kunci: "pajak",
    judul: "Informasi Pajak",
    isian: [
      {
        jenis: "pilihan",
        nama: "pajak_id_tipe",
        label: "ID yang Digunakan",
        opsi: [
          { value: "NPWP", label: "NPWP" },
          { value: "KTP", label: "KTP" },
        ],
        bawaan: "NPWP",
      },
      {
        jenis: "teks",
        nama: "pajak_id_nomor",
        label: "Nomor NPWP / KTP",
        maks: 40,
        wajib: true,
      },
      {
        jenis: "teks",
        nama: "pajak_nama",
        label: "Nama",
        maks: 150,
        wajib: true,
      },
      { jenis: "teks-panjang", nama: "pajak_alamat", label: "Alamat" },
    ],
  },
]
const SEMUA_ISIAN = BAGIAN.flatMap((b) => b.isian)

const SKEMA = skemaDari(SEMUA_ISIAN).extend({
  maskapai_diskon: z
    .array(
      z.object({
        id: z.number().optional(),
        maskapai_id: z.number({ error: "Pilih maskapai" }),
        diskon_persen: z
          .string()
          .nullable()
          .transform((v) => v ?? "0")
          .refine((v) => Number(v) <= 100, "Maksimal 100"),
      })
    )
    .superRefine((baris, ctx) => {
      const ada = new Set<number>()
      baris.forEach((b, i) => {
        if (ada.has(b.maskapai_id)) {
          ctx.addIssue({
            code: "custom",
            path: [i, "maskapai_id"],
            message: "Maskapai sudah ada di baris lain",
          })
        }
        ada.add(b.maskapai_id)
      })
    }),
})

export const Route = createFileRoute("/$port/master-data/konsumen/$id")({
  staticData: { title: "Konsumen" },
  component: HalamanKonsumen,
})

function HalamanKonsumen() {
  const { id } = Route.useParams()
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Konsumen" />
  return id === "baru" ? (
    <FormKonsumen rekam={null} />
  ) : (
    <MuatKonsumen id={id} />
  )
}

function MuatKonsumen({ id }: { id: string }) {
  const q = useQuery({
    queryKey: ["konsumen", "detail", id],
    queryFn: () => api<Konsumen>(`/konsumen/${id}?include=children`),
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
          <EmptyTitle>Konsumen tidak ditemukan</EmptyTitle>
          <EmptyDescription>
            Data sudah dihapus atau bukan milik port yang sedang aktif.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    ) : (
      <GagalMuat onCobaLagi={() => void q.refetch()} />
    )
  }
  return <FormKonsumen rekam={q.data} />
}

function FormKonsumen({ rekam }: { rekam: Konsumen | null }) {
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
    ["data"]
  )

  const nilai = (r: Konsumen | null): Nilai => ({
    ...nilaiAwal(SEMUA_ISIAN, r as Parameters<typeof nilaiAwal>[1], portId),
    maskapai_diskon: (r?.maskapai_diskon ?? []).map((d) => ({
      id: d.id,
      maskapai_id: d.maskapai_id,
      diskon_persen: d.diskon_persen,
    })),
  })
  const form = useForm<Nilai>({
    resolver: zodResolver(SKEMA) as unknown as Resolver<Nilai>,
    defaultValues: nilai(rekam),
  })
  const { errors } = form.formState
  const galat = errors as Record<string, FieldError | undefined>
  const kontrolDiskon = form.control as unknown as Control<{
    maskapai_diskon: Diskon[]
  }>
  const diskon = useFieldArray({
    control: kontrolDiskon,
    name: "maskapai_diskon",
    keyName: "kunci",
  })
  const galatDiskon = (errors as FieldErrors<{ maskapai_diskon: Diskon[] }>)
    .maskapai_diskon

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty && !lewati.current,
    enableBeforeUnload: () => form.formState.isDirty && !lewati.current,
    withResolver: true,
  })

  const keDaftar = () =>
    void navigate({ to: "/$port/master-data/konsumen", params: { port } })

  function fokusGalat() {
    setTimeout(() => {
      const nama = Object.keys(form.formState.errors).find((k) => k !== "root")
      if (nama) form.setFocus(nama)
    }, 0)
  }

  async function selesai(pesan: string) {
    lewati.current = true
    await queryClient.invalidateQueries({ queryKey: ["konsumen"] })
    toast.add({ title: pesan, type: "success" })
    keDaftar()
  }

  const simpan = useMutation({
    mutationFn: (body: Nilai) =>
      baru
        ? api("/konsumen", { method: "POST", body })
        : api(`/konsumen/${rekam.id}`, { method: "PATCH", body }),
    onSuccess: () =>
      selesai(baru ? "Konsumen ditambahkan" : "Konsumen disimpan"),
    onError: (e) => {
      terapkanError(form, e)
      fokusGalat()
    },
  })
  const muatUlang = useMutation({
    mutationFn: () => api<Konsumen>(`/konsumen/${rekam?.id}?include=children`),
    onSuccess: (terbaru) => {
      form.reset(nilai(terbaru))
      void queryClient.invalidateQueries({ queryKey: ["konsumen"] })
    },
    onError: (e) => terapkanError(form, e),
  })
  const hapus = useMutation({
    mutationFn: () => api(`/konsumen/${rekam?.id}`, { method: "DELETE" }),
    onSuccess: () => selesai("Konsumen dihapus"),
    onError: (e) => {
      setTanyaHapus(false)
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal menghapus.",
        type: "error",
      })
    },
  })

  const galatBagian = (b: (typeof BAGIAN)[number]) =>
    b.kunci === "maskapai"
      ? Boolean(galatDiskon)
      : b.isian.some((i) => galat[i.nama])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Link
          to="/$port/master-data/konsumen"
          params={{ port }}
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          Konsumen
        </Link>
        <h1 className="text-lg font-semibold">
          {baru ? "Tambah Konsumen" : `${rekam.kode} — ${rekam.nama}`}
        </h1>
      </div>

      <form
        noValidate
        onSubmit={form.handleSubmit((d) => simpan.mutate(d), fokusGalat)}
        className="flex flex-col gap-3"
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
              galat={galatBagian(b)}
            >
              {b.kunci === "maskapai" ? (
                <div className="flex flex-col gap-2">
                  {(galatDiskon?.message ?? galatDiskon?.root?.message) && (
                    <p role="alert" className="text-sm text-destructive">
                      {galatDiskon?.message ?? galatDiskon?.root?.message}
                    </p>
                  )}
                  {diskon.fields.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Belum ada diskon maskapai.
                    </p>
                  ) : (
                    <div className="grid grid-cols-[1fr_7rem_auto] gap-2 text-sm font-medium">
                      <span>Maskapai</span>
                      <span className="text-right">Disk. (%)</span>
                      <span className="w-9" />
                    </div>
                  )}
                  {diskon.fields.map((f, i) => {
                    const g = galatDiskon?.[i]
                    return (
                      <div
                        key={f.kunci}
                        className="grid grid-cols-[1fr_7rem_auto] items-start gap-2"
                      >
                        <div className="flex flex-col gap-1">
                          <label htmlFor={`diskon-${i}`} className="sr-only">
                            Maskapai baris {i + 1}
                          </label>
                          <Controller
                            control={kontrolDiskon}
                            name={`maskapai_diskon.${i}.maskapai_id`}
                            render={({ field }) => (
                              <ComboboxFK<Maskapai>
                                id={`diskon-${i}`}
                                slug="maskapai"
                                nilai={field.value}
                                onUbah={field.onChange}
                                label={(m) => `${m.kode} — ${m.nama}`}
                                filter={{ port_id: portId }}
                                disabled={!bisaSimpan}
                                invalid={Boolean(g?.maskapai_id)}
                              />
                            )}
                          />
                          {g?.maskapai_id && (
                            <p className="text-sm text-destructive">
                              {g.maskapai_id.message}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor={`diskon-${i}-persen`}
                            className="sr-only"
                          >
                            Diskon persen baris {i + 1}
                          </label>
                          <Controller
                            control={kontrolDiskon}
                            name={`maskapai_diskon.${i}.diskon_persen`}
                            render={({ field }) => (
                              <InputAngka
                                id={`diskon-${i}-persen`}
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                invalid={Boolean(g?.diskon_persen)}
                                disabled={!bisaSimpan}
                              />
                            )}
                          />
                          {g?.diskon_persen && (
                            <p className="text-sm text-destructive">
                              {g.diskon_persen.message}
                            </p>
                          )}
                        </div>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Hapus baris ${i + 1}`}
                                onClick={() => diskon.remove(i)}
                              />
                            }
                          >
                            <Trash2Icon />
                          </TooltipTrigger>
                          <TooltipContent>Hapus baris {i + 1}</TooltipContent>
                        </Tooltip>
                      </div>
                    )
                  })}
                  {bisaSimpan && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-fit"
                      onClick={() =>
                        diskon.append({ maskapai_id: null, diskon_persen: "0" })
                      }
                    >
                      <PlusIcon />
                      Tambah baris
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {b.isian.map((i) => (
                    <div
                      key={i.nama}
                      className={
                        i.jenis === "teks-panjang" ? "md:col-span-2" : undefined
                      }
                    >
                      <Bidang
                        isian={i}
                        form={form as never}
                        rekam={rekam as never}
                        galat={galat[i.nama]}
                        bisaSimpan={bisaSimpan}
                      />
                    </div>
                  ))}
                </div>
              )}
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
        judul="Hapus konsumen?"
        deskripsi={
          <>
            <strong>{rekam?.nama}</strong> akan dihapus permanen. Konsumen yang
            sudah dipakai tidak bisa dihapus — cukup nonaktifkan.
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
        deskripsi="Perubahan data konsumen yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
