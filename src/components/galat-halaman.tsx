import * as React from "react"
import type { ErrorComponentProps } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

export function GalatHalaman({ error }: ErrorComponentProps) {
  React.useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>Halaman ini mengalami galat</EmptyTitle>
        <EmptyDescription>
          Muat ulang halaman. Bila masih terjadi, laporkan ke admin beserta
          langkah yang Anda lakukan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={() => window.location.reload()}>
          Muat ulang halaman
        </Button>
      </EmptyContent>
    </Empty>
  )
}
