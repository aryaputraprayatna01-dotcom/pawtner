create table public.profil (
  id uuid primary key references auth.users on delete cascade,
  nama text not null,
  telepon text,
  peran text not null default 'pelanggan' check (peran in ('pelanggan', 'petugas', 'admin')),
  dibuat_pada timestamptz not null default now()
);

create table public.hewan (
  id uuid primary key default gen_random_uuid(),
  pemilik_id uuid not null references auth.users on delete cascade,
  nama text not null check (length(trim(nama)) between 1 and 40),
  jenis text not null check (jenis in ('kucing', 'anjing')),
  ras text not null,
  kelamin text not null check (kelamin in ('jantan', 'betina')),
  lahir date not null,
  berat_kg numeric(4, 1) not null check (berat_kg > 0 and berat_kg < 100),
  bulu_tebal boolean not null default false,
  alergi text,
  catatan text,
  foto_path text,
  kontak_darurat text,
  dokter text,
  izin_darurat text,
  diarsipkan_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);
create index hewan_pemilik_idx on public.hewan (pemilik_id);

create table public.vaksin (
  id uuid primary key default gen_random_uuid(),
  hewan_id uuid not null references public.hewan on delete cascade,
  jenis text not null check (jenis in ('flu_kucing', 'panleu', 'rabies', 'distemper_parvo', 'lepto')),
  diberikan_pada date not null,
  berlaku_sampai date not null check (berlaku_sampai > diberikan_pada),
  bukti_path text,
  status text not null default 'menunggu' check (status in ('menunggu', 'terverifikasi', 'ditolak')),
  dibuat_pada timestamptz not null default now()
);
create index vaksin_hewan_idx on public.vaksin (hewan_id);

alter table public.profil enable row level security;
alter table public.hewan enable row level security;
alter table public.vaksin enable row level security;

-- Supabase lama membuka semua hak secara bawaan, jadi dicabut dulu baru dibuka seperlunya.
revoke all on public.profil, public.hewan, public.vaksin from anon, authenticated;
grant select, update (nama, telepon) on public.profil to authenticated;
-- hewan tidak punya hak delete: diarsipkan lewat fungsi, supaya riwayat pesanan tetap utuh.
grant select on public.hewan to authenticated;
grant insert (pemilik_id, nama, jenis, ras, kelamin, lahir, berat_kg, bulu_tebal, alergi, catatan, foto_path, kontak_darurat, dokter, izin_darurat),
  update (nama, jenis, ras, kelamin, lahir, berat_kg, bulu_tebal, alergi, catatan, foto_path, kontak_darurat, dokter, izin_darurat)
  on public.hewan to authenticated;
-- status vaksin hanya diubah admin.
grant select, delete, insert (hewan_id, jenis, diberikan_pada, berlaku_sampai, bukti_path) on public.vaksin to authenticated;

create policy "profil: lihat milik sendiri" on public.profil for select to authenticated using (id = (select auth.uid()));
create policy "profil: ubah milik sendiri" on public.profil for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "hewan: lihat milik sendiri" on public.hewan for select to authenticated using (pemilik_id = (select auth.uid()));
create policy "hewan: tambah milik sendiri" on public.hewan for insert to authenticated with check (pemilik_id = (select auth.uid()));
create policy "hewan: ubah milik sendiri" on public.hewan for update to authenticated
  using (pemilik_id = (select auth.uid())) with check (pemilik_id = (select auth.uid()));

create policy "vaksin: lihat milik sendiri" on public.vaksin for select to authenticated
  using (exists (select 1 from public.hewan h where h.id = hewan_id and h.pemilik_id = (select auth.uid())));
create policy "vaksin: tambah milik sendiri" on public.vaksin for insert to authenticated
  with check (exists (select 1 from public.hewan h where h.id = hewan_id and h.pemilik_id = (select auth.uid())));
create policy "vaksin: hapus milik sendiri" on public.vaksin for delete to authenticated
  using (exists (select 1 from public.hewan h where h.id = hewan_id and h.pemilik_id = (select auth.uid())));

create function public.buat_profil() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profil (id, nama) values (new.id, coalesce(nullif(trim(new.raw_user_meta_data ->> 'nama'), ''), 'Kamu'));
  return new;
end $$;
revoke execute on function public.buat_profil() from public, anon, authenticated;
create trigger buat_profil_saat_daftar after insert on auth.users for each row execute function public.buat_profil();

-- Vaksin wajib buat nginep yang belum ada, ditolak, atau habis sebelum p_sampai.
create function public.vaksin_kurang(p_hewan uuid, p_sampai date) returns text[]
language sql stable security invoker set search_path = '' as $$
  select coalesce(array_agg(w.jenis order by w.jenis), '{}')
  from public.hewan h
  cross join lateral unnest(case h.jenis
    when 'kucing' then array['flu_kucing', 'panleu', 'rabies']
    else array['distemper_parvo', 'rabies'] end) as w(jenis)
  where h.id = p_hewan and not exists (
    select 1 from public.vaksin v
    where v.hewan_id = h.id and v.jenis = w.jenis and v.status <> 'ditolak' and v.berlaku_sampai >= p_sampai)
$$;
revoke execute on function public.vaksin_kurang(uuid, date) from public, anon;
grant execute on function public.vaksin_kurang(uuid, date) to authenticated;
