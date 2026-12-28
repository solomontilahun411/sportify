#!/usr/bin/env bash
set -o errexit

pip install --upgrade pip
pip install -r requirements.txt
python manage.py collectstatic --noinput
python manage.py makemigrations accounts categories products carts wishlist orders payments reviews inventory coupons --noinput
python manage.py migrate --noinput
python manage.py ensure_schema
python manage.py seed_products
