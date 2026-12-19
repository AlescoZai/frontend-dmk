import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router"
import { BanIcon, ChevronLeftIcon } from "lucide-react"
import {
  Controller,
  useForm,
  useWatch,
  type FieldError,
  type UseFormReturn,
} from "react-hook-form"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import {
  DialogVoid,
  KepalaDokumen,
  MuatDokumen,
  RincianBiaya,
  StatusDokumen,
} from "@/components/dokumen"
import { Bidang, type IsianMaster } from "@/components/halaman-master"
import { TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { TabelIsian, type KolomIsian } from "@/components/tabel-isian"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { api, apiSemua, ApiError } from "@/lib/api"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { KONFLIK, terapkanError } from "@/lib/form"
import { formatTanggal, hariIni } from "@/lib/format"
import { useIzin } from "@/lib/izin"

import {
  SKEMA_TTO as SKEMA,
  type KeluarTTO as Keluar,
  type NilaiTTO as Nilai,
} from "../-skema"

type TT = components["schemas"]["TtOutgoingLengkap"]
type Hasil = components["schemas"]["HasilTtOutgoing"]
type IsianTt = components["schemas"]["IsianTtOutgoing"]
type Komponen = components["schemas"]["biaya_komponen"]

const MENU = "CG.OUT.TT"
const TAMBAHAN = [
  ["PACKING", "Packing"],
  ["EXTRA_LOADING", "Extra Loading"],
  ["DOOR", "Door"],
  ["KARANTINA", "Karantina"],
  ["LOADING", "Loading"],
  ["LAYANAN", "Layanan"],
  ["LAIN", "Lain-lain"],
] as const
const MANUAL = [
  ["PPN_SMU", "PPN SMU"],
  ["PREMI", "INS / Premi Maskapai"],
  ["DG", "Biaya DG"],
  ["IHC", "Incoming Handling Charge"],
  ["SC_HEAVY", "Surcharge Heavy Cargo"],
] as const
const UBAH = [
  "flight",
  "area_asal_id",
  "area_tujuan_id",
  "catatan",
  "no_smu",
  "pengirim_nama",
  "pengirim_alamat",
  "pengirim_telp",
  "pengirim_hp",
  "pengirim_email",
  "penerima_nama",
  "penerima_alamat",
  "penerima_telp",
  "penerima_hp",
  "penerima_email",
] as const
const BOLEH_UBAH = new Set<string>(UBAH)

const BARANG_BARU = {
  jumlah_koli: null,
  jenis_barang: "",
  panjang_cm: null,
  lebar_cm: null,
  tinggi_cm: null,
  berat_kg: null,
  sc_heavy_persen: null,
  keterangan: "",
}
const KOLOM_BARANG: KolomIsian[] = [
  {
    nama: "jumlah_koli",
    label: "Jml Koli",
    jenis: "angka",
    desimal: 0,
    lebar: "5rem",
  },
  {
    nama: "jenis_barang",
    label: "Jenis Barang",
    jenis: "teks",
    lebar: "minmax(8rem,1fr)",
  },
  { nama: "panjang_cm", label: "P (cm)", jenis: "angka", lebar: "5.5rem" },
  { nama: "lebar_cm", label: "L (cm)", jenis: "angka", lebar: "5.5rem" },
  { nama: "tinggi_cm", label: "T (cm)", jenis: "angka", lebar: "5.5rem" },
  {
    nama: "berat_kg",
    label: "Berat Kg",
    jenis: "angka",
    desimal: 3,
    lebar: "6.5rem",
  },
  {
    nama: "sc_heavy_persen",
    label: "SC Heavy (%)",
    jenis: "angka",
    lebar: "6rem",
  },
  {
    nama: "keterangan",
    label: "Keterangan",
    jenis: "teks",
    lebar: "minmax(8rem,1fr)",
  },
]

const kodeNama = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

function nilai(r: TT | null, hari: string): Nilai {
  return {
    updated_at: r?.updated_at ?? null,
    tgl_outgoing: formatTanggal(r?.tgl_outgoing ?? hari),
    konsumen_id: r?.konsumen_id ?? null,
    maskapai_id: r?.maskapai_id ?? (null as unknown as number),
    no_smu: r?.no_smu ?? "",
    flight: r?.flight ?? "",
    beli_dari_vendor: r?.beli_dari_vendor ?? false,
    vendor_id: r?.vendor_id ?? null,
    jenis_cargo: r?.jenis_cargo ?? "GENERAL",
    jenis_specific_cargo_id: r?.jenis_specific_cargo_id ?? null,
    layanan_pengiriman: r?.layanan_pengiriman ?? "PORT_TO_PORT",
    kota_asal_id: r?.kota_asal_id ?? (null as unknown as number),
    area_asal_id: r?.area_asal_id ?? null,
    kota_tujuan_id: r?.kota_tujuan_id ?? (null as unknown as number),
    area_tujuan_id: r?.area_tujuan_id ?? null,
    is_transit: r?.is_transit ?? false,
    pengirim_nama: r?.pengirim_nama ?? "",
    pengirim_alamat: r?.pengirim_alamat ?? "",
    pengirim_telp: r?.pengirim_telp ?? "",
    pengirim_hp: r?.pengirim_hp ?? "",
    pengirim_email: r?.pengirim_email ?? "",
    penerima_nama: r?.penerima_nama ?? "",
    penerima_alamat: r?.penerima_alamat ?? "",
    penerima_telp: r?.penerima_telp ?? "",
    penerima_hp: r?.penerima_hp ?? "",
    penerima_email: r?.penerima_email ?? "",
    catatan: r?.catatan ?? "",
    barang: r?.barang?.map((b) => ({
      jumlah_koli: String(b.jumlah_koli),
      jenis_barang: b.jenis_barang ?? "",
      panjang_cm: b.panjang_cm,
      lebar_cm: b.lebar_cm,
      tinggi_cm: b.tinggi_cm,
      berat_kg: b.berat_kg,
      sc_heavy_persen: b.sc_heavy_persen,
      keterangan: b.keterangan ?? "",
    })) ?? [BARANG_BARU],
    tambahan: TAMBAHAN.map(([komponen]) => ({
      komponen,
      qty: null,
      tarif: null,
    })),
    manual: MANUAL.map(([komponen]) => ({ komponen, jual: null })),
    diskon: r?.diskon ?? null,
    is_pph_dipotong: r?.is_pph_dipotong ?? false,
  }
}

function keIsian(v: Keluar, portId: number): IsianTt {
  const { manual, ...isi } = v
  return {
    ...isi,
    port_id: portId,
    vendor_id: v.beli_dari_vendor ? v.vendor_id : null,
    jenis_specific_cargo_id:
      v.jenis_cargo === "SPECIFIC" ? v.jenis_specific_cargo_id : null,
    barang: v.barang.map((b) => ({ ...b, jumlah_koli: Number(b.jumlah_koli) })),
    tambahan: v.tambahan as IsianTt["tambahan"],
    manual: manual.map((m) => ({ ...m, pokok: m.jual })) as IsianTt["manual"],
  }
}

export const Route = createFileRoute("/$port/cargo/tt-outgoing/$id")({
  staticData: { title: "Tanda Terima Outgoing" },
  component: Halaman,
})

function Halaman() {
  const { id } = Route.useParams()
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Tanda Terima Outgoing" />
  return id === "baru" ? (
    <FormTt rekam={null} />
  ) : (
    <MuatDokumen<TT> slug="tt-outgoing" id={id}>
      {(r) => <FormTt rekam={r} />}
    </MuatDokumen>
  )
}

function FormTt({ rekam }: { rekam: TT | null }) {
  const bisa = useIzin()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const { me } = Route.useRouteContext()
  const { port } = Route.useParams()
  const p = me.port_akses.find((x) => x.inisial === port)!
  const baru = rekam === null
  const terkunci = !baru && (rekam.is_void || rekam.sts_pembayaran !== "BELUM")
  const bisaSimpan = baru ? bisa(MENU, "ADD") : bisa(MENU, "EDIT") && !terkunci
  const boleh = (nama: string) => bisaSimpan && (baru || BOLEH_UBAH.has(nama))
  const lewati = React.useRef(false)
  const [hasil, setHasil] = React.useState<{
    h: Hasil
    jejak: string
  } | null>(null)
  const [tanyaVoid, setTanyaVoid] = React.useState(false)
  const lipat = useLipatan(
    ["pengirim", "penerima", "barang", "biaya"],
    baru ? ["pengirim", "penerima", "barang", "biaya"] : ["pengirim", "biaya"]
  )

  const form = useForm<Nilai, unknown, Keluar>({
    resolver: zodResolver(SKEMA),
    defaultValues: nilai(rekam, hariIni(p.zona_waktu)),
  })
  const { errors } = form.formState
  const galat = errors as Record<string, FieldError | undefined>
  const kini = useWatch({ control: form.control })
  const basi = hasil !== null && JSON.stringify(kini) !== hasil.jejak

  const komponen = useQuery({
    queryKey: ["biaya_komponen", "semua"],
    queryFn: () => apiSemua<Komponen>("/biaya-komponen"),
    staleTime: Infinity,
  })
  const namaKomponen = (kode: string) =>
    komponen.data?.find((k) => k.kode === kode)?.nama ?? kode
  const maskapai = useQuery({
    queryKey: ["maskapai", kini.maskapai_id],
    queryFn: () =>
      api<components["schemas"]["maskapai"]>(`/maskapai/${kini.maskapai_id}`),
    enabled: kini.maskapai_id != null,
    staleTime: 60_000,
  })

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty && !lewati.current,
    enableBeforeUnload: () => form.formState.isDirty && !lewati.current,
    withResolver: true,
  })

  const keDaftar = () =>
    void navigate({ to: "/$port/cargo/tt-outgoing", params: { port } })
  const kunciDetail = (id: number) => ["tt-outgoing", "detail", String(id)]

  function fokusGalat() {
    setTimeout(() => {
      const nama = Object.keys(form.formState.errors).find((k) => k !== "root")
      if (nama) form.setFocus(nama as never)
    }, 0)
  }
  const gagal = (e: unknown) => {
    terapkanError(form, e)
    fokusGalat()
  }

  const hitung = useMutation({
    mutationFn: (b: IsianTt) =>
      api<Hasil>("/tt-outgoing/hitung", { method: "POST", body: b }),
    onSuccess: (h) => setHasil({ h, jejak: JSON.stringify(form.getValues()) }),
    onError: gagal,
  })
  const simpan = useMutation({
    mutationFn: (v: Keluar) =>
      baru
        ? api<TT>("/tt-outgoing", { method: "POST", body: keIsian(v, p.id) })
        : api<TT>(`/tt-outgoing/${rekam.id}`, {
            method: "PATCH",
            body: {
              updated_at: v.updated_at,
              ...Object.fromEntries(UBAH.map((k) => [k, v[k]])),
            },
          }),
    onSuccess: async (tt) => {
      lewati.current = true
      queryClient.setQueryData(kunciDetail(tt.id), tt)
      await queryClient.invalidateQueries({
        queryKey: ["tt-outgoing"],
        predicate: (q) => q.queryKey[1] !== "detail",
      })
      toast.add({ title: `TT ${tt.no_tt} disimpan`, type: "success" })
      if (baru) {
        void navigate({
          to: "/$port/cargo/tt-outgoing/$id",
          params: { port, id: String(tt.id) },
          replace: true,
        })
      }
    },
    onError: gagal,
  })
  const voidTt = useMutation({
    mutationFn: (alasan: string) =>
      api<TT>(`/tt-outgoing/${rekam?.id}/void`, {
        method: "POST",
        body: { alasan },
      }),
    onSuccess: async (tt) => {
      setTanyaVoid(false)
      queryClient.setQueryData(kunciDetail(tt.id), tt)
      await queryClient.invalidateQueries({
        queryKey: ["tt-outgoing"],
        predicate: (q) => q.queryKey[1] !== "detail",
      })
      toast.add({ title: `TT ${tt.no_tt} di-void`, type: "success" })
    },
  })

  const jalankanHitung = form.handleSubmit(
    (v) => hitung.mutate(keIsian(v, p.id)),
    fokusGalat
  )
  React.useEffect(() => {
    if (!baru || !bisaSimpan) return
    const tekan = (e: KeyboardEvent) => {
      if (e.key !== "F8") return
      e.preventDefault()
      void jalankanHitung()
    }
    window.addEventListener("keydown", tekan)
    return () => window.removeEventListener("keydown", tekan)
  })

  const fk = (
    nama: string,
    label: string,
    slug: string,
    lain: Partial<IsianMaster> = {}
  ) =>
    ({
      jenis: "fk",
      nama,
      label,
      slug,
      labelFk: kodeNama,
      ...lain,
    }) as IsianMaster
  const bidang = (i: IsianMaster, lebar?: string) => (
    <fieldset key={i.nama} disabled={!boleh(i.nama)} className={lebar}>
      <Bidang
        isian={i}
        form={form as unknown as UseFormReturn<Record<string, unknown>>}
        rekam={null}
        galat={galat[i.nama]}
        bisaSimpan={boleh(i.nama)}
      />
    </fieldset>
  )
  const pihak = (sisi: "pengirim" | "penerima") => {
    const ujung = sisi === "pengirim" ? "asal" : "tujuan"
    return [
      fk(
        `kota_${ujung}_id`,
        sisi === "pengirim" ? "Kota Asal" : "Kota Tujuan",
        "kota",
        { wajib: true }
      ),
      fk(`area_${ujung}_id`, "Area", "area", {
        filterDari: { kota_id: `kota_${ujung}_id` },
      } as Partial<IsianMaster>),
      { jenis: "teks", nama: `${sisi}_nama`, label: "Nama", maks: 150, wajib: true },
      {
        jenis: "teks",
        nama: `${sisi}_telp`,
        label: "Telp.",
        maks: 50,
        tipe: "tel",
      },
      {
        jenis: "teks",
        nama: `${sisi}_hp`,
        label: "No. HP",
        maks: 30,
        tipe: "tel",
        wajib: true,
      },
      {
        jenis: "teks",
        nama: `${sisi}_email`,
        label: "Email",
        maks: 100,
        tipe: "email",
        wajib: true,
      },
    ] as IsianMaster[]
  }

  const ringkas = baru ? hasil?.h : rekam
  const galatBagian = {
    pengirim: [
      "kota_asal_id",
      "area_asal_id",
      "pengirim_nama",
      "pengirim_alamat",
      "pengirim_telp",
      "pengirim_hp",
      "pengirim_email",
    ].some((k) => galat[k]),
    penerima: [
      "kota_tujuan_id",
      "area_tujuan_id",
      "penerima_nama",
      "penerima_alamat",
      "penerima_telp",
      "penerima_hp",
      "penerima_email",
    ].some((k) => galat[k]),
    barang: Boolean(errors.barang),
    biaya: Boolean(errors.tambahan || errors.manual || errors.diskon),
  }

  return (
    <div className="flex flex-col gap-4">
      <KepalaDokumen
        kembali={
          <Link
            to="/$port/cargo/tt-outgoing"
            params={{ port }}
            className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeftIcon className="size-4" />
            Tanda Terima Outgoing
          </Link>
        }
        judul={baru ? "Tambah TT Outgoing" : `TT ${rekam.no_tt}`}
        status={!baru && <StatusDokumen rekam={rekam} />}
        aksi={
          !baru &&
          !terkunci &&
          bisa(MENU, "VOID") && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setTanyaVoid(true)}
            >
              <BanIcon />
              Void
            </Button>
          )
        }
      />
      {!baru && rekam.is_void && (
        <p className="text-sm text-muted-foreground">
          Di-void {formatTanggal(rekam.tgl_void)} — {rekam.void_alasan}
        </p>
      )}
      {!baru && !terkunci && bisaSimpan && (
        <p className="text-sm text-muted-foreground">
          Biaya, barang, maskapai, dan rute tidak bisa diubah setelah TT
          disimpan — void TT lalu buat TT baru bila perlu.
        </p>
      )}

      <form
        noValidate
        onSubmit={form.handleSubmit((v) => simpan.mutate(v), fokusGalat)}
        className="flex flex-col gap-3"
      >
        {errors.root?.message && (
          <div role="alert" className="flex flex-col items-start gap-2">
            <p className="text-sm text-destructive">{errors.root.message}</p>
            {errors.root.type === KONFLIK && rekam && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  void queryClient.invalidateQueries({
                    queryKey: kunciDetail(rekam.id),
                  })
                }
              >
                Muat ulang data
              </Button>
            )}
          </div>
        )}

        <div className="grid gap-4 rounded-lg border p-4 md:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="tt-no">No. TT</FieldLabel>
            <Input id="tt-no" disabled value={rekam?.no_tt ?? "Otomatis"} />
          </Field>
          <Field>
            <FieldLabel htmlFor="tt-port">Port</FieldLabel>
            <Input id="tt-port" disabled value={`${p.inisial} — ${p.nama}`} />
          </Field>
          <Isian id="tt-tgl" label="Tgl Outgoing" galat={galat.tgl_outgoing}>
            <Controller
              control={form.control}
              name="tgl_outgoing"
              render={({ field }) => (
                <InputTanggal
                  id="tt-tgl"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={!boleh("tgl_outgoing")}
                  invalid={Boolean(galat.tgl_outgoing)}
                />
              )}
            />
          </Isian>
          {bidang(
            fk("konsumen_id", "Konsumen", "konsumen", {
              filter: { port_id: p.id },
              petunjuk: "Kosong = UMUM",
            } as Partial<IsianMaster>)
          )}
          {bidang(
            fk("maskapai_id", "Maskapai Penerbangan", "maskapai", {
              wajib: true,
              filter: { port_id: p.id },
            } as Partial<IsianMaster>)
          )}
          <fieldset disabled={!boleh("no_smu")}>
            <Isian id="tt-smu" label="No. SMU" wajib galat={galat.no_smu}>
              <Input
                id="tt-smu"
                placeholder={maskapai.data?.format_smu ?? undefined}
                autoComplete="off"
                aria-invalid={Boolean(galat.no_smu)}
                {...form.register("no_smu")}
              />
            </Isian>
          </fieldset>
          {bidang({ jenis: "teks", nama: "flight", label: "Flight", maks: 50 })}
          {bidang({
            jenis: "pilihan",
            nama: "jenis_cargo",
            label: "Jenis Cargo",
            wajib: true,
            opsi: [
              { value: "GENERAL", label: "General" },
              { value: "SPECIFIC", label: "Specific" },
            ],
            bawaan: "GENERAL",
          })}
          {bidang(
            fk(
              "jenis_specific_cargo_id",
              "Jenis Specific Cargo",
              "jenis-specific-cargo",
              {
                nonaktif: kini.jenis_cargo !== "SPECIFIC",
              } as Partial<IsianMaster>
            )
          )}
          {bidang({
            jenis: "teks",
            nama: "layanan_pengiriman",
            label: "Layanan Pengiriman",
            maks: 30,
            wajib: true,
            saran: ["PORT_TO_PORT"],
          })}
          {bidang({
            jenis: "ya-tidak",
            nama: "beli_dari_vendor",
            label: "Beli dari vendor",
          })}
          {bidang(
            fk("vendor_id", "Vendor", "vendor", {
              filter: { port_id: p.id },
              nonaktif: !kini.beli_dari_vendor,
            } as Partial<IsianMaster>)
          )}
        </div>

        <TombolLipatSemua
          semuaTerbuka={lipat.semuaTerbuka}
          onUbah={lipat.ubahSemua}
        />
        <BagianLipat
          judul="Data Pengirim"
          terbuka={lipat.terbuka("pengirim")}
          onUbah={(v) => lipat.ubah("pengirim", v)}
          galat={galatBagian.pengirim}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {pihak("pengirim").map((i) => bidang(i))}
            {bidang(
              {
                jenis: "teks-panjang",
                nama: "pengirim_alamat",
                label: "Alamat",
                wajib: true,
              },
              "md:col-span-2"
            )}
          </div>
        </BagianLipat>
        <BagianLipat
          judul="Data Penerima"
          terbuka={lipat.terbuka("penerima")}
          onUbah={(v) => lipat.ubah("penerima", v)}
          galat={galatBagian.penerima}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {pihak("penerima").map((i) => bidang(i))}
            {bidang({
              jenis: "ya-tidak",
              nama: "is_transit",
              label: "Transit",
            })}
            {bidang(
              {
                jenis: "teks-panjang",
                nama: "penerima_alamat",
                label: "Alamat",
                wajib: true,
              },
              "md:col-span-2"
            )}
          </div>
        </BagianLipat>
        <BagianLipat
          judul="Detail Barang"
          terbuka={lipat.terbuka("barang")}
          onUbah={(v) => lipat.ubah("barang", v)}
          galat={galatBagian.barang}
        >
          <fieldset disabled={!baru || !bisaSimpan} className="overflow-x-auto">
            <div className="min-w-[56rem]">
              <TabelIsian
                form={form as never}
                nama="barang"
                kolom={KOLOM_BARANG}
                baru={BARANG_BARU}
                kosong="Belum ada barang."
                bisaSimpan={baru && bisaSimpan}
              />
            </div>
          </fieldset>
        </BagianLipat>
        <BagianLipat
          judul="Biaya"
          terbuka={lipat.terbuka("biaya")}
          onUbah={(v) => lipat.ubah("biaya", v)}
          galat={galatBagian.biaya}
        >
          <div className="flex flex-col gap-4">
            {baru && (
              <fieldset
                disabled={!bisaSimpan}
                className="grid gap-6 md:grid-cols-2"
              >
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-[1fr_6rem_8rem] gap-2 text-sm font-medium">
                    <span>Jasa Tambahan</span>
                    <span className="text-right">Qty</span>
                    <span className="text-right">Tarif (Rp)</span>
                  </div>
                  {TAMBAHAN.map(([, label], i) => (
                    <div
                      key={label}
                      className="grid grid-cols-[1fr_6rem_8rem] items-center gap-2"
                    >
                      <span className="text-sm">{label}</span>
                      <Controller
                        control={form.control}
                        name={`tambahan.${i}.qty`}
                        render={({ field }) => (
                          <InputAngka
                            id={`tambahan-${i}-qty`}
                            value={field.value ?? null}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            aria-label={`Qty ${label}`}
                          />
                        )}
                      />
                      <Controller
                        control={form.control}
                        name={`tambahan.${i}.tarif`}
                        render={({ field }) => (
                          <InputAngka
                            id={`tambahan-${i}-tarif`}
                            value={field.value ?? null}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            aria-label={`Tarif ${label}`}
                          />
                        )}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-[1fr_9rem] gap-2 text-sm font-medium">
                    <span>Biaya diisi manual</span>
                    <span className="text-right">Nilai (Rp)</span>
                  </div>
                  {MANUAL.map(([, label], i) => (
                    <div
                      key={label}
                      className="grid grid-cols-[1fr_9rem] items-center gap-2"
                    >
                      <span className="text-sm">{label}</span>
                      <Controller
                        control={form.control}
                        name={`manual.${i}.jual`}
                        render={({ field }) => (
                          <InputAngka
                            id={`manual-${i}`}
                            value={field.value ?? null}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            aria-label={label}
                          />
                        )}
                      />
                    </div>
                  ))}
                  <div className="grid grid-cols-[1fr_9rem] items-center gap-2">
                    <label htmlFor="tt-diskon" className="text-sm">
                      Diskon
                    </label>
                    <Controller
                      control={form.control}
                      name="diskon"
                      render={({ field }) => (
                        <InputAngka
                          id="tt-diskon"
                          value={field.value ?? null}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          invalid={Boolean(galat.diskon)}
                        />
                      )}
                    />
                  </div>
                  {galat.diskon && (
                    <p className="text-sm text-destructive">
                      {galat.diskon.message}
                    </p>
                  )}
                  <Field orientation="horizontal">
                    <Controller
                      control={form.control}
                      name="is_pph_dipotong"
                      render={({ field }) => (
                        <Switch
                          id="tt-pph"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      )}
                    />
                    <FieldLabel htmlFor="tt-pph">(−) PPh Jasa 2%</FieldLabel>
                  </Field>
                </div>
              </fieldset>
            )}
            {ringkas ? (
              <>
                {basi && (
                  <p role="status" className="text-sm text-warning">
                    Belum dihitung ulang — isian berubah sejak Hitung terakhir.
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  Total {ringkas.total_koli} koli · berat{" "}
                  {formatAngka(ringkas.total_berat_kg, 0)} kg · dikenakan{" "}
                  {formatAngka(ringkas.berat_dikenakan_kg, 0)} kg ×{" "}
                  {formatAngka(ringkas.tarif_per_kg)}
                </p>
                <RincianBiaya
                  baris={(ringkas.biaya ?? []).map((b) => ({
                    label: namaKomponen(b.komponen),
                    qty: b.qty,
                    tarif: b.tarif,
                    nilai: b.nilai_jual,
                  }))}
                  total={[
                    { label: "Sub Total", nilai: ringkas.sub_total },
                    { label: "Diskon", nilai: ringkas.diskon },
                    {
                      label: `PPN ${formatAngka(ringkas.ppn_persen, 0)}%`,
                      nilai: ringkas.ppn,
                    },
                    { label: "(−) PPh Jasa 2%", nilai: ringkas.pph_jasa },
                    {
                      label: "Grand Total Biaya",
                      nilai: ringkas.grand_total,
                      utama: true,
                    },
                  ]}
                />
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Tekan <strong>Hitung (F8)</strong> untuk melihat rincian biaya
                dari tarif. Biaya dihitung ulang server saat disimpan.
              </p>
            )}
          </div>
        </BagianLipat>

        <fieldset disabled={!boleh("catatan")}>
          <Isian id="tt-catatan" label="Catatan" galat={galat.catatan}>
            <Textarea id="tt-catatan" {...form.register("catatan")} />
          </Isian>
        </fieldset>

        <div className="sticky bottom-0 -mx-4 flex items-center gap-2 border-t bg-background px-4 py-3 md:-mx-6 md:px-6">
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={keDaftar}>
              {bisaSimpan ? "Batal" : "Kembali"}
            </Button>
            {baru && bisaSimpan && (
              <Button
                type="button"
                variant="outline"
                disabled={hitung.isPending}
                onClick={() => void jalankanHitung()}
              >
                {hitung.isPending && <Spinner />}
                Hitung (F8)
              </Button>
            )}
            {bisaSimpan && (
              <Button type="submit" disabled={simpan.isPending}>
                {simpan.isPending && <Spinner />}
                Simpan
              </Button>
            )}
          </div>
        </div>
      </form>

      {rekam && (
        <DialogVoid
          open={tanyaVoid}
          nomor={rekam.no_tt}
          memproses={voidTt.isPending}
          galat={
            voidTt.error instanceof ApiError ? voidTt.error.message : undefined
          }
          onVoid={(alasan) => voidTt.mutate(alasan)}
          onBatal={() => {
            setTanyaVoid(false)
            voidTt.reset()
          }}
        />
      )}
      <Konfirmasi
        open={blocker.status === "blocked"}
        judul="Buang perubahan?"
        deskripsi="Isian TT yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
