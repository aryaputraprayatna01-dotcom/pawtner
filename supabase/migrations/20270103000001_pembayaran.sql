-- Satu pesanan punya paling banyak satu tagihan, jadi tidak mungkin terbayar dua kali.
create table public.pembayaran (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null unique references public.pesanan on delete cascade,
  order_id text not null unique,
  jumlah int not null check (jumlah > 0),
  status text not null default 'menunggu' check (status in ('menunggu', 'lunas', 'gagal')),
  metode text,
  transaksi_id text,
  halaman text,
  dibayar_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

-- manual: penyedia bayar menolak, jadi pemilik yang mentransfer.
create table public.refund (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null unique references public.pesanan on delete cascade,
  jumlah int not null check (jumlah > 0),
  persen int not null check (persen between 1 and 100),
  alasan text not null,
  status text not null default 'menunggu' check (status in ('menunggu', 'selesai', 'manual')),
  dibuat_pada timestamptz not null default now(),
  selesai_pada timestamptz
);

alter table public.pembayaran enable row level security;
alter table public.refund enable row level security;
revoke all on public.pembayaran, public.refund from anon, authenticated;
grant select (id, pesanan_id, order_id, jumlah, status, metode, dibayar_pada, dibuat_pada) on public.pembayaran to authenticated;
grant select on public.refund to authenticated;
create policy "pembayaran: lihat milik sendiri" on public.pembayaran for select to authenticated
  using (exists (select 1 from public.pesanan p where p.id = pesanan_id and p.pelanggan_id = (select auth.uid())));
create policy "refund: lihat milik sendiri" on public.refund for select to authenticated
  using (exists (select 1 from public.pesanan p where p.id = pesanan_id and p.pelanggan_id = (select auth.uid())));

create function public.mulai_bayar(p_pesanan uuid)
returns table (order_id text, jumlah int, detik int, halaman text) language plpgsql security definer set search_path = '' as $$
declare
  v_pesanan public.pesanan; v_id uuid := gen_random_uuid(); v_detik int;
begin
  select * into v_pesanan from public.pesanan p where p.id = p_pesanan and p.pelanggan_id = auth.uid() for update;
  if not found then raise exception 'ORDER_TIDAK_ADA'; end if;
  if v_pesanan.status in ('dikonfirmasi', 'berjalan', 'selesai') then raise exception 'SUDAH_DIBAYAR'; end if;
  v_detik := floor(extract(epoch from v_pesanan.ditahan_sampai - now()));
  -- Di bawah semenit, pelanggan tidak akan sempat membayar.
  if v_pesanan.status = 'batal' or v_detik < 60 then raise exception 'TAHANAN_HABIS'; end if;
  insert into public.pembayaran (id, pesanan_id, order_id, jumlah) values (v_id, p_pesanan, 'PWT-' || v_id, v_pesanan.total)
    on conflict (pesanan_id) do nothing;
  return query select b.order_id, b.jumlah, v_detik, b.halaman from public.pembayaran b where b.pesanan_id = p_pesanan;
end $$;
revoke execute on function public.mulai_bayar(uuid) from public, anon;
grant execute on function public.mulai_bayar(uuid) to authenticated;

create function public.simpan_halaman_bayar(p_order text, p_halaman text) returns void language sql security definer set search_path = '' as $$
  update public.pembayaran set halaman = p_halaman where order_id = p_order and halaman is null $$;
revoke execute on function public.simpan_halaman_bayar(text, text) from public, anon, authenticated;
grant execute on function public.simpan_halaman_bayar(text, text) to service_role;

-- Dipanggil setelah baris kamarnya dikunci. Pesanan p_kecuali tidak dihitung.
create function public.kamar_cukup(p_tipe uuid, p_masuk date, p_pulang date, p_kecuali uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (
    select 1 from public.tipe_kamar t cross join generate_series(p_masuk, p_pulang - 1, interval '1 day') m
    where t.id = p_tipe and t.jumlah <= (
      select count(*) from public.pesanan_penitipan d join public.pesanan p on p.id = d.pesanan_id
      where d.tipe_kamar_id = t.id and p.id <> p_kecuali and public.pesanan_aktif(p) and m::date >= d.masuk and m::date < d.pulang)) $$;
create function public.slot_cukup(p_slot uuid, p_kecuali uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select s.kapasitas > (select count(*) from public.pesanan_grooming d join public.pesanan p on p.id = d.pesanan_id
    where d.slot_id = s.id and p.id <> p_kecuali and public.pesanan_aktif(p))
  from public.slot_grooming s where s.id = p_slot $$;
revoke execute on function public.kamar_cukup(uuid, date, date, uuid), public.slot_cukup(uuid, uuid) from public, anon, authenticated;

-- Satu-satunya jalan pesanan jadi lunas. Uang yang telat masuk: jadi kalau tempatnya masih ada, kalau tidak dikembalikan penuh.
create function public.terapkan_pembayaran(p_order text, p_hasil text, p_jumlah int, p_metode text, p_transaksi text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_bayar public.pembayaran; v_pesanan public.pesanan; v_hewan public.hewan; v_ada boolean;
  v_mandi public.pesanan_grooming; v_nginep public.pesanan_penitipan;
begin
  if p_hasil is null or p_hasil not in ('lunas', 'gagal') then raise exception 'HASIL_TIDAK_DIKENAL'; end if;
  select * into v_bayar from public.pembayaran where order_id = p_order;
  if not found then raise exception 'ORDER_TIDAK_ADA'; end if;

  select * into v_mandi from public.pesanan_grooming where pesanan_id = v_bayar.pesanan_id;
  select * into v_nginep from public.pesanan_penitipan where pesanan_id = v_bayar.pesanan_id;
  select * into v_hewan from public.hewan where id = coalesce(v_mandi.hewan_id, v_nginep.hewan_id) for update;
  perform 1 from public.tipe_kamar where id = v_nginep.tipe_kamar_id for update;
  perform 1 from public.slot_grooming where id = v_mandi.slot_id for update;
  select * into v_pesanan from public.pesanan where id = v_bayar.pesanan_id for update;
  select * into v_bayar from public.pembayaran where id = v_bayar.id for update;

  if v_bayar.status = 'lunas' then return 'diabaikan'; end if;
  if p_hasil = 'gagal' then
    update public.pembayaran set status = 'gagal' where id = v_bayar.id;
    return 'diabaikan';
  end if;
  if p_jumlah is distinct from v_bayar.jumlah then raise exception 'JUMLAH_BEDA'; end if;
  update public.pembayaran set status = 'lunas', metode = p_metode, transaksi_id = p_transaksi, dibayar_pada = now() where id = v_bayar.id;

  if v_pesanan.status = 'batal' then v_ada := false;
  elsif v_pesanan.status <> 'menunggu_bayar' or v_pesanan.ditahan_sampai > now() then v_ada := true;
  elsif v_hewan.id is null or v_hewan.diarsipkan_pada is not null then v_ada := false;
  elsif v_pesanan.jenis = 'grooming' then
    v_ada := public.slot_cukup(v_mandi.slot_id, v_pesanan.id)
      and exists (select 1 from public.slot_grooming where id = v_mandi.slot_id and mulai > now())
      and not exists (select 1 from public.pesanan_grooming d join public.pesanan p on p.id = d.pesanan_id
        where d.hewan_id = v_hewan.id and d.slot_id = v_mandi.slot_id and p.id <> v_pesanan.id and public.pesanan_aktif(p));
  else
    v_ada := v_nginep.masuk >= (now() at time zone 'Asia/Jakarta')::date
      and public.kamar_cukup(v_nginep.tipe_kamar_id, v_nginep.masuk, v_nginep.pulang, v_pesanan.id)
      and not exists (select 1 from public.pesanan_penitipan d join public.pesanan p on p.id = d.pesanan_id
        where d.hewan_id = v_hewan.id and d.masuk < v_nginep.pulang and d.pulang > v_nginep.masuk and p.id <> v_pesanan.id and public.pesanan_aktif(p));
  end if;

  if v_ada then
    update public.pesanan set status = 'dikonfirmasi' where id = v_pesanan.id and status = 'menunggu_bayar';
    return 'dikonfirmasi';
  end if;
  update public.pesanan set status = 'batal' where id = v_pesanan.id and status <> 'batal';
  insert into public.refund (pesanan_id, jumlah, persen, alasan) values (v_pesanan.id, v_bayar.jumlah, 100, 'Uang masuk setelah tempatnya dilepas');
  return 'direfund';
end $$;
revoke execute on function public.terapkan_pembayaran(text, text, int, text, text) from public, anon, authenticated;
grant execute on function public.terapkan_pembayaran(text, text, int, text, text) to service_role;

-- Dipakai Edge Function untuk memastikan pesanan ini memang milik yang meminta.
create function public.tagihan_saya(p_pesanan uuid) returns table (order_id text, status text) language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.pesanan where id = p_pesanan and pelanggan_id = auth.uid()) then raise exception 'ORDER_TIDAK_ADA'; end if;
  return query select b.order_id, b.status from public.pembayaran b where b.pesanan_id = p_pesanan;
end $$;
revoke execute on function public.tagihan_saya(uuid) from public, anon;
grant execute on function public.tagihan_saya(uuid) to authenticated;

-- Dicari lewat pesanan atau lewat nomor tagihan. order_id kosong kalau pesanannya lunas tanpa Midtrans.
create function public.data_refund(p_pesanan uuid, p_order text)
returns table (id uuid, pesanan_id uuid, order_id text, jumlah int, alasan text, status text) language sql stable security definer set search_path = '' as $$
  select r.id, r.pesanan_id, b.order_id, r.jumlah, r.alasan, r.status from public.refund r
  left join public.pembayaran b on b.pesanan_id = r.pesanan_id and b.status = 'lunas'
  where r.pesanan_id = p_pesanan or b.order_id = p_order $$;
revoke execute on function public.data_refund(uuid, text) from public, anon, authenticated;
grant execute on function public.data_refund(uuid, text) to service_role;
