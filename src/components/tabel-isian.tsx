import { PlusIcon, Trash2Icon } from "lucide-react"
import {
  Controller,
  useFieldArray,
  type Control,
  type UseFormReturn,
} from "react-hook-form"

import { ComboboxFK } from "@/components/combobox-fk"
import { InputAngka } from "@/components/input-angka"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

type Baris = { id: number } & Record<string, unknown>
type Galat = { message?: string } | undefined

export type KolomIsian = { nama: string; label: string; lebar?: string } & (
  | { jenis: "angka"; desimal?: number }
  | { jenis: "teks" }
  | {
      jenis: "fk"
      slug: string
      labelFk: (r: Baris) => string
      filter?: Record<string, string | number | boolean | undefined>
    }
)

export function TabelIsian({
  form,
  nama,
  kolom,
  baru,
  kosong,
  bisaSimpan,
}: {
  form: UseFormReturn<never>
  nama: string
  kolom: KolomIsian[]
  baru: Record<string, unknown>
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
  const galat = (form.formState.errors as Record<string, unknown>)[nama] as
    | (Record<number, Record<string, Galat>> & {
        message?: string
        root?: Galat
      })
    | undefined
  const pesan = galat?.message ?? galat?.root?.message
  const grid = {
    gridTemplateColumns: `${kolom.map((k) => k.lebar ?? "1fr").join(" ")} auto`,
  }

  return (
    <div className="flex flex-col gap-2">
      {pesan && (
        <p role="alert" className="text-sm text-destructive">
          {pesan}
        </p>
      )}
      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">{kosong}</p>
      ) : (
        <div className="grid gap-2 text-sm font-medium" style={grid}>
          {kolom.map((k) => (
            <span
              key={k.nama}
              className={cn(k.jenis === "angka" && "text-right")}
            >
              {k.label}
            </span>
          ))}
          <span className="w-9" />
        </div>
      )}
      {fields.map((f, i) => (
        <div key={f.kunci} className="grid items-start gap-2" style={grid}>
          {kolom.map((k) => {
            const id = `${nama}-${i}-${k.nama}`
            const g = galat?.[i]?.[k.nama]
            const jalur = `${nama}.${i}.${k.nama}`
            return (
              <div key={k.nama} className="flex min-w-0 flex-col gap-1">
                <label htmlFor={id} className="sr-only">
                  {k.label} baris {i + 1}
                </label>
                {k.jenis === "teks" ? (
                  <Input
                    id={id}
                    aria-invalid={Boolean(g)}
                    {...form.register(jalur as never)}
                  />
                ) : (
                  <Controller
                    control={control}
                    name={jalur}
                    render={({ field }) =>
                      k.jenis === "angka" ? (
                        <InputAngka
                          id={id}
                          value={field.value as unknown as string | null}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          desimal={k.desimal}
                          invalid={Boolean(g)}
                          disabled={!bisaSimpan}
                        />
                      ) : (
                        <ComboboxFK<Baris>
                          id={id}
                          slug={k.slug}
                          nilai={
                            (field.value as unknown as number | null) ?? null
                          }
                          onUbah={field.onChange}
                          label={k.labelFk}
                          filter={k.filter}
                          disabled={!bisaSimpan}
                          invalid={Boolean(g)}
                        />
                      )
                    }
                  />
                )}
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
                  aria-label={`Hapus baris ${i + 1}`}
                  onClick={() => remove(i)}
                  disabled={!bisaSimpan}
                />
              }
            >
              <Trash2Icon />
            </TooltipTrigger>
            <TooltipContent>Hapus baris {i + 1}</TooltipContent>
          </Tooltip>
        </div>
      ))}
      {bisaSimpan && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => append(baru)}
        >
          <PlusIcon />
          Tambah baris
        </Button>
      )}
    </div>
  )
}
