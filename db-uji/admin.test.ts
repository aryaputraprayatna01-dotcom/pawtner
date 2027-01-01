import { beforeEach, expect, test } from 'vitest'
import { bubu, dimas, HARI, kamar, kinta, mandi, naya, nginep, oyen, paketAnjing, paketKucing, satu, siapkanToko, slot9, slot15, u, ubahStatus, type Baris } from './pembantu'

let wulan: string, raka: string
const panggil = (uid: string, sql: string, p: unknown[] = []) => u.sebagai(uid, (t) => t.query<Baris>(sql, p)).then((r) => r.rows)
const admin = (sql: string, p: unknown[] = []) => panggil(wulan, sql, p)
const status = async (id: string) => (await satu('select status from pesanan where id = $1', [id])).status
const lunas = async (id: string) => {
  const o = (await panggil(naya, 'select * from mulai_bayar($1)', [id]))[0]
  await u.sebagaiServer((t) => t.query(`select terapkan_pembayaran($1, 'lunas', $2, 'SP', 'trx')`, [o.order_id, o.jumlah]))
  return id
}
const inapLunas = async (masuk = 18, pulang = 20) => lunas((await nginep(naya, oyen, masuk, pulang)).id)
const batal = (id: string, alasan = 'AC kamarnya rusak.') => admin('select admin_batalkan($1, $2)', [id, alasan])

beforeEach(async () => {
  await siapkanToko()
  wulan = await u.buatAkun('wulan@contoh.id', 'Wulan'); raka = await u.buatAkun('raka@contoh.id', 'Raka')
  await u.db.query(`update profil set peran = case id when $1 then 'admin' else 'petugas' end where id in ($1, $2)`, [wulan, raka])
})

test('pelanggan dan petugas ditolak di semua fungsi admin', async () => {
  const id = await inapLunas(), kosong = '00000000-0000-4000-8000-000000000000'
  const semua: [string, unknown[]][] = [
    [`select * from admin_pesanan(${HARI}, ${HARI} + 30)`, []], ['select admin_batalkan($1, $2)', [id, 'AC rusak berat']], ['select admin_pilih_petugas($1, $2)', [id, raka]], ['select * from admin_refund()', []],
    ['select admin_selesai_refund($1, $2, null)', [id, 'BCA 12345678']], ['select * from admin_vaksin()', []], [`select admin_nilai_vaksin($1, 'ditolak')`, [kosong]], ['select * from admin_petugas()', []],
    [`select admin_atur_peran('naya@contoh.id', 'admin')`, []], [`select * from admin_laporan(${HARI})`, []],
  ]
  for (const uid of [naya, raka]) for (const [sql, p] of semua) expect(await u.galat(panggil(uid, sql, p)), sql).toBe('BUKAN_ADMIN')
  expect(await status(id)).toBe('dikonfirmasi')
})
test('petugas dan pelanggan tidak bisa mengubah katalog, jam, libur, atau aturan refund', async () => {
  for (const uid of [naya, raka]) {
    for (const sql of ['update paket_grooming set harga = 1', 'update tipe_kamar set harga_malam = 1', `update lokasi set nama = 'x'`, 'update aturan_refund set persen = 100', 'update jam_grooming set kapasitas = 9', 'delete from jam_grooming']) await panggil(uid, sql)
    expect(await u.galat(panggil(uid, `insert into libur (tanggal) values (${HARI} + 7)`))).toMatch(/row-level security/)
  }
  expect((await satu('select min(harga) h from paket_grooming')).h).toBe(110000); expect((await satu('select harga_malam h from tipe_kamar')).h).toBe(95000); expect((await satu('select nama from lokasi')).nama).toBe('Uji')
  expect((await satu(`select persen from aturan_refund where jenis = 'grooming' and lebih_dari_jam = 0`)).persen).toBe(0)
})
test('admin boleh semua yang petugas boleh', async () => { expect(await admin('select * from tugas()')).toEqual([]) })

test('daftar pesanan per tanggal layanan, tanpa yang tidak jadi dibayar', async () => {
  const id = await inapLunas(); await mandi(dimas, bubu, paketKucing, slot9); const m = await lunas((await mandi(naya, kinta, paketAnjing, slot15)).id)
  await u.db.query(`update pesanan set ditahan_sampai = now() - interval '1 second' where status = 'menunggu_bayar'`)
  const daftar = await admin(`select * from admin_pesanan(${HARI}, ${HARI} + 30)`)
  expect(daftar.map((p) => p.id)).toEqual([m, id]); expect(daftar[1]).toMatchObject({ jenis: 'penitipan', nama_hewan: 'Oyen', nama_pemilik: 'Naya', bayar_status: 'lunas', nama_petugas: null, refund_status: null })
  expect(await admin(`select id from admin_pesanan(${HARI} + 19, ${HARI} + 19)`)).toEqual([{ id }]); expect(await admin(`select id from admin_pesanan(${HARI} + 21, ${HARI} + 30)`)).toEqual([])
})
test('batal oleh Pawtner: balik 100% walau mepet, pelanggan dapat alasannya', async () => {
  const id = await inapLunas(); await u.db.query(`update pesanan_penitipan set masuk = ${HARI}, pulang = ${HARI} + 2 where pesanan_id = $1`, [id]); await u.db.query('update pesanan set persen_maks = 0')
  await batal(id); expect(await status(id)).toBe('batal')
  expect(await satu('select jumlah, persen, status, alasan from refund')).toEqual({ jumlah: 190000, persen: 100, status: 'manual', alasan: 'Dibatalkan Pawtner: AC kamarnya rusak.' })
  expect((await panggil(naya, 'select isi, nama_petugas from kabar'))[0]).toEqual({ isi: 'Maaf, pesanannya terpaksa kami batalin. AC kamarnya rusak.', nama_petugas: 'Wulan' })
  expect(await u.galat(batal(id))).toBe('TIDAK_BISA_BATAL')
})
test('salah ditandai nggak datang: admin bisa membalikkan uangnya penuh, sekali', async () => {
  const id = await inapLunas(); await u.db.query(`update pesanan_penitipan set masuk = ${HARI} - 1, pulang = ${HARI} + 1 where pesanan_id = $1`, [id]); await panggil(raka, 'select tidak_datang($1)', [id])
  await batal(id, 'Petugas kami keliru.'); expect(await satu('select jumlah, persen from refund')).toEqual({ jumlah: 190000, persen: 100 })
  expect((await panggil(naya, 'select isi from kabar order by dibuat_pada desc, isi desc limit 1'))[0].isi).toBe('Uangmu kami balikin penuh. Petugas kami keliru.'); expect(await u.galat(batal(id))).toBe('TIDAK_BISA_BATAL')
})
test('yang batal tanpa pernah dibayar tidak bisa dibalikkan uangnya', async () => { const p = await nginep(naya, oyen, 18, 20); await batal(p.id); expect(await u.galat(batal(p.id))).toBe('TIDAK_BISA_BATAL') })
test('yang sedang jalan juga bisa dibatalkan, yang selesai tidak', async () => {
  const id = await inapLunas(); await ubahStatus(id, 'berjalan'); await batal(id); expect((await satu('select persen from refund')).persen).toBe(100)
  const b = await inapLunas(25, 27); await ubahStatus(b, 'selesai'); expect(await u.galat(batal(b))).toBe('TIDAK_BISA_BATAL')
})
test('belum dibayar dibatalkan tanpa refund, dan uang yang telat tetap dikembalikan', async () => {
  const p = await nginep(naya, oyen, 18, 20), o = (await panggil(naya, 'select * from mulai_bayar($1)', [p.id]))[0]; await batal(p.id); expect((await satu('select count(*)::int n from refund')).n).toBe(0)
  await u.sebagaiServer((t) => t.query(`select terapkan_pembayaran($1, 'lunas', 190000, 'SP', 'trx')`, [o.order_id])); expect((await satu('select jumlah from refund')).jumlah).toBe(190000)
})
test('batal wajib ada alasannya', async () => { expect(await u.galat(batal(await inapLunas(), ' x '))).toBe('ALASAN_KURANG') })

test('pilih petugas: cuma akun petugas atau admin', async () => {
  const id = await inapLunas(); await admin('select admin_pilih_petugas($1, $2)', [id, raka]); expect((await admin(`select nama_petugas from admin_pesanan(${HARI}, ${HARI} + 30)`))[0].nama_petugas).toBe('Raka')
  expect(await u.galat(admin('select admin_pilih_petugas($1, $2)', [id, dimas]))).toBe('AKUN_TIDAK_ADA'); await admin('select admin_pilih_petugas($1, null)', [id]); expect((await satu('select petugas_id from pesanan')).petugas_id).toBeNull()
})
test('refund ditandai selesai cuma kalau tujuannya masih yang dilihat admin', async () => {
  const id = await inapLunas(); await batal(id); const beres = (t: string, lihat = t) => admin('select admin_selesai_refund($1, $2, $3)', [id, t, lihat])
  await panggil(naya, 'select isi_tujuan_refund($1, $2)', [id, 'BCA 111222333 Naya']); expect((await admin('select * from admin_refund()'))[0]).toMatchObject({ jumlah: 190000, tujuan: 'BCA 111222333 Naya', nama_hewan: 'Oyen', nama_pemilik: 'Naya' })
  await panggil(naya, 'select isi_tujuan_refund($1, $2)', [id, 'DANA 0812000111 Naya']); expect(await u.galat(beres('BCA 111222333 Naya'))).toBe('TUJUAN_BERUBAH')
  await beres('DANA 0812000111 Naya'); await beres('DANA 0812000111 Naya'); expect((await satu('select status, selesai_pada is not null s from refund'))).toEqual({ status: 'selesai', s: true })
  expect(await u.galat(panggil(naya, 'select isi_tujuan_refund($1, $2)', [id, 'BCA 999888777 X']))).toBe('REFUND_TIDAK_ADA')
})
test('sudah transfer ke tujuan lama waktu pelanggan menggantinya: yang dicatat tujuan yang dipakai', async () => {
  const id = await inapLunas(); await batal(id); await panggil(naya, 'select isi_tujuan_refund($1, $2)', [id, 'DANA 0812000111 Naya'])
  await admin('select admin_selesai_refund($1, $2, $3)', [id, 'BCA 111222333 Naya', 'DANA 0812000111 Naya']); expect(await satu('select status, tujuan from refund')).toEqual({ status: 'selesai', tujuan: 'BCA 111222333 Naya' })
})
test('pelanggan mengisi tujuan selagi admin mengetik: tidak ditimpa diam-diam', async () => {
  const id = await inapLunas(); await batal(id); await panggil(naya, 'select isi_tujuan_refund($1, $2)', [id, 'DANA 0812000111 Naya']); expect(await u.galat(admin('select admin_selesai_refund($1, $2, null)', [id, 'BCA 111222333 Naya']))).toBe('TUJUAN_BERUBAH')
})
test('tujuan yang belum diisi pelanggan diketik admin', async () => {
  const id = await inapLunas(); await batal(id); const beres = (t: string | null) => admin('select admin_selesai_refund($1, $2, null)', [id, t])
  expect(await u.galat(beres(null))).toBe('TUJUAN_KURANG'); await beres(' GoPay 0812333444 Naya '); expect((await satu('select tujuan from refund')).tujuan).toBe('GoPay 0812333444 Naya')
})

test('vaksin: yang menunggu saja, yang paling dekat nginepnya dulu, dan ditolak berarti kurang lagi', async () => {
  await u.db.query(`update vaksin set status = 'terverifikasi' where jenis <> 'rabies'`); await inapLunas()
  const daftar = await admin('select * from admin_vaksin()'); expect(daftar).toHaveLength(4); expect(daftar[0]).toMatchObject({ jenis: 'rabies', nama_hewan: 'Oyen', nama_pemilik: 'Naya' }); expect(daftar[0].nginep_mulai).not.toBeNull()
  await admin(`select admin_nilai_vaksin($1, 'ditolak')`, [daftar[0].id]); expect((await panggil(naya, `select vaksin_kurang($1, ${HARI} + 1) k`, [oyen]))[0].k).toEqual(['rabies'])
  await admin(`select admin_nilai_vaksin($1, 'terverifikasi')`, [daftar[1].id]); expect(await admin('select id from admin_vaksin()')).toHaveLength(2)
  expect(await u.galat(admin(`select admin_nilai_vaksin($1, 'ngawur')`, [daftar[2].id]))).toMatch(/vaksin_status_check/)
})
test('admin melihat foto buku vaksin, petugas tidak', async () => {
  await u.db.query(`insert into storage.objects (bucket_id, name) values ('vaksin', $1)`, [`${naya}/a.jpg`])
  expect(await admin('select name from storage.objects')).toHaveLength(1); expect(await panggil(raka, 'select name from storage.objects')).toEqual([])
})
test('atur peran lewat email, tidak bisa menurunkan diri sendiri', async () => {
  const atur = (e: string, p: string) => admin('select admin_atur_peran($1, $2)', [e, p])
  await atur(' DIMAS@contoh.id ', 'petugas'); expect((await admin('select nama, email, peran from admin_petugas()')).map((x) => x.nama)).toEqual(['Dimas', 'Raka', 'Wulan'])
  expect(await panggil(dimas, 'select * from tugas()')).toEqual([]); const id = await inapLunas(); await u.db.query('update pesanan set petugas_id = $1', [dimas]); await atur('dimas@contoh.id', 'pelanggan'); expect(await u.galat(panggil(dimas, 'select * from tugas()'))).toBe('BUKAN_PETUGAS'); expect((await satu('select petugas_id from pesanan where id = $1', [id])).petugas_id).toBeNull()
  expect(await u.galat(atur('asing@contoh.id', 'petugas'))).toBe('AKUN_TIDAK_ADA'); expect(await u.galat(atur('wulan@contoh.id', 'pelanggan'))).toBe('PERAN_SENDIRI'); expect(await u.galat(atur('raka@contoh.id', 'raja'))).toMatch(/profil_peran_check/)
})

const pola = (hari: number, jam: string, n: number) => admin(`insert into jam_grooming (lokasi_id, hari, jam, kapasitas) select id, $1, $2, $3 from lokasi`, [hari, jam, n])
const slotNanti = (w = 'true') => satu(`select count(*)::int n, min(kapasitas) k from slot_grooming where mulai > now() and ${w}`)
test('pola jam membuat slot 90 hari, kapasitasnya ikut berubah', async () => {
  await u.db.query('delete from slot_grooming'); for (let h = 0; h < 7; h++) await pola(h, '09:00', 2)
  const { n } = await slotNanti(); expect(n).toBeGreaterThanOrEqual(90); expect(n).toBeLessThanOrEqual(91)
  expect((await satu(`select distinct to_char(mulai at time zone 'Asia/Jakarta', 'HH24:MI') j from slot_grooming`)).j).toBe('09:00')
  await admin('update jam_grooming set kapasitas = 5'); expect((await slotNanti()).k).toBe(5); await u.db.query('select perbarui_slot()'); expect((await slotNanti()).n).toBe(n)
})
test('jam yang dicabut jadi tutup, yang sudah dipesan tetap', async () => {
  await u.db.query('delete from slot_grooming where id not in ($1, $2)', [slot9, slot15]); for (let h = 0; h < 7; h++) await pola(h, '09:00', 1)
  const id = await lunas((await mandi(naya, kinta, paketAnjing, slot15)).id); await admin('delete from jam_grooming')
  expect((await slotNanti('kapasitas > 0')).n).toBe(0); expect(await panggil(naya, `select * from ketersediaan_slot((select id from lokasi), ${HARI}, ${HARI} + 30)`)).toEqual([]) // tutup, bukan "penuh"
  expect(await status(id)).toBe('dikonfirmasi'); expect(await u.galat(mandi(dimas, bubu, paketKucing, slot9))).toBe('SLOT_PENUH')
})
test('libur menutup hari itu saja, dan bisa dibuka lagi', async () => {
  for (let h = 0; h < 7; h++) await pola(h, '09:00', 2)
  const buka = async () => (await satu('select kapasitas from slot_grooming where id = $1', [slot9])).kapasitas; expect(await buka()).toBe(2)
  await admin(`insert into libur (tanggal, ket) values (${HARI} + 7, 'Lebaran')`); expect(await buka()).toBe(0); expect((await satu('select kapasitas from slot_grooming where id = $1', [slot15])).kapasitas).toBe(2)
  await admin('delete from libur'); expect(await buka()).toBe(2)
})
test('kapasitas kamar diturunkan: pesanan lama aman, yang baru ditolak', async () => {
  const id = await inapLunas(); await admin('update tipe_kamar set jumlah = 0'); expect(await status(id)).toBe('dikonfirmasi'); expect(await u.galat(nginep(dimas, bubu, 30, 31))).toBe('KAMAR_PENUH')
})
test('harga baru tidak mengubah pesanan lama, yang dinonaktifkan hilang dari pelanggan tapi tidak dari admin', async () => {
  const id = await inapLunas(); await admin('update tipe_kamar set harga_malam = 120000, aktif = false where id = $1', [kamar]); expect((await satu('select total from pesanan where id = $1', [id])).total).toBe(190000)
  expect(await panggil(naya, 'select id from tipe_kamar')).toEqual([]); expect(await admin('select harga_malam from tipe_kamar')).toEqual([{ harga_malam: 120000 }]); expect(await u.galat(admin('update tipe_kamar set harga_malam = 0'))).toMatch(/harga_malam_check/)
})
test('aturan refund baru langsung dipakai', async () => {
  const id = await inapLunas(); await admin(`update aturan_refund set persen = 80 where jenis = 'penitipan' and lebih_dari_jam = 72`); expect((await panggil(naya, 'select * from hitung_refund($1)', [id]))[0].persen).toBe(80)
})
test('laporan sebulan dihitung menurut WIB', async () => {
  const id = await inapLunas(); await lunas((await mandi(naya, kinta, paketAnjing, slot15)).id); await batal(id)
  await u.db.query(`update pembayaran set dibayar_pada = '2027-01-31T17:30:00Z'`); await u.db.query(`update refund set dibuat_pada = '2027-02-10T00:00:00Z'`) // 1 Februari 00.30 WIB
  const laporan = (b: string) => admin('select * from admin_laporan($1::date)', [b])
  expect(await laporan('2027-02-15')).toEqual([{ jenis: 'grooming', pesanan: 1, masuk: 110000, balik: 0 }, { jenis: 'penitipan', pesanan: 1, masuk: 190000, balik: 190000 }])
  expect((await laporan('2027-01-15')).map((x) => x.masuk)).toEqual([0, 0])
})
