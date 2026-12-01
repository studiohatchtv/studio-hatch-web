// Supabase Edge Function: Pazarlama Listesi (public.pazarlama_kisileri) -> Brevo
//
// pazarlama_kisileri'ye bir kişi eklendiğinde / e-posta izni değiştiğinde veritabanı tetikleyicisi çağırır
// (studio-hatch-web/supabase/pazarlama-senkron.sql, bölüm 2).
//   - E-posta izni VAR  -> bülten listesi (BREVO_LIST_ID, varsayılan #3); izinsiz listesinden çıkarılır
//   - E-posta izni YOK  -> "İzinsiz kişiler – bülten GÖNDERİLMEZ" listesi (BREVO_IZINSIZ_LIST_ID, varsayılan #4)
//                          (kişi zaten bülten listesindeyse dokunulmaz)
// Kişiler hiçbir zaman bülten listesinden çıkarılmaz; abonelikten çıkma Brevo'nun kendi linkiyle olur.
//
// Güvenlik: çağrı "x-gizli" başlığıyla gelir; değer fonksiyon sırrı PAZARLAMA_GIZLI ile
// (tanımlı değilse veritabanındaki senkron_gizli('brevo') ile) karşılaştırılır.
// Kurulum: Edge Functions -> Deploy new function -> adı "pazarlama-brevo", bu kodu yapıştır,
//          "Verify JWT" KAPALI. BREVO_API_KEY sırrı zaten tanımlı (brevo-sync ile ortak).

import { createClient } from "jsr:@supabase/supabase-js@2";

const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY") ?? "";
const LIST_IZINLI = Number(Deno.env.get("BREVO_LIST_ID") ?? "3") || 3;
const LIST_IZINSIZ = Number(Deno.env.get("BREVO_IZINSIZ_LIST_ID") ?? "4") || 4;
const BREVO = "https://api.brevo.com/v3";
const H = { "api-key": BREVO_API_KEY, "content-type": "application/json", accept: "application/json" };

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

// Anahtar önce fonksiyon sırrından (PAZARLAMA_GIZLI), yoksa veritabanından okunur
let gizliCache: string | null = Deno.env.get("PAZARLAMA_GIZLI") || null;
async function gizli(): Promise<string | null> {
  if (gizliCache) return gizliCache;
  const { data, error } = await db.from("senkron_gizli").select("deger").eq("anahtar", "brevo").maybeSingle();
  if (error) console.error("senkron_gizli okunamadı", error.message);
  gizliCache = data?.deger ?? null;
  return gizliCache;
}

// Brevo hız sınırı (429) gelirse kısa bekleyip tekrar dener (toplu gönderimde gerekli)
async function brevo(url: string, init: RequestInit = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { ...init, headers: H });
    if (r.status !== 429 || i >= 4) return r;
    await new Promise((ok) => setTimeout(ok, 1000 * (i + 1) + Math.random() * 1000));
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function isimler(ad: string | null | undefined) {
  const s = (ad ?? "").trim();
  if (!s || s === "Web bülteni") return {};
  const p = s.split(/\s+/);
  return p.length > 1 ? { FIRSTNAME: p.slice(0, -1).join(" "), LASTNAME: p[p.length - 1] } : { FIRSTNAME: s };
}

Deno.serve(async (req) => {
  try {
    const beklenen = await gizli();
    if (!beklenen || req.headers.get("x-gizli") !== beklenen) return json({ error: "yetkisiz" }, 401);

    const { email: ham, ad, izinli } = await req.json();
    const email = String(ham ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "e-posta yok" }, 400);

    // Kişi Brevo'da var mı? (varsa adını ve bülten listesini korumak için)
    const g = await brevo(`${BREVO}/contacts/${encodeURIComponent(email)}`);
    const mevcut = g.ok ? await g.json() : null;
    const bultende = (mevcut?.listIds ?? []).includes(LIST_IZINLI);

    let listIds: number[] = [];
    if (izinli) listIds = [LIST_IZINLI];
    else if (!bultende) listIds = [LIST_IZINSIZ];

    const attributes = mevcut?.attributes?.FIRSTNAME ? {} : isimler(ad);
    const govde = (attrs: Record<string, string>) =>
      JSON.stringify({ email, attributes: attrs, listIds: listIds.length ? listIds : undefined, updateEnabled: true });

    let r = await brevo(`${BREVO}/contacts`, { method: "POST", body: govde(attributes) });
    if (r.status === 400 && Object.keys(attributes).length) {
      console.warn("brevo 400, isimsiz tekrar", await r.text());
      r = await brevo(`${BREVO}/contacts`, { method: "POST", body: govde({}) });
    }
    if (!r.ok) {
      const t = await r.text();
      console.error("brevo hata", r.status, t);
      return json({ error: "brevo", status: r.status, detay: t }, 502);
    }

    // İzin geldiyse izinsiz listesinden çıkar (orada değilse Brevo hata döner; önemsiz)
    if (izinli && (mevcut?.listIds ?? []).includes(LIST_IZINSIZ)) {
      await brevo(`${BREVO}/contacts/lists/${LIST_IZINSIZ}/contacts/remove`, {
        method: "POST", body: JSON.stringify({ emails: [email] }),
      });
    }

    return json({ ok: true, liste: listIds[0] ?? null });
  } catch (e) {
    console.error("pazarlama-brevo", e);
    return json({ error: String(e) }, 500);
  }
});
