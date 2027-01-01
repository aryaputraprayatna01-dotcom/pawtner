// Satu-satunya tempat galat diubah jadi kalimat buat pelanggan. Pesan mentah tidak pernah ditampilkan.
const TEKS = new Map([
  ['HEWAN_TIDAK_ADA', 'Anabulnya nggak ketemu. Coba pilih lagi, ya.'],
  ['SLOT_PENUH', 'Jam ini baru aja diambil orang. Pilih jam lain, ya.'],
  ['KAMAR_PENUH', 'Yah, kamarnya baru aja penuh. Coba tanggal lain, ya.'],
  ['KAMAR_TIDAK_COCOK', 'Kamar ini bukan buat anabulmu. Pilih yang lain, ya.'],
  ['PAKET_TIDAK_COCOK', 'Paket ini nggak cocok buat anabulmu. Pilih yang lain, ya.'],
  ['HEWAN_SUDAH_ADA_JADWAL', 'Anabul ini udah punya jadwal di waktu itu.'],
  ['VAKSIN_KURANG', 'Vaksinnya belum lengkap buat nginep. Lengkapi dulu, ya.'],
  ['TANGGAL_TIDAK_BISA', 'Tanggal ini nggak bisa dipilih. Coba tanggal lain, ya.'],
  ['TERLALU_LAMA', 'Sekali nginep paling lama 30 malam, ya.'],
  ['TERLALU_BANYAK_TAHAN', 'Kamu masih punya 3 pesanan yang belum dibayar. Bayar atau batalin dulu, ya.'],
  ['TIDAK_BISA_BATAL', 'Pesanan ini nggak bisa dibatalin dari sini.'],
  ['TAHANAN_HABIS', 'Waktunya keburu habis. Pesan lagi aja, ya.'],
  ['SUDAH_DIBAYAR', 'Pesanan ini udah dibayar, kok.'],
  ['ORDER_TIDAK_ADA', 'Pesanannya nggak ketemu.'],
  ['BAYAR_GANGGUAN', 'Halaman bayarnya lagi ada gangguan. Coba lagi sebentar, ya.'],
  ['PERSEN_BERUBAH', 'Uang yang balik barusan berubah. Cek lagi angkanya, ya.'],
  ['TUJUAN_KURANG', 'Tulis bank atau e-wallet, nomornya, dan atas nama siapa.'],
  ['REFUND_TIDAK_ADA', 'Uangnya udah kami kirim, jadi nggak bisa diubah lagi.'],
  ['SUDAH_PERNAH_GANTI', 'Jadwalnya udah pernah diganti. Cuma bisa sekali, ya.'],
  ['TERLALU_MEPET', 'Ganti jadwal paling lambat 24 jam sebelumnya, ya.'],
  ['TIDAK_BISA_GANTI', 'Jadwal pesanan ini nggak bisa diganti.'],
  ['MASIH_ADA_REFUND', 'Masih ada uang yang belum balik ke kamu. Tunggu beres dulu, ya.'],
  ['MASIH_CEK_BAYAR', 'Pembayaranmu masih kami cek. Coba lagi 2 jam lagi, ya.'],
  ['MASIH_ADA_PESANAN', 'Masih ada pesanan yang jalan. Tunggu selesai dulu, ya.'],
  ['BUKAN_PETUGAS', 'Halaman ini khusus petugas.'],
  ['TUGAS_BELUM_BISA', 'Tugasnya barusan berubah. Cek lagi, ya.'],
  ['BELUM_LEWAT', 'Waktunya belum lewat. Tunggu dulu, siapa tahu masih di jalan.'],
  ['KABAR_KOSONG', 'Tulis kabarnya dulu, ya.'],
  ['BUKAN_ADMIN', 'Halaman ini khusus admin.'],
  ['ALASAN_KURANG', 'Tulis alasannya dulu, soalnya pelanggan ikut baca.'],
  ['TUJUAN_BERUBAH', 'Tujuannya barusan diganti pelanggan. Cek lagi sebelum transfer, ya.'],
  ['AKUN_TIDAK_ADA', 'Akunnya nggak ketemu. Suruh daftar dulu di aplikasi, ya.'],
  ['PERAN_SENDIRI', 'Peranmu sendiri nggak bisa diubah dari sini.'],
  ['23505', 'Yang itu udah ada.'],
  ['invalid_credentials', 'Email atau kata sandinya salah.'],
  ['user_already_exists', 'Email ini udah terdaftar. Masuk aja, ya.'],
  ['email_exists', 'Email ini udah dipakai akun lain. Pakai email lain, ya.'],
  ['anonymous_provider_disabled', 'Mode tamunya lagi mati. Masuk atau daftar dulu, ya.'],
  ['weak_password', 'Kata sandinya minimal 8 huruf, ya.'],
  ['same_password', 'Sandinya sama kayak yang lama. Pakai yang lain, ya.'],
  ['otp_expired', 'Kodenya salah atau udah basi. Minta kode baru, ya.'],
  ['email_address_invalid', 'Emailnya belum bener.'],
  ['email_not_confirmed', 'Emailnya belum dikonfirmasi. Cek kotak masukmu, ya.'],
  ['over_request_rate_limit', 'Kebanyakan nyoba. Tunggu sebentar, ya.'],
  ['over_email_send_rate_limit', 'Kebanyakan nyoba. Tunggu sebentar, ya.'],
])
const PUTUS = /network request failed|failed to fetch|fetch failed|load failed|unable to resolve host|appears to be offline|AbortError|AuthRetryableFetchError|FunctionsFetchError/i

export function pesanGalat(e: unknown): string {
  const { code = '', message = '', name = '' } = (e ?? {}) as { code?: string; message?: string; name?: string }
  const dikenal = TEKS.get(message) ?? TEKS.get(code)
  if (dikenal) return dikenal
  if (PUTUS.test(`${name} ${message}`)) return 'Internetnya putus. Cek koneksi, terus coba lagi.'
  return 'Ada yang nggak beres. Coba lagi sebentar, ya.'
}
