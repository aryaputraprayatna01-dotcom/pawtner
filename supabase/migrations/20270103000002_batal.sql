-- Bisa diubah admin. Yang dipakai baris dengan jam terbesar yang masih di bawah sisa waktunya.
create table public.aturan_refund (
  jenis text not null check (jenis in ('grooming', 'penitipan')),
  lebih_dari_jam int not null check (lebih_dari_jam >= 0),
  persen int not null check (persen between 0 and 100),
  primary key (jenis, lebih_dari_jam)
);
insert into public.aturan_refund values ('grooming', 24, 100), ('grooming', 6, 50), ('grooming', 0, 0), ('penitipan', 72, 100), ('penitipan', 24, 50), ('penitipan', 0, 0);
alter table public.aturan_refund enable row level security;
revoke all on public.aturan_refund from anon, authenticated;
grant select on public.aturan_refund to authenticated;
create policy "aturan refund: lihat semua" on public.aturan_refund for select to authenticated using (true);

-- persen_maks: hak refund saat jadwalnya diganti. Tanpa ini, geser jauh lalu batal selalu dapat 100%.
alter table public.pesanan add column sudah_ganti boolean not null default false,
  add column persen_maks int not null default 100 check (persen_maks between 0 and 100);

create function public.mulai_pesanan(p_pesanan uuid) returns timestamptz language sql stable security definer set search_path = '' as $$
  select coalesce(s.mulai, t.masuk::timestamp at time zone 'Asia/Jakarta') from public.pesanan p
  left join public.pesanan_grooming g on g.pesanan_id = p.id left join public.slot_grooming s on s.id = g.slot_id
  left join public.pesanan_penitipan t on t.pesanan_id = p.id where p.id = p_pesanan $$;
create function public.persen_refund(p public.pesanan) returns int language sql stable security definer set search_path = '' as $$
  select least(p.persen_maks, coalesce((select a.persen from public.aturan_refund a
    where a.jenis = p.jenis and public.mulai_pesanan(p.id) - now() > make_interval(hours => a.lebih_dari_jam)
    order by a.lebih_dari_jam desc limit 1), 0)) $$;
revoke execute on function public.mulai_pesanan(uuid), public.persen_refund(public.pesanan) from public, anon, authenticated;

create function public.hitung_refund(p_pesanan uuid) returns table (persen int, jumlah int) language plpgsql stable security definer set search_path = '' as $$
declare
  v_pesanan public.pesanan; v_persen int;
begin
  select * into v_pesanan from public.pesanan where id = p_pesanan and pelanggan_id = auth.uid() and status = 'dikonfirmasi';
  if not found then raise exception 'TIDAK_BISA_BATAL'; end if;
  v_persen := public.persen_refund(v_pesanan);
  return query select v_persen, ceil(v_pesanan.total * v_persen / 100.0)::int;
end $$;
revoke execute on function public.hitung_refund(uuid) from public, anon;
grant execute on function public.hitung_refund(uuid) to authenticated;

-- p_persen: angka yang dilihat pelanggan waktu setuju.
create function public.batalkan_pesanan(p_pesanan uuid, p_persen int) returns int language plpgsql security definer set search_path = '' as $$
declare
  v_persen int; v_jumlah int;
begin
  perform 1 from public.pesanan where id = p_pesanan and pelanggan_id = auth.uid() for update;
  select h.persen, h.jumlah into v_persen, v_jumlah from public.hitung_refund(p_pesanan) h;
  if v_persen is distinct from p_persen then raise exception 'PERSEN_BERUBAH'; end if;
  update public.pesanan set status = 'batal' where id = p_pesanan;
  if v_jumlah > 0 then
    insert into public.refund (pesanan_id, jumlah, persen, alasan) values (p_pesanan, v_jumlah, v_persen, 'Dibatalkan pelanggan');
  end if;
  return v_jumlah;
end $$;
revoke execute on function public.batalkan_pesanan(uuid, int) from public, anon;
grant execute on function public.batalkan_pesanan(uuid, int) to authenticated;

create function public.ganti_jadwal(p_pesanan uuid, p_slot uuid, p_masuk date) returns public.pesanan
language plpgsql security definer set search_path = '' as $$
declare
  v_pesanan public.pesanan; v_mandi public.pesanan_grooming; v_nginep public.pesanan_penitipan; v_slot public.slot_grooming;
  v_hari date := (now() at time zone 'Asia/Jakarta')::date; v_pulang date; v_hewan uuid;
begin
  select * into v_mandi from public.pesanan_grooming where pesanan_id = p_pesanan;
  select * into v_nginep from public.pesanan_penitipan where pesanan_id = p_pesanan;
  v_hewan := coalesce(v_mandi.hewan_id, v_nginep.hewan_id);
  perform 1 from public.hewan where id = v_hewan and pemilik_id = auth.uid() for update;
  if not found then raise exception 'TIDAK_BISA_GANTI'; end if;
  perform 1 from public.tipe_kamar where id = v_nginep.tipe_kamar_id for update;
  select * into v_slot from public.slot_grooming where id = p_slot and v_mandi.pesanan_id is not null for update;
  select * into v_pesanan from public.pesanan where id = p_pesanan and pelanggan_id = auth.uid() and status = 'dikonfirmasi' for update;
  if not found then raise exception 'TIDAK_BISA_GANTI'; end if;
  if v_pesanan.sudah_ganti then raise exception 'SUDAH_PERNAH_GANTI'; end if;
  if public.mulai_pesanan(p_pesanan) - now() < interval '24 hours' then raise exception 'TERLALU_MEPET'; end if;
  update public.pesanan set sudah_ganti = true, persen_maks = public.persen_refund(v_pesanan) where id = p_pesanan returning * into v_pesanan;

  if v_pesanan.jenis = 'grooming' then
    if v_slot.id is null or v_slot.id = v_mandi.slot_id or v_slot.lokasi_id <> v_pesanan.lokasi_id or v_slot.mulai <= now() or v_slot.mulai > now() + interval '91 days' then
      raise exception 'TANGGAL_TIDAK_BISA';
    end if;
    if exists (select 1 from public.pesanan_grooming d join public.pesanan p on p.id = d.pesanan_id
      where d.hewan_id = v_hewan and d.slot_id = p_slot and public.pesanan_aktif(p)) then raise exception 'HEWAN_SUDAH_ADA_JADWAL'; end if;
    if not public.slot_cukup(p_slot, p_pesanan) then raise exception 'SLOT_PENUH'; end if;
    update public.pesanan_grooming set slot_id = p_slot where pesanan_id = p_pesanan;
    return v_pesanan;
  end if;

  if p_masuk is null or p_masuk < v_hari or p_masuk > v_hari + 90 or p_masuk = v_nginep.masuk then raise exception 'TANGGAL_TIDAK_BISA'; end if;
  v_pulang := p_masuk + (v_nginep.pulang - v_nginep.masuk);
  if exists (select 1 from public.pesanan_penitipan d join public.pesanan p on p.id = d.pesanan_id
    where d.hewan_id = v_hewan and p.id <> p_pesanan and public.pesanan_aktif(p) and d.masuk < v_pulang and d.pulang > p_masuk) then
    raise exception 'HEWAN_SUDAH_ADA_JADWAL';
  end if;
  if public.vaksin_kurang(v_hewan, v_pulang) <> '{}' then raise exception 'VAKSIN_KURANG'; end if;
  if not public.kamar_cukup(v_nginep.tipe_kamar_id, p_masuk, v_pulang, p_pesanan) then raise exception 'KAMAR_PENUH'; end if;
  update public.pesanan_penitipan set masuk = p_masuk, pulang = v_pulang where pesanan_id = p_pesanan;
  return v_pesanan;
end $$;
revoke execute on function public.ganti_jadwal(uuid, uuid, date) from public, anon;
grant execute on function public.ganti_jadwal(uuid, uuid, date) to authenticated;

create function public.selesaikan_refund(p_pesanan uuid, p_status text) returns void language sql security definer set search_path = '' as $$
  update public.refund set status = p_status, selesai_pada = case when p_status = 'selesai' then now() end where pesanan_id = p_pesanan and status <> 'selesai' $$;
revoke execute on function public.selesaikan_refund(uuid, text) from public, anon, authenticated;
grant execute on function public.selesaikan_refund(uuid, text) to service_role;

create or replace function public.hapus_akun() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profil where id = auth.uid() for update;
  perform 1 from public.hewan where pemilik_id = auth.uid() order by id for update;
  if exists (select 1 from public.pesanan p where p.pelanggan_id = auth.uid() and p.status <> 'selesai' and public.pesanan_aktif(p)) then
    raise exception 'MASIH_ADA_PESANAN';
  end if;
  -- Kalau akunnya hilang, tidak ada lagi yang bisa dihubungi soal uangnya.
  if exists (select 1 from public.refund r join public.pesanan p on p.id = r.pesanan_id where p.pelanggan_id = auth.uid() and r.status <> 'selesai') then
    raise exception 'MASIH_ADA_REFUND';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

create or replace view public.pesanan_saya with (security_invoker = true) as
select p.id, p.jenis, p.total, p.dibuat_pada,
  case when p.status = 'menunggu_bayar' and p.ditahan_sampai <= now() then 'kedaluwarsa' else p.status end as status_tampil,
  case when p.status = 'menunggu_bayar' then greatest(0, ceil(extract(epoch from p.ditahan_sampai - now())))::int else 0 end as sisa_detik,
  coalesce(g.hewan_id, t.hewan_id) as hewan_id,
  coalesce(g.nama_hewan, t.nama_hewan) as nama_hewan,
  coalesce(g.nama_paket, t.nama_kamar) as nama_item,
  s.mulai, t.masuk, t.pulang,
  coalesce(g.catatan, t.catatan) as catatan,
  p.lokasi_id, t.tipe_kamar_id, p.sudah_ganti,
  b.status as bayar_status, r.jumlah as refund_jumlah, r.status as refund_status
from public.pesanan p
left join public.pesanan_grooming g on g.pesanan_id = p.id
left join public.slot_grooming s on s.id = g.slot_id
left join public.pesanan_penitipan t on t.pesanan_id = p.id
left join public.pembayaran b on b.pesanan_id = p.id
left join public.refund r on r.pesanan_id = p.id;
