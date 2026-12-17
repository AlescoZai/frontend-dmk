import * as React from "react"
import { Trash2Icon, TriangleAlertIcon } from "lucide-react"
import {
  get,
  useFieldArray,
  type Control,
  type UseFormReturn,
} from "react-hook-form"

import { ComboboxFK } from "@/components/combobox-fk"
import { LabelFK } from "@/components/halaman-master"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Baris = { id: number } & Record<string, unknown>

export function DaftarRincian({
  form,
  nama,
  kunci,
  slug,
  labelFk,
  filter,
  labelTambah,
  baru,
  rincian,
  kosong,
  bisaSimpan,
}: {
  form: UseFormReturn<Record<string, unknown>>
  nama: string
  kunci: string
  slug: string
  labelFk: (r: Record<string, unknown>) => string
  filter?: Record<string, string | number | boolean | undefined>
  labelTambah: string
  baru: (id: number) => Record<string, unknown>
  rincian: (jalur: string) => React.ReactNode
  kosong: string
  bisaSimpan: boolean
}) {
  const control = form.control as unknown as Control<
    Record<string, Record<string, unknown>[]>
  >
  const { fields, append, remove } = useFieldArray({
    control,
    name: nama,
    keyName: "kunci",
  })
  const [pilih, setPilih] = React.useState(0)
  const aktif = Math.min(pilih, fields.length - 1)
  const galat = get(form.formState.errors, nama) as
    | (Record<number, unknown> & {
        message?: string
        root?: { message?: string }
      })
    | undefined
  const pesan = galat?.message ?? galat?.root?.message
  const idTambah = `${nama}-tambah`

  function tambah(id: number | null) {
    if (id == null) return
    const ada = fields.findIndex((f) => f[kunci] === id)
    if (ada >= 0) return setPilih(ada)
    append(baru(id))
    setPilih(fields.length)
  }

  function hapus() {
    remove(aktif)
    setPilih(Math.max(0, aktif - 1))
  }

  return (
    <div className="flex flex-col gap-3">
      {pesan && (
        <p role="alert" className="text-sm text-destructive">
          {pesan}
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">{kosong}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {fields.map((f, i) => (
                <li key={f.kunci}>
                  <button
                    type="button"
                    aria-current={i === aktif || undefined}
                    onClick={() => setPilih(i)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50",
                      i === aktif && "bg-muted font-medium"
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <LabelFK
                        slug={slug}
                        id={f[kunci] as number}
                        label={labelFk}
                      />
                    </span>
                    {galat?.[i] != null && (
                      <>
                        <TriangleAlertIcon
                          aria-hidden
                          className="size-4 shrink-0 text-destructive"
                        />
                        <span className="sr-only">
                          ada isian yang perlu diperbaiki
                        </span>
                      </>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {bisaSimpan && (
            <div className="flex flex-col gap-1">
              <label htmlFor={idTambah} className="text-sm font-medium">
                {labelTambah}
              </label>
              <ComboboxFK<Baris>
                key={fields.length}
                id={idTambah}
                slug={slug}
                nilai={null}
                onUbah={tambah}
                label={labelFk}
                filter={filter}
              />
            </div>
          )}
        </div>
        {fields[aktif] && (
          <div
            key={fields[aktif].kunci}
            className="flex min-w-0 flex-col gap-4 rounded-lg border p-3"
          >
            <div className="flex items-center gap-2">
              <h3 className="min-w-0 flex-1 truncate text-sm font-medium">
                <LabelFK
                  slug={slug}
                  id={fields[aktif][kunci] as number}
                  label={labelFk}
                />
              </h3>
              {bisaSimpan && (
                <Button type="button" variant="ghost" size="sm" onClick={hapus}>
                  <Trash2Icon />
                  Hapus
                </Button>
              )}
            </div>
            {rincian(`${nama}.${aktif}`)}
          </div>
        )}
      </div>
    </div>
  )
}
