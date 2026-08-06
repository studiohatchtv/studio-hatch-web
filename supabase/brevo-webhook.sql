-- Studio HATCH — sync new subscribers to Brevo
-- Run in Supabase Dashboard > SQL Editor.
-- Fires the brevo-sync Edge Function whenever a row is inserted into
-- newsletter_subscribers. The Edge Function adds the contact to Brevo list #3.

create extension if not exists pg_net;

create or replace function public.sync_subscriber_to_brevo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://qchvgklnydqizjoosfpd.supabase.co/functions/v1/brevo-sync',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('record', row_to_json(new))
  );
  return new;
end;
$$;

drop trigger if exists on_subscriber_insert on public.newsletter_subscribers;
create trigger on_subscriber_insert
  after insert on public.newsletter_subscribers
  for each row execute function public.sync_subscriber_to_brevo();
