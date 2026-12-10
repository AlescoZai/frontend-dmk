import type * as React from "react"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function Konfirmasi({
  open,
  judul,
  deskripsi,
  aksi,
  destruktif,
  memproses,
  onYa,
  onBatal,
}: {
  open: boolean
  judul: string
  deskripsi: React.ReactNode
  aksi: string
  destruktif?: boolean
  memproses?: boolean
  onYa: () => void
  onBatal: () => void
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(buka) => {
        if (!buka && !memproses) onBatal()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{judul}</AlertDialogTitle>
          <AlertDialogDescription>{deskripsi}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={onBatal} disabled={memproses}>
            Batal
          </Button>
          <Button
            variant={destruktif ? "destructive" : "default"}
            onClick={onYa}
            disabled={memproses}
          >
            {memproses && <Spinner />}
            {aksi}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
