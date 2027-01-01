import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { JenisHewan } from '@/fitur/anabul/vaksin'
import { supabase } from '@/lib/supabase'

export type Kamar = { id: string; nama: string; isi: string; harga_malam: number; foto: string | null }
export type PesananBaru =
  | { jenis: 'penitipan'; hewan: string; tipe: string; masuk: string; pulang: string; catatan: string }
  | { jenis: 'grooming'; hewan: string; paket: string; slot: string; catatan: string }

export const useKamar = (jenis: JenisHewan | undefined) => useQuery({
  queryKey: ['kamar', jenis], enabled: jenis !== undefined,
  queryFn: async () => {
    const { data, error } = await supabase.from('tipe_kamar').select('id, nama, isi, harga_malam, foto').eq('jenis', jenis!).order('harga_malam', { ascending: false })
    if (error) throw error
    return data as Kamar[]
  },
})

/** Sisa kamar per malam. */
export const useKetersediaanKamar = (tipeId: string | undefined, dari: string, sampai: string) => useQuery({
  queryKey: ['ketersediaan', 'kamar', tipeId, dari, sampai], enabled: tipeId !== undefined,
  queryFn: async () => {
    const { data, error } = await supabase.rpc('ketersediaan_kamar', { p_tipe: tipeId, p_dari: dari, p_sampai: sampai })
    if (error) throw error
    return data as { tanggal: string; sisa: number }[]
  },
})

export type Paket = { id: string; lokasi_id: string; nama: string; isi: string; harga: number }
/** Paket yang cocok dengan jenis, berat, dan bulunya. Yang menyaring database. */
export const usePaket = (hewanId: string | undefined) => useQuery({
  queryKey: ['hewan', hewanId, 'paket'], enabled: hewanId !== undefined,
  queryFn: async () => {
    const { data, error } = await supabase.rpc('daftar_paket', { p_hewan: hewanId })
    if (error) throw error
    return data as Paket[]
  },
})

export const useSlot = (lokasiId: string | undefined, tgl: string) => useQuery({
  queryKey: ['ketersediaan', 'slot', lokasiId, tgl], enabled: lokasiId !== undefined,
  queryFn: async () => {
    const { data, error } = await supabase.rpc('ketersediaan_slot', { p_lokasi: lokasiId, p_dari: tgl, p_sampai: tgl })
    if (error) throw error
    return (data as { slot_id: string; mulai: string; sisa: number }[]).filter((s) => Date.parse(s.mulai) > Date.now())
  },
})

/** Harga termurah buat ditulis "Mulai Rp…" di beranda. */
export const useHargaMulai = () => useQuery({
  queryKey: ['harga-mulai'], staleTime: 60 * 60_000,
  queryFn: async () => {
    const [g, n] = await Promise.all([
      supabase.from('paket_grooming').select('harga').order('harga').limit(1), supabase.from('tipe_kamar').select('harga_malam').order('harga_malam').limit(1),
    ])
    if (g.error || n.error) throw g.error ?? n.error
    return { grooming: g.data[0]?.harga as number | undefined, nginep: n.data[0]?.harga_malam as number | undefined }
  },
})

export function useBuatPesanan() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (b: PesananBaru) => {
      const { data, error } = b.jenis === 'penitipan'
        ? await supabase.rpc('buat_pesanan_penitipan', { p_hewan: b.hewan, p_tipe: b.tipe, p_masuk: b.masuk, p_pulang: b.pulang, p_catatan: b.catatan })
        : await supabase.rpc('buat_pesanan_grooming', { p_hewan: b.hewan, p_paket: b.paket, p_slot: b.slot, p_catatan: b.catatan })
      if (error) throw error
      return data as { id: string }
    },
    // Berhasil atau gagal, sisa tempat di layar sudah basi.
    onSettled: () => Promise.all([kueri.invalidateQueries({ queryKey: ['ketersediaan'] }), kueri.invalidateQueries({ queryKey: ['pesanan'] })]),
  })
}
