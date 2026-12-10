import { useRouteContext } from "@tanstack/react-router"

export const RUTE_MENU = {
  "SYS.KARYAWAN": "/$port/sistem/karyawan",
} as const

export function useIzin() {
  const { me } = useRouteContext({ from: "/$port" })
  return (menu: string, aksi: string) => me.izin[menu]?.includes(aksi) ?? false
}
