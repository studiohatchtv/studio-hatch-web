-- studio HATCH · Pazarlama Listesi otomatik senkron (DASHBOARD projesi: qchvgklnydqizjoosfpd)
-- Flow'daki kiosk / web bülteni / HATCH'e Katıl kayıtları buraya otomatik düşer.
-- Önce pazarlama-kisileri.sql çalışmış olmalı. Tekrar çalıştırılabilir.
-- Çalıştır: https://supabase.com/dashboard/project/qchvgklnydqizjoosfpd/sql/new
--
-- Güvenlik: Flow her çağrıda ortak bir gizli anahtar gönderir. Anahtar bu dosyada YOK;
-- ayrı olarak (repo dışında) şu komutla girilir:
--   insert into public.senkron_gizli (anahtar, deger) values ('flow', '<GİZLİ>')
--     on conflict (anahtar) do update set deger = excluded.deger;

create table if not exists public.senkron_gizli (
  anahtar text primary key,
  deger   text not null
);
alter table public.senkron_gizli enable row level security;   -- politika yok: dışarıdan okunamaz
revoke all on public.senkron_gizli from anon, authenticated;

-- "a, b; c" + "c, d" → "a, b, c, d" (tekrarsız, sıra korunur)
create or replace function public.pazarlama_liste_birlestir(p_eski text, p_yeni text)
returns text language sql immutable as $$
  select nullif(string_agg(x, ', ' order by ilk), '')
  from (
    select x, min(n) as ilk
    from (
      select trim(x) as x, n
      from regexp_split_to_table(coalesce(p_eski,'') || ',' || coalesce(p_yeni,''), '\s*[;,]\s*') with ordinality as t(x, n)
    ) s
    where x <> ''
    group by x
  ) u;
$$;

create or replace function public.pazarlama_kisi_ekle(p_gizli text, p_kisi jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_mail    text := nullif(lower(trim(coalesce(p_kisi->>'email',''))), '');
  v_ad      text := nullif(trim(coalesce(p_kisi->>'ad','')), '');
  v_kaynak  text := coalesce(nullif(trim(p_kisi->>'kaynak'),''), 'Flow kiosk');
  v_ep      boolean := coalesce((p_kisi->>'izin_eposta')::boolean, false);
  v_sms     boolean := coalesce((p_kisi->>'izin_sms')::boolean, false);
  v_ilgi    text := nullif(trim(coalesce(p_kisi->>'ilgi','')), '');
  v_basvuru text := nullif(trim(coalesce(p_kisi->>'basvuru','')), '');
  v_tarih   date := coalesce((p_kisi->>'tarih')::date, (now() at time zone 'Europe/Istanbul')::date);
  v_d       text := regexp_replace(coalesce(p_kisi->>'telefon',''), '\D', '', 'g');
  v_tel10   text;
  v_tel     text;
  v_id      text;
  r         public.pazarlama_kisileri%rowtype;
begin
  if p_gizli is null or not exists (select 1 from public.senkron_gizli where anahtar = 'flow' and deger = p_gizli) then
    raise exception 'Yetkisiz';
  end if;
  if v_mail is not null and v_mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then v_mail := null; end if;

  -- telefon: 90/0 önekleri atılır, 5xx ile başlayan 10 hane → "0532 123 45 67"
  if v_d like '90%' and length(v_d) = 12 then v_d := substr(v_d, 3); end if;
  v_d := ltrim(v_d, '0');
  if v_d ~ '^5\d{9}$' then
    v_tel10 := v_d;
    v_tel := '0' || substr(v_d,1,3) || ' ' || substr(v_d,4,3) || ' ' || substr(v_d,7,2) || ' ' || substr(v_d,9,2);
  else
    v_tel := nullif(trim(coalesce(p_kisi->>'telefon','')), '');
  end if;

  if v_mail is null and v_tel is null then return null; end if;

  -- aynı anda gelen iki kayıt çift kişi açmasın
  perform pg_advisory_xact_lock(hashtext('pazarlama_kisileri'));

  select * into r from public.pazarlama_kisileri k
   where (v_mail is not null and (lower(k.email) = v_mail or lower(k.email2) = v_mail))
      or (v_tel10 is not null and right(regexp_replace(coalesce(k.telefon,''), '\D', '', 'g'), 10) = v_tel10)
   order by (lower(k.email) = v_mail) desc nulls last, k.id
   limit 1;

  if found then
    update public.pazarlama_kisileri k set
      ad          = case when k.ad in ('', 'Web bülteni') and v_ad is not null then v_ad else k.ad end,
      email       = coalesce(k.email, v_mail),
      email2      = case when k.email is not null and v_mail is not null and lower(k.email) <> v_mail
                              and (k.email2 is null or lower(k.email2) = v_mail) then v_mail else k.email2 end,
      telefon     = coalesce(k.telefon, v_tel),
      kaynak      = case when v_kaynak = any(string_to_array(k.kaynak, ' + ')) then k.kaynak else k.kaynak || ' + ' || v_kaynak end,
      izin_eposta = k.izin_eposta or v_ep,
      izin_sms    = k.izin_sms or v_sms,
      brevo_uygun = (k.izin_eposta or v_ep) and coalesce(k.email, v_mail) is not null,
      ilgi        = public.pazarlama_liste_birlestir(k.ilgi, v_ilgi),
      basvuru     = case when v_basvuru is null or position(v_basvuru in coalesce(k.basvuru,'')) > 0 then k.basvuru
                         else concat_ws('; ', nullif(k.basvuru,''), v_basvuru) end,
      ilk_kayit   = least(coalesce(k.ilk_kayit, v_tarih), v_tarih),
      son_temas   = greatest(coalesce(k.son_temas, v_tarih), v_tarih),
      updated_at  = now()
    where k.id = r.id;
    return r.id;
  end if;

  select 'K' || lpad(n::text, greatest(3, length(n::text)), '0') into v_id
    from (select coalesce(max(substring(id from 2)::int), 0) + 1 as n
            from public.pazarlama_kisileri where id ~ '^K\d+$') s;

  insert into public.pazarlama_kisileri
    (id, ad, email, telefon, kaynak, izin_eposta, izin_sms, brevo_uygun, ilgi, basvuru, ilk_kayit, son_temas)
  values
    (v_id, coalesce(v_ad, 'Web bülteni'), v_mail, v_tel, v_kaynak, v_ep, v_sms, v_ep and v_mail is not null,
     public.pazarlama_liste_birlestir(null, v_ilgi), v_basvuru, v_tarih, v_tarih);
  return v_id;
end $$;

revoke all on function public.pazarlama_kisi_ekle(text, jsonb) from public;
grant execute on function public.pazarlama_kisi_ekle(text, jsonb) to anon;   -- gizli anahtar olmadan reddeder

notify pgrst, 'reload schema';
-- Bitti. Sonra: senkron_gizli'ye anahtarı girin, ardından Flow tarafındaki update-pazarlama-senkron.sql'i çalıştırın.
