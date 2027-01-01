import { screen, within } from '@testing-library/react-native'
import Beranda from '@/app/(pelanggan)/(tab)/index'
import RincianPesanan from '@/app/(pelanggan)/pesanan/[id]'
import { hapusAkun } from '@/fitur/akun/aksi'
import type { Pesanan } from '@/fitur/pesanan/data'
import { aturSesi, bekukanTanggal, bersihkan, jawab, SESI_NAYA, supabase, tampil } from '@/uji/tiruan'
import type { Kabar } from './data'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('@/fitur/akun/sesi', () => ({ useSesi: () => ({ sesi: { user: { id: 'naya' } }, memuat: false }) }))
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => ({ id: 'p1' }) }))

const nginep: Pesanan = {
  id: 'p1', jenis: 'penitipan', status_tampil: 'berjalan', total: 380000, sisa_detik: 0, hewan_id: 'h1', nama_hewan: 'Oyen', nama_item: 'Dekat jendela', mulai: null, masuk: '2027-01-08', pulang: '2027-01-12', catatan: null,
  lokasi_id: 'l1', tipe_kamar_id: 'k1', sudah_ganti: false, bayar_status: 'lunas', refund_jumlah: null, refund_status: null, refund_tujuan: null, dibuat_pada: '2027-01-01T06:20:00Z',
}
const kabar = (x: Partial<Kabar>): Kabar => ({ id: 'k1', nama_petugas: 'Raka', isi: 'Habis main tali langsung rebahan.', foto_path: null, berat_kg: null, makan: null, buang_air: null, dibuat_pada: '2027-01-09T06:10:00Z', ...x })
beforeEach(() => { bersihkan(); bekukanTanggal('2027-01-09T06:24:00Z'); jawab('pesanan_saya', [nginep]); jawab('hewan', [{ id: 'h1', nama: 'Oyen', foto_path: null }]); jawab('profil', { nama: 'Naya', telepon: null, peran: 'pelanggan' }) })
afterEach(() => { jest.useRealTimers() })

test('kabar terbaru tampil lengkap, yang lama di bawahnya', async () => {
  jawab('kabar', [kabar({ foto_path: 'p1/a.jpg', berat_kg: 4.8, makan: 'habis', buang_air: 'normal' }), kabar({ id: 'k2', isi: 'Sarapan ikan, ludes.', dibuat_pada: '2027-01-08T00:30:00Z' })]); await tampil(<RincianPesanan />)
  expect(await screen.findByText('Habis main tali langsung rebahan.')).toBeOnTheScreen(); expect(screen.getByText('Raka, hari ini jam 13.10')).toBeOnTheScreen()
  const catatan = within(screen.getByLabelText('Catatan petugas')); for (const t of ['Habis', 'Normal', '4,8 kg']) expect(catatan.getByText(t)).toBeOnTheScreen()
  expect(screen.getByText('Sarapan ikan, ludes.')).toBeOnTheScreen(); expect(screen.getByText('Raka, 8 Januari jam 07.30')).toBeOnTheScreen(); expect(await screen.findByLabelText('Foto Oyen')).toBeOnTheScreen()
})
test('belum ada kabar', async () => { await tampil(<RincianPesanan />); expect(await screen.findByText('Kabar pertama muncul di sini.')).toBeOnTheScreen() })
test('pesanan yang belum jalan tidak menjanjikan kabar', async () => {
  jawab('pesanan_saya', [{ ...nginep, status_tampil: 'dikonfirmasi' }]); await tampil(<RincianPesanan />); expect(await screen.findByText('Dekat jendela')).toBeOnTheScreen(); expect(screen.queryByText('Kabar pertama muncul di sini.')).toBeNull()
})
test('pesanan yang ditutup tetap menjelaskan sebabnya', async () => {
  jawab('pesanan_saya', [{ ...nginep, status_tampil: 'batal' }]); jawab('kabar', [kabar({ isi: 'Oyen nggak datang sesuai jadwal.' })]); await tampil(<RincianPesanan />); expect(await screen.findByText('Oyen nggak datang sesuai jadwal.')).toBeOnTheScreen()
})
test('beranda memakai kabar terbaru waktu nginep', async () => {
  jawab('kabar', [kabar({})]); await tampil(<Beranda />); expect(await screen.findByText('Habis main tali langsung rebahan.')).toBeOnTheScreen(); expect(screen.getByText('Oyen lagi nginep.')).toBeOnTheScreen()
})
test('hapus akun ikut menghapus foto kabar', async () => {
  aturSesi(SESI_NAYA); jawab('pesanan_saya', [{ ...nginep, status_tampil: 'selesai' }]); await hapusAkun() // satu folder per pesanan, termasuk foto yang kabarnya gagal terkirim
  expect(supabase.storage.from.mock.calls).toEqual(expect.arrayContaining([['kabar']])); expect(supabase.storage.from('kabar').remove).toHaveBeenCalledWith(['p1/oyen.jpg'])
})
