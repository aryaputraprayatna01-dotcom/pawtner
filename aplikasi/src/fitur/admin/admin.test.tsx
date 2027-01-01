import { focusManager } from '@tanstack/react-query'
import { act, screen, userEvent, waitFor, within } from '@testing-library/react-native'
import { router } from 'expo-router'
import { renderRouter } from 'expo-router/testing-library'
import HariIni from '@/app/(pelanggan)/admin/index'
import Jam from '@/app/(pelanggan)/admin/jam'
import Katalog from '@/app/(pelanggan)/admin/katalog'
import Pesanan from '@/app/(pelanggan)/admin/pesanan'
import Petugas from '@/app/(pelanggan)/admin/petugas'
import Uang from '@/app/(pelanggan)/admin/uang'
import Vaksin from '@/app/(pelanggan)/admin/vaksin'
import { aturSesi, bekukanTanggal, bersihkan, jawab, SESI_NAYA, tampil, terpanggil, tersimpan, tolak } from '@/uji/tiruan'
import { PenyediaSesi } from '@/fitur/akun/sesi'
import { bacaAngka, type PesananAdmin, type Refund } from './data'

jest.mock('@/lib/supabase', () => jest.requireActual('@/uji/tiruan'))
const user = userEvent.setup()
const refund = (x: Partial<Refund> = {}): Refund => ({ pesanan_id: 'p1', jumlah: 47500, persen: 50, alasan: 'Dibatalkan pelanggan', status: 'manual', tujuan: 'BCA 111222333 Naya', dibuat_pada: '2027-01-09T01:00:00Z', selesai_pada: null, nama_hewan: 'Nikita', nama_pemilik: 'Naya', telepon: '0812', ...x })
const pesanan = (x: Partial<PesananAdmin> = {}): PesananAdmin => ({ id: 'p1', jenis: 'grooming', status: 'dikonfirmasi', total: 145000, nama_hewan: 'Kinta', nama_item: 'Mandi', mulai: '2027-01-10T02:00:00Z', masuk: null, pulang: null, catatan: null, nama_pemilik: 'Naya', telepon: '0812', petugas_id: null, nama_petugas: null, bayar_status: 'lunas', refund_jumlah: null, refund_status: null, ...x })
const tekan = async (name: string | RegExp) => user.press(await screen.findByRole('button', { name }))
const isi = async (label: string, t: string) => { const e = await screen.findByLabelText(label); await user.clear(e); await user.type(e, t) }
/** Isi update terakhir ke sebuah tabel: [nilai, kolom kunci, id]. */
const diubah = (tabel: string) => (terpanggil(tabel) as unknown[][][]).filter((c) => c[0][0] === 'update').map((c) => [c[0][1], ...c.slice(1).map((e) => e.slice(1))])
const dihapus = (tabel: string) => (terpanggil(tabel) as unknown[][][]).filter((c) => c[0][0] === 'delete').map((c) => c.slice(1).map((e) => e.slice(1)))
beforeEach(() => {
  bersihkan(); bekukanTanggal('2027-01-09T06:24:00Z'); aturSesi(SESI_NAYA); jawab('profil', { nama: 'Wulan', telepon: null, peran: 'admin' })
  jawab('admin_petugas', [{ id: 'u1', nama: 'Raka', email: 'raka@contoh.id', peran: 'petugas' }, { id: 'naya', nama: 'Wulan', email: 'naya@contoh.id', peran: 'admin' }])
})
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks() })

test('angka rupiah: titik boleh, selain itu tidak', () => { expect(['95.000', '1.250.000', '95000', ' 2 ', '', '-5', '9,5', '4.5', '95.00', 'abc', '0'].map(bacaAngka)).toEqual([95000, 1250000, 95000, 2, null, null, null, null, null, null, 0]) })
test('tombol admin cuma buat admin', async () => {
  await renderRouter('./src/app', { initialUrl: '/akun' }); expect(await screen.findByRole('button', { name: 'Buka admin' })).toBeOnTheScreen()
})
test('pelanggan yang membuka /admin dikembalikan', async () => {
  jawab('profil', { nama: 'Naya', telepon: null, peran: 'pelanggan' }); const r = await renderRouter('./src/app', { initialUrl: '/admin' }); await waitFor(() => expect(r.getPathname()).toBe('/'))
})
test('hari ini: yang belum beres disebut satu-satu dan membuka layarnya', async () => {
  jawab('admin_refund', [refund(), refund({ pesanan_id: 'p9', status: 'selesai' })]); jawab('admin_vaksin', [{ id: 'v1' }, { id: 'v2' }]); jawab('admin_pesanan', [pesanan(), pesanan({ id: 'p2', petugas_id: 'u1', nama_hewan: 'Milo' }), pesanan({ id: 'p3', jenis: 'penitipan', mulai: null, masuk: '2027-01-08', pulang: '2027-01-12', status: 'berjalan' })])
  jawab('tipe_kamar', [{ id: 'k1', nama: 'Dekat jendela', jumlah: 3 }]); jawab('ketersediaan_kamar', [{ tanggal: '2027-01-09', sisa: 1 }, { tanggal: '2027-01-10', sisa: 0 }])
  const buka = jest.spyOn(router, 'push').mockImplementation(() => {}); await tampil(<HariIni />)
  expect(await screen.findByText('1 anabul nginep, 0 mandi hari ini.')).toBeOnTheScreen(); expect(await screen.findByLabelText('Dekat jendela, 9 Januari, terisi 2 dari 3')).toBeOnTheScreen(); expect(screen.getByLabelText('Dekat jendela, 10 Januari, terisi 3 dari 3')).toBeOnTheScreen()
  await tekan('Kinta belum ada yang pegang, besok, jam 09.00'); expect(buka).toHaveBeenLastCalledWith('/admin/pesanan'); await tekan('2 catatan vaksin belum dicek'); expect(buka).toHaveBeenLastCalledWith('/admin/vaksin')
  await tekan('Balikin Rp47.500 ke Naya'); expect(buka).toHaveBeenLastCalledWith('/admin/uang'); expect(screen.queryByText(/Milo/)).toBeNull()
})
test('semua beres', async () => { await tampil(<HariIni />); expect(await screen.findByText('Semua beres.')).toBeOnTheScreen() })

test('refund: tujuan yang tampil ikut dikirim, setelah ditanya dulu', async () => {
  jawab('admin_refund', [refund()]); await tampil(<Uang />); await tekan('Udah ditransfer'); expect(await screen.findByText('Rp47.500 ke BCA 111222333 Naya.')).toBeOnTheScreen(); expect(terpanggil('admin_selesai_refund')).toEqual([])
  await tekan('Ya, udah kukirim'); expect(terpanggil('admin_selesai_refund')).toEqual([{ p_pesanan: 'p1', p_tujuan: 'BCA 111222333 Naya', p_lihat: 'BCA 111222333 Naya' }])
})
test('refund tanpa tujuan: admin mengetiknya dulu', async () => {
  jawab('admin_refund', [refund({ tujuan: null })]); await tampil(<Uang />); await tekan('Udah ditransfer'); expect(screen.getByText('Tulis bank atau e-wallet, nomornya, dan atas nama siapa.')).toBeOnTheScreen()
  await isi('Ditransfer ke mana?', 'DANA 0812333444 Naya'); await tekan('Udah ditransfer'); await tekan('Ya, udah kukirim'); expect(terpanggil('admin_selesai_refund')).toEqual([{ p_pesanan: 'p1', p_tujuan: 'DANA 0812333444 Naya', p_lihat: null }])
})
test('tujuan berganti selagi admin di aplikasi bank: ditanya transfernya ke yang mana', async () => {
  jawab('admin_refund', [refund()]); await tampil(<Uang />); await screen.findByText('BCA 111222333 Naya'); jawab('admin_refund', [refund({ tujuan: 'DANA 0812000111 Naya' })]); await act(async () => { focusManager.setFocused(false); focusManager.setFocused(true) })
  expect(await screen.findByText('Pelanggan barusan ganti tujuannya. Kamu transfer ke yang mana?')).toBeOnTheScreen(); await tekan('Udah ditransfer'); expect(screen.getByText('Pilih dulu yang mana.')).toBeOnTheScreen()
  await user.press(screen.getByRole('radio', { name: 'BCA 111222333 Naya' })); await tekan('Udah ditransfer'); await tekan('Ya, udah kukirim')
  expect(terpanggil('admin_selesai_refund')).toEqual([{ p_pesanan: 'p1', p_tujuan: 'BCA 111222333 Naya', p_lihat: 'DANA 0812000111 Naya' }]); focusManager.setFocused(undefined)
})
test('tujuan keburu diganti pelanggan: diberi tahu, lembarnya tetap terbuka', async () => {
  jawab('admin_refund', [refund()]); tolak('admin_selesai_refund', { message: 'TUJUAN_BERUBAH' }); await tampil(<Uang />); await tekan('Udah ditransfer'); await tekan('Ya, udah kukirim')
  expect(await screen.findByText('Tujuannya barusan diganti pelanggan. Cek lagi sebelum transfer, ya.')).toBeOnTheScreen()
})
test('laporan: masuk, balik, bersih, dan bisa mundur sebulan', async () => {
  jawab('admin_laporan', [{ jenis: 'grooming', pesanan: 3, masuk: 300000, balik: 50000 }, { jenis: 'penitipan', pesanan: 2, masuk: 500000, balik: 0 }]); await tampil(<Uang />)
  expect(await screen.findByText('Rp750.000')).toBeOnTheScreen(); expect(screen.getByText('Januari 2027')).toBeOnTheScreen(); await tekan('Bulan sebelumnya'); expect(await screen.findByText('Desember 2026')).toBeOnTheScreen(); expect(terpanggil('admin_laporan')).toEqual([{ p_bulan: '2027-01-01' }, { p_bulan: '2026-12-01' }])
})

test('vaksin: terima dan tolak', async () => {
  const v = { id: 'v1', jenis: 'rabies', diberikan_pada: '2026-08-14', berlaku_sampai: '2027-08-14', bukti_path: 'naya/a.jpg', nama_hewan: 'Oyen', nama_pemilik: 'Naya', telepon: null, nginep_mulai: '2027-01-12' }
  jawab('admin_vaksin', [v, { ...v, id: 'v2', bukti_path: null, nama_hewan: 'Bubu', nginep_mulai: null }]); await tampil(<Vaksin />)
  expect(await screen.findByText('Nginep mulai 12 Januari')).toBeOnTheScreen(); expect(await screen.findByLabelText('Buku vaksin Oyen')).toBeOnTheScreen(); expect(screen.getByText('Nggak ada fotonya.')).toBeOnTheScreen()
  await tekan('Terima vaksin Oyen'); await tekan('Tolak vaksin Bubu'); expect(terpanggil('admin_nilai_vaksin')).toEqual([{ p_vaksin: 'v1', p_status: 'terverifikasi' }, { p_vaksin: 'v2', p_status: 'ditolak' }])
})

test('pesanan: pilih petugas', async () => {
  jawab('admin_pesanan', [pesanan()]); await tampil(<Pesanan />); await tekan(/^Kinta/); await user.press(await screen.findByRole('radio', { name: 'Raka' })); expect(terpanggil('admin_pilih_petugas')).toEqual([{ p_pesanan: 'p1', p_petugas: 'u1' }])
})
test('pesanan: batal minta alasan, dan menyebut uang yang balik', async () => {
  jawab('admin_pesanan', [pesanan()]); await tampil(<Pesanan />); await tekan(/^Kinta/); await tekan('Batalin pesanan'); expect(screen.getByText('Uangnya balik penuh, Rp145.000. Pelanggan ikut baca alasannya.')).toBeOnTheScreen()
  await tekan('Ya, batalin'); expect(screen.getByText('Tulis alasannya dulu, soalnya pelanggan ikut baca.')).toBeOnTheScreen(); expect(terpanggil('admin_batalkan')).toEqual([])
  await isi('Alasannya', 'AC ruang mandi rusak.'); await tekan('Ya, batalin'); expect(terpanggil('admin_batalkan')).toEqual([{ p_pesanan: 'p1', p_alasan: 'AC ruang mandi rusak.' }])
})
test('pesanan yang ditutup karena nggak datang: uangnya masih bisa dibalikkan', async () => {
  jawab('admin_pesanan', [pesanan({ status: 'batal' })]); await tampil(<Pesanan />); await tekan(/^Kinta/); await tekan('Balikin uangnya penuh'); await isi('Alasannya', 'Petugas kami keliru.'); await tekan('Ya, balikin'); expect(terpanggil('admin_batalkan')).toEqual([{ p_pesanan: 'p1', p_alasan: 'Petugas kami keliru.' }])
})
test('pesanan yang batal dan uangnya sudah diurus tidak punya tombol lagi', async () => {
  jawab('admin_pesanan', [pesanan({ status: 'batal', refund_jumlah: 72500, refund_status: 'manual' })]); await tampil(<Pesanan />); await tekan(/^Kinta/); expect(await screen.findByText('Rp72.500 belum dibalikin. Buka menu Uang.')).toBeOnTheScreen(); expect(screen.queryByRole('button', { name: 'Balikin uangnya penuh' })).toBeNull()
})
test('pesanan: ganti rentang tanggal', async () => {
  await tampil(<Pesanan />); expect(await screen.findByText('Nggak ada pesanan di rentang ini.')).toBeOnTheScreen(); await user.press(screen.getByRole('radio', { name: '30 hari lalu' }))
  await waitFor(() => expect(terpanggil('admin_pesanan')).toEqual([{ p_dari: '2027-01-09', p_sampai: '2027-01-15' }, { p_dari: '2026-12-10', p_sampai: '2027-01-08' }]))
})

test('petugas: tambah lewat email, copot setelah ditanya, diri sendiri tidak ada tombolnya', async () => {
  await tampil(<PenyediaSesi><Petugas /></PenyediaSesi>); expect(await screen.findByText('raka@contoh.id')).toBeOnTheScreen(); expect(screen.getAllByRole('button', { name: /^Copot/ })).toHaveLength(1)
  await isi('Email akunnya', 'tari@contoh.id'); await tekan('Simpan'); await tekan('Copot Raka'); await tekan('Ya, copot')
  expect(terpanggil('admin_atur_peran')).toEqual([{ p_email: 'tari@contoh.id', p_peran: 'petugas' }, { p_email: 'raka@contoh.id', p_peran: 'pelanggan' }])
})

describe('katalog', () => {
  const MANDI = { id: 'g1', lokasi_id: 'l1', nama: 'Mandi', isi: 'Sampo', jenis: 'kucing', berat_min: 0, berat_max: 15, cukur: false, harga: 65000, durasi_menit: 90, aktif: true }
  beforeEach(() => { jawab('lokasi', [{ id: 'l1', nama: 'Pawtner', alamat: 'Jl. Uji' }]); jawab('paket_grooming', [MANDI]); jawab('tipe_kamar', [{ id: 'k1', lokasi_id: 'l1', nama: 'Standar', isi: 'Kasur', jenis: 'kucing', harga_malam: 75000, jumlah: 5, aktif: true }]); jawab('aturan_refund', [{ jenis: 'grooming', lebih_dari_jam: 24, persen: 100 }]) })
  test('ubah harga, angka ngawur ditolak', async () => {
    await tampil(<Katalog />); await tekan(/^Mandi, kucing/); await isi('Harga', 'murah'); await tekan('Simpan'); expect(screen.getByText('Isi angkanya, ya.')).toBeOnTheScreen(); expect(diubah('paket_grooming')).toEqual([])
    await isi('Harga', '70.000'); await tekan('Simpan'); expect(diubah('paket_grooming')).toEqual([[{ nama: 'Mandi', isi: 'Sampo', harga: 70000, durasi_menit: 90 }, ['id', 'g1']]])
  })
  test('sembunyikan paket', async () => { await tampil(<Katalog />); await tekan(/^Mandi, kucing/); await tekan('Sembunyiin'); expect(diubah('paket_grooming')).toEqual([[{ aktif: false }, ['id', 'g1']]]) })
  test('tambah kamar', async () => {
    await tampil(<Katalog />); await user.press(await screen.findByRole('radio', { name: 'Kamar' })); await tekan('Tambah kamar'); await isi('Nama', 'Loteng'); await isi('Isinya', 'Kasur'); await isi('Harga per malam', '80000'); await isi('Jumlah kamar', '2'); await tekan('Simpan')
    expect(tersimpan('tipe_kamar')).toEqual([{ lokasi_id: 'l1', jenis: 'kucing', nama: 'Loteng', isi: 'Kasur', harga_malam: 80000, jumlah: 2 }])
  })
  test('ubah persen refund, paling tinggi 100', async () => {
    await tampil(<Katalog />); await user.press(await screen.findByRole('radio', { name: 'Batal' })); await isi('Grooming, lebih dari 24 jam', '120'); await tekan('Simpan'); expect(screen.getByText('Isi 0 sampai 100.')).toBeOnTheScreen()
    await isi('Grooming, lebih dari 24 jam', '90'); await tekan('Simpan'); expect(diubah('aturan_refund')).toEqual([[{ persen: 90 }, ['jenis', 'grooming'], ['lebih_dari_jam', 24]]])
  })
})

describe('jam grooming', () => {
  beforeEach(() => { jawab('lokasi', [{ id: 'l1', nama: 'Pawtner', alamat: 'x' }]); jawab('jam_grooming', [{ hari: 1, jam: '09:00:00', kapasitas: 2 }, { hari: 2, jam: '10:30:00', kapasitas: 1 }]) })
  test('kapasitas naik turun, dan jam dihapus', async () => {
    await tampil(<Jam />); const baris = within(await screen.findByLabelText('Senin jam 09.00')); expect(baris.getByText('2 anabul')).toBeOnTheScreen()
    await tekan('Tambah kapasitas jam 09.00'); await tekan('Hapus jam 09.00'); expect(diubah('jam_grooming')).toEqual([[{ kapasitas: 3 }, ['lokasi_id', 'l1'], ['hari', 1], ['jam', '09:00:00']]]); expect(dihapus('jam_grooming')).toEqual([[['lokasi_id', 'l1'], ['hari', 1], ['jam', '09:00:00']]])
  })
  test('tambah jam di semua hari melewati yang sudah ada', async () => {
    await tampil(<Jam />); await screen.findByLabelText('Senin jam 09.00'); await isi('Jam baru', '25.00'); await tekan('Tambah jam'); expect(screen.getByText('Contohnya 09.00.')).toBeOnTheScreen()
    await isi('Jam baru', '9.00'); await user.press(screen.getByRole('radio', { name: 'Semua hari' })); await tekan('Tambah jam')
    expect((tersimpan('jam_grooming')[0] as { hari: number; jam: string }[]).map((x) => [x.hari, x.jam])).toEqual([0, 2, 3, 4, 5, 6].map((h) => [h, '09:00:00']))
  })
  test('libur ditambah dan dibuka lagi', async () => {
    jawab('libur', [{ tanggal: '2027-03-20', ket: 'Lebaran' }]); await tampil(<Jam />); await isi('Tanggal libur', '17082027'); await tekan('Tambah libur'); expect(tersimpan('libur')).toEqual([{ tanggal: '2027-08-17', ket: null }])
    await tekan('Buka lagi 20 Maret'); expect(dihapus('libur')).toEqual([[['tanggal', '2027-03-20']]])
  })
})
