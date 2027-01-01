import { screen, userEvent, waitFor } from '@testing-library/react-native'
import { router } from 'expo-router'
import Grooming from '@/app/(pelanggan)/grooming'
import { namaHari } from '@/lib/tanggal'
import { bekukanTanggal, bersihkan, jawab, tampil, terpanggil, tolak } from '@/uji/tiruan'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => ({}) }))

const user = userEvent.setup()
const booking = () => screen.getByRole('button', { name: 'Booking' })
const opsi = (nama: string) => screen.findByRole('radio', { name: new RegExp(`^${nama}`) })
const jam = (j: string) => screen.findByRole('radio', { name: new RegExp(`^${j.replace('.', '\\.')}`) })
const gantiKe = async (nama: string) => { await user.press(screen.getByRole('button', { name: 'Ganti anabul' })); await user.press(await screen.findByRole('radio', { name: nama })) }
const wib = (tgl: string, j: string) => new Date(`${tgl}T${j}:00+07:00`).toISOString()

beforeEach(() => {
  bersihkan(); bekukanTanggal('2027-01-09T06:24:00Z') // 13.24 WIB
  jawab('hewan', [{ id: 'h2', nama: 'Kinta', jenis: 'anjing', ras: 'Kintamani', berat_kg: 11, bulu_tebal: true, foto_path: null }, { id: 'h1', nama: 'Oyen', jenis: 'kucing', ras: 'Kampung', berat_kg: 4.8, bulu_tebal: false, foto_path: null }])
  jawab('daftar_paket', [{ id: 'm', lokasi_id: 'l', nama: 'Mandi', isi: 'Sampo', harga: 110000 }, { id: 'r', lokasi_id: 'l', nama: 'Paket bulu rontok', isi: 'Mandi', harga: 185000 }])
  jawab('ketersediaan_slot', [['09:00', 2], ['10:30', 0], ['14:30', 1], ['16:00', 0]].map(([j, sisa]) => ({ slot_id: `s${j}`, mulai: wib('2027-01-16', String(j)), sisa })))
})
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

test('namaHari', () => { expect(namaHari('2027-01-16')).toBe('Sab'); expect(namaHari('2027-01-17')).toBe('Min') })
test('Booking mati sampai paket dan jam dipilih, lalu terkirim', async () => {
  const ganti = jest.spyOn(router, 'replace').mockImplementation(() => {}); jawab('buat_pesanan_grooming', { id: 'p2' })
  await tampil(<Grooming />)
  expect(await screen.findByText('Kinta mau diapain?')).toBeOnTheScreen(); expect(booking()).toBeDisabled()
  await user.press(await screen.findByRole('radio', { name: 'Sab, 16 Januari' }))
  expect(terpanggil('ketersediaan_slot').at(-1)).toEqual({ p_lokasi: 'l', p_dari: '2027-01-16', p_sampai: '2027-01-16' })
  await user.press(await opsi('Mandi')); expect(booking()).toBeDisabled()
  await user.press(await jam('09.00')); expect(booking()).toBeEnabled()
  expect(screen.getByText('16 Januari, jam 09.00')).toBeOnTheScreen(); expect(screen.getAllByText('Rp110.000')).toHaveLength(2)
  await user.press(booking())
  await waitFor(() => expect(ganti).toHaveBeenCalledWith({ pathname: '/pesanan/[id]', params: { id: 'p2' } }))
  expect(terpanggil('buat_pesanan_grooming')).toEqual([{ p_hewan: 'h2', p_paket: 'm', p_slot: 's09:00', p_catatan: '' }])
})
test('ganti anabul mengosongkan pilihan paket', async () => {
  await tampil(<Grooming />); await user.press(await opsi('Mandi')); expect(await opsi('Mandi')).toBeChecked()
  await gantiKe('Oyen')
  expect(await screen.findByText('Oyen mau diapain?')).toBeOnTheScreen(); expect(await opsi('Mandi')).not.toBeChecked()
  expect(terpanggil('daftar_paket').at(-1)).toEqual({ p_hewan: 'h1' })
})
test('jam penuh tidak bisa dipilih', async () => { await tampil(<Grooming />); const j = await jam('10.30'); expect(j).toBeDisabled(); expect(j).toHaveAccessibleName('10.30, penuh') })
test('jam yang sudah lewat tidak tampil', async () => {
  jawab('ketersediaan_slot', [{ slot_id: 'a', mulai: wib('2027-01-09', '09:00'), sisa: 2 }, { slot_id: 'b', mulai: wib('2027-01-09', '14:30'), sisa: 2 }])
  await tampil(<Grooming />); expect(await jam('14.30')).toBeEnabled(); expect(screen.queryByRole('radio', { name: /^09\.00/ })).toBeNull()
})
test('hari tanpa jam tersisa memberi tahu', async () => { jawab('ketersediaan_slot', []); await tampil(<Grooming />); expect(await screen.findByText('Jamnya udah habis. Coba hari lain, ya.')).toBeOnTheScreen() })
test('jam keduluan orang: pesannya tampil dan jamnya dimuat ulang', async () => {
  tolak('buat_pesanan_grooming', { message: 'SLOT_PENUH' }); await tampil(<Grooming />)
  await user.press(await opsi('Mandi')); await user.press(await jam('09.00')); const sebelum = terpanggil('ketersediaan_slot').length
  await user.press(booking()); expect(await screen.findByText('Jam ini baru aja diambil orang. Pilih jam lain, ya.')).toBeOnTheScreen()
  await waitFor(() => expect(terpanggil('ketersediaan_slot')).toHaveLength(sebelum + 1))
})
test('penjelasan cukur hanya untuk bulu tebal', async () => {
  await tampil(<Grooming />); expect(await screen.findByText('Kok nggak ada cukur?')).toBeOnTheScreen()
  await gantiKe('Oyen'); await screen.findByText('Oyen mau diapain?'); expect(screen.queryByText('Kok nggak ada cukur?')).toBeNull()
})
test('pesanan grooming yang belum dibayar diingatkan', async () => {
  jawab('pesanan_saya', [{ id: 'p8', jenis: 'grooming', hewan_id: 'h2', status_tampil: 'menunggu_bayar' }]); await tampil(<Grooming />)
  expect(await screen.findByText('Kinta masih punya pesanan yang belum dibayar.')).toBeOnTheScreen()
  await gantiKe('Oyen'); await screen.findByText('Oyen mau diapain?'); expect(screen.queryByText(/belum dibayar/)).toBeNull()
})
test('kucing berbulu tebal tidak diberi fakta tentang anjing', async () => {
  jawab('hewan', [{ id: 'h3', nama: 'Salju', jenis: 'kucing', ras: 'Persia', berat_kg: 4, bulu_tebal: true, foto_path: null }]); await tampil(<Grooming />)
  await opsi('Mandi'); expect(screen.queryByText('Kok nggak ada cukur?')).toBeNull()
})
