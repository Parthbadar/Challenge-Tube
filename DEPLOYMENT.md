# ChallengeTube Deployment Guide

## 1. Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set:
- `MONGO_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: Strong random secret (e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
- `YOUTUBE_API_KEY`: YouTube Data API v3 key
- `CORS_ORIGIN`: Your deployed frontend URL (comma-separated if multiple, e.g. `https://challengetube.vercel.app`)
- `NODE_ENV`: `production`
- `PORT`: Provided automatically by Render / Railway

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env` and set:
- `VITE_API_URL`: Deployed backend API base URL including `/api` (e.g. `https://challengetube-api.onrender.com/api`)

---

## 2. Deploy Backend (Render / Railway)
1. Root Directory: `backend`
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Add the environment variables above.
5. Verify health check: `GET https://<your-backend>/api/health` → `{ "status": "ok", "database": "connected" }`

---

## 3. Deploy Frontend (Vercel / Netlify)
1. Root Directory: `frontend`
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Add `VITE_API_URL` environment variable.
5. SPA routing is pre-configured via `frontend/vercel.json` (Vercel) and `frontend/public/_redirects` (Netlify).

---

## 4. Security Checklist
- [x] Security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Powered-By` removed)
- [x] Rate limiting on `/api/auth/*` (40 requests / 15 min per IP)
- [x] Configurable CORS allowlist via `CORS_ORIGIN`
- [x] Regex escaping on challenge & video search endpoints
- [x] `http://` / `https://` protocol validation on submitted solution URLs
- [x] Input validation & minimum password length on registration
- [x] `password` excluded from profile/leaderboard/populated queries
- [x] MongoDB ObjectId validation on parameterized routes
- [x] Request body size limit (`1mb`) and global error handler hiding stack traces in production
- [x] Never commit `.env` files (use `.env.example` templates)
