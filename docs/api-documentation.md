# SPORTIFY — Architecture & API Documentation

## Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router DOM, Lucide Icons
- **Backend**: Python 3.12, Django 5, Django REST Framework, SimpleJWT, django-filter
- **Database**: PostgreSQL 16
- **Payments**: Cash on Delivery + Server-side Stripe PaymentIntent & verified webhook

## Key API Endpoints
| Area | Method & Path | Description |
|------|---------------|-------------|
| Auth | `POST /api/accounts/register/` | Register customer account |
| Auth | `POST /api/accounts/login/` | Obtain JWT access & refresh tokens |
| Auth | `GET/PATCH /api/accounts/me/` | Read or update current user profile |
| Catalog | `GET /api/products/` | Filter (`gender`, `sport`, `category`, `size`, `color`, `min_price`, `max_price`), search, sort |
| Catalog | `GET /api/products/<slug>/` | Product detail with images and variants |
| Cart | `GET /api/carts/` | Get authenticated user cart |
| Cart | `POST /api/carts/add_item/` | Add product variant to cart |
| Wishlist | `GET/POST /api/wishlist/` | Manage saved wishlist products |
| Orders | `POST /api/orders/` | Atomically create order from cart |
| Orders | `PATCH /api/orders/<id>/` | Admin order status updates |
| Payments | `POST /api/payments/create-intent/` | Server-side Stripe PaymentIntent |
| Payments | `POST /api/payments/webhook/stripe/` | Verified Stripe webhook handler |
| Reviews | `GET/POST /api/reviews/` | List or submit product reviews |
| Inventory | `GET /api/inventory/low-stock/` | Admin low-stock alerts |
| Coupons | `POST /api/coupons/validate/` | Validate promo codes |
