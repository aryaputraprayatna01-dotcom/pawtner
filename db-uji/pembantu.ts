// Isi toko dan langkah yang dipakai bareng oleh uji pesanan, pembayaran, dan batal.
import { siapkan, type Uji } from './siapkan'

export type Baris = Record<string, any>
// Diisi ulang oleh siapkanToko() sebelum tiap uji.
export let u: Uji, naya: string, dimas: string
export let oyen: string, bubu: string, kinta: string, bruno: string
export let kamar: string, slot9: string, slot15: string, paketAnjing: string, paketKucing: string

export const HARI = `(now() at time zone 'Asia/Jakarta')::date`
export const satu = async (sql: string, p: unknown[] = []) => (await u.db.query<Baris>(sql, p)).rows[0]
export const buatHewan = async (pemilik: string, nama: string, jenis: string, berat: number, tebal = false) => {
  const h = (await satu(`insert into hewan (pemilik_id, nama, jenis, ras, kelamin, lahir, berat_kg, bulu_tebal) values ($1, $2, $3, 'x', 'jantan', '2023-03-01', $4, $5) returning id`, [pemilik, nama, jenis, berat, tebal])).id
  for (const v of jenis === 'kucing' ? ['flu_kucing', 'panleu', 'rabies'] : ['distemper_parvo', 'rabies']) {
    await u.db.query(`insert into vaksin (hewan_id, jenis, diberikan_pada, berlaku_sampai) values ($1, $2, ${HARI} - 30, ${HARI} + 200)`, [h, v])
  }
  return h as string
}
/** Hari dihitung dari hari ini WIB: 18 berarti H+18. */
export const nginep = (uid: string, h: string, masuk: number, pulang: number, tipe = kamar) =>
  u.sebagai(uid, (t) => t.query<Baris>(`select * from buat_pesanan_penitipan($1, $2, ${HARI} + $3::int, ${HARI} + $4::int, null)`, [h, tipe, masuk, pulang])).then((r) => r.rows[0])
export const mandi = (uid: string, h: string, paket: string, slot: string) =>
  u.sebagai(uid, (t) => t.query<Baris>('select * from buat_pesanan_grooming($1, $2, $3, null)', [h, paket, slot])).then((r) => r.rows[0])
export const pesananSaya = (uid: string) => u.sebagai(uid, (t) => t.query<Baris>('select * from pesanan_saya order by dibuat_pada desc')).then((r) => r.rows)
export const batalkan = (uid: string, id: string) => u.sebagai(uid, (t) => t.query('select batalkan_belum_bayar($1)', [id]))
export const arsipkan = (uid: string, h: string) => u.sebagai(uid, (t) => t.query('select arsipkan_hewan($1)', [h]))
export const hapusAkun = (uid: string) => u.sebagai(uid, (t) => t.query('select hapus_akun()'))
export const lewatkanTahanan = (id: string) => u.db.query(`update pesanan set ditahan_sampai = now() - interval '1 second' where id = $1`, [id])
export const ubahStatus = (id: string, s: string) => u.db.query('update pesanan set status = $2 where id = $1', [id, s])
export const jumlahPesanan = async () => (await satu('select count(*)::int n from pesanan')).n

/** Dua pelanggan, empat anabul, satu kamar kucing, dua jam grooming. Semuanya cuma muat satu. */
export async function siapkanToko() {
  u = await siapkan()
  naya = await u.buatAkun('naya@contoh.id', 'Naya')
  dimas = await u.buatAkun('dimas@contoh.id', 'Dimas')
  oyen = await buatHewan(naya, 'Oyen', 'kucing', 4.8)
  kinta = await buatHewan(naya, 'Kinta', 'anjing', 11, true)
  bubu = await buatHewan(dimas, 'Bubu', 'kucing', 4)
  bruno = await buatHewan(dimas, 'Bruno', 'anjing', 12)
  const lokasi = (await satu(`insert into lokasi (nama, alamat) values ('Uji', 'Jl. Uji') returning id`)).id
  kamar = (await satu(`insert into tipe_kamar (lokasi_id, nama, isi, jenis, harga_malam, jumlah) values ($1, 'Dekat jendela', '', 'kucing', 95000, 1) returning id`, [lokasi])).id
  const slot = async (hari: number, jam: string) =>
    (await satu(`insert into slot_grooming (lokasi_id, mulai, kapasitas) values ($1, (${HARI} + $2::int + $3::time) at time zone 'Asia/Jakarta', 1) returning id`, [lokasi, hari, jam])).id
  slot9 = await slot(7, '09:00'); slot15 = await slot(15, '09:00')
  const paket = async (nama: string, jenis: string, cukur: boolean, min = 0, max = 15) =>
    (await satu(`insert into paket_grooming (lokasi_id, nama, isi, jenis, berat_min, berat_max, cukur, harga, durasi_menit) values ($1, $2, '', $3, $5, $6, $4, 110000, 90) returning id`, [lokasi, nama, jenis, cukur, min, max])).id
  paketAnjing = await paket('Mandi', 'anjing', false); paketKucing = await paket('Mandi kucing', 'kucing', false)
  await paket('Cukur', 'anjing', true); await paket('Mandi besar', 'anjing', false, 15, 60)
}
