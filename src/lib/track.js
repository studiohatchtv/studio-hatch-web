import { supabase } from "./supabase.js";

// Stable per-browser id for not-yet-identified visitors. When a visitor later
// logs in (e.g. in the app), events can be stitched to their profile by this id.
const AID_KEY = "hatch_aid";
function getAnonId() {
  try {
    let id = localStorage.getItem(AID_KEY);
    if (!id) {
      id =
        (crypto.randomUUID && crypto.randomUUID()) ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(AID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

// Fire-and-forget event tracking. Never throws / never blocks the UI.
// On the website every visitor is anonymous, so we tag with anonymous_id.
export async function track(eventType, properties = {}) {
  try {
    await supabase.from("events").insert({
      anonymous_id: getAnonId(),
      event_type: eventType,
      properties,
      source: "web",
    });
  } catch {
    // tracking is best-effort; swallow errors
  }
}
