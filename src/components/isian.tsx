import type * as React from "react"
import type { FieldError as GalatField } from "react-hook-form"

import { Field, FieldError, FieldLabel } from "@/components/ui/field"

export function Isian({
  id,
  label,
  wajib,
  galat,
  children,
}: {
  id: string
  label: string
  wajib?: boolean
  galat?: GalatField
  children: React.ReactNode
}) {
  return (
    <Field data-invalid={Boolean(galat)}>
      <FieldLabel htmlFor={id}>
        {label}
        {wajib && (
          <span className="text-destructive" aria-label="wajib diisi">
            {" *"}
          </span>
        )}
      </FieldLabel>
      {children}
      <FieldError errors={[galat]} />
    </Field>
  )
}

export function KeteranganWajib() {
  return (
    <p className="text-xs text-muted-foreground">
      <span className="text-destructive">*</span> wajib diisi
    </p>
  )
}
