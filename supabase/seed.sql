-- Data contoh buat proyek uji. Nama, harga, dan jumlahnya BUKAN data asli Pawtner.
with l as (insert into public.lokasi (nama, alamat) values ('Pawtner (contoh)', 'Alamat menyusul') returning id),
paket as (
  insert into public.paket_grooming (lokasi_id, nama, isi, jenis, berat_min, berat_max, cukur, harga, durasi_menit)
  select l.id, x.nama, x.isi, x.jenis, x.a, x.b, x.cukur, x.harga, 90 from l, (values
    ('Mandi', 'Sampo, keringin, sisir', 'anjing', 0, 15, false, 110000),
    ('Mandi dan potong kuku', 'Telinganya sekalian dibersihin', 'anjing', 0, 15, false, 145000),
    ('Paket bulu rontok', 'Mandi, bulu matinya diangkat', 'anjing', 0, 15, false, 185000),
    ('Mandi dan cukur', 'Dicukur rapi, bukan gundul', 'anjing', 0, 15, true, 220000),
    ('Mandi', 'Sampo, keringin, sisir', 'anjing', 15, 60, false, 170000),
    ('Mandi dan potong kuku', 'Telinganya sekalian dibersihin', 'anjing', 15, 60, false, 205000),
    ('Paket bulu rontok', 'Mandi, bulu matinya diangkat', 'anjing', 15, 60, false, 245000),
    ('Mandi dan cukur', 'Dicukur rapi, bukan gundul', 'anjing', 15, 60, true, 280000),
    ('Mandi', 'Sampo khusus kucing, keringin, sisir', 'kucing', 0, 15, false, 65000),
    ('Mandi dan potong kuku', 'Telinganya sekalian dibersihin', 'kucing', 0, 15, false, 95000)
  ) x(nama, isi, jenis, a, b, cukur, harga)
),
kamar as (
  insert into public.tipe_kamar (lokasi_id, nama, isi, jenis, harga_malam, jumlah, foto)
  select l.id, x.nama, x.isi, x.jenis, x.harga, x.jumlah, x.foto from l, (values
    ('Dekat jendela', 'Rak panjat, tempat ngumpet', 'kucing', 95000, 3, 'oyen-jendela'),
    ('Standar', 'Kasur empuk, tempat ngumpet', 'kucing', 75000, 5, 'nginep'),
    ('Kamar besar', 'Kasur, halaman buat lari', 'anjing', 110000, 2, 'bruno')
  ) x(nama, isi, jenis, harga, jumlah, foto)
)
insert into public.slot_grooming (lokasi_id, mulai, kapasitas)
select l.id, (h::date + j) at time zone 'Asia/Jakarta', 2
from l, generate_series((now() at time zone 'Asia/Jakarta')::date, (now() at time zone 'Asia/Jakarta')::date + 90, interval '1 day') h,
  unnest(array['09:00', '10:30', '13:00', '14:30', '16:00', '17:30']::time[]) j;
