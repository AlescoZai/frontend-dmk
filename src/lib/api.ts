import { queryOptions } from "@tanstack/react-query"

import type { components } from "@/lib/api-schema"

export type Sesi = components["schemas"]["Sesi"]
export type PenggunaLogin = components["schemas"]["PenggunaLogin"]
export type DetailError = { field: string; message: string }
export type Meta = {
  page: number
  limit: number
  total: number
  totalPages: number
}
type Envelope<T> = { data: T; meta?: Meta }

const BASE = import.meta.env.VITE_API_URL as string
const MUTASI = new Set(["POST", "PUT", "PATCH", "DELETE"])
const saluran = new BroadcastChannel("dmk-sesi")
const pendengar = new Set<() => void>()

let accessToken: string | null = null
let menyegarkan: Promise<void> | null = null
let mintaLoginUlang: (() => Promise<void>) | null = null

export class ApiError extends Error {
  status: number
  code: string
  details?: DetailError[]

  constructor(
    status: number,
    code: string,
    message: string,
    details?: DetailError[]
  ) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

async function kirim<T>(
  path: string,
  method: string,
  body?: unknown
): Promise<Envelope<T>> {
  const headers: Record<string, string> = { Accept: "application/json" }
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  if (MUTASI.has(method)) headers["Idempotency-Key"] = crypto.randomUUID()

  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      0,
      "NETWORK",
      "Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi."
    )
  }

  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) {
    const e = json?.error
    throw new ApiError(
      res.status,
      e?.code ?? "UNKNOWN",
      e?.message ?? "Terjadi kesalahan pada server.",
      e?.details
    )
  }
  return json as Envelope<T>
}

function segarkan() {
  menyegarkan ??= (async () => {
    try {
      await navigator.locks.request("dmk-refresh", async () => {
        const { data } = await kirim<Sesi>("/auth/refresh", "POST")
        accessToken = data.access_token
      })
    } catch (e) {
      accessToken = null
      const ulang = mintaLoginUlang
      if (e instanceof ApiError && e.code === "SESSION_EXPIRED" && ulang) {
        return ulang()
      }
      throw e
    }
  })().finally(() => {
    menyegarkan = null
  })
  return menyegarkan
}

export function pasangLoginUlang(f: () => Promise<void>) {
  mintaLoginUlang = f
  return () => {
    if (mintaLoginUlang === f) mintaLoginUlang = null
  }
}

async function panggil<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<Envelope<T>> {
  const method = init.method ?? "GET"
  if (!accessToken) await segarkan()
  const dipakai = accessToken
  try {
    return await kirim<T>(path, method, init.body)
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== "UNAUTHENTICATED") throw e
    if (accessToken === dipakai) await segarkan()
    return kirim<T>(path, method, init.body)
  }
}

export async function api<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  return (await panggil<T>(path, init)).data
}

export async function apiDaftar<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined>
) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") qs.set(k, String(v))
  }
  const { data, meta } = await panggil<T[]>(`${path}?${qs}`)
  return { data, meta: meta! }
}

export async function apiSemua<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {}
) {
  const hasil: T[] = []
  for (let page = 1; ; page++) {
    const r = await apiDaftar<T>(path, { ...params, page, limit: 100 })
    hasil.push(...r.data)
    if (page >= r.meta.totalPages) return hasil
  }
}

export async function login(username: string, password: string) {
  const { data } = await kirim<Sesi>("/auth/login", "POST", {
    username,
    password,
  })
  accessToken = data.access_token
  return data.user
}

export async function logout() {
  await kirim("/auth/logout", "POST")
  akhiriSesi()
  saluran.postMessage("logout")
}

function akhiriSesi() {
  accessToken = null
  mintaLoginUlang = null
  pendengar.forEach((f) => f())
}

saluran.onmessage = (e: MessageEvent) => {
  if (e.data === "logout") akhiriSesi()
}

export function saatSesiBerakhir(f: () => void) {
  pendengar.add(f)
  return () => {
    pendengar.delete(f)
  }
}

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: () => api<PenggunaLogin>("/auth/me"),
  staleTime: Infinity,
})

export const daftarRoleQuery = queryOptions({
  queryKey: ["app_role"],
  queryFn: () =>
    apiDaftar<components["schemas"]["app_role"]>("/app-role", {
      limit: 100,
      sort: "nama",
    }),
})

export function portSendiri(me: PenggunaLogin) {
  return (me.port_akses.find((p) => p.id === me.port_id) ?? me.port_akses[0])
    .inisial
}
