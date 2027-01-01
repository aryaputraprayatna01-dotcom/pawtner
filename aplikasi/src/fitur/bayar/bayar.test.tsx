import { screen, userEvent, waitFor } from '@testing-library/react-native'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import GantiJadwal from '@/app/(pelanggan)/ganti-jadwal'
import RincianPesanan from '@/app/(pelanggan)/pesanan/[id]'
import type { Pesanan } from '@/fitur/pesanan/data'
import { bekukanTanggal, bersihkan, jawab, tampil, terpanggil, tolak } from '@/uji/tiruan'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('@/fitur/akun/sesi', () => ({ useSesi: () => ({ sesi: { user: { id: 'naya' } }, memuat: false }) }))
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => ({ id: 'p1' }) }))
jest.mock('expo-linking', () => ({ ...jest.requireActual('expo-linking'), createURL: (j: string) => `pawtner:/${j}` })) // skemanya ada di app.json, tidak terbaca di uji
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }))
const buka = WebBrowser.openAuthSessionAsync as jest.Mock

const user = userEvent.setup()
const buat = (x: Partial<Pesanan>): Pesanan => ({
  id: 'p1', jenis: 'penitipan', status_tampil: 'menunggu_bayar', total: 380000, sisa_detik: 900, hewan_id: 'h1', nama_hewan: 'Oyen', nama_item: 'Dekat jendela', mulai: null, masuk: '2027-01-19', pulang: '2027-01-23', catatan: null,
  lokasi_id: 'l1', tipe_kamar_id: 'k1', sudah_ganti: false, bayar_status: null, refund_jumlah: null, refund_status: null, refund_tujuan: null, dibuat_pada: '2027-01-09T06:20:00Z', ...x,
})
const lunas = buat({ status_tampil: 'dikonfirmasi', bayar_status: 'lunas', sisa_detik: 0 })
const mandi = buat({ ...lunas, jenis: 'grooming', nama_item: 'Mandi', mulai: '2027-01-19T02:00:00Z', masuk: null, pulang: null, tipe_kamar_id: null })
const tekan = async (name: string) => user.press(await screen.findByRole('button', { name }))
const teks = (t: string | RegExp) => screen.findByText(t)

beforeEach(() => { bersihkan(); bekukanTanggal('2027-01-09T06:24:00Z'); buka.mockResolvedValue({ type: 'dismiss' }) })
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

test('bayar membuka halaman Duitku, lalu menanyakan hasilnya', async () => {
  jawab('pesanan_saya', [buat({})]); jawab('bayar:mulai', { halaman: 'https://duitku/1' }); jawab('bayar:cek', { status: 'dikonfirmasi' })
  buka.mockImplementation(async () => { jawab('pesanan_saya', [lunas]); return { type: 'cancel' } })
  await tampil(<RincianPesanan />); await tekan('Bayar')
  expect(await screen.findByRole('button', { name: 'Ganti jadwal' })).toBeOnTheScreen()
  expect(buka).toHaveBeenCalledWith('https://duitku/1', expect.stringContaining('pesanan/p1')); expect(terpanggil('bayar:cek')).toHaveLength(1)
  expect(terpanggil('bayar:mulai')).toEqual([{ aksi: 'mulai', pesanan: 'p1', kembali: expect.stringContaining('pesanan/p1') }])
})
test('kembali tanpa bayar', async () => {
  jawab('pesanan_saya', [buat({})]); jawab('bayar:mulai', { halaman: 'https://duitku/1' }); jawab('bayar:cek', { status: 'tunggu' })
  await tampil(<RincianPesanan />); await tekan('Bayar')
  expect(await teks('Pembayarannya belum masuk. Kalau udah bayar, tunggu sebentar, ya.')).toBeOnTheScreen(); expect(screen.getByRole('button', { name: 'Bayar' })).toBeEnabled()
})
test('internet putus waktu mulai bayar: bisa ditekan lagi', async () => {
  jawab('pesanan_saya', [buat({})]); tolak('bayar:mulai', { name: 'FunctionsFetchError', message: 'Failed to send a request to the Edge Function' })
  await tampil(<RincianPesanan />); await tekan('Bayar')
  expect(await teks('Internetnya putus. Cek koneksi, terus coba lagi.')).toBeOnTheScreen(); expect(buka).not.toHaveBeenCalled(); expect(screen.getByRole('button', { name: 'Bayar' })).toBeEnabled()
})
test('waktunya hampir habis', async () => {
  jawab('pesanan_saya', [buat({ sisa_detik: 40 })]); jawab('bayar:mulai', { galat: 'TAHANAN_HABIS' }); await tampil(<RincianPesanan />); await tekan('Bayar')
  expect(await teks('Waktunya keburu habis. Pesan lagi aja, ya.')).toBeOnTheScreen()
})
test('pembayarannya ditolak', async () => {
  jawab('pesanan_saya', [buat({})]); jawab('bayar:mulai', { halaman: 'https://duitku/1' }); jawab('bayar:cek', { status: 'gagal' }); await tampil(<RincianPesanan />); await tekan('Bayar')
  expect(await teks('Pembayarannya gagal. Coba lagi, ya.')).toBeOnTheScreen()
})
test('kedaluwarsa dengan pembayaran gagal tetap dicek sekali, seperti yang dijanjikan di layar', async () => {
  jawab('pesanan_saya', [buat({ status_tampil: 'kedaluwarsa', sisa_detik: 0, bayar_status: 'gagal' })]); jawab('bayar:cek', { status: 'gagal' }); await tampil(<RincianPesanan />)
  expect(await teks(/Telanjur bayar\?/)).toBeOnTheScreen(); await waitFor(() => expect(terpanggil('bayar:cek')).toHaveLength(1))
})
test('tagihan yang belum jelas ditanyakan sendiri waktu layar dibuka', async () => {
  jawab('pesanan_saya', [buat({ status_tampil: 'kedaluwarsa', sisa_detik: 0, bayar_status: 'menunggu' })]); jawab('bayar:cek', { status: 'direfund' })
  await tampil(<RincianPesanan />); await waitFor(() => expect(terpanggil('bayar:cek')).toHaveLength(1)); await waitFor(() => expect(terpanggil('pesanan_saya')).toHaveLength(2))
  expect(await teks(/Telanjur bayar\?/)).toBeOnTheScreen(); expect(screen.queryByText(/Nggak ada yang ditagih/)).toBeNull()
})
test('pesanan yang belum pernah dibayar tidak menanyakan apa-apa', async () => {
  jawab('pesanan_saya', [buat({})]); await tampil(<RincianPesanan />); await teks('Udah kami simpenin'); expect(terpanggil('bayar:cek')).toEqual([])
})

test('batal: angkanya ditulis dulu, baru setuju', async () => {
  jawab('pesanan_saya', [lunas]); jawab('hitung_refund', [{ persen: 50, jumlah: 190000 }]); await tampil(<RincianPesanan />); await tekan('Batalin')
  expect(await teks('Balik Rp190.000 (50%)')).toBeOnTheScreen(); expect(terpanggil('batalkan_pesanan')).toEqual([])
  await tekan('Ya, batalin'); await waitFor(() => expect(terpanggil('batalkan_pesanan')).toEqual([{ p_pesanan: 'p1', p_persen: 50 }]))
  await waitFor(() => expect(terpanggil('pesanan_saya')).toHaveLength(2)); expect(terpanggil('hitung_refund')).toHaveLength(1)
})
test('batal yang uangnya tidak balik', async () => {
  jawab('pesanan_saya', [lunas]); jawab('hitung_refund', [{ persen: 0, jumlah: 0 }]); await tampil(<RincianPesanan />); await tekan('Batalin')
  expect(await teks('Uangnya nggak balik, soalnya jadwalnya udah mepet.')).toBeOnTheScreen()
})
test('belum tahu angkanya: belum bisa setuju', async () => {
  jawab('pesanan_saya', [lunas]); tolak('hitung_refund', { message: 'Failed to fetch' }); await tampil(<RincianPesanan />); await tekan('Batalin')
  expect(await screen.findByRole('button', { name: 'Ya, batalin' })).toBeDisabled(); expect(await screen.findByRole('button', { name: 'Coba lagi' })).toBeOnTheScreen()
})
test('persennya berubah selagi lembar terbuka', async () => {
  jawab('pesanan_saya', [lunas]); jawab('hitung_refund', [{ persen: 100, jumlah: 380000 }]); await tampil(<RincianPesanan />); await tekan('Batalin'); await teks('Balik Rp380.000 (100%)')
  tolak('batalkan_pesanan', { message: 'PERSEN_BERUBAH' }); jawab('hitung_refund', [{ persen: 50, jumlah: 190000 }]); await tekan('Ya, batalin')
  expect(await teks('Balik Rp190.000 (50%)')).toBeOnTheScreen(); expect(screen.getByText('Uang yang balik barusan berubah. Cek lagi angkanya, ya.')).toBeOnTheScreen()
})
test('refund: pelanggan mengisi uangnya dikirim ke mana, lalu bisa membetulkan', async () => {
  const batal = buat({ status_tampil: 'batal', refund_jumlah: 190000, refund_status: 'manual' }); jawab('pesanan_saya', [batal]); await tampil(<RincianPesanan />)
  expect(await teks('Rp190.000 kami transfer ke kamu.')).toBeOnTheScreen(); await tekan('Simpan'); expect(terpanggil('isi_tujuan_refund')).toEqual([]); expect(screen.getByText('Tulis bank atau e-wallet, nomornya, dan atas nama siapa.')).toBeOnTheScreen()
  await user.type(screen.getByLabelText('Uangnya dikirim ke mana?'), 'BCA 1234567890 Naya'); jawab('pesanan_saya', [{ ...batal, refund_tujuan: 'BCA 1234567890 Naya' }]); await tekan('Simpan')
  expect(await teks('Dikirim ke: BCA 1234567890 Naya')).toBeOnTheScreen(); expect(terpanggil('isi_tujuan_refund')).toEqual([{ p_pesanan: 'p1', p_tujuan: 'BCA 1234567890 Naya' }])
  await tekan('Ubah'); expect(screen.getByLabelText('Uangnya dikirim ke mana?')).toHaveDisplayValue('BCA 1234567890 Naya')
})
test('refund yang sudah dikirim tidak bisa diubah lagi', async () => {
  jawab('pesanan_saya', [buat({ status_tampil: 'batal', refund_jumlah: 190000, refund_status: 'selesai', refund_tujuan: 'BCA 1' })]); await tampil(<RincianPesanan />)
  expect(await teks('Rp190.000 udah kami kirim.')).toBeOnTheScreen(); expect(screen.queryByRole('button', { name: 'Ubah' })).toBeNull()
})

test('jatah ganti jadwal sudah dipakai: tombolnya hilang', async () => {
  jawab('pesanan_saya', [{ ...lunas, sudah_ganti: true }]); await tampil(<RincianPesanan />); await screen.findByRole('button', { name: 'Batalin' })
  expect(screen.queryByRole('button', { name: 'Ganti jadwal' })).toBeNull()
})
test('kurang dari 24 jam: diberi tahu sebelum memilih tanggal', async () => {
  const pindah = jest.spyOn(router, 'push').mockImplementation(() => {}); jawab('pesanan_saya', [{ ...lunas, masuk: '2027-01-10', pulang: '2027-01-12' }]); await tampil(<RincianPesanan />); await tekan('Ganti jadwal')
  expect(await teks('Ganti jadwal paling lambat 24 jam sebelumnya, ya.')).toBeOnTheScreen(); expect(pindah).not.toHaveBeenCalled()
})
test('ganti tanggal nginep: lama malamnya ikut, malam miliknya sendiri tidak dianggap penuh', async () => {
  const balik = jest.spyOn(router, 'back').mockImplementation(() => {})
  jawab('pesanan_saya', [lunas]); jawab('ketersediaan_kamar', ['19', '20', '21', '22', '28'].map((t) => ({ tanggal: `2027-01-${t}`, sisa: 0 }))); await tampil(<GantiJadwal />)
  await tekan('28 Januari, penuh'); await tekan('27 Januari'); expect(await teks('Ada malam yang penuh di tanggal itu. Coba geser, ya.')).toBeOnTheScreen(); expect(screen.getByRole('button', { name: 'Ganti' })).toBeDisabled()
  await tekan('20 Januari'); expect(await teks('4 malam, 20–24 Januari')).toBeOnTheScreen(); await tekan('Ganti')
  await waitFor(() => expect(terpanggil('ganti_jadwal')).toEqual([{ p_pesanan: 'p1', p_slot: null, p_masuk: '2027-01-20' }])); await waitFor(() => expect(balik).toHaveBeenCalled())
})
test('ganti jam grooming', async () => {
  jest.spyOn(router, 'back').mockImplementation(() => {}); jawab('pesanan_saya', [mandi]); jawab('ketersediaan_slot', [{ slot_id: 's1', mulai: '2027-01-11T02:00:00Z', sisa: 1 }]); await tampil(<GantiJadwal />)
  await user.press(await screen.findByRole('radio', { name: '09.00' })); await tekan('Ganti'); await waitFor(() => expect(terpanggil('ganti_jadwal')).toEqual([{ p_pesanan: 'p1', p_slot: 's1', p_masuk: null }]))
})
test('ganti jadwal yang keduluan orang', async () => {
  jawab('pesanan_saya', [mandi]); jawab('ketersediaan_slot', [{ slot_id: 's1', mulai: '2027-01-11T02:00:00Z', sisa: 1 }]); tolak('ganti_jadwal', { message: 'SLOT_PENUH' }); await tampil(<GantiJadwal />)
  await user.press(await screen.findByRole('radio', { name: '09.00' })); await tekan('Ganti'); expect(await teks('Jam ini baru aja diambil orang. Pilih jam lain, ya.')).toBeOnTheScreen()
})
