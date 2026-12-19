import * as React from "react"
import {
  Link,
  Outlet,
  useMatches,
  useLocation,
  useMatchRoute,
  useParams,
  useRouteContext,
  useRouter,
} from "@tanstack/react-router"
import {
  BookOpenIcon,
  CalendarCheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CircleIcon,
  DatabaseIcon,
  HouseIcon,
  KeyRoundIcon,
  LayoutGridIcon,
  LogOutIcon,
  MapPinIcon,
  PlaneIcon,
  Settings2Icon,
  SlidersHorizontalIcon,
  TagsIcon,
  UserIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"

import { DialogLoginUlang } from "@/components/dialog-login-ulang"
import { FormGantiPassword } from "@/components/form-ganti-password"
import { useTheme } from "@/components/theme-provider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { toast } from "@/components/ui/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { ApiError, logout } from "@/lib/api"
import type { components } from "@/lib/api-schema"
import { RUTE_MENU } from "@/lib/izin"

type RuteMenu = (typeof RUTE_MENU)[keyof typeof RUTE_MENU]
type MenuRingkas = components["schemas"]["MenuRingkas"]

type ItemMenu = {
  to: "/$port" | "/$port/katalog"
  judul: string
  ikon: LucideIcon
}

type Simpul = {
  kode: string
  nama: string
  to?: RuteMenu
  anak: Simpul[]
  leluhur: MenuRingkas[]
}

const IKON_MODUL: Record<string, LucideIcon> = {
  MD: DatabaseIcon,
  RT: TagsIcon,
  CG: PlaneIcon,
  FN: WalletIcon,
  AC: BookOpenIcon,
  PF: SlidersHorizontalIcon,
  ABS: CalendarCheckIcon,
  SYS: Settings2Icon,
}
const RUTE = RUTE_MENU as Record<string, RuteMenu | undefined>

function susunPohon(menu: MenuRingkas[]) {
  const anakDari = new Map<string | null, MenuRingkas[]>()
  for (const m of menu) {
    anakDari.set(m.induk ?? null, [...(anakDari.get(m.induk ?? null) ?? []), m])
  }
  const bangun = (induk: string | null, leluhur: MenuRingkas[]): Simpul[] =>
    [...(anakDari.get(induk) ?? [])]
      .sort((a, b) => a.urutan - b.urutan)
      .flatMap((m) => {
        const anak = bangun(m.kode, [...leluhur, m])
        const to = RUTE[m.kode]
        return to || anak.length
          ? [{ kode: m.kode, nama: m.nama, to, anak, leluhur }]
          : []
      })
  return bangun(null, [])
}

type Daun = Simpul & { to: RuteMenu }

const daun = (pohon: Simpul[]): Daun[] =>
  pohon.flatMap((s) => (s.to ? [s as Daun] : daun(s.anak)))

const IKON_PANAH = "ml-auto transition-transform in-data-panel-open:rotate-90"

function ItemSidebar({ item }: { item: ItemMenu }) {
  const { port } = useParams({ from: "/$port" })
  const matchRoute = useMatchRoute()
  const { isMobile, setOpenMobile } = useSidebar()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={
          <Link
            to={item.to}
            params={{ port }}
            onClick={() => isMobile && setOpenMobile(false)}
          />
        }
        isActive={Boolean(matchRoute({ to: item.to, params: { port } }))}
        tooltip={item.judul}
      >
        <item.ikon />
        <span>{item.judul}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

const MENU: ItemMenu[] = [
  { to: "/$port", judul: "Beranda", ikon: HouseIcon },
  ...(import.meta.env.DEV
    ? [
        {
          to: "/$port/katalog",
          judul: "Katalog Komponen",
          ikon: LayoutGridIcon,
        } as const,
      ]
    : []),
]

const TEMA = [
  { nilai: "light", label: "Terang" },
  { nilai: "dark", label: "Gelap" },
  { nilai: "system", label: "Ikut sistem" },
] as const

function SidebarDMK() {
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const matchRoute = useMatchRoute()
  const { state, setOpen, isMobile, setOpenMobile } = useSidebar()
  const pohon = React.useMemo(() => susunPohon(me.menu), [me.menu])
  const semuaDaun = React.useMemo(() => daun(pohon), [pohon])
  const kotakCari = React.useRef<HTMLInputElement>(null)
  const [cari, setCari] = React.useState("")

  const aktif = semuaDaun.find((d) =>
    matchRoute({ to: d.to, params: { port }, fuzzy: true })
  )
  const jalurAktif = aktif?.leluhur.map((m) => m.kode) ?? []
  const [terbuka, setTerbuka] = React.useState(() => new Set(jalurAktif))
  const [jalurLalu, setJalurLalu] = React.useState(jalurAktif.join("/"))
  if (jalurAktif.join("/") !== jalurLalu) {
    setJalurLalu(jalurAktif.join("/"))
    setTerbuka((s) => new Set([...s, ...jalurAktif]))
  }

  React.useEffect(() => {
    function tekan(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return
      e.preventDefault()
      if (isMobile) setOpenMobile(true)
      else setOpen(true)
      requestAnimationFrame(() => kotakCari.current?.focus())
    }
    window.addEventListener("keydown", tekan)
    return () => window.removeEventListener("keydown", tekan)
  }, [isMobile, setOpen, setOpenMobile])

  const ubah = (kode: string, buka: boolean) => {
    const modeIkon = state === "collapsed" && !isMobile
    if (modeIkon) setOpen(true)
    setTerbuka((s) => {
      const n = new Set(s)
      if (buka || modeIkon) n.add(kode)
      else n.delete(kode)
      return n
    })
  }
  const pilih = () => {
    setCari("")
    if (isMobile) setOpenMobile(false)
  }
  const kata = cari.trim().toLowerCase()
  const hasil = kata
    ? semuaDaun.filter((d) => d.nama.toLowerCase().includes(kata))
    : null

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <span className="w-fit rounded-md bg-white px-1.5 py-0.5 group-data-[collapsible=icon]:hidden">
          <img
            src="/logo-dmk.png"
            alt="DMK Cargo & Freight Forwarding"
            className="h-7 w-auto"
          />
        </span>
        <SidebarInput
          ref={kotakCari}
          type="search"
          aria-label="Cari menu"
          placeholder="Cari menu… (Ctrl+K)"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setCari("")}
          className="group-data-[collapsible=icon]:hidden"
        />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {MENU.map((item) => (
                <ItemSidebar key={item.to} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {hasil ? (
          <SidebarGroup>
            <SidebarGroupLabel>Hasil pencarian</SidebarGroupLabel>
            <SidebarGroupContent>
              {hasil.length === 0 && (
                <p className="px-2 text-sm text-muted-foreground">
                  Tidak ada menu yang cocok.
                </p>
              )}
              <SidebarMenu className="gap-1">
                {hasil.map((d) => (
                  <SidebarMenuItem key={d.kode}>
                    <SidebarMenuButton
                      size="lg"
                      render={
                        <Link to={d.to} params={{ port }} onClick={pilih} />
                      }
                      isActive={d === aktif}
                    >
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{d.nama}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {d.leluhur.map((m) => m.nama).join(" › ")}
                        </span>
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ) : (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {pohon.map((modul) => {
                  const Ikon = IKON_MODUL[modul.kode] ?? CircleIcon
                  return (
                    <Collapsible
                      key={modul.kode}
                      open={terbuka.has(modul.kode)}
                      onOpenChange={(buka) => ubah(modul.kode, buka)}
                      render={<SidebarMenuItem />}
                    >
                      <CollapsibleTrigger
                        render={
                          <SidebarMenuButton
                            tooltip={modul.nama}
                            isActive={
                              state === "collapsed" &&
                              jalurAktif.includes(modul.kode)
                            }
                          />
                        }
                      >
                        <Ikon />
                        <span>{modul.nama}</span>
                        <ChevronRightIcon className={IKON_PANAH} />
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {modul.anak.map((s) => (
                            <Cabang
                              key={s.kode}
                              simpul={s}
                              aktif={aktif}
                              terbuka={terbuka}
                              onUbah={ubah}
                              onPilih={pilih}
                            />
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}

function Cabang({
  simpul,
  aktif,
  terbuka,
  onUbah,
  onPilih,
}: {
  simpul: Simpul
  aktif?: Daun
  terbuka: Set<string>
  onUbah: (kode: string, buka: boolean) => void
  onPilih: () => void
}) {
  const { port } = useParams({ from: "/$port" })
  const to = simpul.to
  if (to) {
    return (
      <SidebarMenuSubItem>
        <SidebarMenuSubButton
          render={<Link to={to} params={{ port }} onClick={onPilih} />}
          isActive={simpul === aktif}
        >
          <span>{simpul.nama}</span>
        </SidebarMenuSubButton>
      </SidebarMenuSubItem>
    )
  }
  return (
    <Collapsible
      open={terbuka.has(simpul.kode)}
      onOpenChange={(buka) => onUbah(simpul.kode, buka)}
      render={<SidebarMenuSubItem />}
    >
      <CollapsibleTrigger
        render={<SidebarMenuSubButton render={<button type="button" />} />}
      >
        <span>{simpul.nama}</span>
        <ChevronRightIcon className={IKON_PANAH} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <SidebarMenuSub>
          {simpul.anak.map((s) => (
            <Cabang
              key={s.kode}
              simpul={s}
              aktif={aktif}
              terbuka={terbuka}
              onUbah={onUbah}
              onPilih={onPilih}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function AppShell() {
  const judul = useMatches({
    select: (matches) => matches.flatMap((m) => m.staticData.title ?? []),
  })
  const judulHalaman = judul.at(-1)

  React.useEffect(() => {
    document.title = judulHalaman ? `${judulHalaman} · DMK` : "DMK"
  }, [judulHalaman])

  return (
    <SidebarProvider>
      <SidebarDMK />
      <SidebarInset className="min-w-0">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
          <Tooltip>
            <TooltipTrigger render={<SidebarTrigger className="-ml-1" />} />
            <TooltipContent side="bottom">Buka/tutup menu</TooltipContent>
          </Tooltip>
          <Separator
            orientation="vertical"
            className="mr-2 hidden h-4 md:block"
          />
          <Breadcrumb className="hidden md:block">
            <BreadcrumbList>
              {judul.map((j, i) => (
                <React.Fragment key={j}>
                  {i > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    <BreadcrumbPage>{j}</BreadcrumbPage>
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex items-center gap-2">
            <PemilihPort />
            <MenuPengguna />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
      <DialogLoginUlang />
    </SidebarProvider>
  )
}

function PemilihPort() {
  const { me } = useRouteContext({ from: "/$port" })
  const { port } = useParams({ from: "/$port" })
  const { pathname } = useLocation()
  const router = useRouter()

  if (me.port_akses.length < 2) return null
  const aktif = me.port_akses.find((p) => p.inisial === port)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
        <MapPinIcon />
        {port}
        <span className="hidden text-muted-foreground lg:inline">
          {aktif?.nama}
        </span>
        <ChevronDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Port aktif</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={port}
            onValueChange={(v: string) =>
              void router.navigate({
                href: pathname.replace(/^\/[^/]+/, `/${v}`),
              })
            }
          >
            {me.port_akses.map((p) => (
              <DropdownMenuRadioItem key={p.id} value={p.inisial}>
                {p.inisial} — {p.nama}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MenuPengguna() {
  const { theme, setTheme } = useTheme()
  const { me } = useRouteContext({ from: "/$port" })
  const [gantiPassword, setGantiPassword] = React.useState(false)

  function keluar() {
    logout().catch((e: unknown) =>
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal keluar.",
        type: "error",
      })
    )
  }

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <DropdownMenuTrigger
            render={
              <TooltipTrigger render={<Button variant="ghost" size="icon" />} />
            }
          >
            <UserIcon />
            <span className="sr-only">Menu pengguna</span>
          </DropdownMenuTrigger>
          <TooltipContent side="bottom">Menu pengguna</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              <span className="block truncate font-medium text-foreground">
                {me.nama ?? me.username}
              </span>
              <span className="block truncate">
                {me.role?.nama ?? "Tanpa role"}
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Tema</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              {TEMA.map((t) => (
                <DropdownMenuRadioItem key={t.nilai} value={t.nilai}>
                  {t.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setGantiPassword(true)}>
            <KeyRoundIcon />
            Ganti password
          </DropdownMenuItem>
          <DropdownMenuItem onClick={keluar}>
            <LogOutIcon />
            Keluar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={gantiPassword} onOpenChange={setGantiPassword}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ganti Password</DialogTitle>
            <DialogDescription>
              Setelah diganti, sesi Anda di perangkat lain akan dikeluarkan.
            </DialogDescription>
          </DialogHeader>
          <FormGantiPassword
            username={me.username}
            onBerhasil={() => {
              setGantiPassword(false)
              toast.add({ title: "Password berhasil diganti", type: "success" })
            }}
            batal={
              <Button
                type="button"
                variant="outline"
                onClick={() => setGantiPassword(false)}
              >
                Batal
              </Button>
            }
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
