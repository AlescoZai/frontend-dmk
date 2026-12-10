import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/$port/")({
  staticData: { title: "Beranda" },
  component: Beranda,
})

function Beranda() {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-lg font-semibold">Beranda</h1>
      <p className="text-sm text-muted-foreground">
        Pilih menu di samping untuk mulai bekerja.
      </p>
    </div>
  )
}
