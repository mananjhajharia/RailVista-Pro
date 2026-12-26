# RailVista Motion • Cloudflare Pages + Vercel + Neon

Use new projects. Leave Render and your existing Pages projects running. Start with a separate Neon branch made from your Motion database or a new empty Neon project. An empty project starts without accounts. Sharing the production URL for the database means writes affect Render too. The API creates missing tables and an index on startup. Never commit credentials.

## 1. GitHub
Create a private repository. Upload this folder's contents, including backend and public. Keep package.json at the top level. No ZIP inside the repository.

## 2. Vercel
Import the repository as a new project. Set Root Directory to backend, framework FastAPI, default build settings. Use the free Hobby plan for a personal, non-commercial project. Generate a random secret in macOS Terminal with openssl rand -hex 32. Keep it private in a password manager. Add these production environment variables before deploying.

| Name | Value |
|---|---|
| DATABASE_URL | Neon pooled PostgreSQL URL including SSL parameters. Both postgresql:// and postgresql+psycopg:// are accepted. |
| PROXY_SECRET | Your generated 64 characters |
| RAILRADAR_API_KEY | Your existing private key for live enquiries |

Leave RV_ADMIN unset. Deploy and copy the stable production HTTPS address ending in .vercel.app without a trailing slash. A direct visit should return HTTP 403 with “Use the RailVista website.” This is intentional. The Pages proxy needs to reach production without a Vercel login.

## 3. Cloudflare Pages
Create a NEW Pages project via Direct Upload. Pick an unused name such as railvista-motion. Upload the separately supplied RailVistaPages.zip intact. To regenerate it locally run npm ci and npm run build using Node 22. Zip the contents inside dist with _worker.js at the archive root.
Under Settings → Variables and Secrets → Production add API_ORIGIN as text with the exact Vercel URL, and PROXY_SECRET as an encrypted secret with the same value as Vercel. Redeploy the same Pages ZIP after saving. No D1 binding. Do not put any keys into VITE variables.
Alternatively connect a new Pages project to the same GitHub repo, root directory blank, build command npm run build and output dist. Set the same two production variables. Use one Pages method.

## 4. Check the public Pages URL
Register a test user, try a sample journey, book a practice seat with fictional details, refresh, download the PDF, then cancel. Test train 14710 separately. Check RailRadar quota if live enquiries fail. Test again after idle time before putting the URL on a CV. Static files load independently. Login and data can still wait for Python and PostgreSQL. No actual rail reservations or payments.
A setup error means check Pages variables and redeploy. For a 403 on login check both secrets. For a 502 check API_ORIGIN, Vercel logs, database credentials and production deployment protection. No uptime or cost guarantee. Stay within free quotas and configure rate limits before wider sharing.

## Local tests
With no hosting variables set, install backend/requirements.txt in a virtual environment. From repository root run npm ci, npm run build, node proxy.test.mjs, then (cd backend && python -m pytest). Run python -m uvicorn backend.server:app --port 8000 from root. In a second terminal run npx playwright install chromium then npm test. Local SQLite is for testing. Use only fictional data.
