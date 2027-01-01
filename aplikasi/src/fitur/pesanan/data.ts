import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { hariIni, tulisJam, tulisKapan } from '@/lib/tanggal'

export type Status = 'menunggu_bayar' | 'dikonfirmasi' | 'berjalan' | 'selesai' | 'batal' | 'kedaluwarsa'
export type Pesanan = {
  id: string; jenis: 'grooming' | 'penitipan'; status_tampil: Status; total: number; sisa_detik: number
  hewan_id: string | null; nama_hewan: string; nama_item: string; mulai: string | null; masuk: string | null; pulang: string | null; catatan: string | null
  lokasi_id: string; tipe_kamar_id: string | null; sudah_ganti: boolean
  bayar_status: 'menunggu' | 'lunas' | 'gagal' | null; refund_jumlah: number | null; refund_status: 'menunggu' | 'selesai' | 'manual' | null; refund_tujuan: string | null; dibuat_pada: string
}
export const NAMA_STATUS: Record<Status, string> = {
  menunggu_bayar: 'Tunggu dibayar', dikonfirmasi: 'Udah pasti', berjalan: 'Lagi jalan', selesai: 'Selesai', batal: 'Dibatalin', kedaluwarsa: 'Waktunya habis',
}
export const masihJalan = (p: Pesanan) => ['menunggu_bayar', 'dikonfirmasi', 'berjalan'].includes(p.status_tampil)

/** Tagihannya sudah dibuka tapi belum jelas. Yang dibayar di detik terakhir kabarnya bisa datang setelah waktunya habis. */
export const perluDipantau = (p: Pesanan, kini: number) =>
  (p.status_tampil === 'menunggu_bayar' && p.bayar_status !== null) || (p.status_tampil === 'kedaluwarsa' && p.bayar_status === 'menunggu' && kini - Date.parse(p.dibuat_pada) < 30 * 60_000)

/** pantau: muat ulang tiap 5 detik selama ada yang perlu dipantau. */
export const usePesananSaya = (pantau = false) => useQuery({
  queryKey: ['pesanan'],
  refetchInterval: (q) => (pantau && (q.state.data as Pesanan[] | undefined)?.some((p) => perluDipantau(p, Date.now())) ? 5000 : false),
  queryFn: async () => {
    const { data, error } = await supabase.from('pesanan_saya')
      .select('id, jenis, status_tampil, total, sisa_detik, hewan_id, nama_hewan, nama_item, mulai, masuk, pulang, catatan, lokasi_id, tipe_kamar_id, sudah_ganti, bayar_status, refund_jumlah, refund_status, refund_tujuan, dibuat_pada').order('dibuat_pada', { ascending: false })
    if (error) throw error
    return data as Pesanan[]
  },
})

export function useBatalkan() {
  const kueri = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.rpc('batalkan_belum_bayar', { p_pesanan: id }); if (error) throw error },
    onSettled: () => Promise.all([kueri.invalidateQueries({ queryKey: ['pesanan'] }), kueri.invalidateQueries({ queryKey: ['ketersediaan'] })]),
  })
}

export const tanggalPesanan = (p: Pesanan) => p.masuk ?? hariIni(new Date(p.mulai!))
export const sedangNginep = (p: Pesanan, hari: string) => p.masuk !== null && p.pulang !== null && ['dikonfirmasi', 'berjalan'].includes(p.status_tampil) && p.masuk <= hari && hari <= p.pulang

/** Jadwal yang belum lewat, paling dekat dulu. */
export const jadwalNanti = (p: Pesanan[], hari: string) =>
  p.filter((x) => ['dikonfirmasi', 'berjalan'].includes(x.status_tampil) && !sedangNginep(x, hari) && tanggalPesanan(x) >= hari).sort((a, b) => tanggalPesanan(a).localeCompare(tanggalPesanan(b)))

/** Yang paling penting buat ditaruh di atas beranda. */
export const pilihSorotan = (p: Pesanan[], hari: string): Pesanan | null =>
  p.find((x) => sedangNginep(x, hari)) ?? p.find((x) => x.status_tampil === 'menunggu_bayar') ?? jadwalNanti(p, hari)[0] ?? null

export const judulPesanan = (p: Pesanan, hari: string) => `${p.nama_hewan} ${p.jenis === 'grooming' ? 'mandi' : 'nginep'} ${tulisKapan(tanggalPesanan(p), hari)}`
/** Kurang dari 24 jam lagi. Nginep dihitung dari tengah malam WIB. Yang memutuskan tetap database. */
export const mepet = (p: Pesanan) => Date.parse(p.mulai ?? `${p.masuk}T00:00:00+07:00`) - Date.now() < 86_400_000
export const jamPesanan = (p: Pesanan) => (p.mulai ? `, jam ${tulisJam(p.mulai)}` : '')
