import { useSyncExternalStore } from 'react'

// Tanggal disimpan sebagai 'YYYY-MM-DD' menurut WIB. Jakarta selalu UTC+7, jadi cukup digeser.
const WIB = 7 * 3_600_000
const HARI = 86_400_000
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export const hariIni = (sekarang = new Date()) => new Date(sekarang.getTime() + WIB).toISOString().slice(0, 10)
/** hariIni() buat layar: ikut berganti lewat tengah malam, walau layarnya dibiarkan terbuka. */
export const useHari = () => useSyncExternalStore(tiapSetengahMenit, () => hariIni())
const tiapSetengahMenit = (ubah: () => void) => { const jam = setInterval(ubah, 30_000); return () => clearInterval(jam) }
export const tambahHari = (tgl: string, n: number) => new Date(Date.parse(tgl) + n * HARI).toISOString().slice(0, 10)
export const selisihHari = (dari: string, sampai: string) => (Date.parse(sampai) - Date.parse(dari)) / HARI
export const namaBulan = (tgl: string) => BULAN[Number(tgl.slice(5, 7)) - 1]
export const tulisTanggal = (tgl: string) => `${Number(tgl.slice(8, 10))} ${namaBulan(tgl)}`
export const namaHariLengkap = (tgl: string) => ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date(tgl).getUTCDay()]
export const namaHari = (tgl: string) => namaHariLengkap(tgl).slice(0, 3)
/** '19–23 Januari', atau '30 Januari–2 Februari' */
export const tulisRentang = (dari: string, sampai: string) => `${dari.slice(0, 7) === sampai.slice(0, 7) ? Number(dari.slice(8)) : tulisTanggal(dari)}–${tulisTanggal(sampai)}`
/** 'hari ini', 'besok', atau 'Sabtu, 16 Januari' */
export const tulisKapan = (tgl: string, hari: string) => (tgl === hari ? 'hari ini' : tgl === tambahHari(hari, 1) ? 'besok' : `${namaHariLengkap(tgl)}, ${tulisTanggal(tgl)}`)
export const tulisJam = (iso: string) => new Date(Date.parse(iso) + WIB).toISOString().slice(11, 16).replace(':', '.')

/** Malam ke berapa dari berapa, atau null kalau hari itu tidak sedang nginep. */
export function malamKe(masuk: string, pulang: string, hari: string) {
  if (hari < masuk || hari >= pulang) return null
  return { ke: selisihHari(masuk, hari) + 1, total: selisihHari(masuk, pulang) }
}

/** 29 Februari ditambah setahun jadi 28 Februari. */
export function tambahTahun(tgl: string, n: number) {
  const calon = `${Number(tgl.slice(0, 4)) + n}${tgl.slice(4)}`
  return nyata(calon) ? calon : `${calon.slice(0, 8)}28`
}
const nyata = (tgl: string) => !Number.isNaN(Date.parse(tgl)) && new Date(Date.parse(tgl)).toISOString().startsWith(tgl)

/** Isian tanggal 'DD/MM/YYYY': cukup ketik angka. */
export const ketikTanggal = (t: string) => t.replace(/\D/g, '').slice(0, 8).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2')
export const isianTanggal = (tgl: string) => tgl.split('-').reverse().join('/')
export function bacaTanggal(t: string) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(t)) return null
  const tgl = isianTanggal(t.replaceAll('/', '-')).replaceAll('/', '-')
  return nyata(tgl) ? tgl : null
}
/** 'Agu 2027' */
export const bulanPendek = (tgl: string) => `${namaBulan(tgl).slice(0, 3)} ${tgl.slice(0, 4)}`
