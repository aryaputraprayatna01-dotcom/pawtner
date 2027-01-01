import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, userEvent, waitFor } from '@testing-library/react-native'
import { router } from 'expo-router'
import { AppState } from 'react-native'
import Beranda from '@/app/(pelanggan)/(tab)/index'
import DaftarPesanan from '@/app/(pelanggan)/(tab)/pesanan'
import RincianPesanan from '@/app/(pelanggan)/pesanan/[id]'
import { aturFokus } from '@/lib/kueri'
import { bekukanTanggal, bersihkan, jawab, tampil, terpanggil, tolak } from '@/uji/tiruan'
import { perluDipantau, pilihSorotan, type Pesanan } from './data'
import { HitungMundur } from './HitungMundur'
import { jendelaMalam } from './Kalung'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('@/fitur/akun/sesi', () => ({ useSesi: () => ({ sesi: { user: { id: 'naya' } }, memuat: false }) }))
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => ({ id: 'p1' }) }))

const user = userEvent.setup()
const tombol = (name: string) => screen.getByRole('button', { name })
const buat = (x: Partial<Pesanan>): Pesanan => ({ id: 'p1', jenis: 'penitipan', status_tampil: 'menunggu_bayar', total: 380000, sisa_detik: 900, hewan_id: 'h1', nama_hewan: 'Oyen', nama_item: 'Dekat jendela', mulai: null, masuk: '2027-01-19', pulang: '2027-01-23', catatan: null, lokasi_id: 'l1', tipe_kamar_id: 'k1', sudah_ganti: false, bayar_status: null, refund_jumlah: null, refund_status: null, refund_tujuan: null, dibuat_pada: '2027-01-09T06:20:00Z', ...x })
const tungguBayar = buat({})
const sedangNginep = buat({ id: 'p2', status_tampil: 'berjalan', masuk: '2027-01-08', pulang: '2027-01-12', sisa_detik: 0 })
const mandiBesok = buat({ id: 'p3', jenis: 'grooming', status_tampil: 'dikonfirmasi', nama_hewan: 'Kinta', nama_item: 'Mandi', mulai: '2027-01-10T02:00:00Z', masuk: null, pulang: null })
const nginepNanti = buat({ id: 'p4', status_tampil: 'dikonfirmasi' })
const selesai = buat({ id: 'p5', status_tampil: 'selesai', masuk: '2027-01-02', pulang: '2027-01-04' })
const kedaluwarsa = buat({ status_tampil: 'kedaluwarsa', sisa_detik: 0 })

test('tagihan dipantau sampai jelas, termasuk yang dibayar di detik terakhir', () => {
  const pada = (menit: number) => Date.parse('2027-01-09T06:20:00Z') + menit * 60_000
  const buka = buat({ bayar_status: 'menunggu' }), habis = buat({ bayar_status: 'menunggu', status_tampil: 'kedaluwarsa', sisa_detik: 0 })
  expect(perluDipantau(buka, pada(5))).toBe(true); expect(perluDipantau(habis, pada(16))).toBe(true)
  expect(perluDipantau(habis, pada(31))).toBe(false)
  expect(perluDipantau(tungguBayar, pada(5))).toBe(false); expect(perluDipantau(buat({ bayar_status: 'lunas', status_tampil: 'dikonfirmasi' }), pada(5))).toBe(false)
})

beforeEach(() => { bersihkan(); bekukanTanggal('2027-01-09T06:24:00Z'); jawab('hewan', [{ id: 'h1', nama: 'Oyen', foto_path: null }]); jawab('profil', { nama: 'Naya Putri', telepon: null }) })
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

test('pilihSorotan: sedang nginep, lalu menunggu bayar, lalu terdekat', () => {
  expect(pilihSorotan([nginepNanti, mandiBesok, tungguBayar, sedangNginep], '2027-01-09')).toBe(sedangNginep)
  expect(pilihSorotan([sedangNginep], '2027-01-12')).toBe(sedangNginep) // hari dijemput
  expect(pilihSorotan([nginepNanti, mandiBesok, tungguBayar], '2027-01-09')).toBe(tungguBayar)
  expect(pilihSorotan([nginepNanti, mandiBesok], '2027-01-09')).toBe(mandiBesok)
  expect(pilihSorotan([selesai, kedaluwarsa], '2027-01-09')).toBeNull()
})
test('kalung lebih dari 7 malam hanya menampilkan sekitar malam ini', () => {
  expect(jendelaMalam(2, 4)).toEqual([1, 2, 3, 4])
  expect(jendelaMalam(10, 20)).toEqual([7, 8, 9, 10, 11, 12, 13])
  expect(jendelaMalam(1, 20)).toEqual([1, 2, 3, 4, 5, 6, 7]); expect(jendelaMalam(21, 20)).toEqual([14, 15, 16, 17, 18, 19, 20])
})
test('hitung mundur', async () => {
  jest.useFakeTimers(); const habis = jest.fn()
  const maju = (ms: number) => act(async () => { jest.advanceTimersByTime(ms) })
  await render(<HitungMundur detik={900} onHabis={habis} />); expect(screen.getByText('15.00')).toBeOnTheScreen()
  await maju(1000); expect(screen.getByText('14.59')).toBeOnTheScreen(); expect(habis).not.toHaveBeenCalled()
  await maju(899_000); expect(screen.getByText('0.00')).toBeOnTheScreen(); await maju(5000); expect(habis).toHaveBeenCalledTimes(1)
})
test('kembali dari latar belakang memuat ulang', async () => {
  let ubah = (_s: string) => {}
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_j, f) => { ubah = f as typeof ubah; return { remove: () => {} } as never })
  aturFokus(); jawab('pesanan_saya', [tungguBayar]); await tampil(<RincianPesanan />); await screen.findByText('15.00')
  await act(async () => { ubah('background'); ubah('active') })
  await waitFor(() => expect(terpanggil('pesanan_saya')).toHaveLength(2))
})

test('rincian yang menunggu bayar', async () => {
  jawab('pesanan_saya', [tungguBayar]); await tampil(<RincianPesanan />)
  expect(await screen.findByText('Udah kami simpenin')).toBeOnTheScreen()
  expect(screen.getByText('4 malam, 19–23 Januari')).toBeOnTheScreen(); expect(screen.getByText('Rp380.000')).toBeOnTheScreen()
  expect(tombol('Bayar')).toBeEnabled()
})
test('kedaluwarsa: tidak ada Bayar, bisa pesan lagi buat anabul yang sama', async () => {
  const buka = jest.spyOn(router, 'push').mockImplementation(() => {}); jawab('pesanan_saya', [kedaluwarsa]); await tampil(<RincianPesanan />)
  await user.press(await screen.findByRole('button', { name: 'Pesan lagi' }))
  expect(screen.queryByRole('button', { name: 'Bayar' })).toBeNull()
  expect(buka).toHaveBeenCalledWith({ pathname: '/nginep', params: { hewan: 'h1' } })
})
test('batal minta konfirmasi dulu', async () => {
  jawab('pesanan_saya', [tungguBayar]); await tampil(<RincianPesanan />)
  await user.press(await screen.findByRole('button', { name: 'Batalin' })); expect(terpanggil('batalkan_belum_bayar')).toEqual([])
  await user.press(await screen.findByRole('button', { name: 'Ya, batalin' }))
  await waitFor(() => expect(terpanggil('batalkan_belum_bayar')).toEqual([{ p_pesanan: 'p1' }]))
})
test('batal yang gagal memberi tahu', async () => {
  jawab('pesanan_saya', [tungguBayar]); tolak('batalkan_belum_bayar', { message: 'TIDAK_BISA_BATAL' }); await tampil(<RincianPesanan />)
  await user.press(await screen.findByRole('button', { name: 'Batalin' })); await user.press(await screen.findByRole('button', { name: 'Ya, batalin' }))
  expect(await screen.findByText('Pesanan ini nggak bisa dibatalin dari sini.')).toBeOnTheScreen()
})
test('pesanan yang tidak ada', async () => { jawab('pesanan_saya', []); await tampil(<RincianPesanan />); expect(await screen.findByText('Pesanannya nggak ketemu.')).toBeOnTheScreen() })

test('pesanan baru yang daftarnya gagal dimuat ulang tidak disebut hilang', async () => {
  tolak('pesanan_saya', { message: 'Failed to fetch' }); const kueri = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
  kueri.setQueryData(['pesanan'], []); await render(<QueryClientProvider client={kueri}><RincianPesanan /></QueryClientProvider>)
  expect(await screen.findByRole('button', { name: 'Coba lagi' })).toBeOnTheScreen(); expect(screen.queryByText('Pesanannya nggak ketemu.')).toBeNull()
})
test('daftar memisahkan yang jalan dan riwayat', async () => {
  const buka = jest.spyOn(router, 'push').mockImplementation(() => {}); jawab('pesanan_saya', [tungguBayar, selesai]); await tampil(<DaftarPesanan />)
  expect(await screen.findByText('Riwayat')).toBeOnTheScreen(); expect(screen.getByText('Tunggu dibayar')).toBeOnTheScreen()
  await user.press(screen.getByRole('button', { name: /Selesai/ })); expect(buka).toHaveBeenCalledWith({ pathname: '/pesanan/[id]', params: { id: 'p5' } })
})
test('daftar masih kosong', async () => { jawab('pesanan_saya', []); await tampil(<DaftarPesanan />); expect(await screen.findByText('Belum ada pesanan.')).toBeOnTheScreen() })

test('beranda waktu nginep menampilkan malam ke berapa dan hari jemputnya', async () => {
  jawab('pesanan_saya', [mandiBesok, sedangNginep]); await tampil(<Beranda />)
  expect(await screen.findByText('Oyen lagi nginep.')).toBeOnTheScreen(); expect(screen.getByLabelText('Malam ke-2 dari 4')).toBeOnTheScreen()
  expect(screen.getByText('Jemput Selasa, 12 Januari, ya.')).toBeOnTheScreen()
  expect(screen.getByText('Kinta mandi besok')).toBeOnTheScreen()
})
test('beranda waktu nginep tetap mengingatkan yang belum dibayar', async () => {
  jawab('pesanan_saya', [mandiBesok, sedangNginep, buat({ nama_hewan: 'Kinta' })]); await tampil(<Beranda />)
  expect(await screen.findByText('Oyen lagi nginep.')).toBeOnTheScreen()
  expect(screen.getByText('Kinta nginep Selasa, 19 Januari')).toBeOnTheScreen(); expect(screen.getByText('Tunggu dibayar')).toBeOnTheScreen()
})
test('beranda pelanggan baru', async () => {
  jawab('pesanan_saya', []); jawab('hewan', []); await tampil(<Beranda />)
  expect(await screen.findByText('Halo, Naya.')).toBeOnTheScreen(); expect(await screen.findByRole('button', { name: 'Tambah anabul' })).toBeOnTheScreen()
  expect(tombol('Grooming')).toBeEnabled(); expect(tombol('Titip nginep')).toBeEnabled()
})
