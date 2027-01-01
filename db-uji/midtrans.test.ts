import { createHash } from 'node:crypto'
import { beforeEach, expect, test } from 'vitest'
import { kirimRefund, layaniBayar, layaniKabar, sapu, type Alat } from '../supabase/functions/_bersama/alur.ts'
import { bacaHasil, bacaJumlah, isiSnap, tandaSah } from '../supabase/functions/_bersama/midtrans.ts'
import { MidtransPalsu } from './midtrans-palsu'
import { batalkan, bubu, dimas, lewatkanTahanan, naya, nginep, oyen, satu, siapkanToko, u, ubahStatus, type Baris } from './pembantu'

const KUNCI = 'kunci-uji'
const kabarContoh = () => {
  const k = { order_id: 'PWT-1', status_code: '200', gross_amount: '380000.00', transaction_status: 'settlement', payment_type: 'qris', transaction_id: 't1' }
  return { ...k, signature_key: createHash('sha512').update(k.order_id + k.status_code + k.gross_amount + KUNCI).digest('hex') }
}

test('tanda sah, dan tanda yang diubah sedikit', async () => {
  const k = kabarContoh(); expect(await tandaSah(k, KUNCI)).toBe(true)
  expect(await tandaSah({ ...k, gross_amount: '1.00' }, KUNCI)).toBe(false); expect(await tandaSah(k, 'kunci-lain')).toBe(false)
  expect(await tandaSah({ ...k, signature_key: k.signature_key.replace(/.$/, (c) => (c === '0' ? '1' : '0')) }, KUNCI)).toBe(false)
  for (const rusak of [undefined, '', 7]) expect(await tandaSah({ ...k, signature_key: rusak as string }, KUNCI)).toBe(false)
})
test.each([
  ['settlement', undefined, 'lunas'], ['capture', 'accept', 'lunas'], ['capture', 'challenge', 'tunggu'], ['pending', undefined, 'tunggu'], ['deny', undefined, 'gagal'], ['cancel', undefined, 'gagal'],
  ['expire', undefined, 'gagal'], ['failure', undefined, 'gagal'], ['refund', undefined, 'tunggu'], ['partial_refund', undefined, 'tunggu'], ['entah', undefined, 'tunggu'],
])('status %s %s dibaca %s', (transaction_status, fraud_status, hasil) => expect(bacaHasil({ transaction_status, fraud_status })).toBe(hasil))
test('jumlah dibaca sebagai rupiah bulat', () => expect(['380000.00', '380000', '380000.50', '', 'x', '-5.00'].map(bacaJumlah)).toEqual([380_000, 380_000, null, null, null, null]))
test('isi Snap: cuma GoPay dan QRIS, batasnya sama dengan tahanan', () => {
  const s = isiSnap({ order_id: 'PWT-1', jumlah: 380_000, detik: 899, nama: 'Naya', email: 'naya@contoh.id', kembali: 'pawtner://bayar', sekarang: new Date('2027-01-09T18:04:05Z') })
  expect(s).toMatchObject({ transaction_details: { order_id: 'PWT-1', gross_amount: 380_000 }, enabled_payments: ['gopay', 'other_qris'], callbacks: { finish: 'pawtner://bayar' } })
  expect(s.expiry).toEqual({ start_time: '2027-01-10 01:04:05 +0700', unit: 'minutes', duration: 14 }); expect(s.page_expiry).toEqual({ unit: 'minutes', duration: 14 })
})
test('alamat kembali yang asing tidak diteruskan', () => {
  const ke = (kembali?: string) => isiSnap({ order_id: 'x', jumlah: 1, detik: 900, nama: '', email: '', kembali }).callbacks
  for (const k of ['pawtner://bayar', 'exp://172.20.10.4:8081/--/bayar', 'http://localhost:8081/bayar']) expect(ke(k)).toEqual({ finish: k })
  for (const k of [undefined, 'https://jahat.id', 'javascript:alert(1)', 'http://localhost.jahat.id/']) expect(ke(k)).toBeUndefined()
})

// ---------- Alur lengkap: database asli, Midtrans palsu ----------
let m: MidtransPalsu
const alat = (uid?: string): Alat => {
  const rpc = async (f: 'sebagai' | 'sebagaiServer', nama: string, args: Record<string, unknown>) => {
    const sql = `select * from ${nama}(${Object.keys(args).map((k, i) => `${k} => $${i + 1}`).join(', ')})`
    const jalan = (t: { query: <T>(s: string, p: unknown[]) => Promise<{ rows: T[] }> }) => t.query<Baris>(sql, Object.values(args))
    return (f === 'sebagai' ? await u.sebagai(uid!, jalan as never) as { rows: Baris[] } : await u.sebagaiServer(jalan as never) as { rows: Baris[] }).rows
  }
  return {
    kunci: KUNCI, kunciTanda: m.kunciTanda, alamatKabar: 'https://uji/kabar', ambil: m.ambil,
    server: async (n, a) => { const r = await rpc('sebagaiServer', n, a); return n === 'terapkan_pembayaran' ? r[0].terapkan_pembayaran : r },
    pelanggan: (n, a) => rpc('sebagai', n, a),
  }
}
const akun = { nama: 'Naya', email: 'naya@contoh.id' }
const bayar = (uid: string, aksi: string, pesanan: string) => layaniBayar(alat(uid), { aksi, pesanan, kembali: 'pawtner://bayar' }, akun)
const status = async (id: string) => (await satu('select status from pesanan where id = $1', [id])).status
const refund = async () => (await satu('select status from refund'))?.status
const order = async () => (await satu('select order_id from pembayaran')).order_id as string
beforeEach(async () => { await siapkanToko(); m = new MidtransPalsu(KUNCI) })
async function siapBayar() { const p = await nginep(naya, oyen, 18, 22); await bayar(naya, 'mulai', p.id); return p.id as string }

test('mulai dua kali membuka halaman yang sama, Midtrans dihubungi sekali', async () => {
  const p = await nginep(naya, oyen, 18, 22), a = await bayar(naya, 'mulai', p.id), b = await bayar(naya, 'mulai', p.id)
  expect(m.alamatKabar).toBe('https://uji/kabar') // akun Midtrans-nya dipakai proyek lain juga
  expect(a.halaman).toMatch(/^https?:/); expect(b).toEqual(a); expect(m.panggilan.filter((x) => x.includes('/transactions'))).toHaveLength(1)
})
test('Midtrans mati waktu mulai: galat biasa, lalu bisa diulang', async () => {
  const p = await nginep(naya, oyen, 18, 22); m.mati = true
  expect(await bayar(naya, 'mulai', p.id)).toEqual({ galat: 'BAYAR_GANGGUAN' }); m.mati = false
  expect((await bayar(naya, 'mulai', p.id)).halaman).toBeDefined()
})
test('galat database diteruskan sebagai kode, galat asing tidak', async () => {
  const id = await siapBayar()
  expect(await bayar(dimas, 'mulai', id)).toEqual({ galat: 'ORDER_TIDAK_ADA' }); expect(await bayar(naya, 'hapus', id)).toEqual({ galat: 'PERMINTAAN_SALAH' })
  expect(await bayar(naya, 'cek', "' or 1=1")).toEqual({ galat: 'PERMINTAAN_SALAH' })
})
test('cek: belum bayar, lalu lunas tanpa kabar dari Midtrans', async () => {
  const id = await siapBayar(); expect(await bayar(naya, 'cek', id)).toEqual({ status: 'tunggu' })
  m.ubah(await order(), 'settlement'); expect(await bayar(naya, 'cek', id)).toEqual({ status: 'dikonfirmasi' }); expect(await status(id)).toBe('dikonfirmasi')
  expect(await bayar(dimas, 'cek', id)).toEqual({ galat: 'ORDER_TIDAK_ADA' })
})
test('kabar sah melunasi; kabar palsu ditolak', async () => {
  const id = await siapBayar(), o = await order()
  expect(await layaniKabar(alat(), { ...m.kabar(o, 'settlement'), signature_key: 'f'.repeat(128) })).toBe(403); expect(await layaniKabar(alat(), null)).toBe(403); expect(await status(id)).toBe('menunggu_bayar')
  m.ubah(o, 'settlement'); expect(await layaniKabar(alat(), m.kabar(o))).toBe(200); expect(await status(id)).toBe('dikonfirmasi')
  expect(await layaniKabar(alat(), m.kabar(o))).toBe(200)
})
test('isi kabar tidak dipercaya: yang dipakai jawaban Midtrans sendiri', async () => {
  const id = await siapBayar(), o = await order()
  expect(await layaniKabar(alat(), m.kabar(o, 'settlement'))).toBe(200); expect(await status(id)).toBe('menunggu_bayar')
})
test('kabar: order asing 200, Midtrans mati 500 supaya diulang', async () => {
  await siapBayar(); const o = await order()
  m.daftar('ASING-1', 1000); m.ubah('ASING-1', 'settlement'); expect(await layaniKabar(alat(), m.kabar('ASING-1'))).toBe(200)
  const k = m.kabar(o); m.mati = true; expect(await layaniKabar(alat(), k)).toBe(500)
})
test('uang telat dan kamar diambil: refund langsung dikirim penuh', async () => {
  const id = await siapBayar(), o = await order(); await lewatkanTahanan(id); await nginep(dimas, bubu, 18, 22); m.ubah(o, 'settlement')
  expect(await layaniKabar(alat(), m.kabar(o))).toBe(200)
  expect(await status(id)).toBe('batal'); expect(await refund()).toBe('selesai'); expect(m.refund).toEqual([{ order: o, jumlah: 380_000, kunci: expect.any(String) }])
})
async function lunasLaluBatal() {
  const id = await siapBayar(); m.ubah(await order(), 'settlement'); await bayar(naya, 'cek', id)
  await u.sebagai(naya, (t) => t.query('select batalkan_pesanan($1, 100)', [id])); return id
}
test('refund dua kali cuma mengirim sekali', async () => {
  const id = await lunasLaluBatal()
  expect(await bayar(dimas, 'refund', id)).toEqual({ galat: 'ORDER_TIDAK_ADA' }); expect(m.refund).toHaveLength(0)
  expect(await bayar(naya, 'refund', id)).toEqual({ status: 'selesai' }); expect(await bayar(naya, 'refund', id)).toEqual({ status: 'selesai' }); expect(m.refund).toHaveLength(1)
})
test('refund ditolak jadi manual; gangguan dan kunci salah tetap menunggu', async () => {
  const id = await lunasLaluBatal()
  for (const kode of [500, 401, 403, 429]) { m.tolakRefund = kode; expect(await bayar(naya, 'refund', id)).toEqual({ status: 'menunggu' }) }
  m.tolakRefund = 412; expect(await bayar(naya, 'refund', id)).toEqual({ status: 'manual' }); expect(await refund()).toBe('manual')
})
test('refund yang jawabannya hilang di jalan tidak dikira gagal', async () => {
  const id = await lunasLaluBatal(); m.putusSetelahRefund = true
  expect(await bayar(naya, 'refund', id)).toEqual({ status: 'menunggu' }); m.tolakRefund = 412
  expect(await bayar(naya, 'refund', id)).toEqual({ status: 'selesai' }); expect(m.refund).toHaveLength(1)
})
test('pesanan lunas tanpa tagihan Midtrans: refund manual', async () => {
  const p = await nginep(naya, oyen, 18, 22); await ubahStatus(p.id, 'dikonfirmasi'); await u.sebagai(naya, (t) => t.query('select batalkan_pesanan($1, 100)', [p.id]))
  expect(await bayar(naya, 'refund', p.id)).toEqual({ status: 'manual' })
})
test('refund yang macet ikut dikirim saat kabar diulang', async () => {
  const id = await siapBayar(), o = await order(); await batalkan(naya, id); m.ubah(o, 'settlement'); m.tolakRefund = 500
  expect(await layaniKabar(alat(), m.kabar(o))).toBe(500); m.tolakRefund = 0
  expect(await layaniKabar(alat(), m.kabar(o))).toBe(200); expect(await refund()).toBe('selesai'); expect(await kirimRefund(alat(), id)).toBe('selesai')
})
test('refund manual yang ternyata sudah dikembalikan Midtrans jadi selesai, supaya tidak ditransfer lagi', async () => {
  const id = await lunasLaluBatal(), o = await order(); m.tolakRefund = 412; await bayar(naya, 'refund', id); expect(await refund()).toBe('manual')
  m.ubah(o, 'refund'); expect(await layaniKabar(alat(), m.kabar(o))).toBe(200); expect(await refund()).toBe('selesai')
})

const token = async () => (await satu('select token from kunci_sapu')).token as string
test('sapu: refund dikirim walau aplikasinya sudah ditutup', async () => {
  await lunasLaluBatal(); expect(await sapu(alat(), await token())).toBe(200); expect(await refund()).toBe('selesai'); expect(m.refund).toHaveLength(1)
})
test('sapu: uang yang kabarnya tidak pernah sampai tetap ketemu', async () => {
  const id = await siapBayar(); m.ubah(await order(), 'settlement'); await sapu(alat(), await token()); expect(await status(id)).toBe('menunggu_bayar') // masih urusan aplikasi
  await u.db.query(`update pembayaran set dibuat_pada = now() - interval '5 minutes'`); await sapu(alat(), await token()); expect(await status(id)).toBe('dikonfirmasi')
})
test('sapu: satu yang gagal tidak menahan yang lain', async () => {
  const id = await siapBayar(); await u.db.query(`update pembayaran set dibuat_pada = now() - interval '5 minutes'`); m.ubah(await order(), 'settlement')
  await u.db.query('update tipe_kamar set jumlah = 9'); const p = await nginep(dimas, bubu, 18, 22); await layaniBayar(alat(dimas), { aksi: 'mulai', pesanan: p.id }, akun)
  await u.db.query(`update pembayaran set jumlah = 1, dibuat_pada = now() - interval '4 minutes' where pesanan_id = $1`, [p.id]); m.ubah((await satu('select order_id from pembayaran where pesanan_id = $1', [p.id])).order_id, 'settlement')
  expect(await sapu(alat(), await token())).toBe(200); expect(await status(id)).toBe('dikonfirmasi'); expect(await status(p.id)).toBe('menunggu_bayar')
})
test('sapu dengan token salah ditolak, dan tokennya tidak terbaca pelanggan', async () => {
  await lunasLaluBatal(); for (const t of ['', 'x', '00000000-0000-4000-8000-000000000001']) expect(await sapu(alat(), t)).toBe(403)
  expect(m.refund).toHaveLength(0); expect(await u.galat(u.sebagai(naya, (t) => t.query('select * from kunci_sapu')))).toMatch(/permission denied/)
})
