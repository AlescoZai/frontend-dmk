import * as React from "react"
import {
  Link,
  Outlet,
  useMatches,
  useMatchRoute,
  useParams,
  useRouteContext,
} from "@tanstack/react-router"
import {
  HouseIcon,
  LayoutGridIcon,
  LogOutIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react"

import { useTheme } from "@/components/theme-provider"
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
import { ApiError, logout } from "@/lib/api"

type ItemMenu = {
  to: "/$port" | "/$port/katalog"
  judul: string
  ikon: LucideIcon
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
  const { port } = useParams({ from: "/$port" })
  const matchRoute = useMatchRoute()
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
              <SidebarMenu>
                {MENU.map((item) => (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      render={<Link to={item.to} params={{ port }} />}
                      isActive={Boolean(
                        matchRoute({ to: item.to, params: { port } })
                      )}
                      tooltip={item.judul}
                    >
                      <item.ikon />
                      <span>{item.judul}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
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
          <div className="ml-auto">
            <MenuPengguna />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

function MenuPengguna() {
  const { theme, setTheme } = useTheme()
  const { me } = useRouteContext({ from: "/$port" })

  function keluar() {
    logout().catch((e: unknown) =>
      toast.add({
        title: e instanceof ApiError ? e.message : "Gagal keluar.",
        type: "error",
      })
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
        <UserIcon />
        <span className="sr-only">Menu pengguna</span>
      </DropdownMenuTrigger>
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
        <DropdownMenuItem onClick={keluar}>
          <LogOutIcon />
          Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
