import * as React from "react"
import {
  createColumnHelper,
  tableFeatures,
  useTable,
  type RowData,
  type TableOptions,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  SearchIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { Meta } from "@/lib/api"
import { cn } from "@/lib/utils"

const fiturTabel = tableFeatures({})
const KOSONG: never[] = []

export function kolomUntuk<T extends RowData>() {
  return createColumnHelper<typeof fiturTabel, T>()
}

export type Urut = { sort: string; order: "asc" | "desc" }

export function GagalMuat({ onCobaLagi }: { onCobaLagi: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyTitle>Gagal memuat data</EmptyTitle>
        <EmptyDescription>Periksa koneksi lalu coba lagi.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={onCobaLagi}>
          Coba lagi
        </Button>
      </EmptyContent>
    </Empty>
  )
}

export function TabelData<T extends RowData>({
  kolom,
  data,
  status,
  onCobaLagi,
  kosong,
  urut,
  urutBisa = [],
  onUrut,
  onBaris,
}: {
  kolom: TableOptions<typeof fiturTabel, T>["columns"]
  data: T[] | undefined
  status: "pending" | "error" | "success"
  onCobaLagi: () => void
  kosong: React.ReactNode
  urut?: Urut
  urutBisa?: string[]
  onUrut?: (kolom: string) => void
  onBaris?: (baris: T) => void
}) {
  const table = useTable({
    features: fiturTabel,
    columns: kolom,
    data: data ?? KOSONG,
  })
  const jumlahKolom = table.getAllLeafColumns().length

  if (status === "error") return <GagalMuat onCobaLagi={onCobaLagi} />
  if (status === "success" && data?.length === 0) return kosong

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((grup) => (
            <TableRow key={grup.id}>
              {grup.headers.map((header, i) => {
                const bisa = urutBisa.includes(header.column.id)
                const aktif = urut?.sort === header.column.id
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      aktif
                        ? urut.order === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                    className={cn(
                      i === 0 && "sticky left-0 z-10 bg-background"
                    )}
                  >
                    {bisa ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 hover:text-foreground"
                        onClick={() => onUrut?.(header.column.id)}
                      >
                        <table.FlexRender header={header} />
                        {!aktif ? (
                          <ChevronsUpDownIcon className="size-3.5 opacity-50" />
                        ) : urut.order === "asc" ? (
                          <ArrowUpIcon className="size-3.5" />
                        ) : (
                          <ArrowDownIcon className="size-3.5" />
                        )}
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {status === "pending"
            ? Array.from({ length: 5 }, (_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={jumlahKolom}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                </TableRow>
              ))
            : table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  tabIndex={onBaris ? 0 : undefined}
                  className={cn(onBaris && "cursor-pointer")}
                  onClick={() => onBaris?.(row.original)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onBaris?.(row.original)
                  }}
                >
                  {row.getAllCells().map((cell, i) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        i === 0 && "sticky left-0 z-10 bg-background"
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
    </div>
  )
}

export function Paginasi({
  meta,
  onHalaman,
}: {
  meta: Meta | undefined
  onHalaman: (page: number) => void
}) {
  if (!meta || meta.total === 0) return null
  const awal = (meta.page - 1) * meta.limit + 1
  const akhir = Math.min(meta.page * meta.limit, meta.total)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
      <span>
        {awal}–{akhir} dari {meta.total.toLocaleString("id-ID")}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page <= 1}
          onClick={() => onHalaman(meta.page - 1)}
        >
          <ChevronLeftIcon />
          Sebelumnya
        </Button>
        <span>
          Hal. {meta.page} / {meta.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onHalaman(meta.page + 1)}
        >
          Berikutnya
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  )
}

export function KotakCari({
  nilai,
  onCari,
  placeholder = "Cari…",
}: {
  nilai: string
  onCari: (q: string) => void
  placeholder?: string
}) {
  const [teks, setTeks] = React.useState(nilai)

  React.useEffect(() => {
    if (teks === nilai) return
    const t = setTimeout(() => onCari(teks), 300)
    return () => clearTimeout(t)
  }, [teks, nilai, onCari])

  return (
    <div className="relative w-full sm:w-64">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={teks}
        onChange={(e) => setTeks(e.target.value)}
        className="pl-8"
      />
    </div>
  )
}
