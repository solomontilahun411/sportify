# SPORTIFY — Deployment Guide

## Frontend (Vercel)
1. Push your repository to GitHub (after moving the root React files into `frontend/` if using a separate monorepo folder locally).
2. Import the project in Vercel.
3. Build command: `npm run build`, Output directory: `dist`.
4. Add `VITE_API_URL=https://your-backend.onrender.com/api`.

## Backend (Render)
1. Create a **PostgreSQL** database on Render and copy its connection variables.
2. Create a **Web Service** pointing to `backend/`.
3. Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`
4. Start command: `gunicorn config.wsgi:application`
5. Set environment variables from `backend/.env.example`: `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS`, `DB_*`, `FRONTEND_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
