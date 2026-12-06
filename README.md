# 🦋 Sylva Portfolio OS

**Bioluminescent Creative OS Portfolio + Private App Control Room** — turn any GitHub profile into an interactive macOS-inspired portfolio & live uptime dashboard in seconds.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdaohuynh05%2Fsylva-portfolio-os&project-name=my-portfolio-os&env=GITHUB_USERNAME,STUDIO_PASSWORD,SESSION_SECRET&envDescription=Set%20GITHUB_USERNAME%20to%20auto-import%20your%20profile%20%26%20repos%2C%20plus%20STUDIO_PASSWORD%20and%20SESSION_SECRET%20for%20%2Fstudio.)

- **Live Demo:** https://daohuynhporfolio.vercel.app
- **Instant Try (Paste Your GitHub):** https://daohuynhporfolio.vercel.app/try

---

## ✨ Highlights

- **Zero-Config GitHub Auto-Import:** Paste `https://github.com/<username>` (or set `GITHUB_USERNAME`) to automatically populate your Avatar, Bio, Tech Stack, Live URLs, Stars, and Categories.
- **Instant Live Generator (`/try` & `/try/[username]`):** Anyone can preview their own Creative OS Portfolio live in 2 seconds before deploying.
- **Bioluminescent Forest Creative OS (`/`):**
  - 60fps Canvas glowing butterflies, fireflies & botanical petal bursts radiating from every app launch origin (`requestAnimationFrame` + `useRef`, zero React re-renders).
  - Spring-physics magnifying **macOS Dock** & draggable floating glassmorphic multi-windows with Genie-like launch emergence.
  - 3D tilt hover cards with dynamic mouse spotlights & 24h latency sparklines.
  - Subtle **Web Audio API** synthesized sound effects (with mute toggle), **VI / EN** live language switcher, and `Ctrl+K` **Spotlight Command Palette**.
- **Private Studio Control Room (`/studio`):**
  - Protected by signed HMAC-SHA256 HTTP-only session cookies.
  - **1-Click GitHub Import Modal** (import an entire profile or a single repo with checkboxes).
  - **Live HTTP Health Check** (parallel ping with SSRF protection, HTTP status, latency ms & 24h uptime bars).
  - **Public / Private** project visibility toggle, internal notes, domain expiry alerts, 7-day traffic analytics, and profile/password editor.
- **Dual-Mode Architecture:**
  - **Zero-DB Mode:** Set only `GITHUB_USERNAME` — runs straight from GitHub API with 1-hour server caching.
  - **Full Studio Mode:** Add a free **Neon Postgres** `DATABASE_URL` — unlocks full CRUD, `/studio`, Health Monitoring, and Analytics.

---

## 🚀 Quick Deploy (1 Minute)

1. Click **Deploy with Vercel** above.
2. Enter your `GITHUB_USERNAME` (e.g. `daohuynh05`), choose a `STUDIO_PASSWORD`, and set any random string for `SESSION_SECRET`.
3. *(Optional — for `/studio` CRUD & Uptime Monitoring)* Connect **Neon Postgres** (free tier) from the Vercel Marketplace so `DATABASE_URL` is added automatically.
4. Visit your live site — your GitHub profile and repositories will auto-populate on first load!

---

## 🛠️ Local Development

```bash
git clone https://github.com/daohuynh05/sylva-portfolio-os.git
cd sylva-portfolio-os
npm install
cp .env.example .env.local
# Edit .env.local with your GITHUB_USERNAME (and optional Neon DATABASE_URL)
npm run dev
```

Open `http://localhost:3000` (Portfolio OS), `http://localhost:3000/try` (GitHub Generator), and `http://localhost:3000/studio` (Control Room).

---

## ⚙️ Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GITHUB_USERNAME` | Recommended | Your GitHub username (or profile URL) for Zero-DB mode & initial auto-seeding |
| `DATABASE_URL` | Optional | Neon Postgres connection string to enable `/studio`, CRUD, Health Logs & Analytics |
| `STUDIO_PASSWORD` | Optional | Owner password for `/studio` login (changeable inside Studio Settings) |
| `SESSION_SECRET` | Optional | Random secret key used to sign `/studio` HTTP-only session cookies |
| `GITHUB_TOKEN` | Optional | GitHub Personal Access Token to raise GitHub API rate limit from 60/hr to 5,000/hr |

---

## 🧱 Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Styling & Motion:** Tailwind CSS v4, Framer Motion, Lucide Icons, HTML5 Canvas & Web Audio API
- **Database & ORM:** Neon Serverless Postgres (`@neondatabase/serverless`) + Drizzle ORM
- **Validation:** Zod

---

## 📄 License

MIT © [Dao Huynh (@daohuynh05)](https://github.com/daohuynh05)
