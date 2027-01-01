import { act, screen, userEvent, waitFor } from '@testing-library/react-native'
import Constants from 'expo-constants'
import { isRunningInExpoGo } from 'expo'
import * as N from 'expo-notifications'
import { renderRouter } from 'expo-router/testing-library'
import { Linking } from 'react-native'
import { keluar } from '@/fitur/akun/aksi'
import { aturSesi, bersihkan, jawab, SESI_NAYA, supabase, tampil, terpanggil, tolak } from '@/uji/tiruan'
import { Ajak } from './Ajak'
import { lepasNotif, siapkanNotif } from './data'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: jest.fn(() => false) }))
jest.mock('expo-constants', () => { const a = jest.requireActual('expo-constants'); return { ...a, __esModule: true, default: { ...a.default, expoConfig: { extra: { eas: { projectId: 'proyek' } } } } } })
jest.mock('expo-notifications', () => {
  return {
    AndroidImportance: { HIGH: 4 }, setNotificationHandler: jest.fn(), setNotificationChannelAsync: jest.fn(async () => null), getPermissionsAsync: jest.fn(), requestPermissionsAsync: jest.fn(),
    getExpoPushTokenAsync: jest.fn(async () => ({ data: 'ExponentPushToken[naya]' })), getLastNotificationResponse: jest.fn(() => null), clearLastNotificationResponse: jest.fn(),
    addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })), addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  }
})
const izin = (granted: boolean, canAskAgain = true) => ({ granted, canAskAgain }) as N.NotificationPermissionsStatus
const ketukan = (url: unknown) => ({ notification: { request: { content: { data: { url } } } } }) as unknown as N.NotificationResponse
const user = userEvent.setup()
beforeEach(async () => { await lepasNotif(); bersihkan(); jest.mocked(isRunningInExpoGo).mockReturnValue(false); jest.mocked(N.getPermissionsAsync).mockResolvedValue(izin(true)); jest.mocked(N.getLastNotificationResponse).mockReturnValue(null) })

test('di Expo Go tidak ada ajakan', async () => {
  jest.mocked(isRunningInExpoGo).mockReturnValue(true)
  await tampil(<Ajak teks="Mau dikabarin?" lengkap />); await act(async () => {}); expect(screen.queryByText('Mau dikabarin?')).toBeNull()
})
test('belum tersambung ke proyek Expo: diam saja', async () => {
  const c = Constants.expoConfig!.extra!; const lama = c.eas; c.eas = undefined; expect(await siapkanNotif(true)).toBe('tidak_bisa'); c.eas = lama
})
test('sudah diizinkan: didaftarkan tanpa bertanya lagi', async () => {
  expect(await siapkanNotif()).toBe('nyala'); expect(N.requestPermissionsAsync).not.toHaveBeenCalled(); expect(N.getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: 'proyek' }); expect(terpanggil('daftar_perangkat')).toEqual([{ p_token: 'ExponentPushToken[naya]' }])
})
test('belum diizinkan: baru bertanya setelah tombolnya dipencet', async () => {
  jest.mocked(N.getPermissionsAsync).mockResolvedValue(izin(false)); jest.mocked(N.requestPermissionsAsync).mockResolvedValue(izin(true)); await tampil(<Ajak teks="Mau dikabarin?" />)
  const t = await screen.findByRole('button', { name: 'Nyalain notifikasi' }); expect(N.requestPermissionsAsync).not.toHaveBeenCalled(); await user.press(t)
  await waitFor(() => expect(screen.queryByText('Mau dikabarin?')).toBeNull()); expect(terpanggil('daftar_perangkat')).toHaveLength(1)
})
test('gagal mendaftar: kelihatan, dan bisa dicoba lagi', async () => {
  jest.mocked(N.getPermissionsAsync).mockResolvedValue(izin(false)); jest.mocked(N.requestPermissionsAsync).mockResolvedValue(izin(true)); tolak('daftar_perangkat', { message: 'Network request failed' }); await tampil(<Ajak teks="Mau dikabarin?" />)
  await user.press(await screen.findByRole('button', { name: 'Nyalain notifikasi' })); expect(await screen.findByText('Internetnya putus. Cek koneksi, terus coba lagi.')).toBeOnTheScreen(); expect(screen.getByRole('button', { name: 'Nyalain notifikasi' })).toBeEnabled()
})
test('ditolak permanen: di halaman pesanan diam, di Akun ada jalan ke pengaturan HP', async () => {
  jest.mocked(N.getPermissionsAsync).mockResolvedValue(izin(false, false)); const buka = jest.spyOn(Linking, 'openSettings').mockResolvedValue(); const a = await tampil(<Ajak teks="Mau dikabarin?" />)
  await waitFor(() => expect(N.getPermissionsAsync).toHaveBeenCalled()); await act(async () => {}); expect(screen.queryByRole('button')).toBeNull(); await a.unmount()
  await tampil(<Ajak teks="Mau dikabarin?" lengkap />); await user.press(await screen.findByRole('button', { name: 'Buka pengaturan HP' })); expect(buka).toHaveBeenCalled()
})
test('keluar melepas HP ini dulu, dan tetap keluar walau servernya tidak menjawab', async () => {
  aturSesi(SESI_NAYA); await siapkanNotif(); await keluar(); expect(terpanggil('lepas_perangkat')).toEqual([{ p_token: 'ExponentPushToken[naya]' }]); expect(supabase.auth.signOut).toHaveBeenCalledTimes(1)
  await siapkanNotif(); tolak('lepas_perangkat', { message: 'Network request failed' }); await keluar(); expect(supabase.auth.signOut).toHaveBeenCalledTimes(2)
  await keluar(); expect(terpanggil('lepas_perangkat')).toHaveLength(2) // sudah dilepas, tidak diulang
})
test('keluar selagi pendaftarannya masih jalan: ditunggu, lalu dilepas', async () => {
  let jadi = (_: { data: string }) => {}; jest.mocked(N.getExpoPushTokenAsync).mockReturnValueOnce(new Promise((ok) => { jadi = ok as typeof jadi })); aturSesi(SESI_NAYA)
  const daftar = siapkanNotif(), pergi = keluar(); await act(async () => {}); expect(supabase.auth.signOut).not.toHaveBeenCalled(); jadi({ data: 'ExponentPushToken[telat]' }); await Promise.all([daftar, pergi])
  expect(terpanggil('lepas_perangkat')).toEqual([{ p_token: 'ExponentPushToken[telat]' }]); expect(supabase.auth.signOut).toHaveBeenCalledTimes(1)
})
describe('ketuk notifikasi', () => {
  beforeEach(() => { aturSesi(SESI_NAYA); jawab('profil', { nama: 'Naya', telepon: null, peran: 'pelanggan' }) })
  const buka = async () => { const r = await renderRouter('./src/app', { initialUrl: '/' }); await waitFor(() => expect(N.addNotificationResponseReceivedListener).toHaveBeenCalled()); return r }
  test('waktu aplikasinya mati: langsung ke layarnya, sekali saja', async () => {
    jest.mocked(N.getLastNotificationResponse).mockReturnValue(ketukan('/anabul')); await buka(); await waitFor(() => expect(screen).toHavePathname('/anabul')); expect(N.clearLastNotificationResponse).toHaveBeenCalled()
  })
  test.each(['https://jahat.id', '//jahat.id', 'pawtner://x', undefined, 7])('alamat %s diabaikan', async (url) => {
    await buka(); await act(async () => { jest.mocked(N.addNotificationResponseReceivedListener).mock.calls[0][0](ketukan(url)) }); expect(screen).toHavePathname('/')
  })
  test('sedang terbuka: isinya dimuat ulang', async () => {
    await buka(); await waitFor(() => expect(terpanggil('profil').length).toBeGreaterThan(0)); const n = terpanggil('profil').length
    await act(async () => { jest.mocked(N.addNotificationReceivedListener).mock.calls[0][0]({} as N.Notification) }); await waitFor(() => expect(terpanggil('profil').length).toBeGreaterThan(n))
  })
})
