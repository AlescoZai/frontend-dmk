import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { Trash2Icon } from "lucide-react"
import {
  Controller,
  get,
  useFieldArray,
  type Control,
  type UseFormReturn,
} from "react-hook-form"

import { ComboboxFK } from "@/components/combobox-fk"
import { InputAngka } from "@/components/input-angka"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { apiSemua } from "@/lib/api"
import { cn } from "@/lib/utils"

type Kota = { id: number; kode: string; nama: string }

const labelKota = (k: Record<string, unknown>) => `${k.kode} — ${k.nama}`

const semuaKota = () => apiSemua<Kota>("/kota", { sort: "kode" })

export function TabelKota({
  form,
  nama,
  kolom,
  judulKota = "Kota Tujuan",
  kosong,
  bisaSimpan,
  segmen,
}: {
  form: UseFormReturn<Record<string, unknown>>
  nama: string
  kolom: { nama: string; label: string; desimal?: number }[]
  judulKota?: string
  kosong: string
  bisaSimpan: boolean
  segmen?: Record<string, unknown>
}) {
  const control = form.control as unknown as Control<
    Record<string, Record<string, unknown>[]>
  >
  const { fields, append, remove } = useFieldArray({
    control,
    name: nama,
    keyName: "kunci",
  })
  const kota = useQuery({
    queryKey: ["kota", "semua"],
    queryFn: semuaKota,
    staleTime: Infinity,
  })
  const [cari, setCari] = React.useState("")

  const label = new Map((kota.data ?? []).map((k) => [k.id, labelKota(k)]))
  const teks = (i: number) =>
    label.get(fields[i].kota_id as number) ?? `Kota #${fields[i].kota_id}`
  const diSegmen = (i: number) =>
    !segmen ||
    Object.entries(segmen).every(([k, v]) => (fields[i][k] ?? null) === v)
  const idDasar = segmen
    ? [nama, ...Object.values(segmen).map((v) => v ?? "x")].join("-")
    : nama
  const urut = fields
    .map((_, i) => i)
    .filter(diSegmen)
    .sort((a, b) => teks(a).localeCompare(teks(b)))
  const q = cari.trim().toLowerCase()
  const cocok = (i: number) => !q || teks(i).toLowerCase().includes(q)
  const galat = get(form.formState.errors, nama) as
    { message?: string; root?: { message?: string } } | undefined
  const pesan = galat?.message ?? galat?.root?.message
  const grid = {
    gridTemplateColumns: `minmax(10rem,1fr) ${kolom.map(() => "9rem").join(" ")} auto`,
  }

  function tambah(id: number | null) {
    if (id == null) return
    if (urut.some((i) => fields[i].kota_id === id)) {
      toast.add({ title: "Kota itu sudah ada di tabel", type: "info" })
      return
    }
    append({
      kota_id: id,
      ...segmen,
      ...Object.fromEntries(kolom.map((k) => [k.nama, "0"])),
    })
  }

  return (
    <div className="flex flex-col gap-3">
      {pesan && (
        <p role="alert" className="text-sm text-destructive">
          {pesan}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        {urut.length > 0 && (
          <div className="flex w-full flex-col gap-1 sm:w-56">
            <label htmlFor={`${idDasar}-cari`} className="text-sm font-medium">
              Cari kota
            </label>
            <Input
              id={`${idDasar}-cari`}
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Kode atau nama"
            />
          </div>
        )}
        {bisaSimpan && (
          <div className="flex w-full flex-col gap-1 sm:w-72">
            <label
              htmlFor={`${idDasar}-tambah`}
              className="text-sm font-medium"
            >
              Tambah kota
            </label>
            <ComboboxFK<Kota>
              key={fields.length}
              id={`${idDasar}-tambah`}
              slug="kota"
              nilai={null}
              onUbah={tambah}
              label={labelKota}
            />
          </div>
        )}
        <p className="text-sm text-muted-foreground sm:ml-auto">
          {urut.length} kota
        </p>
      </div>

      {urut.length === 0 ? (
        <p className="text-sm text-muted-foreground">{kosong}</p>
      ) : (
        <div className="-mx-1 flex flex-col gap-2 overflow-x-auto px-1 pb-1">
          <div className="grid gap-2 text-sm font-medium" style={grid}>
            <span>{judulKota}</span>
            {kolom.map((k) => (
              <span key={k.nama} className="text-right">
                {k.label}
              </span>
            ))}
            <span className="w-9" />
          </div>
          {urut.map((i) => {
            const t = teks(i)
            return (
              <div
                key={fields[i].kunci}
                className={cn("grid items-start gap-2", !cocok(i) && "hidden")}
                style={grid}
              >
                <span className="truncate py-1.5 text-sm" title={t}>
                  {t}
                </span>
                {kolom.map((k) => {
                  const id = `${nama}-${i}-${k.nama}`
                  const jalur = `${nama}.${i}.${k.nama}`
                  const g = get(form.formState.errors, jalur) as
                    { message?: string } | undefined
                  return (
                    <div key={k.nama} className="flex min-w-0 flex-col gap-1">
                      <label htmlFor={id} className="sr-only">
                        {k.label} {t}
                      </label>
                      <Controller
                        control={control}
                        name={jalur}
                        render={({ field }) => (
                          <InputAngka
                            id={id}
                            value={field.value as unknown as string | null}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            desimal={k.desimal}
                            invalid={Boolean(g)}
                            disabled={!bisaSimpan}
                          />
                        )}
                      />
                      {g?.message && (
                        <p className="text-sm text-destructive">{g.message}</p>
                      )}
                    </div>
                  )
                })}
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${t}`}
                        onClick={() => remove(i)}
                        disabled={!bisaSimpan}
                      />
                    }
                  >
                    <Trash2Icon />
                  </TooltipTrigger>
                  <TooltipContent>Hapus {t}</TooltipContent>
                </Tooltip>
              </div>
            )
          })}
          {q && !urut.some(cocok) && (
            <p className="text-sm text-muted-foreground">
              Tidak ada kota yang cocok dengan “{cari}”.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
