import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { JenisHewan, JenisVaksin } from '@/fitur/anabul/vaksin'
import type { BuangAir, Makan } from '@/fitur/kabar/data'
import { supabase } from '@/lib/supabase'
import { selisihHari, tulisTanggal } from '@/lib/tanggal'

export type Tugas = {
  pesanan_id: string; jenis: 'grooming' | 'penitipan'; status: 'dikonfirmasi' | 'berjalan' | 'selesai'; petugas_id: string | null; nama_petugas: string | null
  nama_hewan: string; jenis_hewan: JenisHewan | null; ras: string | null; foto_path: string | null; berat_kg: number | null
  alergi: string | null; catatan_hewan: string | null; kontak_darurat: string | null; dokter: string | null; izin_darurat: string | null
  catatan: string | null; nama_item: string; durasi_menit: number | null; mulai: string | null; masuk: string | null; pulang: string | null
  nama_pemilik: string | null; telepon: string | null; vaksin_kurang: JenisVaksin[]; kabar_hari_ini: number; berat_terakhir: number | null
}

/** Tugas hari ini. Dimuat ulang tiap menit, karena petugas lain dan pelanggan bisa mengubahnya. */
export const useTugas = () => useQuery({
  queryKey: ['tugas'], refetchInterval: 60_000,
  queryFn: async () => { const { data, error } = await supabase.rpc('tugas'); if (error) throw error; return data as Tugas[] },
})

/** Yang nginep beres kalau hari ini sudah dikabari, kecuali hari ini dijemput. */
export const sudahBeres = (t: Tugas, hari: string) => t.status === 'selesai' || (t.status === 'berjalan' && t.pulang !== null && t.pulang > hari && t.kabar_hari_ini > 0)

export function kerjaan(t: Tugas, hari: string): string {
  if (t.status === 'selesai') return 'Udah selesai'
  if (t.masuk === null || t.pulang === null) return t.status === 'berjalan' ? `${t.nama_item}, lagi dikerjain` : `${t.nama_item}, sekitar ${t.durasi_menit} menit`
  if (t.status === 'dikonfirmasi') return t.masuk === hari ? `Datang hari ini, ${selisihHari(t.masuk, t.pulang)} malam di ${t.nama_item}` : `Harusnya datang ${tulisTanggal(t.masuk)}`
  if (t.pulang <= hari) return t.pulang === hari ? 'Dijemput hari ini' : `Harusnya dijemput ${tulisTanggal(t.pulang)}`
  return t.kabar_hari_ini > 0 ? 'Udah dikabarin hari ini' : 'Timbang sama foto'
}

/** Sudah boleh ditutup karena tidak datang? Yang memutuskan tetap database. */
export const lewatWaktunya = (t: Tugas, hari: string) => t.status === 'dikonfirmasi' && (t.mulai ? Date.parse(t.mulai) + 3_600_000 < Date.now() : t.masuk! < hari)

/** Langkah petugas: mulai_tugas, selesaikan_tugas, atau tidak_datang. */
export function useLangkah() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async ({ langkah, id }: { langkah: 'mulai_tugas' | 'selesaikan_tugas' | 'tidak_datang'; id: string }) => { const { error } = await supabase.rpc(langkah, { p_pesanan: id }); if (error) throw error },
    onSettled: () => kueri.invalidateQueries({ queryKey: ['tugas'] }), // gagal pun dimuat ulang: mungkin keduluan
  })
}

export type IsiKabar = { id: string; isi: string; foto: string | null; berat: number | null; makan: Makan | null; buangAir: BuangAir | null }
export function useKirimKabar() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (k: IsiKabar) => {
      const { error } = await supabase.rpc('kirim_kabar', { p_pesanan: k.id, p_isi: k.isi, p_foto: k.foto, p_berat: k.berat, p_makan: k.makan, p_buang_air: k.buangAir })
      if (error) throw error
    },
    onSuccess: (_, k) => Promise.all([kueri.invalidateQueries({ queryKey: ['tugas'] }), kueri.invalidateQueries({ queryKey: ['kabar', k.id] })]),
  })
}
