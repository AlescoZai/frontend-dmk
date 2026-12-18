import * as React from "react"

import { Input } from "@/components/ui/input"
import { bacaKetikan, formatAngka, keNilai, teksEdit } from "@/lib/angka"

export function InputAngka({
  id,
  value,
  onChange,
  onBlur,
  desimal = 2,
  invalid,
  disabled,
  "aria-label": ariaLabel,
}: {
  id?: string
  value: string | null
  onChange: (nilai: string | null) => void
  onBlur?: () => void
  desimal?: number
  invalid?: boolean
  disabled?: boolean
  "aria-label"?: string
}) {
  const [teks, setTeks] = React.useState<string | null>(null)

  return (
    <Input
      id={id}
      inputMode={desimal ? "decimal" : "numeric"}
      autoComplete="off"
      className="text-right tabular-nums"
      aria-invalid={invalid}
      aria-label={ariaLabel}
      disabled={disabled}
      value={teks ?? formatAngka(value, desimal)}
      onFocus={() => setTeks(teksEdit(value))}
      onChange={(e) => {
        const t = bacaKetikan(e.target.value, desimal)
        if (t === null) return
        setTeks(t)
        onChange(keNilai(t))
      }}
      onBlur={() => {
        setTeks(null)
        onBlur?.()
      }}
    />
  )
}
