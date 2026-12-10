import type * as React from "react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"

export function TanpaAkses({ nama }: { nama: string }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>Anda tidak punya akses ke {nama}</EmptyTitle>
        <EmptyDescription>
          Hubungi admin bila Anda memerlukan akses ini.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function HalamanList({
  judul,
  aksi,
  filter,
  children,
}: {
  judul: string
  aksi?: React.ReactNode
  filter?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">{judul}</h1>
        {aksi}
      </div>
      {filter && (
        <div className="flex flex-wrap items-center gap-2">{filter}</div>
      )}
      {children}
    </div>
  )
}
