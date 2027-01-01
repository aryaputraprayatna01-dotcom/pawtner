-- Katalog diisi admin. Pelanggan hanya membaca.
create table public.lokasi (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  alamat text not null,
  aktif boolean not null default true
);

create table public.paket_grooming (
  id uuid primary key default gen_random_uuid(),
  lokasi_id uuid not null references public.lokasi,
  nama text not null,
  isi text not null,
  jenis text not null check (jenis in ('kucing', 'anjing')),
  berat_min numeric(4, 1) not null,
  berat_max numeric(4, 1) not null check (berat_max > berat_min), -- batas atas tidak termasuk
  cukur boolean not null default false,
  harga int not null check (harga > 0),
  durasi_menit int not null check (durasi_menit > 0),
  aktif boolean not null default true
);

create table public.slot_grooming (
  id uuid primary key default gen_random_uuid(),
  lokasi_id uuid not null references public.lokasi,
  mulai timestamptz not null,
  kapasitas int not null check (kapasitas >= 0),
  unique (lokasi_id, mulai)
);

create table public.tipe_kamar (
  id uuid primary key default gen_random_uuid(),
  lokasi_id uuid not null references public.lokasi,
  nama text not null,
  isi text not null,
  jenis text not null check (jenis in ('kucing', 'anjing')),
  harga_malam int not null check (harga_malam > 0),
  jumlah int not null check (jumlah >= 0),
  foto text,
  aktif boolean not null default true
);

alter table public.lokasi enable row level security;
alter table public.paket_grooming enable row level security;
alter table public.slot_grooming enable row level security;
alter table public.tipe_kamar enable row level security;

revoke all on public.lokasi, public.paket_grooming, public.slot_grooming, public.tipe_kamar from anon, authenticated;
grant select on public.lokasi, public.paket_grooming, public.slot_grooming, public.tipe_kamar to authenticated;

create policy "lokasi: lihat yang aktif" on public.lokasi for select to authenticated using (aktif);
create policy "paket: lihat yang aktif" on public.paket_grooming for select to authenticated using (aktif);
create policy "slot: lihat semua" on public.slot_grooming for select to authenticated using (true);
create policy "kamar: lihat yang aktif" on public.tipe_kamar for select to authenticated using (aktif);

-- Paket yang cocok dengan jenis, berat, dan bulu anabul. Bulu tebal tidak ditawari cukur (lihat acuan/SUMBER.md).
create function public.daftar_paket(p_hewan uuid) returns setof public.paket_grooming
language sql stable security invoker set search_path = '' as $$
  select pg.* from public.paket_grooming pg join public.hewan h on h.id = p_hewan
  where pg.aktif and pg.jenis = h.jenis and h.berat_kg >= pg.berat_min and h.berat_kg < pg.berat_max
    and not (pg.cukur and h.bulu_tebal)
  order by pg.harga
$$;
revoke execute on function public.daftar_paket(uuid) from public, anon;
grant execute on function public.daftar_paket(uuid) to authenticated;
