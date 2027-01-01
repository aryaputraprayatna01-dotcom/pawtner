# Spesifikasi Pawtner Tahap 1

Disusun 1 Januari 2027 dari `PRD_Pawtner.pdf` v0.1, keputusan pemilik produk, dan desain di `pawtner-desain/`. Kalau PRD dan dokumen ini beda, dokumen ini yang dipakai.

## Hasil akhir tahap 1

Pemilik kucing atau anjing di Jabodetabek bisa daftar, simpan data anabul, pesan grooming dan penitipan, bayar, lalu lihat kabarnya. Petugas mengerjakan tugas dari aplikasi yang sama. Admin mengatur semuanya dari web. Aplikasi ada di Play Store dan App Store.

## Keputusan

| Hal | Keputusan | Dari |
|---|---|---|
| Model bisnis | Semua layanan dijalankan Pawtner sendiri, tanpa mitra | Pemilik |
| Wilayah | Jabodetabek | Pemilik |
| Hewan | Kucing dan anjing | Pemilik |
| Platform | Android dan iPhone sekaligus, satu kode Expo | Pemilik |
| Lokasi | 1 lokasi, tabel sudah siap banyak cabang | Anggapan, belum dikonfirmasi |
| Masuk akun | Email dan kata sandi. Nomor HP cuma data kontak | Anggapan: OTP SMS berbayar |
| Bahasa | Indonesia santai, pakai "kamu", "udah", "nggak". Soal kesehatan tetap jelas | Pemilik, lihat `SUMBER.md` |
| Gambar | Foto hewan asli, tanpa kartun | Pemilik |
| Komponen | Komponen sendiri dengan `StyleSheet`. Tanpa NativeWind dan pustaka UI, karena semua bentuknya khusus | Teknis |
| Gerakan | Reanimated. framer-motion tidak jalan di React Native | Teknis |

## Di luar tahap 1

Antar-jemput, toko, voucher, klinik, chat di dalam aplikasi, pengingat vaksin, GPS langsung, poin. Bantuan pelanggan pakai tautan WhatsApp.

## Aturan pemesanan

1. Pesanan baru menahan tempat **15 menit**. Lewat dari itu tempat terbuka lagi, tanpa perlu dibersihkan petugas.
2. Kapasitas penitipan dihitung **per malam**. Hari pulang tidak memakai malam, jadi tamu baru boleh masuk di hari yang sama.
3. Satu jam grooming bisa menampung beberapa anabul, sesuai jumlah petugas.
4. Ketuk dua kali tidak membuat dua pesanan. Pesanan yang masih ditahan dikembalikan lagi.
5. Satu anabul tidak bisa punya dua penitipan yang tanggalnya tabrakan, atau dua grooming di jam yang sama. Grooming saat sedang nginep boleh.
6. Harga dihitung server. Aplikasi tidak pernah mengirim harga.
7. Paling lama 30 malam, paling jauh 90 hari ke depan. Hari dihitung dengan waktu Jakarta (WIB), apa pun jam di HP.

## Aturan hewan dan kesehatan

Dasar ilmiahnya ada di `pawtner-desain/SUMBER.md`.

1. Syarat nginep: vaksin wajib masih berlaku sampai hari pulang. Kucing: `flu_kucing`, `panleu`, `rabies`. Anjing: `distemper_parvo`, `rabies`. `lepto` disarankan, tidak wajib.
2. Usulan masa berlaku: `flu_kucing`, `rabies`, `lepto` 1 tahun. `panleu`, `distemper_parvo` 3 tahun, kecuali disuntik sebelum umur 1 tahun: 1 tahun. Pemilik bisa mengubahnya sesuai buku vaksin.
3. Anabul berbulu tebal tidak ditawari paket cukur.
4. Petugas menimbang anabul tiap hari selama nginep.
5. **Dokter hewan harus meninjau semua teks kesehatan sebelum rilis.**

## Batal dan refund (Rencana 2)

| Layanan | 100% | 50% | 0% |
|---|---|---|---|
| Grooming | lebih dari 24 jam sebelum | 6–24 jam | kurang dari 6 jam, atau tidak datang |
| Penitipan | lebih dari 3 hari sebelum | 1–3 hari | kurang dari 1 hari |

Pawtner yang membatalkan: 100%. Ganti jadwal gratis 1 kali, paling lambat 24 jam sebelum. Angka disimpan di database, bisa diubah admin.

## Data dan keamanan

- Supabase: Postgres, Auth, Storage. Kunci di aplikasi cuma *publishable key*.
- RLS aktif di semua tabel. Pelanggan hanya melihat datanya sendiri.
- Pesanan hanya dibuat lewat fungsi database, tidak pernah lewat `insert` dari aplikasi.
- Foto anabul dan buku vaksin di bucket privat, dibuka dengan tautan sementara.
- Akun bisa dihapus dari dalam aplikasi. Ini syarat Play Store dan App Store. Pesanan lama tetap ada tanpa nama pemilik.

## Pembagian rencana

| # | Rencana | Hasil yang bisa dicoba |
|---|---|---|
| **1** | **Pondasi dan pemesanan** | Daftar, isi anabul, pesan grooming dan nginep sampai "menunggu bayar" |
| 2 | Bayar, batal, notifikasi | Pesanan lunas lewat Midtrans atau Xendit mode uji |
| 3 | Petugas dan kabar | Petugas mulai tugas, kirim foto, pelanggan lihat kabarnya |
| 4 | Admin web | Atur harga, kamar, jam, petugas, cek vaksin, laporan |
| 5 | Rilis | Uji tertutup Play Store, TestFlight, privasi, email resmi |

Tiap rencana ditulis setelah yang sebelumnya selesai, supaya ikut kenyataan kodenya.
