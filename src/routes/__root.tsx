import type { QueryClient } from "@tanstack/react-query"
import {
  createRootRouteWithContext,
  Link,
  Outlet,
} from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    component: Outlet,
    notFoundComponent: HalamanTidakDitemukan,
  }
)

function HalamanTidakDitemukan() {
  return (
    <Empty className="min-h-svh">
      <EmptyHeader>
        <EmptyTitle>Halaman tidak ditemukan</EmptyTitle>
        <EmptyDescription>
          Alamat yang Anda buka tidak ada atau sudah dipindahkan.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button render={<Link to="/" />}>Kembali ke Beranda</Button>
      </EmptyContent>
    </Empty>
  )
}
