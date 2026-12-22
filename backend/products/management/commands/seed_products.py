"""
Idempotent Django management command to seed SPORTIFY categories, products,
variants, images, coupons, and demo accounts into PostgreSQL.

Usage:
    python manage.py seed_products
"""
from decimal import Decimal
import os
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import UserProfile
from categories.models import Category
from coupons.models import Coupon
from products.models import Product, ProductImage, ProductVariant
from reviews.models import Review

User = get_user_model()

SEED_CATEGORIES = [
    ("Running Shoes", "running-shoes", "Carbon-plated race shoes and everyday distance trainers."),
    ("Basketball Shoes", "basketball-shoes", "Low-cut court silhouettes engineered for traction and bounce."),
    ("Lifestyle Sneakers", "lifestyle-sneakers", "Minimalist retro suede and leather terrace sneakers."),
    ("Sportswear", "sportswear", "Heavyweight knit jackets, shells, and relaxed warm-ups."),
    ("Training Clothes", "training-clothes", "Sweat-wicking compression layers and gym trainers."),
    ("Accessories", "accessories", "Ballistic nylon duffels and everyday athletic packs."),
]

SEED_COUPONS = [
    ("SPORTIFY10", "percent", Decimal("10.00"), Decimal("50.00")),
    ("WINTER20", "percent", Decimal("20.00"), Decimal("120.00")),
    ("FREESHIP", "shipping", Decimal("0.00"), Decimal("0.00")),
]

SEED_PRODUCTS = [
    {
        "sku": "SP-AR-101",
        "slug": "apex-retro-low",
        "name": "Apex Retro Low",
        "subtitle": "Suede lifestyle terrace sneaker",
        "description": "Brushed warm-taupe suede with crisp geometric chevron overlays and a full-length gum rubber cupsole.",
        "category": "lifestyle-sneakers",
        "sport": "outdoor",
        "gender": "unisex",
        "price": Decimal("110.00"),
        "original_price": Decimal("135.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": ["Full-grain brushed suede upper", "Gum rubber cupsole", "Weight: 318 g"],
        "image_url": "/src/assets/images/hero_sportify_sneaker_1797675908838.jpg",
        "sizes": ["US 7", "US 8", "US 9", "US 10", "US 11", "US 12"],
        "colors": [("Taupe / Chalk", "#8B7968"), ("Core Black", "#141414")],
        "stock": 12,
    },
    {
        "sku": "SP-VC-204",
        "slug": "velocity-carbon-pro",
        "name": "Velocity Carbon Pro",
        "subtitle": "Race-day carbon-plated running shoe",
        "description": "Dual-density nitrogen foam wraps a full-length carbon propulsion plate under an ultralight mesh upper.",
        "category": "running-shoes",
        "sport": "running",
        "gender": "men",
        "price": Decimal("180.00"),
        "original_price": Decimal("240.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": ["Articulated carbon fiber plate", "8 mm heel-to-toe drop", "Weight: 214 g"],
        "image_url": "/src/assets/images/product_running_shoe_1797675908021.jpg",
        "sizes": ["US 8", "US 9", "US 10", "US 11", "US 12"],
        "colors": [("Black / Optic White", "#111111"), ("Cloud White", "#EAEAEA")],
        "stock": 10,
    },
    {
        "sku": "SP-SC-309",
        "slug": "surge-court-xi",
        "name": "Surge Court XI",
        "subtitle": "Explosive low-cut basketball shoe",
        "description": "Low-to-the-ground lateral stability meets dual-chamber forefoot rebound and wavy herringbone traction.",
        "category": "basketball-shoes",
        "sport": "basketball",
        "gender": "men",
        "price": Decimal("130.00"),
        "original_price": Decimal("175.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": ["External TPU heel counter", "Wavy herringbone outsole", "Weight: 382 g"],
        "image_url": "/src/assets/images/product_basketball_shoe_1797675909425.jpg",
        "sizes": ["US 8", "US 9", "US 10", "US 11", "US 12"],
        "colors": [("White / Cobalt", "#1D3F7A"), ("Triple Black", "#111111")],
        "stock": 8,
    },
    {
        "sku": "SP-MK-412",
        "slug": "meridian-knit-track-jacket",
        "name": "Meridian Knit Track Jacket",
        "subtitle": "Heavyweight ribbed cotton-blend jacket",
        "description": "420 GSM organic cotton and recycled nylon rib knit with a stand collar and two-way brushed zip.",
        "category": "sportswear",
        "sport": "gym-training",
        "gender": "women",
        "price": Decimal("96.00"),
        "original_price": Decimal("160.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": ["420 GSM organic cotton rib", "Two-way metallic zipper", "Relaxed fit"],
        "image_url": "/src/assets/images/collection_knit_apparel_1797675909418.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Chalk Cream", "#EDEBE4"), ("Espresso Charcoal", "#2B2226")],
        "stock": 14,
    },
    {
        "sku": "SP-ST-501",
        "slug": "stride-tempo-windbreaker",
        "name": "Stride Tempo Windbreaker",
        "subtitle": "Water-repellent alpine running shell",
        "description": "Packable ripstop running shell with PFC-free DWR weather protection and back-yoke ventilation.",
        "category": "sportswear",
        "sport": "running",
        "gender": "unisex",
        "price": Decimal("115.00"),
        "original_price": Decimal("155.00"),
        "is_new": False,
        "is_featured": True,
        "is_trending": False,
        "specs": ["PFC-free DWR finish", "Packable chest pocket", "Weight: 148 g"],
        "image_url": "/src/assets/images/editorial_marathon_runners_1797675910348.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Obsidian Black", "#141414"), ("Alpine Slate", "#4B6B82")],
        "stock": 11,
    },
    {
        "sku": "SP-IC-602",
        "slug": "ironcore-studio-trainer",
        "name": "Ironcore Studio Trainer",
        "subtitle": "Stable flat-heel lifting & HIIT shoe",
        "description": "Wide toe box and dense rubber heel wedge keep your stance grounded across squats and kettlebells.",
        "category": "training-clothes",
        "sport": "gym-training",
        "gender": "women",
        "price": Decimal("120.00"),
        "original_price": Decimal("150.00"),
        "is_new": False,
        "is_featured": False,
        "is_trending": True,
        "specs": ["4 mm drop for lifting", "Abrasion-resistant rope wrap"],
        "image_url": "/src/assets/images/editorial_gym_training_1797675910235.jpg",
        "sizes": ["US 6", "US 7", "US 8", "US 9", "US 10"],
        "colors": [("Black / White", "#111111")],
        "stock": 9,
    },
    {
        "sku": "SP-AK-703",
        "slug": "apex-knit-wide-pant",
        "name": "Apex Knit Wide Pant",
        "subtitle": "Relaxed heavyweight warm-up trousers",
        "description": "Vertical rib knit warm-up pant engineered to pair with the Meridian Knit Track Jacket.",
        "category": "sportswear",
        "sport": "gym-training",
        "gender": "unisex",
        "price": Decimal("75.00"),
        "original_price": Decimal("125.00"),
        "is_new": False,
        "is_featured": False,
        "is_trending": False,
        "specs": ["Drawcord elastic waist", "Deep side seam pockets"],
        "image_url": "/src/assets/images/collection_knit_apparel_1797675909418.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Chalk Cream", "#EDEBE4"), ("Deep Charcoal", "#262324")],
        "stock": 15,
    },
    {
        "sku": "SP-AJ-801",
        "slug": "aerostrike-junior-runner",
        "name": "AeroStrike Junior Runner",
        "subtitle": "Lightweight everyday kids sneaker",
        "description": "Responsive cushioning and reinforced toe caps built for playground sprints and daily comfort.",
        "category": "running-shoes",
        "sport": "running",
        "gender": "kids",
        "price": Decimal("62.00"),
        "original_price": Decimal("88.00"),
        "is_new": True,
        "is_featured": False,
        "is_trending": False,
        "specs": ["Elastic lace lock", "Non-marking rubber outsole"],
        "image_url": "/src/assets/images/product_running_shoe_1797675908021.jpg",
        "sizes": ["US 2Y", "US 3Y", "US 4Y", "US 5Y"],
        "colors": [("Black / White", "#111111")],
        "stock": 18,
    },
    {
        "sku": "SP-PM-905",
        "slug": "pitchmaster-elite-trainer",
        "name": "Pitchmaster Turf Low",
        "subtitle": "All-surface football & street trainer",
        "description": "Classic low-profile football silhouette with a soft suede toe box and responsive turf outsole.",
        "category": "lifestyle-sneakers",
        "sport": "football",
        "gender": "men",
        "price": Decimal("88.00"),
        "original_price": Decimal("120.00"),
        "is_new": False,
        "is_featured": False,
        "is_trending": True,
        "specs": ["Suede touch upper", "EVA wedge midsole"],
        "image_url": "/src/assets/images/hero_sportify_sneaker_1797675908838.jpg",
        "sizes": ["US 8", "US 9", "US 10", "US 11"],
        "colors": [("Taupe / Gum", "#8A7867")],
        "stock": 6,
    },
    {
        "sku": "SP-BP-1002",
        "slug": "baseline-pro-court-shoe",
        "name": "Baseline Pro Court",
        "subtitle": "Hard-court tennis stability shoe",
        "description": "Reinforced lateral wraps and perforated cooling mesh for long five-set rallies.",
        "category": "basketball-shoes",
        "sport": "tennis",
        "gender": "unisex",
        "price": Decimal("138.00"),
        "original_price": Decimal("165.00"),
        "is_new": False,
        "is_featured": False,
        "is_trending": False,
        "specs": ["Toe drag guard", "Midfoot torsion bridge"],
        "image_url": "/src/assets/images/product_basketball_shoe_1797675909425.jpg",
        "sizes": ["US 7", "US 8", "US 9", "US 10", "US 11"],
        "colors": [("Optic White / Cobalt", "#1D3F7A")],
        "stock": 10,
    },
    {
        "sku": "SP-ET-1104",
        "slug": "endurance-tech-kit",
        "name": "Endurance Compression Set",
        "subtitle": "Seamless high-output training apparel",
        "description": "Four-way stretch moisture-managing knit with zero-chafe flatlock seams.",
        "category": "training-clothes",
        "sport": "gym-training",
        "gender": "women",
        "price": Decimal("68.00"),
        "original_price": Decimal("95.00"),
        "is_new": False,
        "is_featured": False,
        "is_trending": False,
        "specs": ["Four-way stretch nylon", "Hidden interior key pocket"],
        "image_url": "/src/assets/images/editorial_gym_training_1797675910235.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Jet Black", "#111111")],
        "stock": 12,
    },
    {
        "sku": "SP-AG-1201",
        "slug": "sportify-crew-grip-bag",
        "name": "Apex Utility Duffel 35L",
        "subtitle": "Ballistic nylon gym & weekend pack",
        "description": "35-liter carry with ventilated shoe tunnel, water-resistant base, and anodized hardware.",
        "category": "accessories",
        "sport": "outdoor",
        "gender": "unisex",
        "price": Decimal("54.00"),
        "original_price": Decimal("90.00"),
        "is_new": False,
        "is_featured": True,
        "is_trending": False,
        "specs": ["35L capacity", "600D recycled ballistic ripstop"],
        "image_url": "/src/assets/images/editorial_gym_training_1797675910235.jpg",
        "sizes": ["One Size"],
        "colors": [("Core Black", "#111111")],
        "stock": 7,
    },
    {
        "sku": "SP-TR-1301",
        "slug": "terra-ridge-trail-gtx",
        "name": "Terra Ridge Trail GTX",
        "subtitle": "All-weather rugged trail running shoe",
        "description": "Engineered for wet rock, steep switchbacks, and loose gravel. Aggressive multi-directional lugs pair with a water-resistant ripstop upper and stone-guard toe bumper.",
        "category": "running-shoes",
        "sport": "outdoor",
        "gender": "men",
        "price": Decimal("148.00"),
        "original_price": Decimal("185.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": [
            "4.5 mm high-grip carbon rubber trail lugs",
            "Water-repellent ballistic ripstop upper",
            "Rock-shield forefoot protection plate",
            "Weight: 304 g (Men's size 9)",
        ],
        "image_url": "/src/assets/images/product_trail_runner_1797962661005.jpg",
        "sizes": ["US 7", "US 8", "US 9", "US 10", "US 11", "US 12", "US 13"],
        "colors": [("Obsidian / Olive", "#3B3F33"), ("Core Black", "#141414")],
        "stock": 24,
    },
    {
        "sku": "SP-FG-1402",
        "slug": "striker-pro-fg-cleat",
        "name": "Striker Pro FG Cleat",
        "subtitle": "Firm-ground speed football boot",
        "description": "Built for explosive first steps and clean ball strike. A matte molded synthetic upper hugs the foot while the sculpted optic-white stud plate bites firm grass pitches.",
        "category": "lifestyle-sneakers",
        "sport": "football",
        "gender": "unisex",
        "price": Decimal("165.00"),
        "original_price": Decimal("210.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": [
            "Textured micro-grip strike zone upper",
            "Lightweight split-torsion firm-ground soleplate",
            "Anatomical molded heel pods for lockdown",
            "Weight: 208 g (Men's size 9)",
        ],
        "image_url": "/src/assets/images/product_football_cleat_1797962660789.jpg",
        "sizes": ["US 6", "US 7", "US 8", "US 9", "US 10", "US 11", "US 12"],
        "colors": [("Matte Black / White", "#111111"), ("Pure White / Black", "#EFEFEF")],
        "stock": 15,
    },
    {
        "sku": "SP-MH-1503",
        "slug": "monolith-heavy-fleece-hoodie",
        "name": "Monolith Heavy Fleece Hoodie",
        "subtitle": "480 GSM oversized athletic pullover",
        "description": "A structured studio-to-street fleece crafted from dense combed cotton. Drop shoulders, clean raglan seam geometry, and double-layered hood maintain shape wear after wear.",
        "category": "sportswear",
        "sport": "gym-training",
        "gender": "unisex",
        "price": Decimal("92.00"),
        "original_price": Decimal("120.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": [
            "480 GSM brushed heavyweight organic fleece",
            "Matte metal-tipped tonal cotton drawcords",
            "Ribbed high-recovery cuffs and hem",
        ],
        "image_url": "/src/assets/images/product_performance_hoodie_1797962659130.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Charcoal Slate", "#3A3D42"), ("Core Black", "#111111"), ("Chalk Cream", "#EDEBE4")],
        "stock": 38,
    },
    {
        "sku": "SP-SS-1604",
        "slug": "stealth-storm-track-jacket",
        "name": "Stealth Storm Track Jacket",
        "subtitle": "Seam-taped matte black shell jacket",
        "description": "Cut for rain-soaked warm-ups and wind-swept commutes. Matte waterproof taped seams, concealed zip pockets, and articulated raglan sleeves deliver quiet architectural protection.",
        "category": "sportswear",
        "sport": "running",
        "gender": "men",
        "price": Decimal("128.00"),
        "original_price": Decimal("165.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": False,
        "specs": [
            "3-layer windproof & water-repellent technical weave",
            "Contrast-free matte taped shoulder and side seams",
            "Two-way storm-flap front zipper",
        ],
        "image_url": "/src/assets/images/product_track_jacket_black_1797962660860.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Matte Black", "#141414"), ("Alpine Slate", "#4B6B82")],
        "stock": 21,
    },
    {
        "sku": "SP-TB-1705",
        "slug": "transit-ballistic-pack-28l",
        "name": "Transit Ballistic Pack 28L",
        "subtitle": "Structured technical gym & travel backpack",
        "description": "Built from abrasion-resistant ballistic nylon with waterproof coated zippers, anodized metal compression buckles, a padded 16\" laptop sleeve, and quick-access bottle holster.",
        "category": "accessories",
        "sport": "outdoor",
        "gender": "unisex",
        "price": Decimal("84.00"),
        "original_price": Decimal("115.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": [
            "28-liter split compartment gym & office layout",
            "Water-resistant coated YKK zippers",
            "Contoured breathable air-mesh back panel",
        ],
        "image_url": "/src/assets/images/product_training_backpack_1797962662603.jpg",
        "sizes": ["One Size"],
        "colors": [("Core Black", "#111111"), ("Graphite Grey", "#4A4D52")],
        "stock": 27,
    },
    {
        "sku": "SP-CG-1806",
        "slug": "core-home-gym-essential-kit",
        "name": "Core Home Gym Essential Kit",
        "subtitle": "5-piece matte black training equipment set",
        "description": "Everything needed for high-output strength and conditioning at home or the park. Includes a pair of hex dumbbells, steel speed jump rope, insulated bottle, cotton wrist wraps, and high-density mat.",
        "category": "accessories",
        "sport": "gym-training",
        "gender": "unisex",
        "price": Decimal("118.00"),
        "original_price": Decimal("160.00"),
        "is_new": True,
        "is_featured": True,
        "is_trending": True,
        "specs": [
            "2 x rubber-coated hex dumbbells with knurled steel grip",
            "Ball-bearing braided steel speed jump rope",
            "750 ml double-wall insulated stainless bottle",
            "High-density 6 mm exercise mat & heavy wrist wraps",
        ],
        "image_url": "/src/assets/images/product_sport_mat_gear_1797962663261.jpg",
        "sizes": ["One Size"],
        "colors": [("Matte Black", "#141414")],
        "stock": 11,
    },
    {
        "sku": "SP-HT-1907",
        "slug": "horizon-everyday-trail-women",
        "name": "Horizon Trail Runner W",
        "subtitle": "Lightweight cushioned women's trail shoe",
        "description": "Tuned specifically for nimble off-road tempo miles. Breathable ripstop upper wraps securely over responsive cushioning and sure-footed multi-surface rubber.",
        "category": "running-shoes",
        "sport": "outdoor",
        "gender": "women",
        "price": Decimal("136.00"),
        "original_price": Decimal("170.00"),
        "is_new": True,
        "is_featured": False,
        "is_trending": False,
        "specs": [
            "Responsive dual-density midsole for mixed terrain",
            "Reinforced gusseted tongue blocks trail debris",
            "Weight: 268 g (Women's size 7)",
        ],
        "image_url": "/src/assets/images/product_trail_runner_1797962661005.jpg",
        "sizes": ["US 5", "US 6", "US 7", "US 8", "US 9", "US 10"],
        "colors": [("Obsidian / Olive", "#3B3F33"), ("Warm Taupe", "#8B7968")],
        "stock": 6,
    },
    {
        "sku": "SP-AT-2008",
        "slug": "aero-thermal-training-hoodie",
        "name": "Aero Thermal Training Hoodie",
        "subtitle": "Breathable warm-up fleece layer",
        "description": "Designed for crisp morning sessions and outdoor tracks. Brushed interior traps warmth while articulated underarm panels prevent overheating during intervals.",
        "category": "training-clothes",
        "sport": "gym-training",
        "gender": "unisex",
        "price": Decimal("78.00"),
        "original_price": Decimal("105.00"),
        "is_new": False,
        "is_featured": False,
        "is_trending": False,
        "specs": [
            "Brushed moisture-wicking thermal fleece",
            "Hidden zip card pocket at lower seam",
            "Minimalist athletic tapered fit",
        ],
        "image_url": "/src/assets/images/product_performance_hoodie_1797962659130.jpg",
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [("Charcoal Slate", "#3A3D42"), ("Matte Black", "#141414")],
        "stock": 8,
    },
]

SEED_REVIEWS = [
    ("apex-retro-low", "david.k@example.com", "David", 5, "Unmatched suede quality and instant comfort", "Wore these straight out of the box for a full day walking downtown. The taupe tone pairs with literally everything."),
    ("apex-retro-low", "maya.l@example.com", "Maya", 5, "True to size and super clean silhouette", "Love that the branding stays minimal and architectural. Gum sole grips really well in wet weather."),
    ("velocity-carbon-pro", "liam.t@example.com", "Liam", 5, "Cut 4 minutes off my half marathon", "The rocker geometry and carbon snap feel effortless past kilometer 14. Breathable upper keeps feet cool."),
    ("meridian-knit-track-jacket", "hanna.s@example.com", "Hanna", 5, "Heavyweight knit drapes beautifully", "Way thicker than normal track jackets. The chalk cream colorway looks elevated straight after the gym."),
    ("terra-ridge-trail-gtx", "samuel.d@example.com", "Samuel", 5, "Incredible grip on wet mountain trails", "Ran 14 km through muddy switchbacks and stayed locked down the entire descent. Ripstop upper cleans up easily."),
    ("striker-pro-fg-cleat", "noah.b@example.com", "Noah", 5, "Featherlight touch and sharp traction", "Zero heel slip right out of the box. The black and white soleplate looks unreal under stadium lights."),
    ("core-home-gym-essential-kit", "ruth.g@example.com", "Ruth", 5, "Complete home training setup in one box", "The jump rope bearings spin super smoothly and the insulated bottle keeps water cold through a full hour session."),
]


class Command(BaseCommand):
    help = "Seeds SPORTIFY categories, products, variants, coupons, and demo accounts."

    @transaction.atomic
    def handle(self, *args, **options):
        cat_map = {}
        for name, slug, desc in SEED_CATEGORIES:
            cat, _ = Category.objects.update_or_create(
                slug=slug,
                defaults={"name": name, "description": desc, "is_active": True},
            )
            cat_map[slug] = cat

        for code, dtype, val, min_sub in SEED_COUPONS:
            Coupon.objects.update_or_create(
                code=code,
                defaults={
                    "discount_type": dtype,
                    "value": val,
                    "min_subtotal": min_sub,
                    "active": True,
                },
            )

        for item in SEED_PRODUCTS:
            cat = cat_map[item["category"]]
            prod, _ = Product.objects.update_or_create(
                slug=item["slug"],
                defaults={
                    "sku": item["sku"],
                    "name": item["name"],
                    "subtitle": item["subtitle"],
                    "description": item["description"],
                    "category": cat,
                    "sport": item["sport"],
                    "gender": item["gender"],
                    "price": item["price"],
                    "original_price": item["original_price"],
                    "is_new": item["is_new"],
                    "is_featured": item["is_featured"],
                    "is_trending": item["is_trending"],
                    "is_active": True,
                    "specs": item["specs"],
                },
            )

            ProductImage.objects.update_or_create(
                product=prod,
                is_primary=True,
                defaults={
                    "image_url": item["image_url"],
                    "alt_text": prod.name,
                    "sort_order": 0,
                },
            )

            for color_name, color_hex in item["colors"]:
                for sz in item["sizes"]:
                    ProductVariant.objects.update_or_create(
                        product=prod,
                        size=sz,
                        color_name=color_name,
                        defaults={"color_hex": color_hex, "stock": item["stock"]},
                    )

        # Optional demo users (passwords read from env for safety; override in production)
        if os.environ.get("SEED_DEMO_USERS", "true").lower() == "true":
            customer_pw = os.environ.get("DEMO_CUSTOMER_PASSWORD", "password123")
            admin_pw = os.environ.get("DEMO_ADMIN_PASSWORD", "admin123")

            cust, created = User.objects.get_or_create(
                email="alex.mercer@example.com",
                defaults={
                    "username": "alexmercer",
                    "first_name": "Alex",
                    "last_name": "Mercer",
                    "role": "customer",
                },
            )
            if created:
                cust.set_password(customer_pw)
                cust.save()
                UserProfile.objects.get_or_create(user=cust, defaults={"club_points": 1420})

            adm, created = User.objects.get_or_create(
                email="admin@sportify.store",
                defaults={
                    "username": "sportifyadmin",
                    "first_name": "Jordan",
                    "last_name": "Hayes",
                    "role": "admin",
                    "is_staff": True,
                },
            )
            if created:
                adm.set_password(admin_pw)
                adm.save()
                UserProfile.objects.get_or_create(user=adm, defaults={"club_points": 4850})

            for prod_slug, email, first_name, rating, title, comment in SEED_REVIEWS:
                product = Product.objects.filter(slug=prod_slug).first()
                if not product:
                    continue
                username = email.split("@", 1)[0].replace(".", "")
                reviewer, rev_created = User.objects.get_or_create(
                    email=email,
                    defaults={
                        "username": username,
                        "first_name": first_name,
                        "role": "customer",
                    },
                )
                if rev_created:
                    reviewer.set_unusable_password()
                    reviewer.save()
                    UserProfile.objects.get_or_create(user=reviewer, defaults={"club_points": 320})
                Review.objects.update_or_create(
                    product=product,
                    user=reviewer,
                    defaults={
                        "rating": rating,
                        "title": title,
                        "comment": comment,
                        "verified_purchase": True,
                        "status": "approved",
                    },
                )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(SEED_CATEGORIES)} categories, {len(SEED_PRODUCTS)} products, "
                f"{len(SEED_COUPONS)} coupons, and {len(SEED_REVIEWS)} reviews."
            )
        )
