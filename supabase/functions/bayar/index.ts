// Dipanggil aplikasi: { aksi: 'mulai' | 'cek' | 'refund', pesanan, kembali? }
import { layaniBayar } from '../_bersama/alur.ts'
import { siapkanAlat } from '../_bersama/supabase.ts'

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' }

/** Isi token. Tanda tangannya diperiksa database waktu token ini dipakai; di sini cuma buat nama di halaman bayar. */
function bacaAkun(token: string) {
  try {
    const t = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), (c) => c.charCodeAt(0))))
    return { nama: String(j.user_metadata?.nama ?? 'Pelanggan'), email: String(j.email ?? '') }
  } catch { return { nama: 'Pelanggan', email: '' } }
}

export default {
  async fetch(q: Request) {
    if (q.method === 'OPTIONS') return new Response(null, { headers: CORS })
    const token = q.headers.get('authorization') ?? ''
    return Response.json(await layaniBayar(siapkanAlat(token), await q.json().catch(() => ({})), bacaAkun(token)), { headers: CORS })
  },
}
