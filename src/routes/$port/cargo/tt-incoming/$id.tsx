import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { createFileRoute, Link, useBlocker } from "@tanstack/react-router"
import { BanIcon, ChevronLeftIcon, PlusIcon, Trash2Icon } from "lucide-react"
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type FieldError,
  type UseFormReturn,
} from "react-hook-form"

import {
  DialogVoid,
  KepalaDokumen,
  MuatDokumen,
  RincianBiaya,
  StatusDokumen,
} from "@/components/dokumen"
import { Bidang, LabelFK, type IsianMaster } from "@/components/halaman-master"
import { TanpaAkses } from "@/components/halaman-list"
import { InputAngka } from "@/components/input-angka"
import { InputTanggal } from "@/components/input-tanggal"
import { Isian } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { KotakCari } from "@/components/tabel-data"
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
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { api, apiDaftar, ApiError } from "@/lib/api"
import { formatAngka } from "@/lib/angka"
import type { components } from "@/lib/api-schema"
import { KONFLIK, terapkanError } from "@/lib/form"
import { formatTanggal, hariIni } from "@/lib/format"
import { useIzin } from "@/lib/izin"

import {
  SKEMA_TTI as SKEMA,
  type KeluarTTI as Keluar,
  type NilaiTTI as Nilai,
} from "../-skema"

type TT = components["schemas"]["TtIncomingLengkap"]
type Hasil = components["schemas"]["HasilTtIncoming"]
type IsianTt = components["schemas"]["IsianTtIncoming"]
type Checklist = components["schemas"]["checklist_incoming"]

const MENU = "CG.IN.TT"
const UBAH = [
  "penerima_nama",
  "penerima_alamat",
  "penerima_telp",
  "penerima_hp",
  "penerima_email",
  "catatan",
] as const
const BOLEH_UBAH = new Set<string>(UBAH)
const JASA = [
  ["door", "Jasa Door"],
  ["tampung", "Jasa Tampung"],
  ["lain", "Jasa Lain-lain"],
] as const

type BarisSmu = Nilai["smu"][number]

const JASA_KOSONG = {
  jasa_door_qty: null,
  jasa_door_tarif: null,
  jasa_tampung_qty: null,
  jasa_tampung_tarif: null,
  jasa_lain_qty: null,
  jasa_lain_tarif: null,
}

const dariChecklist = (c: Checklist): BarisSmu => ({
  checklist_incoming_id: c.id,
  no_smu: c.no_smu,
  maskapai_id: c.maskapai_id,
  flight: c.flight,
  konsumen_id: c.konsumen_id,
  jenis_cargo: c.jenis_cargo,
  jenis_specific_cargo_id: c.jenis_specific_cargo_id,
  jumlah_koli: c.jml_koli_fisik,
  jumlah_kg: c.jml_kg_fisik,
  pengirim_nama: "",
  pengirim_alamat: "",
  print_smu: false,
  ...JASA_KOSONG,
})

function nilai(r: TT | null, hari: string): Nilai {
  return {
    updated_at: r?.updated_at ?? null,
    tgl_incoming: formatTanggal(r?.tgl_incoming ?? hari),
    penerima_nama: r?.penerima_nama ?? "",
    penerima_alamat: r?.penerima_alamat ?? "",
    penerima_telp: r?.penerima_telp ?? "",
    penerima_hp: r?.penerima_hp ?? "",
    penerima_email: r?.penerima_email ?? "",
    catatan: r?.catatan ?? "",
    is_pph_dipotong: r?.is_pph_dipotong ?? false,
    smu: (r?.smu ?? []).map((s) => ({
      checklist_incoming_id: null,
      no_smu: s.no_smu,
      maskapai_id: s.maskapai_id,
      flight: s.flight,
      konsumen_id: s.konsumen_id,
      jenis_cargo: s.jenis_cargo,
      jenis_specific_cargo_id: s.jenis_specific_cargo_id,
      jumlah_koli: s.jumlah_koli,
      jumlah_kg: s.jumlah_kg,
      pengirim_nama: s.pengirim_nama ?? "",
      pengirim_alamat: s.pengirim_alamat ?? "",
      print_smu: s.print_smu,
      jasa_door_qty: s.jasa_door_qty,
      jasa_door_tarif: s.jasa_door_tarif,
      jasa_tampung_qty: s.jasa_tampung_qty,
      jasa_tampung_tarif: s.jasa_tampung_tarif,
      jasa_lain_qty: s.jasa_lain_qty,
      jasa_lain_tarif: s.jasa_lain_tarif,
    })),
  }
}

function keIsian(v: Keluar, portId: number): IsianTt {
  return {
    port_id: portId,
    tgl_incoming: v.tgl_incoming,
    penerima_nama: v.penerima_nama,
    penerima_alamat: v.penerima_alamat,
    penerima_telp: v.penerima_telp,
    penerima_hp: v.penerima_hp,
    penerima_email: v.penerima_email,
    catatan: v.catatan,
    is_pph_dipotong: v.is_pph_dipotong,
    smu: v.smu.map((s) => ({
      checklist_incoming_id: s.checklist_incoming_id!,
      pengirim_nama: s.pengirim_nama,
      pengirim_alamat: s.pengirim_alamat,
      print_smu: s.print_smu,
      jasa_door_qty: s.jasa_door_qty,
      jasa_door_tarif: s.jasa_door_tarif,
      jasa_tampung_qty: s.jasa_tampung_qty,
      jasa_tampung_tarif: s.jasa_tampung_tarif,
      jasa_lain_qty: s.jasa_lain_qty,
      jasa_lain_tarif: s.jasa_lain_tarif,
    })),
  }
}

const kodeNama = (r: Record<string, unknown>) => `${r.kode} — ${r.nama}`

export const Route = createFileRoute("/$port/cargo/tt-incoming/$id")({
  staticData: { title: "Tanda Terima Incoming" },
  component: Halaman,
})

function Halaman() {
  const { id } = Route.useParams()
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Tanda Terima Incoming" />
  return id === "baru" ? (
    <FormTt rekam={null} />
  ) : (
    <MuatDokumen<TT> slug="tt-incoming" id={id}>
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
  const [hasil, setHasil] = React.useState<{ h: Hasil; jejak: string } | null>(
    null
  )
  const [pilih, setPilih] = React.useState(false)
  const [tanyaVoid, setTanyaVoid] = React.useState(false)

  const form = useForm<Nilai, unknown, Keluar>({
    resolver: zodResolver(SKEMA),
    defaultValues: nilai(rekam, hariIni(p.zona_waktu)),
  })
  const { errors } = form.formState
  const galat = errors as Record<string, FieldError | undefined>
  const smu = useFieldArray({
    control: form.control,
    name: "smu",
    keyName: "kunci",
  })
  const kini = useWatch({ control: form.control })
  const basi = hasil !== null && JSON.stringify(kini) !== hasil.jejak
  const acuan = kini.smu?.[0]

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty && !lewati.current,
    enableBeforeUnload: () => form.formState.isDirty && !lewati.current,
    withResolver: true,
  })
  const kunciDetail = (id: number) => ["tt-incoming", "detail", String(id)]
  const segarkan = async (tt: TT) => {
    queryClient.setQueryData(kunciDetail(tt.id), tt)
    await queryClient.invalidateQueries({
      predicate: (q) =>
        (q.queryKey[0] === "tt-incoming" && q.queryKey[1] !== "detail") ||
        q.queryKey[0] === "checklist-incoming",
    })
  }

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
      api<Hasil>("/tt-incoming/hitung", { method: "POST", body: b }),
    onSuccess: (h) => setHasil({ h, jejak: JSON.stringify(form.getValues()) }),
    onError: gagal,
  })
  const simpan = useMutation({
    mutationFn: (v: Keluar) =>
      baru
        ? api<TT>("/tt-incoming", { method: "POST", body: keIsian(v, p.id) })
        : api<TT>(`/tt-incoming/${rekam.id}`, {
            method: "PATCH",
            body: {
              updated_at: v.updated_at,
              ...Object.fromEntries(UBAH.map((k) => [k, v[k]])),
            },
          }),
    onSuccess: async (tt) => {
      lewati.current = true
      await segarkan(tt)
      toast.add({ title: `TT ${tt.no_tt} disimpan`, type: "success" })
      if (baru) {
        void navigate({
          to: "/$port/cargo/tt-incoming/$id",
          params: { port, id: String(tt.id) },
          replace: true,
        })
      }
    },
    onError: gagal,
  })
  const voidTt = useMutation({
    mutationFn: (alasan: string) =>
      api<TT>(`/tt-incoming/${rekam?.id}/void`, {
        method: "POST",
        body: { alasan },
      }),
    onSuccess: async (tt) => {
      setTanyaVoid(false)
      await segarkan(tt)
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
  const galatSmu = errors.smu
  const ringkas = baru ? hasil?.h : rekam
  const rinci = ringkas && [
    {
      label: "Biaya Admin (per SMU)",
      qty: ringkas.biaya_admin_qty_smu?.toString(),
      tarif: ringkas.biaya_admin_tarif,
      nilai: ringkas.biaya_admin,
    },
    {
      label: `Biaya yg dikenakan (${ringkas.biaya_qty_koli ?? 0} koli, per kg)`,
      qty: ringkas.biaya_qty_kg,
      tarif: ringkas.biaya_tarif_per_kg,
      nilai: ringkas.biaya_dikenakan,
    },
    {
      label: `Surcharge WH (${formatAngka(ringkas.surcharge_wh_persen, 0)}%)`,
      nilai: ringkas.surcharge_wh ?? "0",
    },
    { label: "Handling Charge", nilai: ringkas.handling_charge },
    { label: "Total Biaya Print SMU", nilai: ringkas.total_biaya_print_smu },
    { label: "Total Jasa Door", nilai: ringkas.total_jasa_door },
    { label: "Total Jasa Tampung", nilai: ringkas.total_jasa_tampung },
    { label: "Total Jasa Lain-lain", nilai: ringkas.total_jasa_lain },
  ]

  return (
    <div className="flex flex-col gap-4">
      <KepalaDokumen
        kembali={
          <Link
            to="/$port/cargo/tt-incoming"
            params={{ port }}
            className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeftIcon className="size-4" />
            Tanda Terima Incoming
          </Link>
        }
        judul={baru ? "Tambah TT Incoming" : `TT ${rekam.no_tt}`}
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

      <form
        noValidate
        onSubmit={form.handleSubmit((v) => simpan.mutate(v), fokusGalat)}
        className="flex flex-col gap-4"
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
          <Isian id="tt-tgl" label="Tgl Incoming" galat={galat.tgl_incoming}>
            <Controller
              control={form.control}
              name="tgl_incoming"
              render={({ field }) => (
                <InputTanggal
                  id="tt-tgl"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={!boleh("tgl_incoming")}
                  invalid={Boolean(galat.tgl_incoming)}
                />
              )}
            />
          </Isian>
          {bidang({
            jenis: "teks",
            nama: "penerima_nama",
            label: "Penerima",
            maks: 150,
            wajib: true,
          })}
          {bidang({
            jenis: "teks",
            nama: "penerima_telp",
            label: "Telp.",
            maks: 50,
            tipe: "tel",
          })}
          {bidang({
            jenis: "teks",
            nama: "penerima_hp",
            label: "No. HP",
            maks: 30,
            tipe: "tel",
            wajib: true,
          })}
          {bidang({
            jenis: "teks",
            nama: "penerima_email",
            label: "Email",
            maks: 100,
            tipe: "email",
            wajib: true,
          })}
          <Field>
            <FieldLabel>Jenis Cargo</FieldLabel>
            <p className="text-sm">
              {acuan?.jenis_cargo ?? "—"}
              {acuan?.jenis_specific_cargo_id != null && (
                <>
                  {" · "}
                  <LabelFK
                    slug="jenis-specific-cargo"
                    id={acuan.jenis_specific_cargo_id}
                    label={kodeNama}
                  />
                </>
              )}
            </p>
          </Field>
          <Field>
            <FieldLabel>Konsumen</FieldLabel>
            <p className="text-sm">
              {acuan === undefined ? (
                "—"
              ) : acuan.konsumen_id == null ? (
                "UMUM"
              ) : (
                <LabelFK
                  slug="konsumen"
                  id={acuan.konsumen_id}
                  label={kodeNama}
                />
              )}
            </p>
          </Field>
          {bidang(
            { jenis: "teks-panjang", nama: "penerima_alamat", label: "Alamat", wajib: true },
            "md:col-span-3"
          )}
        </div>

        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-medium">Detail SMU</h2>
            {baru && bisaSimpan && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPilih(true)}
              >
                <PlusIcon />
                Pilih SMU
              </Button>
            )}
          </div>
          {(galatSmu?.message ?? galatSmu?.root?.message) && (
            <p role="alert" className="text-sm text-destructive">
              {galatSmu?.message ?? galatSmu?.root?.message}
            </p>
          )}
          {smu.fields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Belum ada SMU. Pilih dari Checklist Incoming yang belum dibuatkan
              TT.
            </p>
          )}
          {smu.fields.map((f, i) => {
            const g = galatSmu?.[i]
            return (
              <fieldset
                key={f.kunci}
                disabled={!baru || !bisaSimpan}
                className="flex flex-col gap-3 rounded-lg border p-3"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-medium">{f.no_smu}</span>
                  <LabelFK
                    slug="maskapai"
                    id={f.maskapai_id}
                    label={kodeNama}
                  />
                  <span className="text-muted-foreground">
                    {f.flight ?? "—"} · {f.jumlah_koli} koli ·{" "}
                    {formatAngka(f.jumlah_kg, 0)} kg
                  </span>
                  {baru && bisaSimpan && (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="ml-auto"
                            aria-label={`Hapus SMU ${f.no_smu}`}
                            onClick={() => smu.remove(i)}
                          />
                        }
                      >
                        <Trash2Icon />
                      </TooltipTrigger>
                      <TooltipContent>Hapus SMU {f.no_smu}</TooltipContent>
                    </Tooltip>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Isian
                    id={`smu-${i}-pengirim`}
                    label="Pengirim"
                    wajib
                    galat={g?.pengirim_nama}
                  >
                    <Input
                      id={`smu-${i}-pengirim`}
                      aria-invalid={Boolean(g?.pengirim_nama)}
                      {...form.register(`smu.${i}.pengirim_nama`)}
                    />
                  </Isian>
                  <Isian
                    id={`smu-${i}-alamat`}
                    label="Alamat"
                    wajib
                    galat={g?.pengirim_alamat}
                  >
                    <Input
                      id={`smu-${i}-alamat`}
                      aria-invalid={Boolean(g?.pengirim_alamat)}
                      {...form.register(`smu.${i}.pengirim_alamat`)}
                    />
                  </Isian>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Field orientation="horizontal" className="self-end">
                    <Controller
                      control={form.control}
                      name={`smu.${i}.print_smu`}
                      render={({ field }) => (
                        <Switch
                          id={`smu-${i}-print`}
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          disabled={!baru || !bisaSimpan}
                        />
                      )}
                    />
                    <FieldLabel htmlFor={`smu-${i}-print`}>
                      Biaya Print SMU
                    </FieldLabel>
                  </Field>
                  {JASA.map(([j, label]) => (
                    <div key={j} className="flex flex-col gap-1">
                      <span className="text-sm font-medium">
                        {label} (qty × Rp)
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <Controller
                          control={form.control}
                          name={`smu.${i}.jasa_${j}_qty`}
                          render={({ field }) => (
                            <InputAngka
                              value={field.value ?? null}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              aria-label={`Qty ${label} SMU ${f.no_smu}`}
                              disabled={!baru || !bisaSimpan}
                            />
                          )}
                        />
                        <Controller
                          control={form.control}
                          name={`smu.${i}.jasa_${j}_tarif`}
                          render={({ field }) => (
                            <InputAngka
                              value={field.value ?? null}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              aria-label={`Tarif ${label} SMU ${f.no_smu}`}
                              disabled={!baru || !bisaSimpan}
                            />
                          )}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>
            )
          })}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-medium">Biaya</h2>
          {baru && (
            <Field orientation="horizontal">
              <Controller
                control={form.control}
                name="is_pph_dipotong"
                render={({ field }) => (
                  <Switch
                    id="tt-pph"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={!bisaSimpan}
                  />
                )}
              />
              <FieldLabel htmlFor="tt-pph">(−) PPh 2%</FieldLabel>
            </Field>
          )}
          {ringkas && rinci ? (
            <>
              {basi && (
                <p role="status" className="text-sm text-warning">
                  Belum dihitung ulang — isian berubah sejak Hitung terakhir.
                </p>
              )}
              <RincianBiaya
                baris={rinci}
                total={[
                  {
                    label: `PPN ${formatAngka(ringkas.ppn_persen, 0)}%`,
                    nilai: ringkas.ppn,
                  },
                  { label: "(−) PPh 2%", nilai: ringkas.pph },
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
        </section>

        <fieldset disabled={!boleh("catatan")}>
          <Isian id="tt-catatan" label="Catatan" galat={galat.catatan}>
            <Textarea id="tt-catatan" {...form.register("catatan")} />
          </Isian>
        </fieldset>

        <div className="sticky bottom-0 -mx-4 flex items-center gap-2 border-t bg-background px-4 py-3 md:-mx-6 md:px-6">
          <div className="ml-auto flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                void navigate({
                  to: "/$port/cargo/tt-incoming",
                  params: { port },
                })
              }
            >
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

      {pilih && (
        <DialogPilihSmu
          portId={p.id}
          sudah={new Set(smu.fields.map((f) => f.checklist_incoming_id))}
          acuan={acuan as BarisSmu | undefined}
          onTutup={() => setPilih(false)}
          onPilih={(xs) => {
            smu.append(xs.map(dariChecklist))
            setPilih(false)
          }}
        />
      )}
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

const BATAS_PILIH = 50

function DialogPilihSmu({
  portId,
  sudah,
  acuan,
  onTutup,
  onPilih,
}: {
  portId: number
  sudah: Set<number | null>
  acuan?: BarisSmu
  onTutup: () => void
  onPilih: (xs: Checklist[]) => void
}) {
  const [q, setQ] = React.useState("")
  const [terpilih, setTerpilih] = React.useState<Checklist[]>([])
  const params = {
    port_id: portId,
    sts_tt: "IN_PROGRESS",
    q,
    limit: BATAS_PILIH,
    sort: "tanggal",
    order: "desc",
  }
  const daftar = useQuery({
    queryKey: ["checklist-incoming", "pilih", params],
    queryFn: () => apiDaftar<Checklist>("/checklist-incoming", params),
    placeholderData: keepPreviousData,
  })
  const patokan = acuan ?? terpilih[0]
  const cocok = (c: Checklist) =>
    !patokan ||
    ((c.konsumen_id ?? null) === (patokan.konsumen_id ?? null) &&
      c.jenis_cargo === patokan.jenis_cargo &&
      (c.jenis_specific_cargo_id ?? null) ===
        (patokan.jenis_specific_cargo_id ?? null))
  const baris = (daftar.data?.data ?? []).filter((c) => !sudah.has(c.id))
  const ubah = (c: Checklist, centang: boolean) =>
    setTerpilih((t) => (centang ? [...t, c] : t.filter((x) => x.id !== c.id)))

  return (
    <Dialog open onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Pilih SMU</DialogTitle>
          <DialogDescription>
            Checklist Incoming port ini yang belum dibuatkan TT. Satu TT hanya
            untuk SMU dengan konsumen & jenis cargo yang sama.
          </DialogDescription>
        </DialogHeader>
        <KotakCari
          nilai={q}
          onCari={setQ}
          placeholder="Cari no. SMU, penerima…"
        />
        <div className="max-h-96 overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <span className="sr-only">Pilih</span>
                </TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>No. SMU</TableHead>
                <TableHead>Maskapai</TableHead>
                <TableHead>Konsumen</TableHead>
                <TableHead>Penerima</TableHead>
                <TableHead className="text-right">Koli / Kg</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {daftar.status === "pending" && (
                <TableRow>
                  <TableCell colSpan={7}>Memuat…</TableCell>
                </TableRow>
              )}
              {daftar.status === "error" && (
                <TableRow>
                  <TableCell colSpan={7} className="text-destructive">
                    Gagal memuat. Tutup lalu coba lagi.
                  </TableCell>
                </TableRow>
              )}
              {daftar.status === "success" && baris.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground">
                    Tidak ada SMU yang bisa dipilih.
                  </TableCell>
                </TableRow>
              )}
              {baris.map((c) => {
                const sah = cocok(c)
                const dicentang = terpilih.some((x) => x.id === c.id)
                return (
                  <TableRow key={c.id} className={sah ? "" : "opacity-50"}>
                    <TableCell>
                      <Checkbox
                        checked={dicentang}
                        disabled={!sah && !dicentang}
                        aria-label={`Pilih SMU ${c.no_smu}`}
                        onCheckedChange={(v) => ubah(c, Boolean(v))}
                      />
                    </TableCell>
                    <TableCell>{formatTanggal(c.tanggal)}</TableCell>
                    <TableCell>{c.no_smu}</TableCell>
                    <TableCell>
                      <LabelFK
                        slug="maskapai"
                        id={c.maskapai_id}
                        label={kodeNama}
                      />
                    </TableCell>
                    <TableCell>
                      {c.konsumen_id == null ? (
                        "UMUM"
                      ) : (
                        <LabelFK
                          slug="konsumen"
                          id={c.konsumen_id}
                          label={kodeNama}
                        />
                      )}
                    </TableCell>
                    <TableCell>{c.penerima_nama ?? "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.jml_koli_fisik} / {formatAngka(c.jml_kg_fisik, 0)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
        {(daftar.data?.meta.total ?? 0) > BATAS_PILIH && (
          <p className="text-sm text-muted-foreground">
            Menampilkan {BATAS_PILIH} SMU terbaru dari{" "}
            {daftar.data?.meta.total.toLocaleString("id-ID")} — persempit dengan
            pencarian.
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onTutup}>
            Batal
          </Button>
          <Button
            disabled={terpilih.length === 0}
            onClick={() => onPilih(terpilih)}
          >
            Tambahkan {terpilih.length || ""} SMU
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
