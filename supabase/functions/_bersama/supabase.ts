import { bacaMode, type Alat } from './alur.ts'

declare const Deno: { env: { get(nama: string): string | undefined } }
const wajib = (nama: string) => { const v = Deno.env.get(nama); if (!v) throw new Error(`${nama} belum diisi`); return v }
const kunciPertama = (nama: string) => JSON.parse(wajib(nama)).default as string

/** token: milik pelanggan yang meminta. Kosong untuk kabar dari Duitku. */
export function siapkanAlat(token = ''): Alat {
  const panggil = (kunci: string, bearer: string) => async (fungsi: string, args: Record<string, unknown>) => {
    const r = await fetch(`${wajib('SUPABASE_URL')}/rest/v1/rpc/${fungsi}`, {
      method: 'POST', body: JSON.stringify(args), signal: AbortSignal.timeout(10_000),
      headers: { apikey: kunci, 'content-type': 'application/json', ...(bearer && { authorization: bearer }) },
    })
    const isi = await r.text()
    const j = isi ? JSON.parse(isi) : null
    if (!r.ok) throw new Error(j?.message ?? `database ${r.status}`)
    return j
  }
  return {
    asli: bacaMode(Deno.env.get('DUITKU_MODE')), merchant: wajib('DUITKU_MERCHANT_CODE').trim(), kunci: wajib('DUITKU_API_KEY').trim(), alamatKabar: `${wajib('SUPABASE_URL')}/functions/v1/duitku-kabar`, ambil: fetch,
    server: panggil(kunciPertama('SUPABASE_SECRET_KEYS'), ''),
    pelanggan: panggil(kunciPertama('SUPABASE_PUBLISHABLE_KEYS'), token),
  }
}
