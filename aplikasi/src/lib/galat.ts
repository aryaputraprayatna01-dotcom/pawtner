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
  ['MASIH_ADA_PESANAN', 'Masih ada pesanan yang jalan. Tunggu selesai dulu, ya.'],
  ['invalid_credentials', 'Email atau kata sandinya salah.'],
  ['user_already_exists', 'Email ini udah terdaftar. Masuk aja, ya.'],
  ['weak_password', 'Kata sandinya minimal 8 huruf, ya.'],
  ['same_password', 'Sandinya sama kayak yang lama. Pakai yang lain, ya.'],
  ['otp_expired', 'Kodenya salah atau udah basi. Minta kode baru, ya.'],
  ['email_address_invalid', 'Emailnya belum bener.'],
  ['email_not_confirmed', 'Emailnya belum dikonfirmasi. Cek kotak masukmu, ya.'],
  ['over_request_rate_limit', 'Kebanyakan nyoba. Tunggu sebentar, ya.'],
  ['over_email_send_rate_limit', 'Kebanyakan nyoba. Tunggu sebentar, ya.'],
])
const PUTUS = /network request failed|failed to fetch|fetch failed|load failed|unable to resolve host|appears to be offline|AbortError|AuthRetryableFetchError/i

export function pesanGalat(e: unknown): string {
  const { code = '', message = '', name = '' } = (e ?? {}) as { code?: string; message?: string; name?: string }
  const dikenal = TEKS.get(message) ?? TEKS.get(code)
  if (dikenal) return dikenal
  if (PUTUS.test(`${name} ${message}`)) return 'Internetnya putus. Cek koneksi, terus coba lagi.'
  return 'Ada yang nggak beres. Coba lagi sebentar, ya.'
}
