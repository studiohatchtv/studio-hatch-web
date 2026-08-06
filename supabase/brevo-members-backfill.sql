-- Studio HATCH — sync app members (marketing-consented) to Brevo + backfill
-- Run in Supabase Dashboard > SQL Editor. Uses the existing brevo-sync function.
-- KVKK: only members with marketing = true are added to the marketing list.

-- 1) New members with marketing consent -> Brevo (on signup)
create or replace function public.sync_member_to_brevo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.marketing and new.email is not null then
    perform net.http_post(
      url := 'https://qchvgklnydqizjoosfpd.supabase.co/functions/v1/brevo-sync',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := jsonb_build_object('record', jsonb_build_object(
        'email', new.email, 'source', 'app_member', 'lang', 'tr'))
    );
  end if;
  return new;
end;
$$;

drop trigger if exists on_member_insert on public.profiles;
create trigger on_member_insert after insert on public.profiles
  for each row execute function public.sync_member_to_brevo();

-- 2) Member later flips marketing on (false -> true) -> Brevo
drop trigger if exists on_member_marketing_update on public.profiles;
create trigger on_member_marketing_update after update of marketing on public.profiles
  for each row when (new.marketing and not old.marketing)
  execute function public.sync_member_to_brevo();

-- 3) BACKFILL — existing newsletter subscribers
select net.http_post(
  url := 'https://qchvgklnydqizjoosfpd.supabase.co/functions/v1/brevo-sync',
  headers := '{"Content-Type": "application/json"}'::jsonb,
  body := jsonb_build_object('record', jsonb_build_object(
    'email', email, 'source', coalesce(source, 'website'), 'lang', coalesce(lang, 'tr')))
) from public.newsletter_subscribers where email is not null;

-- 4) BACKFILL — existing members with marketing consent
select net.http_post(
  url := 'https://qchvgklnydqizjoosfpd.supabase.co/functions/v1/brevo-sync',
  headers := '{"Content-Type": "application/json"}'::jsonb,
  body := jsonb_build_object('record', jsonb_build_object(
    'email', email, 'source', 'app_member', 'lang', 'tr'))
) from public.profiles where marketing = true and email is not null;
