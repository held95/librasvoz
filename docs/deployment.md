# Deployment Guide

## Overview

| Service | Platform | URL |
|---------|----------|-----|
| Frontend (Next.js) | Vercel | `https://librasvoz.vercel.app` |
| Backend (FastAPI + PyTorch) | Render.com | `https://librasvoz-api.onrender.com` |

---

## Frontend: Vercel

### Initial Setup

1. Push to GitHub: `git push origin main`
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import the repository
4. Set **Root Directory** to `frontend`
5. Add environment variables:
   - `NEXT_PUBLIC_API_URL` = `https://librasvoz-api.onrender.com`
6. Deploy

### Every Push

Vercel automatically deploys on push to `main`. Preview deployments on PRs.

---

## Backend: Render.com

### Initial Setup

1. Go to [render.com/new/web-service](https://render.com/new/web-service)
2. Connect your GitHub repository
3. Configuration:
   - **Runtime**: Docker
   - **Dockerfile Path**: `backend/Dockerfile`
   - **Root Directory**: `backend`
4. Environment Variables:
   - `ANTHROPIC_API_KEY` = your Claude API key
   - `GROQ_API_KEY` = your Groq API key
   - `APP_ENV` = `production`
   - `CORS_ORIGINS` = `https://librasvoz.vercel.app`
   - `WHISPER_MODEL_SIZE` = `base`
5. Deploy

### First Deploy Notes

- Whisper `base` model (~145MB) downloads on first startup → takes ~3-5 min
- PyTorch CPU build is included in Docker image
- Free tier: 512MB RAM, spins down after 15min inactivity (cold start ~30s)

### Deploy Hook (for CI)

In Render dashboard → Service → "Deploy Hook" → copy URL → add as `RENDER_DEPLOY_HOOK_URL` in GitHub Secrets

---

## Local Development

```bash
# Backend
cd backend
cp .env.example .env
# Edit .env: add ANTHROPIC_API_KEY and GROQ_API_KEY
pip install -r requirements.txt
python -m spacy download pt_core_news_sm
uvicorn app.main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open: http://localhost:3000

---

## Smoke Test

After deployment, verify:

1. `GET https://librasvoz-api.onrender.com/api/health` → `{"status":"ok"}`
2. Open `https://librasvoz.vercel.app`
3. Hold record button → say "Boa tarde"
4. Verify transcript appears
5. Verify avatar animates
6. Verify cultural panel shows

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Backend "spinning up" delay | Expected on free Render tier. First request after 15min inactivity takes ~30s |
| Whisper fails | Check `WHISPER_MODEL_SIZE=base` (not `large`) on free tier |
| CORS error | Verify `CORS_ORIGINS` in Render env vars matches Vercel URL exactly |
| Avatar not showing | Check browser console for WebGL errors. Try Chrome/Firefox |
| "Backend offline" badge | Backend may be sleeping. Wait 30s and try again |
