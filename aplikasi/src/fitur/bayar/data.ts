import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import * as Linking from 'expo-linking'
import * as WebBrowser from 'expo-web-browser'
import type { Pesanan } from '@/fitur/pesanan/data'
import { supabase } from '@/lib/supabase'

type Jawaban = { galat?: string; halaman?: string; status?: string }
async function minta(aksi: 'mulai' | 'cek' | 'refund', pesanan: string, kembali?: string) {
  const { data, error } = await supabase.functions.invoke('bayar', { body: { aksi, pesanan, kembali } })
  if (error) throw error
  const j = data as Jawaban
  if (j.galat) throw new Error(j.galat)
  return j
}
const segarkan = (kueri: QueryClient) => Promise.all([kueri.invalidateQueries({ queryKey: ['pesanan'] }), kueri.invalidateQueries({ queryKey: ['ketersediaan'] })])

/** Buka halaman Midtrans, lalu tanya hasilnya. Cara halamannya ditutup tidak bisa dipercaya sebagai tanda lunas. */
export function useBayar() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const kembali = Linking.createURL(`/pesanan/${id}`)
      const { halaman } = await minta('mulai', id, kembali)
      await WebBrowser.openAuthSessionAsync(halaman!, kembali)
      return (await minta('cek', id)).status
    },
    onSettled: () => segarkan(kueri),
  })
}

/** Jaga-jaga kalau kabar dari Midtrans tidak sampai: selama tagihannya belum jelas, tanya sendiri. */
export function useCekBayar(p: Pesanan) {
  const kueri = useQueryClient()
  const menunggu = p.status_tampil === 'menunggu_bayar'
  return useQuery({
    queryKey: ['cek-bayar', p.id], enabled: p.bayar_status === 'menunggu' || (p.bayar_status === 'gagal' && (menunggu || p.status_tampil === 'kedaluwarsa')),
    staleTime: 0, refetchInterval: menunggu ? 5000 : false,
    queryFn: async () => {
      const { status } = await minta('cek', p.id)
      if (status !== 'tunggu' && !(status === 'gagal' && p.bayar_status === 'gagal')) void segarkan(kueri)
      return status ?? null
    },
  })
}

/** Refund yang masih menunggu dikirim lagi tiap layarnya dibuka. Aman diulang. */
export function useKirimRefund(p: Pesanan) {
  const kueri = useQueryClient()
  return useQuery({
    queryKey: ['kirim-refund', p.id], enabled: p.refund_status === 'menunggu', staleTime: 0,
    queryFn: async () => {
      const { status } = await minta('refund', p.id)
      if (status !== 'menunggu') void segarkan(kueri)
      return status ?? null
    },
  })
}

export const useHitungRefund = (id: string, buka: boolean) => useQuery({
  queryKey: ['hitung-refund', id], enabled: buka, staleTime: 0, gcTime: 0,
  queryFn: async () => {
    const { data, error } = await supabase.rpc('hitung_refund', { p_pesanan: id })
    if (error) throw error
    return (data as { persen: number; jumlah: number }[])[0]
  },
})

export function useBatalkanLunas() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, persen }: { id: string; persen: number }) => { const { error } = await supabase.rpc('batalkan_pesanan', { p_pesanan: id, p_persen: persen }); if (error) throw error },
    onError: () => kueri.invalidateQueries({ queryKey: ['hitung-refund'] }), // angkanya mungkin sudah berubah
    onSettled: () => segarkan(kueri),
  })
}

export function useGantiJadwal() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (b: { id: string; slot: string | null; masuk: string | null }) => { const { error } = await supabase.rpc('ganti_jadwal', { p_pesanan: b.id, p_slot: b.slot, p_masuk: b.masuk }); if (error) throw error },
    onSettled: () => segarkan(kueri),
  })
}
