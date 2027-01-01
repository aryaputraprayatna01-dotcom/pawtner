import { beforeEach, expect, test } from 'vitest'
import { bacaMode, balikKe, layaniBayar, layaniKabar, sapu, type Alat } from '../supabase/functions/_bersama/alur.ts'
import { bacaHasil, bacaJumlah, tandaSah } from '../supabase/functions/_bersama/duitku.ts'
import { DuitkuPalsu } from './duitku-palsu'
import { batalkan, bubu, dimas, lewatkanTahanan, naya, nginep, oyen, pesananSaya, satu, siapkanToko, u, type Baris } from './pembantu'

let d: DuitkuPalsu
const alat = (uid?: string, asli = false): Alat => {
  const rpc = async (f: 'sebagai' | 'sebagaiServer', nama: string, args: Record<string, unknown>) => {
    const sql = `select * from ${nama}(${Object.keys(args).map((k, i) => `${k} => $${i + 1}`).join(', ')})`
    const jalan = (t: { query: <T>(s: string, p: unknown[]) => Promise<{ rows: T[] }> }) => t.query<Baris>(sql, Object.values(args))
    return ((f === 'sebagai' ? await u.sebagai(uid!, jalan as never) : await u.sebagaiServer(jalan as never)) as { rows: Baris[] }).rows
  }
  const TUNGGAL = ['terapkan_pembayaran', 'boleh_cek']
  return {
    merchant: d.merchant, kunci: d.kunci, asli, alamatKabar: 'https://uji/kabar', ambil: d.ambil,
    server: async (n, a) => { const r = await rpc('sebagaiServer', n, a); return TUNGGAL.includes(n) ? r[0][n] : r },
    pelanggan: (n, a) => rpc('sebagai', n, a),
  }
}
const akun = { nama: 'Naya Putri Kusumawardhani', email: 'naya@contoh.id' }
const bayar = (uid: string, aksi: string, pesanan: string) => layaniBayar(alat(uid), { aksi, pesanan, kembali: 'pawtner://pesanan/1' }, akun)
const status = async (id: string) => (await satu('select status from pesanan where id = $1', [id])).status
const order = async () => (await satu('select order_id from pembayaran')).order_id as string
const tanya = () => d.panggilan.filter((x) => x.includes('transactionStatus')).length
const bukaPintu = () => u.db.query(`update pembayaran set dicek_pada = dicek_pada - interval '20 minutes'`)
beforeEach(async () => { await siapkanToko(); d = new DuitkuPalsu() })
async function siapBayar() { const p = await nginep(naya, oyen, 18, 22); await bayar(naya, 'mulai', p.id); return p.id as string }

test('tanda tangan kabar menutup semua isinya', async () => {
  const k = d.kabar('PWT-1', { amount: '380000', resultCode: '00' })
  expect(await tandaSah(k, d.merchant, d.kunci)).toBe(true); expect(await tandaSah(k, d.merchant, 'lain')).toBe(false); expect(await tandaSah(k, 'DLAIN', d.kunci)).toBe(false)
  for (const beda of [{ amount: '1' }, { resultCode: '01' }, { merchantOrderId: 'PWT-2' }, { reference: 'x' }, { signature: '' }, { signature: undefined }]) expect(await tandaSah({ ...k, ...beda } as typeof k, d.merchant, d.kunci)).toBe(false)
  const { publisherOrderId, ...tanpa } = d.kabar('PWT-1', { publisherOrderId: '' }); expect(publisherOrderId).toBe(''); expect(await tandaSah(tanpa as typeof k, d.merchant, d.kunci)).toBe(true)
})
test('kode status dan jumlah', () => {
  expect(['00', '01', '02', 'x'].map(bacaHasil)).toEqual(['lunas', 'tunggu', 'gagal', 'tunggu'])
  expect(['380000', '380000.00', '380000.50', '', '-5'].map(bacaJumlah)).toEqual([380_000, 380_000, null, null, null])
})
test('balik ke aplikasi: hanya ke alamat Pawtner', () => {
  const ke = (v: string, asli = false) => balikKe(new URL(`https://uji/kabar?ke=${encodeURIComponent(v)}&resultCode=00`), asli)
  for (const v of ['pawtner://pesanan/1', 'exp://172.20.10.4:8081/--/pesanan/1', 'http://localhost:8081/pesanan/1']) expect(ke(v)).toBe(v)
  for (const v of ['https://jahat.id', 'javascript:alert(1)', 'http://localhost.jahat.id/', '']) expect(ke(v)).toBeNull()
  expect(ke('pawtner://pesanan/1', true)).toBe('pawtner://pesanan/1')
  for (const v of ['exp://172.20.10.4:8081/--/pesanan/1', 'http://localhost:8081/pesanan/1']) expect(ke(v, true)).toBeNull() // cuma buat uji
})
test('mode uji dan asli memakai alamat Duitku yang beda, dan modenya wajib jelas', async () => {
  const p = await nginep(naya, oyen, 18, 22), tuju = (asli: boolean) => { const url: string[] = []; const a = { ...alat(naya, asli), ambil: (async (x: string) => { url.push(new URL(x).host); return Response.json({}, { status: 500 }) }) as unknown as typeof fetch }; return { a, url } }
  const uji = tuju(false), asli = tuju(true)
  for (const { a } of [uji, asli]) await layaniBayar(a, { aksi: 'mulai', pesanan: p.id }, akun)
  expect(uji.url).toEqual(['api-sandbox.duitku.com']); expect(asli.url).toEqual(['api-prod.duitku.com'])
  uji.url.length = 0; asli.url.length = 0; await layaniBayar(asli.a, { aksi: 'cek', pesanan: p.id }, akun); await bukaPintu(); await layaniBayar(uji.a, { aksi: 'cek', pesanan: p.id }, akun)
  expect(asli.url).toEqual(['passport.duitku.com']); expect(uji.url).toEqual(['sandbox.duitku.com'])
  expect([bacaMode('asli'), bacaMode(' uji ')]).toEqual([true, false]); for (const v of [undefined, '', 'produksi', 'sandbox']) expect(() => bacaMode(v)).toThrow('DUITKU_MODE harus uji atau asli')
})
test('mulai: tagihan sesuai pesanan, dua kali ketuk satu halaman', async () => {
  const p = await nginep(naya, oyen, 18, 22), a = await bayar(naya, 'mulai', p.id), b = await bayar(naya, 'mulai', p.id)
  expect(a.halaman).toMatch(/^http/); expect(b).toEqual(a); expect(d.panggilan).toHaveLength(1)
  expect(d.transaksi.get(await order())).toEqual({ jumlah: 380_000, kode: '01', kabar: 'https://uji/kabar', kembali: 'https://uji/kabar?ke=pawtner%3A%2F%2Fpesanan%2F1', menit: 14 })
})
test('tamu tidak punya email: Duitku tetap dikirimi alamat yang sah', async () => {
  const p = await nginep(naya, oyen, 18, 22), email: string[] = []
  const a = { ...alat(naya), ambil: (async (url: string, isi: RequestInit) => { email.push(JSON.parse(String(isi.body)).email); return d.ambil(url, isi) }) as typeof fetch }
  expect((await layaniBayar(a, { aksi: 'mulai', pesanan: p.id }, { nama: 'Tamu', email: '' })).halaman).toBeDefined(); expect(email).toEqual(['tamu@example.com'])
})
test('Duitku mati waktu mulai: galat biasa, lalu bisa diulang', async () => {
  const p = await nginep(naya, oyen, 18, 22); d.mati = true; expect(await bayar(naya, 'mulai', p.id)).toEqual({ galat: 'BAYAR_GANGGUAN' })
  d.mati = false; expect((await bayar(naya, 'mulai', p.id)).halaman).toBeDefined()
})
test('punya orang dan permintaan ngawur ditolak', async () => {
  const id = await siapBayar()
  for (const a of ['mulai', 'cek']) expect(await bayar(dimas, a, id)).toEqual({ galat: 'ORDER_TIDAK_ADA' })
  expect(await bayar(naya, 'refund', id)).toEqual({ galat: 'PERMINTAAN_SALAH' }); expect(await bayar(naya, 'cek', "' or 1=1")).toEqual({ galat: 'PERMINTAAN_SALAH' })
})
test('cek menemukan uang yang kabarnya belum datang', async () => {
  const id = await siapBayar(); d.ubah(await order(), '00'); expect(await bayar(naya, 'cek', id)).toEqual({ status: 'dikonfirmasi' }); expect(await status(id)).toBe('dikonfirmasi')
  await bukaPintu(); expect(await bayar(naya, 'cek', id)).toEqual({ status: 'lunas' }); expect(tanya()).toBe(1)
})
test('Duitku tidak ditanya beruntun', async () => {
  const id = await siapBayar(); for (let i = 0; i < 5; i++) expect(await bayar(naya, 'cek', id)).toEqual({ status: 'tunggu' })
  expect(tanya()).toBe(1); await bukaPintu(); await bayar(naya, 'cek', id); expect(tanya()).toBe(2)
})
test('kabar sah melunasi, dua kali tetap satu, tanpa bertanya balik', async () => {
  const id = await siapBayar(), o = await order(); d.ubah(o, '00')
  expect(await layaniKabar(alat(), d.kabar(o))).toBe(200); expect(await status(id)).toBe('dikonfirmasi'); expect(await layaniKabar(alat(), d.kabar(o))).toBe(200)
  expect(tanya()).toBe(0); expect(await satu('select metode, transaksi_id from pembayaran')).toEqual({ metode: 'SP', transaksi_id: `ref-${o}` })
})
test('kabar palsu, kosong, dan jumlah beda tidak mengubah apa pun', async () => {
  const id = await siapBayar(), o = await order()
  expect(await layaniKabar(alat(), { ...d.kabar(o), resultCode: '00' })).toBe(403); expect(await layaniKabar(alat(), {} as never)).toBe(403)
  expect(await layaniKabar(alat(), d.kabar(o, { resultCode: '00', amount: '1' }))).toBe(200); expect(await status(id)).toBe('menunggu_bayar')
  expect(await layaniKabar(alat(), d.kabar('PWT-asing', { resultCode: '00' }))).toBe(200)
})
test('kabar gagal: masih bisa bayar lagi', async () => {
  const id = await siapBayar(), o = await order(); expect(await layaniKabar(alat(), d.kabar(o, { resultCode: '01' }))).toBe(200); expect((await u.db.query('select status from pembayaran')).rows).toEqual([{ status: 'gagal' }]); expect(await status(id)).toBe('menunggu_bayar')
  d.ubah(o, '00'); expect(await layaniKabar(alat(), d.kabar(o))).toBe(200); expect(await status(id)).toBe('dikonfirmasi')
})
test('uang telat dan kamar diambil: batal, refund manual penuh', async () => {
  const id = await siapBayar(), o = await order(); await lewatkanTahanan(id); await nginep(dimas, bubu, 18, 22); d.ubah(o, '00')
  expect(await layaniKabar(alat(), d.kabar(o))).toBe(200)
  expect((await pesananSaya(naya))[0]).toMatchObject({ status_tampil: 'batal', refund_status: 'manual', refund_jumlah: 380_000, refund_tujuan: null })
})
test('tujuan refund: diisi pemiliknya, bisa dibetulkan, terkunci setelah selesai', async () => {
  const id = await siapBayar(), o = await order(); await batalkan(naya, id); d.ubah(o, '00'); await layaniKabar(alat(), d.kabar(o))
  const isi = (uid: string, t: string | null) => u.galat(u.sebagai(uid, (x) => x.query('select isi_tujuan_refund($1, $2)', [id, t])))
  expect(await isi(dimas, 'BCA 1234567890 Dimas')).toBe('REFUND_TIDAK_ADA'); for (const t of [null, '', '  BCA   ', 'x'.repeat(201)]) expect(await isi(naya, t)).toBe('TUJUAN_KURANG')
  expect(await isi(naya, ' BCA 1234567890 Naya ')).toBe('LOLOS'); expect((await pesananSaya(naya))[0].refund_tujuan).toBe('BCA 1234567890 Naya')
  await u.sebagaiServer((t) => t.query(`select selesaikan_refund($1, 'selesai')`, [id])); expect(await isi(naya, 'GoPay 0812000000')).toBe('REFUND_TIDAK_ADA')
})

const token = async () => (await satu('select token from kunci_sapu')).token as string
const tuakan = () => u.db.query(`update pembayaran set dibuat_pada = now() - interval '5 minutes'`)
test('sapu menemukan uang yang kabarnya hilang, tanpa bertanya beruntun', async () => {
  const id = await siapBayar(); await sapu(alat(), await token()); expect(tanya()).toBe(0) // masih urusan aplikasi
  await tuakan(); await sapu(alat(), await token()); await sapu(alat(), await token()); expect(tanya()).toBe(1)
  d.ubah(await order(), '00'); await bukaPintu(); expect(await sapu(alat(), await token())).toBe(200); expect(await status(id)).toBe('dikonfirmasi')
})
test('sapu: satu yang gagal tidak menahan yang lain', async () => {
  const id = await siapBayar(); d.ubah(await order(), '00'); await u.db.query('update tipe_kamar set jumlah = 9')
  const p = await nginep(dimas, bubu, 18, 22); await layaniBayar(alat(dimas), { aksi: 'mulai', pesanan: p.id }, akun); d.ubah((await satu('select order_id from pembayaran where pesanan_id = $1', [p.id])).order_id, '00')
  await u.db.query('update pembayaran set jumlah = 1 where pesanan_id = $1', [p.id]); await tuakan()
  expect(await sapu(alat(), await token())).toBe(200); expect(await status(id)).toBe('dikonfirmasi'); expect(await status(p.id)).toBe('menunggu_bayar')
})
test('sapu dengan token salah ditolak, dan tokennya tidak terbaca pelanggan', async () => {
  await siapBayar(); await tuakan(); for (const t of ['', 'x', '00000000-0000-4000-8000-000000000001']) expect(await sapu(alat(), t)).toBe(403)
  expect(tanya()).toBe(0); expect(await u.galat(u.sebagai(naya, (t) => t.query('select * from kunci_sapu')))).toMatch(/permission denied/)
  for (const f of [`boleh_cek('x')`, `ambil_sapuan('x')`]) expect(await u.galat(u.sebagai(naya, (t) => t.query(`select ${f}`)))).toMatch(/permission denied/)
})
