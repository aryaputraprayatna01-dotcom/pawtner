import { act, screen, userEvent, waitFor } from '@testing-library/react-native'
import * as ImagePicker from 'expo-image-picker'
import { renderRouter } from 'expo-router/testing-library'
import { router } from 'expo-router'
import Tugas from '@/app/(pelanggan)/(tab)/tugas'
import FormKabar from '@/app/(pelanggan)/tugas/kabar'
import RincianTugas from '@/app/(pelanggan)/tugas/[id]'
import { PenyediaSesi } from '@/fitur/akun/sesi'
import { aturSesi, bekukanTanggal, bersihkan, jawab, SESI_NAYA, supabase, tampil, terpanggil, tolak } from '@/uji/tiruan'
import { kerjaan, sudahBeres, type Tugas as T } from './data'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => ({ id: 't1' }) }))
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn(), launchCameraAsync: jest.fn(), requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })) }))
jest.mock('expo-image-manipulator', () => ({ SaveFormat: { JPEG: 'jpeg' }, ImageManipulator: { manipulate: () => ({ resize() {}, renderAsync: async () => ({ saveAsync: async () => ({ base64: 'aGFp' }) }) }) } }))

const user = userEvent.setup(), HARI = '2027-01-09'
const buat = (x: Partial<T>): T => ({
  pesanan_id: 't1', jenis: 'grooming', status: 'dikonfirmasi', petugas_id: null, nama_petugas: null, nama_hewan: 'Milo', jenis_hewan: 'anjing', ras: 'Dachshund', foto_path: null, berat_kg: 6,
  alergi: null, catatan_hewan: null, kontak_darurat: null, dokter: null, izin_darurat: null, catatan: null, nama_item: 'Mandi dan potong kuku', durasi_menit: 90, mulai: '2027-01-09T06:30:00Z', masuk: null, pulang: null,
  nama_pemilik: 'Dimas', telepon: '081234567890', vaksin_kurang: [], kabar_hari_ini: 0, berat_terakhir: null, ...x,
})
const inap = (x: Partial<T> = {}) => buat({ jenis: 'penitipan', nama_hewan: 'Oyen', jenis_hewan: 'kucing', nama_item: 'Dekat jendela', durasi_menit: null, mulai: null, masuk: '2027-01-08', pulang: '2027-01-12', status: 'berjalan', berat_kg: 4.8, ...x })
const tekan = async (name: string | RegExp) => user.press(await screen.findByRole('button', { name }))
beforeEach(() => { bersihkan(); bekukanTanggal('2027-01-09T06:24:00Z'); aturSesi(SESI_NAYA); jawab('profil', { nama: 'Raka Putra', telepon: null, peran: 'petugas' }) })
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

test('yang beres: mandi selesai, atau tamu nginep yang sudah dikabari hari ini', () => {
  expect([buat({ status: 'selesai' }), buat({ status: 'berjalan' }), inap(), inap({ kabar_hari_ini: 1 }), inap({ kabar_hari_ini: 1, pulang: HARI })].map((t) => sudahBeres(t, HARI))).toEqual([true, false, false, true, false])
})
test('kalimat tugasnya ikut keadaan', () => {
  expect([buat({}), inap({ status: 'dikonfirmasi', masuk: HARI }), inap({ status: 'dikonfirmasi', masuk: '2027-01-07' }), inap(), inap({ pulang: HARI }), inap({ pulang: '2027-01-08' })].map((t) => kerjaan(t, HARI))).toEqual([
    'Mandi dan potong kuku, sekitar 90 menit', 'Datang hari ini, 3 malam di Dekat jendela', 'Harusnya datang 7 Januari', 'Timbang sama foto', 'Dijemput hari ini', 'Harusnya dijemput 8 Januari'])
})
test('daftar: sisa tugas dihitung, yang pertama tampil besar', async () => {
  jawab('tugas', [buat({ alergi: 'Sampo wangi' }), inap({ pesanan_id: 't2' }), buat({ pesanan_id: 't3', nama_hewan: 'Luna', status: 'selesai' })]); await tampil(<PenyediaSesi><Tugas /></PenyediaSesi>)
  expect(await screen.findByText('Tinggal 2 lagi, Raka.')).toBeOnTheScreen(); expect(screen.getByLabelText('1 dari 3 tugas beres')).toBeOnTheScreen(); expect(screen.getByText('Alergi: Sampo wangi')).toBeOnTheScreen()
  const buka = jest.spyOn(router, 'push').mockImplementation(() => {}); await tekan(/^Oyen, Timbang sama foto/)
  expect(buka).toHaveBeenCalledWith({ pathname: '/tugas/[id]', params: { id: 't2' } })
})
test('beres semua, dan hari tanpa tugas', async () => {
  jawab('tugas', [buat({ status: 'selesai' })]); const { unmount } = await tampil(<PenyediaSesi><Tugas /></PenyediaSesi>); expect(await screen.findByText('Beres semua, Raka.')).toBeOnTheScreen(); await unmount()
  jawab('tugas', []); await tampil(<PenyediaSesi><Tugas /></PenyediaSesi>); expect(await screen.findByText('Hari ini kosong, Raka.')).toBeOnTheScreen()
})
test('tab Tugas cuma buat petugas', async () => {
  await renderRouter('./src/app', { initialUrl: '/' }); expect(await screen.findByText('Tugas')).toBeOnTheScreen()
})
test('pelanggan tidak punya tab Tugas', async () => {
  jawab('profil', { nama: 'Naya', telepon: null, peran: 'pelanggan' }); await renderRouter('./src/app', { initialUrl: '/' })
  expect(await screen.findByText('Halo, Naya.')).toBeOnTheScreen(); expect(screen.queryByText('Tugas')).toBeNull()
})
test('rincian: peringatan tampil sebelum tombol mulai, lalu mulai', async () => {
  jawab('tugas', [inap({ status: 'dikonfirmasi', masuk: HARI, alergi: 'Daging sapi', catatan_hewan: 'Takut blender', catatan: 'Jangan dimandiin', vaksin_kurang: ['rabies'] })]); await tampil(<RincianTugas />)
  expect(await screen.findByText('Vaksin belum beres: Rabies. Jangan digabung sama yang lain, hubungi pemiliknya dulu.')).toBeOnTheScreen()
  for (const t of ['Daging sapi', 'Takut blender', 'Jangan dimandiin']) expect(screen.getByText(t)).toBeOnTheScreen()
  expect(screen.queryByRole('button', { name: 'Nggak datang' })).toBeNull()
  jawab('tugas', [inap({ petugas_id: 'naya' })]); await tekan('Oyen udah datang'); expect(terpanggil('mulai_tugas')).toEqual([{ p_pesanan: 't1' }])
  expect(await screen.findByRole('button', { name: 'Kirim kabar' })).toBeOnTheScreen()
})
test('selesai ditanya dulu, dan diingatkan kalau belum waktunya dijemput', async () => {
  jawab('tugas', [inap()]); await tampil(<RincianTugas />); await tekan('Selesai')
  expect(await screen.findByText('Jadwal jemputnya masih 12 Januari. Yakin Oyen udah dijemput?')).toBeOnTheScreen(); expect(terpanggil('selesaikan_tugas')).toEqual([])
  await tekan('Ya, selesai'); expect(terpanggil('selesaikan_tugas')).toEqual([{ p_pesanan: 't1' }])
})
test('nggak datang cuma muncul kalau sudah lewat', async () => {
  jawab('tugas', [buat({ mulai: '2027-01-09T05:00:00Z' })]); await tampil(<RincianTugas />); await tekan('Nggak datang'); await tekan('Ya, tutup pesanannya')
  expect(terpanggil('tidak_datang')).toEqual([{ p_pesanan: 't1' }])
})
test('tugas yang keburu berubah memberi tahu', async () => {
  jawab('tugas', [buat({})]); tolak('mulai_tugas', { message: 'TUGAS_BELUM_BISA' }); await tampil(<RincianTugas />); await tekan('Milo udah datang')
  expect(await screen.findByText('Tugasnya barusan berubah. Cek lagi, ya.')).toBeOnTheScreen()
})

describe('kirim kabar', () => {
  const foto = { canceled: false, assets: [{ uri: 'file:///a.jpg', width: 800 }] }
  beforeEach(() => { jest.spyOn(router, 'back').mockImplementation(() => {}); (ImagePicker.launchCameraAsync as jest.Mock).mockResolvedValue(foto) })
  test('isi lengkap buat yang nginep', async () => {
    jawab('tugas', [inap({ berat_terakhir: 4.7 })]); await tampil(<FormKabar />)
    await user.type(await screen.findByLabelText('Kabarnya'), 'Habis main tali.'); await user.press(screen.getByRole('radio', { name: 'Habis' })); await user.press(screen.getByRole('radio', { name: 'Normal' }))
    expect(screen.getByText('Terakhir 4,7 kg.')).toBeOnTheScreen(); await user.type(screen.getByLabelText('Berat (kg)'), '4,8')
    await tekan('Ambil foto'); await tekan('Kirim'); await waitFor(() => expect(router.back).toHaveBeenCalled())
    expect(terpanggil('kirim_kabar')).toEqual([{ p_pesanan: 't1', p_isi: 'Habis main tali.', p_foto: expect.stringMatching(/^t1\/.+\.jpg$/), p_berat: 4.8, p_makan: 'habis', p_buang_air: 'normal' }])
  })
  test('tanpa isi ditolak di layar, berat ngawur juga', async () => {
    jawab('tugas', [inap()]); await tampil(<FormKabar />); await screen.findByLabelText('Kabarnya'); await tekan('Kirim'); expect(screen.getByText('Tulis kabarnya dulu, ya.')).toBeOnTheScreen()
    await user.type(screen.getByLabelText('Kabarnya'), 'Tidur.'); await user.type(screen.getByLabelText('Berat (kg)'), 'abc'); await tekan('Kirim'); expect(screen.getByText('Tulis angkanya aja, misalnya 4,8.')).toBeOnTheScreen(); expect(terpanggil('kirim_kabar')).toEqual([])
  })
  test('gagal kirim: tulisannya tetap ada, dan fotonya tidak diunggah ulang', async () => {
    jawab('tugas', [inap()]); tolak('kirim_kabar', { message: 'Network request failed' }); await tampil(<FormKabar />)
    await user.type(await screen.findByLabelText('Kabarnya'), 'Tidur siang.'); await tekan('Ambil foto'); await tekan('Kirim')
    expect(await screen.findByText('Internetnya putus. Cek koneksi, terus coba lagi.')).toBeOnTheScreen(); expect(screen.getByLabelText('Kabarnya')).toHaveDisplayValue('Tidur siang.')
    jawab('kirim_kabar', null); await tekan('Kirim'); await waitFor(() => expect(router.back).toHaveBeenCalled()); expect(supabase.storage.from('kabar').upload).toHaveBeenCalledTimes(1)
  })
  test('berat turun banyak: diingatkan timbang ulang', async () => {
    jawab('tugas', [inap({ berat_terakhir: 4.8 })]); await tampil(<FormKabar />); await user.type(await screen.findByLabelText('Berat (kg)'), '4,2')
    expect(screen.getByText('Turun banyak dari 4,8 kg. Timbang ulang, terus lapor ke admin.')).toBeOnTheScreen()
  })
  test('mandi tidak menanyakan makan dan berat', async () => {
    jawab('tugas', [buat({ status: 'berjalan' })]); await tampil(<FormKabar />); expect(await screen.findByLabelText('Kabarnya')).toBeOnTheScreen(); expect(screen.queryByLabelText('Berat (kg)')).toBeNull(); await act(async () => {})
  })
})
