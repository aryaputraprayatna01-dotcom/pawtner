# Cara merilis Pawtner

Urut dari atas. Yang bertanda **(kamu)** harus kamu sendiri, karena menyangkut akun, uang, atau data usahamu. Buat tahu apa yang masih kurang, jalankan kapan saja di folder ini:

```powershell
node skrip/siap-rilis.mjs
```

## 1. Yang paling lama, mulai duluan

| Apa | Kenapa duluan |
|---|---|
| **(kamu)** Akun Google Play Console, bayar sekali 25 dolar | Verifikasi identitasnya makan waktu |
| **(kamu)** Kumpulkan minimal 12 orang yang punya HP Android. Lebih aman 15 | Akun pribadi baru wajib uji tertutup 12 orang selama 14 hari berturut-turut sebelum boleh rilis. Yang keluar di tengah jalan membuat hitungannya kurang |
| **(kamu)** Akun Apple Developer, 99 dolar per tahun | Kalau mau iPhone. Boleh menyusul |
| **(kamu)** Ajukan Duitku versi asli | Mereka memeriksa usaha dan situsmu dulu |
| **(kamu)** Minta dokter hewan mengisi `docs/teks-kesehatan.md` | Aturan kesehatan di aplikasi belum pernah ditinjau ahlinya |

Syarat 12 orang itu tidak berlaku buat akun Play Console atas nama badan usaha.

## 2. Situs

1. **(kamu)** Isi `situs/usaha.json`:

| Isian | Contoh bentuknya |
|---|---|
| `nama` | nama usaha yang terdaftar |
| `alamat` | alamat lengkap |
| `email` | email yang kamu baca tiap hari. Permintaan hapus data masuk ke sini, dan dijanjikan dijawab 3 x 24 jam |
| `whatsapp` | `62812xxxxxxx`, tanpa tanda tambah |
| `server` | negara server Supabase proyek asli, misalnya `Singapura` |
| `mulaiGrooming`, `mulaiNginep` | harga termurah, misalnya `Rp65.000` |
| `berlaku` | tanggal, misalnya `1 Februari 2027` |

2. Bangun: `node situs/bangun.mjs`. Hasilnya di `situs/jadi/`.
3. **(kamu)** Baca `privasi.html` dan `syarat.html` sampai habis. Itu janji atas nama usahamu. Kalau bisa, minta orang hukum ikut membaca.
4. Unggah isi `situs/jadi/` ke hosting mana saja. Alamatnya harus `https`.

## 3. Proyek Supabase asli

Proyek yang sekarang (`rbuxdqxivgljmmwdymqb`) buat uji. Jangan dipakai buat pelanggan sungguhan, soalnya isinya data pura-pura.

1. **(kamu)** Buat proyek baru, pilih wilayah Singapura. Paket gratis bisa dihentikan sementara kalau sepi, jadi buat yang asli pakai paket berbayar.
2. Kirim semua berkas di `supabase/migrations/` berurutan.
3. Isi katalog lewat halaman Admin. Jangan kirim `seed.sql`, itu data contoh. Yang wajib ada duluan cuma satu baris lokasi: `insert into public.lokasi (nama, alamat) values ('Pawtner', 'ALAMATMU');`
4. Pasang tiga fungsi: `bayar`, `duitku-kabar`, `sapu`. Dua yang terakhir tanpa pemeriksaan JWT.
5. **(kamu)** Kunci fungsi: `DUITKU_MERCHANT_CODE`, `DUITKU_API_KEY` dari Duitku **asli**, dan `DUITKU_MODE` diisi `asli`. Tanpa `DUITKU_MODE`, pembayaran menolak jalan.
6. Jalankan `supabase/jadwal.sql` sekali, setelah `ALAMAT_PROYEK` diganti.
7. Auth: nyalakan **Confirm email**, isi **Site URL** dengan `https://SITUSMU/email-jadi.html`, dan pastikan templat lupa sandi memuat `{{ .Token }}`.
8. **(kamu)** Sambungkan pengirim email sendiri (SMTP). Pengirim bawaan Supabase cuma buat uji dan jatahnya sangat kecil.
9. Tunjuk admin pertama. Perintahnya di `docs/catatan-rencana-3.md`.

Proyek uji juga perlu `DUITKU_MODE` diisi `uji`, **sebelum** fungsi versi baru dipasang di sana.

## 4. Notifikasi Android

1. **(kamu)** Buat proyek di Firebase, tambahkan aplikasi Android bernama paket `id.pawtner.app`, unduh `google-services.json`.
2. Simpan berkasnya di `aplikasi/google-services.json`, lalu tambahkan `"googleServicesFile": "./google-services.json"` di bagian `android` dalam `aplikasi/app.json`.
3. **(kamu)** Di Firebase: Project settings, Service accounts, buat kunci baru. Unggah lewat `npx eas-cli@latest credentials`. Kunci ini rahasia, jangan disimpan di folder proyek.

## 5. Bangun aplikasinya

Dari folder `aplikasi/`. Perintah pertama akan minta kamu masuk ke akun Expo.

```powershell
npx eas-cli@latest init
```

Alamat server tidak ikut terkirim bersama kodenya, jadi dimasukkan ke Expo sekali. Ada dua berkas, jangan tertukar:

| Berkas | Isinya | Dipakai |
|---|---|---|
| `.env` | proyek Supabase **uji**, yang sekarang | versi coba |
| `.env.asli` | proyek Supabase **asli**, ditambah `EXPO_PUBLIC_SITUS` dan `EXPO_PUBLIC_WHATSAPP`. Salin bentuknya dari `.env.example` | versi toko |

```powershell
npx eas-cli@latest env:push preview --path .env
```

```powershell
npx eas-cli@latest env:push production --path .env.asli
```

Versi coba, langsung dipasang ke HP. Di sini notifikasi dan kamera baru bisa dites sungguhan:

```powershell
npx eas-cli@latest build --profile coba --platform android
```

Versi toko:

```powershell
npx eas-cli@latest build --profile production --platform android
```

**Nama paket `id.pawtner.app` tidak bisa diganti lagi setelah unggahan pertama.**

## 6. Play Store

1. **(kamu)** Buat aplikasi baru. Teks, gambar, dan jawaban formulirnya ada di `docs/toko.md`.
2. Alamat kebijakan privasi: `https://SITUSMU/privasi.html`. Alamat hapus akun: `https://SITUSMU/hapus-akun.html`.
3. Unggah ke **uji internal** dulu, coba sendiri pakai `docs/uji-hp.md`.
4. Pindah ke **uji tertutup**, undang 12 orang atau lebih, tunggu 14 hari. Minta mereka benar-benar memakai aplikasinya.
5. **(kamu)** Ajukan rilis.

## 7. App Store

`npx eas-cli@latest build --profile production --platform ios`, lalu `npx eas-cli@latest submit --platform ios`. Tidak perlu punya Mac. Coba dulu lewat TestFlight.

## Sebelum hari pertama buka

- [ ] Harga, kamar, jam, dan alamat asli sudah diisi di Admin.
- [ ] Satu pesanan sungguhan dibayar, dibatalkan, dan uangnya benar-benar kamu balikin.
- [ ] `docs/uji-hp.md` terisi.
- [ ] `node skrip/siap-rilis.mjs` menulis "Siap diunggah."

Sumber aturan toko, dibaca 1 Januari 2027: [uji tertutup 12 orang](https://support.google.com/googleplay/android-developer/answer/14151465), [target Android 16](https://developer.android.com/google/play/requirements/target-sdk), [hapus akun](https://support.google.com/googleplay/android-developer/answer/13327111).
