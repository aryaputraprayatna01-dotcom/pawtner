import { selisihHari, tambahHari } from '@/lib/tanggal'

export type Rentang = { masuk: string | null; pulang: string | null }
export const KOSONG: Rentang = { masuk: null, pulang: null }

/** Ada malam penuh di antara dua tanggal? Malam di hari pulang tidak dihitung. */
export const adaPenuh = (masuk: string, pulang: string, penuh: ReadonlySet<string>) => [...penuh].some((p) => p >= masuk && p < pulang)

/** Ketukan di kalender. Mengembalikan rentang yang sama persis kalau tanggal itu tidak bisa dipilih. */
export function pilihTanggal(r: Rentang, tgl: string, penuh: ReadonlySet<string>): Rentang {
  if (r.masuk && !r.pulang && tgl > r.masuk && !adaPenuh(r.masuk, tgl, penuh)) return { masuk: r.masuk, pulang: tgl }
  return penuh.has(tgl) ? r : { masuk: tgl, pulang: null }
}

/** Sel kalender untuk 'YYYY-MM', mulai hari Senin. Null untuk sel kosong di depan. */
export function susunBulan(bulan: string): (string | null)[] {
  const awal = `${bulan}-01`
  const jumlah = selisihHari(awal, bulanGeser(bulan, 1) + '-01')
  const kosong = (new Date(awal).getUTCDay() + 6) % 7
  return [...Array<null>(kosong).fill(null), ...Array.from({ length: jumlah }, (_, i) => tambahHari(awal, i))]
}
export function bulanGeser(bulan: string, n: number) {
  const d = new Date(`${bulan}-01`)
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 7)
}
