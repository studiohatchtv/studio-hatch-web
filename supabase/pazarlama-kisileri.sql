-- studio HATCH · Pazarlama Kişileri (Passo + Flow kiosk + HATCH'e Katıl birleşik liste)
-- Pazarlama paneli → "Pazarlama Listesi" sekmesi bu tabloyu okur.
-- Kişisel veri: yalnızca adminler okur/yazar. Brevo'ya OTOMATİK GİTMEZ (newsletter_subscribers'tan ayrı).
-- Depends on public.is_admin() (studio-hatch/supabase/schema.sql). Tekrar çalıştırılabilir.
create table if not exists public.pazarlama_kisileri (
  id            text primary key,              -- K001...
  ad            text not null,
  email         text,
  email2        text,
  telefon       text,
  kaynak        text not null,                 -- Passo | Flow kiosk | HATCH'e Katıl (birleşikse "A + B")
  izin_eposta   boolean not null default false,
  izin_sms      boolean not null default false,
  brevo_uygun   boolean not null default false,
  bilet_sayisi  int not null default 0,
  harcama       numeric(12,2) not null default 0,
  etkinlikler   text,
  ilgi          text,
  basvuru       text,
  cinsiyet      text,
  dogum_tarihi  date,
  sehir         text,
  ilk_kayit     date,
  son_temas     date,
  notlar        text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists pazarlama_kisileri_email_idx on public.pazarlama_kisileri (lower(email));
alter table public.pazarlama_kisileri enable row level security;
drop policy if exists "pazarlama admin all" on public.pazarlama_kisileri;
create policy "pazarlama admin all" on public.pazarlama_kisileri
  for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.pazarlama_kisileri from anon;
