import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { JenisHewan, JenisVaksin, Vaksin } from './vaksin'

export type IsiAnabul = {
  nama: string; jenis: JenisHewan; ras: string; kelamin: 'jantan' | 'betina'; lahir: string; berat_kg: number; bulu_tebal: boolean
  alergi: string | null; catatan: string | null; foto_path: string | null; kontak_darurat: string | null; dokter: string | null; izin_darurat: string | null
}
export type Anabul = IsiAnabul & { id: string }
const KOLOM = 'id, nama, jenis, ras, kelamin, lahir, berat_kg, bulu_tebal, alergi, catatan, foto_path, kontak_darurat, dokter, izin_darurat'

export const useAnabul = () => useQuery({
  queryKey: ['hewan'],
  queryFn: async () => {
    const { data, error } = await supabase.from('hewan').select(KOLOM).is('diarsipkan_pada', null).order('dibuat_pada')
    if (error) throw error
    return data as Anabul[]
  },
})

export const useVaksin = (hewanId: string) => useQuery({
  queryKey: ['vaksin', hewanId],
  queryFn: async () => {
    const { data, error } = await supabase.from('vaksin').select('id, jenis, berlaku_sampai, status').eq('hewan_id', hewanId)
    if (error) throw error
    return data as Vaksin[]
  },
})

/** Vaksin wajib yang belum ada atau habis sebelum `sampai`. Aturannya di database. */
export const useVaksinKurang = (hewanId: string | undefined, sampai: string | null) => useQuery({
  queryKey: ['vaksin', hewanId, 'kurang', sampai], enabled: hewanId !== undefined && sampai !== null,
  queryFn: async () => {
    const { data, error } = await supabase.rpc('vaksin_kurang', { p_hewan: hewanId, p_sampai: sampai })
    if (error) throw error
    return data as JenisVaksin[]
  },
})

/** Mutasi yang memuat ulang `kunci` setelah selesai. */
function useUbah<T>(kunci: string, kerja: (isi: T) => PromiseLike<{ error: unknown }>) {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (isi: T) => { const { error } = await kerja(isi); if (error) throw error },
    onSuccess: () => kueri.invalidateQueries({ queryKey: [kunci] }),
  })
}

export const useSimpanAnabul = () => useUbah('hewan', ({ id, pemilik, isi }: { id?: string; pemilik: string; isi: IsiAnabul }) =>
  (id ? supabase.from('hewan').update(isi).eq('id', id) : supabase.from('hewan').insert({ ...isi, pemilik_id: pemilik })))
export const useArsipkanAnabul = () => useUbah('hewan', (id: string) => supabase.rpc('arsipkan_hewan', { p_hewan: id }))
export const useTambahVaksin = () => useUbah('vaksin', (isi: { hewan_id: string; jenis: JenisVaksin; diberikan_pada: string; berlaku_sampai: string; bukti_path: string | null }) =>
  supabase.from('vaksin').insert(isi))
export const useHapusVaksin = () => useUbah('vaksin', (id: string) => supabase.from('vaksin').delete().eq('id', id))
