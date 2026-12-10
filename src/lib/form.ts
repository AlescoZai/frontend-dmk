import type { FieldValues, Path, UseFormReturn } from "react-hook-form"

import { ApiError } from "@/lib/api"

export function terapkanError<T extends FieldValues>(
  form: UseFormReturn<T, unknown, unknown>,
  e: unknown
) {
  if (e instanceof ApiError && e.details?.length) {
    e.details.forEach((d, i) =>
      form.setError(
        d.field as Path<T>,
        { message: d.message },
        { shouldFocus: i === 0 }
      )
    )
    return
  }
  form.setError("root", {
    message: e instanceof ApiError ? e.message : "Terjadi kesalahan.",
  })
}
