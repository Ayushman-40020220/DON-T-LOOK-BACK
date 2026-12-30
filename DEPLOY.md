# Deploying DON'T LOOK BACK Online

This project is pre-configured for **single-URL production deployment**: `server/index.mjs` serves both the built 3D frontend (`dist/`) AND the real-time Socket.IO 2–4 player co-op server on the same HTTPS URL.

## Option A: Deploy to Render (Recommended — Free Tier, Supports WebSockets)

1. Push this project to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial release: DON'T LOOK BACK"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USER>/<YOUR_REPO>.git
   git push -u origin main
   ```
2. Go to https://dashboard.render.com → **New** → **Blueprint** (or **Web Service**).
3. Connect your GitHub repository.
4. Render automatically detects `render.yaml`:
   - Build Command: `npm install && npm run build`
   - Start Command: `node server/index.mjs`
   - Health Check: `/api/health`
5. Click **Apply / Create Web Service**.
6. Wait ~2 minutes — Render gives you a live HTTPS URL (e.g. `https://dont-look-back.onrender.com`). Share that link with anyone!

## Option B: Deploy with Docker (Railway / Fly.io / Cloud Run)

Build and test the production container locally:
```bash
docker build -t dont-look-back .
docker run -p 3001:3001 dont-look-back
```
Then open `http://localhost:3001` (both the 3D game and Socket.IO co-op run on port `3001`).

- **Railway**: New Project → Deploy from GitHub Repo (auto-detects `Dockerfile`).
- **Fly.io**: `fly launch` → `fly deploy`.
- **Google Cloud Run**: `gcloud run deploy dont-look-back --source . --allow-unauthenticated --port 3001`.

## Optional Environment Variables
- `CORS_ORIGIN` — Lock down to your production domain (defaults to `*`).
- `DATABASE_URL` — Optional PostgreSQL connection string (uses `server/db.sql`).
