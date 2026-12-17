import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useBlocker } from "@tanstack/react-router"
import {
  get,
  useForm,
  useWatch,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form"
import { z } from "zod"

import {
  BagianLipat,
  TombolLipatSemua,
  useLipatan,
} from "@/components/bagian-lipat"
import { MemuatTarif } from "@/components/form-tarif-port"
import { TanpaAkses } from "@/components/halaman-list"
import { Bidang } from "@/components/halaman-master"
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
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { api, ApiError, apiSemua } from "@/lib/api"
import { unik } from "@/lib/form"
import { useIzin } from "@/lib/izin"

const MENU = "PF.DEFAULT_AKUN"

const KELOMPOK: { judul: string; kunci: [string, string][] }[] = [
  {
    judul: "Pendapatan",
    kunci: [
      ["PENDAPATAN_OUTGOING", "Pendapatan Outgoing"],
      ["PENDAPATAN_INCOMING", "Pendapatan Incoming"],
    ],
  },
  {
    judul: "Piutang",
    kunci: [
      ["PIUTANG_UMUM", "Piutang Umum"],
      ["PIUTANG_TITIPAN_SMU", "Piutang Titipan SMU"],
      ["PIUTANG_WH_OUTGOING", "Piutang WH Outgoing"],
      ["PIUTANG_WH_INCOMING", "Piutang WH Incoming"],
    ],
  },
  {
    judul: "Uang Muka",
    kunci: [
      ["UM_WAREHOUSE", "Warehouse"],
      ["UM_WH_INCOMING", "WH Incoming"],
      ["UM_WH_OUTGOING", "WH Outgoing"],
      ["UM_MASKAPAI", "Maskapai"],
      ["UM_RA_OUTGOING", "RA Outgoing"],
      ["UM_PPH23_MASKAPAI", "PPh 23 Maskapai"],
      ["UM_PPH23_KONSUMEN", "PPh 23 Konsumen"],
    ],
  },
  {
    judul: "Hutang",
    kunci: [
      ["HUTANG_VENDOR", "Vendor"],
      ["HUTANG_SMU", "SMU"],
      ["HUTANG_SMU_DOKUMEN", "SMU Dokumen"],
      ["HUTANG_WAREHOUSE", "Warehouse"],
      ["HUTANG_WH_DOKUMEN", "WH Dokumen"],
      ["HUTANG_RA", "RA"],
      ["HUTANG_VOID_SMU", "Void SMU"],
      ["HUTANG_LAIN", "Lain-lain"],
      ["HUTANG_PPN_SMU", "Ppn SMU"],
      ["HUTANG_KOREKSI_SMU", "Koreksi Hutang SMU"],
      ["HUTANG_PPN_TT", "Ppn TT"],
    ],
  },
  {
    judul: "Komisi",
    kunci: [
      ["KOMISI_SMU", "Komisi SMU"],
      ["KOMISI_WH_OUTGOING", "Komisi WH Outgoing"],
      ["KOMISI_WH_INCOMING", "Komisi WH Incoming"],
      ["KOMISI_VOID_SMU", "Komisi Void SMU"],
      ["KOMISI_VENDOR", "Komisi Vendor"],
      ["KOMISI_LAIN", "Komisi Lain-lain"],
      ["PENDAPATAN_LAIN", "Pendapatan Lain-lain"],
      ["BEBAN_LAIN", "Beban Lain-lain"],
    ],
  },
  {
    judul: "Beban",
    kunci: [
      ["BEBAN_SMU", "Beban SMU"],
      ["BEBAN_WAREHOUSE", "Beban Warehouse"],
      ["BEBAN_RA", "Beban RA"],
      ["BEBAN_VENDOR", "Beban Vendor"],
      ["BEBAN_PREMI_MASKAPAI", "Beban Premi Maskapai"],
      ["INSENTIF_MASKAPAI", "Insentif Maskapai"],
      ["BEBAN_OHC", "Outgoing Handling Charge"],
      ["BEBAN_IHC", "Incoming Handling Charge"],
    ],
  },
]
const SEMUA = KELOMPOK.flatMap((g) =>
  g.kunci.map(([kunci, label]) => ({ kunci, label: `${g.judul} › ${label}` }))
)
const JENIS = [
  { jenis: "KAS", nama: "kas", label: "Akun Kas" },
  { jenis: "BANK", nama: "bank", label: "Akun Bank" },
] as const

const AKUN_POSTING = { is_postable: true, is_aktif: true }
const labelAkun = (r: Record<string, unknown>) => `${r.no_akun} — ${r.nama}`

type Port = { id: number; inisial: string; head_office_id: number | null }
type BarisDefault = { kode_setting: string; akun_id: number }
type BarisKasBank = { jenis: "KAS" | "BANK"; akun_id: number }
type Data = { akun: BarisDefault[]; kasBank: BarisKasBank[] }
type Isi = {
  akun: Record<string, number | null>
  kas: { akun_id: number | null }[]
  bank: { akun_id: number | null }[]
}

const daftarAkun = z
  .array(z.object({ akun_id: z.number({ error: "Pilih akun" }) }))
  .superRefine(unik("akun_id", "Akun sudah ada di baris lain"))
const skema = z.object({
  akun: z.object(
    Object.fromEntries(SEMUA.map(({ kunci }) => [kunci, z.number().nullable()]))
  ),
  kas: daftarAkun,
  bank: daftarAkun,
})

function nilaiDari(d: Data): Isi {
  const daftar = (jenis: "KAS" | "BANK") =>
    d.kasBank
      .filter((r) => r.jenis === jenis)
      .map((r) => ({ akun_id: r.akun_id }))
  return {
    akun: Object.fromEntries(
      SEMUA.map(({ kunci }) => [
        kunci,
        d.akun.find((r) => r.kode_setting === kunci)?.akun_id ?? null,
      ])
    ),
    kas: daftar("KAS"),
    bank: daftar("BANK"),
  }
}

async function kirim(portId: number, awal: Isi, isi: Isi) {
  const langkah: { label: string; jalan: () => Promise<unknown> }[] = []
  for (const { kunci, label } of SEMUA) {
    const [lama, baru] = [awal.akun[kunci], isi.akun[kunci]]
    if (lama === baru) continue
    const url = `/default-akun/${portId},${kunci}`
    langkah.push({
      label,
      jalan: () =>
        lama == null
          ? api("/default-akun", {
              method: "POST",
              body: { port_id: portId, kode_setting: kunci, akun_id: baru },
            })
          : baru == null
            ? api(url, { method: "DELETE" })
            : api(url, { method: "PATCH", body: { akun_id: baru } }),
    })
  }
  for (const { jenis, nama, label } of JENIS) {
    const lama = awal[nama].map((r) => r.akun_id)
    const baru = isi[nama].map((r) => r.akun_id)
    for (const id of lama.filter((id) => !baru.includes(id))) {
      langkah.push({
        label: `${label} (hapus)`,
        jalan: () =>
          api(`/default-akun-kas-bank/${portId},${jenis},${id}`, {
            method: "DELETE",
          }),
      })
    }
    baru.forEach((id, i) => {
      if (lama.includes(id)) return
      langkah.push({
        label: `${label} (tambah)`,
        jalan: () =>
          api("/default-akun-kas-bank", {
            method: "POST",
            body: { port_id: portId, jenis, akun_id: id, urutan: i + 1 },
          }),
      })
    })
  }
  for (const [i, l] of langkah.entries()) {
    try {
      await l.jalan()
    } catch (e) {
      const sebab =
        e instanceof ApiError ? (e.details?.[0]?.message ?? e.message) : ""
      throw new Error(
        `${l.label} gagal disimpan${sebab ? `: ${sebab}` : ""}. ${i} perubahan sebelumnya sudah tersimpan.`,
        { cause: e }
      )
    }
  }
  return langkah.length
}

export const Route = createFileRoute("/$port/preferences/default-akun")({
  staticData: { title: "Default Akun" },
  component: Halaman,
})

function Pesan({ judul, teks }: { judul: string; teks: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>{judul}</EmptyTitle>
        <EmptyDescription>{teks}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function Halaman() {
  const bisa = useIzin()
  if (!bisa(MENU, "VIEW")) return <TanpaAkses nama="Default Akun" />
  if (!bisa("MD.PORT", "VIEW")) {
    return (
      <Pesan
        judul="Akses Anda belum lengkap untuk layar Default Akun"
        teks="Layar ini juga membutuhkan izin Lihat pada Port. Hubungi admin untuk menambahkannya ke role Anda."
      />
    )
  }
  return <MuatDefaultAkun />
}

function MuatDefaultAkun() {
  const akar = useQuery({
    queryKey: ["port", "akar"],
    queryFn: async () =>
      (await apiSemua<Port>("/port", { sort: "kode" })).find(
        (p) => p.head_office_id == null
      ) ?? null,
  })
  const akarId = akar.data?.id
  const data = useQuery({
    queryKey: ["default-akun", akarId],
    enabled: akarId != null,
    queryFn: async (): Promise<Data> => {
      const [akun, kasBank] = await Promise.all([
        apiSemua<BarisDefault>("/default-akun", { port_id: akarId }),
        apiSemua<BarisKasBank>("/default-akun-kas-bank", {
          port_id: akarId,
          sort: "urutan",
        }),
      ])
      return { akun, kasBank }
    },
  })

  if (akar.status === "error" || data.status === "error") {
    return (
      <GagalMuat
        onCobaLagi={() => {
          void akar.refetch()
          void data.refetch()
        }}
      />
    )
  }
  if (akar.status === "pending") return <MemuatTarif />
  if (!akar.data) {
    return (
      <Pesan
        judul="Default Akun diatur di port pusat"
        teks="Akun Anda tidak punya akses ke port pusat (port tanpa head office), jadi Default Akun tidak bisa dilihat atau diubah dari sini."
      />
    )
  }
  if (data.status === "pending") return <MemuatTarif />
  return (
    <FormDefaultAkun
      key={data.dataUpdatedAt}
      akar={akar.data}
      data={data.data}
    />
  )
}

function FormDefaultAkun({ akar, data }: { akar: Port; data: Data }) {
  const bisa = useIzin()
  const bisaSimpan = ["ADD", "EDIT", "DELETE"].some((a) => bisa(MENU, a))
  const queryClient = useQueryClient()
  const awal = nilaiDari(data)
  const form = useForm<Isi>({
    resolver: zodResolver(skema) as unknown as Resolver<Isi>,
    defaultValues: awal,
  })
  const formUmum = form as unknown as UseFormReturn<Record<string, unknown>>
  const isi = useWatch({ control: form.control }) as Isi
  const { isDirty, errors } = form.formState

  const kosongAwal = [
    ...(awal.kas.length && awal.bank.length ? [] : ["Kas dan Setara Kas"]),
    ...KELOMPOK.filter((g) => g.kunci.some(([k]) => awal.akun[k] == null)).map(
      (g) => g.judul
    ),
  ]
  const lipat = useLipatan(
    ["Kas dan Setara Kas", ...KELOMPOK.map((g) => g.judul)],
    kosongAwal
  )

  const blocker = useBlocker({
    shouldBlockFn: () => form.formState.isDirty,
    enableBeforeUnload: () => form.formState.isDirty,
    withResolver: true,
  })

  const muatUlang = () =>
    queryClient.invalidateQueries({ queryKey: ["default-akun", akar.id] })
  const simpan = useMutation({
    mutationFn: (v: Isi) => kirim(akar.id, awal, v),
    onSuccess: async (n) => {
      toast.add({
        title: `Default Akun disimpan (${n} perubahan)`,
        type: "success",
      })
      await muatUlang()
    },
    onError: async (e) => {
      toast.add({
        title: "Sebagian perubahan gagal disimpan",
        description: `${e.message} Data dimuat ulang.`,
        type: "error",
      })
      await muatUlang()
    },
  })

  const terisi = (kunci: [string, string][]) =>
    kunci.filter(([k]) => isi.akun?.[k] != null).length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">Default Akun</h1>
        <p className="text-sm text-muted-foreground">
          Berlaku untuk semua port — diatur di port pusat {akar.inisial}. Hanya
          akun yang bisa diposting dan aktif yang bisa dipilih.
        </p>
      </div>

      <form
        noValidate
        onSubmit={form.handleSubmit((v) => simpan.mutate(v))}
        className="flex flex-col gap-3"
      >
        <fieldset disabled={!bisaSimpan} className="contents">
          <TombolLipatSemua
            semuaTerbuka={lipat.semuaTerbuka}
            onUbah={lipat.ubahSemua}
          />
          <BagianLipat
            judul={`Kas dan Setara Kas · ${isi.kas?.length ?? 0} kas, ${isi.bank?.length ?? 0} bank`}
            terbuka={lipat.terbuka("Kas dan Setara Kas")}
            onUbah={(v) => lipat.ubah("Kas dan Setara Kas", v)}
            galat={get(errors, "kas") != null || get(errors, "bank") != null}
          >
            <div className="grid gap-6 md:grid-cols-2">
              {JENIS.map(({ jenis, nama, label }) => (
                <section key={jenis} className="flex flex-col gap-2">
                  <h3 className="text-sm font-medium">{jenis}</h3>
                  <TabelIsian
                    form={form as never}
                    nama={nama}
                    kolom={[
                      {
                        nama: "akun_id",
                        label,
                        jenis: "fk",
                        slug: "akun",
                        labelFk: labelAkun,
                        filter: AKUN_POSTING,
                      },
                    ]}
                    baru={{ akun_id: null }}
                    kosong={`Belum ada akun ${jenis.toLowerCase()}.`}
                    bisaSimpan={bisaSimpan}
                  />
                </section>
              ))}
            </div>
          </BagianLipat>
          {KELOMPOK.map((g) => (
            <BagianLipat
              key={g.judul}
              judul={`${g.judul} · ${terisi(g.kunci)} dari ${g.kunci.length} terisi`}
              terbuka={lipat.terbuka(g.judul)}
              onUbah={(v) => lipat.ubah(g.judul, v)}
            >
              <div className="grid gap-4 md:grid-cols-2">
                {g.kunci.map(([kunci, label]) => (
                  <Bidang
                    key={kunci}
                    isian={{
                      jenis: "fk",
                      nama: `akun.${kunci}`,
                      label,
                      slug: "akun",
                      labelFk: labelAkun,
                      filter: AKUN_POSTING,
                    }}
                    form={formUmum}
                    rekam={null}
                    bisaSimpan={bisaSimpan}
                  />
                ))}
              </div>
            </BagianLipat>
          ))}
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
              <Button type="submit" disabled={!isDirty || simpan.isPending}>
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
        deskripsi="Perubahan Default Akun yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => blocker.proceed?.()}
        onBatal={() => blocker.reset?.()}
      />
    </div>
  )
}
