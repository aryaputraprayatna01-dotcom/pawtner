import { act, renderHook } from '@testing-library/react-native'
import { ambilBerbatas } from './ambil'
import { rupiah } from './format'
import { pesanGalat } from './galat'
import { hariIni, malamKe, selisihHari, tambahHari, tulisJam, tulisTanggal, useHari } from './tanggal'

test('rupiah', () => expect(rupiah(380000)).toBe('Rp380.000'))

test('hariIni ikut WIB, bukan jam HP', () => {
  expect(hariIni(new Date('2027-01-09T16:30:00Z'))).toBe('2027-01-09') // 23.30 WIB
  expect(hariIni(new Date('2027-01-09T17:30:00Z'))).toBe('2027-01-10') // 00.30 WIB
})
test('tambahHari dan selisihHari lewat akhir bulan', () => {
  expect(tambahHari('2027-01-30', 3)).toBe('2027-02-02')
  expect(tambahHari('2027-01-01', -1)).toBe('2026-12-31')
  expect(selisihHari('2027-01-30', '2027-02-02')).toBe(3)
})
test('tulisTanggal', () => expect(tulisTanggal('2027-01-16')).toBe('16 Januari'))
test('tulisJam ikut WIB', () => expect(tulisJam('2027-01-16T02:00:00Z')).toBe('09.00'))
test('malamKe', () => {
  expect(malamKe('2027-01-08', '2027-01-12', '2027-01-09')).toEqual({ ke: 2, total: 4 })
  expect(malamKe('2027-01-08', '2027-01-12', '2027-01-12')).toBeNull()
  expect(malamKe('2027-01-08', '2027-01-12', '2027-01-07')).toBeNull()
})

test('galat yang dikenal', () => {
  expect(pesanGalat({ message: 'KAMAR_PENUH' })).toBe('Yah, kamarnya baru aja penuh. Coba tanggal lain, ya.')
  expect(pesanGalat({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe('Email atau kata sandinya salah.')
})
test('internet putus', () => {
  const putus = 'Internetnya putus. Cek koneksi, terus coba lagi.'
  expect(pesanGalat(new TypeError('Network request failed'))).toBe(putus)
  expect(pesanGalat({ message: 'TypeError: Failed to fetch' })).toBe(putus)
  expect(pesanGalat({ name: 'AuthRetryableFetchError', message: '{}' })).toBe(putus)
})
test('permintaan yang menggantung diputus, dan disebut internet putus', async () => {
  jest.useFakeTimers()
  const gantung = (_u: unknown, i?: RequestInit) => new Promise<Response>((_, no) => i?.signal?.addEventListener('abort', () => no(new Error('AbortError: signal is aborted without reason'))))
  const ambil = jest.spyOn(globalThis, 'fetch').mockImplementation(gantung as typeof fetch)
  const hasil = ambilBerbatas('https://x.supabase.co/rest/v1/rpc/buat').then(() => 'ok', pesanGalat)
  const unggah = jest.fn(); ambilBerbatas('https://x.supabase.co/storage/v1/object/hewan/a.jpg').catch(unggah)
  await jest.advanceTimersByTimeAsync(20_000)
  expect(await hasil).toBe('Internetnya putus. Cek koneksi, terus coba lagi.')
  expect(unggah).not.toHaveBeenCalled(); await jest.advanceTimersByTimeAsync(40_000); expect(unggah).toHaveBeenCalled()
  ambil.mockResolvedValue({ ok: true } as Response); await ambilBerbatas('https://x'); expect(jest.getTimerCount()).toBe(0)
  ambil.mockRestore(); jest.useRealTimers()
})
test('galat asing tidak bocor', () => {
  const umum = 'Ada yang nggak beres. Coba lagi sebentar, ya.'
  expect(pesanGalat({ message: 'column "x" does not exist' })).toBe(umum)
  expect(pesanGalat({ message: 'toString' })).toBe(umum)
  expect(pesanGalat(null)).toBe(umum)
})
test('lewat tengah malam WIB, hari di layar ikut berganti tanpa dibuka ulang', async () => {
  jest.useFakeTimers({ now: new Date('2027-01-09T16:59:50Z') }) // 23.59.50 WIB
  const { result } = await renderHook(() => useHari())
  expect(result.current).toBe('2027-01-09')
  await act(async () => { jest.advanceTimersByTime(60_000) })
  expect(result.current).toBe('2027-01-10')
  jest.useRealTimers()
})
