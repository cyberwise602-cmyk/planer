-- Optional Supabase scheduler. Enable pg_cron and pg_net first.
-- Store my2027_origin and my2027_cron_secret in Vault before running this file.
-- The same named job is updated when this file is run again.
select cron.schedule(
  'my2027-reminders', '* * * * *',
  $job$
  select net.http_get(
    url := rtrim(origin.decrypted_secret, '/') || '/api/push/dispatch',
    headers := jsonb_build_object('Authorization', 'Bearer ' || token.decrypted_secret),
    timeout_milliseconds := 60000
  )
  from vault.decrypted_secrets origin, vault.decrypted_secrets token
  where origin.name = 'my2027_origin' and token.name = 'my2027_cron_secret'
    and origin.decrypted_secret like 'https://%';
  $job$
);
