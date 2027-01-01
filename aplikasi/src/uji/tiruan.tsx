// Tiruan Supabase buat uji layar. Aturan databasenya sendiri diuji di db-uji/.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react-native'
import type { ReactElement } from 'react'

type Jawaban = { data: unknown; error: unknown }
const jawaban = new Map<string, Jawaban>()
const panggilan: { ke: string; isi: unknown }[] = []

/** Jawaban buat tabel atau rpc bernama `ke`. */
export const jawab = (ke: string, data: unknown) => { jawaban.set(ke, { data, error: null }) }
export const tolak = (ke: string, error: unknown) => { jawaban.set(ke, { data: null, error }) }
/** Isi tiap panggilan ke `ke`: args rpc, atau [metode, ...args] terakhir buat tabel. */
export const terpanggil = (ke: string) => panggilan.filter((p) => p.ke === ke).map((p) => p.isi)

/** Hanya panggilan yang menyimpan baris baru. */
export const tersimpan = (ke: string) => (terpanggil(ke) as unknown[][][]).flatMap((c) => c.filter(([m]) => m === 'insert').map(([, isi]) => isi))

const METODE = ['select', 'insert', 'update', 'delete', 'eq', 'is', 'in', 'order', 'limit', 'single', 'maybeSingle'] as const
function rantai(ke: string, isi: unknown) {
  const catat: unknown[][] = []
  const r: Record<string, unknown> = {}
  for (const m of METODE) r[m] = (...a: unknown[]) => { catat.push([m, ...a]); return r }
  r.then = (ok: (j: Jawaban) => unknown, no: (e: unknown) => unknown) => {
    panggilan.push({ ke, isi: isi ?? catat })
    return Promise.resolve(jawaban.get(ke) ?? { data: [], error: null }).then(ok, no)
  }
  return r
}

const berkas = {
  list: jest.fn(async () => ({ data: [{ name: 'oyen.jpg' }], error: null })),
  remove: jest.fn(async () => ({ data: [], error: null })),
  upload: jest.fn(async (path: string, _isi: ArrayBuffer, _pilihan: object) => ({ data: { path }, error: null })),
  createSignedUrl: jest.fn(async (path: string) => ({ data: { signedUrl: `https://uji/${path}` }, error: null })),
}
export const adaSesiTersimpan = jest.fn(() => false)
type Sesi = { user: { id: string; email?: string; is_anonymous?: boolean } }
let sesi: Sesi | null = null
const pendengar = new Set<(peristiwa: string, s: Sesi | null) => void>()

/** Ubah sesi, seperti setelah masuk atau keluar. */
export function aturSesi(s: Sesi | null) {
  sesi = s
  pendengar.forEach((f) => f(s ? 'SIGNED_IN' : 'SIGNED_OUT', s))
}
export const SESI_NAYA: Sesi = { user: { id: 'naya', email: 'naya@contoh.id' } }
export const SESI_TAMU: Sesi = { user: { id: 'tamu', is_anonymous: true } }

export const supabase = {
  rpc: (nama: string, args: unknown = {}) => rantai(nama, args),
  from: (tabel: string) => rantai(tabel, undefined),
  /** jawab('bayar:mulai', …) menjawab Edge Function bayar dengan aksi mulai. */
  functions: { invoke: (nama: string, { body }: { body: { aksi: string } }) => rantai(`${nama}:${body.aksi}`, body) },
  storage: { from: jest.fn((_nama: string) => berkas) },
  auth: {
    getSession: jest.fn(async () => ({ data: { session: sesi }, error: null })),
    onAuthStateChange: jest.fn((f: (p: string, s: Sesi | null) => void) => {
      pendengar.add(f)
      void Promise.resolve().then(() => f('INITIAL_SESSION', sesi))
      return { data: { subscription: { unsubscribe: () => pendengar.delete(f) } } }
    }),
    signUp: jest.fn(), signInAnonymously: jest.fn(), refreshSession: jest.fn(), signInWithPassword: jest.fn(), verifyOtp: jest.fn(), updateUser: jest.fn(),
    resetPasswordForEmail: jest.fn(async () => ({ data: {}, error: null })),
    signOut: jest.fn(async () => { aturSesi(null); return { error: null } }),
    startAutoRefresh: jest.fn(), stopAutoRefresh: jest.fn(),
  },
}

export function bersihkan() {
  jawaban.clear(); panggilan.length = 0; pendengar.clear(); sesi = null
  jest.clearAllMocks(); adaSesiTersimpan.mockReturnValue(false)
}

export const tampil = (ui: ReactElement) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } })}>{ui}</QueryClientProvider>)

/** Hanya tanggalnya yang dibekukan. Pengatur waktu tetap jalan biasa. */
export const bekukanTanggal = (iso: string) => jest.useFakeTimers({
  now: new Date(iso),
  doNotFake: ['hrtime', 'nextTick', 'performance', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'setImmediate', 'clearImmediate', 'setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'],
})
