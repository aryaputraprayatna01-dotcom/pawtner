-- Dijalankan sekali per proyek, setelah Edge Function sapu terpasang. Bukan migrasi, karena alamat proyeknya beda-beda.
-- Ganti ALAMAT_PROYEK dulu.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('sapu-bayar', '*/5 * * * *', $$
  select net.http_post(url := 'https://ALAMAT_PROYEK.supabase.co/functions/v1/sapu', headers := jsonb_build_object('x-sapu', token::text, 'content-type', 'application/json'), body := '{}'::jsonb)
  from public.kunci_sapu $$);
-- Jam grooming 90 hari ke depan, tiap 00.05 WIB.
select cron.schedule('perbarui-slot', '5 17 * * *', 'select public.perbarui_slot()');
-- Pengingat H-1, tiap 09.00 WIB.
select cron.schedule('ingatkan-besok', '0 2 * * *', 'select public.ingatkan_besok()');
