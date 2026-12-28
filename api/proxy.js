/* ============================================================
   Vercel Serverless Function — CORS proxy ke PR.SOCIAL API
   ------------------------------------------------------------
   Kenapa perlu ini?
   - api.pr.social cuma mengizinkan CORS dari origin
     https://pr.social, jadi halaman GitHub Pages (github.io)
     tidak bisa membaca responsnya langsung.
   - Domain workers.dev (Cloudflare) terblokir/tidak tembus
     dari jaringan rumah pengguna, jadi proxy dipindah ke
     Vercel (*.vercel.app).

   Token ada 2 sumber, urutannya:
   1. Header X-Api-Token dari panel (kolom API Key manual,
      tersimpan hanya di localStorage browser pengguna), atau
   2. Environment Variable PR_API_TOKEN di dashboard Vercel
      (Settings → Environment Variables) — cara rekomendasi,
      panel tidak perlu diisi token sama sekali.
   Token pilihan pertama yang valid diteruskan sebagai
   api_token ke api.pr.social. Token TIDAK ditulis di code.

   Deploy: import repo ini ke Vercel (vercel.com > Add New
   Project > Import GitHub repo) — file ini otomatis jadi
   endpoint /api/proxy. Untuk cara env: isi PR_API_TOKEN di
   Settings → Environment Variables (Production), lalu Redeploy.

   Panel memanggil:
     GET https://<project>.vercel.app/api/proxy?path=/services
     Header: X-Api-Token: prsa_xxx   (opsional bila env diset)
   ============================================================ */

const PR_BASE = "https://api.pr.social/api/v1";
const ALLOWED_PATHS = new Set([
  "/health",
  "/services",
  "/getOrder",
  "/check",
  "/cancel",
  "/ignore",
]);

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "X-Api-Token, Content-Type");
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(obj));
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "X-Api-Token, Content-Type");

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== "GET") {
    sendJson(res, 405, { error: "method_not_allowed" });
    return;
  }

  const url = new URL(req.url || "/", "http://localhost");
  const path = url.searchParams.get("path") || "";

  if (!ALLOWED_PATHS.has(path)) {
    sendJson(res, 404, { error: "not_found", message: "path tidak diizinkan: " + path });
    return;
  }

  const target = new URL(PR_BASE + path);
  // Teruskan semua param kecuali path & api_token (token masuk lewat header)
  for (const [k, v] of url.searchParams.entries()) {
    if (k === "path" || k === "api_token") continue;
    target.searchParams.set(k, v);
  }

  if (path !== "/health") {
    const token =
      req.headers["x-api-token"] ||
      url.searchParams.get("api_token") ||
      process.env.PR_API_TOKEN ||
      "";
    if (!token || !String(token).startsWith("prsa_")) {
      sendJson(res, 400, {
        error: "api_token_invalid",
        message: "Token belum ada / format salah. Isi API Key (prsa_...) di panel lalu Simpan, ATAU set Environment Variable PR_API_TOKEN di Vercel lalu Redeploy.",
      });
      return;
    }
    target.searchParams.set("api_token", String(token));
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: { "User-Agent": "NEXUS-PR-Worker/0.3.1", Accept: "application/json" },
    });
    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "application/json");
    res.end(text);
  } catch (err) {
    sendJson(res, 502, { error: "upstream_unreachable", message: err.message });
  }
}
