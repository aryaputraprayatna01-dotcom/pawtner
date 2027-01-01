// Tanggal disimpan sebagai 'YYYY-MM-DD' menurut WIB. Jakarta selalu UTC+7, jadi cukup digeser.
const WIB = 7 * 3_600_000
const HARI = 86_400_000
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export const hariIni = (sekarang = new Date()) => new Date(sekarang.getTime() + WIB).toISOString().slice(0, 10)
export const tambahHari = (tgl: string, n: number) => new Date(Date.parse(tgl) + n * HARI).toISOString().slice(0, 10)
export const selisihHari = (dari: string, sampai: string) => (Date.parse(sampai) - Date.parse(dari)) / HARI
export const namaBulan = (tgl: string) => BULAN[Number(tgl.slice(5, 7)) - 1]
export const tulisTanggal = (tgl: string) => `${Number(tgl.slice(8, 10))} ${namaBulan(tgl)}`
export const tulisJam = (iso: string) => new Date(Date.parse(iso) + WIB).toISOString().slice(11, 16).replace(':', '.')

/** Malam ke berapa dari berapa, atau null kalau hari itu tidak sedang nginep. */
export function malamKe(masuk: string, pulang: string, hari: string) {
  if (hari < masuk || hari >= pulang) return null
  return { ke: selisihHari(masuk, hari) + 1, total: selisihHari(masuk, pulang) }
}
