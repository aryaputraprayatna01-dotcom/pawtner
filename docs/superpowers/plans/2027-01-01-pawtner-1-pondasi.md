# Pawtner 1: Pondasi dan Pemesanan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplikasi Expo tempat pelanggan bisa daftar, menyimpan data anabul, lalu memesan grooming dan penitipan sampai status "menunggu bayar".

**Architecture:** Semua aturan pemesanan hidup di fungsi Postgres di Supabase, jadi dua orang tidak bisa merebut tempat yang sama. Aplikasi Expo hanya menampilkan data dan memanggil fungsi itu. Aturan database diuji dengan PGlite (Postgres di dalam Node), tanpa Docker.

**Tech Stack:** Expo SDK 58, Expo Router, React Native 0.88, Reanimated 4.7, TanStack Query 5, supabase-js 2, Supabase CLI 3, PGlite 0.6, Vitest 5, jest-expo 58, React Native Testing Library 14.

**Spec:** `docs/superpowers/specs/2027-01-01-pawtner-tahap-1.md`

## Global Constraints

- Lokasi proyek: `C:\dev\pawtner`. Alamat folder sesi ini 192 huruf, dan beberapa alat Windows gagal di atas 260.
- Isi repo: `aplikasi/` (Expo), `supabase/` (migrasi), `db-uji/` (uji database), `acuan/` (salinan `pawtner-desain/`), `docs/`.
- Paket Expo dipasang dengan `npx expo install`, bukan `npm i`, supaya versinya cocok dengan SDK 58.
- TypeScript `strict`. Tidak ada `any`.
- Tiap tabel baru: `enable row level security`, lalu `grant` ditulis satu per satu. Supabase tidak lagi membuka tabel otomatis.
- Tiap fungsi `security definer`: `set search_path = ''`, `revoke execute ... from public, anon`, lalu `grant execute ... to authenticated`.
- Fungsi database dipanggil dengan `select * from f()`, jangan `select (f()).*`. Bentuk kedua menjalankan fungsi berkali-kali.
- Tanggal "hari ini" di database: `(now() at time zone 'Asia/Jakarta')::date`.
- Migrasi yang sudah dikirim ke Supabase tidak diubah lagi. Buat migrasi baru.
- Galat dari database dan login selalu lewat `pesanGalat()`. `error.message` mentah tidak pernah tampil.
- Teks: Indonesia santai, pakai "kamu", "udah", "nggak". Tanpa emoji. Tampilan mengikuti `acuan/src/Layar.tsx` dan `acuan/src/gaya.css`.
- Area sentuh minimal 48 x 48. Gerakan mati kalau HP memakai mode kurangi gerakan.
- Foto hewan asli dari `acuan/public/hewan/`. Tanpa kartun.
- `.env` tidak pernah di-commit. Kunci `service_role` atau `sb_secret_` tidak pernah dipakai.

## Review Focus

1. Dua orang memesan kamar terakhir bersamaan: tepat satu berhasil, yang lain dapat "kamarnya baru aja penuh". (Task 9)
2. Tombol Booking diketuk dua kali, atau sinyal putus lalu dicoba lagi: tetap satu pesanan. (Task 2)
3. Pelanggan kembali setelah 15 menit lewat: pesanan tampil kedaluwarsa, dan tempatnya bisa dipesan lagi. (Task 2, 8)
4. HP memakai zona waktu lain, atau memesan jam 23.30 WIB: tanggal tetap benar menurut WIB. (Task 2, 3)
5. Anabul dihapus, atau akun dihapus, padahal masih ada pesanan jalan: ditolak dengan alasan yang jelas. (Task 2)

## Yang harus disiapkan pemilik

- Akun [Supabase](https://supabase.com) dan satu proyek bernama `pawtner-uji`. Dipakai mulai Task 9.
- Di proyek itu: Authentication, Sign In / Providers, Email, matikan **Confirm email**. Hanya untuk masa uji. Dinyalakan lagi di Rencana 5.
- Alamat lokasi, daftar harga, dan jumlah kamar yang sebenarnya. Sebelum ada, dipakai angka contoh.

---

### Task 1: Repo, uji database, akun dan anabul

**Files:**
- Create: `supabase/migrations/20270102000001_akun_anabul.sql`, `supabase/migrations/20270102000002_berkas.sql`
- Create: `db-uji/package.json`, `db-uji/siapkan.ts`, `db-uji/akun-anabul.test.ts`
- Create: `.gitignore`, `acuan/` (salin `src`, `public`, `foto`, `SUMBER.md` dari `pawtner-desain/`), `docs/` (salin spec dan plan ini)

**Interfaces:**
- Produces, `db-uji/siapkan.ts`:
  ```ts
  export type Uji = {
    db: PGlite
    buatAkun(email: string, nama?: string): Promise<string>                 // id akun
    sebagai<T>(uid: string, f: (tx: Transaction) => Promise<T>): Promise<T> // role authenticated + auth.uid()
    galat(p: Promise<unknown>): Promise<string>                             // pesan galat, atau 'LOLOS'
  }
  export async function siapkan(): Promise<Uji>
  ```
- Produces, tabel:
  - `profil(id uuid pk → auth.users on delete cascade, nama text, telepon text, peran text default 'pelanggan' check in ('pelanggan','petugas','admin'))`
  - `hewan(id uuid pk, pemilik_id uuid → auth.users on delete cascade, nama text, jenis text check in ('kucing','anjing'), ras text, kelamin text check in ('jantan','betina'), lahir date, berat_kg numeric(4,1) check (berat_kg > 0 and berat_kg < 100), bulu_tebal boolean default false, alergi text, catatan text, foto_path text, kontak_darurat text, dokter text, izin_darurat text, diarsipkan_pada timestamptz)`
  - `vaksin(id uuid pk, hewan_id uuid → hewan on delete cascade, jenis text check in ('flu_kucing','panleu','rabies','distemper_parvo','lepto'), diberikan_pada date, berlaku_sampai date, bukti_path text, status text default 'menunggu' check in ('menunggu','terverifikasi','ditolak'))`
- Produces, fungsi: `vaksin_kurang(p_hewan uuid, p_sampai date) returns text[]`

- [ ] **Step 1: Siapkan repo.** `git init -b main` di `C:\dev\pawtner`, commit kosong, lalu `git switch -c rencana-1-pondasi`. Di `db-uji/`: `npm i -D vitest @electric-sql/pglite typescript`, skrip `"uji": "vitest run"`.

- [ ] **Step 2: Tulis `siapkan()`.** Buat PGlite baru, tiru bagian Supabase di bawah, lalu jalankan semua berkas `supabase/migrations/*.sql` urut nama.

  ```sql
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb not null default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean default false);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;
  grant usage on schema auth, storage, public to anon, authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;
  ```
  `sebagai()` memakai satu transaksi: `select set_config('request.jwt.claim.sub', $1, true)`, lalu `set local role authenticated`.

- [ ] **Step 3: Tulis uji yang gagal** di `db-uji/akun-anabul.test.ts`:

  ```ts
  test('profil dibuat otomatis saat daftar', async () => {
    const a = await u.buatAkun('naya@contoh.id', 'Naya')
    expect((await u.db.query('select nama, peran from profil where id = $1', [a])).rows).toEqual([{ nama: 'Naya', peran: 'pelanggan' }])
  })
  test('pelanggan tidak bisa menjadikan dirinya admin', async () => {
    expect(await u.galat(u.sebagai(a, t => t.query(`update profil set peran = 'admin'`)))).toMatch(/permission denied/)
  })
  test('anabul orang lain tidak terlihat dan tidak bisa diubah', async () => {
    expect((await u.sebagai(b, t => t.query('select id from hewan where id = $1', [oyen]))).rows).toHaveLength(0)
    expect((await u.sebagai(b, t => t.query(`update hewan set nama = 'x' where id = $1`, [oyen]))).affectedRows).toBe(0)
  })
  test('pelanggan tidak bisa memverifikasi vaksinnya sendiri', async () => {
    expect(await u.galat(u.sebagai(a, t => t.query(`update vaksin set status = 'terverifikasi'`)))).toMatch(/permission denied/)
  })
  test('vaksin_kurang menyebut yang belum ada dan yang habis sebelum pulang', async () => {
    // Oyen: flu_kucing sampai 2027-08-14, panleu sampai 2027-01-20, rabies belum ada
    expect(await kurang(oyen, '2027-01-20')).toEqual(['rabies'])
    expect(await kurang(oyen, '2027-01-21')).toEqual(['panleu', 'rabies'])
  })
  test('vaksin yang ditolak tidak dihitung, dan anjing tidak diminta vaksin kucing', async () => {
    expect(await kurang(kinta, '2027-01-20')).toEqual(['distemper_parvo', 'rabies'])
  })
  test('berkas hanya bisa disimpan di folder milik sendiri', async () => {
    expect(await u.galat(simpanBerkas(a, 'hewan', `${b}/oyen.jpg`))).toMatch(/row-level security/)
    expect(await u.galat(simpanBerkas(a, 'hewan', `${a}/oyen.jpg`))).toBe('LOLOS')
  })
  ```

- [ ] **Step 4: Jalankan, pastikan gagal.** Run: `cd db-uji && npm run uji`. Expected: FAIL, `relation "profil" does not exist`.

- [ ] **Step 5: Tulis dua migrasi.**
  - Trigger `after insert on auth.users` mengisi `profil`, `nama` dari `raw_user_meta_data->>'nama'`.
  - `grant update (nama, telepon) on profil`. `vaksin`: `grant select, delete`, serta `grant insert` tanpa kolom `status`. `hewan`: `grant select, insert, update`, tanpa `delete` (diarsipkan, bukan dihapus).
  - Kebijakan RLS memakai `(select auth.uid())`. Index di `hewan(pemilik_id)` dan `vaksin(hewan_id)`.
  - `vaksin_kurang`: `security invoker`, hasil urut abjad, vaksin wajib per jenis sesuai spec.
  - Bucket privat `hewan` dan `vaksin`. Kebijakan `select`, `insert`, `update`, `delete`: `(storage.foldername(name))[1] = (select auth.uid())::text`.

- [ ] **Step 6: Jalankan lagi.** Run: `npm run uji`. Expected: PASS, 7 uji.

- [ ] **Step 7: Commit.** `git add -A && git commit -m "akun, anabul, vaksin, dan uji database"`

---

### Task 2: Mesin pemesanan

**Files:**
- Create: `supabase/migrations/20270102000003_katalog.sql`, `supabase/migrations/20270102000004_pesanan.sql`, `supabase/seed.sql`
- Test: `db-uji/pesanan.test.ts`

**Interfaces:**
- Consumes: `siapkan()`, tabel `hewan`, `vaksin_kurang()`.
- Produces, tabel katalog (pelanggan hanya baca): `lokasi(id, nama, alamat, aktif)`, `paket_grooming(id, lokasi_id, nama, isi, jenis, berat_min, berat_max, cukur boolean, harga int, durasi_menit int, aktif)`, `slot_grooming(id, lokasi_id, mulai timestamptz, kapasitas int)`, `tipe_kamar(id, lokasi_id, nama, isi, jenis, harga_malam int, jumlah int, foto text, aktif)`.
- Produces, tabel pesanan (pelanggan hanya baca miliknya):
  - `pesanan(id, pelanggan_id → auth.users on delete set null, lokasi_id, jenis 'grooming'|'penitipan', status 'menunggu_bayar'|'dikonfirmasi'|'berjalan'|'selesai'|'batal', total int, ditahan_sampai timestamptz, dibuat_pada timestamptz)`
  - `pesanan_grooming(pesanan_id pk, hewan_id → hewan on delete set null, nama_hewan, paket_id, nama_paket, slot_id, catatan)`
  - `pesanan_penitipan(pesanan_id pk, hewan_id → hewan on delete set null, nama_hewan, tipe_kamar_id, nama_kamar, masuk date, pulang date, catatan)`
  - `riwayat_status(id, pesanan_id, status, oleh uuid, pada timestamptz)`
- Produces, fungsi:
  ```
  daftar_paket(p_hewan uuid) returns setof paket_grooming
  ketersediaan_slot(p_lokasi uuid, p_dari date, p_sampai date) returns table (slot_id uuid, mulai timestamptz, sisa int)
  ketersediaan_kamar(p_tipe uuid, p_dari date, p_sampai date) returns table (tanggal date, sisa int)
  buat_pesanan_grooming(p_hewan uuid, p_paket uuid, p_slot uuid, p_catatan text) returns pesanan
  buat_pesanan_penitipan(p_hewan uuid, p_tipe uuid, p_masuk date, p_pulang date, p_catatan text) returns pesanan
  batalkan_belum_bayar(p_pesanan uuid) returns void
  arsipkan_hewan(p_hewan uuid) returns void
  hapus_akun() returns void
  ```
- Produces, view `pesanan_saya` (`security_invoker = true`): `id, jenis, status_tampil, total, sisa_detik int, hewan_id, nama_hewan, nama_item, mulai timestamptz, masuk date, pulang date, catatan, dibuat_pada`. `status_tampil` berisi `'kedaluwarsa'` kalau `menunggu_bayar` dan `ditahan_sampai <= now()`.
- Produces, kode galat (isi `message`): `HEWAN_TIDAK_ADA`, `PAKET_TIDAK_COCOK`, `KAMAR_TIDAK_COCOK`, `SLOT_PENUH`, `KAMAR_PENUH`, `HEWAN_SUDAH_ADA_JADWAL`, `VAKSIN_KURANG`, `TANGGAL_TIDAK_BISA`, `TERLALU_LAMA`, `TIDAK_BISA_BATAL`, `MASIH_ADA_PESANAN`.

- [ ] **Step 1: Tulis uji yang gagal.** Data uji: 1 kamar "Dekat jendela" Rp95.000, `jumlah` 1. Slot `slot9` di H+7 jam 09.00 WIB, `kapasitas` 1. Oyen dan Bubu (kucing) vaksinnya berlaku sampai H+200. Kinta anjing 11 kg, `bulu_tebal`. Waktu uji: mundurkan `ditahan_sampai` dengan `update`, jangan menunggu sungguhan. Tanggal dihitung relatif dari hari ini WIB (`H+18` dan seterusnya), supaya uji tidak basi.

  ```ts
  test('4 malam dihitung server: 4 x 95.000', async () => expect((await nginep(naya, oyen, 18, 22)).total).toBe(380_000))
  test('ketuk dua kali mengembalikan pesanan yang sama', async () => {
    const [p, q] = [await nginep(naya, oyen, 18, 22), await nginep(naya, oyen, 18, 22)]
    expect(q.id).toBe(p.id); expect(await jumlahPesanan()).toBe(1)
  })
  test('malam yang tabrakan ditolak', async () => expect(await u.galat(nginep(dimas, bubu, 21, 23))).toBe('KAMAR_PENUH'))
  test('boleh masuk di hari tamu lain pulang', async () => expect(await u.galat(nginep(dimas, bubu, 22, 23))).toBe('LOLOS'))
  test('anabul sama, tanggal tabrakan', async () => expect(await u.galat(nginep(naya, oyen, 19, 20))).toBe('HEWAN_SUDAH_ADA_JADWAL'))
  test('lewat 15 menit: tempat terbuka lagi dan tampil kedaluwarsa', async () => {
    await lewatkanTahanan(p.id)
    expect(await u.galat(nginep(dimas, bubu, 18, 19))).toBe('LOLOS')
    expect((await pesananSaya(naya))[0].status_tampil).toBe('kedaluwarsa')
  })
  test('pesanan baru punya sisa waktu', async () => { const d = (await pesananSaya(naya))[0].sisa_detik; expect(d).toBeGreaterThan(890); expect(d).toBeLessThanOrEqual(900) })
  test('vaksin habis sebelum pulang', async () => expect(await u.galat(nginep(naya, oyenTanpaRabies, 18, 22))).toBe('VAKSIN_KURANG'))
  test('hari kemarin WIB ditolak, hari ini WIB boleh', async () => {
    expect(await u.galat(nginep(naya, oyen, -1, 2))).toBe('TANGGAL_TIDAK_BISA')
    expect(await u.galat(nginep(naya, oyen, 0, 2))).toBe('LOLOS')
  })
  test('31 malam ditolak', async () => expect(await u.galat(nginep(naya, oyen, 1, 32))).toBe('TERLALU_LAMA'))
  test('91 hari ke depan ditolak', async () => expect(await u.galat(nginep(naya, oyen, 91, 92))).toBe('TANGGAL_TIDAK_BISA'))
  test('pakai anabul orang lain', async () => expect(await u.galat(nginep(dimas, oyen, 18, 19))).toBe('HEWAN_TIDAK_ADA'))
  test('anjing tidak bisa masuk kamar kucing', async () => expect(await u.galat(nginep(naya, kinta, 18, 19))).toBe('KAMAR_TIDAK_COCOK'))
  test('bulu tebal tidak ditawari cukur', async () => expect((await daftarPaket(naya, kinta)).some(p => p.cukur)).toBe(false))
  test('paket kucing untuk anjing ditolak', async () => expect(await u.galat(mandi(naya, kinta, paketKucing, slot9))).toBe('PAKET_TIDAK_COCOK'))
  test('slot penuh', async () => { await mandi(naya, kinta, paketAnjing, slot9); expect(await u.galat(mandi(dimas, bruno, paketAnjing, slot9))).toBe('SLOT_PENUH') })
  test('grooming saat nginep boleh', async () => { await nginep(naya, oyen, 14, 17); expect(await u.galat(mandi(naya, oyen, paketKucing, slot15))).toBe('LOLOS') }) // slot15: H+15
  test('insert pesanan langsung ditolak', async () => expect(await u.galat(u.sebagai(naya, t => t.query('insert into pesanan(total) values (1)')))).toMatch(/permission denied/))
  test('batal sebelum bayar membuka tempat', async () => { await batalkan(naya, p.id); expect(await u.galat(nginep(dimas, bubu, 18, 22))).toBe('LOLOS') })
  test('pesanan lunas tidak bisa dibatalkan lewat sini', async () => { await ubahStatus(p.id, 'dikonfirmasi'); expect(await u.galat(batalkan(naya, p.id))).toBe('TIDAK_BISA_BATAL') })
  test('anabul dan akun dengan pesanan jalan tidak bisa dihapus', async () => {
    expect(await u.galat(arsipkan(naya, oyen))).toBe('MASIH_ADA_PESANAN')
    expect(await u.galat(hapusAkun(naya))).toBe('MASIH_ADA_PESANAN')
  })
  test('hapus akun: anabul hilang, pesanan lama tetap ada tanpa pemilik', async () => {
    await ubahStatus(p.id, 'selesai'); await hapusAkun(naya)
    expect(await barisPesanan(p.id)).toMatchObject({ pelanggan_id: null, hewan_id: null, nama_hewan: 'Oyen' })
  })
  ```

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `cd db-uji && npm run uji -- pesanan`. Expected: FAIL, `relation "tipe_kamar" does not exist`.

- [ ] **Step 3: Tulis migrasi katalog dan `seed.sql`.** Isi contoh dari `acuan/src/data.ts`: paket anjing 0–15 kg Rp110.000, Rp145.000, Rp185.000, dan 15–60 kg masing-masing tambah Rp60.000. Satu paket cukur anjing Rp220.000 dengan `cukur = true`. Paket kucing 0–15 kg Rp65.000 dan Rp95.000. Batas berat: `berat_min <= berat_kg < berat_max`. Kamar kucing Rp95.000 (3 kamar) dan Rp75.000 (5 kamar), kamar anjing Rp110.000 (2 kamar). Slot tiap hari 09.00, 10.30, 13.00, 14.30, 16.00, 17.30 WIB untuk 90 hari, `kapasitas` 2.

- [ ] **Step 4: Tulis migrasi pesanan.** Inti penitipan, sudah dicoba di PGlite. Kunci baris `for update` membuat pemesan kamar yang sama antre:

  ```sql
  create function public.pesanan_aktif(p public.pesanan) returns boolean language sql stable set search_path = '' as $$
    select p.status <> 'batal' and (p.status <> 'menunggu_bayar' or p.ditahan_sampai > now()) $$;

  create function public.ketersediaan_kamar(p_tipe uuid, p_dari date, p_sampai date)
  returns table (tanggal date, sisa int) language sql stable security definer set search_path = '' as $$
    select m::date, t.jumlah - count(pp.pesanan_id)::int
    from public.tipe_kamar t
    cross join generate_series(p_dari, least(p_sampai, p_dari + 92) - 1, interval '1 day') m
    left join (public.pesanan_penitipan pp join public.pesanan p on p.id = pp.pesanan_id and public.pesanan_aktif(p))
      on pp.tipe_kamar_id = t.id and m::date >= pp.masuk and m::date < pp.pulang
    where t.id = p_tipe group by m, t.jumlah order by m $$;
  ```
  Urutan di `buat_pesanan_penitipan`: (1) anabul milik `auth.uid()` dan belum diarsipkan, (2) tanggal dan lama nginep, (3) `select ... from tipe_kamar ... for update` dan cocok jenisnya, (4) pesanan aktif anabul ini yang tabrakan: kembalikan kalau kamar, tanggal, dan statusnya sama-sama `menunggu_bayar`, selain itu `HEWAN_SUDAH_ADA_JADWAL`, (5) `vaksin_kurang`, (6) semua malam `sisa >= 1`, (7) simpan dengan `ditahan_sampai = now() + interval '15 minutes'` dan catat di `riwayat_status`.

  `buat_pesanan_grooming` sama polanya: kunci baris `slot_grooming`, paket harus ada di `daftar_paket(p_hewan)`, `mulai > now()`.

  `hapus_akun` menghapus baris `auth.users` milik `auth.uid()`. `pesanan_aktif` dengan status `selesai` tidak menghalangi hapus: yang dicek hanya `menunggu_bayar` yang masih ditahan, `dikonfirmasi`, dan `berjalan`.

- [ ] **Step 5: Jalankan semua uji database.** Run: `npm run uji`. Expected: PASS, 29 uji.

- [ ] **Step 6: Commit.** `git commit -am "mesin pemesanan grooming dan penitipan"` setelah `git add` berkas baru.

---

### Task 3: Aplikasi Expo, tema, dan jendela HP

**Files:**
- Create: `aplikasi/` dari `npx create-expo-app@latest aplikasi`, contoh bawaannya dihapus
- Create: `aplikasi/src/tema.ts`, `aplikasi/src/lib/{format,tanggal,galat,supabase}.ts`, `aplikasi/src/ui/{Teks,Tombol,Muka,Kenapa,Opsi}.tsx`, `aplikasi/src/app/_layout.tsx`
- Create: `aplikasi/public/hp.html`, `lihat-hp.cmd`, `lihat-hp.ps1`, `aplikasi/.env.example`
- Test: `aplikasi/src/lib/lib-test.ts`, `aplikasi/src/ui/ui-test.tsx`

**Interfaces:**
- Produces:
  ```ts
  // tema.ts
  export const warna = { tinta: '#17202e', redup: '#556172', garis: '#dfe4ea', kertas: '#f4f6f8', putih: '#ffffff', langit: '#c9e0f1', laut: '#2f6e9e', merah: '#c9301c', kuning: '#ffc42e', hijau: '#1f7346' } as const
  // lib
  export function rupiah(n: number): string                       // 380000 -> 'Rp380.000'
  export function hariIni(sekarang?: Date): string                // 'YYYY-MM-DD' menurut WIB
  export function tambahHari(tgl: string, n: number): string
  export function selisihHari(dari: string, sampai: string): number
  export function tulisTanggal(tgl: string): string               // '16 Januari'
  export function tulisJam(iso: string): string                   // '09.00' menurut WIB
  export function malamKe(masuk: string, pulang: string, hari: string): { ke: number; total: number } | null
  export function pesanGalat(e: unknown): string
  export const supabase: SupabaseClient
  // ui
  Tombol(props: { label: string; onPress(): void; jenis?: 'merah' | 'tinta' | 'garis'; sibuk?: boolean; mati?: boolean })
  Opsi(props: { judul: string; isi: string; kanan?: string; foto?: ImageSource; dipilih: boolean; onPress(): void })
  Kenapa(props: { tanya: string; jawab: string; sumber: string; url: string })
  ```

- [ ] **Step 1: Pasang.** Di `aplikasi/`: `npx expo install @supabase/supabase-js react-native-url-polyfill expo-sqlite expo-image expo-font react-native-svg react-native-reanimated react-native-worklets`, `npx expo install jest-expo jest @types/jest @testing-library/react-native --dev`, `npm i @tanstack/react-query lucide-react-native @expo-google-fonts/plus-jakarta-sans`. Preset `jest-expo`, skrip `"uji": "jest"` dan `"cek": "tsc --noEmit"`.

- [ ] **Step 2: Tulis uji yang gagal.**

  ```ts
  test('rupiah', () => expect(rupiah(380000)).toBe('Rp380.000'))
  test('hariIni ikut WIB, bukan jam HP', () => {
    expect(hariIni(new Date('2027-01-09T16:30:00Z'))).toBe('2027-01-09') // 23.30 WIB
    expect(hariIni(new Date('2027-01-09T17:30:00Z'))).toBe('2027-01-10') // 00.30 WIB
  })
  test('tambahHari lewat akhir bulan', () => expect(tambahHari('2027-01-30', 3)).toBe('2027-02-02'))
  test('tulisJam ikut WIB', () => expect(tulisJam('2027-01-16T02:00:00Z')).toBe('09.00'))
  test('malamKe', () => {
    expect(malamKe('2027-01-08', '2027-01-12', '2027-01-09')).toEqual({ ke: 2, total: 4 })
    expect(malamKe('2027-01-08', '2027-01-12', '2027-01-12')).toBeNull()
  })
  test('galat yang dikenal', () => expect(pesanGalat({ message: 'KAMAR_PENUH' })).toBe('Yah, kamarnya baru aja penuh. Coba tanggal lain, ya.'))
  test('internet putus', () => expect(pesanGalat(new TypeError('Network request failed'))).toBe('Internetnya putus. Cek koneksi, terus coba lagi.'))
  test('galat asing tidak bocor', () => expect(pesanGalat({ message: 'column "x" does not exist' })).toBe('Ada yang nggak beres. Coba lagi sebentar, ya.'))
  test('Tombol sibuk tidak bisa ditekan lagi', async () => {
    const tekan = jest.fn(); await render(<Tombol label="Booking" onPress={tekan} sibuk />)
    await userEvent.setup().press(screen.getByRole('button', { name: 'Booking' })); expect(tekan).not.toHaveBeenCalled()
  })
  ```

- [ ] **Step 3: Jalankan, pastikan gagal.** Run: `npm run uji`. Expected: FAIL, modul tidak ditemukan.

- [ ] **Step 4: Tulis `lib/`.** Tanggal memakai `Intl.DateTimeFormat` dengan `timeZone: 'Asia/Jakarta'`, tanpa pustaka tanggal. `supabase.ts` mengikuti contoh resmi Supabase untuk Expo, sesi disimpan lewat `expo-sqlite/localStorage/install`. Teks galat:

  | Kode | Teks |
  |---|---|
  | `HEWAN_TIDAK_ADA` | Anabulnya nggak ketemu. Coba pilih lagi, ya. |
  | `SLOT_PENUH` | Jam ini baru aja diambil orang. Pilih jam lain, ya. |
  | `KAMAR_PENUH` | Yah, kamarnya baru aja penuh. Coba tanggal lain, ya. |
  | `KAMAR_TIDAK_COCOK` | Kamar ini bukan buat anabulmu. Pilih yang lain, ya. |
  | `PAKET_TIDAK_COCOK` | Paket ini nggak cocok buat anabulmu. Pilih yang lain, ya. |
  | `HEWAN_SUDAH_ADA_JADWAL` | Anabul ini udah punya jadwal di waktu itu. |
  | `VAKSIN_KURANG` | Vaksinnya belum lengkap buat nginep. Lengkapi dulu, ya. |
  | `TANGGAL_TIDAK_BISA` | Tanggal ini nggak bisa dipilih. Coba tanggal lain, ya. |
  | `TERLALU_LAMA` | Sekali nginep paling lama 30 malam, ya. |
  | `TIDAK_BISA_BATAL` | Pesanan ini nggak bisa dibatalin dari sini. |
  | `MASIH_ADA_PESANAN` | Masih ada pesanan yang jalan. Tunggu selesai dulu, ya. |
  | `invalid_credentials` | Email atau kata sandinya salah. |
  | `user_already_exists` | Email ini udah terdaftar. Masuk aja, ya. |
  | `weak_password` | Kata sandinya minimal 8 huruf, ya. |
  | `over_request_rate_limit`, `over_email_send_rate_limit` | Kebanyakan nyoba. Tunggu sebentar, ya. |

- [ ] **Step 5: Tulis `tema.ts` dan `ui/`** menurut `acuan/`. `Kenapa` membuka jawaban dan tautan sumber, dengan `accessibilityState={{ expanded }}`. `_layout.tsx` memuat huruf Plus Jakarta Sans (500, 600, 700, 800) dan `QueryClientProvider`.

- [ ] **Step 6: Jendela HP.** `public/hp.html`, `<title>Pawtner</title>`, menampilkan bingkai HP berisi `<iframe src="/">` 390 x 844, dikecilkan supaya muat (ambil rumus `hitungSkala` dari `acuan/src/App.tsx`). Salin `lihat-hp.*` dari `pawtner-desain/`, ganti alamat jadi `http://localhost:8081/hp.html` dan perintah server jadi `npx expo start --web --port 8081` di `aplikasi/`.

- [ ] **Step 7: Periksa.** Run: `npm run uji && npm run cek`. Expected: PASS, 9 uji, tanpa galat tipe. Lalu `.\lihat-hp.cmd`. Expected: HP terbuka di kanan layar, dan perubahan teks langsung tampil setelah disimpan.

- [ ] **Step 8: Commit.** `git add -A && git commit -m "aplikasi expo, tema, dan jendela hp"`

---

### Task 4: Daftar, masuk, dan akun

**Files:**
- Create: `aplikasi/src/fitur/akun/{sesi.tsx,aksi.ts}`
- Create: `aplikasi/src/app/(masuk)/{_layout,masuk,daftar,lupa-sandi}.tsx`, `aplikasi/src/app/sandi-baru.tsx`, `aplikasi/src/app/(pelanggan)/(tab)/{_layout,akun}.tsx`
- Modify: `aplikasi/src/app/_layout.tsx`
- Test: `aplikasi/src/fitur/akun/akun-test.tsx`

**Interfaces:**
- Consumes: `supabase`, `pesanGalat`, `Tombol`.
- Produces:
  ```ts
  export function PenyediaSesi(props: { children: ReactNode }): JSX.Element
  export function useSesi(): { sesi: Session | null; memuat: boolean }
  export function periksaDaftar(i: { nama: string; email: string; sandi: string }): Partial<Record<'nama' | 'email' | 'sandi', string>>
  export async function daftar(i: { nama: string; email: string; sandi: string }): Promise<void>
  export async function masuk(email: string, sandi: string): Promise<void>
  export async function kirimLupaSandi(email: string): Promise<void>
  export async function hapusAkun(): Promise<void>   // cek pesanan, hapus berkas, rpc hapus_akun, signOut
  ```

- [ ] **Step 1: Tulis uji yang gagal.**

  ```ts
  test('periksaDaftar', () => {
    expect(periksaDaftar({ nama: ' ', email: 'naya@', sandi: '1234567' })).toEqual({ nama: 'Namanya diisi dulu, ya.', email: 'Emailnya belum bener.', sandi: 'Minimal 8 huruf, ya.' })
    expect(periksaDaftar({ nama: 'Naya', email: 'naya@contoh.id', sandi: '12345678' })).toEqual({})
  })
  test('salah sandi tampil, tombol bisa dipakai lagi', async () => {
    // signInWithPassword ditiru: menolak { code: 'invalid_credentials' }
    expect(await screen.findByText('Email atau kata sandinya salah.')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'Masuk' })).toBeEnabled()
  })
  test('belum masuk diarahkan ke layar masuk', async () => expect(await screen.findByText('Masuk dulu, yuk')).toBeOnTheScreen())
  test('hapusAkun berhenti kalau masih ada pesanan jalan', async () => {
    // pesanan_saya ditiru berisi satu status 'dikonfirmasi'
    await expect(hapusAkun()).rejects.toMatchObject({ message: 'MASIH_ADA_PESANAN' })
    expect(hapusBerkas).not.toHaveBeenCalled(); expect(rpc).not.toHaveBeenCalled(); expect(signOut).not.toHaveBeenCalled()
  })
  ```
  Urutan `hapusAkun`: cek `pesanan_saya` dulu, hapus berkas, panggil `hapus_akun`, lalu `signOut`. Fungsi database tetap jadi penjaga terakhir.

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `npm run uji -- akun`. Expected: FAIL.

- [ ] **Step 3: Tulis `sesi.tsx` dan `aksi.ts`.** Email dirapikan dengan `trim().toLowerCase()`. Nama dikirim lewat `options.data.nama`.

- [ ] **Step 4: Tulis layar.** Judul: "Masuk dulu, yuk", "Kenalan dulu, yuk", "Lupa kata sandi?". Input memakai `autoComplete` dan `textContentType` yang benar supaya pengelola sandi jalan. Layar Akun: nama, telepon, tautan WhatsApp, Keluar, dan "Hapus akun" dengan konfirmasi yang menyebut apa yang hilang.

- [ ] **Step 5: Gerbang sesi** di `_layout.tsx` dengan `Stack.Protected guard={!!sesi}`. Selama `memuat`, layar pembuka tetap tampil.

- [ ] **Step 6: Periksa dan commit.** Run: `npm run uji && npm run cek`. Expected: PASS. `git add -A && git commit -m "daftar, masuk, dan hapus akun"`

---

### Task 5: Anabul dan vaksin

**Files:**
- Create: `aplikasi/src/fitur/anabul/{data.ts,foto.ts,vaksin.ts,KartuAnabul.tsx}`
- Create: `aplikasi/src/app/(pelanggan)/(tab)/anabul.tsx`, `aplikasi/src/app/(pelanggan)/anabul/{form,vaksin}.tsx`
- Test: `aplikasi/src/fitur/anabul/anabul-test.tsx`

**Interfaces:**
- Consumes: tabel `hewan`, `vaksin`, fungsi `arsipkan_hewan`, bucket `hewan` dan `vaksin`.
- Produces:
  ```ts
  export type Anabul = { id: string; nama: string; jenis: 'kucing' | 'anjing'; ras: string; kelamin: 'jantan' | 'betina'; lahir: string; berat_kg: number; bulu_tebal: boolean; alergi: string | null; catatan: string | null; foto_path: string | null; kontak_darurat: string | null; dokter: string | null; izin_darurat: string | null }
  export type JenisVaksin = 'flu_kucing' | 'panleu' | 'rabies' | 'distemper_parvo' | 'lepto'
  export function useAnabul(): UseQueryResult<Anabul[]>
  export function useVaksin(hewanId: string): UseQueryResult<{ id: string; jenis: JenisVaksin; berlaku_sampai: string; status: string }[]>
  export function useVaksinKurang(hewanId: string | undefined, sampai: string | null): UseQueryResult<JenisVaksin[]>
  export function saranBerlaku(jenis: JenisVaksin, diberikan: string, lahir: string): string
  export function tulisUmur(lahir: string, hari: string): string
  export function useUrlFoto(path: string | null): string | undefined   // tautan sementara 1 jam
  export async function unggahFoto(bucket: 'hewan' | 'vaksin', uri: string, nama: string): Promise<string> // mengembalikan path
  ```

- [ ] **Step 1: Pasang.** `npx expo install expo-image-picker expo-image-manipulator`.

- [ ] **Step 2: Tulis uji yang gagal.**

  ```ts
  test('saranBerlaku mengikuti WSAVA', () => {
    expect(saranBerlaku('flu_kucing', '2026-08-14', '2023-03-01')).toBe('2027-08-14')
    expect(saranBerlaku('panleu', '2026-08-14', '2023-03-01')).toBe('2029-08-14')
    expect(saranBerlaku('distemper_parvo', '2026-07-02', '2026-03-10')).toBe('2027-07-02') // disuntik sebelum umur 1 tahun
    expect(saranBerlaku('rabies', '2024-02-29', '2020-01-01')).toBe('2025-02-28')
  })
  test('tulisUmur', () => { expect(tulisUmur('2026-03-10', '2027-01-09')).toBe('9 bulan'); expect(tulisUmur('2023-03-01', '2027-01-09')).toBe('3 tahun') })
  test('kartu dibalik menampilkan kontak darurat', async () => { await user.press(tombol('Balik kartunya')); expect(screen.getByText('Kalau ada apa-apa')).toBeVisible() })
  test('belum ada anabul', async () => { expect(await screen.findByText('Belum ada anabul di sini.')).toBeOnTheScreen(); expect(tombol('Tambah anabul')).toBeEnabled() })
  test('gagal memuat bisa dicoba lagi', async () => { await user.press(await screen.findByRole('button', { name: 'Coba lagi' })); expect(await screen.findByText('Oyen')).toBeOnTheScreen() })
  ```

- [ ] **Step 3: Jalankan, pastikan gagal.** Run: `npm run uji -- anabul`. Expected: FAIL.

- [ ] **Step 4: Tulis `data.ts`, `vaksin.ts`, `foto.ts`.** Foto dikecilkan ke lebar 1200, JPEG 0,8, sebelum diunggah ke `${uid}/${hewanId}-${Date.now()}.jpg`. Yang disimpan di tabel hanya path-nya.

- [ ] **Step 5: Tulis layar** sesuai `HewanSaya` di `acuan/src/Layar.tsx`. Kartu berputar dengan Reanimated `rotateY`. Form: "Bulunya tebal, dua lapis?" mengisi `bulu_tebal`, sudah menyala untuk ras Kintamani, Pomeranian, Husky, Golden Retriever, dan Persia. Form vaksin mengisi `berlaku_sampai` dari `saranBerlaku`, bisa diubah, dengan keterangan "Cocokin sama buku vaksinnya, ya."

- [ ] **Step 6: Periksa dan commit.** Run: `npm run uji && npm run cek`. Expected: PASS. `git add -A && git commit -m "anabul, kartu, dan vaksin"`

---

### Task 6: Titip nginep

**Files:**
- Create: `aplikasi/src/fitur/pesan/{data.ts,rentang.ts,Kalender.tsx,BarBooking.tsx,PilihAnabul.tsx}`, `aplikasi/src/app/(pelanggan)/nginep.tsx`
- Test: `aplikasi/src/fitur/pesan/nginep-test.tsx`

**Interfaces:**
- Consumes: `ketersediaan_kamar`, `buat_pesanan_penitipan`, `useAnabul`, `useVaksinKurang`, `tambahHari`, `hariIni`.
- Produces:
  ```ts
  export type Rentang = { masuk: string | null; pulang: string | null }
  export function pilihTanggal(r: Rentang, tgl: string, penuh: ReadonlySet<string>): Rentang
  export function susunBulan(bulan: string): (string | null)[]                 // 'YYYY-MM', mulai Senin, null untuk sel kosong
  export function useKetersediaanKamar(tipeId: string | undefined, dari: string, sampai: string): UseQueryResult<{ tanggal: string; sisa: number }[]>
  export function useBuatPesanan(): UseMutationResult<{ id: string }, unknown, PesananBaru>
  export type PesananBaru =
    | { jenis: 'penitipan'; hewan: string; tipe: string; masuk: string; pulang: string; catatan: string }
    | { jenis: 'grooming'; hewan: string; paket: string; slot: string; catatan: string }
  BarBooking(props: { total: number; ket: string; mati: boolean; sibuk: boolean; onBooking(): void })
  PilihAnabul(props: { dipilih: string | undefined; onPilih(id: string): void })
  ```

- [ ] **Step 1: Tulis uji yang gagal.**

  ```ts
  const penuh = new Set(['2027-01-14', '2027-01-15'])
  test('pilihTanggal', () => {
    expect(pilihTanggal({ masuk: '2027-01-19', pulang: null }, '2027-01-23', penuh)).toEqual({ masuk: '2027-01-19', pulang: '2027-01-23' })
    expect(pilihTanggal({ masuk: '2027-01-12', pulang: null }, '2027-01-14', penuh)).toEqual({ masuk: '2027-01-12', pulang: '2027-01-14' }) // pulang di hari penuh boleh
    expect(pilihTanggal({ masuk: '2027-01-12', pulang: null }, '2027-01-17', penuh)).toEqual({ masuk: '2027-01-17', pulang: null })         // melewati malam penuh: mulai lagi
    expect(pilihTanggal({ masuk: '2027-01-19', pulang: '2027-01-23' }, '2027-01-25', penuh)).toEqual({ masuk: '2027-01-25', pulang: null })
  })
  test('Januari 2027 mulai hari Jumat', () => expect(susunBulan('2027-01').slice(0, 6)).toEqual([null, null, null, null, '2027-01-01', '2027-01-02']))
  test('4 malam', async () => { await pilih('2027-01-19', '2027-01-23'); expect(screen.getByText('Rp380.000')).toBeOnTheScreen() })
  test('vaksin kurang', async () => { // vaksin_kurang ditiru: ['rabies']
    expect(await screen.findByText('Rabies Oyen belum ada, atau habis sebelum pulang.')).toBeOnTheScreen()
    expect(tombol('Booking')).toBeDisabled(); expect(tombol('Lengkapi vaksin')).toBeEnabled()
  })
  test('kamar direbut orang', async () => { // buat_pesanan_penitipan ditiru: menolak KAMAR_PENUH
    await user.press(tombol('Booking')); expect(await screen.findByText(/baru aja penuh/)).toBeOnTheScreen()
    expect(ketersediaan).toHaveBeenCalledTimes(2)
  })
  ```

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `npm run uji -- nginep`. Expected: FAIL.

- [ ] **Step 3: Tulis `rentang.ts` dan `data.ts`.** Setelah berhasil atau gagal, buang cache `['ketersediaan']` dan `['pesanan']`.

- [ ] **Step 4: Tulis `Kalender` dan layar** sesuai `Penitipan` di `acuan/src/Layar.tsx`: tali merah dan liontin kuning, kamar dengan foto, "Tempat ngumpet buat apa?" dari `SUMBER.md`. Bisa maju sampai 90 hari. Tiap tanggal punya label suara, misalnya "19 Januari, masuk". Sukses membuka `pesanan/[id]`.

- [ ] **Step 5: Periksa dan commit.** Run: `npm run uji && npm run cek`. Expected: PASS. `git add -A && git commit -m "pesan titip nginep"`

---

### Task 7: Grooming

**Files:**
- Create: `aplikasi/src/app/(pelanggan)/grooming.tsx`
- Modify: `aplikasi/src/fitur/pesan/data.ts`
- Test: `aplikasi/src/fitur/pesan/grooming-test.tsx`

**Interfaces:**
- Consumes: `daftar_paket`, `ketersediaan_slot`, `useBuatPesanan`, `BarBooking`, `PilihAnabul`, `Opsi`, `Kenapa`.
- Produces: `usePaket(hewanId: string | undefined)`, `useSlot(lokasiId: string | undefined, tgl: string)`, keduanya `UseQueryResult`.

- [ ] **Step 1: Tulis uji yang gagal.**

  ```ts
  test('Booking mati sampai paket dan jam dipilih', async () => { expect(tombol('Booking')).toBeDisabled(); await user.press(opsi('Mandi')); await user.press(jam('09.00')); expect(tombol('Booking')).toBeEnabled() })
  test('ganti anabul mengosongkan pilihan paket', async () => { await user.press(opsi('Mandi')); await gantiKe('Oyen'); expect(opsi('Mandi')).not.toBeChecked(); expect(tombol('Booking')).toBeDisabled() })
  test('jam penuh tidak bisa dipilih', async () => { expect(jam('10.30')).toBeDisabled(); expect(jam('10.30')).toHaveTextContent(/penuh/) })       // sisa: 0
  test('jam yang sudah lewat tidak tampil', async () => expect(screen.queryByRole('radio', { name: /09\.00/ })).toBeNull())                       // sekarang 13.24 WIB, hari ini dipilih
  test('penjelasan cukur hanya untuk bulu tebal', async () => { expect(screen.getByText('Kok nggak ada cukur?')).toBeOnTheScreen(); await gantiKe('Oyen'); expect(screen.queryByText('Kok nggak ada cukur?')).toBeNull() })
  ```

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `npm run uji -- grooming`. Expected: FAIL.

- [ ] **Step 3: Tulis layar** sesuai `Grooming` di `acuan/src/Layar.tsx`. Judul "{nama} mau diapain?". Pilihan hari 14 hari ke depan, digeser menyamping.

- [ ] **Step 4: Periksa dan commit.** Run: `npm run uji && npm run cek`. Expected: PASS. `git add -A && git commit -m "pesan grooming"`

---

### Task 8: Beranda dan pesanan

**Files:**
- Create: `aplikasi/src/fitur/pesanan/{data.ts,HitungMundur.tsx,Kalung.tsx}`
- Create: `aplikasi/src/app/(pelanggan)/(tab)/{index,pesanan}.tsx`, `aplikasi/src/app/(pelanggan)/pesanan/[id].tsx`
- Test: `aplikasi/src/fitur/pesanan/pesanan-test.tsx`

**Interfaces:**
- Consumes: view `pesanan_saya`, `batalkan_belum_bayar`, `malamKe`, `useAnabul`.
- Produces:
  ```ts
  export type Pesanan = { id: string; jenis: 'grooming' | 'penitipan'; status_tampil: 'menunggu_bayar' | 'dikonfirmasi' | 'berjalan' | 'selesai' | 'batal' | 'kedaluwarsa'; total: number; sisa_detik: number; nama_hewan: string; nama_item: string; mulai: string | null; masuk: string | null; pulang: string | null; catatan: string | null }
  export function usePesananSaya(): UseQueryResult<Pesanan[]>
  export function pilihSorotan(p: Pesanan[], hari: string): Pesanan | null  // sedang nginep, lalu menunggu bayar, lalu jadwal terdekat
  HitungMundur(props: { detik: number; onHabis(): void })
  Kalung(props: { ke: number; total: number; hari: string[] })
  ```

- [ ] **Step 1: Tulis uji yang gagal.**

  ```ts
  test('pilihSorotan: sedang nginep, lalu menunggu bayar, lalu terdekat', () => {
    expect(pilihSorotan([mandiBesok, tungguBayar, sedangNginep], '2027-01-09')).toBe(sedangNginep)
    expect(pilihSorotan([mandiBesok, tungguBayar], '2027-01-09')).toBe(tungguBayar)
    expect(pilihSorotan([selesai, kedaluwarsa], '2027-01-09')).toBeNull()
  })
  test('hitung mundur', async () => { await render(<HitungMundur detik={900} onHabis={habis} />); expect(screen.getByText('15.00')).toBeOnTheScreen(); await maju(1000); expect(screen.getByText('14.59')).toBeOnTheScreen(); await maju(899_000); expect(habis).toHaveBeenCalledTimes(1) })
  test('kembali dari latar belakang memuat ulang', async () => { AppState.emit('change', 'active'); expect(ambilPesanan).toHaveBeenCalledTimes(2) })
  test('kedaluwarsa', async () => { expect(screen.queryByRole('button', { name: 'Bayar' })).toBeNull(); await user.press(tombol('Pesan lagi')); expect(router.push).toHaveBeenCalledWith('/nginep') })
  test('batal minta konfirmasi dulu', async () => { await user.press(tombol('Batalin')); expect(batalkan).not.toHaveBeenCalled(); await user.press(tombol('Ya, batalin')); expect(batalkan).toHaveBeenCalledWith('p1') })
  test('pelanggan baru', async () => expect(await screen.findByRole('button', { name: 'Tambah anabul' })).toBeOnTheScreen())
  ```

- [ ] **Step 2: Jalankan, pastikan gagal.** Run: `npm run uji -- pesanan`. Expected: FAIL.

- [ ] **Step 3: Tulis `HitungMundur`.** Hitungan memakai `sisa_detik` dari server dan `performance.now()`, bukan jam HP.

- [ ] **Step 4: Tulis layar** sesuai `Beranda` di `acuan/`. `Kalung` berayun dengan `withSpring`. Lebih dari 7 malam: tampilkan 7 malam di sekitar malam ini. Di detail pesanan, tombol **Bayar** mati dengan teks "Pembayaran menyusul di Rencana 2". Teks itu dihapus di Rencana 2.

- [ ] **Step 5: Periksa dan commit.** Run: `npm run uji && npm run cek`. Expected: PASS. `git add -A && git commit -m "beranda dan pesanan"`

---

### Task 9: Sambung ke Supabase dan uji nyata

**Files:**
- Create: `skrip/berebut.mjs`, `aplikasi/src/lib/tipe-database.ts` (hasil perintah), `docs/uji-hp.md`
- Modify: `aplikasi/src/lib/supabase.ts` (pakai `createClient<Database>`)

**Interfaces:**
- Consumes: semua migrasi, `seed.sql`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

- [ ] **Step 1: Langkah pemilik.** Jalankan `npx supabase login` lalu `npx supabase link`. Isi `aplikasi/.env` dari `.env.example`. Kata sandi dan token diketik sendiri oleh pemilik.

- [ ] **Step 2: Kirim migrasi.** Tunjukkan dulu `npx supabase db push --dry-run --include-seed`. Setelah pemilik setuju: `npx supabase db push --include-seed`. Expected: 4 migrasi terpasang.

- [ ] **Step 3: Buat tipe.** Run: `npx supabase gen types typescript --linked > aplikasi/src/lib/tipe-database.ts`, lalu `npm run cek`. Expected: tanpa galat.

- [ ] **Step 4: Uji rebutan.** `berebut.mjs` mendaftarkan dua akun uji lewat *publishable key*, memberi masing-masing satu kucing dengan vaksin lengkap, lalu 20 putaran `Promise.allSettled` memesan kamar terakhir di tanggal yang berbeda tiap putaran. Di akhir, kedua akun dihapus dengan `hapus_akun`. Untuk uji ini, satu `tipe_kamar` diberi `jumlah` 1 lewat SQL Editor.

  Run: `node --env-file=aplikasi/.env skrip/berebut.mjs`. Expected: `20 putaran: 20 menang, 20 KAMAR_PENUH, 0 dobel`.

- [ ] **Step 5: Uji di HP Android asli.** `npx expo start`, buka lewat Expo Go. Kalau Expo Go di HP belum mendukung SDK 58, pakai *development build* dari EAS. Catat hasilnya di `docs/uji-hp.md`: daftar, tambah anabul dengan foto kamera, tambah vaksin, pesan nginep, biarkan 15 menit, pesan lagi, mode pesawat saat Booking, ukuran huruf terbesar, mode kurangi gerakan, hapus akun.

- [ ] **Step 6: Commit.** `git add -A && git commit -m "sambung supabase dan uji nyata"`. Pastikan `git status` tidak memuat `.env`.

## Selesai kalau

- `db-uji`: semua uji lolos. `aplikasi`: `npm run uji`, `npm run cek`, dan `npx expo export --platform web` tanpa galat.
- Uji rebutan 20 putaran bersih.
- Semua baris di `docs/uji-hp.md` terisi, yang gagal dicatat apa adanya.
