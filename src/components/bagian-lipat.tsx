import * as React from "react"
import { ChevronRightIcon, TriangleAlertIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"

export function useLipatan(semua: string[], awal: string[]) {
  const [terbuka, setTerbuka] = React.useState(() => new Set(awal))
  return {
    terbuka: (kunci: string) => terbuka.has(kunci),
    ubah: (kunci: string, buka: boolean) =>
      setTerbuka((s) => {
        const n = new Set(s)
        if (buka) n.add(kunci)
        else n.delete(kunci)
        return n
      }),
    semuaTerbuka: semua.every((k) => terbuka.has(k)),
    ubahSemua: (buka: boolean) => setTerbuka(new Set(buka ? semua : [])),
  }
}

export function TombolLipatSemua({
  semuaTerbuka,
  onUbah,
}: {
  semuaTerbuka: boolean
  onUbah: (buka: boolean) => void
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="self-end"
      onClick={() => onUbah(!semuaTerbuka)}
    >
      {semuaTerbuka ? "Tutup semua" : "Buka semua"}
    </Button>
  )
}

export function BagianLipat({
  judul,
  terbuka,
  onUbah,
  galat = false,
  children,
}: {
  judul: string
  terbuka: boolean
  onUbah: (buka: boolean) => void
  galat?: boolean
  children: React.ReactNode
}) {
  const [pernahGalat, setPernahGalat] = React.useState(galat)
  const [terbukaLalu, setTerbukaLalu] = React.useState(terbuka)
  if (terbuka !== terbukaLalu) {
    setTerbukaLalu(terbuka)
    if (!terbuka) setPernahGalat(false)
  }
  if (galat && !pernahGalat) setPernahGalat(true)

  return (
    <Collapsible
      open={terbuka || pernahGalat}
      onOpenChange={(buka) => {
        if (!buka) setPernahGalat(false)
        onUbah(buka)
      }}
      className="rounded-lg border"
    >
      <CollapsibleTrigger className="group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-base font-medium outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
        <ChevronRightIcon
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform group-data-panel-open:rotate-90"
        />
        <span className="flex-1">{judul}</span>
        {galat && (
          <>
            <TriangleAlertIcon
              aria-hidden
              className="size-4 shrink-0 text-destructive"
            />
            <span className="sr-only">ada isian yang perlu diperbaiki</span>
          </>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent keepMounted className="border-t px-3 py-4">
        <div className="flex flex-col gap-4">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}
