import * as React from "react"

import { KeteranganWajib } from "@/components/isian"
import { Konfirmasi } from "@/components/konfirmasi"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"

export function FormSheet({
  open,
  onTutup,
  judul,
  deskripsi,
  kotor,
  menyimpan,
  bisaSimpan,
  galat,
  onMuatUlang,
  aksiKiri,
  onSubmit,
  children,
}: {
  open: boolean
  onTutup: () => void
  judul: string
  deskripsi?: string
  kotor: boolean
  menyimpan: boolean
  bisaSimpan: boolean
  galat?: string
  onMuatUlang?: () => void
  aksiKiri?: React.ReactNode
  onSubmit: React.FormEventHandler<HTMLFormElement>
  children: React.ReactNode
}) {
  const [tanyaBuang, setTanyaBuang] = React.useState(false)

  function mintaTutup() {
    if (kotor && bisaSimpan) setTanyaBuang(true)
    else onTutup()
  }

  return (
    <>
      <Sheet
        open={open}
        onOpenChange={(buka) => {
          if (!buka && !menyimpan) mintaTutup()
        }}
      >
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{judul}</SheetTitle>
            {deskripsi && <SheetDescription>{deskripsi}</SheetDescription>}
            {bisaSimpan && <KeteranganWajib />}
          </SheetHeader>
          <form
            onSubmit={onSubmit}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
              {galat && (
                <div role="alert" className="flex flex-col items-start gap-2">
                  <p className="text-sm text-destructive">{galat}</p>
                  {onMuatUlang && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={onMuatUlang}
                    >
                      Muat ulang data
                    </Button>
                  )}
                </div>
              )}
              {children}
            </div>
            <SheetFooter className="flex-row items-center border-t">
              {aksiKiri}
              <div className="ml-auto flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={mintaTutup}
                  disabled={menyimpan}
                >
                  {bisaSimpan ? "Batal" : "Tutup"}
                </Button>
                {bisaSimpan && (
                  <Button type="submit" disabled={menyimpan}>
                    {menyimpan && <Spinner />}
                    Simpan
                  </Button>
                )}
              </div>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
      <Konfirmasi
        open={tanyaBuang}
        judul="Buang perubahan?"
        deskripsi="Perubahan yang belum disimpan akan hilang."
        aksi="Buang"
        destruktif
        onYa={() => {
          setTanyaBuang(false)
          onTutup()
        }}
        onBatal={() => setTanyaBuang(false)}
      />
    </>
  )
}
