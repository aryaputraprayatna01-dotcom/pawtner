-- Dua bucket privat. Berkas selalu di folder id pemiliknya: <uid>/<nama>.jpg
insert into storage.buckets (id, name, public) values ('hewan', 'hewan', false), ('vaksin', 'vaksin', false);

create policy "berkas: lihat milik sendiri" on storage.objects for select to authenticated
  using (bucket_id in ('hewan', 'vaksin') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "berkas: tambah milik sendiri" on storage.objects for insert to authenticated
  with check (bucket_id in ('hewan', 'vaksin') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "berkas: ubah milik sendiri" on storage.objects for update to authenticated
  using (bucket_id in ('hewan', 'vaksin') and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('hewan', 'vaksin') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "berkas: hapus milik sendiri" on storage.objects for delete to authenticated
  using (bucket_id in ('hewan', 'vaksin') and (storage.foldername(name))[1] = (select auth.uid())::text);
