create table public.pesanan (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid references auth.users on delete set null,
  lokasi_id uuid not null references public.lokasi,
  jenis text not null check (jenis in ('grooming', 'penitipan')),
  status text not null default 'menunggu_bayar' check (status in ('menunggu_bayar', 'dikonfirmasi', 'berjalan', 'selesai', 'batal')),
  total int not null check (total > 0),
  ditahan_sampai timestamptz not null,
  dibuat_pada timestamptz not null default now()
);
create index pesanan_pelanggan_idx on public.pesanan (pelanggan_id);

-- Nama anabul, paket, dan kamar disalin, supaya riwayat tetap terbaca setelah datanya berubah atau dihapus.
create table public.pesanan_grooming (
  pesanan_id uuid primary key references public.pesanan on delete cascade,
  hewan_id uuid references public.hewan on delete set null,
  nama_hewan text not null,
  paket_id uuid not null references public.paket_grooming,
  nama_paket text not null,
  slot_id uuid not null references public.slot_grooming,
  catatan text check (length(catatan) <= 500)
);
create index pesanan_grooming_slot_idx on public.pesanan_grooming (slot_id);
create index pesanan_grooming_hewan_idx on public.pesanan_grooming (hewan_id);

create table public.pesanan_penitipan (
  pesanan_id uuid primary key references public.pesanan on delete cascade,
  hewan_id uuid references public.hewan on delete set null,
  nama_hewan text not null,
  tipe_kamar_id uuid not null references public.tipe_kamar,
  nama_kamar text not null,
  masuk date not null,
  pulang date not null check (pulang > masuk),
  catatan text check (length(catatan) <= 500)
);
create index pesanan_penitipan_kamar_idx on public.pesanan_penitipan (tipe_kamar_id, masuk, pulang);
create index pesanan_penitipan_hewan_idx on public.pesanan_penitipan (hewan_id);

create table public.riwayat_status (
  id bigint primary key generated always as identity,
  pesanan_id uuid not null references public.pesanan on delete cascade,
  status text not null,
  oleh uuid,
  pada timestamptz not null default now()
);
create index riwayat_status_pesanan_idx on public.riwayat_status (pesanan_id);

alter table public.pesanan enable row level security;
alter table public.pesanan_grooming enable row level security;
alter table public.pesanan_penitipan enable row level security;
alter table public.riwayat_status enable row level security;

-- Pelanggan hanya membaca. Menulis selalu lewat fungsi di bawah.
revoke all on public.pesanan, public.pesanan_grooming, public.pesanan_penitipan, public.riwayat_status from anon, authenticated;
grant select on public.pesanan, public.pesanan_grooming, public.pesanan_penitipan, public.riwayat_status to authenticated;

create policy "pesanan: lihat milik sendiri" on public.pesanan for select to authenticated using (pelanggan_id = (select auth.uid()));
create policy "pesanan grooming: lihat milik sendiri" on public.pesanan_grooming for select to authenticated
  using (exists (select 1 from public.pesanan p where p.id = pesanan_id and p.pelanggan_id = (select auth.uid())));
create policy "pesanan penitipan: lihat milik sendiri" on public.pesanan_penitipan for select to authenticated
  using (exists (select 1 from public.pesanan p where p.id = pesanan_id and p.pelanggan_id = (select auth.uid())));
create policy "riwayat: lihat milik sendiri" on public.riwayat_status for select to authenticated
  using (exists (select 1 from public.pesanan p where p.id = pesanan_id and p.pelanggan_id = (select auth.uid())));

create function public.catat_status() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.riwayat_status (pesanan_id, status, oleh) values (new.id, new.status, auth.uid());
  end if;
  return new;
end $$;
revoke execute on function public.catat_status() from public, anon, authenticated;
create trigger catat_status_pesanan after insert or update of status on public.pesanan for each row execute function public.catat_status();

-- Memakai tempat: semua kecuali yang batal dan yang tahanannya habis. Tidak perlu tugas pembersih terjadwal.
create function public.pesanan_aktif(p public.pesanan) returns boolean language sql stable set search_path = '' as $$
  select p.status <> 'batal' and (p.status <> 'menunggu_bayar' or p.ditahan_sampai > now()) $$;
revoke execute on function public.pesanan_aktif(public.pesanan) from public, anon;

create function public.ketersediaan_kamar(p_tipe uuid, p_dari date, p_sampai date)
returns table (tanggal date, sisa int) language sql stable security definer set search_path = '' as $$
  select m::date, t.jumlah - count(pp.pesanan_id)::int
  from public.tipe_kamar t
  cross join generate_series(p_dari, least(p_sampai, p_dari + 92) - 1, interval '1 day') m
  left join (public.pesanan_penitipan pp join public.pesanan p on p.id = pp.pesanan_id and public.pesanan_aktif(p))
    on pp.tipe_kamar_id = t.id and m::date >= pp.masuk and m::date < pp.pulang
  where t.id = p_tipe group by m, t.jumlah order by m $$;
revoke execute on function public.ketersediaan_kamar(uuid, date, date) from public, anon;
grant execute on function public.ketersediaan_kamar(uuid, date, date) to authenticated;

create function public.ketersediaan_slot(p_lokasi uuid, p_dari date, p_sampai date)
returns table (slot_id uuid, mulai timestamptz, sisa int) language sql stable security definer set search_path = '' as $$
  select s.id, s.mulai, s.kapasitas - count(pg.pesanan_id)::int
  from public.slot_grooming s
  left join (public.pesanan_grooming pg join public.pesanan p on p.id = pg.pesanan_id and public.pesanan_aktif(p)) on pg.slot_id = s.id
  where s.lokasi_id = p_lokasi
    and s.mulai >= p_dari::timestamp at time zone 'Asia/Jakarta'
    and s.mulai < (least(p_sampai, p_dari + 92) + 1)::timestamp at time zone 'Asia/Jakarta'
  group by s.id order by s.mulai $$;
revoke execute on function public.ketersediaan_slot(uuid, date, date) from public, anon;
grant execute on function public.ketersediaan_slot(uuid, date, date) to authenticated;

-- Paling banyak 3 tahanan belum dibayar per akun, supaya satu orang tidak bisa mengunci semua kamar gratis.
-- Baris profil sudah dikunci pemanggilnya, jadi panggilan serentak dari akun yang sama antre.
create function public.pastikan_kuota_tahan() returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.pesanan p where p.pelanggan_id = auth.uid() and p.status = 'menunggu_bayar' and p.ditahan_sampai > now()) >= 3 then
    raise exception 'TERLALU_BANYAK_TAHAN';
  end if;
end $$;
revoke execute on function public.pastikan_kuota_tahan() from public, anon, authenticated;

create function public.buat_pesanan_penitipan(p_hewan uuid, p_tipe uuid, p_masuk date, p_pulang date, p_catatan text)
returns public.pesanan language plpgsql security definer set search_path = '' as $$
declare
  v_hari date := (now() at time zone 'Asia/Jakarta')::date;
  v_hewan public.hewan; v_kamar public.tipe_kamar; v_pesanan public.pesanan; v_lama public.pesanan_penitipan;
begin
  -- Dikunci berurutan: profil, anabul, lalu kamar. Pemesan yang berebut antre di sini. Urutannya sama di semua fungsi.
  perform 1 from public.profil where id = auth.uid() for update;
  select * into v_hewan from public.hewan where id = p_hewan and pemilik_id = auth.uid() and diarsipkan_pada is null for update;
  if not found then raise exception 'HEWAN_TIDAK_ADA'; end if;

  if p_masuk is null or p_pulang is null or p_masuk < v_hari or p_masuk > v_hari + 90 or p_pulang <= p_masuk then
    raise exception 'TANGGAL_TIDAK_BISA';
  end if;
  if p_pulang - p_masuk > 30 then raise exception 'TERLALU_LAMA'; end if;

  select * into v_kamar from public.tipe_kamar where id = p_tipe and aktif for update;
  if not found or v_kamar.jenis <> v_hewan.jenis then raise exception 'KAMAR_TIDAK_COCOK'; end if;

  select d.* into v_lama from public.pesanan_penitipan d join public.pesanan p on p.id = d.pesanan_id
    where d.hewan_id = p_hewan and public.pesanan_aktif(p) and d.masuk < p_pulang and d.pulang > p_masuk
    order by p.dibuat_pada desc limit 1;
  if found then
    select * into v_pesanan from public.pesanan where id = v_lama.pesanan_id;
    -- Ketuk dua kali, atau sinyal putus lalu dicoba lagi: kembalikan pesanan yang sama.
    if v_pesanan.status = 'menunggu_bayar' and v_lama.tipe_kamar_id = p_tipe and v_lama.masuk = p_masuk and v_lama.pulang = p_pulang then
      update public.pesanan_penitipan set catatan = coalesce(nullif(trim(p_catatan), ''), catatan) where pesanan_id = v_pesanan.id;
      return v_pesanan;
    end if;
    raise exception 'HEWAN_SUDAH_ADA_JADWAL';
  end if;

  perform public.pastikan_kuota_tahan();
  if public.vaksin_kurang(p_hewan, p_pulang) <> '{}' then raise exception 'VAKSIN_KURANG'; end if;
  if exists (select 1 from public.ketersediaan_kamar(p_tipe, p_masuk, p_pulang) where sisa < 1) then raise exception 'KAMAR_PENUH'; end if;

  insert into public.pesanan (pelanggan_id, lokasi_id, jenis, total, ditahan_sampai)
    values (auth.uid(), v_kamar.lokasi_id, 'penitipan', v_kamar.harga_malam * (p_pulang - p_masuk), now() + interval '15 minutes')
    returning * into v_pesanan;
  insert into public.pesanan_penitipan (pesanan_id, hewan_id, nama_hewan, tipe_kamar_id, nama_kamar, masuk, pulang, catatan)
    values (v_pesanan.id, p_hewan, v_hewan.nama, p_tipe, v_kamar.nama, p_masuk, p_pulang, nullif(trim(p_catatan), ''));
  return v_pesanan;
end $$;
revoke execute on function public.buat_pesanan_penitipan(uuid, uuid, date, date, text) from public, anon;
grant execute on function public.buat_pesanan_penitipan(uuid, uuid, date, date, text) to authenticated;

create function public.buat_pesanan_grooming(p_hewan uuid, p_paket uuid, p_slot uuid, p_catatan text)
returns public.pesanan language plpgsql security definer set search_path = '' as $$
declare
  v_hewan public.hewan; v_paket public.paket_grooming; v_slot public.slot_grooming; v_pesanan public.pesanan; v_lama public.pesanan_grooming;
  v_terpakai int;
begin
  perform 1 from public.profil where id = auth.uid() for update;
  select * into v_hewan from public.hewan where id = p_hewan and pemilik_id = auth.uid() and diarsipkan_pada is null for update;
  if not found then raise exception 'HEWAN_TIDAK_ADA'; end if;

  select * into v_slot from public.slot_grooming where id = p_slot for update;
  if not found or v_slot.mulai <= now() or v_slot.mulai > now() + interval '91 days' then raise exception 'TANGGAL_TIDAK_BISA'; end if;

  select * into v_paket from public.daftar_paket(p_hewan) where id = p_paket and lokasi_id = v_slot.lokasi_id;
  if not found then raise exception 'PAKET_TIDAK_COCOK'; end if;

  select d.* into v_lama from public.pesanan_grooming d join public.pesanan p on p.id = d.pesanan_id
    where d.hewan_id = p_hewan and d.slot_id = p_slot and public.pesanan_aktif(p) limit 1;
  if found then
    select * into v_pesanan from public.pesanan where id = v_lama.pesanan_id;
    if v_pesanan.status = 'menunggu_bayar' and v_lama.paket_id = p_paket then
      update public.pesanan_grooming set catatan = coalesce(nullif(trim(p_catatan), ''), catatan) where pesanan_id = v_pesanan.id;
      return v_pesanan;
    end if;
    raise exception 'HEWAN_SUDAH_ADA_JADWAL';
  end if;

  perform public.pastikan_kuota_tahan();
  select count(*) into v_terpakai from public.pesanan_grooming d join public.pesanan p on p.id = d.pesanan_id
    where d.slot_id = p_slot and public.pesanan_aktif(p);
  if v_terpakai >= v_slot.kapasitas then raise exception 'SLOT_PENUH'; end if;

  insert into public.pesanan (pelanggan_id, lokasi_id, jenis, total, ditahan_sampai)
    values (auth.uid(), v_slot.lokasi_id, 'grooming', v_paket.harga, now() + interval '15 minutes') returning * into v_pesanan;
  insert into public.pesanan_grooming (pesanan_id, hewan_id, nama_hewan, paket_id, nama_paket, slot_id, catatan)
    values (v_pesanan.id, p_hewan, v_hewan.nama, p_paket, v_paket.nama, p_slot, nullif(trim(p_catatan), ''));
  return v_pesanan;
end $$;
revoke execute on function public.buat_pesanan_grooming(uuid, uuid, uuid, text) from public, anon;
grant execute on function public.buat_pesanan_grooming(uuid, uuid, uuid, text) to authenticated;

-- Hanya untuk pesanan yang belum dibayar. Batal setelah bayar dan refund ada di Rencana 2.
create function public.batalkan_belum_bayar(p_pesanan uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.pesanan set status = 'batal' where id = p_pesanan and pelanggan_id = auth.uid() and status = 'menunggu_bayar';
  if not found then raise exception 'TIDAK_BISA_BATAL'; end if;
end $$;
revoke execute on function public.batalkan_belum_bayar(uuid) from public, anon;
grant execute on function public.batalkan_belum_bayar(uuid) to authenticated;

create function public.arsipkan_hewan(p_hewan uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.hewan where id = p_hewan and pemilik_id = auth.uid() and diarsipkan_pada is null for update;
  if not found then raise exception 'HEWAN_TIDAK_ADA'; end if;
  if exists (
    select 1 from public.pesanan p
    left join public.pesanan_grooming g on g.pesanan_id = p.id left join public.pesanan_penitipan t on t.pesanan_id = p.id
    where p_hewan in (g.hewan_id, t.hewan_id) and p.status <> 'selesai' and public.pesanan_aktif(p)
  ) then raise exception 'MASIH_ADA_PESANAN'; end if;
  update public.hewan set diarsipkan_pada = now() where id = p_hewan;
end $$;
revoke execute on function public.arsipkan_hewan(uuid) from public, anon;
grant execute on function public.arsipkan_hewan(uuid) to authenticated;

-- Profil, anabul, dan vaksin ikut terhapus. Pesanan lama tetap ada tanpa pemilik.
create function public.hapus_akun() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profil where id = auth.uid() for update;
  perform 1 from public.hewan where pemilik_id = auth.uid() order by id for update;
  if exists (select 1 from public.pesanan p where p.pelanggan_id = auth.uid() and p.status <> 'selesai' and public.pesanan_aktif(p)) then
    raise exception 'MASIH_ADA_PESANAN';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.hapus_akun() from public, anon;
grant execute on function public.hapus_akun() to authenticated;

create view public.pesanan_saya with (security_invoker = true) as
  select p.id, p.jenis, p.total, p.dibuat_pada,
    case when p.status = 'menunggu_bayar' and p.ditahan_sampai <= now() then 'kedaluwarsa' else p.status end as status_tampil,
    case when p.status = 'menunggu_bayar' then greatest(0, ceil(extract(epoch from p.ditahan_sampai - now())))::int else 0 end as sisa_detik,
    coalesce(g.hewan_id, t.hewan_id) as hewan_id,
    coalesce(g.nama_hewan, t.nama_hewan) as nama_hewan,
    coalesce(g.nama_paket, t.nama_kamar) as nama_item,
    s.mulai, t.masuk, t.pulang,
    coalesce(g.catatan, t.catatan) as catatan
  from public.pesanan p
  left join public.pesanan_grooming g on g.pesanan_id = p.id
  left join public.slot_grooming s on s.id = g.slot_id
  left join public.pesanan_penitipan t on t.pesanan_id = p.id;
revoke all on public.pesanan_saya from anon, authenticated;
grant select on public.pesanan_saya to authenticated;
