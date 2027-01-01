import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { JenisHewan, JenisVaksin } from '@/fitur/anabul/vaksin'
import { supabase } from '@/lib/supabase'

export type PesananAdmin = {
  id: string; jenis: 'grooming' | 'penitipan'; status: 'menunggu_bayar' | 'dikonfirmasi' | 'berjalan' | 'selesai' | 'batal'; total: number; nama_hewan: string; nama_item: string
  mulai: string | null; masuk: string | null; pulang: string | null; catatan: string | null; nama_pemilik: string | null; telepon: string | null
  petugas_id: string | null; nama_petugas: string | null; bayar_status: 'menunggu' | 'lunas' | 'gagal' | null; refund_jumlah: number | null; refund_status: string | null
}
export type Refund = {
  pesanan_id: string; jumlah: number; persen: number; alasan: string; status: 'menunggu' | 'manual' | 'selesai'; tujuan: string | null; dibuat_pada: string; selesai_pada: string | null
  nama_hewan: string; nama_pemilik: string | null; telepon: string | null
}
export type VaksinAdmin = { id: string; jenis: JenisVaksin; diberikan_pada: string; berlaku_sampai: string; bukti_path: string | null; nama_hewan: string; nama_pemilik: string | null; telepon: string | null; nginep_mulai: string | null }
export type Petugas = { id: string; nama: string; email: string; peran: 'petugas' | 'admin' }
export type Laporan = { jenis: 'grooming' | 'penitipan'; pesanan: number; masuk: number; balik: number }
export type Paket = { id: string; lokasi_id: string; nama: string; isi: string; jenis: JenisHewan; berat_min: number; berat_max: number; cukur: boolean; harga: number; durasi_menit: number; aktif: boolean }
export type Kamar = { id: string; lokasi_id: string; nama: string; isi: string; jenis: JenisHewan; harga_malam: number; jumlah: number; aktif: boolean }
export type Jam = { hari: number; jam: string; kapasitas: number }
export type Libur = { tanggal: string; ket: string | null }

/** Semua baca admin: fungsi database yang menolak selain admin. */
export const useRpc = <T>(nama: string, args: Record<string, unknown> = {}) => useQuery({
  queryKey: ['admin', nama, args],
  queryFn: async () => { const { data, error } = await supabase.rpc(nama, args); if (error) throw error; return data as T[] },
})
/** Semua baris satu tabel katalog. Admin juga melihat yang disembunyikan. */
export const useTabel = <T>(tabel: string, kolom: string, urut: string) => useQuery({
  queryKey: ['admin', tabel],
  queryFn: async () => { const { data, error } = await supabase.from(tabel).select(kolom).order(urut); if (error) throw error; return data as T[] },
})
/** Semua tulis admin. Satu perubahan bisa kelihatan di banyak layar, jadi semuanya dimuat ulang. */
export function useUbah() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (kerja: () => PromiseLike<{ error: unknown }>) => { const { error } = await kerja(); if (error) throw error },
    onSettled: () => kueri.invalidateQueries(),
  })
}

/** '95.000' -> 95000. Titik cuma pemisah ribuan, jadi '4.5' ditolak, bukan jadi 45. */
export const bacaAngka = (t: string) => (/^(\d{1,9}|\d{1,3}(\.\d{3}){1,2})$/.test(t.trim()) ? Number(t.trim().replaceAll('.', '')) : null)
