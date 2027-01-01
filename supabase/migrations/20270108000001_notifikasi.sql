-- Notifikasi HP lewat Expo Push Service, dikirim langsung dari database dengan pg_net.
-- pg_net baru mengirim setelah transaksinya tersimpan, jadi pesanan yang batal tersimpan tidak pernah dikabarkan.
create table public.perangkat (
  token text primary key,
  pemilik uuid not null references auth.users on delete cascade,
  diperbarui_pada timestamptz not null default now()
);
create index perangkat_pemilik_idx on public.perangkat (pemilik);
alter table public.perangkat enable row level security; -- tanpa kebijakan: cuma lewat fungsi di bawah
revoke all on public.perangkat from anon, authenticated;

-- Dipanggil tiap aplikasi dibuka. Satu HP satu pemilik: yang terakhir masuk.
create function public.daftar_perangkat(p_token text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_token is null or p_token !~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]{1,100}\]$' then raise exception 'TOKEN_SALAH'; end if;
  insert into public.perangkat (token, pemilik) values (p_token, auth.uid())
    on conflict (token) do update set pemilik = excluded.pemilik, diperbarui_pada = now();
  delete from public.perangkat where pemilik = auth.uid()
    and token not in (select d.token from public.perangkat d where d.pemilik = auth.uid() order by d.diperbarui_pada desc, d.token limit 10);
end $$;
create function public.lepas_perangkat(p_token text) returns void language sql security definer set search_path = '' as $$
  delete from public.perangkat where token = p_token and pemilik = auth.uid() $$;
revoke execute on function public.daftar_perangkat(text), public.lepas_perangkat(text) from public, anon;
grant execute on function public.daftar_perangkat(text), public.lepas_perangkat(text) to authenticated;

-- shortcut: gagal kirim tidak diulang dan HP yang mencabut aplikasinya baru dilewati setelah 90 hari, tambah pembaca tanda terima Expo kalau pelanggannya sudah ribuan.
create function public.kirim_notif(p_ke uuid[], p_judul text, p_isi text, p_url text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_pesan jsonb;
begin
  select jsonb_agg(jsonb_build_object('to', x.token, 'title', p_judul, 'body', case when length(p_isi) > 170 then left(p_isi, 170) || '…' else p_isi end,
    'data', jsonb_build_object('url', p_url), 'sound', 'default', 'channelId', 'kabar')) into v_pesan
  from (select d.token from public.perangkat d where d.pemilik = any(p_ke) and d.diperbarui_pada > now() - interval '90 days' order by d.diperbarui_pada desc limit 100) x;
  if v_pesan is not null then perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := v_pesan); end if;
exception when others then
  raise warning 'notifikasi gagal: %', sqlerrm; -- pesanan, uang, dan kabar tidak boleh ikut gagal
end $$;

create function public.ringkas_pesanan(p_pesanan uuid) returns table (pemilik uuid, hewan text, jadwal text) language sql stable security definer set search_path = '' as $$
  select p.pelanggan_id, coalesce(g.nama_hewan, t.nama_hewan),
    coalesce(g.nama_paket || ', ' || to_char(s.mulai at time zone 'Asia/Jakarta', 'DD/MM "jam" HH24.MI'),
      t.nama_kamar || ', ' || to_char(t.masuk, 'DD/MM') || ' sampai ' || to_char(t.pulang, 'DD/MM')) || '.'
  from public.pesanan p
  left join public.pesanan_grooming g on g.pesanan_id = p.id left join public.slot_grooming s on s.id = g.slot_id
  left join public.pesanan_penitipan t on t.pesanan_id = p.id
  where p.id = p_pesanan $$;
-- Yang sedang mengerjakan tidak perlu dikabari soal perbuatannya sendiri.
create function public.para_admin() returns uuid[] language sql stable security definer set search_path = '' as $$
  select array_agg(id) from public.profil where peran = 'admin' and id is distinct from auth.uid() $$;
revoke execute on function public.kirim_notif(uuid[], text, text, text), public.ringkas_pesanan(uuid), public.para_admin() from public, anon, authenticated;

create function public.notif_kabar() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from public.ringkas_pesanan(new.pesanan_id);
  perform public.kirim_notif(array[r.pemilik], 'Kabar ' || r.hewan, new.isi, '/pesanan/' || new.pesanan_id);
  return null;
end $$;
create trigger notif_kabar after insert on public.kabar for each row execute function public.notif_kabar();

create function public.notif_pesanan() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select * into r from public.ringkas_pesanan(new.id);
  if new.status = 'dikonfirmasi' and old.status <> 'dikonfirmasi' then
    perform public.kirim_notif(array[r.pemilik], 'Jadwal ' || r.hewan || ' udah pasti', r.jadwal, '/pesanan/' || new.id);
    perform public.kirim_notif(public.para_admin(), 'Pesanan baru', r.hewan || ', ' || r.jadwal, '/admin/pesanan');
  end if;
  -- Nginep selesai berarti anabulnya sudah dijemput, jadi tidak dikabari.
  if new.status = 'selesai' and old.status <> 'selesai' and new.jenis = 'grooming' then
    perform public.kirim_notif(array[r.pemilik], r.hewan || ' udah selesai', 'Udah bisa dijemput, ya.', '/pesanan/' || new.id);
  end if;
  if new.petugas_id is distinct from old.petugas_id and new.petugas_id is distinct from auth.uid() and new.status = 'dikonfirmasi' then
    perform public.kirim_notif(array[new.petugas_id], 'Tugas baru buat kamu', r.hewan || ', ' || r.jadwal, '/tugas');
  end if;
  return null;
end $$;
create trigger notif_pesanan after update of status, petugas_id on public.pesanan for each row execute function public.notif_pesanan();

create function public.notif_refund() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  r record; v_url text := '/pesanan/' || new.pesanan_id;
  v_jumlah text := 'Rp' || replace(to_char(new.jumlah, 'FM999,999,999,999'), ',', '.');
begin
  select * into r from public.ringkas_pesanan(new.pesanan_id);
  if tg_op = 'INSERT' then
    perform public.kirim_notif(public.para_admin(), 'Ada uang yang harus dibalikin', v_jumlah || ' buat ' || coalesce((select nama from public.profil where id = r.pemilik), 'akun yang udah dihapus') || '.', '/admin/uang');
    if auth.uid() is null then -- dari kabar Duitku: uangnya telat. Pelanggan dan admin yang membatalkan sudah tahu sendiri.
      perform public.kirim_notif(array[r.pemilik], 'Tempatnya keburu diambil', 'Uangmu baru masuk, jadi kami balikin penuh. Tulis mau dikirim ke mana, ya.', v_url);
    end if;
  elsif new.status = 'selesai' and old.status <> 'selesai' then
    perform public.kirim_notif(array[r.pemilik], 'Uangmu udah kami kirim', v_jumlah || ' buat pesanan ' || r.hewan || '.', v_url);
  end if;
  return null;
end $$;
create trigger notif_refund after insert or update of status on public.refund for each row execute function public.notif_refund();

create function public.notif_vaksin() returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  select h.pemilik_id, h.nama into r from public.hewan h where h.id = new.hewan_id;
  perform public.kirim_notif(array[r.pemilik_id], 'Catatan vaksin ' || r.nama || ' belum bisa dipakai', 'Cek lagi foto dan tanggalnya, terus catat ulang.', '/anabul');
  return null;
end $$;
create trigger notif_vaksin after update of status on public.vaksin for each row when (new.status = 'ditolak' and old.status <> 'ditolak') execute function public.notif_vaksin();

-- Tiap pagi, dari supabase/jadwal.sql.
create function public.ingatkan_besok() returns void language plpgsql security definer set search_path = '' as $$
declare p record; r record;
begin
  for p in select id, jenis from public.pesanan where status = 'dikonfirmasi'
    and (public.mulai_pesanan(id) at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date + 1
  loop
    select * into r from public.ringkas_pesanan(p.id);
    perform public.kirim_notif(array[r.pemilik], 'Besok jadwalnya ' || r.hewan, r.jadwal || case p.jenis when 'penitipan' then ' Bawa buku vaksinnya, ya.' else '' end, '/pesanan/' || p.id);
  end loop;
end $$;
revoke execute on function public.notif_kabar(), public.notif_pesanan(), public.notif_refund(), public.notif_vaksin(), public.ingatkan_besok() from public, anon, authenticated;
