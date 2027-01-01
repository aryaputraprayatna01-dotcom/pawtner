-- Semua yang dulu harus lewat SQL Editor: batal, refund, vaksin, petugas, harga, jam, libur, dan laporan.
create function public.pastikan_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.peran_saya(), '') <> 'admin' then raise exception 'BUKAN_ADMIN'; end if;
end $$;
revoke execute on function public.pastikan_admin() from public, anon, authenticated;

-- ---------- Pesanan ----------
create function public.admin_pesanan(p_dari date, p_sampai date) returns table (
  id uuid, jenis text, status text, total int, nama_hewan text, nama_item text, mulai timestamptz, masuk date, pulang date, catatan text,
  nama_pemilik text, telepon text, petugas_id uuid, nama_petugas text, bayar_status text, refund_jumlah int, refund_status text
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.pastikan_admin();
  return query
  select p.id, p.jenis, p.status, p.total, coalesce(g.nama_hewan, t.nama_hewan), coalesce(g.nama_paket, t.nama_kamar), s.mulai, t.masuk, t.pulang, coalesce(g.catatan, t.catatan),
    pl.nama, pl.telepon, p.petugas_id, pt.nama, b.status, r.jumlah, r.status
  from public.pesanan p
  left join public.pesanan_grooming g on g.pesanan_id = p.id
  left join public.slot_grooming s on s.id = g.slot_id
  left join public.pesanan_penitipan t on t.pesanan_id = p.id
  left join public.pembayaran b on b.pesanan_id = p.id
  left join public.refund r on r.pesanan_id = p.id
  left join public.profil pl on pl.id = p.pelanggan_id
  left join public.profil pt on pt.id = p.petugas_id
  where (p.status <> 'menunggu_bayar' or p.ditahan_sampai > now())
    and coalesce((s.mulai at time zone 'Asia/Jakarta')::date, t.masuk) <= p_sampai and coalesce((s.mulai at time zone 'Asia/Jakarta')::date, t.pulang) >= p_dari
  order by coalesce(s.mulai, t.masuk::timestamp at time zone 'Asia/Jakarta'), p.id;
end $$;

-- Pawtner yang membatalkan: uangnya selalu balik penuh, dan pelanggan membaca alasannya.
-- Yang sudah batal tanpa uang balik (misalnya salah ditandai tidak datang) juga bisa, asal pernah dibayar.
create function public.admin_batalkan(p_pesanan uuid, p_alasan text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_status text; v_jumlah int; v_alasan text := trim(coalesce(p_alasan, ''));
begin
  perform public.pastikan_admin();
  if length(v_alasan) not between 5 and 300 then raise exception 'ALASAN_KURANG'; end if;
  select status into v_status from public.pesanan where id = p_pesanan for update;
  select jumlah into v_jumlah from public.pembayaran where pesanan_id = p_pesanan and status = 'lunas' for update;
  if v_status is null or v_status = 'selesai'
    or (v_status = 'batal' and (v_jumlah is null or exists (select 1 from public.refund where pesanan_id = p_pesanan))) then
    raise exception 'TIDAK_BISA_BATAL';
  end if;
  update public.pesanan set status = 'batal' where id = p_pesanan and status <> 'batal';
  if v_jumlah is not null then
    insert into public.refund (pesanan_id, jumlah, persen, alasan) values (p_pesanan, v_jumlah, 100, 'Dibatalkan Pawtner: ' || v_alasan);
  end if;
  insert into public.kabar (pesanan_id, petugas_id, nama_petugas, isi)
    values (p_pesanan, auth.uid(), (select nama from public.profil where id = auth.uid()),
      case v_status when 'batal' then 'Uangmu kami balikin penuh. ' else 'Maaf, pesanannya terpaksa kami batalin. ' end || v_alasan);
end $$;

create function public.admin_pilih_petugas(p_pesanan uuid, p_petugas uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pastikan_admin();
  if p_petugas is not null and not exists (select 1 from public.profil where id = p_petugas and peran in ('petugas', 'admin')) then raise exception 'AKUN_TIDAK_ADA'; end if;
  update public.pesanan set petugas_id = p_petugas where id = p_pesanan and status in ('dikonfirmasi', 'berjalan');
  if not found then raise exception 'TUGAS_BELUM_BISA'; end if;
end $$;

-- ---------- Uang ----------
create function public.admin_refund() returns table (
  pesanan_id uuid, jumlah int, persen int, alasan text, status text, tujuan text, dibuat_pada timestamptz, selesai_pada timestamptz, nama_hewan text, nama_pemilik text, telepon text
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.pastikan_admin();
  return query
  select r.pesanan_id, r.jumlah, r.persen, r.alasan, r.status, r.tujuan, r.dibuat_pada, r.selesai_pada, coalesce(g.nama_hewan, t.nama_hewan), pl.nama, pl.telepon
  from public.refund r join public.pesanan p on p.id = r.pesanan_id
  left join public.pesanan_grooming g on g.pesanan_id = p.id left join public.pesanan_penitipan t on t.pesanan_id = p.id
  left join public.profil pl on pl.id = p.pelanggan_id
  order by r.status = 'selesai', case when r.status = 'selesai' then null else r.dibuat_pada end, r.selesai_pada desc limit 200;
end $$;

-- p_tujuan: ke mana uangnya benar-benar dikirim. p_lihat: isian pelanggan yang terakhir dilihat admin.
-- Kalau pelanggan keburu menggantinya, tidak ditutup diam-diam.
create function public.admin_selesai_refund(p_pesanan uuid, p_tujuan text, p_lihat text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_refund public.refund; v_tujuan text := trim(coalesce(p_tujuan, ''));
begin
  perform public.pastikan_admin();
  select * into v_refund from public.refund where pesanan_id = p_pesanan for update;
  if not found then raise exception 'REFUND_TIDAK_ADA'; end if;
  if v_refund.status = 'selesai' then return; end if;
  if v_refund.tujuan is distinct from p_lihat then raise exception 'TUJUAN_BERUBAH'; end if;
  if length(v_tujuan) not between 8 and 200 then raise exception 'TUJUAN_KURANG'; end if;
  update public.refund set tujuan = v_tujuan, status = 'selesai', selesai_pada = now() where id = v_refund.id;
end $$;

-- Uang masuk dihitung di bulan dibayar, uang balik di bulan dibatalkan. Bulannya menurut WIB.
create function public.admin_laporan(p_bulan date) returns table (jenis text, pesanan int, masuk int, balik int) language plpgsql stable security definer set search_path = '' as $$
declare
  v_dari timestamptz := date_trunc('month', p_bulan::timestamp) at time zone 'Asia/Jakarta';
  v_sampai timestamptz := (date_trunc('month', p_bulan::timestamp) + interval '1 month') at time zone 'Asia/Jakarta';
begin
  perform public.pastikan_admin();
  return query select j.jenis,
    (select count(*)::int from public.pembayaran b join public.pesanan p on p.id = b.pesanan_id where p.jenis = j.jenis and b.status = 'lunas' and b.dibayar_pada >= v_dari and b.dibayar_pada < v_sampai),
    (select coalesce(sum(b.jumlah), 0)::int from public.pembayaran b join public.pesanan p on p.id = b.pesanan_id where p.jenis = j.jenis and b.status = 'lunas' and b.dibayar_pada >= v_dari and b.dibayar_pada < v_sampai),
    (select coalesce(sum(r.jumlah), 0)::int from public.refund r join public.pesanan p on p.id = r.pesanan_id where p.jenis = j.jenis and r.dibuat_pada >= v_dari and r.dibuat_pada < v_sampai)
  from (values ('grooming'), ('penitipan')) j(jenis);
end $$;

-- ---------- Vaksin ----------
create function public.admin_vaksin() returns table (
  id uuid, jenis text, diberikan_pada date, berlaku_sampai date, bukti_path text, nama_hewan text, nama_pemilik text, telepon text, nginep_mulai date
) language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.pastikan_admin();
  return query
  select v.id, v.jenis, v.diberikan_pada, v.berlaku_sampai, v.bukti_path, h.nama, pl.nama, pl.telepon, n.masuk
  from public.vaksin v join public.hewan h on h.id = v.hewan_id and h.diarsipkan_pada is null
  left join public.profil pl on pl.id = h.pemilik_id
  left join lateral (select min(t.masuk) masuk from public.pesanan_penitipan t join public.pesanan p on p.id = t.pesanan_id where t.hewan_id = h.id and p.status = 'dikonfirmasi') n on true
  where v.status = 'menunggu' order by n.masuk nulls last, v.dibuat_pada, v.id;
end $$;
create function public.admin_nilai_vaksin(p_vaksin uuid, p_status text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pastikan_admin();
  update public.vaksin set status = p_status where id = p_vaksin;
end $$;
create policy "buku vaksin: admin melihat" on storage.objects for select to authenticated using (bucket_id = 'vaksin' and (select public.peran_saya()) = 'admin');

-- ---------- Petugas ----------
create function public.admin_petugas() returns table (id uuid, nama text, email text, peran text) language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.pastikan_admin();
  return query select pr.id, pr.nama, a.email::text, pr.peran from public.profil pr join auth.users a on a.id = pr.id where pr.peran <> 'pelanggan' order by pr.nama;
end $$;
create function public.admin_atur_peran(p_email text, p_peran text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform public.pastikan_admin();
  select a.id into v_id from auth.users a where lower(a.email) = lower(trim(p_email));
  if not found then raise exception 'AKUN_TIDAK_ADA'; end if;
  if v_id = auth.uid() then raise exception 'PERAN_SENDIRI'; end if; -- supaya tidak ada toko tanpa admin
  update public.profil set peran = p_peran where id = v_id;
  -- Yang dicopot tidak mungkin datang. Tugasnya muncul lagi di "belum ada yang pegang".
  if p_peran = 'pelanggan' then update public.pesanan set petugas_id = null where petugas_id = v_id and status = 'dikonfirmasi'; end if;
end $$;

revoke execute on function public.admin_pesanan(date, date), public.admin_batalkan(uuid, text), public.admin_pilih_petugas(uuid, uuid), public.admin_refund(), public.admin_selesai_refund(uuid, text, text),
  public.admin_laporan(date), public.admin_vaksin(), public.admin_nilai_vaksin(uuid, text), public.admin_petugas(), public.admin_atur_peran(text, text) from public, anon;
grant execute on function public.admin_pesanan(date, date), public.admin_batalkan(uuid, text), public.admin_pilih_petugas(uuid, uuid), public.admin_refund(), public.admin_selesai_refund(uuid, text, text),
  public.admin_laporan(date), public.admin_vaksin(), public.admin_nilai_vaksin(uuid, text), public.admin_petugas(), public.admin_atur_peran(text, text) to authenticated;

-- ---------- Katalog ----------
grant update (nama, alamat) on public.lokasi to authenticated;
grant insert (lokasi_id, nama, isi, jenis, berat_min, berat_max, cukur, harga, durasi_menit), update (nama, isi, harga, durasi_menit, aktif) on public.paket_grooming to authenticated;
grant insert (lokasi_id, nama, isi, jenis, harga_malam, jumlah), update (nama, isi, harga_malam, jumlah, aktif) on public.tipe_kamar to authenticated;
grant update (persen) on public.aturan_refund to authenticated;
create policy "lokasi: admin mengubah" on public.lokasi for update to authenticated using ((select public.peran_saya()) = 'admin');
create policy "paket: admin melihat semua" on public.paket_grooming for select to authenticated using ((select public.peran_saya()) = 'admin');
create policy "paket: admin menambah" on public.paket_grooming for insert to authenticated with check ((select public.peran_saya()) = 'admin');
create policy "paket: admin mengubah" on public.paket_grooming for update to authenticated using ((select public.peran_saya()) = 'admin');
create policy "kamar: admin melihat semua" on public.tipe_kamar for select to authenticated using ((select public.peran_saya()) = 'admin');
create policy "kamar: admin menambah" on public.tipe_kamar for insert to authenticated with check ((select public.peran_saya()) = 'admin');
create policy "kamar: admin mengubah" on public.tipe_kamar for update to authenticated using ((select public.peran_saya()) = 'admin');
create policy "aturan refund: admin mengubah" on public.aturan_refund for update to authenticated using ((select public.peran_saya()) = 'admin');

-- ---------- Jam grooming ----------
-- Pola mingguan. Slotnya dibuat sendiri 90 hari ke depan oleh perbarui_slot(), tiap ada perubahan dan tiap malam (supabase/jadwal.sql).
create table public.jam_grooming (
  lokasi_id uuid not null references public.lokasi on delete cascade,
  hari int not null check (hari between 0 and 6), -- 0 = Minggu
  jam time not null,
  kapasitas int not null check (kapasitas between 1 and 50),
  primary key (lokasi_id, hari, jam)
);
create table public.libur (tanggal date primary key, ket text check (length(ket) <= 100));
alter table public.jam_grooming enable row level security;
alter table public.libur enable row level security;
revoke all on public.jam_grooming, public.libur from anon, authenticated;
grant select, insert, delete, update (kapasitas) on public.jam_grooming to authenticated;
grant select, insert, delete on public.libur to authenticated;
create policy "jam grooming: admin" on public.jam_grooming for all to authenticated using ((select public.peran_saya()) = 'admin') with check ((select public.peran_saya()) = 'admin');
create policy "libur: admin" on public.libur for all to authenticated using ((select public.peran_saya()) = 'admin') with check ((select public.peran_saya()) = 'admin');

-- Pola awal diambil dari slot yang sudah ada, jadi tidak ada jam yang tiba-tiba hilang.
insert into public.jam_grooming (lokasi_id, hari, jam, kapasitas)
select s.lokasi_id, extract(dow from s.mulai at time zone 'Asia/Jakarta')::int, (s.mulai at time zone 'Asia/Jakarta')::time, max(s.kapasitas)
from public.slot_grooming s where s.mulai > now() and s.kapasitas > 0 group by 1, 2, 3;

-- Slot tidak pernah dihapus, karena bisa sudah dipesan. Yang tidak dipakai lagi kapasitasnya 0.
create function public.perbarui_slot() returns void language plpgsql security definer set search_path = '' as $$
declare
  v_hari date := (now() at time zone 'Asia/Jakarta')::date;
begin
  insert into public.slot_grooming (lokasi_id, mulai, kapasitas)
  select j.lokasi_id, (h::date + j.jam) at time zone 'Asia/Jakarta', j.kapasitas
  from public.jam_grooming j join generate_series(v_hari, v_hari + 90, interval '1 day') h on extract(dow from h) = j.hari
  where (h::date + j.jam) at time zone 'Asia/Jakarta' > now() and not exists (select 1 from public.libur l where l.tanggal = h::date)
  order by 2
  on conflict (lokasi_id, mulai) do update set kapasitas = excluded.kapasitas where slot_grooming.kapasitas <> excluded.kapasitas;
  update public.slot_grooming s set kapasitas = 0
  where s.mulai > now() and s.kapasitas > 0 and (
    exists (select 1 from public.libur l where l.tanggal = (s.mulai at time zone 'Asia/Jakarta')::date)
    or not exists (select 1 from public.jam_grooming j where j.lokasi_id = s.lokasi_id
      and j.hari = extract(dow from s.mulai at time zone 'Asia/Jakarta') and j.jam = (s.mulai at time zone 'Asia/Jakarta')::time));
end $$;
-- Jam tutup dan hari libur tidak ditampilkan, supaya tidak terlihat "penuh".
create or replace function public.ketersediaan_slot(p_lokasi uuid, p_dari date, p_sampai date)
returns table (slot_id uuid, mulai timestamptz, sisa int) language sql stable security definer set search_path = '' as $$
  select s.id, s.mulai, s.kapasitas - count(pg.pesanan_id)::int
  from public.slot_grooming s
  left join (public.pesanan_grooming pg join public.pesanan p on p.id = pg.pesanan_id and public.pesanan_aktif(p)) on pg.slot_id = s.id
  where s.lokasi_id = p_lokasi and s.kapasitas > 0
    and s.mulai >= p_dari::timestamp at time zone 'Asia/Jakarta'
    and s.mulai < (least(p_sampai, p_dari + 92) + 1)::timestamp at time zone 'Asia/Jakarta'
  group by s.id order by s.mulai $$;

revoke execute on function public.perbarui_slot() from public, anon, authenticated;
create function public.pola_berubah() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.perbarui_slot();
  return null;
end $$;
revoke execute on function public.pola_berubah() from public, anon, authenticated;
create trigger pola_jam_berubah after insert or update or delete on public.jam_grooming for each statement execute function public.pola_berubah();
create trigger libur_berubah after insert or update or delete on public.libur for each statement execute function public.pola_berubah();
