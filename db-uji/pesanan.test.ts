import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { HARI, arsipkan, batalkan, bruno, bubu, dimas, hapusAkun, jumlahPesanan, kamar, kinta, lewatkanTahanan, mandi, naya, nginep, oyen, paketAnjing, paketKucing, pesananSaya, satu, siapkanToko, slot15, slot9, u, ubahStatus, type Baris } from './pembantu'

beforeEach(siapkanToko)

test('4 malam dihitung server: 4 x 95.000', async () => expect((await nginep(naya, oyen, 18, 22)).total).toBe(380_000))
test('ketuk dua kali mengembalikan pesanan yang sama', async () => {
  const p = await nginep(naya, oyen, 18, 22), q = await nginep(naya, oyen, 18, 22)
  expect(q.id).toBe(p.id)
  const r = await mandi(naya, kinta, paketAnjing, slot9), s = await mandi(naya, kinta, paketAnjing, slot9)
  expect(s.id).toBe(r.id)
  expect(await jumlahPesanan()).toBe(2)
})
test('malam yang tabrakan ditolak', async () => { await nginep(naya, oyen, 18, 22); expect(await u.galat(nginep(dimas, bubu, 21, 23))).toBe('KAMAR_PENUH') })
test('boleh masuk di hari tamu lain pulang', async () => { await nginep(naya, oyen, 18, 22); expect(await u.galat(nginep(dimas, bubu, 22, 23))).toBe('LOLOS') })
test('anabul sama, tanggal tabrakan', async () => { await nginep(naya, oyen, 18, 22); expect(await u.galat(nginep(naya, oyen, 19, 20))).toBe('HEWAN_SUDAH_ADA_JADWAL') })
test('lewat 15 menit: tempat terbuka lagi dan tampil kedaluwarsa', async () => {
  const p = await nginep(naya, oyen, 18, 22)
  expect((await pesananSaya(naya))[0].status_tampil).toBe('menunggu_bayar')
  await lewatkanTahanan(p.id)
  expect(await u.galat(nginep(dimas, bubu, 18, 19))).toBe('LOLOS')
  expect((await pesananSaya(naya))[0]).toMatchObject({ status_tampil: 'kedaluwarsa', sisa_detik: 0 })
})
test('pesanan baru punya sisa waktu, dan hanya terlihat pemiliknya', async () => {
  await nginep(naya, oyen, 18, 22)
  const [p] = await pesananSaya(naya)
  expect(p.sisa_detik).toBeGreaterThan(890); expect(p.sisa_detik).toBeLessThanOrEqual(900)
  expect(p).toMatchObject({ jenis: 'penitipan', nama_hewan: 'Oyen', nama_item: 'Dekat jendela' })
  expect(await pesananSaya(dimas)).toEqual([])
})
test('vaksin habis sebelum pulang', async () => {
  await u.db.query(`update vaksin set berlaku_sampai = ${HARI} + 21 where hewan_id = $1 and jenis = 'rabies'`, [oyen])
  expect(await u.galat(nginep(naya, oyen, 18, 22))).toBe('VAKSIN_KURANG')
  expect(await u.galat(nginep(naya, oyen, 18, 21))).toBe('LOLOS')
})
test('hari kemarin WIB ditolak, hari ini WIB boleh', async () => {
  expect(await u.galat(nginep(naya, oyen, -1, 2))).toBe('TANGGAL_TIDAK_BISA')
  expect(await u.galat(nginep(naya, oyen, 0, 2))).toBe('LOLOS')
})
test('pulang harus setelah masuk', async () => expect(await u.galat(nginep(naya, oyen, 5, 5))).toBe('TANGGAL_TIDAK_BISA'))
test('31 malam ditolak, 30 boleh', async () => {
  expect(await u.galat(nginep(naya, oyen, 1, 32))).toBe('TERLALU_LAMA')
  expect(await u.galat(nginep(naya, oyen, 1, 31))).toBe('LOLOS')
})
test('91 hari ke depan ditolak', async () => expect(await u.galat(nginep(naya, oyen, 91, 92))).toBe('TANGGAL_TIDAK_BISA'))
test('pakai anabul orang lain', async () => {
  expect(await u.galat(nginep(dimas, oyen, 18, 19))).toBe('HEWAN_TIDAK_ADA')
  expect(await u.galat(mandi(dimas, kinta, paketAnjing, slot9))).toBe('HEWAN_TIDAK_ADA')
})
test('anjing tidak bisa masuk kamar kucing', async () => expect(await u.galat(nginep(naya, kinta, 18, 19))).toBe('KAMAR_TIDAK_COCOK'))
test('daftar paket ikut jenis, berat, dan bulu', async () => {
  const daftar = (uid: string, h: string) => u.sebagai(uid, (t) => t.query<Baris>('select nama from daftar_paket($1)', [h])).then((r) => r.rows.map((x) => x.nama).sort())
  expect(await daftar(naya, kinta)).toEqual(['Mandi'])
  expect(await daftar(dimas, bruno)).toEqual(['Cukur', 'Mandi'])
  await u.db.query('update hewan set berat_kg = 15 where id = $1', [kinta])
  expect(await daftar(naya, kinta)).toEqual(['Mandi besar'])
  expect(await daftar(dimas, kinta)).toEqual([])
})
test('paket kucing untuk anjing ditolak', async () => expect(await u.galat(mandi(naya, kinta, paketKucing, slot9))).toBe('PAKET_TIDAK_COCOK'))
test('slot penuh, dan slot yang sudah lewat', async () => {
  await mandi(naya, kinta, paketAnjing, slot9)
  expect(await u.galat(mandi(dimas, bruno, paketAnjing, slot9))).toBe('SLOT_PENUH')
  await u.db.query(`update slot_grooming set mulai = now() - interval '1 minute' where id = $1`, [slot15])
  expect(await u.galat(mandi(dimas, bruno, paketAnjing, slot15))).toBe('TANGGAL_TIDAK_BISA')
})
test('grooming saat nginep boleh', async () => { await nginep(naya, oyen, 14, 17); expect(await u.galat(mandi(naya, oyen, paketKucing, slot15))).toBe('LOLOS') })
test('ketersediaan berkurang setelah dipesan', async () => {
  await nginep(naya, oyen, 18, 20); await mandi(naya, kinta, paketAnjing, slot9)
  const k = await u.sebagai(dimas, (t) => t.query<Baris>(`select sisa from ketersediaan_kamar($1, ${HARI} + 17, ${HARI} + 21)`, [kamar]))
  expect(k.rows.map((r) => r.sisa)).toEqual([1, 0, 0, 1])
  const s = await u.sebagai(dimas, (t) => t.query<Baris>(`select slot_id, sisa from ketersediaan_slot((select lokasi_id from slot_grooming where id = $1), ${HARI} + 7, ${HARI} + 15)`, [slot9]))
  expect(s.rows).toEqual([{ slot_id: slot9, sisa: 0 }, { slot_id: slot15, sisa: 1 }])
})
test('insert pesanan langsung ditolak', async () => expect(await u.galat(u.sebagai(naya, (t) => t.query('insert into pesanan (total) values (1)')))).toMatch(/permission denied/))
test('batal sebelum bayar membuka tempat', async () => {
  const p = await nginep(naya, oyen, 18, 22)
  expect(await u.galat(batalkan(dimas, p.id))).toBe('TIDAK_BISA_BATAL')
  await batalkan(naya, p.id)
  expect(await u.galat(nginep(dimas, bubu, 18, 22))).toBe('LOLOS')
})
test('pesanan lunas tidak bisa dibatalkan lewat sini', async () => {
  const p = await nginep(naya, oyen, 18, 22); await ubahStatus(p.id, 'dikonfirmasi')
  expect(await u.galat(batalkan(naya, p.id))).toBe('TIDAK_BISA_BATAL')
})
test('anabul dan akun dengan pesanan jalan tidak bisa dihapus', async () => {
  const p = await nginep(naya, oyen, 18, 22)
  expect(await u.galat(arsipkan(naya, oyen))).toBe('MASIH_ADA_PESANAN')
  expect(await u.galat(hapusAkun(naya))).toBe('MASIH_ADA_PESANAN')
  await lewatkanTahanan(p.id)
  expect(await u.galat(arsipkan(naya, oyen))).toBe('LOLOS')
  expect(await u.galat(nginep(naya, oyen, 30, 31))).toBe('HEWAN_TIDAK_ADA')
  expect(await u.galat(arsipkan(naya, bubu))).toBe('HEWAN_TIDAK_ADA')
})
test('hapus akun: anabul hilang, pesanan lama tetap ada tanpa pemilik', async () => {
  const p = await nginep(naya, oyen, 18, 22); await ubahStatus(p.id, 'selesai'); await hapusAkun(naya)
  expect(await satu('select p.pelanggan_id, d.hewan_id, d.nama_hewan from pesanan p join pesanan_penitipan d on d.pesanan_id = p.id where p.id = $1', [p.id]))
    .toEqual({ pelanggan_id: null, hewan_id: null, nama_hewan: 'Oyen' })
  expect((await satu('select count(*)::int n from auth.users')).n).toBe(1)
})
test('status tercatat di riwayat', async () => {
  const p = await nginep(naya, oyen, 18, 22); await batalkan(naya, p.id)
  expect((await u.db.query<Baris>('select status, oleh from riwayat_status where pesanan_id = $1 order by id', [p.id])).rows).toEqual([{ status: 'menunggu_bayar', oleh: naya }, { status: 'batal', oleh: naya }])
})
test('data contoh bisa dipasang dan dipakai', async () => {
  await u.db.exec(readFileSync(new URL('../supabase/seed.sql', import.meta.url), 'utf8'))
  expect((await satu(`select count(*)::int n, min(to_char(mulai at time zone 'Asia/Jakarta', 'HH24.MI')) jam from slot_grooming where kapasitas = 2 and mulai >= (${HARI} + 1)::timestamp at time zone 'Asia/Jakarta'`))).toEqual({ n: 90 * 6, jam: '09.00' })
  const besar = (await satu(`select id from tipe_kamar where nama = 'Kamar besar'`)).id
  expect((await nginep(naya, kinta, 1, 3, besar)).total).toBe(220_000)
})
test('paling banyak 3 tahanan per akun, dan mengulang yang sama tetap boleh', async () => {
  await u.db.query('update tipe_kamar set jumlah = 9')
  const p = await nginep(naya, oyen, 1, 2); await nginep(naya, oyen, 3, 4); await nginep(naya, oyen, 5, 6)
  expect(await u.galat(nginep(naya, oyen, 7, 8))).toBe('TERLALU_BANYAK_TAHAN')
  expect(await u.galat(mandi(naya, kinta, paketAnjing, slot9))).toBe('TERLALU_BANYAK_TAHAN')
  expect((await nginep(naya, oyen, 1, 2)).id).toBe(p.id)
  expect(await u.galat(nginep(dimas, bubu, 7, 8))).toBe('LOLOS')
  await ubahStatus(p.id, 'dikonfirmasi'); expect(await u.galat(nginep(naya, oyen, 7, 8))).toBe('LOLOS') // yang lunas tidak dihitung
  await lewatkanTahanan((await satu(`select id from pesanan where status = 'menunggu_bayar' and pelanggan_id = $1 limit 1`, [naya])).id)
  expect(await u.galat(mandi(naya, kinta, paketAnjing, slot9))).toBe('LOLOS') // yang kedaluwarsa juga tidak
})
test('memesan ulang yang sama memakai pesan terbaru, pesan kosong tidak menghapus', async () => {
  const pesan = (c: string | null) => u.sebagai(naya, (t) => t.query(`select * from buat_pesanan_penitipan($1, $2, ${HARI} + 18, ${HARI} + 20, $3)`, [oyen, kamar, c]))
  const cuci = (c: string | null) => u.sebagai(naya, (t) => t.query('select * from buat_pesanan_grooming($1, $2, $3, $4)', [kinta, paketAnjing, slot9, c]))
  await pesan(null); await pesan('Obat jam 8'); await pesan(''); await cuci('lama'); await cuci('Kupingnya luka')
  expect((await pesananSaya(naya)).map((p) => p.catatan).sort()).toEqual(['Kupingnya luka', 'Obat jam 8'])
})
