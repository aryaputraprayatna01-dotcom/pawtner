import { beforeEach, expect, test } from 'vitest'
import { bruno, bubu, dimas, HARI, hapusAkun, kamar, kinta, mandi, naya, nginep, oyen, paketAnjing, pesananSaya, satu, siapkanToko, slot15, slot9, u, ubahStatus, type Baris } from './pembantu'

beforeEach(siapkanToko)

const hitung = (uid: string, id: string) => u.sebagai(uid, (t) => t.query<Baris>('select * from hitung_refund($1)', [id])).then((r) => r.rows[0])
const batal = (uid: string, id: string, persen: number) => u.sebagai(uid, (t) => t.query<Baris>('select batalkan_pesanan($1, $2) jumlah', [id, persen])).then((r) => r.rows[0].jumlah)
const gantiJam = (uid: string, id: string, slot: string) => u.sebagai(uid, (t) => t.query<Baris>('select * from ganti_jadwal($1, $2, null)', [id, slot])).then((r) => r.rows[0])
const gantiTanggal = (uid: string, id: string, masuk: number) => u.sebagai(uid, (t) => t.query<Baris>(`select * from ganti_jadwal($1, null, ${HARI} + $2::int)`, [id, masuk])).then((r) => r.rows[0])
const tutupRefund = (id: string, s: string) => u.sebagaiServer((t) => t.query('select selesaikan_refund($1, $2)', [id, s]))
const status = async (id: string) => (await satu('select status from pesanan where id = $1', [id])).status
const mulaiDalam = (slot: string, lama: string) => u.db.query('update slot_grooming set mulai = now() + $2::interval where id = $1', [slot, lama])
async function lunasMandi() { const p = await mandi(naya, kinta, paketAnjing, slot9); await ubahStatus(p.id, 'dikonfirmasi'); return p.id as string }
async function lunasNginep(masuk = 18, pulang = 22) { const p = await nginep(naya, oyen, masuk, pulang); await ubahStatus(p.id, 'dikonfirmasi'); return p.id as string }

test('refund grooming: 100% di atas 24 jam, 50% di atas 6 jam, sisanya 0', async () => {
  const id = await lunasMandi()
  for (const [lama, persen, jumlah] of [['25 hours', 100, 110_000], ['7 hours', 50, 55_000], ['5 hours', 0, 0], ['-1 hours', 0, 0]] as const) {
    await mulaiDalam(slot9, lama); expect(await hitung(naya, id)).toEqual({ persen, jumlah })
  }
})
test('tepat 24 jam sebelumnya dihitung 50%', async () => {
  const id = await lunasMandi()
  const r = await u.db.transaction(async (t) => { // satu transaksi, jadi now() sama persis
    await t.query(`update slot_grooming set mulai = now() + interval '24 hours' where id = $1`, [slot9])
    await t.query(`select set_config('request.jwt.claim.sub', $1, true)`, [naya])
    return (await t.query<Baris>('select * from hitung_refund($1)', [id])).rows[0]
  })
  expect(r.persen).toBe(50)
})
test('refund nginep dihitung dari tengah malam hari masuk', async () => {
  const id = await lunasNginep()
  for (const [hari, persen, jumlah] of [[4, 100, 380_000], [2, 50, 190_000], [1, 0, 0]] as const) {
    await u.db.query(`update pesanan_penitipan set masuk = ${HARI} + $2::int where pesanan_id = $1`, [id, hari]); expect(await hitung(naya, id)).toEqual({ persen, jumlah })
  }
})
test('setengah dari total ganjil dibulatkan ke atas', async () => {
  const id = await lunasMandi(); await u.db.query('update pesanan set total = 95001 where id = $1', [id]); await mulaiDalam(slot9, '7 hours')
  expect((await hitung(naya, id)).jumlah).toBe(47_501)
})
test('batal: tempat terbuka, refund tercatat sekali', async () => {
  const id = await lunasNginep()
  expect(await batal(naya, id, 100)).toBe(380_000)
  expect(await u.galat(batal(naya, id, 100))).toBe('TIDAK_BISA_BATAL')
  expect((await u.db.query('select persen, jumlah, status from refund')).rows).toEqual([{ persen: 100, jumlah: 380_000, status: 'manual' }])
  expect(await u.galat(nginep(dimas, bubu, 18, 22))).toBe('LOLOS')
  expect((await pesananSaya(naya))[0]).toMatchObject({ status_tampil: 'batal', bayar_status: null, refund_jumlah: 380_000, refund_status: 'manual' })
})
test('persennya keburu berubah: tidak ada yang batal', async () => {
  const id = await lunasMandi(); await mulaiDalam(slot9, '7 hours')
  expect(await u.galat(batal(naya, id, 100))).toBe('PERSEN_BERUBAH'); expect(await status(id)).toBe('dikonfirmasi')
})
test('batal 0% tidak membuat refund', async () => {
  const id = await lunasMandi(); await mulaiDalam(slot9, '1 hour')
  expect(await batal(naya, id, 0)).toBe(0); expect(await status(id)).toBe('batal')
  expect((await satu('select count(*)::int n from refund')).n).toBe(0)
})
test('yang tidak bisa dibatalkan: belum bayar, sedang jalan, punya orang', async () => {
  const id = await lunasNginep()
  expect(await u.galat(batal(dimas, id, 100))).toBe('TIDAK_BISA_BATAL'); expect(await u.galat(hitung(dimas, id))).toBe('TIDAK_BISA_BATAL')
  for (const s of ['berjalan', 'menunggu_bayar', 'selesai']) { await ubahStatus(id, s); expect(await u.galat(batal(naya, id, 100))).toBe('TIDAK_BISA_BATAL') }
})
test('ganti jam: total tetap, cuma sekali, slot lama terbuka', async () => {
  const id = await lunasMandi()
  expect(await gantiJam(naya, id, slot15)).toMatchObject({ id, total: 110_000, status: 'dikonfirmasi', sudah_ganti: true })
  expect(await u.galat(mandi(dimas, bruno, paketAnjing, slot9))).toBe('LOLOS')
  expect(await u.galat(gantiJam(naya, id, slot9))).toBe('SUDAH_PERNAH_GANTI')
})
test('ganti tanggal: lama nginep tetap, boleh tumpang tindih dengan jadwalnya sendiri', async () => {
  const id = await lunasNginep(); await gantiTanggal(naya, id, 20)
  expect(await satu(`select masuk - ${HARI} as masuk, pulang - ${HARI} as pulang from pesanan_penitipan where pesanan_id = $1`, [id])).toEqual({ masuk: 20, pulang: 24 })
})
test('ganti jadwal ke tempat penuh atau waktu yang tidak sah ditolak', async () => {
  const id = await lunasNginep(); await nginep(dimas, bubu, 30, 32)
  expect(await u.galat(gantiTanggal(naya, id, 29))).toBe('KAMAR_PENUH')
  for (const h of [-1, 91, 18]) expect(await u.galat(gantiTanggal(naya, id, h))).toBe('TANGGAL_TIDAK_BISA')
  expect(await u.galat(u.sebagai(naya, (t) => t.query('select ganti_jadwal($1, null, null)', [id])))).toBe('TANGGAL_TIDAK_BISA')
  const m = await lunasMandi(); await mandi(dimas, bruno, paketAnjing, slot15)
  expect(await u.galat(gantiJam(naya, m, slot15))).toBe('SLOT_PENUH'); expect(await u.galat(gantiJam(naya, m, slot9))).toBe('TANGGAL_TIDAK_BISA')
  expect(await u.galat(gantiJam(naya, m, kamar))).toBe('TANGGAL_TIDAK_BISA')
  expect((await satu('select bool_or(sudah_ganti) ada from pesanan')).ada).toBe(false) // yang ditolak tidak memakai jatah
})
test('ganti jadwal: jadwal anabul bentrok dan vaksin habis', async () => {
  await u.db.query('update tipe_kamar set jumlah = 9')
  const id = await lunasNginep(); await nginep(naya, oyen, 40, 42)
  expect(await u.galat(gantiTanggal(naya, id, 39))).toBe('HEWAN_SUDAH_ADA_JADWAL')
  await u.db.query(`update vaksin set berlaku_sampai = ${HARI} + 50 where hewan_id = $1 and jenis = 'rabies'`, [oyen])
  expect(await u.galat(gantiTanggal(naya, id, 47))).toBe('VAKSIN_KURANG'); expect(await u.galat(gantiTanggal(naya, id, 46))).toBe('LOLOS')
})
test('ganti jadwal kurang dari 24 jam, belum bayar, atau punya orang', async () => {
  const id = await lunasMandi()
  expect(await u.galat(gantiJam(dimas, id, slot15))).toBe('TIDAK_BISA_GANTI')
  await ubahStatus(id, 'menunggu_bayar'); expect(await u.galat(gantiJam(naya, id, slot15))).toBe('TIDAK_BISA_GANTI'); await ubahStatus(id, 'dikonfirmasi')
  await mulaiDalam(slot9, '23 hours'); expect(await u.galat(gantiJam(naya, id, slot15))).toBe('TERLALU_MEPET')
})
test('ganti jadwal tidak menaikkan hak refund', async () => {
  const id = await lunasNginep(); await u.db.query(`update pesanan_penitipan set masuk = ${HARI} + 2, pulang = ${HARI} + 4 where pesanan_id = $1`, [id])
  expect((await hitung(naya, id)).persen).toBe(50); await gantiTanggal(naya, id, 60)
  expect(await hitung(naya, id)).toEqual({ persen: 50, jumlah: 190_000 })
})
test('status refund tidak mundur', async () => {
  const id = await lunasNginep(); await batal(naya, id, 100); const r = async () => (await satu('select status from refund')).status
  expect(await u.galat(tutupRefund(id, 'ngawur'))).toMatch(/refund_status_check/)
  await tutupRefund(id, 'manual'); expect(await r()).toBe('manual')
  await tutupRefund(id, 'selesai'); expect(await r()).toBe('selesai'); await tutupRefund(id, 'manual'); expect(await r()).toBe('selesai')
  expect(await u.galat(u.sebagai(naya, (t) => t.query(`select selesaikan_refund($1, 'selesai')`, [id])))).toMatch(/permission denied/)
})
test('akun tidak bisa dihapus selagi uangnya belum balik', async () => {
  const id = await lunasNginep(); await batal(naya, id, 100)
  expect(await u.galat(u.sebagai(naya, (t) => t.query('select cek_hapus_akun()')))).toBe('MASIH_ADA_REFUND') // dipanggil aplikasi sebelum menghapus foto
  expect(await u.galat(hapusAkun(naya))).toBe('MASIH_ADA_REFUND'); await tutupRefund(id, 'manual'); expect(await u.galat(hapusAkun(naya))).toBe('MASIH_ADA_REFUND')
  await tutupRefund(id, 'selesai'); expect(await u.galat(hapusAkun(naya))).toBe('LOLOS')
})
