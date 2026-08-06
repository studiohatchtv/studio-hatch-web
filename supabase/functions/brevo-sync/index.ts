// Supabase Edge Function: newsletter_subscribers -> Brevo contact sync
//
// Triggered by a Database Webhook on INSERT into public.newsletter_subscribers.
// Adds/updates the contact in Brevo. The Brevo API key stays server-side as a
// Supabase secret and is never exposed to the website bundle.
//
// Required secrets (set in Supabase dashboard or `supabase secrets set`):
//   BREVO_API_KEY  - Brevo API v3 key (keep secret)
//   BREVO_LIST_ID  - numeric id of the Brevo list to add contacts to
//
// Deploy via Supabase dashboard (Edge Functions -> create) or CLI.
// Then create a Database Webhook: table newsletter_subscribers, event INSERT,
// type "Supabase Edge Functions" -> brevo-sync.

const BREVO_API_KEY = Deno.env.get("BREVO_API_KEY") ?? "";
const BREVO_LIST_ID = Number(Deno.env.get("BREVO_LIST_ID") ?? "0");

Deno.serve(async (req) => {
  try {
    const payload = await req.json();
    // Supabase webhook sends { type, table, record, ... }; support raw too.
    const record = payload.record ?? payload;
    const email = record?.email;

    if (!email) {
      return new Response(JSON.stringify({ error: "no email" }), { status: 400 });
    }

    const res = await fetch("https://api.brevo.com/v3/contacts", {
      method: "POST",
      headers: {
        "api-key": BREVO_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email,
        attributes: {
          LANG: record.lang ?? "tr",
          SOURCE: record.source ?? "website",
        },
        listIds: BREVO_LIST_ID ? [BREVO_LIST_ID] : undefined,
        updateEnabled: true, // update if the contact already exists
      }),
    });

    // 201 = created, 204 = updated. "Contact already exist" (400) is harmless.
    if (!res.ok && res.status !== 204) {
      const body = await res.text();
      console.error("brevo error", res.status, body);
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    console.error("brevo-sync failed", e);
    return new Response(JSON.stringify({ error: String(e) }), { status: 500 });
  }
});
