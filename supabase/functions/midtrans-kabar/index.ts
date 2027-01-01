// Dipanggil Midtrans tiap status pembayaran berubah. Alamatnya diisi di dasbor Midtrans, Notification URL.
import { layaniKabar } from '../_bersama/alur.ts'
import { siapkanAlat } from '../_bersama/supabase.ts'

export default {
  async fetch(q: Request) {
    return new Response(null, { status: await layaniKabar(siapkanAlat(), await q.json().catch(() => null)) })
  },
}
