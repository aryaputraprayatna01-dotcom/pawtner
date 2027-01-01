// Di Expo Go Android, memuat expo-notifications saja sudah memunculkan galat. Di sini pustakanya sengaja meledak kalau disentuh.
import { isRunningInExpoGo } from 'expo'
import { siapkanNotif } from './data'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
jest.mock('expo', () => ({ ...jest.requireActual('expo'), isRunningInExpoGo: jest.fn() }))
jest.mock('expo-constants', () => { const a = jest.requireActual('expo-constants'); return { ...a, __esModule: true, default: { ...a.default, expoConfig: { extra: { eas: { projectId: 'proyek' } } } } } })
jest.mock('expo-notifications', () => { throw new Error('pustakanya dimuat') })

test('di Expo Go pustakanya tidak pernah dimuat', async () => {
  jest.mocked(isRunningInExpoGo).mockReturnValue(true); expect(await siapkanNotif(true)).toBe('tidak_bisa')
  jest.mocked(isRunningInExpoGo).mockReturnValue(false); await expect(siapkanNotif()).rejects.toThrow('pustakanya dimuat')
})
