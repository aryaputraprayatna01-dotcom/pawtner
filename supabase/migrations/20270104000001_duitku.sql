-- Duitku tidak punya refund lewat API. Semua refund ditransfer pemilik, jadi perlu tahu kirim ke mana.
alter table public.refund alter column status set default 'manual';
alter table public.refund add column tujuan text check (length(trim(tujuan)) between 8 and 200);
update public.refund set status = 'manual' where status = 'menunggu';
drop function public.data_refund(uuid, text);

create function public.isi_tujuan_refund(p_pesanan uuid, p_tujuan text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if length(trim(coalesce(p_tujuan, ''))) not between 8 and 200 then raise exception 'TUJUAN_KURANG'; end if;
  update public.refund r set tujuan = trim(p_tujuan) from public.pesanan p
    where r.pesanan_id = p_pesanan and p.id = p_pesanan and p.pelanggan_id = auth.uid() and r.status <> 'selesai';
  if not found then raise exception 'REFUND_TIDAK_ADA'; end if;
end $$;
revoke execute on function public.isi_tujuan_refund(uuid, text) from public, anon;
grant execute on function public.isi_tujuan_refund(uuid, text) to authenticated;

-- Duitku memblokir sekitar sejam kalau statusnya ditanyakan terlalu sering. Semua pertanyaan lewat pintu ini.
alter table public.pembayaran add column dicek_pada timestamptz;
create function public.boleh_cek(p_order text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.pembayaran set dicek_pada = now() where order_id = p_order and status <> 'lunas' and (dicek_pada is null or dicek_pada < now() - interval '15 seconds');
  return found;
end $$;
revoke execute on function public.boleh_cek(text) from public, anon, authenticated;
grant execute on function public.boleh_cek(text) to service_role;

create or replace function public.ambil_sapuan(p_token text) returns table (pesanan_id uuid, order_id text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.kunci_sapu k where k.token::text = p_token) then raise exception 'TOKEN_SALAH'; end if;
  return query select b.pesanan_id, b.order_id from public.pembayaran b
    where b.status <> 'lunas' and b.dibuat_pada between now() - interval '2 hours' and now() - interval '2 minutes'
      and (b.dicek_pada is null or b.dicek_pada < now() - interval '15 minutes')
    order by b.dicek_pada nulls first limit 20;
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
  b.status as bayar_status, r.jumlah as refund_jumlah, r.status as refund_status, r.tujuan as refund_tujuan
from public.pesanan p
left join public.pesanan_grooming g on g.pesanan_id = p.id
left join public.slot_grooming s on s.id = g.slot_id
left join public.pesanan_penitipan t on t.pesanan_id = p.id
left join public.pembayaran b on b.pesanan_id = p.id
left join public.refund r on r.pesanan_id = p.id;
