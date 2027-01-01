// POST: kabar dari Duitku. GET: pelanggan selesai di halaman Duitku, antar balik ke aplikasi.
import { balikKe, layaniKabar } from '../_bersama/alur.ts'
import type { Kabar } from '../_bersama/duitku.ts'
import { siapkanAlat } from '../_bersama/supabase.ts'

export default {
  async fetch(q: Request) {
    if (q.method === 'GET') {
      const ke = balikKe(new URL(q.url), siapkanAlat().asli)
      return ke ? new Response(null, { status: 302, headers: { location: ke } }) : new Response('Selesai. Balik ke aplikasi Pawtner, ya.')
    }
    return new Response(null, { status: await layaniKabar(siapkanAlat(), Object.fromEntries(new URLSearchParams(await q.text())) as Kabar) })
  },
}
