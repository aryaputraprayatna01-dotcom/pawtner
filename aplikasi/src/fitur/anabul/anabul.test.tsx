import { screen, userEvent, waitFor } from '@testing-library/react-native'
import { router } from 'expo-router'
import Anabul from '@/app/(pelanggan)/(tab)/anabul'
import FormAnabul from '@/app/(pelanggan)/anabul/form'
import FormVaksin from '@/app/(pelanggan)/anabul/vaksin'
import { bacaTanggal, ketikTanggal, tambahTahun } from '@/lib/tanggal'
import { aturSesi, bersihkan, jawab, SESI_NAYA, supabase, tampil, terpanggil, tersimpan, tolak } from '@/uji/tiruan'
import { unggahFoto } from './foto'
import { bacaBerat, buluTebal, ringkasVaksin, saranBerlaku, tulisUmur } from './vaksin'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('@/fitur/akun/sesi', () => ({ useSesi: () => ({ sesi: { user: { id: 'naya' } }, memuat: false }) }))
jest.mock('expo-image-manipulator', () => {
  const konteks = { resize: jest.fn(), renderAsync: jest.fn(async () => ({ saveAsync: jest.fn(async () => ({ uri: 'file:///kecil.jpg', base64: 'AQID' })) })) }
  return { ImageManipulator: { manipulate: jest.fn(() => konteks) }, SaveFormat: { JPEG: 'jpeg' } }
})
let mockParameter: Record<string, string> = {}
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useLocalSearchParams: () => mockParameter }))

const OYEN = { id: 'h1', nama: 'Oyen', jenis: 'kucing', ras: 'Kampung oren', kelamin: 'jantan', lahir: '2023-03-01', berat_kg: 4.8, bulu_tebal: false, alergi: 'Daging sapi', catatan: 'Jago kabur.', foto_path: null, kontak_darurat: 'Naya', dokter: 'drh. Sekar', izin_darurat: 'Langsung ke klinik' }
const tombol = (name: string) => screen.getByRole('button', { name })
const user = userEvent.setup()
beforeEach(() => { bersihkan(); aturSesi(SESI_NAYA); mockParameter = {} })
afterEach(() => jest.restoreAllMocks())

test('saranBerlaku mengikuti WSAVA', () => {
  expect(saranBerlaku('flu_kucing', '2026-08-14', '2023-03-01')).toBe('2027-08-14')
  expect(saranBerlaku('panleu', '2026-08-14', '2023-03-01')).toBe('2029-08-14')
  expect(saranBerlaku('distemper_parvo', '2026-07-02', '2026-03-10')).toBe('2027-07-02') // disuntik sebelum umur 1 tahun
  expect(saranBerlaku('distemper_parvo', '2027-03-10', '2026-03-10')).toBe('2030-03-10') // tepat 1 tahun
  expect(saranBerlaku('rabies', '2024-02-29', '2020-01-01')).toBe('2025-02-28')
})
test('tambahTahun dari 29 Februari', () => { expect(tambahTahun('2024-02-29', 4)).toBe('2028-02-29'); expect(tambahTahun('2024-02-29', 1)).toBe('2025-02-28') })
test('tulisUmur', () => {
  expect(tulisUmur('2026-03-10', '2027-01-09')).toBe('9 bulan')
  expect(tulisUmur('2023-03-01', '2027-01-09')).toBe('3 tahun')
  expect(tulisUmur('2026-12-20', '2027-01-09')).toBe('Belum sebulan')
})
test('tanggal diketik angka saja, garis miringnya muncul sendiri', () => {
  expect(ketikTanggal('14082026')).toBe('14/08/2026'); expect(ketikTanggal('14/0')).toBe('14/0'); expect(ketikTanggal('140820269')).toBe('14/08/2026')
  expect(bacaTanggal('14/08/2026')).toBe('2026-08-14')
  expect(['31/02/2026', '1/8/2026', '', '14/13/2026'].map(bacaTanggal)).toEqual([null, null, null, null])
})
test('berat pakai koma atau titik', () => {
  expect(bacaBerat('4,8')).toBe(4.8); expect(bacaBerat(' 11 ')).toBe(11); expect(bacaBerat('4.75')).toBe(4.8)
  expect(['0', '100', 'x', '', '-3'].map(bacaBerat)).toEqual([null, null, null, null, null])
})
test('ras berbulu tebal dikenali', () => { expect(['Kintamani Bali', 'golden retriever', 'Persia'].map(buluTebal)).toEqual([true, true, true]); expect(buluTebal('Poodle')).toBe(false) })
test('ringkasVaksin memakai yang paling lama berlaku dan mengabaikan yang ditolak', () => {
  const v = (jenis: 'flu_kucing' | 'rabies', berlaku_sampai: string, status = 'menunggu') => ({ id: berlaku_sampai, jenis, berlaku_sampai, status })
  expect(ringkasVaksin('kucing', [v('flu_kucing', '2026-01-01'), v('flu_kucing', '2027-08-14'), v('rabies', '2027-01-08'), v('rabies', '2029-01-01', 'ditolak')], '2027-01-09')).toEqual([
    { jenis: 'flu_kucing', sampai: '2027-08-14', status: 'aman' }, { jenis: 'rabies', sampai: '2027-01-08', status: 'habis' }, { jenis: 'panleu', sampai: null, status: 'belum' },
  ])
})
test('foto disimpan di folder pemiliknya, dan dikecilkan hanya kalau kebesaran', async () => {
  const { ImageManipulator } = jest.requireMock('expo-image-manipulator')
  const path = await unggahFoto('hewan', { uri: 'file:///besar.jpg', width: 4000 }, 'h1')
  expect(path).toMatch(/^naya\/h1-\d+\.jpg$/)
  expect(ImageManipulator.manipulate().resize).toHaveBeenCalledWith({ width: 1200 })
  expect(supabase.storage.from).toHaveBeenCalledWith('hewan')
  expect(supabase.storage.from('hewan').upload).toHaveBeenCalledWith(path, new Uint8Array([1, 2, 3]).buffer, { contentType: 'image/jpeg' })
  ImageManipulator.manipulate().resize.mockClear()
  await unggahFoto('hewan', { uri: 'file:///kecil.jpg', width: 800 }, 'h1')
  expect(ImageManipulator.manipulate().resize).not.toHaveBeenCalled()
})

test('kartu dibalik menampilkan kontak darurat', async () => {
  jawab('hewan', [OYEN]); await tampil(<Anabul />)
  expect(await screen.findByText('Kartu anabul')).toBeOnTheScreen()
  expect(screen.queryByText('Kalau ada apa-apa')).toBeNull() // sisi belakang disembunyikan dari pembaca layar
  await user.press(tombol('Balik kartunya'))
  expect(screen.getByText('Kalau ada apa-apa')).toBeOnTheScreen()
  expect(screen.getByText('drh. Sekar')).toBeOnTheScreen()
})
test('belum ada anabul', async () => {
  jawab('hewan', []); await tampil(<Anabul />)
  expect(await screen.findByText('Belum ada anabul di sini.')).toBeOnTheScreen()
  expect(tombol('Tambah anabul')).toBeEnabled()
})
test('gagal memuat bisa dicoba lagi', async () => {
  tolak('hewan', { message: 'Network request failed' }); await tampil(<Anabul />)
  expect(await screen.findByText('Internetnya putus. Cek koneksi, terus coba lagi.')).toBeOnTheScreen()
  jawab('hewan', [OYEN]); await user.press(tombol('Coba lagi'))
  expect(await screen.findByText('Kampung oren')).toBeOnTheScreen()
})
test('anabul dengan pesanan jalan tidak bisa dihapus', async () => {
  jawab('hewan', [OYEN]); tolak('arsipkan_hewan', { message: 'MASIH_ADA_PESANAN' }); await tampil(<Anabul />)
  await user.press(await screen.findByRole('button', { name: 'Hapus Oyen dari daftar' }))
  await user.press(await screen.findByRole('button', { name: 'Ya, hapus Oyen' }))
  expect(await screen.findByText('Masih ada pesanan yang jalan. Tunggu selesai dulu, ya.')).toBeOnTheScreen()
})

test('form anabul: isian kosong ditandai, lalu tersimpan atas nama pemiliknya', async () => {
  const kembali = jest.spyOn(router, 'back').mockImplementation(() => {})
  jawab('hewan', { id: 'baru' }); await tampil(<FormAnabul />)
  await user.press(tombol('Simpan'))
  expect(screen.getByText('Namanya diisi dulu, ya.')).toBeOnTheScreen()
  expect(tersimpan('hewan')).toEqual([])
  await user.press(screen.getByRole('radio', { name: 'Anjing' })); await user.press(screen.getByRole('radio', { name: 'Betina' }))
  await user.type(screen.getByLabelText('Nama'), 'Kinta'); await user.type(screen.getByLabelText('Ras'), 'Kintamani Bali')
  expect(screen.getByRole('switch', { name: 'Bulunya tebal, dua lapis' })).toBeChecked()
  await user.type(screen.getByLabelText('Tanggal lahir'), '10032026'); await user.type(screen.getByLabelText('Berat (kg)'), '11')
  await user.press(tombol('Simpan'))
  await waitFor(() => expect(kembali).toHaveBeenCalled())
  expect(tersimpan('hewan')).toEqual([expect.objectContaining({ pemilik_id: 'naya', nama: 'Kinta', jenis: 'anjing', kelamin: 'betina', lahir: '2026-03-10', berat_kg: 11, bulu_tebal: true, alergi: null })])
})
test('form vaksin mengisi masa berlaku sendiri, dan tetap bisa diubah', async () => {
  const kembali = jest.spyOn(router, 'back').mockImplementation(() => {})
  mockParameter = { hewan: 'h1', jenis: 'panleu' }; jawab('hewan', [OYEN]); await tampil(<FormVaksin />)
  await user.type(await screen.findByLabelText('Tanggal disuntik'), '14082026')
  expect(screen.getByLabelText('Berlaku sampai')).toHaveDisplayValue('14/08/2029')
  await user.press(screen.getByRole('radio', { name: 'Flu kucing' }))
  expect(screen.getByLabelText('Berlaku sampai')).toHaveDisplayValue('14/08/2027')
  await user.clear(screen.getByLabelText('Berlaku sampai')); await user.type(screen.getByLabelText('Berlaku sampai'), '01072027')
  await user.press(tombol('Simpan vaksin'))
  await waitFor(() => expect(kembali).toHaveBeenCalled())
  expect(tersimpan('vaksin')).toEqual([{ hewan_id: 'h1', jenis: 'flu_kucing', diberikan_pada: '2026-08-14', berlaku_sampai: '2027-07-01', bukti_path: null }])
})
test('vaksin yang salah catat bisa dihapus, setelah konfirmasi', async () => {
  mockParameter = { hewan: 'h1', jenis: 'rabies' }; jawab('hewan', [OYEN])
  jawab('vaksin', [{ id: 'v1', jenis: 'rabies', berlaku_sampai: '2037-08-14', status: 'menunggu' }, { id: 'v2', jenis: 'panleu', berlaku_sampai: '2029-08-14', status: 'menunggu' }]); await tampil(<FormVaksin />)
  await user.press(await screen.findByRole('button', { name: 'Hapus catatan sampai 14 Agustus 2037' }))
  expect(screen.queryByRole('button', { name: /2029/ })).toBeNull() // cuma yang jenisnya sama
  const hapus = () => (terpanggil('vaksin') as unknown[][][]).filter((c) => c.some(([m]) => m === 'delete'))
  expect(hapus()).toEqual([])
  await user.press(await screen.findByRole('button', { name: 'Ya, hapus catatan' }))
  await waitFor(() => expect(hapus()).toEqual([[['delete'], ['eq', 'id', 'v1']]]))
})
