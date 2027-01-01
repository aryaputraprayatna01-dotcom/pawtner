-- Dijalankan sekali per proyek, setelah Edge Function sapu terpasang. Bukan migrasi, karena alamat proyeknya beda-beda.
-- Ganti ALAMAT_PROYEK dulu. Belum pernah dicoba di Supabase asli (Rencana 2, Task 5).
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('sapu-bayar', '*/5 * * * *', $$
  select net.http_post(url := 'https://ALAMAT_PROYEK.supabase.co/functions/v1/sapu', headers := jsonb_build_object('x-sapu', token::text, 'content-type', 'application/json'), body := '{}'::jsonb)
  from public.kunci_sapu $$);
