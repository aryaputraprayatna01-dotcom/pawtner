import { beforeEach, expect, test } from 'vitest'
import { siapkan, type Uji } from './siapkan'

let u: Uji, a: string, b: string, oyen: string, kinta: string

const hewan = async (pemilik: string, nama: string, jenis: string) =>
  (await u.sebagai(pemilik, (t) => t.query<{ id: string }>(
    `insert into hewan (pemilik_id, nama, jenis, ras, kelamin, lahir, berat_kg) values ($1, $2, $3, 'Kampung', 'jantan', '2023-03-01', 4.8) returning id`, [pemilik, nama, jenis]))).rows[0].id
const suntik = (pemilik: string, h: string, jenis: string, sampai: string) =>
  u.sebagai(pemilik, (t) => t.query(`insert into vaksin (hewan_id, jenis, diberikan_pada, berlaku_sampai) values ($1, $2, '2026-01-02', $3)`, [h, jenis, sampai]))
const kurang = async (h: string, sampai: string) =>
  (await u.sebagai(a, (t) => t.query<{ k: string[] }>('select vaksin_kurang($1, $2) k', [h, sampai]))).rows[0].k
const simpanBerkas = (uid: string, bucket: string, nama: string) =>
  u.sebagai(uid, (t) => t.query('insert into storage.objects (bucket_id, name) values ($1, $2)', [bucket, nama]))

beforeEach(async () => {
  u = await siapkan()
  a = await u.buatAkun('naya@contoh.id', 'Naya')
  b = await u.buatAkun('dimas@contoh.id', 'Dimas')
  if (expect.getState().currentTestName?.startsWith('profil')) return
  oyen = await hewan(a, 'Oyen', 'kucing')
  kinta = await hewan(a, 'Kinta', 'anjing')
  await suntik(a, oyen, 'flu_kucing', '2027-08-14')
  await suntik(a, oyen, 'panleu', '2027-01-20')
})

test('profil dibuat otomatis saat daftar', async () => {
  expect((await u.db.query('select nama, peran from profil where id = $1', [a])).rows).toEqual([{ nama: 'Naya', peran: 'pelanggan' }])
})
test('pelanggan tidak bisa menjadikan dirinya admin', async () => {
  expect(await u.galat(u.sebagai(a, (t) => t.query(`update profil set peran = 'admin'`)))).toMatch(/permission denied/)
  expect(await u.galat(u.sebagai(a, (t) => t.query(`update profil set telepon = '0812'`)))).toBe('LOLOS')
  expect((await u.db.query('select telepon from profil where id = $1', [b])).rows).toEqual([{ telepon: null }])
})
test('anabul orang lain tidak terlihat dan tidak bisa diubah', async () => {
  expect((await u.sebagai(b, (t) => t.query('select id from hewan where id = $1', [oyen]))).rows).toHaveLength(0)
  expect((await u.sebagai(b, (t) => t.query(`update hewan set nama = 'x' where id = $1`, [oyen]))).affectedRows).toBe(0)
  expect(await u.galat(suntik(b, oyen, 'rabies', '2027-08-14'))).toMatch(/row-level security/)
})
test('pelanggan tidak bisa memverifikasi vaksinnya sendiri', async () => {
  expect(await u.galat(u.sebagai(a, (t) => t.query(`update vaksin set status = 'terverifikasi'`)))).toMatch(/permission denied/)
  expect(await u.galat(u.sebagai(a, (t) => t.query(
    `insert into vaksin (hewan_id, jenis, diberikan_pada, berlaku_sampai, status) values ($1, 'rabies', '2026-08-14', '2027-08-14', 'terverifikasi')`, [oyen])))).toMatch(/permission denied/)
})
test('vaksin_kurang menyebut yang belum ada dan yang habis sebelum pulang', async () => {
  expect(await kurang(oyen, '2027-01-20')).toEqual(['rabies'])
  expect(await kurang(oyen, '2027-01-21')).toEqual(['panleu', 'rabies'])
})
test('vaksin yang ditolak tidak dihitung, dan anjing tidak diminta vaksin kucing', async () => {
  expect(await kurang(kinta, '2027-01-20')).toEqual(['distemper_parvo', 'rabies'])
  await suntik(a, kinta, 'rabies', '2027-08-14')
  expect(await kurang(kinta, '2027-01-20')).toEqual(['distemper_parvo'])
  await u.db.query(`update vaksin set status = 'ditolak' where hewan_id = $1`, [kinta])
  expect(await kurang(kinta, '2027-01-20')).toEqual(['distemper_parvo', 'rabies'])
})
test('berkas hanya bisa disimpan di folder milik sendiri', async () => {
  expect(await u.galat(simpanBerkas(a, 'hewan', `${b}/oyen.jpg`))).toMatch(/row-level security/)
  expect(await u.galat(simpanBerkas(a, 'lain', `${a}/oyen.jpg`))).toMatch(/row-level security/)
  expect(await u.galat(simpanBerkas(a, 'hewan', `${a}/oyen.jpg`))).toBe('LOLOS')
  expect(await u.galat(simpanBerkas(a, 'vaksin', `${a}/oyen.jpg`))).toBe('LOLOS')
})
