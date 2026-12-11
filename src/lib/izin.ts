import { useRouteContext } from "@tanstack/react-router"

export const RUTE_MENU = {
  "SYS.PENGGUNA": "/$port/sistem/pengguna",
  "SYS.ROLE": "/$port/sistem/role",
  "SYS.KARYAWAN": "/$port/sistem/karyawan",
  "SYS.AUDIT_LOG": "/$port/sistem/audit-log",
} as const

export function useIzin() {
  const { me } = useRouteContext({ from: "/$port" })
  return (menu: string, aksi: string) => me.izin[menu]?.includes(aksi) ?? false
}
