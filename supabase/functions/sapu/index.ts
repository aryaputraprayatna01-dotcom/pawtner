// Dipanggil jadwal di supabase/jadwal.sql tiap 5 menit.
import { sapu } from '../_bersama/alur.ts'
import { siapkanAlat } from '../_bersama/supabase.ts'

export default {
  async fetch(q: Request) {
    return new Response(null, { status: await sapu(siapkanAlat(), q.headers.get('x-sapu') ?? '') })
  },
}
