-- Isi akun contoh, sama seperti desain: Oyen lagi nginep malam ke-2 dari 4, Kinta mandi dua minggu lagi.
-- ':naya' diganti server.ts. Dimasukkan langsung, karena fungsinya menolak tanggal yang sudah lewat.
with h as (
  insert into public.hewan (pemilik_id, nama, jenis, ras, kelamin, lahir, berat_kg, bulu_tebal, alergi, catatan, foto_path, kontak_darurat, dokter, izin_darurat) values
    (:naya, 'Oyen', 'kucing', 'Kampung oren', 'jantan', '2023-03-01', 4.8, false, 'Daging sapi', 'Pintunya jangan dibuka lebar-lebar, dia jago kabur. Pagi makan basah, malam kering.', :naya || '/oyen.jpg', 'Naya, lalu Dimas', 'drh. Sekar', 'Langsung ke klinik'),
    (:naya, 'Kinta', 'anjing', 'Kintamani Bali', 'betina', '2026-03-10', 11, true, null, 'Takut suara hair dryer. Kalau diajak ngobrol sambil dikeringin, dia tenang.', :naya || '/kinta.jpg', 'Naya, lalu Dimas', 'drh. Sekar', 'Telepon dulu')
  returning id, nama
)
insert into public.vaksin (hewan_id, jenis, diberikan_pada, berlaku_sampai, status)
select h.id, x.jenis, x.a, x.b, 'terverifikasi' from h join (values
  ('Oyen', 'flu_kucing', date '2026-08-14', date '2027-08-14'), ('Oyen', 'rabies', '2026-08-14', '2027-08-14'), ('Oyen', 'panleu', '2026-08-14', '2029-08-14'),
  ('Kinta', 'distemper_parvo', '2026-07-02', '2027-03-10'), ('Kinta', 'lepto', '2026-07-02', '2027-07-02'), ('Kinta', 'rabies', '2026-07-02', '2027-07-02')
) x(nama, jenis, a, b) on x.nama = h.nama;

with p as (
  insert into public.pesanan (pelanggan_id, lokasi_id, jenis, status, total, ditahan_sampai)
  select :naya, l.id, 'penitipan', 'berjalan', 380000, now() from public.lokasi l returning id
)
insert into public.pesanan_penitipan (pesanan_id, hewan_id, nama_hewan, tipe_kamar_id, nama_kamar, masuk, pulang)
select p.id, h.id, h.nama, k.id, k.nama, (now() at time zone 'Asia/Jakarta')::date - 1, (now() at time zone 'Asia/Jakarta')::date + 3
from p, public.hewan h, public.tipe_kamar k where h.nama = 'Oyen' and k.nama = 'Dekat jendela';

with p as (
  insert into public.pesanan (pelanggan_id, lokasi_id, jenis, status, total, ditahan_sampai)
  select :naya, l.id, 'grooming', 'dikonfirmasi', 185000, now() from public.lokasi l returning id
)
insert into public.pesanan_grooming (pesanan_id, hewan_id, nama_hewan, paket_id, nama_paket, slot_id)
select p.id, h.id, h.nama, pg.id, pg.nama, s.id
from p, public.hewan h, public.paket_grooming pg, public.slot_grooming s
where h.nama = 'Kinta' and pg.nama = 'Paket bulu rontok' and pg.berat_max = 15
  and s.mulai = ((now() at time zone 'Asia/Jakarta')::date + 15 + time '09:00') at time zone 'Asia/Jakarta';

insert into public.pembayaran (pesanan_id, order_id, jumlah, status, metode, dibayar_pada) select id, 'PWT-' || id, total, 'lunas', 'SP', now() from public.pesanan;
-- Satu catatan vaksin baru buat dicoba admin.
insert into public.vaksin (hewan_id, jenis, diberikan_pada, berlaku_sampai) select id, 'rabies', date '2026-12-20', date '2027-12-20' from public.hewan where nama = 'Kinta';
