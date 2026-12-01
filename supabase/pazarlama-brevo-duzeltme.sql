-- studio HATCH · pazarlama-brevo "401 yetkisiz" düzeltmesi (DASHBOARD projesi: qchvgklnydqizjoosfpd)
-- Çalıştır: https://supabase.com/dashboard/project/qchvgklnydqizjoosfpd/sql/new
-- Önce pazarlama-brevo fonksiyonu güncel index.ts ile deploy edilmiş olmalı. Tekrar çalıştırılabilir.

-- pazarlama-brevo fonksiyonu gelen anahtarı buna sorar (anahtarın kendisi dışarı çıkmaz; sadece doğru/yanlış)
create or replace function public.pazarlama_brevo_dogrula(p_gizli text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(p_gizli is not null and exists (
    select 1 from public.senkron_gizli where anahtar = 'brevo' and deger = p_gizli), false);
$$;
revoke all on function public.pazarlama_brevo_dogrula(text) from public;
grant execute on function public.pazarlama_brevo_dogrula(text) to anon;

notify pgrst, 'reload schema';

-- mevcut kişileri Brevo'ya tekrar gönder (izinli -> #3, izinsiz -> #4)
select public.pazarlama_brevo_tumu();
