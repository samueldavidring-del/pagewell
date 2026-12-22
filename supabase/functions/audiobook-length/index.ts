// Looks up how long an audiobook is, from Hardcover (https://hardcover.app).
// POST { title, author } with a signed-in user's token -> { minutes: number | null, cached: boolean }
// Needs the secret HARDCOVER_TOKEN. Turn "Verify JWT" off for this function: it checks the user itself.
const URL_ = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const HC_TOKEN = (Deno.env.get("HARDCOVER_TOKEN") || "").replace(/^Bearer\s+/i, "").trim();
const FOUND_DAYS = 180, MISSING_DAYS = 14;

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const norm = (s: unknown) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/^(the|a|an) /, "");
const mainTitle = (s: unknown) => norm(String(s || "").split(/:\s| \(/)[0]);
const surname = (s: unknown) => norm(String(s || "").split(/,|&| and /)[0]).split(" ").pop() || "";

// deno-lint-ignore no-explicit-any
function pickMinutes(editions: any[], title: string, author: string): number | null {
  const full = norm(title), main = mainTitle(title), last = surname(author);
  const ok = editions.filter((e) => {
    const m = e.audio_seconds / 60;
    if (!(m >= 10 && m <= 12000)) return false;
    // a different book that only shares a title, or an abridgement or dramatization, has a different length
    const note = norm([e.title, e.edition_information].join(" "));
    if (/\babridged\b/.test(note) || /dramati[sz]|summary of|full cast adaptation/.test(note)) return false;
    const names = (e.book?.contributions || []).map((c: any) => norm(c.author?.name).split(" "));
    if (last && !names.some((n: string[]) => n.includes(last))) return false;
    const t = e.book?.title;
    return norm(t) === full || mainTitle(t) === main;
  });
  // the recording most people have
  ok.sort((a, b) => (b.users_count || 0) - (a.users_count || 0));
  return ok.length ? Math.round(ok[0].audio_seconds / 60) : null;
}

async function hardcover(query: string, variables: unknown) {
  const r = await fetch("https://api.hardcover.app/v1/graphql", {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", authorization: "Bearer " + HC_TOKEN, "user-agent": "Pagewell audiobook lengths (pagewellapp.com)" },
    body: JSON.stringify({ query, variables }),
  });
  if (!r.ok) throw Object.assign(new Error("Hardcover " + r.status), { status: r.status });
  const j = await r.json();
  if (j.errors) throw new Error("Hardcover: " + JSON.stringify(j.errors).slice(0, 300));
  return j.data;
}

async function lookUp(title: string, author: string) {
  const s = await hardcover(`query ($q: String!) { search(query: $q, query_type: "Book", per_page: 5, page: 1) { ids } }`, { q: (title.split(/:\s| \(/)[0] + " " + author).trim() });
  const ids = (s.search?.ids || []).map(Number).filter((n: number) => n > 0);
  if (!ids.length) return null;
  const e = await hardcover(`query ($ids: [Int!]!) { editions(where: {book_id: {_in: $ids}, reading_format_id: {_in: [2, 3]}, audio_seconds: {_gt: 0}}, order_by: {users_count: desc}, limit: 50) { title edition_information audio_seconds users_count book { title contributions { author { name } } } } }`, { ids });
  return pickMinutes(e.editions || [], title, author);
}

const db = (path: string, init: RequestInit = {}) => fetch(URL_ + "/rest/v1/audiobook_lengths" + path, { ...init, headers: { apikey: SERVICE, authorization: "Bearer " + SERVICE, "Content-Type": "application/json", ...(init.headers || {}) } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply(405, { error: "POST only" });
  // signed-in people only, so strangers can't use up the daily allowance
  const auth = req.headers.get("authorization") || "";
  const who = await fetch(URL_ + "/auth/v1/user", { headers: { apikey: SERVICE, authorization: auth } });
  if (!auth || !who.ok) return reply(401, { error: "Sign in first" });

  const body = await req.json().catch(() => ({}));
  const title = String(body?.title || "").trim().slice(0, 200), author = String(body?.author || "").trim().slice(0, 120);
  if (!norm(title)) return reply(400, { error: "Title needed" });
  const key = norm(title) + "|" + surname(author);

  const hit = await db("?select=minutes,checked_at&key=eq." + encodeURIComponent(key));
  const row = hit.ok ? (await hit.json())[0] : null;
  if (row && Date.now() - Date.parse(row.checked_at) < (row.minutes ? FOUND_DAYS : MISSING_DAYS) * 864e5) return reply(200, { minutes: row.minutes, cached: true });

  if (!HC_TOKEN) return reply(503, { error: "HARDCOVER_TOKEN isn't set" });
  try {
    const minutes = await lookUp(title, author);
    const saved = await db("?on_conflict=key", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ key, minutes, checked_at: new Date().toISOString() }) });
    if (!saved.ok) console.error("Couldn't save the length", saved.status, await saved.text());
    return reply(200, { minutes, cached: false });
  } catch (e) {
    console.error(String(e));
    if (row?.minutes) return reply(200, { minutes: row.minutes, cached: true }); // an old answer beats none
    return reply((e as { status?: number }).status === 429 ? 429 : 502, { error: "Lookup failed" });
  }
});
