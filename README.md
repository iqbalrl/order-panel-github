# 📦 NEXUS PR WORKER — Web Panel (PR.SOCIAL API v1) — versi proxy Vercel + token di Vercel (env)

Panel ramping: **1 akun (`irrrlll07`), ambil order satu-satu,
panel cuma menampilkan data API** (tidak membuka target).

> Kenapa sekarang pakai proxy Vercel, bukan Cloudflare?
> 1. `api.pr.social` cuma mengizinkan CORS dari origin `https://pr.social`,
>    jadi halaman github.io tidak bisa memanggilnya langsung.
> 2. Domain `*.workers.dev` (Cloudflare) tidak tembus dari jaringan rumah
>    pengguna (timeout), jadi proxy dipindah ke `*.vercel.app`.
>
> Token disimpan **sekali di Vercel** (Environment Variable `PR_API_TOKEN`,
> di dashboard Vercel — bukan di code GitHub, bukan di halaman). Panel lo
> jadi nggak perlu diisi token lagi. Cara lama tetap bisa: isi kotak API Key
> di panel → token cuma kesimpen di localStorage browser lo lalu diteruskan
> proxy. **Token tidak pernah ditulis di code GitHub mana pun** (menaruhnya
> langsung di `index.html` = token jadi publik, siapa aja bisa nyolong).

```
✓ Get Follow ─┐
              ├─► [🔍 Get Order] ─► github.io (index.html)
✓ Get Like   ─┘        │   + header X-Api-Token (opsional, dari browser)
                       ▼
              proxy Vercel (api/proxy.js)  ← pakai PR_API_TOKEN dari env bila header kosong
                       ▼
              api.pr.social → hasil JSON balik ke panel Hasil
```

## Cara pakai di panel

1. **🔑 API Key**: **kosongkan aja** kalau token sudah diset di Vercel (cara rekomendasi).
   Atau paste token `prsa_...` (dari pr.social/worker/key) → **💾 Simpan** buat mode manual per-browser
2. Matikan **Mode demo**
3. **🔌 Connect/Test** — health OK
4. Klik **✓ Get Follow** atau **✓ Get Like**, terus **🔍 Get Order** — satu order
   diambil untuk `@irrrlll07` (service dicari otomatis di background, ID-nya
   nggak ditampilkan), hasilnya muncul di panel **Hasil** (URL cuma teks data)
5. Kerjakan manual di luar panel sebelum TTL **600 detik** habis, lalu
   **✅ Check** (klik 2× konfirmasi) / **❌ Cancel** (link rusak) / **↩️ Release**
6. Selama satu order aktif, tombol jenis + Get Order terkunci (satu-satu)

## Deploy (2 tempat, keduanya gratis)

### A. Vercel — buat proxy-nya + simpan token (sekali aja)
1. Buka **vercel.com** → **Sign Up / Continue with GitHub** (login pakai akun GitHub lo, gratis, tanpa kartu kredit — pilih plan **Hobby**)
2. **Add New Project** → Import repo ini dari GitHub
3. Klik **Deploy** (default aja, nggak usah ngutak-atik setting)
4. Dapat alamat kayak `https://order-panel-github.vercel.app` — **copy alamat itu**
5. Simpan token sekali: **Settings → Environment Variables** → Name: `PR_API_TOKEN`,
   Value: token `prsa_...` lo → **Add** (pilih **Production**)
6. Biar tokennya kepakai: tab **Deployments** → titik tiga (⋯) di deploy terbaru → **Redeploy**

> File `api/proxy.js` di repo ini yang otomatis jadi endpoint-nya
> (`<alamat-vercel>/api/proxy`). Setelah langkah 5-6, panel nggak perlu
> diisi token lagi — kotak API Key dikosongkan saja.

### B. Pasang alamat Vercel ke panel
Di `index.html` paling atas ada:
```js
const PROXY_BASE = ""; // <-- GANTI INI setelah deploy Vercel
```
Ganti jadi alamat Vercel lo, misal:
```js
const PROXY_BASE = "https://order-panel-github.vercel.app";
```
Save, commit, push. (Vercel + GitHub Pages sama-sama auto-update.)

### C. GitHub Pages — buat halamannya
Push repo ini ke GitHub (Public), lalu **Settings → Pages → Deploy from branch
→ main / (root) → Save**. Live di `https://USERNAME.github.io/NAMA-REPO/`.

## Isi repo

| File | Fungsi |
|---|---|
| `index.html` | Halaman panel (token opsional + trigger) |
| `api/proxy.js` | Serverless function Vercel: CORS bridge ke api.pr.social |
| `README.md` | Dokumen ini |
| `.gitignore` | File yang nggak boleh ke-push |

> File Cloudflare `worker.js` / `wrangler.toml` dari versi sebelumnya tidak
> disertakan lagi (versi lama tetap ada di ZIP Drive sebelumnya + history git).

## 🧪 Mode demo

Checkbox **Mode demo** (default): semua tombol jalan pakai data palsu yang
bentuknya mengikuti API asli. Buat cek UI tanpa token/proxy.

## ⚠️ Keamanan token

**Cara rekomendasi (token di Vercel env):**
- Token cuma ada di dashboard Vercel lo (Environment Variables) — **tidak
  kelihatan** di code GitHub maupun di source halaman panel.
- Tapi alamat proxy `*.vercel.app` lo bersifat publik: siapa pun yang tahu
  alamat itu bisa numpang manggil proxy (tokennya sendiri nggak kelihatan,
  tapi kuota token lo yang kepakai). Jadi jangan share link panel/proxy lo
  ke sembarang orang.
- Ganti token di Vercel kapan aja: ubah nilai `PR_API_TOKEN` → Redeploy.

**Cara manual (token di browser panel):**
- Token cuma di **localStorage browser ini**. Siapa pun yang bisa buka browser
  profil lo bisa ngambilnya — jadi **jangan pakai di komputer publik**, dan
  jangan screenshot pas token kebuka (tombol 👁️).
- Hapus token dari browser kapan aja pakai tombol 🗑️ Hapus di panel.

**Jangan pernah** nulis token langsung ke `index.html`/code GitHub: halaman
GitHub Pages itu publik, tokennya langsung kelihatan siapa aja yang buka
source-nya. Kalau token pernah kebagikan, minta rotate ke Support PR.SOCIAL.

## 🔧 Troubleshooting

| Gejala | Penyebab umum |
|---|---|
| `proxy_not_configured` | `PROXY_BASE` di index.html masih kosong |
| `api_token_missing` / `api_token_invalid` dari proxy | Token belum ada dua-duanya → set `PR_API_TOKEN` di Vercel + Redeploy, atau isi kotak API Key + 💾 Simpan |
| `api_token_invalid` | Token salah format (harus diawali `prsa_`) / sudah di-rotate |
| `account_not_linked` | `irrrlll07` belum ter-link ke API key ini (link via app NEXUS lama) |
| `service_not_resolved` | Match service IG ≠ 1 di /services — coba lagi sebentar |
| `empty` / `flood` + `retry_after` | Tunggu detiknya, jangan spam Get Order |
| `order_not_taken` | Expired 600s / sudah dilepas → Get Order baru |
| Failed to fetch | Proxy Vercel belum deploy / alamat salah / koneksi internet |
| Pages 404 | Pages belum aktif / tunggu ±1 menit / folder bukan root |

Selamat ngoding bro. 🎉
