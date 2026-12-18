import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { id as localeId } from "react-day-picker/locale"

import { Calendar } from "@/components/ui/calendar"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { formatTanggal, uraiTanggal } from "@/lib/format"

const AWAL = new Date(1970, 0)
const AKHIR = new Date(new Date().getFullYear() + 5, 11)

function keTanggal(teks: string) {
  const iso = uraiTanggal(teks)
  if (!iso) return undefined
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

function dariTanggal(t: Date) {
  const pad = (n: number) => String(n).padStart(2, "0")
  return formatTanggal(
    `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
  )
}

export function FilterTanggal({
  id,
  label,
  nilai,
  onUbah,
}: {
  id: string
  label: string
  nilai?: string
  onUbah: (iso?: string) => void
}) {
  const [teks, setTeks] = React.useState(nilai ? formatTanggal(nilai) : "")
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="w-36">
        <InputTanggal
          id={id}
          value={teks}
          onChange={(t) => {
            setTeks(t)
            const iso = uraiTanggal(t)
            if (t === "" || iso) onUbah(iso ?? undefined)
          }}
        />
      </div>
    </div>
  )
}

export function InputTanggal({
  id,
  value,
  onChange,
  onBlur,
  disabled,
  invalid,
}: {
  id: string
  value: string
  onChange: (teks: string) => void
  onBlur?: () => void
  disabled?: boolean
  invalid?: boolean
}) {
  const [buka, setBuka] = React.useState(false)
  const terpilih = keTanggal(value)

  return (
    <InputGroup>
      <InputGroupInput
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder="dd/mm/yyyy"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        disabled={disabled}
        aria-invalid={invalid}
      />
      <InputGroupAddon align="inline-end">
        <Popover open={buka} onOpenChange={setBuka}>
          <Tooltip>
            <PopoverTrigger
              render={
                <TooltipTrigger
                  render={
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Pilih tanggal"
                      disabled={disabled}
                    />
                  }
                />
              }
            >
              <CalendarIcon />
            </PopoverTrigger>
            <TooltipContent>Pilih tanggal</TooltipContent>
          </Tooltip>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="single"
              locale={localeId}
              selected={terpilih}
              defaultMonth={terpilih}
              captionLayout="dropdown"
              startMonth={AWAL}
              endMonth={AKHIR}
              autoFocus
              onSelect={(t) => {
                if (t) onChange(dariTanggal(t))
                setBuka(false)
              }}
            />
          </PopoverContent>
        </Popover>
      </InputGroupAddon>
    </InputGroup>
  )
}
