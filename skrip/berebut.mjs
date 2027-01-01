// Uji rebutan: dua orang memesan tempat terakhir di saat yang sama, ke Supabase sungguhan.
// Jalankan dari akar repo: node --env-file=aplikasi/.env skrip/berebut.mjs
// Cuma memakai publishable key. Dua akun uji dibuat, lalu dihapus lagi di akhir.
import { createRequire } from 'node:module'
const { createClient } = createRequire(new URL('../aplikasi/package.json', import.meta.url))('@supabase/supabase-js')

const { EXPO_PUBLIC_SUPABASE_URL: alamat, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: kunci } = process.env
if (!alamat || !kunci) { console.error('Isi aplikasi/.env dulu.'); process.exit(1) }
const PUTARAN = 20
const cap = Date.now()
const hari = (n) => new Date(Date.now() + 7 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10)
const ambil = ({ data, error }) => { if (error) throw error; return data }

async function akun(nama) {
  const s = createClient(alamat, kunci, { auth: { persistSession: false } })
  const { user, session } = ambil(await s.auth.signUp({ email: `rebut-${nama}-${cap}@pawtner-uji.id`, password: `rebut-${cap}`, options: { data: { nama } } }))
  if (!session) throw new Error('Matikan "Confirm email" di Supabase selama uji ini.')
  const anjing = async (n) => {
    const h = ambil(await s.from('hewan').insert({ pemilik_id: user.id, nama: n, jenis: 'anjing', ras: 'Uji', kelamin: 'jantan', lahir: '2022-01-01', berat_kg: 10 }).select('id').single())
    for (const jenis of ['distemper_parvo', 'rabies']) ambil(await s.from('vaksin').insert({ hewan_id: h.id, jenis, diberikan_pada: hari(-30), berlaku_sampai: hari(300) }))
    return h.id
  }
  return { s, anjing }
}

const a = await akun('a'), b = await akun('b')
const [a1, a2, b1] = [await a.anjing('Satu'), await a.anjing('Dua'), await b.anjing('Tiga')]
const kamar = ambil(await a.s.from('tipe_kamar').select('id, nama, jumlah').eq('jenis', 'anjing').limit(1).single())
const paket = ambil(await a.s.rpc('daftar_paket', { p_hewan: a1 }))[0]
if (kamar.jumlah !== 2) throw new Error(`Uji ini butuh kamar anjing berjumlah 2. "${kamar.nama}" sekarang ${kamar.jumlah}.`)

const nginep = (k, h, n) => k.s.rpc('buat_pesanan_penitipan', { p_hewan: h, p_tipe: kamar.id, p_masuk: hari(n), p_pulang: hari(n + 1), p_catatan: null })
const mandi = (k, h, slot) => k.s.rpc('buat_pesanan_grooming', { p_hewan: h, p_paket: paket.id, p_slot: slot, p_catatan: null })
/** Tempat pertama diisi dulu, lalu dua orang merebut yang terakhir. */
async function rebut(nama, kode, isi, kiri, kanan) {
  const hasil = { menang: 0, ditolak: 0, lain: [] }
  for (let n = 0; n < PUTARAN; n++) {
    ambil(await isi(n))
    for (const { data, error } of await Promise.all([kiri(n), kanan(n)])) data ? hasil.menang++ : error.message === kode ? hasil.ditolak++ : hasil.lain.push(error.message)
    await bersih() // kuota tahanan: 3 per akun
  }
  const beres = hasil.menang === PUTARAN && hasil.ditolak === PUTARAN
  console.log(`${beres ? 'LOLOS' : 'GAGAL'} ${nama}, ${PUTARAN} putaran: ${hasil.menang} menang, ${hasil.ditolak} ${kode}`, ...hasil.lain)
  return beres
}

const bersih = async () => { for (const { s } of [a, b]) for (const p of ambil(await s.from('pesanan_saya').select('id').eq('status_tampil', 'menunggu_bayar'))) ambil(await s.rpc('batalkan_belum_bayar', { p_pesanan: p.id })) }

let beres = true
try {
  beres = await rebut('kamar', 'KAMAR_PENUH', (n) => nginep(a, a1, 40 + n), (n) => nginep(a, a2, 40 + n), (n) => nginep(b, b1, 40 + n)) && beres
  const slot = ambil(await a.s.rpc('ketersediaan_slot', { p_lokasi: paket.lokasi_id, p_dari: hari(70), p_sampai: hari(75) })).filter((x) => x.sisa === 2).map((x) => x.slot_id)
  beres = await rebut('grooming', 'SLOT_PENUH', (n) => mandi(a, a1, slot[n]), (n) => mandi(a, a2, slot[n]), (n) => mandi(b, b1, slot[n])) && beres
  const dobel = await Promise.all([nginep(b, b1, 80), nginep(b, b1, 80), nginep(b, b1, 80)])
  const satu = new Set(dobel.map((d) => d.data?.id)).size === 1 && dobel.every((d) => d.data)
  console.log(`${satu ? 'LOLOS' : 'GAGAL'} ketuk tiga kali bersamaan: ${new Set(dobel.map((d) => d.data?.id ?? d.error.message)).size} pesanan`)
  beres &&= satu
} finally {
  await bersih()
  for (const { s } of [a, b]) ambil(await s.rpc('hapus_akun'))
  console.log('Akun uji sudah dihapus.')
}
process.exit(beres ? 0 : 1)
