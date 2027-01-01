import { act, screen, userEvent, waitFor } from '@testing-library/react-native'
import { reloadAppAsync } from 'expo'
import { renderRouter } from 'expo-router/testing-library'
import { openBrowserAsync } from 'expo-web-browser'
import { adaSesiTersimpan, aturSesi, bersihkan, jawab, SESI_NAYA, supabase, terpanggil, tolak } from '@/uji/tiruan'
import { daftar, gantiSandi, hapusAkun, masuk, periksaDaftar, periksaTelepon } from './aksi'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn() }))
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => ({ type: 'opened' })), openAuthSessionAsync: jest.fn() }))
beforeEach(bersihkan)
const tombol = (name: string) => screen.getByRole('button', { name })

test('periksaDaftar', () => {
  expect(periksaDaftar({ nama: ' ', email: 'naya@', sandi: '1234567' })).toEqual({ nama: 'Namanya diisi dulu, ya.', email: 'Emailnya belum bener.', sandi: 'Minimal 8 huruf, ya.' })
  expect(periksaDaftar({ nama: 'Naya', email: ' naya@contoh.id ', sandi: '12345678' })).toEqual({})
})
test('periksaTelepon', () => {
  expect(['081234567890', '+62 812-3456-7890', '62812345678'].map(periksaTelepon)).toEqual([true, true, true])
  expect(['123', '021555', 'abc', '0812'].map(periksaTelepon)).toEqual([false, false, false, false])
})
test('email dirapikan sebelum dikirim, nama ikut terkirim', async () => {
  supabase.auth.signUp.mockResolvedValue({ data: { session: {} }, error: null })
  await daftar({ nama: ' Naya ', email: ' Naya@Contoh.id ', sandi: '12345678' })
  expect(supabase.auth.signUp).toHaveBeenCalledWith({ email: 'naya@contoh.id', password: '12345678', options: { data: { nama: 'Naya' } } })
})
test('daftar yang masih menunggu konfirmasi email tidak dianggap masuk', async () => {
  supabase.auth.signUp.mockResolvedValue({ data: { session: null }, error: null })
  await expect(daftar({ nama: 'Naya', email: 'naya@contoh.id', sandi: '12345678' })).rejects.toMatchObject({ code: 'email_not_confirmed' })
})
test('masuk melempar galat dari server', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials' } })
  await expect(masuk('naya@contoh.id', 'salah')).rejects.toMatchObject({ code: 'invalid_credentials' })
})
test('ganti sandi yang gagal di langkah kedua bisa dicoba lagi tanpa kode baru', async () => {
  supabase.auth.verifyOtp.mockImplementation(async () => { aturSesi(SESI_NAYA); return { data: {}, error: null } })
  supabase.auth.updateUser.mockResolvedValueOnce({ data: {}, error: { code: 'same_password' } }).mockResolvedValueOnce({ data: {}, error: null })
  const isi = { email: 'naya@contoh.id', kode: '123456', sandi: 'barubaru1' }
  await expect(gantiSandi(isi)).rejects.toMatchObject({ code: 'same_password' })
  await gantiSandi(isi)
  expect(supabase.auth.verifyOtp).toHaveBeenCalledTimes(1)
})

test.each(['MASIH_ADA_PESANAN', 'MASIH_ADA_REFUND', 'MASIH_CEK_BAYAR'])('hapusAkun berhenti sebelum fotonya dihapus: %s', async (message) => {
  aturSesi(SESI_NAYA); tolak('cek_hapus_akun', { message })
  await expect(hapusAkun()).rejects.toMatchObject({ message })
  expect(supabase.storage.from).not.toHaveBeenCalled()
  expect(terpanggil('hapus_akun')).toEqual([])
  expect(supabase.auth.signOut).not.toHaveBeenCalled()
})
test('hapusAkun menghapus foto di dua tempat, lalu akunnya, lalu keluar', async () => {
  aturSesi(SESI_NAYA)
  await hapusAkun()
  expect(supabase.storage.from.mock.calls).toEqual(expect.arrayContaining([['hewan'], ['vaksin']]))
  expect(supabase.storage.from('hewan').remove).toHaveBeenCalledWith(['naya/oyen.jpg'])
  expect(terpanggil('hapus_akun')).toHaveLength(1)
  expect(supabase.auth.signOut).toHaveBeenCalled()
})

test('belum masuk diarahkan ke layar masuk, lalu salah sandi bisa dicoba lagi', async () => {
  supabase.auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'invalid_credentials' } })
  await renderRouter('./src/app', { initialUrl: '/akun' })
  expect(await screen.findByText('Mau mulai dari mana?')).toBeOnTheScreen()
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
  await user.type(screen.getByLabelText('Email'), 'naya@contoh.id')
  await user.type(screen.getByLabelText('Kata sandi'), 'salahsalah')
  await user.press(tombol('Masuk'))
  expect(await screen.findByText('Email atau kata sandinya salah.')).toBeOnTheScreen()
  expect(tombol('Masuk')).toBeEnabled()
})
test('sudah masuk: layar akun bisa dibuka, dan keluar mengembalikan ke layar masuk', async () => {
  aturSesi(SESI_NAYA); jawab('profil', { nama: 'Naya', telepon: null })
  await renderRouter('./src/app', { initialUrl: '/akun' })
  expect(await screen.findByText('Naya')).toBeOnTheScreen()
  await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(tombol('Keluar'))
  await waitFor(() => expect(screen.getByText('Mau mulai dari mana?')).toBeOnTheScreen())
})
test('hapus akun minta konfirmasi dulu', async () => {
  aturSesi(SESI_NAYA); jawab('profil', { nama: 'Naya', telepon: null })
  await renderRouter('./src/app', { initialUrl: '/akun' })
  const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
  await user.press(await screen.findByRole('button', { name: 'Hapus akun' }))
  expect(terpanggil('hapus_akun')).toEqual([])
  await user.press(await screen.findByRole('button', { name: 'Ya, hapus semuanya' }))
  await waitFor(() => expect(terpanggil('hapus_akun')).toHaveLength(1))
})

describe('dibuka tanpa internet, tokennya sudah basi', () => {
  const buka = () => renderRouter('./src/app', { initialUrl: '/akun' })
  beforeEach(() => { adaSesiTersimpan.mockReturnValue(true); jawab('profil', { nama: 'Naya', telepon: null }) })
  test('bukan layar masuk, dan bisa dicoba lagi', async () => {
    await buka(); expect(await screen.findByText('Internetnya putus')).toBeOnTheScreen(); expect(screen.queryByText('Mau mulai dari mana?')).toBeNull()
    await userEvent.setup({ advanceTimers: jest.advanceTimersByTime }).press(tombol('Coba lagi'))
    expect(reloadAppAsync).toHaveBeenCalledTimes(1)
  })
  test('tersambung lagi dengan sendirinya: langsung terbuka', async () => {
    await buka(); await screen.findByText('Internetnya putus'); await act(async () => aturSesi(SESI_NAYA)); expect(await screen.findByText('Naya')).toBeOnTheScreen()
  })
  test('server lama menjawab: layar pembuka tidak ditahan lebih dari 5 detik', async () => {
    supabase.auth.onAuthStateChange.mockImplementationOnce(() => ({ data: { subscription: { unsubscribe: () => false } } }))
    await buka(); expect(screen.queryByText('Internetnya putus')).toBeNull()
    await act(async () => { jest.advanceTimersByTime(5000) }); expect(screen.getByText('Internetnya putus')).toBeOnTheScreen()
  })
  test('sesi yang ditolak server tetap diarahkan ke layar masuk', async () => {
    await buka(); await screen.findByText('Internetnya putus'); adaSesiTersimpan.mockReturnValue(false)
    await act(async () => aturSesi(null)); expect(await screen.findByText('Mau mulai dari mana?')).toBeOnTheScreen()
  })
})
test.each([['/daftar', null, 'Dengan daftar, kamu setuju sama syarat pemakaian dan kebijakan privasi.'], ['/akun', SESI_NAYA, null]] as const)('tautan hukum di %s membuka situsnya', async (alamat, sesi, kalimat) => {
  process.env.EXPO_PUBLIC_SITUS = 'https://uji.id/'; aturSesi(sesi); await renderRouter('./src/app', { initialUrl: alamat })
  const user = userEvent.setup(), tautan = (n: RegExp) => screen.getByRole(kalimat ? 'link' : 'button', { name: n })
  await waitFor(() => expect(tautan(/kebijakan privasi/i)).toBeOnTheScreen()); if (kalimat) expect(screen.getByText(kalimat)).toBeOnTheScreen()
  await user.press(tautan(/kebijakan privasi/i)); await user.press(tautan(/syarat pemakaian/i)); expect(jest.mocked(openBrowserAsync).mock.calls).toEqual([['https://uji.id/privasi.html'], ['https://uji.id/syarat.html']])
  delete process.env.EXPO_PUBLIC_SITUS
})
test('tanpa alamat situs tidak ada tautan mati', async () => {
  aturSesi(SESI_NAYA); await renderRouter('./src/app', { initialUrl: '/akun' }); await waitFor(() => expect(tombol('Keluar')).toBeOnTheScreen()); expect(screen.queryByText(/privasi/i)).toBeNull()
})
