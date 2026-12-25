# Earnifier 2.0

> **"Let AI Sell, You Earn."**

AI-powered smart agriculture platform for India — helping farmers make informed decisions, buy farm inputs, and sell their own produce.

## Project Structure

```
earnifier/
  frontend/src/{components,pages,layouts,hooks,services,locales,types,assets}
  backend/app/{api,schemas,services,database}
  backend/ml/{crop,disease,price,fertilizer}
  backend/datasets/
  backend/tests/
  README.md  .gitignore  .env.example
```

## Phase Status

- **Phase 1 — Homepage, Design System & Auth:** In progress / setup
  - Design tokens (`#0B1F17`, `#123D2B`, `#22C55E`, `#A3E635`, `#F5F7F2`, `#07130E`), Inter + Noto Sans Devanagari fonts
  - English, Hindi, and Marathi translations (`frontend/src/locales/`)
  - Home, About Us, AI Tools overview, Sign Up / Login / Reset Password / Profile, Protected Route placeholders
  - FastAPI backend skeleton, Supabase JWT verification, strict Row Level Security (RLS) migration
- **Phase 2 — Crop Recommendation:** Planned (awaiting dataset approval)
- **Phase 3 — Disease Detection:** Planned (awaiting dataset approval)
- **Phase 4 — Farmer Dashboard:** Planned
- **Phase 5 — Price Prediction & Fertilizer Recommendation:** Planned
- **Phase 6 — Marketplace, Supplier Connect, Admin, Weather & Chatbot:** Planned

## Quick Setup (Beginner Guide)

### Prerequisites
- **Python 3.14+** (already installed)
- **Node.js 22+ LTS** (install via `winget install OpenJS.NodeJS.LTS` or from https://nodejs.org)
- **Git** (already installed)
- **Supabase account** (free tier works: https://supabase.com)

### 1. Environment Variables
Copy `.env.example` into two files:
- `backend/.env` — fill in `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `ALLOWED_ORIGINS`
- `frontend/.env` — fill in `VITE_API_BASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

**Never** put a `service_role` key inside `frontend/.env` or commit `.env` files to Git.

### 2. Supabase Database Setup (Phase 1)
1. Open your Supabase project → **SQL Editor**.
2. Paste the contents of `backend/app/database/migrations/001_phase1_profiles.sql` and click **Run**.
3. This creates `profiles` and `farmer_locations` with strict Row Level Security (RLS).
4. Admin accounts **cannot** be created through public sign-up. To promote your own account to Admin, run in SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin', is_approved = true WHERE id = '<your-user-uuid>';
   ```

### 3. Run the Backend
```powershell
cd backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: `http://localhost:8000/api/health`
API docs: `http://localhost:8000/docs`

### 4. Run Backend Tests
```powershell
cd backend
.\.venv\Scripts\pytest -v
```

### 5. Run the Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 6. Frontend Checks & Build
```powershell
cd frontend
npm run typecheck
npm run lint
npm run test
npm run build
```

## Translations Review
See `frontend/src/locales/TRANSLATION_REVIEW.md` for Hindi and Marathi strings that should be reviewed by a native speaker before public launch.
