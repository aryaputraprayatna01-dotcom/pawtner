import { readFileSync } from 'node:fs'
import { beforeEach, expect, test } from 'vitest'
import { bubu, dimas, HARI, hapusAkun, kinta, mandi, naya, nginep, oyen, paketAnjing, paketKucing, satu, siapkanToko, slot9, slot15, u, ubahStatus, type Baris } from './pembantu'

let wulan: string, raka: string
const panggil = (uid: string, sql: string, p: unknown[] = []) => u.sebagai(uid, (t) => t.query<Baris>(sql, p)).then((r) => r.rows)
const T = (nama: string) => `ExponentPushToken[${nama}]`
const daftar = (uid: string, token: string) => panggil(uid, 'select daftar_perangkat($1)', [token])
/** Yang terkirim sejak terakhir dilihat: [token, judul, isi, alamat]. */
const terkirim = async () => {
  const { rows } = await u.db.query<Baris>(`select k.url, b.v from net.kiriman k, jsonb_array_elements(k.body) b(v) order by k.id, b.v->>'to'`); await u.db.query('delete from net.kiriman')
  for (const r of rows) { expect(r.url).toBe('https://exp.host/--/api/v2/push/send'); expect(r.v).toMatchObject({ sound: 'default', channelId: 'kabar' }) }
  return rows.map(({ v }) => [v.to.slice(18, -1), v.title, v.body, v.data.url])
}
const lunas = async (uid: string, id: string) => {
  const o = (await panggil(uid, 'select * from mulai_bayar($1)', [id]))[0]
  await u.sebagaiServer((t) => t.query(`select terapkan_pembayaran($1, 'lunas', $2, 'SP', 'trx')`, [o.order_id, o.jumlah])); return id
}
const tgl = async (hari: number) => (await satu(`select to_char(${HARI} + $1::int, 'DD/MM') t`, [hari])).t as string

beforeEach(async () => {
  await siapkanToko(); wulan = await u.buatAkun('wulan@contoh.id', 'Wulan'); raka = await u.buatAkun('raka@contoh.id', 'Raka')
  await u.db.query(`update profil set peran = case id when $1 then 'admin' else 'petugas' end where id in ($1, $2)`, [wulan, raka])
  for (const [uid, n] of [[naya, 'naya'], [dimas, 'dimas'], [wulan, 'wulan'], [raka, 'raka']]) await daftar(uid, T(n))
})

test('token ngawur ditolak, dan pelanggan tidak bisa membaca perangkat atau mengirim sendiri', async () => {
  for (const t of ['', 'abc', 'ExponentPushToken[]', `ExponentPushToken[${'x'.repeat(200)}]`]) expect(await u.galat(daftar(naya, t))).toBe('TOKEN_SALAH')
  expect(await u.galat(panggil(naya, 'select * from perangkat'))).toMatch(/permission denied/)
  expect(await u.galat(panggil(naya, `select kirim_notif(array[$1::uuid], 'a', 'b', '/')`, [dimas]))).toMatch(/permission denied/); expect(await u.galat(panggil(naya, 'select ingatkan_besok()'))).toMatch(/permission denied/)
})
test('lunas: pemiliknya dan admin dikabari, yang lain tidak', async () => {
  const id = await lunas(naya, (await nginep(naya, oyen, 18, 20)).id)
  expect(await terkirim()).toEqual([['naya', 'Jadwal Oyen udah pasti', `Dekat jendela, ${await tgl(18)} sampai ${await tgl(20)}.`, `/pesanan/${id}`], ['wulan', 'Pesanan baru', `Oyen, Dekat jendela, ${await tgl(18)} sampai ${await tgl(20)}.`, '/admin/pesanan']])
})
test('kabar petugas sampai ke pemiliknya, yang panjang dipotong', async () => {
  const id = (await nginep(naya, oyen, 18, 20)).id; await ubahStatus(id, 'berjalan'); await terkirim()
  await panggil(raka, 'select kirim_kabar($1, $2, null, null, null, null)', [id, 'Sarapannya habis.']); expect(await terkirim()).toEqual([['naya', 'Kabar Oyen', 'Sarapannya habis.', `/pesanan/${id}`]])
  await panggil(raka, 'select kirim_kabar($1, $2, null, null, null, null)', [id, 'x'.repeat(400)]); expect((await terkirim())[0][2]).toBe(`${'x'.repeat(170)}…`)
})
test('grooming selesai bisa dijemput, nginep selesai tidak dikabari lagi', async () => {
  const g = (await mandi(naya, kinta, paketAnjing, slot15)).id, n = (await nginep(naya, oyen, 18, 20)).id; for (const id of [g, n]) await ubahStatus(id, 'berjalan'); await terkirim()
  for (const id of [g, n]) await panggil(raka, 'select selesaikan_tugas($1)', [id]); expect(await terkirim()).toEqual([['naya', 'Kinta udah selesai', 'Udah bisa dijemput, ya.', `/pesanan/${g}`]])
})
test('uang balik: admin dikabari waktu dibuat, pelanggan waktu terkirim, tanpa nomor rekening', async () => {
  const id = await lunas(naya, (await nginep(naya, oyen, 18, 20)).id); await terkirim(); await panggil(naya, 'select batalkan_pesanan($1, 100)', [id])
  expect(await terkirim()).toEqual([['wulan', 'Ada uang yang harus dibalikin', 'Rp190.000 dari pesanan Oyen.', '/admin/uang']])
  await panggil(naya, 'select isi_tujuan_refund($1, $2)', [id, 'BCA 111222333 Naya']); expect(await terkirim()).toEqual([])
  await panggil(wulan, 'select admin_selesai_refund($1, $2, $2)', [id, 'BCA 111222333 Naya']); expect(await terkirim()).toEqual([['naya', 'Uangmu udah kami kirim', 'Rp190.000 buat pesanan Oyen.', `/pesanan/${id}`]])
})
test('uang masuk setelah pesanannya ditutup: pelanggan diberi tahu', async () => {
  const id = (await nginep(naya, oyen, 18, 20)).id, o = (await panggil(naya, 'select * from mulai_bayar($1)', [id]))[0]
  await u.db.query(`update pesanan set ditahan_sampai = now() - interval '1 second' where id = $1`, [id]); await nginep(dimas, bubu, 18, 20)
  await u.sebagaiServer((t) => t.query(`select terapkan_pembayaran($1, 'lunas', $2, 'SP', 'trx')`, [o.order_id, o.jumlah]))
  expect(await terkirim()).toEqual([['wulan', 'Ada uang yang harus dibalikin', 'Rp190.000 dari pesanan Oyen.', '/admin/uang'], ['naya', 'Uangmu kami balikin penuh', 'Uangnya masuk setelah pesanan Oyen ditutup. Tulis mau dikirim ke mana, ya.', `/pesanan/${id}`]])
})
test('dibatalkan admin: satu notifikasi dengan alasannya', async () => {
  const id = await lunas(naya, (await nginep(naya, oyen, 18, 20)).id); await terkirim(); await panggil(wulan, 'select admin_batalkan($1, $2)', [id, 'AC kamarnya rusak.'])
  expect((await terkirim()).filter(([ke]) => ke === 'naya')).toEqual([['naya', 'Kabar Oyen', 'Maaf, pesanannya terpaksa kami batalin. AC kamarnya rusak.', `/pesanan/${id}`]])
})
test('vaksin ditolak dikabari, yang diterima tidak', async () => {
  const v = (await u.db.query<Baris>('select id from vaksin where hewan_id = $1 order by jenis', [kinta])).rows
  await panggil(wulan, `select admin_nilai_vaksin($1, 'terverifikasi')`, [v[0].id]); expect(await terkirim()).toEqual([])
  for (let i = 0; i < 2; i++) await panggil(wulan, `select admin_nilai_vaksin($1, 'ditolak')`, [v[1].id]); expect(await terkirim()).toEqual([['naya', 'Catatan vaksin Kinta belum bisa dipakai', 'Cek lagi foto dan tanggalnya, terus catat ulang.', '/anabul']])
})
test('petugas yang ditunjuk dikabari, yang mengambil sendiri tidak', async () => {
  const id = (await mandi(naya, kinta, paketAnjing, slot15)).id; await ubahStatus(id, 'dikonfirmasi'); await terkirim()
  await panggil(wulan, 'select admin_pilih_petugas($1, $2)', [id, raka]); expect(await terkirim()).toEqual([['raka', 'Tugas baru buat kamu', `Kinta, Mandi, ${await tgl(15)} jam 09.00.`, '/tugas']])
  await panggil(wulan, 'select admin_pilih_petugas($1, $2)', [id, wulan]); expect(await terkirim()).toEqual([])
  await ubahStatus(id, 'berjalan'); await terkirim(); await panggil(wulan, 'select admin_pilih_petugas($1, $2)', [id, raka]); expect((await terkirim()).map(([ke, judul]) => [ke, judul])).toEqual([['raka', 'Tugas baru buat kamu']]) // digantikan di tengah nginep
})
test('pengingat besok: cuma yang sudah pasti dan jadwalnya besok', async () => {
  const g = (await mandi(dimas, bubu, paketKucing, slot9)).id, n = (await nginep(naya, oyen, 18, 20)).id, lain = (await mandi(naya, kinta, paketAnjing, slot15)).id
  for (const id of [g, n, lain]) await ubahStatus(id, 'dikonfirmasi')
  await u.db.query(`update slot_grooming set mulai = (${HARI} + 1 + time '00:30') at time zone 'Asia/Jakarta' where id = $1`, [slot9]); await u.db.query(`update pesanan_penitipan set masuk = ${HARI} + 1 where pesanan_id = $1`, [n]); await terkirim()
  await u.db.query('select ingatkan_besok()')
  expect((await terkirim()).sort()).toEqual([['dimas', 'Besok jadwalnya Bubu', `Mandi kucing, ${await tgl(1)} jam 00.30.`, `/pesanan/${g}`], ['naya', 'Besok jadwalnya Oyen', `Dekat jendela, ${await tgl(1)} sampai ${await tgl(20)}. Bawa buku vaksinnya, ya.`, `/pesanan/${n}`]])
  await ubahStatus(n, 'batal'); await ubahStatus(g, 'berjalan'); await terkirim(); await u.db.query('select ingatkan_besok()'); expect(await terkirim()).toEqual([])
})
test('HP yang dipakai bergantian cuma menerima punya akun terakhir', async () => {
  await daftar(dimas, T('naya')); const id = await lunas(naya, (await nginep(naya, oyen, 18, 20)).id); expect((await terkirim()).map(([ke]) => ke)).toEqual(['wulan']); expect(await u.galat(panggil(naya, 'select lepas_perangkat($1)', [T('naya')]))).toBe('LOLOS')
  expect((await satu('select pemilik from perangkat where token = $1', [T('naya')])).pemilik).toBe(dimas) // bukan miliknya lagi, jadi tidak terlepas
  await daftar(naya, T('naya')); await daftar(naya, T('tablet')); await panggil(naya, 'select lepas_perangkat($1)', [T('naya')]); await ubahStatus(id, 'berjalan'); await panggil(raka, 'select kirim_kabar($1, $2, null, null, null, null)', [id, 'Tidur.']); expect((await terkirim()).map(([ke]) => ke)).toEqual(['tablet'])
})
test('HP yang 90 hari tidak membuka aplikasi dilewati, dan satu akun paling banyak 10 HP', async () => {
  await u.db.query(`update perangkat set diperbarui_pada = now() - interval '91 days' where token = $1`, [T('naya')]); await lunas(naya, (await nginep(naya, oyen, 18, 20)).id); expect((await terkirim()).map(([ke]) => ke)).toEqual(['wulan'])
  for (let i = 0; i < 12; i++) await daftar(naya, T(`hp${i}`)); expect((await satu('select count(*)::int n from perangkat where pemilik = $1', [naya])).n).toBe(10)
})
test('pengirimnya rusak: pembayaran dan kabar tetap tersimpan', async () => {
  await u.db.exec('drop function net.http_post'); const id = await lunas(naya, (await nginep(naya, oyen, 18, 20)).id); expect((await satu('select status from pesanan where id = $1', [id])).status).toBe('dikonfirmasi')
  await ubahStatus(id, 'berjalan'); await panggil(raka, 'select kirim_kabar($1, $2, null, null, null, null)', [id, 'Tidur.']); expect((await satu('select count(*)::int n from kabar')).n).toBe(1)
})
test('hapus akun ikut menghapus alamat HP-nya', async () => { await hapusAkun(naya); expect((await u.db.query<Baris>('select token from perangkat order by token')).rows.map((r) => r.token)).toEqual([T('dimas'), T('raka'), T('wulan')]) })

test('panduan hapus akun lewat email: perintah di docs/rilis.md benar-benar jalan', async () => {
  const sql = [...readFileSync(new URL('../docs/rilis.md', import.meta.url), 'utf8').matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1]).filter((s) => s.includes('EMAIL_PELANGGAN')); expect(sql).toHaveLength(2)
  const [cek, hapus] = sql.map((s) => (email: string) => u.db.exec(s.replaceAll('EMAIL_PELANGGAN', email)))
  const id = (await nginep(naya, oyen, 18, 20)).id; await ubahStatus(id, 'berjalan'); await panggil(raka, 'select kirim_kabar($1, $2, null, null, null, null)', [id, 'Tidur.'])
  expect(await u.galat(cek('naya@contoh.id'))).toBe('MASIH_ADA_PESANAN'); expect(await u.galat(hapus('naya@contoh.id'))).toBe('MASIH_ADA_PESANAN'); await ubahStatus(id, 'selesai')
  expect((await cek('NAYA@contoh.id')).at(-1)!.rows.map((r) => r.folder)).toEqual([`hewan/${naya}`, `vaksin/${naya}`, `kabar/${id}`]); expect((await cek('salah@contoh.id')).at(-1)!.rows).toEqual([])
  await hapus('salah@contoh.id'); expect((await satu('select count(*)::int n from auth.users')).n).toBe(4)
  await hapus('naya@contoh.id'); expect((await satu('select (select count(*)::int from auth.users where id = $1) akun, (select count(*)::int from kabar) kabar, (select count(*)::int from hewan where pemilik_id = $1) hewan, (select count(*)::int from pesanan) pesanan', [naya]))).toEqual({ akun: 0, kabar: 0, hewan: 0, pesanan: 1 })
})
