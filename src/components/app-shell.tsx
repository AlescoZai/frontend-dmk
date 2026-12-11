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
  ChevronDownIcon,
  CircleIcon,
  HouseIcon,
  KeyRoundIcon,
  LayoutGridIcon,
  LogOutIcon,
  MapPinIcon,
  Settings2Icon,
  UserIcon,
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
import { Separator } from "@/components/ui/separator"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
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
  to: "/$port" | "/$port/katalog" | RuteMenu
  judul: string
  ikon: LucideIcon
}

const IKON_MODUL: Record<string, LucideIcon> = { SYS: Settings2Icon }

function susunMenu(menu: MenuRingkas[]) {
  const byKode = new Map(menu.map((m) => [m.kode, m]))
  const grup = new Map<string, { akar: MenuRingkas; item: ItemMenu[] }>()
  for (const m of [...menu].sort((a, b) => a.urutan - b.urutan)) {
    const to = (RUTE_MENU as Record<string, RuteMenu | undefined>)[m.kode]
    if (!to) continue
    let akar = m
    while (akar.induk && byKode.has(akar.induk)) akar = byKode.get(akar.induk)!
    const g = grup.get(akar.kode) ?? { akar, item: [] }
    g.item.push({
      to,
      judul: m.nama,
      ikon: IKON_MODUL[akar.kode] ?? CircleIcon,
    })
    grup.set(akar.kode, g)
  }
  return [...grup.values()].sort((a, b) => a.akar.urutan - b.akar.urutan)
}

function ItemSidebar({ item }: { item: ItemMenu }) {
  const { port } = useParams({ from: "/$port" })
  const matchRoute = useMatchRoute()
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<Link to={item.to} params={{ port }} />}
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

export function AppShell() {
  const { me } = useRouteContext({ from: "/$port" })
  const grupMenu = React.useMemo(() => susunMenu(me.menu), [me.menu])
  const judul = useMatches({
    select: (matches) => matches.flatMap((m) => m.staticData.title ?? []),
  })
  const judulHalaman = judul.at(-1)

  React.useEffect(() => {
    document.title = judulHalaman ? `${judulHalaman} · DMK` : "DMK"
  }, [judulHalaman])

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <span className="truncate px-2 text-base font-semibold group-data-[collapsible=icon]:hidden">
            DMK
          </span>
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
          {grupMenu.map((g) => (
            <SidebarGroup key={g.akar.kode}>
              <SidebarGroupLabel>{g.akar.nama}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {g.item.map((item) => (
                    <ItemSidebar key={item.to} item={item} />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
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
