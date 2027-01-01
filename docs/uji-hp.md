# Uji di HP asli

Isi kolom hasil apa adanya. Yang gagal ditulis, jangan dihapus.

Cara buka: di `aplikasi/` jalankan `npx expo start`, lalu pindai QR-nya dari aplikasi Expo Go. HP dan laptop harus di Wi-Fi yang sama. Ini baru bisa setelah `aplikasi/.env` diisi, karena tiruan Supabase di laptop hanya bisa dibuka dari laptop itu.

| # | Yang dicoba | Harusnya | Android | iPhone |
|---|---|---|---|---|
| 1 | Daftar akun baru | Langsung masuk ke beranda | belum | belum |
| 2 | Tambah anabul dengan foto dari galeri | Fotonya tampil di kartu dan di lingkaran | belum | belum |
| 3 | Balik kartu | Berputar halus, tulisan belakang tidak terbalik | belum | belum |
| 4 | Catat vaksin dengan foto buku | Tanggal berlaku terisi sendiri | belum | belum |
| 5 | Keyboard di form panjang | Isian yang diketik tidak ketutup keyboard | belum | belum |
| 6 | Pesan nginep, lalu pencet Booking cepat-cepat | Satu pesanan saja | belum | belum |
| 7 | Biarkan 15 menit, buka lagi | Tertulis "Waktunya habis", kamar bisa dipesan lagi | belum | belum |
| 8 | Mode pesawat, pencet Booking | "Internetnya putus. Cek koneksi, terus coba lagi." | belum | belum |
| 9 | Ukuran huruf HP paling besar | Semua tombol masih terbaca dan bisa dipencet | belum | belum |
| 10 | Mode kurangi gerakan | Kalung dan kartu tidak berayun | belum | belum |
| 11 | TalkBack atau VoiceOver di kalender | Membaca "19 Januari, masuk" | belum | belum |
| 12 | Tombol dan geser kembali | Kembali ke layar sebelumnya, tidak keluar aplikasi | belum | belum |
| 13 | Jam HP diubah ke zona New York | Tanggal tetap ikut WIB | belum | belum |
| 14 | Lupa kata sandi | Kode 6 angka masuk ke email, sandi baru jalan | belum | belum |
| 15 | Pakai lebih dari sejam, tutup, mode pesawat, buka lagi | "Internetnya putus" dan tombol Coba lagi, bukan layar masuk | belum | belum |
| 16 | Matikan Wi-Fi tepat setelah memencet Booking | Paling lama 20 detik muncul pesan, dan pesanannya bisa dibuka setelah internet kembali | belum | belum |
| 17 | Hapus akun | Keluar, dan email yang sama bisa daftar lagi | belum | belum |

## Bayar (Duitku Sandbox)

| # | Yang dicoba | Harusnya | Android | iPhone |
|---|---|---|---|---|
| 18 | Pesan grooming, bayar BCA VA lewat simulator | Balik ke Pawtner, tertulis "Udah pasti" | lolos, 1 Januari 2027, Infinix, laporan pemilik | belum |
| 19 | Batal setelah lunas | Jumlah yang balik ditulis dulu, lalu "Udah dibatalin" | lolos, 1 Januari 2027, Infinix, Rp47.500 dari Rp95.000 (50%), dari foto layar | belum |
| 20 | Isi tujuan uang balik | Tertulis "Dikirim ke: ..." dan bisa diubah | belum | belum |

## Petugas, kabar, admin

| # | Yang dicoba | Harusnya | Android | iPhone |
|---|---|---|---|---|
| 21 | Petugas: ambil foto dari kamera, kirim kabar | Pelanggan melihat foto dan tulisannya | belum | belum |
| 22 | Petugas: mulai, lalu selesai | Status di HP pelanggan ikut berubah | belum | belum |
| 23 | Admin: batalkan pesanan lunas, tandai uangnya sudah ditransfer | Pelanggan membaca alasannya, lalu "udah kami kirim" | belum | belum |
| 24 | Keyboard di form kabar dan alasan batal | Isian tidak ketutup keyboard | belum | belum |

## Setelah versi coba dari Expo terpasang (bukan Expo Go)

| # | Yang dicoba | Harusnya | Android | iPhone |
|---|---|---|---|---|
| 25 | Buka pesanan yang udah pasti, pencet "Nyalain notifikasi" | HP bertanya sekali, lalu kotaknya hilang | belum | belum |
| 26 | Petugas kirim kabar selagi aplikasinya ditutup | Notifikasi muncul, diketuk langsung ke pesanannya | belum | belum |
| 27 | Keluar akun, lalu petugas kirim kabar lagi | Notifikasinya nggak muncul di HP ini | belum | belum |
| 28 | Ikon di layar utama, di notifikasi, dan layar pembuka | Kalung merah dengan liontin P, nggak terpotong | belum | belum |
| 29 | Tautan syarat dan privasi di Daftar dan Akun | Halaman situsnya kebuka | belum | belum |
