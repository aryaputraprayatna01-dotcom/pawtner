-- Tanda pengenal antara jadwal di database dan Edge Function sapu. Dibuat sendiri, jadi tidak ada yang perlu mengetik rahasia.
create table public.kunci_sapu (satu boolean primary key default true check (satu), token uuid not null default gen_random_uuid());
insert into public.kunci_sapu default values;
alter table public.kunci_sapu enable row level security;
revoke all on public.kunci_sapu from anon, authenticated;

-- shortcut: 50 sekali jalan, naikkan kalau pesanan per hari sudah ratusan.
create function public.ambil_sapuan(p_token text) returns table (pesanan_id uuid, order_id text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.kunci_sapu k where k.token::text = p_token) then raise exception 'TOKEN_SALAH'; end if;
  return query
    (select r.pesanan_id, null::text from public.refund r where r.status = 'menunggu' order by r.dibuat_pada limit 50)
    union all
    (select b.pesanan_id, b.order_id from public.pembayaran b
      where b.dibuat_pada < now() - interval '2 minutes'
        and ((b.status = 'menunggu' and b.dibuat_pada > now() - interval '1 day') or (b.status = 'gagal' and b.dibuat_pada > now() - interval '1 hour'))
      order by b.dibuat_pada desc limit 50);
end $$;
revoke execute on function public.ambil_sapuan(text) from public, anon, authenticated;
grant execute on function public.ambil_sapuan(text) to service_role;
