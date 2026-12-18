import { Badge } from "@/components/ui/badge"

const NADA = {
  success: "border-transparent bg-success/10 text-success dark:bg-success/20",
  warning: "border-transparent bg-warning/10 text-warning dark:bg-warning/20",
  info: "border-transparent bg-info/10 text-info dark:bg-info/20",
  destructive:
    "border-transparent bg-destructive/10 text-destructive dark:bg-destructive/20",
  muted: "text-muted-foreground",
}

export const STATUS = {
  Aktif: "success",
  Nonaktif: "muted",
  Terkunci: "warning",
  "Wajib ganti password": "info",
  "Login gagal": "warning",
  "Login saat terkunci": "warning",
  "Login akun nonaktif": "warning",
  "Sesi dipakai ulang": "warning",
  VOID: "destructive",
  Belum: "muted",
  Ditagih: "info",
  Sebagian: "warning",
  Lunas: "success",
  "In Progress": "warning",
  Complete: "success",
  Berangkat: "success",
  Tunda: "warning",
  "Gagal Berangkat": "destructive",
  Tersedia: "success",
  Terpakai: "muted",
} as const satisfies Record<string, keyof typeof NADA>

export type Status = keyof typeof STATUS

export function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge variant="outline" className={NADA[STATUS[status]]}>
      {status}
    </Badge>
  )
}
