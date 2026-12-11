import * as React from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { api, apiDaftar } from "@/lib/api"

export function ComboboxFK<T extends { id: number }>({
  id,
  slug,
  nilai,
  onUbah,
  label,
  filter = {},
  placeholder = "Ketik untuk mencari…",
  disabled,
  invalid,
}: {
  id: string
  slug: string
  nilai: number | null
  onUbah: (id: number | null, item: T | null) => void
  label: (item: T) => string
  filter?: Record<string, string | number | boolean | undefined>
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
}) {
  const [cari, setCari] = React.useState("")
  const [kataKunci, setKataKunci] = React.useState("")
  const [pilihan, setPilihan] = React.useState<T | null>(null)

  React.useEffect(() => {
    const t = setTimeout(() => setKataKunci(cari), 300)
    return () => clearTimeout(t)
  }, [cari])

  const hasil = useQuery({
    queryKey: [slug, "cari", kataKunci, filter],
    queryFn: () =>
      apiDaftar<T>(`/${slug}`, { q: kataKunci, limit: 20, ...filter }),
    placeholderData: keepPreviousData,
  })
  const tersimpan = useQuery({
    queryKey: [slug, nilai],
    queryFn: () => api<T>(`/${slug}/${nilai}`),
    enabled: nilai !== null && pilihan?.id !== nilai,
    staleTime: 60_000,
  })
  const terpilih =
    nilai === null
      ? null
      : pilihan?.id === nilai
        ? pilihan
        : (tersimpan.data ?? null)

  return (
    <Combobox<T>
      items={hasil.data?.data ?? []}
      value={terpilih}
      onValueChange={(item) => {
        setPilihan(item)
        onUbah(item?.id ?? null, item)
      }}
      onInputValueChange={setCari}
      filter={null}
      itemToStringLabel={label}
      isItemEqualToValue={(a, b) => a.id === b.id}
      disabled={disabled}
    >
      <ComboboxInput
        id={id}
        placeholder={placeholder}
        showClear
        aria-invalid={invalid}
        disabled={disabled}
      />
      <ComboboxContent>
        <ComboboxEmpty>
          {hasil.isFetching ? "Mencari…" : "Tidak ditemukan"}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: T) => (
            <ComboboxItem key={item.id} value={item}>
              {label(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
