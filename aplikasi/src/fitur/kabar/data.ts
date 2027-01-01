import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type Makan = 'habis' | 'sisa' | 'nggak_mau'
export type BuangAir = 'normal' | 'belum' | 'nggak_normal'
export type Kabar = { id: string; nama_petugas: string; isi: string; foto_path: string | null; berat_kg: number | null; makan: Makan | null; buang_air: BuangAir | null; dibuat_pada: string }
export const NAMA_MAKAN: Record<Makan, string> = { habis: 'Habis', sisa: 'Sisa', nggak_mau: 'Nggak mau' }
export const NAMA_BUANG_AIR: Record<BuangAir, string> = { normal: 'Normal', belum: 'Belum', nggak_normal: 'Nggak normal' }

/** Kabar satu pesanan, yang terbaru dulu. pantau: muat ulang tiap menit. */
export const useKabar = (pesananId: string | undefined, pantau = false) => useQuery({
  queryKey: ['kabar', pesananId], enabled: pesananId !== undefined, refetchInterval: pantau ? 60_000 : false,
  queryFn: async () => {
    const { data, error } = await supabase.from('kabar').select('id, nama_petugas, isi, foto_path, berat_kg, makan, buang_air, dibuat_pada').eq('pesanan_id', pesananId!).order('dibuat_pada', { ascending: false })
    if (error) throw error
    return data as Kabar[]
  },
})
