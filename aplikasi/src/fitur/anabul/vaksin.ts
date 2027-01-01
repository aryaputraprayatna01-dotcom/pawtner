import { selisihHari, tambahTahun } from '@/lib/tanggal'

// Aturan kesehatan di berkas ini bersumber dari acuan/SUMBER.md. Harus ditinjau dokter hewan sebelum rilis.
export type JenisHewan = 'kucing' | 'anjing'
export type JenisVaksin = 'flu_kucing' | 'panleu' | 'rabies' | 'distemper_parvo' | 'lepto'
export type Vaksin = { id: string; jenis: JenisVaksin; berlaku_sampai: string; status: string }

export const NAMA_VAKSIN: Record<JenisVaksin, string> = {
  flu_kucing: 'Flu kucing', panleu: 'Panleu', rabies: 'Rabies', distemper_parvo: 'Distemper dan parvo', lepto: 'Lepto',
}
export const VAKSIN_BUAT: Record<JenisHewan, JenisVaksin[]> = { kucing: ['flu_kucing', 'rabies', 'panleu'], anjing: ['distemper_parvo', 'rabies', 'lepto'] }

/** Usulan masa berlaku menurut WSAVA. Pemilik tetap mencocokkan dengan buku vaksinnya. */
export function saranBerlaku(jenis: JenisVaksin, diberikan: string, lahir: string) {
  const tigaTahunan = jenis === 'panleu' || jenis === 'distemper_parvo'
  return tambahTahun(diberikan, tigaTahunan && diberikan >= tambahTahun(lahir, 1) ? 3 : 1)
}

export function ringkasVaksin(jenis: JenisHewan, vaksin: Vaksin[], hari: string) {
  return VAKSIN_BUAT[jenis].map((j) => {
    const sampai = vaksin.filter((v) => v.jenis === j && v.status !== 'ditolak').map((v) => v.berlaku_sampai).sort().at(-1) ?? null
    return { jenis: j, sampai, status: sampai === null ? 'belum' as const : sampai < hari ? 'habis' as const : 'aman' as const }
  })
}

export function tulisUmur(lahir: string, hari: string) {
  const bulan = (Number(hari.slice(0, 4)) - Number(lahir.slice(0, 4))) * 12 + Number(hari.slice(5, 7)) - Number(lahir.slice(5, 7)) - (hari.slice(8) < lahir.slice(8) ? 1 : 0)
  if (bulan < 1 || selisihHari(lahir, hari) < 1) return 'Belum sebulan'
  return bulan < 12 ? `${bulan} bulan` : `${Math.floor(bulan / 12)} tahun`
}

/** '4,8' -> 4.8. Null kalau bukan angka 0,1 sampai 99,9. */
export function bacaBerat(t: string) {
  if (!/^\d{1,2}([.,]\d+)?$/.test(t.trim())) return null
  const n = Math.round(Number(t.trim().replace(',', '.')) * 10) / 10
  return n > 0 && n < 100 ? n : null
}
export const tulisBerat = (n: number) => `${String(n).replace('.', ',')} kg`

export const buluTebal = (ras: string) => /kintamani|pomeranian|husky|golden retriever|persia/i.test(ras)
