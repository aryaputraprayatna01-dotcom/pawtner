import { beforeEach, expect, test } from 'vitest'
import { batalkan, bubu, dimas, HARI, kinta, lewatkanTahanan, mandi, naya, nginep, bruno, oyen, paketAnjing, satu, siapkanToko, slot9, u, ubahStatus, arsipkan, hapusAkun, type Baris } from './pembantu'

beforeEach(siapkanToko)

const mulai = (uid: string, id: string) => u.sebagai(uid, (t) => t.query<Baris>('select * from mulai_bayar($1)', [id])).then((r) => r.rows[0])
const kabar = (order: string, hasil = 'lunas', jumlah = 380_000) =>
  u.sebagaiServer((t) => t.query<Baris>('select terapkan_pembayaran($1, $2, $3, $4, $5) hasil', [order, hasil, jumlah, 'qris', 'trx-1'])).then((r) => r.rows[0].hasil)
const status = async (id: string) => (await satu('select status from pesanan where id = $1', [id])).status
const refund = (id: string) => satu('select persen, jumlah, status from refund where pesanan_id = $1', [id])
/** Oyen nginep H+18 sampai H+22, sudah ada tagihannya. */
async function siapBayar() { const p = await nginep(naya, oyen, 18, 22); return { id: p.id as string, order: (await mulai(naya, p.id)).order_id as string } }

test('mulai_bayar dua kali mengembalikan tagihan yang sama', async () => {
  const p = await nginep(naya, oyen, 18, 22), a = await mulai(naya, p.id), b = await mulai(naya, p.id)
  expect(b.order_id).toBe(a.order_id); expect(a).toMatchObject({ jumlah: 380_000, halaman: null })
  expect(a.detik).toBeGreaterThan(890); expect(a.detik).toBeLessThanOrEqual(900)
})
test('halaman bayar disimpan sekali, lalu dipakai lagi', async () => {
  const { id, order } = await siapBayar()
  for (const h of ['https://uji/1', 'https://uji/2']) await u.sebagaiServer((t) => t.query('select simpan_halaman_bayar($1, $2)', [order, h]))
  expect((await mulai(naya, id)).halaman).toBe('https://uji/1')
})
test('tidak bisa mulai bayar: waktu hampir habis, punya orang, sudah batal, sudah lunas', async () => {
  const { id, order } = await siapBayar()
  expect(await u.galat(mulai(dimas, id))).toBe('ORDER_TIDAK_ADA')
  await u.db.query(`update pesanan set ditahan_sampai = now() + interval '50 seconds' where id = $1`, [id])
  expect(await u.galat(mulai(naya, id))).toBe('TAHANAN_HABIS')
  await kabar(order); expect(await u.galat(mulai(naya, id))).toBe('SUDAH_DIBAYAR')
  await ubahStatus(id, 'batal'); expect(await u.galat(mulai(naya, id))).toBe('TAHANAN_HABIS')
})
test('lunas tepat waktu', async () => {
  const { id, order } = await siapBayar()
  expect(await kabar(order)).toBe('dikonfirmasi'); expect(await status(id)).toBe('dikonfirmasi')
  expect(await satu('select status, metode, transaksi_id, dibayar_pada is not null as ada from pembayaran')).toEqual({ status: 'lunas', metode: 'qris', transaksi_id: 'trx-1', ada: true })
  await lewatkanTahanan(id); expect(await u.galat(nginep(dimas, bubu, 18, 19))).toBe('KAMAR_PENUH') // tempatnya tetap miliknya
})
test('kabar yang sama dua kali, dan kabar gagal yang datang belakangan', async () => {
  const { id, order } = await siapBayar(); await kabar(order)
  expect(await kabar(order)).toBe('diabaikan'); expect(await kabar(order, 'gagal')).toBe('diabaikan')
  expect(await status(id)).toBe('dikonfirmasi')
  expect((await satu('select count(*)::int n from riwayat_status where pesanan_id = $1', [id])).n).toBe(2)
})
test('gagal lalu lunas: tetap jadi', async () => {
  const { id, order } = await siapBayar()
  expect(await kabar(order, 'gagal')).toBe('diabaikan'); expect(await status(id)).toBe('menunggu_bayar')
  expect(await kabar(order)).toBe('dikonfirmasi')
})
test('jumlah beda Rp1, hasil ngawur, atau tagihan tidak dikenal ditolak', async () => {
  const { id, order } = await siapBayar()
  expect(await u.galat(kabar(order, 'lunas', 379_999))).toBe('JUMLAH_BEDA')
  expect(await u.galat(kabar(order, 'mungkin'))).toBe('HASIL_TIDAK_DIKENAL')
  expect(await u.galat(kabar('PWT-palsu'))).toBe('ORDER_TIDAK_ADA')
  expect(await status(id)).toBe('menunggu_bayar')
})
test('telat, kamar masih ada: tetap jadi', async () => {
  const { id, order } = await siapBayar(); await lewatkanTahanan(id)
  expect(await kabar(order)).toBe('dikonfirmasi')
})
test('telat, kamar sudah diambil: uang balik penuh', async () => {
  const { id, order } = await siapBayar(); await lewatkanTahanan(id); await nginep(dimas, bubu, 21, 23)
  expect(await kabar(order)).toBe('direfund'); expect(await status(id)).toBe('batal')
  expect(await refund(id)).toEqual({ persen: 100, jumlah: 380_000, status: 'manual' })
  expect(await kabar(order)).toBe('diabaikan')
})
test('telat, jam mandinya sudah diambil: uang balik', async () => {
  const p = await mandi(naya, kinta, paketAnjing, slot9), { order_id } = await mulai(naya, p.id)
  await lewatkanTahanan(p.id); await mandi(dimas, bruno, paketAnjing, slot9)
  expect(await kabar(order_id, 'lunas', 110_000)).toBe('direfund')
})
test('telat, anabulnya sudah punya jadwal lain: uang balik', async () => {
  await u.db.query('update tipe_kamar set jumlah = 9')
  const { id, order } = await siapBayar(); await lewatkanTahanan(id); await nginep(naya, oyen, 20, 21)
  expect(await kabar(order)).toBe('direfund')
})
test('telat, tanggalnya sudah lewat atau anabulnya sudah dihapus: uang balik', async () => {
  const a = await siapBayar(); await lewatkanTahanan(a.id)
  await u.db.query(`update pesanan_penitipan set masuk = ${HARI} - 1 where pesanan_id = $1`, [a.id])
  expect(await kabar(a.order)).toBe('direfund')
  const b = await siapBayar(); await lewatkanTahanan(b.id); await arsipkan(naya, oyen)
  expect(await kabar(b.order)).toBe('direfund')
})
test('sudah dibatalkan lalu dibayar: uang balik walau kamarnya kosong', async () => {
  const { id, order } = await siapBayar(); await batalkan(naya, id)
  expect(await kabar(order)).toBe('direfund'); expect((await refund(id)).persen).toBe(100)
})
test('akun tidak bisa dihapus selagi uangnya masih mungkin masuk', async () => {
  const a = await siapBayar(); await lewatkanTahanan(a.id)
  expect(await u.galat(hapusAkun(naya))).toBe('MASIH_CEK_BAYAR')
  await u.db.query(`update pembayaran set status = 'gagal'`); expect(await u.galat(hapusAkun(naya))).toBe('MASIH_CEK_BAYAR')
  await u.db.query(`update pembayaran set dibuat_pada = now() - interval '2 hours'`); expect(await u.galat(hapusAkun(naya))).toBe('LOLOS')
})
test('akunnya dihapus lalu uangnya masuk: tetap tercatat harus balik', async () => {
  const { id, order } = await siapBayar(); await lewatkanTahanan(id); await u.db.query(`update pembayaran set dibuat_pada = now() - interval '2 hours'`); await hapusAkun(naya)
  expect(await kabar(order)).toBe('direfund'); expect((await refund(id)).jumlah).toBe(380_000)
})
test('pelanggan tidak bisa melunasi sendiri, dan cuma melihat miliknya', async () => {
  const { order } = await siapBayar()
  const coba = (uid: string, sql: string, p: unknown[] = []) => u.sebagai(uid, (t) => t.query<Baris>(sql, p))
  expect(await u.galat(coba(naya, `select terapkan_pembayaran($1, 'lunas', 380000, 'x', 'x')`, [order]))).toMatch(/permission denied/)
  expect(await u.galat(coba(naya, `select simpan_halaman_bayar($1, 'https://palsu')`, [order]))).toMatch(/permission denied/)
  expect(await u.galat(coba(naya, `update pembayaran set status = 'lunas'`))).toMatch(/permission denied/)
  expect(await u.galat(coba(naya, 'select halaman from pembayaran'))).toMatch(/permission denied/)
  expect(await u.galat(coba(naya, 'insert into refund (jumlah) values (1)'))).toMatch(/permission denied/)
  expect((await coba(naya, 'select status from pembayaran')).rows).toEqual([{ status: 'menunggu' }])
  expect((await coba(dimas, 'select status from pembayaran')).rows).toEqual([])
})
