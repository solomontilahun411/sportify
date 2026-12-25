export const MAX_COMPARE_ITEMS = 3;

export type LanguageCode = 'en' | 'am';

export const SUPPORTED_LANGUAGES: { code: LanguageCode; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'EN', nativeLabel: 'English' },
  { code: 'am', label: 'አማ', nativeLabel: 'አማርኛ' },
];

export function isLanguageCode(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'am';
}

export interface ToggleCompareResult {
  ids: string[];
  action: 'added' | 'removed' | 'limit_reached';
}

export function toggleCompareId(
  currentIds: string[],
  productId: string,
  maxItems: number = MAX_COMPARE_ITEMS
): ToggleCompareResult {
  const cleanId = productId.trim();
  if (!cleanId) {
    return { ids: currentIds, action: 'limit_reached' };
  }
  if (currentIds.includes(cleanId)) {
    return {
      ids: currentIds.filter((id) => id !== cleanId),
      action: 'removed',
    };
  }
  if (currentIds.length >= maxItems) {
    return { ids: currentIds, action: 'limit_reached' };
  }
  return {
    ids: [...currentIds, cleanId],
    action: 'added',
  };
}

export function sanitizeCompareIds(raw: unknown, maxItems: number = MAX_COMPARE_ITEMS): string[] {
  if (!Array.isArray(raw)) return [];
  const unique: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || unique.includes(trimmed)) continue;
    unique.push(trimmed);
    if (unique.length >= maxItems) break;
  }
  return unique;
}

const EN_MESSAGES = {
  // Header & Nav
  'header.announcement': 'Free standard shipping over $100 & extended returns',
  'header.ordersReturns': 'Orders & returns',
  'header.endOfYearSale': 'End of year sale',
  'header.adminConsole': 'Admin Console',
  'header.compare': 'Compare',
  'header.searchPlaceholder': 'Search gear, sport, SKU',
  'header.shopAll': 'Shop All',
  'header.signInRegister': 'Sign In / Register',
  'header.wishlist': 'Wishlist',
  'header.ordersTracking': 'Orders & Tracking',
  'nav.men': 'Men',
  'nav.women': 'Women',
  'nav.kids': 'Kids',
  'nav.sale': 'Sale',
  'nav.sports': 'Sports',

  // Home
  'home.holidayStrip': 'Holiday offer: Save up to 20% extra on orders over $120 with code WINTER20.',
  'home.latestDrops': 'Shop the Latest Drops',
  'home.viewAll': 'View All',
  'home.shopNow': 'Shop Now',
  'home.trendingHeading': 'Trending & Latest Products',
  'home.trendingSub': 'Performance footwear and apparel filtered live by category.',
  'home.exploreCatalog': 'Explore Full Catalog',
  'home.shopBySport': 'Shop by Sport',
  'home.storiesHeading': 'Related Stories & Guides',

  // Countdown Banner
  'countdown.kicker': 'Limited Seasonal Drop',
  'countdown.heading': 'Up to 50% Off',
  'countdown.sub': 'End of Year Flash Sale pricing on featured footwear and cold-weather training layers. No code needed.',
  'countdown.days': 'Days',
  'countdown.hrs': 'Hrs',
  'countdown.min': 'Min',
  'countdown.sec': 'Sec',
  'countdown.shopSale': 'Shop Sale',
  'countdown.buildKit': 'Build Kit (-15%)',

  // Bundle Builder
  'bundle.heading': 'Build Your Kit',
  'bundle.yourKit': 'Your Kit',
  'bundle.clearKit': 'Clear Kit',
  'bundle.subtotal': 'Kit Subtotal',
  'bundle.savings': 'Bundle Savings',
  'bundle.total': 'Kit Total',
  'bundle.addKit': 'Add Kit to Bag (-15%)',
  'bundle.selectTwo': 'Select 2+ Items',

  // Product Card
  'card.addToBag': 'Add to Bag',
  'card.outOfStock': 'Out of Stock',
  'card.quickView': 'Quick View',
  'card.quickAddSize': 'Quick Add Size',

  // Compare
  'compare.barLabel': 'Compare products',
  'compare.button': 'Compare Now',
  'compare.clear': 'Clear',
  'compare.title': 'Product Compare',
  'compare.subtitle': 'Inspect specs, prices, ratings, colors, and sizes side by side (up to 3 items).',
  'compare.emptyTitle': 'No products selected to compare',
  'compare.emptySub': 'Tap the compare icon on any product card to place up to 3 items side by side.',
  'compare.browseCatalog': 'Browse Catalog',
  'compare.addMore': 'Add Another Item',
  'compare.price': 'Price',
  'compare.rating': 'Customer Rating',
  'compare.category': 'Category',
  'compare.sport': 'Sport',
  'compare.stock': 'Availability',
  'compare.colors': 'Color Options',
  'compare.sizes': 'Available Sizes',
  'compare.specs': 'Key Specifications',
  'compare.inStock': 'In Stock',
  'compare.lowStock': 'Low Stock',
  'compare.remove': 'Remove',
  'compare.addedToast': 'Added to compare',
  'compare.removedToast': 'Removed from compare',
  'compare.limitToast': 'You can compare up to 3 products at once.',

  // Cart Drawer
  'cart.title': 'Your Bag',
  'cart.emptyTitle': 'Your bag is empty',
  'cart.emptySub': 'Explore running shoes, basketball sneakers, and cold-weather training essentials.',
  'cart.shopCollection': 'Shop Collection',
  'cart.pairWith': 'Pair With Your Bag',
  'cart.subtotal': 'Subtotal',
  'cart.discount': 'Discount',
  'cart.shipping': 'Shipping',
  'cart.free': 'Free',
  'cart.total': 'Total',
  'cart.checkout': 'Proceed to Checkout',
  'cart.apply': 'Apply',
  'cart.remove': 'Remove',

  // Footer
  'footer.clubHeading': 'Join Sportify Club & Unlock More Rewards',
  'footer.clubSub': 'Early access to limited drops, member-only pricing, and complimentary standard shipping.',
  'footer.emailPlaceholder': 'Enter your email address',
  'footer.signUp': 'Sign Up',
  'footer.products': 'Products',
  'footer.sports': 'Sports',
  'footer.collections': 'Collections',
  'footer.support': 'Support',
  'footer.companyInfo': 'Company Info',
  'footer.followUs': 'Follow Us',
  'footer.privacy': 'Privacy Policy',
  'footer.terms': 'Terms and Conditions',
  'footer.accessibility': 'Accessibility',
  'footer.shippingReturns': 'Shipping & Returns',
  'footer.rights': 'All rights reserved.',

  // Smart Size Finder
  'sizeFinder.openButton': 'Find My Size',
  'sizeFinder.title': 'Smart Size Finder',
  'sizeFinder.subtitle': 'Enter your measurements for an instant SPORTIFY size recommendation.',
  'sizeFinder.footwearTab': 'Footwear',
  'sizeFinder.apparelTab': 'Apparel',
  'sizeFinder.footLength': 'Foot Length (Heel to Toe)',
  'sizeFinder.height': 'Height (cm)',
  'sizeFinder.weight': 'Weight (kg)',
  'sizeFinder.fitPref': 'Fit Preference',
  'sizeFinder.fitSlim': 'Slim',
  'sizeFinder.fitRegular': 'Regular',
  'sizeFinder.fitRelaxed': 'Relaxed',
  'sizeFinder.recommendedLabel': 'Recommended Size',
  'sizeFinder.selectSize': 'Select This Size',
  'sizeFinder.notListed': 'Not available for this item',

  // Back-in-Stock Alert
  'stockAlert.heading': 'Notify Me When Back in Stock',
  'stockAlert.sub': 'Enter your email and we will alert you as soon as this size is restocked.',
  'stockAlert.lowHint': 'Need a different size or extra stock? Get a restock alert.',
  'stockAlert.emailPlaceholder': 'Enter your email address',
  'stockAlert.submit': 'Notify Me',
  'stockAlert.subscribed': 'Alert saved. We will notify you when restocked.',
  'stockAlert.duplicate': 'You are already subscribed for this size.',
  'stockAlert.invalidEmail': 'Please enter a valid email address.',

  // Admin Exports
  'adminExport.ordersCsv': 'Orders CSV',
  'adminExport.customersCsv': 'Customers CSV',
  'adminExport.inventoryCsv': 'Inventory CSV',
  'adminExport.summaryCsv': 'Summary Report',
  'adminExport.printReport': 'Print Report',
  'adminExport.alertsCsv': 'Alerts CSV',

  // Gift Cards & Returns
  'header.giftCards': 'Gift Cards',
  'returns.button': 'Return / Exchange',
  'returns.title': 'Return or Exchange Request',
  'returns.subtitle': 'Unworn gear may be returned or exchanged within 60 days of delivery.',
  'returns.submit': 'Submit Request',
  'giftCard.title': 'Digital Gift Cards',
  'giftCard.subtitle': 'Send instant SPORTIFY store credit redeemable on any footwear, apparel, or gear order.',
  'giftCard.createButton': 'Create Gift Card',
  'giftCard.checkBalance': 'Check Card Balance',
} as const;

export type TranslationKey = keyof typeof EN_MESSAGES;

const AM_MESSAGES: Record<TranslationKey, string> = {
  // Header & Nav
  'header.announcement': 'ከ$100 በላይ ትዕዛዝ ነጻ መላኪያ እና ቀላል መመለሻ',
  'header.ordersReturns': 'ትዕዛዞች እና መመለሻ',
  'header.endOfYearSale': 'የዓመት መጨረሻ ቅናሽ',
  'header.adminConsole': 'አስተዳደር ፓነል',
  'header.compare': 'አነጻጽር',
  'header.searchPlaceholder': 'ምርት፣ ስፖርት፣ SKU ይፈልጉ',
  'header.shopAll': 'ሁሉንም ይዩ',
  'header.signInRegister': 'ይግቡ / ይመዝገቡ',
  'header.wishlist': 'የምወዳቸው',
  'header.ordersTracking': 'ትዕዛዝ እና ክትትል',
  'nav.men': 'ወንዶች',
  'nav.women': 'ሴቶች',
  'nav.kids': 'ህጻናት',
  'nav.sale': 'ቅናሽ',
  'nav.sports': 'ስፖርቶች',

  // Home
  'home.holidayStrip': 'የበዓል ቅናሽ፦ ከ$120 በላይ ትዕዛዝ ላይ በWINTER20 ኮድ እስከ 20% ተጨማሪ ቅናሽ ያግኙ።',
  'home.latestDrops': 'አዳዲስ ምርቶችን ይመልከቱ',
  'home.viewAll': 'ሁሉንም ይዩ',
  'home.shopNow': 'አሁን ይግዙ',
  'home.trendingHeading': 'ተወዳጅ እና አዳዲስ ምርቶች',
  'home.trendingSub': 'የስፖርት ጫማዎች እና አልባሳት በምድብ ተጣርተው።',
  'home.exploreCatalog': 'ሙሉ ካታሎጉን ይዩ',
  'home.shopBySport': 'በስፖርት ይግዙ',
  'home.storiesHeading': 'ታሪኮች እና መመሪያዎች',

  // Countdown Banner
  'countdown.kicker': 'የተገደበ ጊዜ ቅናሽ',
  'countdown.heading': 'እስከ 50% ቅናሽ',
  'countdown.sub': 'በተመረጡ ጫማዎች እና የስልጠና አልባሳት ላይ የዓመት መጨረሻ ቅናሽ። ኮድ አያስፈልግም።',
  'countdown.days': 'ቀን',
  'countdown.hrs': 'ሰዓት',
  'countdown.min': 'ደቂቃ',
  'countdown.sec': 'ሰከንድ',
  'countdown.shopSale': 'ቅናሹን ይዩ',
  'countdown.buildKit': 'ጥቅል ይስሩ (-15%)',

  // Bundle Builder
  'bundle.heading': 'የእርስዎን ጥቅል ይስሩ',
  'bundle.yourKit': 'የእርስዎ ጥቅል',
  'bundle.clearKit': 'ጥቅሉን አጽዳ',
  'bundle.subtotal': 'የጥቅል ንዑስ ድምር',
  'bundle.savings': 'የጥቅል ቅናሽ',
  'bundle.total': 'ጠቅላላ ዋጋ',
  'bundle.addKit': 'ጥቅሉን ወደ ቦርሳ (-15%)',
  'bundle.selectTwo': '2+ እቃዎችን ይምረጡ',

  // Product Card
  'card.addToBag': 'ወደ ቦርሳ ጨምር',
  'card.outOfStock': 'አልቋል',
  'card.quickView': 'በፍጥነት ይዩ',
  'card.quickAddSize': 'መጠን መርጠው ይጨምሩ',

  // Compare
  'compare.barLabel': 'ምርቶችን አነጻጽር',
  'compare.button': 'አሁን አነጻጽር',
  'compare.clear': 'አጽዳ',
  'compare.title': 'የምርት ማነጻጸሪያ',
  'compare.subtitle': 'እስከ 3 ምርቶችን ጎን ለጎን በዋጋ፣ በደረጃ፣ በቀለምና በመጠን ያነጻጽሩ።',
  'compare.emptyTitle': 'ለማነጻጸር የተመረጠ ምርት የለም',
  'compare.emptySub': 'በማንኛውም ምርት ላይ ያለውን የማነጻጸሪያ ቁልፍ በመጫን እስከ 3 እቃዎችን ያነጻጽሩ።',
  'compare.browseCatalog': 'ካታሎግ ይክፈቱ',
  'compare.addMore': 'ተጨማሪ እቃ ይጨምሩ',
  'compare.price': 'ዋጋ',
  'compare.rating': 'የደንበኞች ደረጃ',
  'compare.category': 'ምድብ',
  'compare.sport': 'ስፖርት',
  'compare.stock': 'ክምችት',
  'compare.colors': 'የቀለም አማራጮች',
  'compare.sizes': 'ያሉ መጠኖች',
  'compare.specs': 'ዋና ባህሪያት',
  'compare.inStock': 'ክምችት አለ',
  'compare.lowStock': 'ትንሽ ቀርቷል',
  'compare.remove': 'አስወግድ',
  'compare.addedToast': 'ወደ ማነጻጸሪያ ተጨምሯል',
  'compare.removedToast': 'ከማነጻጸሪያ ተወግዷል',
  'compare.limitToast': 'በአንድ ጊዜ እስከ 3 ምርቶችን ብቻ ማነጻጸር ይችላሉ።',

  // Cart Drawer
  'cart.title': 'የእርስዎ ቦርሳ',
  'cart.emptyTitle': 'ቦርሳዎ ባዶ ነው',
  'cart.emptySub': 'የሩጫ ጫማዎችን፣ የቅርጫት ኳስ ጫማዎችን እና የስልጠና አልባሳትን ይመልከቱ።',
  'cart.shopCollection': 'ስብስቡን ይዩ',
  'cart.pairWith': 'ከቦርሳዎ ጋር የሚሄዱ',
  'cart.subtotal': 'ንዑስ ድምር',
  'cart.discount': 'ቅናሽ',
  'cart.shipping': 'መላኪያ',
  'cart.free': 'ነጻ',
  'cart.total': 'ጠቅላላ',
  'cart.checkout': 'ወደ ክፍያ ይቀጥሉ',
  'cart.apply': 'ተግብር',
  'cart.remove': 'አስወግድ',

  // Footer
  'footer.clubHeading': 'Sportify Club ይቀላቀሉ እና ተጨማሪ ጥቅሞችን ያግኙ',
  'footer.clubSub': 'አዳዲስ ምርቶችን ቀድመው ያግኙ፣ የአባል ቅናሽ እና ነጻ መላኪያ።',
  'footer.emailPlaceholder': 'የኢሜል አድራሻዎን ያስገቡ',
  'footer.signUp': 'ይመዝገቡ',
  'footer.products': 'ምርቶች',
  'footer.sports': 'ስፖርቶች',
  'footer.collections': 'ስብስቦች',
  'footer.support': 'ድጋፍ',
  'footer.companyInfo': 'ስለ ኩባንያው',
  'footer.followUs': 'ይከተሉን',
  'footer.privacy': 'የግላዊነት ፖሊሲ',
  'footer.terms': 'ደንብ እና ሁኔታዎች',
  'footer.accessibility': 'ተደራሽነት',
  'footer.shippingReturns': 'መላኪያ እና መመለሻ',
  'footer.rights': 'መብቱ በህግ የተጠበቀ ነው።',

  // Smart Size Finder
  'sizeFinder.openButton': 'መጠኔን ፈልግ',
  'sizeFinder.title': 'ትክክለኛ መጠን ፈላጊ',
  'sizeFinder.subtitle': 'በእግር ወይም በሰውነት ልኬትዎ ትክክለኛውን የSPORTIFY መጠን ወዲያውኑ ይወቁ።',
  'sizeFinder.footwearTab': 'ጫማ',
  'sizeFinder.apparelTab': 'አልባሳት',
  'sizeFinder.footLength': 'የእግር ርዝመት (ከተረከዝ እስከ ጣት)',
  'sizeFinder.height': 'ቁመት (cm)',
  'sizeFinder.weight': 'ክብደት (kg)',
  'sizeFinder.fitPref': 'የአለባበስ ምርጫ',
  'sizeFinder.fitSlim': 'ጠባብ',
  'sizeFinder.fitRegular': 'መደበኛ',
  'sizeFinder.fitRelaxed': 'ሰፋ ያለ',
  'sizeFinder.recommendedLabel': 'የተጠቆመ መጠን',
  'sizeFinder.selectSize': 'ይህን መጠን ምረጥ',
  'sizeFinder.notListed': 'ለዚህ ምርት አልተዘጋጀም',

  // Back-in-Stock Alert
  'stockAlert.heading': 'እቃው ሲመለስ አሳውቀኝ',
  'stockAlert.sub': 'ኢሜልዎን ያስገቡና ይህ መጠን ክምችት ላይ ሲገባ እናሳውቅዎታለን።',
  'stockAlert.lowHint': 'ክምችቱ እያለቀ ነው፤ ሲጨመር ማሳወቂያ ይቀበሉ።',
  'stockAlert.emailPlaceholder': 'የኢሜል አድራሻዎን ያስገቡ',
  'stockAlert.submit': 'አሳውቀኝ',
  'stockAlert.subscribed': 'ማሳወቂያ ተመዝግቧል። እቃው ሲመለስ እናሳውቅዎታለን።',
  'stockAlert.duplicate': 'ለዚህ መጠን ቀድመው ተመዝግበዋል።',
  'stockAlert.invalidEmail': 'እባክዎ ትክክለኛ የኢሜል አድራሻ ያስገቡ።',

  // Admin Exports
  'adminExport.ordersCsv': 'ትዕዛዞች CSV',
  'adminExport.customersCsv': 'ደንበኞች CSV',
  'adminExport.inventoryCsv': 'ክምችት CSV',
  'adminExport.summaryCsv': 'ማጠቃለያ ሪፖርት',
  'adminExport.printReport': 'ሪፖርት አትም',
  'adminExport.alertsCsv': 'ማሳወቂያዎች CSV',

  // Gift Cards & Returns
  'header.giftCards': 'የስጦታ ካርድ',
  'returns.button': 'መልስ / ቀይር',
  'returns.title': 'የመመለሻ ወይም መቀየሪያ ጥያቄ',
  'returns.subtitle': 'ያልተለበሱ እቃዎች በ60 ቀናት ውስጥ ሊመለሱ ወይም ሊቀየሩ ይችላሉ።',
  'returns.submit': 'ጥያቄ ላክ',
  'giftCard.title': 'ዲጂታል የስጦታ ካርድ',
  'giftCard.subtitle': 'በማንኛውም የSPORTIFY ግዢ ላይ የሚሰራ ፈጣን የስጦታ ካርድ ይፍጠሩ ወይም ይላኩ።',
  'giftCard.createButton': 'የስጦታ ካርድ ፍጠር',
  'giftCard.checkBalance': 'ቀሪ ሂሳብ አረጋግጥ',
};

export function translate(lang: LanguageCode, key: TranslationKey): string {
  return lang === 'am' ? AM_MESSAGES[key] : EN_MESSAGES[key];
}
