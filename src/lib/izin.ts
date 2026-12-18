import { useRouteContext } from "@tanstack/react-router"

export const RUTE_MENU = {
  "MD.KONSUMEN": "/$port/master-data/konsumen",
  "MD.VENDOR": "/$port/master-data/vendor",
  "MD.VENDOR_RA": "/$port/master-data/vendor-ra",
  "MD.KOTA": "/$port/master-data/kota",
  "MD.AREA": "/$port/master-data/area",
  "MD.PORT": "/$port/master-data/port",
  "MD.JENIS_SPECIFIC_CARGO": "/$port/master-data/jenis-specific-cargo",
  "MD.GROUP_MASKAPAI": "/$port/master-data/group-maskapai",
  "MD.MASKAPAI": "/$port/master-data/maskapai",
  "MD.AKUN": "/$port/master-data/akun",
  "RT.IN.WAREHOUSE": "/$port/rates/incoming-wh",
  "RT.OUT.WAREHOUSE": "/$port/rates/outgoing-wh",
  "RT.OUT.RA_POKOK": "/$port/rates/ra-pokok",
  "RT.OUT.RA_JUAL": "/$port/rates/ra-jual",
  "RT.OUT.LOADING": "/$port/rates/loading",
  "RT.OUT.MASKAPAI_POKOK": "/$port/rates/maskapai-pokok",
  "RT.OUT.MASKAPAI_JUAL": "/$port/rates/maskapai-jual",
  "RT.OUT.MASKAPAI_VENDOR": "/$port/rates/maskapai-vendor",
  "RT.DOOR.AMBIL": "/$port/rates/door-ambil",
  "RT.DOOR.KIRIM": "/$port/rates/door-kirim",
  "CG.IN.CHECKLIST": "/$port/cargo/checklist-incoming",
  "CG.IN.TT": "/$port/cargo/tt-incoming",
  "CG.OUT.STOK_SMU": "/$port/cargo/stok-smu",
  "CG.OUT.TT": "/$port/cargo/tt-outgoing",
  "CG.OUT.CHECKLIST": "/$port/cargo/checklist-outgoing",
  "CG.OUT.CHECKLIST_WH": "/$port/cargo/checklist-warehouse",
  "CG.OUT.MONITORING": "/$port/cargo/monitoring-outgoing",
  "CG.OUT.LIST_RATES": "/$port/cargo/list-rates",
  "PF.DEFAULT_AKUN": "/$port/preferences/default-akun",
  "SYS.PENGGUNA": "/$port/sistem/pengguna",
  "SYS.ROLE": "/$port/sistem/role",
  "SYS.KARYAWAN": "/$port/sistem/karyawan",
  "SYS.AUDIT_LOG": "/$port/sistem/audit-log",
} as const

export function useIzin() {
  const { me } = useRouteContext({ from: "/$port" })
  return (menu: string, aksi: string) => me.izin[menu]?.includes(aksi) ?? false
}
