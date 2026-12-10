import type * as React from "react"

import { Input } from "@/components/ui/input"

export function InputTanggal(props: React.ComponentProps<typeof Input>) {
  return (
    <Input
      placeholder="dd/mm/yyyy"
      inputMode="numeric"
      autoComplete="off"
      maxLength={10}
      {...props}
    />
  )
}
