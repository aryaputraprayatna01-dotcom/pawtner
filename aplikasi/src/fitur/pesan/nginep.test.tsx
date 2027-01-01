import { screen, userEvent, waitFor } from '@testing-library/react-native'
import { router } from 'expo-router'
import Nginep from '@/app/(pelanggan)/nginep'
import { tambahHari } from '@/lib/tanggal'
import { bekukanTanggal, bersihkan, jawab, tampil, terpanggil, tolak } from '@/uji/tiruan'
import { pilihTanggal, susunBulan } from './rentang'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
let mockParameter: Record<string, string> = {}
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => mockParameter }))

const user = userEvent.setup()
const tombol = (name: string) => screen.getByRole('button', { name })
const pilih = async (...label: string[]) => { for (const l of label) await user.press(await screen.findByRole('button', { name: new RegExp(`^${l}`) })) }
const PENUH = ['2027-01-14', '2027-01-15']
const OYEN = { id: 'h1', nama: 'Oyen', jenis: 'kucing', berat_kg: 4.8, foto_path: null }
const KAMAR = [{ id: 'k1', nama: 'Dekat jendela', isi: 'Rak panjat', harga_malam: 95000, foto: 'oyen-jendela' }, { id: 'k2', nama: 'Standar', isi: 'Kasur empuk', harga_malam: 75000, foto: 'nginep' }]

beforeEach(() => {
  bersihkan(); mockParameter = {}; bekukanTanggal('2027-01-09T06:24:00Z')
  jawab('hewan', [OYEN]); jawab('tipe_kamar', KAMAR); jawab('vaksin_kurang', [])
  jawab('ketersediaan_kamar', Array.from({ length: 91 }, (_, i) => tambahHari('2027-01-09', i)).map((tanggal) => ({ tanggal, sisa: PENUH.includes(tanggal) ? 0 : 2 })))
})
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

describe('pilihTanggal', () => {
  const penuh = new Set(PENUH)
  test('masuk lalu pulang', () => expect(pilihTanggal({ masuk: '2027-01-19', pulang: null }, '2027-01-23', penuh)).toEqual({ masuk: '2027-01-19', pulang: '2027-01-23' }))
  test('pulang di hari penuh boleh', () => expect(pilihTanggal({ masuk: '2027-01-12', pulang: null }, '2027-01-14', penuh)).toEqual({ masuk: '2027-01-12', pulang: '2027-01-14' }))
  test('melewati malam penuh: mulai lagi', () => expect(pilihTanggal({ masuk: '2027-01-12', pulang: null }, '2027-01-17', penuh)).toEqual({ masuk: '2027-01-17', pulang: null }))
  test('sudah lengkap: mulai lagi', () => expect(pilihTanggal({ masuk: '2027-01-19', pulang: '2027-01-23' }, '2027-01-25', penuh)).toEqual({ masuk: '2027-01-25', pulang: null }))
  test('tidak bisa masuk di hari penuh', () => { const r = { masuk: null, pulang: null }; expect(pilihTanggal(r, '2027-01-14', penuh)).toBe(r) })
})
test('Januari 2027 mulai hari Jumat', () => {
  expect(susunBulan('2027-01').slice(0, 6)).toEqual([null, null, null, null, '2027-01-01', '2027-01-02'])
  expect(susunBulan('2028-02').at(-1)).toBe('2028-02-29')
  expect(susunBulan('2027-02')[0]).toBe('2027-02-01')
})

test('4 malam, lalu pesan', async () => {
  const ganti = jest.spyOn(router, 'replace').mockImplementation(() => {})
  jawab('buat_pesanan_penitipan', { id: 'p1' }); await tampil(<Nginep />)
  expect(await screen.findByText('Oyen nginep kapan?')).toBeOnTheScreen()
  expect(tombol('Booking')).toBeDisabled()
  await pilih('19 Januari', '23 Januari')
  expect(screen.getByText('Rp380.000')).toBeOnTheScreen()
  expect(screen.getByText('4 malam, 19–23 Januari')).toBeOnTheScreen()
  await user.press(tombol('Booking'))
  await waitFor(() => expect(ganti).toHaveBeenCalledWith({ pathname: '/pesanan/[id]', params: { id: 'p1' } }))
  expect(terpanggil('buat_pesanan_penitipan')).toEqual([{ p_hewan: 'h1', p_tipe: 'k1', p_masuk: '2027-01-19', p_pulang: '2027-01-23', p_catatan: '' }])
})
test('hari lewat dan hari penuh tidak bisa jadi hari masuk', async () => {
  await tampil(<Nginep />)
  expect(await screen.findByRole('button', { name: '14 Januari, penuh' })).toBeDisabled()
  expect(tombol('8 Januari')).toBeDisabled(); expect(tombol('9 Januari')).toBeEnabled()
})
test('lintas bulan: kalender bisa maju, paling jauh 90 hari', async () => {
  await tampil(<Nginep />); await pilih('30 Januari', 'Bulan berikutnya', '2 Februari')
  expect(screen.getByText('3 malam, 30 Januari–2 Februari')).toBeOnTheScreen()
  await pilih('Bulan berikutnya', 'Bulan berikutnya')
  expect(tombol('9 April')).toBeEnabled(); expect(tombol('10 April')).toBeDisabled(); expect(tombol('Bulan berikutnya')).toBeDisabled()
})
test('lebih dari 30 malam ditahan di sini, tidak usah menunggu server', async () => {
  await tampil(<Nginep />); await pilih('16 Januari', 'Bulan berikutnya', '16 Februari')
  expect(screen.getByText('Paling lama 30 malam, ya.')).toBeOnTheScreen(); expect(tombol('Booking')).toBeDisabled()
})
test('vaksin kurang', async () => {
  jawab('vaksin_kurang', ['flu_kucing', 'rabies']); await tampil(<Nginep />); await pilih('19 Januari', '23 Januari')
  expect(await screen.findByText('Flu kucing dan rabies Oyen belum ada, atau habis sebelum pulang.')).toBeOnTheScreen()
  expect(tombol('Booking')).toBeDisabled(); expect(tombol('Lengkapi vaksin')).toBeEnabled()
})
test('kamar direbut orang: pesannya tampil dan kalender dimuat ulang', async () => {
  tolak('buat_pesanan_penitipan', { message: 'KAMAR_PENUH' }); await tampil(<Nginep />); await pilih('19 Januari', '23 Januari')
  const sebelum = terpanggil('ketersediaan_kamar').length
  await user.press(tombol('Booking'))
  expect(await screen.findByText(/baru aja penuh/)).toBeOnTheScreen()
  await waitFor(() => expect(terpanggil('ketersediaan_kamar')).toHaveLength(sebelum + 1))
})
test('belum punya anabul', async () => { jawab('hewan', []); await tampil(<Nginep />); expect(await screen.findByRole('button', { name: 'Tambah anabul' })).toBeEnabled() })
test('jawaban server hilang di jalan: pesanan yang sudah tersimpan bisa dibuka', async () => {
  const buka = jest.spyOn(router, 'push').mockImplementation(() => {})
  tolak('buat_pesanan_penitipan', { message: 'TypeError: fetch failed: timeout' }); await tampil(<Nginep />); await pilih('19 Januari', '23 Januari')
  expect(screen.queryByRole('button', { name: 'Lihat pesanannya' })).toBeNull()
  jawab('pesanan_saya', [{ id: 'p9', jenis: 'penitipan', hewan_id: 'h1', status_tampil: 'menunggu_bayar' }, { id: 'p8', jenis: 'grooming', hewan_id: 'h1', status_tampil: 'menunggu_bayar' }])
  await user.press(tombol('Booking'))
  await user.press(await screen.findByRole('button', { name: 'Lihat pesanannya' }))
  expect(buka).toHaveBeenCalledWith({ pathname: '/pesanan/[id]', params: { id: 'p9' } })
})
