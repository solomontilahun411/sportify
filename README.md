# SPORTIFY — Premium Sportswear E-Commerce Platform

An original black-and-white sportswear e-commerce application built with **React + Vite + Tailwind CSS** and a complete **Django REST Framework + PostgreSQL** backend scaffold.

## Repository Layout
```text
.
├── src/                # Live React + Vite frontend (kept at root for preview hosting)
├── backend/            # Django 5 + DRF + JWT + PostgreSQL REST API
│   ├── config/
│   ├── accounts/       # Custom User, UserProfile, Address, JWT auth
│   ├── categories/
│   ├── products/       # Product, ProductImage, ProductVariant, filters
│   ├── carts/
│   ├── wishlist/
│   ├── orders/         # Order, OrderItem, atomic checkout service
│   ├── payments/       # Stripe PaymentIntent + verified webhook
│   ├── reviews/
│   ├── inventory/      # Low-stock tracking & audit movements
│   └── coupons/
├── database/           # PostgreSQL schema.sql & seed_data.json
├── docs/               # API documentation & Vercel/Render deployment guide
├── docker-compose.yml  # Local PostgreSQL + Django container stack
└── Dockerfile
```

## Quick Start

### Frontend (Local)
```bash
npm install
npm run dev
```

### Backend (Django + PostgreSQL)
```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

Or launch PostgreSQL + Django with Docker:
```bash
docker compose up --build
```

## Demo Storefront Credentials (Browser Preview)
- **Customer**: `alex.mercer@example.com` / `password123`
- **Admin**: `admin@sportify.store` / `admin123`
- **Promo Codes**: `SPORTIFY10`, `WINTER20`, `FREESHIP`
