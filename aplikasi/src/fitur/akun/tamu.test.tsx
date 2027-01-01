import { screen, userEvent, waitFor } from '@testing-library/react-native'
import { renderRouter } from 'expo-router/testing-library'
import { aturSesi, bersihkan, jawab, SESI_NAYA, SESI_TAMU, supabase, terpanggil, tolak } from '@/uji/tiruan'
import { kueri } from '@/lib/kueri'
import { bikinAkun, hapusAkun } from './aksi'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
beforeEach(() => { bersihkan(); kueri.clear(); jawab('profil', { nama: 'Tamu', telepon: null }) })
const tombol = (name: string) => screen.getByRole('button', { name })
const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
const buka = (initialUrl: string) => renderRouter('./src/app', { initialUrl })
const NAYA = { nama: ' Naya ', email: ' Naya@Contoh.id ', sandi: '12345678' }
const ISI = { email: 'naya@contoh.id', password: '12345678', data: { nama: 'Naya' } }
const jadiAkun = async () => { const u = { ...SESI_TAMU.user, email: 'naya@contoh.id', is_anonymous: false }; aturSesi({ user: u }); return { data: { user: u }, error: null } }
async function isiForm() {
  await user.type(await screen.findByLabelText('Nama kamu'), 'Naya')
  await user.type(screen.getByLabelText('Email'), 'naya@contoh.id')
  await user.type(screen.getByLabelText('Kata sandi'), '12345678')
  await user.press(tombol('Bikin akun'))
}

test('masuk sebagai tamu langsung membuka beranda, tanpa email', async () => {
  supabase.auth.signInAnonymously.mockImplementation(async () => { aturSesi(SESI_TAMU); return { data: {}, error: null } })
  await buka('/')
  await user.press(await screen.findByRole('button', { name: 'Masuk sebagai tamu' }))
  expect(await screen.findByText('Halo, Tamu.')).toBeOnTheScreen()
  expect(supabase.auth.signInAnonymously).toHaveBeenCalledWith({ options: { data: { nama: 'Tamu' } } })
})
test('mode tamu ditolak server: ada penjelasannya, dan login biasa tetap bisa', async () => {
  supabase.auth.signInAnonymously.mockResolvedValue({ data: {}, error: { code: 'anonymous_provider_disabled' } })
  await buka('/')
  await user.press(await screen.findByRole('button', { name: 'Masuk sebagai tamu' }))
  expect(await screen.findByText('Mode tamunya lagi mati. Masuk atau daftar dulu, ya.')).toBeOnTheScreen()
  expect(tombol('Masuk sebagai tamu')).toBeEnabled()
})

test('bikinAkun memakai pengguna yang sama, dan namanya ikut ganti', async () => {
  aturSesi(SESI_TAMU); supabase.auth.updateUser.mockImplementation(jadiAkun)
  await bikinAkun(NAYA)
  expect(supabase.auth.updateUser).toHaveBeenCalledWith(ISI)
  expect(terpanggil('profil')).toContainEqual([['update', { nama: 'Naya' }], ['eq', 'id', 'tamu']])
  expect(supabase.auth.signUp).not.toHaveBeenCalled()
})
test('bikinAkun yang masih menunggu konfirmasi email tidak dianggap jadi', async () => {
  aturSesi(SESI_TAMU); supabase.auth.updateUser.mockResolvedValue({ data: { user: SESI_TAMU.user }, error: null })
  await expect(bikinAkun(NAYA)).rejects.toMatchObject({ code: 'email_not_confirmed' })
})

test('sesinya gagal diperbarui: bikin akun dan hapus akun gagal terang-terangan', async () => {
  const error = { name: 'AuthRetryableFetchError', message: 'fetch failed' }
  for (const kerja of [() => bikinAkun(NAYA), hapusAkun]) {
    supabase.auth.getSession.mockResolvedValueOnce({ data: { session: null }, error } as never)
    await expect(kerja()).rejects.toBe(error)
    await expect(kerja()).rejects.toBeDefined() // tanpa sesi sama sekali
  }
  expect(supabase.auth.updateUser).not.toHaveBeenCalled(); expect(terpanggil('hapus_akun')).toEqual([])
})
test('yang sudah punya akun tidak bisa kena ganti sandi dari form ini', async () => {
  aturSesi(SESI_NAYA); await bikinAkun(NAYA)
  expect(supabase.auth.updateUser).not.toHaveBeenCalled(); expect(terpanggil('profil')).toEqual([])
})
test('sebelum masuk, tamu diberi tahu datanya cuma ada di sini', async () => {
  await buka('/'); expect(await screen.findByText(/datanya cuma kesimpen di sini/)).toBeOnTheScreen()
})

test('akun tamu: diajak bikin akun, lalu layarnya jadi akun biasa', async () => {
  aturSesi(SESI_TAMU); supabase.auth.updateUser.mockImplementation(jadiAkun)
  await buka('/akun')
  await screen.findByRole('button', { name: 'Bikin akun' })
  for (const n of ['Keluar', 'Hapus akun']) expect(screen.queryByRole('button', { name: n })).toBeNull()
  await user.press(tombol('Bikin akun')); await isiForm()
  expect(await screen.findByText('naya@contoh.id')).toBeOnTheScreen()
  expect(tombol('Keluar')).toBeOnTheScreen(); expect(screen.queryByRole('button', { name: 'Bikin akun' })).toBeNull()
})
test('email yang sudah terdaftar: dijelaskan, dan tetap jadi tamu', async () => {
  aturSesi(SESI_TAMU); supabase.auth.updateUser.mockResolvedValue({ data: {}, error: { code: 'email_exists' } })
  await buka('/bikin-akun'); await isiForm()
  expect(await screen.findByText('Email ini udah dipakai akun lain. Pakai email lain, ya.')).toBeOnTheScreen()
  expect(supabase.auth.signOut).not.toHaveBeenCalled()
})
test('tamu pindah ke akun lain: diperingatkan dulu, baru datanya dihapus', async () => {
  aturSesi(SESI_TAMU); await buka('/akun')
  await user.press(await screen.findByRole('button', { name: 'Masuk ke akun lain' }))
  expect(await screen.findByText(/ikut kehapus/)).toBeOnTheScreen(); expect(terpanggil('hapus_akun')).toEqual([])
  await user.press(tombol('Ya, hapus dan keluar'))
  await waitFor(() => expect(terpanggil('hapus_akun')).toHaveLength(1))
  expect(await screen.findByRole('button', { name: 'Masuk sebagai tamu' })).toBeOnTheScreen()
})
test('tamu yang pesanannya masih jalan tidak bisa keluar', async () => {
  aturSesi(SESI_TAMU); tolak('cek_hapus_akun', { message: 'MASIH_ADA_PESANAN' }); await buka('/akun')
  await user.press(await screen.findByRole('button', { name: 'Masuk ke akun lain' })); await user.press(await screen.findByRole('button', { name: 'Ya, hapus dan keluar' }))
  expect(await screen.findByText('Masih ada pesanan yang jalan. Tunggu selesai dulu, ya.')).toBeOnTheScreen()
  expect(supabase.auth.signOut).not.toHaveBeenCalled()
})
test.each([
  ['dikonfirmasi', {}, SESI_TAMU, 1], ['dikonfirmasi', {}, SESI_NAYA, 0], ['menunggu_bayar', {}, SESI_TAMU, 0],
  ['batal', { refund_status: 'menunggu', refund_jumlah: 380000 }, SESI_TAMU, 1], ['batal', { refund_status: 'selesai', refund_jumlah: 380000 }, SESI_TAMU, 0],
  ['kedaluwarsa', { bayar_status: 'menunggu' }, SESI_TAMU, 1], ['kedaluwarsa', {}, SESI_TAMU, 0],
] as const)('rincian pesanan %s %j: ajakan bikin akun selama ada uang tamu di situ', async (status_tampil, beda, sesi, banyak) => {
  aturSesi(sesi)
  jawab('pesanan_saya', [{ id: 'p1', jenis: 'penitipan', status_tampil, total: 380000, sisa_detik: 900, hewan_id: 'h1', nama_hewan: 'Oyen', nama_item: 'Dekat jendela', mulai: null, masuk: '2099-01-19', pulang: '2099-01-23', catatan: null, sudah_ganti: false, bayar_status: null, refund_status: null, dibuat_pada: '2027-01-09T06:20:00Z', ...beda }])
  await buka('/pesanan/p1'); await screen.findByText('Dekat jendela')
  expect(screen.queryAllByRole('button', { name: 'Bikin akun' })).toHaveLength(banyak)
})
