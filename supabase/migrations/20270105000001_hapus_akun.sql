-- Aturan hapus akun di satu tempat. Aplikasi memanggil ini sebelum menghapus foto, supaya yang ditolak tidak kehilangan fotonya.
create function public.cek_hapus_akun() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.pesanan p where p.pelanggan_id = auth.uid() and p.status <> 'selesai' and public.pesanan_aktif(p)) then
    raise exception 'MASIH_ADA_PESANAN';
  end if;
  -- Kalau akunnya hilang, tidak ada lagi yang bisa dihubungi soal uangnya.
  if exists (select 1 from public.refund r join public.pesanan p on p.id = r.pesanan_id where p.pelanggan_id = auth.uid() and r.status <> 'selesai') then
    raise exception 'MASIH_ADA_REFUND';
  end if;
  -- Uang masih bisa masuk telat. 2 jam = selama sapu masih menanyakan tagihannya.
  if exists (select 1 from public.pembayaran b join public.pesanan p on p.id = b.pesanan_id
    where p.pelanggan_id = auth.uid() and b.status <> 'lunas' and b.dibuat_pada > now() - interval '2 hours') then
    raise exception 'MASIH_CEK_BAYAR';
  end if;
end $$;
revoke execute on function public.cek_hapus_akun() from public, anon;
grant execute on function public.cek_hapus_akun() to authenticated;

create or replace function public.hapus_akun() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.profil where id = auth.uid() for update;
  perform 1 from public.hewan where pemilik_id = auth.uid() order by id for update;
  perform public.cek_hapus_akun();
  delete from auth.users where id = auth.uid();
end $$;
