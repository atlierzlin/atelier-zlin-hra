import { getStore } from "@netlify/blobs";

const clean = (n) => String(n ?? "").replace(/\s+/g, " ").trim().slice(0, 16);
const keyOf = (n) => clean(n).toLowerCase();
const top = (all) => Object.values(all).sort((a, b) => b.s - a.s).slice(0, 5);

export default async (req) => {
  const store = getStore("atelier-zlin");
  const all = (await store.get("scores", { type: "json" })) || {};

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return new Response("Bad JSON", { status: 400 }); }
    const n = clean(body.n), s = Math.round(Number(body.s)), l = Math.round(Number(body.l));
    if (!n || !Number.isFinite(s) || s < 0 || s > 5000000 || !Number.isFinite(l) || l < 1 || l > 500)
      return new Response("Invalid score", { status: 400 });
    const k = keyOf(n);
    if (!all[k] || all[k].s < s) {
      all[k] = { n, s, l, t: Date.now() };
      const keep = Object.entries(all).sort((a, b) => b[1].s - a[1].s).slice(0, 200);
      await store.setJSON("scores", Object.fromEntries(keep));
      return Response.json(top(Object.fromEntries(keep)));
    }
  } else if (req.method !== "GET") {
    return new Response("Method not allowed", { status: 405 });
  }
  return Response.json(top(all), { headers: { "Cache-Control": "no-store" } });
};

export const config = { path: "/api/scores" };
