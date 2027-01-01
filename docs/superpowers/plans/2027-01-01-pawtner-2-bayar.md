# Pawtner 2: Bayar, Batal, Refund Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pelanggan membayar pesanan lewat Midtrans mode uji, bisa membatalkan dengan refund sesuai aturan, dan bisa ganti jadwal sekali.

**Architecture:** Status lunas hanya ditulis server. Dua Edge Function Supabase bicara dengan Midtrans: `bayar` (dipanggil aplikasi) dan `midtrans-kabar` (dipanggil Midtrans). Semua keputusan uang dan tempat ada di fungsi Postgres, jadi bisa diuji dengan PGlite. Aplikasi hanya membuka halaman bayar Midtrans dan membaca status.

**Tech Stack:** Rencana 1, ditambah Supabase Edge Functions (Deno), Midtrans Snap (halaman `redirect_url`), `expo-web-browser` (sudah terpasang).

> **Penyedia berubah ke Duitku.** Semua yang menyebut Midtrans digantikan oleh bagian Duitku di `docs/catatan-rencana-2.md`.

**Spec:** `docs/superpowers/specs/2027-01-01-pawtner-tahap-1.md`

## Keputusan

| Hal | Keputusan | Alasan |
|---|---|---|
| Penyedia | Midtrans | Usaha perorangan bisa daftar dengan KTP. Pusat bantuan Xendit menyebut perorangan belum didukung |
| Cara bayar | GoPay dan QRIS saja | Keduanya bisa direfund lewat API, dengan batas waktu (baris di bawah). Transfer bank tidak ada di daftar refund Midtrans, jadi harus manual dan perlu nomor rekening pelanggan |
| Refund lewat batas waktu | Dikerjakan manual oleh pemilik, status `manual` | Menurut dokumen Midtrans, QRIS yang dibayar dari aplikasi lain cuma bisa direfund 7 hari, GoPay 45 hari. Nginep bisa dipesan 90 hari ke depan, jadi kasus ini pasti terjadi |
| Pawtner yang membatalkan (100%) | Rencana 4 | Tombolnya ada di admin web |
| Notifikasi HP | Ditunda ke Rencana 5 | Perlu aplikasi yang dibangun sendiri, bukan Expo Go |
| Uang sungguhan | Tidak di rencana ini | Semua memakai Sandbox. Kunci Production baru dipasang di Rencana 5 |

## Global Constraints

- Semua Global Constraints di Rencana 1 tetap berlaku.
- `MIDTRANS_SERVER_KEY` hanya ada di Edge Function Secrets, diketik pemilik sendiri. Tidak pernah di aplikasi, repo, atau chat.
- Kunci admin Supabase yang disediakan platform untuk Edge Function hanya dipakai di `midtrans-kabar` dan `bayar`, hanya untuk memanggil fungsi khusus server.
- Alamat Midtrans ditulis tetap ke Sandbox: `https://app.sandbox.midtrans.com/snap/v1/transactions` dan `https://api.sandbox.midtrans.com/v2`.
- Jumlah uang selalu bilangan bulat rupiah dari database. Aplikasi tidak pernah mengirim jumlah.
- Fungsi khusus server: `revoke execute ... from public, anon, authenticated`, lalu `grant execute ... to service_role`.
- Migrasi Rencana 1 sudah terpasang di Supabase. Jangan diubah. Semua perubahan di migrasi baru.
- Urutan kunci tetap: profil, anabul, lalu kamar atau slot, lalu pesanan.

## Review Focus

1. Uang masuk setelah 15 menit dan tempatnya sudah diambil orang: pesanan batal, refund 100% tercatat. Kalau tempatnya masih ada: pesanan jadi. (Task 1)
2. Midtrans mengirim kabar yang sama dua kali, atau tidak berurutan: tetap satu pembayaran, status tidak mundur. (Task 1)
3. Kabar palsu, atau jumlahnya tidak sama dengan total: ditolak, pesanan tidak berubah. (Task 1, 3)
4. Kabar Midtrans tidak pernah sampai: aplikasi bertanya sendiri ke server saat pelanggan kembali. (Task 3, 4)
5. Batal ditekan dua kali, atau persen refund berubah selagi layar terbuka: refund sekali, pelanggan menyetujui angka terbaru. (Task 2)
6. Midtrans menolak refund karena lewat batas waktu: tercatat `manual`, pelanggan diberi tahu, uangnya tidak dianggap sudah balik. (Task 2, 3, 4)

## Yang harus disiapkan pemilik (mulai Task 5)

- Akun [Midtrans](https://midtrans.com), pindah ke mode **Sandbox**. Kirim dokumen untuk uang sungguhan boleh menyusul.
- Salin **Server Key** Sandbox ke Supabase: Edge Functions, Secrets, nama `MIDTRANS_SERVER_KEY`. Salin juga **Signature Secret Key**, nama `MIDTRANS_SIGNATURE_KEY`.

---

### Task 1: Pembayaran di database

**Files:** Create `supabase/migrations/20270103000001_pembayaran.sql`, `db-uji/pembayaran.test.ts`. Modify `db-uji/siapkan.ts` (role `service_role`, pembantu `sebagaiServer`).

**Interfaces — Produces:**
```
pembayaran(id uuid pk, pesanan_id uuid → pesanan, order_id text unique, jumlah int, status text, metode text, transaksi_id text, halaman text, dibayar_pada timestamptz, dibuat_pada)
  status: 'menunggu' | 'lunas' | 'gagal'
refund(id uuid pk, pesanan_id uuid unique → pesanan, jumlah int, persen int, alasan text, status text default 'menunggu', dibuat_pada, selesai_pada)
  status: 'menunggu' | 'selesai' | 'manual'
mulai_bayar(p_pesanan uuid) returns table (order_id text, jumlah int, detik int, halaman text)   -- authenticated, pemiliknya
simpan_halaman_bayar(p_order text, p_halaman text) returns void                                    -- service_role
terapkan_pembayaran(p_order text, p_hasil text, p_jumlah int, p_metode text, p_transaksi text) returns text  -- service_role
  p_hasil: 'lunas' | 'gagal'. Mengembalikan 'dikonfirmasi' | 'direfund' | 'diabaikan'
```
Galat baru: `TAHANAN_HABIS`, `SUDAH_DIBAYAR`, `JUMLAH_BEDA`, `ORDER_TIDAK_ADA`. Pelanggan boleh membaca `pembayaran` (tanpa `halaman`, `transaksi_id`) dan `refund` miliknya, tidak menulis.

- [x] **Step 1: Uji yang gagal.** Pakai pembantu dari `pesanan.test.ts` (pindahkan ke `db-uji/pembantu.ts`).
  - `mulai_bayar dua kali mengembalikan order_id yang sama`, dan `detik` antara 1 dan 900.
  - `tahanan sisa kurang dari 60 detik` → `TAHANAN_HABIS`. Pesanan orang lain → `ORDER_TIDAK_ADA`. Pesanan yang sudah lunas → `SUDAH_DIBAYAR`.
  - `lunas tepat waktu` → `'dikonfirmasi'`, `pesanan.status = 'dikonfirmasi'`, riwayat bertambah.
  - `kabar lunas dua kali` → kedua kalinya `'diabaikan'`, satu baris riwayat.
  - `gagal setelah lunas` → `'diabaikan'`, status tetap `dikonfirmasi`.
  - `jumlah beda Rp1` → galat `JUMLAH_BEDA`, pesanan tidak berubah.
  - `telat, kamar masih ada` → `'dikonfirmasi'`.
  - `telat, kamar sudah diambil` → `'direfund'`, pesanan `batal`, `refund` 100%.
  - `telat, anabul sudah punya jadwal lain di tanggal itu` → `'direfund'`.
  - `sudah dibatalkan pelanggan lalu dibayar` → `'direfund'`, walau kamarnya kosong.
  - `pelanggan memanggil terapkan_pembayaran` → `permission denied`.
- [x] **Step 2:** `npm --prefix db-uji run uji`. Expected: FAIL, `relation "pembayaran" does not exist`.
- [x] **Step 3: Tulis migrasi.** `order_id` = `'PWT-' || id pembayaran`. `terapkan_pembayaran` mengunci kamar atau slot sebelum pesanan, lalu menghitung sisa tanpa pesanan ini.
- [x] **Step 4:** Expected: PASS semua, termasuk 35 uji lama.
- [x] **Step 5: Commit** `pembayaran di database`.

### Task 2: Batal, refund, ganti jadwal

**Files:** Create `supabase/migrations/20270103000002_batal.sql`, `db-uji/batal.test.ts`.

**Interfaces — Produces:**
```
aturan_refund(jenis text, lebih_dari_jam int, persen int, pk (jenis, lebih_dari_jam))
  grooming: (24,100) (6,50) (0,0)   penitipan: (72,100) (24,50) (0,0)
hitung_refund(p_pesanan uuid) returns table (persen int, jumlah int)           -- authenticated, pemiliknya
batalkan_pesanan(p_pesanan uuid, p_persen int) returns int                       -- jumlah refund
ganti_jadwal(p_pesanan uuid, p_slot uuid, p_masuk date) returns pesanan
selesaikan_refund(p_pesanan uuid, p_status text) returns void                    -- service_role, 'selesai' | 'manual'
```
Waktu mulai penitipan: `masuk` jam 00.00 WIB. Galat baru: `PERSEN_BERUBAH`, `SUDAH_PERNAH_GANTI`, `TERLALU_MEPET`. Kolom baru `pesanan.sudah_ganti boolean default false`.

- [x] **Step 1: Uji yang gagal.**
  - Grooming Rp110.000: 25 jam → 100% Rp110.000; 7 jam → 50% Rp55.000; 5 jam → 0%.
  - Penitipan Rp380.000: 4 hari → 100%; 2 hari → 50% Rp190.000; 12 jam → 0%.
  - Tepat 24 jam grooming → 50% (aturannya "lebih dari").
  - Total ganjil Rp95.001 × 50% → Rp47.501 (dibulatkan ke atas, memihak pelanggan).
  - `p_persen` tidak sama dengan hitungan sekarang → `PERSEN_BERUBAH`, tidak ada yang batal.
  - Batal dua kali → `TIDAK_BISA_BATAL`, satu baris `refund`. Refund 0% tidak membuat baris `refund`.
  - Pesanan `berjalan` → `TIDAK_BISA_BATAL`.
  - `selesaikan_refund` `'manual'` lalu `'selesai'` → `selesai`; `'selesai'` lalu `'manual'` → tetap `selesai`.
  - `hapus_akun` selagi refund belum `selesai` → `MASIH_ADA_PESANAN`, supaya pelanggannya masih bisa dihubungi.
  - Ganti jadwal: lama nginep dan total tetap; slot atau kamar penuh ditolak; kedua kali → `SUDAH_PERNAH_GANTI`; kurang dari 24 jam → `TERLALU_MEPET`; vaksin habis sebelum tanggal pulang baru → `VAKSIN_KURANG`.
- [x] **Step 2:** Expected: FAIL. **Step 3:** tulis migrasi. **Step 4:** Expected: PASS semua. **Step 5: Commit** `batal, refund, dan ganti jadwal`.

### Task 3: Edge Function

**Files:** Create `supabase/functions/_bersama/midtrans.ts`, `supabase/functions/bayar/index.ts`, `supabase/functions/midtrans-kabar/index.ts`, `db-uji/midtrans.test.ts`. Modify `supabase/config.jsonc` (`midtrans-kabar`: `verify_jwt` false), `db-uji/server.ts` (halaman bayar palsu dengan tombol "Lunas" dan "Gagal").

**Interfaces — Produces:**
```ts
// _bersama/midtrans.ts — tanpa API Deno, supaya bisa diuji di Node
export type Kabar = { order_id: string; status_code: string; gross_amount: string; signature_key: string; transaction_status: string; fraud_status?: string; payment_type: string; transaction_id: string }
export async function tandaSah(k: Kabar, kunci: string): Promise<boolean>  // SHA512(order_id + status_code + gross_amount + kunci), dibandingkan waktu-tetap
export function bacaHasil(k: Pick<Kabar, 'transaction_status' | 'fraud_status'>): 'lunas' | 'gagal' | 'tunggu'
export function bacaJumlah(t: string): number | null                       // '380000.00' -> 380000
export function isiSnap(o: { order_id: string; jumlah: number; detik: number; nama: string; email: string; kembali: string }): object
// POST bayar { aksi: 'mulai' | 'cek' | 'refund', pesanan: string } -> { halaman?: string; status?: string }
```

- [x] **Step 1: Uji yang gagal.** Tanda sah dan tanda yang diubah satu huruf; `settlement` dan `capture`+`accept` → lunas; `capture`+`challenge`, `pending` → tunggu; `deny`, `cancel`, `expire`, `failure` → gagal; `refund`, `partial_refund` → tunggu (tidak mengubah pesanan); `'380000.50'` → null; `isiSnap` hanya membuka `gopay` dan `other_qris`, `expiry` dalam menit dibulatkan ke bawah.
- [x] **Step 2:** Expected: FAIL. **Step 3:** tulis modul dan dua fungsi.
  - `midtrans-kabar`: tanda salah → 403. Setelah tanda sah, tanyakan ulang `GET /v2/{order_id}/status` dan pakai jawaban itu. Galat sementara → 500 supaya Midtrans mengulang. Order tidak dikenal → 200.
  - `bayar` `cek`: kalau `pembayaran.status = 'menunggu'`, tanya Midtrans lalu `terapkan_pembayaran`.
  - `bayar` `refund`: `POST /v2/{order_id}/refund` dengan `refund_key` = id refund, jadi aman diulang. Jawaban berhasil → `'selesai'`. Ditolak Midtrans (4xx) → `'manual'`. Putus atau 5xx → tetap `menunggu` dan boleh diulang. Dipanggil juga otomatis setelah `'direfund'`.
- [x] **Step 4:** Expected: PASS. **Step 5: Commit** `edge function midtrans`.

### Task 4: Layar bayar dan batal

**Files:** Create `aplikasi/src/fitur/bayar/{data.ts,Bayar.tsx,Batal.tsx,bayar.test.tsx}`, `aplikasi/src/app/(pelanggan)/ganti-jadwal.tsx`. Modify `pesanan/[id].tsx`, `lib/galat.ts`.

- [x] **Step 1: Uji yang gagal.** Bayar membuka `halaman` lewat `WebBrowser.openAuthSessionAsync`; kembali dari halaman memanggil `cek` dan memuat ulang pesanan, apa pun cara menutupnya; masih `menunggu` setelah kembali → "Pembayarannya belum masuk. Kalau udah bayar, tunggu sebentar, ya."; internet putus saat `mulai` → Bayar bisa ditekan lagi; pesanan lunas menampilkan tombol Ganti jadwal dan Batalin; lembar batal menulis "Balik Rp190.000 (50%)" sebelum tombol setuju; `PERSEN_BERUBAH` menampilkan angka baru dan tidak membatalkan; refund `menunggu` → "Uangnya lagi kami balikin."; refund `manual` → "Uangnya kami transfer langsung. Nanti kami hubungi kamu."
- [x] **Step 2:** Expected: FAIL. **Step 3:** tulis layar, hapus teks "Bayar dari aplikasi lagi kami siapin." **Step 4:** `uji`, `cek`, `lint` bersih, lalu coba di jendela HP dengan halaman bayar palsu. **Step 5: Commit** `bayar, batal, ganti jadwal`.

### Task 5: Sambung ke Midtrans Sandbox

- [ ] **Step 1: Langkah pemilik** (lihat atas). Nama `other_qris` ada di dokumen Midtrans, tinggal dicek muncul di akun Sandbox.
- [ ] **Step 2:** Setelah pemilik setuju, kirim tiga migrasi dan tiga fungsi (`bayar`, `midtrans-kabar`, `sapu`) ke proyek uji, lalu jalankan `supabase/jadwal.sql`. Notification URL di Midtrans tidak diubah: alamatnya dikirim di tiap pembayaran.
- [ ] **Step 3: Uji nyata di Sandbox**, catat di `docs/uji-bayar.md`: bayar QRIS dan GoPay lewat simulator, biarkan kedaluwarsa, tutup halaman di tengah jalan, kirim kabar dengan tanda palsu (harus 403), batal 100% dan 50% sampai refund tercatat di Midtrans.
- [ ] **Step 4: Commit** `uji bayar sandbox`.

## Selesai kalau

Semua uji lolos, `npx expo export --platform android` tanpa galat, dan setiap baris `docs/uji-bayar.md` terisi apa adanya.
