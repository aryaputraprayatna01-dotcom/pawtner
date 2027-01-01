-- Petugas mengerjakan tugas hari ini dan mengirim kabar. Admin boleh semua yang petugas boleh.
create function public.peran_saya() returns text language sql stable security definer set search_path = '' as $$
  select peran from public.profil where id = auth.uid() $$;
revoke execute on function public.peran_saya() from public, anon;
grant execute on function public.peran_saya() to authenticated;

create function public.pastikan_petugas() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(public.peran_saya(), '') not in ('petugas', 'admin') then raise exception 'BUKAN_PETUGAS'; end if;
end $$;
revoke execute on function public.pastikan_petugas() from public, anon, authenticated;

alter table public.pesanan add column petugas_id uuid references auth.users on delete set null;
create index pesanan_petugas_idx on public.pesanan (petugas_id);

-- Yang boleh dilihat petugas: urusan hari ini (WIB) dan yang tertinggal. Dipakai tugas() dan semua kebijakan di bawah, supaya batasnya satu.
create function public.sedang_diurus(p public.pesanan) returns boolean language sql stable security definer set search_path = '' as $$
  select p.status = 'berjalan'
    or (p.status = 'dikonfirmasi' and (public.mulai_pesanan(p.id) at time zone 'Asia/Jakarta')::date <= (now() at time zone 'Asia/Jakarta')::date)
    or (p.status = 'selesai' and exists (select 1 from public.riwayat_status r where r.pesanan_id = p.id and r.status = 'selesai'
      and (r.pada at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date)) $$;
revoke execute on function public.sedang_diurus(public.pesanan) from public, anon, authenticated;
-- Selain petugas dan admin selalu dijawab false. Teks, karena nama folder berkas belum tentu uuid.
create function public.boleh_urus(p_pesanan text) returns boolean language sql stable security definer set search_path = '' as $$
  select case public.peran_saya() when 'admin' then true
    when 'petugas' then exists (select 1 from public.pesanan p where p.id = case when p_pesanan ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then p_pesanan::uuid end and public.sedang_diurus(p))
    else false end $$;
create function public.boleh_lihat_anabul(p_foto text) returns boolean language sql stable security definer set search_path = '' as $$
  select case public.peran_saya() when 'admin' then true
    when 'petugas' then exists (select 1 from public.hewan h join public.pesanan p on p.pelanggan_id = h.pemilik_id
      left join public.pesanan_grooming g on g.pesanan_id = p.id left join public.pesanan_penitipan t on t.pesanan_id = p.id
      where h.foto_path = p_foto and h.id in (g.hewan_id, t.hewan_id) and public.sedang_diurus(p))
    else false end $$;
revoke execute on function public.boleh_urus(text), public.boleh_lihat_anabul(text) from public, anon;
grant execute on function public.boleh_urus(text), public.boleh_lihat_anabul(text) to authenticated;

create table public.kabar (
  id uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null references public.pesanan on delete cascade,
  petugas_id uuid references auth.users on delete set null,
  nama_petugas text not null,
  isi text not null check (length(trim(isi)) between 1 and 500),
  foto_path text,
  berat_kg numeric(4, 1) check (berat_kg > 0 and berat_kg < 100),
  makan text check (makan in ('habis', 'sisa', 'nggak_mau')),
  buang_air text check (buang_air in ('normal', 'belum', 'nggak_normal')),
  dibuat_pada timestamptz not null default now()
);
create index kabar_pesanan_idx on public.kabar (pesanan_id, dibuat_pada desc);
create index kabar_petugas_idx on public.kabar (petugas_id);
alter table public.kabar enable row level security;
revoke all on public.kabar from anon, authenticated;
grant select on public.kabar to authenticated;
create policy "kabar: pemilik pesanan dan petugas" on public.kabar for select to authenticated
  using (public.boleh_urus(pesanan_id::text)
    or exists (select 1 from public.pesanan p where p.id = pesanan_id and p.pelanggan_id = (select auth.uid())));

-- Foto kabar: <id pesanan>/<nama>.jpg
insert into storage.buckets (id, name, public) values ('kabar', 'kabar', false);
create policy "foto kabar: petugas mengunggah" on storage.objects for insert to authenticated
  with check (bucket_id = 'kabar' and public.boleh_urus((storage.foldername(name))[1]));
create policy "foto kabar: pemilik pesanan dan petugas" on storage.objects for select to authenticated
  using (bucket_id = 'kabar' and (public.boleh_urus((storage.foldername(name))[1])
    or exists (select 1 from public.pesanan p where p.id::text = (storage.foldername(name))[1] and p.pelanggan_id = (select auth.uid()))));
create policy "foto kabar: pemilik pesanan menghapus" on storage.objects for delete to authenticated
  using (bucket_id = 'kabar' and exists (select 1 from public.pesanan p where p.id::text = (storage.foldername(name))[1] and p.pelanggan_id = (select auth.uid())));
create policy "foto anabul: petugas melihat" on storage.objects for select to authenticated
  using (bucket_id = 'hewan' and public.boleh_lihat_anabul(name));

-- Yang harus diurus hari ini (WIB), ditambah yang tertinggal. Satu-satunya jalan petugas melihat data pelanggan.
create function public.tugas() returns table (
  pesanan_id uuid, jenis text, status text, petugas_id uuid, nama_petugas text,
  nama_hewan text, jenis_hewan text, ras text, foto_path text, berat_kg numeric, alergi text, catatan_hewan text, kontak_darurat text, dokter text, izin_darurat text,
  catatan text, nama_item text, durasi_menit int, mulai timestamptz, masuk date, pulang date,
  nama_pemilik text, telepon text, vaksin_kurang text[], kabar_hari_ini int, berat_terakhir numeric
) language plpgsql stable security definer set search_path = '' as $$
declare
  v_awal timestamptz := (now() at time zone 'Asia/Jakarta')::date::timestamp at time zone 'Asia/Jakarta';
begin
  perform public.pastikan_petugas();
  return query
  select p.id, p.jenis, p.status, p.petugas_id, pt.nama,
    coalesce(g.nama_hewan, t.nama_hewan), h.jenis, h.ras, h.foto_path, h.berat_kg, h.alergi, h.catatan, h.kontak_darurat, h.dokter, h.izin_darurat,
    coalesce(g.catatan, t.catatan), coalesce(g.nama_paket, t.nama_kamar), pk.durasi_menit, s.mulai, t.masuk, t.pulang,
    pl.nama, pl.telepon,
    case when p.jenis = 'penitipan' and p.status = 'dikonfirmasi' then public.vaksin_kurang(h.id, t.pulang) else '{}' end,
    (select count(*)::int from public.kabar k where k.pesanan_id = p.id and k.dibuat_pada >= v_awal),
    (select k.berat_kg from public.kabar k where k.pesanan_id = p.id and k.berat_kg is not null order by k.dibuat_pada desc limit 1)
  from public.pesanan p
  left join public.pesanan_grooming g on g.pesanan_id = p.id
  left join public.slot_grooming s on s.id = g.slot_id
  left join public.paket_grooming pk on pk.id = g.paket_id
  left join public.pesanan_penitipan t on t.pesanan_id = p.id
  left join public.hewan h on h.id = coalesce(g.hewan_id, t.hewan_id)
  left join public.profil pl on pl.id = p.pelanggan_id
  left join public.profil pt on pt.id = p.petugas_id
  where public.sedang_diurus(p)
  order by coalesce(s.mulai, t.masuk::timestamp at time zone 'Asia/Jakarta'), p.id;
end $$;
revoke execute on function public.tugas() from public, anon;
grant execute on function public.tugas() to authenticated;

create function public.mulai_tugas(p_pesanan uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pesanan public.pesanan;
begin
  perform public.pastikan_petugas();
  select * into v_pesanan from public.pesanan where id = p_pesanan for update;
  if v_pesanan.status = 'berjalan' and v_pesanan.petugas_id = auth.uid() then return; end if; -- diketuk dua kali
  -- Yang telat dicatat tetap bisa dimulai, walau harusnya sudah pulang.
  if v_pesanan.status is distinct from 'dikonfirmasi' or not public.sedang_diurus(v_pesanan) then
    raise exception 'TUGAS_BELUM_BISA';
  end if;
  update public.pesanan set status = 'berjalan', petugas_id = auth.uid() where id = p_pesanan;
end $$;

create function public.selesaikan_tugas(p_pesanan uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
begin
  perform public.pastikan_petugas();
  select status into v_status from public.pesanan where id = p_pesanan for update;
  if v_status = 'selesai' then return; end if;
  if v_status is distinct from 'berjalan' then raise exception 'TUGAS_BELUM_BISA'; end if;
  update public.pesanan set status = 'selesai' where id = p_pesanan;
end $$;

create function public.kirim_kabar(p_pesanan uuid, p_isi text, p_foto text, p_berat numeric, p_makan text, p_buang_air text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_pesanan public.pesanan; v_isi text := trim(coalesce(p_isi, ''));
begin
  perform public.pastikan_petugas();
  if length(v_isi) not between 1 and 500 then raise exception 'KABAR_KOSONG'; end if;
  if p_foto is not null and split_part(p_foto, '/', 1) <> p_pesanan::text then raise exception 'FOTO_SALAH'; end if;
  select * into v_pesanan from public.pesanan where id = p_pesanan for update; -- sekalian membuat kiriman ganda antre
  if v_pesanan.status is null or v_pesanan.status not in ('berjalan', 'selesai') or not public.sedang_diurus(v_pesanan) then
    raise exception 'TUGAS_BELUM_BISA';
  end if;
  -- Dikirim ulang setelah sinyal putus. Semua isinya dibandingkan: yang dilengkapi berarti kabar baru.
  if exists (select 1 from public.kabar k where k.pesanan_id = p_pesanan and k.petugas_id = auth.uid() and k.isi = v_isi and k.dibuat_pada > now() - interval '5 minutes'
    and (k.foto_path, k.berat_kg, k.makan, k.buang_air) is not distinct from (p_foto, p_berat::numeric(4, 1), p_makan, p_buang_air)) then return; end if;
  insert into public.kabar (pesanan_id, petugas_id, nama_petugas, isi, foto_path, berat_kg, makan, buang_air)
    values (p_pesanan, auth.uid(), (select nama from public.profil where id = auth.uid()), v_isi, p_foto, p_berat, p_makan, p_buang_air);
end $$;

-- Ditutup tanpa refund (aturan 0%). Grooming setelah lewat 1 jam, nginep setelah lewat harinya.
create function public.tidak_datang(p_pesanan uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pesanan public.pesanan; v_nama text;
begin
  perform public.pastikan_petugas();
  select * into v_pesanan from public.pesanan where id = p_pesanan for update;
  if v_pesanan.status is distinct from 'dikonfirmasi'
    or public.mulai_pesanan(p_pesanan) + (case v_pesanan.jenis when 'grooming' then interval '1 hour' else interval '1 day' end) > now() then
    raise exception 'BELUM_LEWAT';
  end if;
  update public.pesanan set status = 'batal', petugas_id = auth.uid() where id = p_pesanan;
  select coalesce(g.nama_hewan, t.nama_hewan) into v_nama from public.pesanan p
    left join public.pesanan_grooming g on g.pesanan_id = p.id left join public.pesanan_penitipan t on t.pesanan_id = p.id where p.id = p_pesanan;
  insert into public.kabar (pesanan_id, petugas_id, nama_petugas, isi) values (p_pesanan, auth.uid(), (select nama from public.profil where id = auth.uid()),
    v_nama || ' nggak datang sesuai jadwal, jadi pesanannya kami tutup dan uangnya nggak balik. Ada yang keliru? Hubungi kami, ya.');
end $$;
revoke execute on function public.mulai_tugas(uuid), public.selesaikan_tugas(uuid), public.tidak_datang(uuid), public.kirim_kabar(uuid, text, text, numeric, text, text) from public, anon;
grant execute on function public.mulai_tugas(uuid), public.selesaikan_tugas(uuid), public.tidak_datang(uuid), public.kirim_kabar(uuid, text, text, numeric, text, text) to authenticated;

-- Jadwal pindah: petugas yang ditunjuk buat jam lama belum tentu bisa.
create function public.lepas_petugas() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.pesanan set petugas_id = null where id = new.pesanan_id and petugas_id is not null;
  return new;
end $$;
revoke execute on function public.lepas_petugas() from public, anon, authenticated;
create trigger lepas_petugas_grooming after update of slot_id on public.pesanan_grooming for each row execute function public.lepas_petugas();
create trigger lepas_petugas_penitipan after update of masuk on public.pesanan_penitipan for each row execute function public.lepas_petugas();

create or replace function public.hapus_akun() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profil where id = auth.uid() for update;
  perform 1 from public.hewan where pemilik_id = auth.uid() order by id for update;
  perform public.cek_hapus_akun();
  delete from public.kabar k using public.pesanan p where p.id = k.pesanan_id and p.pelanggan_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
