import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"

import "./index.css"
import { routeTree } from "./routeTree.gen"
import { GalatHalaman } from "@/components/galat-halaman"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ApiError, saatSesiBerakhir } from "@/lib/api"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (gagal, e) =>
        !(e instanceof ApiError && e.status >= 400 && e.status < 500) &&
        gagal < 2,
    },
  },
})
const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultErrorComponent: GalatHalaman,
})

saatSesiBerakhir(() => {
  queryClient.clear()
  void router.navigate({ to: "/login" })
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
  interface StaticDataRouteOption {
    title?: string
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster>
            <RouterProvider router={router} />
          </Toaster>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
)
