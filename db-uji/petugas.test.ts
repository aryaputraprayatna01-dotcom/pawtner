import { beforeEach, expect, test } from 'vitest'
import { bubu, dimas, HARI, hapusAkun, kamar, mandi, naya, nginep, oyen, paketKucing, satu, siapkanToko, slot9, u, ubahStatus, type Baris } from './pembantu'

let raka: string, tari: string
const panggil = (uid: string, sql: string, p: unknown[] = []) => u.sebagai(uid, (t) => t.query<Baris>(sql, p)).then((r) => r.rows)
const tugas = (uid = raka) => panggil(uid, 'select * from tugas()')
const mulai = (id: string, uid = raka) => panggil(uid, 'select mulai_tugas($1)', [id])
const selesai = (id: string, uid = raka) => panggil(uid, 'select selesaikan_tugas($1)', [id])
const tidakDatang = (id: string, uid = raka) => panggil(uid, 'select tidak_datang($1)', [id])
const kirim = (id: string, isi = 'Udah makan.', foto: string | null = null, berat: number | null = null, uid = raka) =>
  panggil(uid, 'select kirim_kabar($1, $2, $3, $4, $5, $6)', [id, isi, foto, berat, 'habis', 'normal'])
const status = async (id: string) => (await satu('select status from pesanan where id = $1', [id])).status
/** Pesanan yang sudah lunas, lalu tanggalnya digeser: nginep(0) masuk hari ini. */
const lunasNginep = async (masuk: number, malam = 3, uid = naya, h = oyen) => {
  const p = await nginep(uid, h, 18, 18 + malam); await ubahStatus(p.id, 'dikonfirmasi')
  await u.db.query(`update pesanan_penitipan set masuk = ${HARI} + $2::int, pulang = ${HARI} + $2::int + $3::int where pesanan_id = $1`, [p.id, masuk, malam])
  return p.id as string
}
const lunasMandi = async (jam: string) => {
  const p = await mandi(dimas, bubu, paketKucing, slot9); await ubahStatus(p.id, 'dikonfirmasi')
  await u.db.query(`update slot_grooming set mulai = ${jam} where id = $1`, [slot9])
  return p.id as string
}
const HARI_INI_SIANG = `(${HARI} + time '23:59') at time zone 'Asia/Jakarta'`

beforeEach(async () => {
  await siapkanToko()
  raka = await u.buatAkun('raka@contoh.id', 'Raka'); tari = await u.buatAkun('tari@contoh.id', 'Tari')
  await u.db.query(`update profil set peran = 'petugas' where id in ($1, $2)`, [raka, tari])
  await u.db.query('update tipe_kamar set jumlah = 5 where id = $1', [kamar])
})

test('pelanggan ditolak di semua fungsi petugas', async () => {
  const id = await lunasNginep(0)
  for (const coba of [tugas(naya), mulai(id, naya), selesai(id, naya), tidakDatang(id, naya), kirim(id, 'x', null, null, naya)]) expect(await u.galat(coba)).toBe('BUKAN_PETUGAS')
  expect(await status(id)).toBe('dikonfirmasi')
})
test('pelanggan tidak bisa menaikkan perannya', async () => {
  expect(await u.galat(panggil(naya, `update profil set peran = 'admin'`))).toMatch(/permission denied/)
  expect((await panggil(naya, 'select peran_saya() p'))[0].p).toBe('pelanggan')
})
test('tugas hari ini: mandi, tamu datang, yang nginep, yang pulang, dan yang tertinggal', async () => {
  const mandiKini = await lunasMandi(HARI_INI_SIANG), datang = await lunasNginep(0)
  const inap = await lunasNginep(-5, 9); await ubahStatus(inap, 'berjalan')
  const pulang = await lunasNginep(-12, 12); await ubahStatus(pulang, 'berjalan')
  const tertinggal = await lunasNginep(-20, 2)
  expect((await tugas()).map((t) => t.pesanan_id).sort()).toEqual([mandiKini, datang, inap, pulang, tertinggal].sort())
  expect((await tugas()).find((t) => t.pesanan_id === mandiKini)).toMatchObject({ jenis: 'grooming', nama_hewan: 'Bubu', nama_item: 'Mandi kucing', durasi_menit: 90, nama_pemilik: 'Dimas', vaksin_kurang: [], kabar_hari_ini: 0 })
})
test('besok, yang belum dibayar, dan yang batal tidak ikut', async () => {
  await lunasNginep(1); const batal = await lunasNginep(-9); await ubahStatus(batal, 'batal')
  const belum = await nginep(naya, oyen, 30, 31); await u.db.query(`update pesanan_penitipan set masuk = ${HARI} where pesanan_id = $1`, [belum.id])
  expect(await tugas()).toEqual([])
})
test('yang selesai hari ini tetap kelihatan, yang kemarin tidak', async () => {
  const id = await lunasNginep(0); await mulai(id); await selesai(id); expect((await tugas())[0]).toMatchObject({ status: 'selesai', nama_petugas: 'Raka' })
  await u.db.query(`update riwayat_status set pada = now() - interval '2 days'`); expect(await tugas()).toEqual([])
})
test('vaksin yang kurang kelihatan waktu tamunya datang', async () => {
  await lunasNginep(0); await u.db.query(`update vaksin set status = 'ditolak' where hewan_id = $1 and jenis = 'rabies'`, [oyen])
  expect((await tugas())[0].vaksin_kurang).toEqual(['rabies'])
})
test('mulai dua kali aman, petugas kedua tidak merebut', async () => {
  const id = await lunasNginep(0); await mulai(id); await mulai(id); expect(await status(id)).toBe('berjalan')
  expect(await u.galat(mulai(id, tari))).toBe('TUGAS_BELUM_BISA'); expect((await tugas())[0].nama_petugas).toBe('Raka')
  expect((await satu(`select count(*)::int n from riwayat_status where pesanan_id = $1 and status = 'berjalan'`, [id])).n).toBe(1)
})
test('tidak bisa mulai sebelum harinya atau setelah batal', async () => {
  expect(await u.galat(mulai(await lunasNginep(1)))).toBe('TUGAS_BELUM_BISA')
  const batal = await lunasNginep(-9); await ubahStatus(batal, 'batal'); expect(await u.galat(mulai(batal))).toBe('TUGAS_BELUM_BISA')
  expect(await u.galat(mulai(await lunasMandi(`now() + interval '2 days'`)))).toBe('TUGAS_BELUM_BISA')
})
test('petugas lupa menekan mulai: masih bisa dimulai dan diselesaikan walau harusnya sudah pulang', async () => {
  const id = await lunasNginep(-1, 1); await mulai(id); await kirim(id, 'Udah dijemput.'); await selesai(id); expect(await status(id)).toBe('selesai')
})
test('selesai cuma setelah dimulai, dan diulang pun aman', async () => {
  const id = await lunasNginep(0); expect(await u.galat(selesai(id))).toBe('TUGAS_BELUM_BISA')
  await mulai(id); await selesai(id, tari); await selesai(id); expect(await status(id)).toBe('selesai')
})
test('pelanggan tidak bisa batal setelah dimulai', async () => {
  const id = await lunasNginep(0); await mulai(id)
  expect(await u.galat(panggil(naya, 'select batalkan_pesanan($1, 0)', [id]))).toBe('TIDAK_BISA_BATAL')
})
test('kabar terlihat pemilik dan petugas, tidak oleh pelanggan lain', async () => {
  const id = await lunasNginep(0); expect(await u.galat(kirim(id))).toBe('TUGAS_BELUM_BISA')
  await mulai(id); await kirim(id, '  Habis main tali.  ', `${id}/a.jpg`, 4.8)
  expect((await panggil(naya, 'select * from kabar'))[0]).toMatchObject({ isi: 'Habis main tali.', nama_petugas: 'Raka', makan: 'habis', buang_air: 'normal', berat_kg: '4.8' })
  expect(await panggil(tari, 'select id from kabar')).toHaveLength(1); expect(await panggil(dimas, 'select id from kabar')).toEqual([])
  expect(await u.galat(panggil(naya, `insert into kabar (pesanan_id, nama_petugas, isi) values ($1, 'x', 'x')`, [id]))).toMatch(/permission denied/)
  expect((await tugas())[0]).toMatchObject({ kabar_hari_ini: 1, berat_terakhir: '4.8' })
})
test('foto kabar: petugas mengunggah, pemilik melihat, yang lain tidak', async () => {
  const id = await lunasNginep(0), unggah = (uid: string) => panggil(uid, `insert into storage.objects (bucket_id, name) values ('kabar', $1)`, [`${id}/a.jpg`])
  await unggah(raka); expect(await u.galat(unggah(dimas))).toMatch(/row-level security/); expect(await u.galat(unggah(naya))).toMatch(/row-level security/)
  const lihat = (uid: string) => panggil(uid, `select name from storage.objects where bucket_id = 'kabar'`)
  expect(await lihat(naya)).toHaveLength(1); expect(await lihat(raka)).toHaveLength(1); expect(await lihat(dimas)).toEqual([])
})
test('petugas cuma melihat foto anabul yang sedang diurus, dan bukan buku vaksin', async () => {
  await u.db.query(`insert into storage.objects (bucket_id, name) values ('hewan', $1), ('vaksin', $1), ('hewan', $2)`, [`${naya}/a.jpg`, `${dimas}/b.jpg`])
  await u.db.query(`update hewan set foto_path = case when id = $1 then $2 else $3 end where id in ($1, $4)`, [oyen, `${naya}/a.jpg`, `${dimas}/b.jpg`, bubu])
  const lihat = () => panggil(raka, 'select bucket_id, name from storage.objects'); expect(await lihat()).toEqual([])
  const id = await lunasNginep(0); expect(await lihat()).toEqual([{ bucket_id: 'hewan', name: `${naya}/a.jpg` }]); await ubahStatus(id, 'batal'); expect(await lihat()).toEqual([])
})
test('setelah tugasnya lewat, petugas tidak bisa membaca kabar dan fotonya lagi, pemilik tetap bisa', async () => {
  const id = await lunasNginep(0); await mulai(id); await kirim(id, 'Tidur.', `${id}/a.jpg`); await u.db.query(`insert into storage.objects (bucket_id, name) values ('kabar', $1)`, [`${id}/a.jpg`]); await selesai(id)
  const n = async (uid: string) => [(await panggil(uid, 'select id from kabar')).length, (await panggil(uid, 'select name from storage.objects')).length]
  expect(await n(raka)).toEqual([1, 1]); await u.db.query(`update riwayat_status set pada = now() - interval '2 days'`); expect(await n(raka)).toEqual([0, 0]); expect(await n(naya)).toEqual([1, 1])
})
test('kabar yang sama dalam 5 menit tidak dobel', async () => {
  const id = await lunasNginep(0); await mulai(id); await kirim(id, 'Tidur siang.'); await kirim(id, 'Tidur siang.')
  const n = async () => (await satu('select count(*)::int n from kabar')).n; expect(await n()).toBe(1)
  await u.db.query(`update kabar set dibuat_pada = now() - interval '6 minutes'`); await kirim(id, 'Tidur siang.'); expect(await n()).toBe(2)
})
test('kabar yang dilengkapi lalu dikirim ulang tidak dibuang', async () => {
  const id = await lunasNginep(0); await mulai(id); await kirim(id, 'Udah makan.'); await kirim(id, 'Udah makan.', `${id}/a.jpg`, 4.7); await kirim(id, 'Udah makan.', `${id}/a.jpg`, 4.7)
  expect((await panggil(naya, 'select foto_path, berat_kg from kabar order by dibuat_pada desc'))).toEqual([{ foto_path: `${id}/a.jpg`, berat_kg: '4.7' }, { foto_path: null, berat_kg: null }])
})
test('kabar kosong dan foto dari folder lain ditolak', async () => {
  const id = await lunasNginep(0); await mulai(id)
  expect(await u.galat(kirim(id, '   '))).toBe('KABAR_KOSONG'); expect(await u.galat(kirim(id, 'Foto.', `${naya}/a.jpg`))).toBe('FOTO_SALAH')
})
test('kabar penutup masih bisa dikirim di hari selesainya', async () => {
  const id = await lunasNginep(0); await mulai(id); await selesai(id); await kirim(id, 'Udah dijemput.')
  await u.db.query(`update riwayat_status set pada = now() - interval '2 days'`); expect(await u.galat(kirim(id, 'Telat.'))).toBe('TUGAS_BELUM_BISA')
})
test('tidak datang: ditutup tanpa refund, pelanggan dapat kabar, kamarnya kebuka', async () => {
  const id = await lunasNginep(0); expect(await u.galat(tidakDatang(id))).toBe('BELUM_LEWAT')
  await u.db.query(`update pesanan_penitipan set masuk = ${HARI} - 1 where pesanan_id = $1`, [id]); await tidakDatang(id)
  expect(await status(id)).toBe('batal'); expect((await satu('select count(*)::int n from refund')).n).toBe(0)
  expect((await panggil(naya, 'select isi from kabar'))[0].isi).toMatch(/Oyen nggak datang/)
  const m = await lunasMandi(`now() - interval '30 minutes'`); expect(await u.galat(tidakDatang(m))).toBe('BELUM_LEWAT')
  await u.db.query(`update slot_grooming set mulai = now() - interval '61 minutes' where id = $1`, [slot9]); await tidakDatang(m); expect(await status(m)).toBe('batal')
})
test('tidak datang tidak bisa dipakai untuk yang sudah mulai', async () => {
  const id = await lunasNginep(-1); await mulai(id); expect(await u.galat(tidakDatang(id))).toBe('BELUM_LEWAT')
})
test('ganti jadwal melepas petugasnya', async () => {
  const p = await nginep(naya, oyen, 18, 20); await ubahStatus(p.id, 'dikonfirmasi'); await u.db.query('update pesanan set petugas_id = $2 where id = $1', [p.id, raka])
  await panggil(naya, `select ganti_jadwal($1, null, ${HARI} + 25)`, [p.id]); expect((await satu('select petugas_id from pesanan where id = $1', [p.id])).petugas_id).toBeNull()
})
test('hapus akun ikut menghapus kabarnya, akun petugas yang dihapus tidak', async () => {
  const id = await lunasNginep(0); await mulai(id); await kirim(id); await selesai(id)
  await hapusAkun(raka); expect((await satu('select petugas_id, nama_petugas from kabar'))).toEqual({ petugas_id: null, nama_petugas: 'Raka' })
  await hapusAkun(naya); expect((await satu('select count(*)::int n from kabar')).n).toBe(0); expect(await status(id)).toBe('selesai')
})
test('pelanggan boleh menghapus foto kabarnya sendiri, supaya ikut hilang bersama akunnya', async () => {
  const id = await lunasNginep(0); await u.db.query(`insert into storage.objects (bucket_id, name) values ('kabar', $1)`, [`${id}/a.jpg`])
  await panggil(dimas, `delete from storage.objects where bucket_id = 'kabar'`); expect((await satu('select count(*)::int n from storage.objects')).n).toBe(1)
  await panggil(naya, `delete from storage.objects where bucket_id = 'kabar'`); expect((await satu('select count(*)::int n from storage.objects')).n).toBe(0)
})
