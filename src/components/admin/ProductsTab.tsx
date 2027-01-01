import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  Eye,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ASSETS } from '../../data/catalogData';
import type { Gender, Product, ProductCategory, SportSlug } from '../../types/store';
import { parseCsvList, sanitizeImageUrl } from '../../utils/productQaAndPayments';
import { LOW_STOCK_THRESHOLD } from '../../utils/storeLogic';
import { SafeImage } from '../SafeImage';
import { ProductCsvImportModal } from './ProductCsvImportModal';

interface ProductsTabProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => void;
  onUpdateProduct: (id: string, patch: Partial<Product>) => void;
  onDeleteProduct: (id: string) => void;
}

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  'running-shoes': 'Running Shoes',
  'basketball-shoes': 'Basketball Shoes',
  'lifestyle-sneakers': 'Lifestyle Sneakers',
  sportswear: 'Sportswear',
  'training-clothes': 'Training Clothes',
  accessories: 'Accessories',
};

const SPORT_LABELS: Record<SportSlug, string> = {
  football: 'Football',
  basketball: 'Basketball',
  running: 'Running',
  'gym-training': 'Gym & Training',
  tennis: 'Tennis',
  outdoor: 'Outdoor',
};

const IMAGE_PRESETS = [
  { label: 'Running Shoe Studio', value: ASSETS.runningShoe },
  { label: 'Trail Runner (Olive/Black)', value: ASSETS.trailRunner },
  { label: 'Football Cleats', value: ASSETS.footballCleat },
  { label: 'Basketball Shoe Studio', value: ASSETS.basketballShoe },
  { label: 'Suede Lifestyle Sneaker', value: ASSETS.heroSneaker },
  { label: 'Performance Hoodie', value: ASSETS.performanceHoodie },
  { label: 'Matte Black Track Jacket', value: ASSETS.trackJacketBlack },
  { label: 'Knit Track Apparel', value: ASSETS.knitApparel },
  { label: 'Training Backpack', value: ASSETS.trainingBackpack },
  { label: 'Home Gym Kit', value: ASSETS.trainingGearKit },
  { label: 'Outdoor Running Shell', value: ASSETS.marathonRunners },
  { label: 'Gym & Training Gear', value: ASSETS.gymTraining },
];

export const ProductsTab: React.FC<ProductsTabProps> = ({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formError, setFormError] = useState('');

  // Form fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('120');
  const [originalPrice, setOriginalPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [category, setCategory] = useState<ProductCategory>('running-shoes');
  const [sport, setSport] = useState<SportSlug>('running');
  const [gender, setGender] = useState<Gender>('unisex');
  const [sizesInput, setSizesInput] = useState('US 8, US 9, US 10, US 11');
  const [specsInput, setSpecsInput] = useState(
    'Engineered breathable mesh upper\nResponsive cushioned midsole'
  );
  const [primaryImage, setPrimaryImage] = useState<string>(ASSETS.runningShoe);
  const [extraImagesInput, setExtraImagesInput] = useState('');
  const [isNew, setIsNew] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isTrending, setIsTrending] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (genderFilter !== 'all' && p.gender !== genderFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.sportLabel.toLowerCase().includes(q)
      );
    });
  }, [products, query, categoryFilter, genderFilter]);

  const openAddModal = () => {
    setEditing(null);
    setFormError('');
    setName('');
    setSku(`SP-${Math.floor(1000 + Math.random() * 9000)}`);
    setSubtitle('');
    setDescription('');
    setPrice('120');
    setOriginalPrice('');
    setCostPrice('');
    setStock('25');
    setCategory('running-shoes');
    setSport('running');
    setGender('unisex');
    setSizesInput('US 8, US 9, US 10, US 11');
    setSpecsInput('Engineered breathable mesh upper\nResponsive cushioned midsole');
    setPrimaryImage(ASSETS.runningShoe);
    setExtraImagesInput('');
    setIsNew(true);
    setIsFeatured(false);
    setIsTrending(false);
    setModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditing(prod);
    setFormError('');
    setName(prod.name);
    setSku(prod.sku);
    setSubtitle(prod.subtitle);
    setDescription(prod.description);
    setPrice(String(prod.price));
    setOriginalPrice(prod.originalPrice ? String(prod.originalPrice) : '');
    setCostPrice(prod.costPrice !== undefined ? String(prod.costPrice) : '');
    setStock(String(prod.stock));
    setCategory(prod.category);
    setSport(prod.sport);
    setGender(prod.gender);
    setSizesInput(prod.sizes.join(', '));
    setSpecsInput(prod.specs.join('\n'));
    setPrimaryImage(prod.images[0] ?? ASSETS.runningShoe);
    setExtraImagesInput(prod.images.slice(1).join('\n'));
    setIsNew(Boolean(prod.isNew));
    setIsFeatured(Boolean(prod.isFeatured));
    setIsTrending(Boolean(prod.isTrending));
    setModalOpen(true);
  };

  const handleDuplicate = (prod: Product) => {
    onAddProduct({
      slug: `${prod.slug}-copy-${Math.floor(100 + Math.random() * 900)}`,
      sku: `${prod.sku}-C${Math.floor(10 + Math.random() * 89)}`,
      name: `${prod.name} (Copy)`,
      subtitle: prod.subtitle,
      description: prod.description,
      price: prod.price,
      originalPrice: prod.originalPrice,
      costPrice: prod.costPrice,
      discountPercent: prod.discountPercent,
      category: prod.category,
      categoryLabel: prod.categoryLabel,
      sport: prod.sport,
      sportLabel: prod.sportLabel,
      gender: prod.gender,
      sizes: [...prod.sizes],
      colors: prod.colors.map((c) => ({ ...c })),
      images: [...prod.images],
      stock: prod.stock,
      isNew: prod.isNew,
      isFeatured: false,
      isTrending: false,
      specs: [...prod.specs],
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const safePrimary = sanitizeImageUrl(primaryImage);
    if (!safePrimary) {
      setFormError('Primary image URL must be a valid HTTPS/HTTP link or local asset path.');
      return;
    }

    const extraUrls: string[] = [];
    for (const raw of parseCsvList(extraImagesInput)) {
      const safe = sanitizeImageUrl(raw);
      if (!safe) {
        setFormError(`Invalid gallery image URL: ${raw}`);
        return;
      }
      if (safe !== safePrimary) extraUrls.push(safe);
    }

    const numPrice = Math.max(1, Number(price) || 0);
    const numOrig = originalPrice.trim() ? Number(originalPrice) : undefined;
    const numCost = costPrice.trim() ? Number(costPrice) : undefined;
    const discountPercent =
      numOrig && numOrig > numPrice ? Math.round(((numOrig - numPrice) / numOrig) * 100) : undefined;
    const sizes = parseCsvList(sizesInput);
    const specs = parseCsvList(specsInput);

    if (sizes.length === 0) {
      setFormError('Please enter at least one size (e.g. US 8, US 9 or S, M, L).');
      return;
    }

    setFormError('');
    const payload = {
      name: name.trim(),
      sku: sku.trim() || `SP-${Math.floor(1000 + Math.random() * 9000)}`,
      subtitle: subtitle.trim() || 'Seasonal athletic release',
      description:
        description.trim() ||
        `${name.trim()} engineered for breathable comfort and responsive support across training and daily wear.`,
      price: numPrice,
      originalPrice: numOrig && numOrig > 0 ? numOrig : undefined,
      costPrice: numCost !== undefined && Number.isFinite(numCost) && numCost >= 0 ? numCost : undefined,
      discountPercent,
      stock: Math.max(0, Number(stock) || 0),
      category,
      categoryLabel: CATEGORY_LABELS[category],
      sport,
      sportLabel: SPORT_LABELS[sport],
      gender,
      sizes,
      specs: specs.length > 0 ? specs : ['Performance athletic build'],
      images: [safePrimary, ...extraUrls],
      isNew,
      isFeatured,
      isTrending,
    };

    if (editing) {
      onUpdateProduct(editing.id, payload);
    } else {
      onAddProduct({
        ...payload,
        slug: `${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
        colors: [{ name: 'Core Black', hex: '#111111' }],
      });
    }
    setModalOpen(false);
  };

  const previewUrl = sanitizeImageUrl(primaryImage);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="flex h-10 flex-1 min-w-[200px] max-w-sm items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
            <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, SKU, sport..."
              aria-label="Search products"
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs outline-none focus:border-black"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            aria-label="Filter by gender"
            className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs outline-none focus:border-black"
          >
            <option value="all">All Genders</option>
            <option value="men">Men</option>
            <option value="women">Women</option>
            <option value="kids">Kids</option>
            <option value="unisex">Unisex</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex h-10 items-center gap-2 border border-black bg-white px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#F5F5F5] cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-4 w-4" /> Import CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex h-10 items-center gap-2 bg-black px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" /> New Product
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#E5E5E5] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category / Sport</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Visibility</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEF]">
            {filtered.map((prod) => (
              <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-14 shrink-0 bg-[#F5F5F5] overflow-hidden border border-[#EFEFEF]">
                      <SafeImage
                        src={prod.images[0]}
                        alt={prod.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-black truncate">{prod.name}</p>
                      <p className="text-[11px] text-[#666666] tabular-nums">
                        {prod.sku} · {prod.sizes.length} sizes · {prod.images.length} img
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#444444]">
                  <p className="font-medium text-black">{prod.categoryLabel}</p>
                  <p className="text-[11px] text-[#666666]">
                    {prod.sportLabel} · {prod.gender.toUpperCase()}
                  </p>
                </td>
                <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                  <span className="font-semibold text-black">${prod.price}</span>
                  {prod.originalPrice && prod.originalPrice > prod.price && (
                    <span className="ml-1.5 text-xs text-[#767677] line-through">
                      ${prod.originalPrice}
                    </span>
                  )}
                  {prod.discountPercent ? (
                    <span className="block text-[10px] font-bold uppercase text-[#467867]">
                      -{prod.discountPercent}% OFF
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                  <span
                    className={`text-xs font-semibold ${
                      prod.stock === 0
                        ? 'text-red-600'
                        : prod.stock <= LOW_STOCK_THRESHOLD
                          ? 'text-amber-700'
                          : 'text-[#111111]'
                    }`}
                  >
                    {prod.stock === 0 ? 'Out of stock' : `${prod.stock} units`}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProduct(prod.id, { isFeatured: !prod.isFeatured })
                      }
                      className={`inline-flex items-center gap-1 border px-2 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        prod.isFeatured
                          ? 'border-black bg-black text-white'
                          : 'border-[#D4D4D4] text-[#666666] hover:border-black'
                      }`}
                    >
                      <Star className="h-3 w-3" /> Featured
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateProduct(prod.id, { isNew: !prod.isNew })}
                      className={`border px-2 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                        prod.isNew
                          ? 'border-[#467867] bg-[#F5F9F7] text-[#467867]'
                          : 'border-[#D4D4D4] text-[#666666] hover:border-black'
                      }`}
                    >
                      New
                    </button>
                  </div>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <a
                    href={`/product/${prod.slug}`}
                    aria-label={`View ${prod.name}`}
                    className="inline-flex p-2 text-[#666666] hover:text-black"
                  >
                    <Eye className="h-4 w-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(prod)}
                    aria-label={`Duplicate ${prod.name}`}
                    className="inline-flex p-2 text-[#666666] hover:text-black cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(prod)}
                    aria-label={`Edit ${prod.name}`}
                    className="inline-flex p-2 text-[#444444] hover:text-black cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProduct(prod.id)}
                    aria-label={`Delete ${prod.name}`}
                    className="inline-flex p-2 text-[#767677] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-xs text-[#666666]">
                  No products matched your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? 'Edit Product' : 'Create Product'}
        >
          <div className="fixed inset-0 bg-black/60" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-2xl bg-white p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-black">
                {editing ? 'Edit Product & Media' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-1 cursor-pointer hover:opacity-70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.5fr_1fr]">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Product Name *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  SKU *
                </label>
                <input
                  required
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm font-mono outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Subtitle
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Men's Road Carbon Racing Shoe"
                className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Full product story and materials..."
                className="w-full border border-[#D4D4D4] p-3 text-sm outline-none focus:border-black resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Price ($) *
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Compare ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Unit Cost ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="Optional"
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Stock *
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                aria-label="Category"
                className="h-10 border border-[#D4D4D4] bg-white px-2 text-xs"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportSlug)}
                aria-label="Sport"
                className="h-10 border border-[#D4D4D4] bg-white px-2 text-xs"
              >
                {Object.entries(SPORT_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                aria-label="Gender"
                className="h-10 border border-[#D4D4D4] bg-white px-2 text-xs"
              >
                <option value="unisex">Unisex</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="kids">Kids</option>
              </select>
            </div>

            {/* Sizes + Quick Presets */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label className="text-xs font-semibold uppercase tracking-wider">
                  Sizes (comma-separated) *
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSizesInput('US 7, US 8, US 9, US 10, US 11, US 12')}
                    className="border border-[#D4D4D4] px-2 py-0.5 text-[10px] font-bold uppercase hover:border-black cursor-pointer"
                  >
                    US Shoes
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizesInput('EU 39, EU 40, EU 41, EU 42, EU 43, EU 44')}
                    className="border border-[#D4D4D4] px-2 py-0.5 text-[10px] font-bold uppercase hover:border-black cursor-pointer"
                  >
                    EU Shoes
                  </button>
                  <button
                    type="button"
                    onClick={() => setSizesInput('XS, S, M, L, XL, XXL')}
                    className="border border-[#D4D4D4] px-2 py-0.5 text-[10px] font-bold uppercase hover:border-black cursor-pointer"
                  >
                    Apparel
                  </button>
                </div>
              </div>
              <input
                type="text"
                required
                value={sizesInput}
                onChange={(e) => setSizesInput(e.target.value)}
                className="h-10 w-full border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
              />
            </div>

            {/* Primary Image Preset or Custom URL + Live Preview */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_120px] items-start border-t border-[#E5E5E5] pt-4">
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider">
                  Primary Image (Preset or Custom HTTPS URL)
                </label>
                <select
                  value={IMAGE_PRESETS.some((p) => p.value === primaryImage) ? primaryImage : ''}
                  onChange={(e) => {
                    if (e.target.value) setPrimaryImage(e.target.value);
                  }}
                  className="h-9 w-full border border-[#D4D4D4] bg-white px-2.5 text-xs"
                >
                  <option value="">Choose studio preset...</option>
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={primaryImage}
                  onChange={(e) => setPrimaryImage(e.target.value)}
                  placeholder="https://example.com/shoe.jpg"
                  className="h-9 w-full border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
                <textarea
                  rows={2}
                  value={extraImagesInput}
                  onChange={(e) => setExtraImagesInput(e.target.value)}
                  placeholder="Additional gallery URLs (one per line or comma-separated)"
                  className="w-full border border-[#D4D4D4] p-2.5 text-xs outline-none focus:border-black resize-none"
                />
              </div>
              <div className="aspect-square w-full sm:w-[120px] border border-[#E5E5E5] bg-[#F5F5F5] overflow-hidden flex items-center justify-center">
                {previewUrl ? (
                  <SafeImage
                    src={previewUrl}
                    alt="Preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] text-[#767677] px-2 text-center">No preview</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Specs / Highlights (one per line)
              </label>
              <textarea
                rows={2}
                value={specsInput}
                onChange={(e) => setSpecsInput(e.target.value)}
                className="w-full border border-[#D4D4D4] p-2.5 text-xs outline-none focus:border-black resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNew}
                  onChange={(e) => setIsNew(e.target.checked)}
                  className="accent-black"
                />
                New Arrival
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-black"
                />
                Featured on Home
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTrending}
                  onChange={(e) => setIsTrending(e.target.checked)}
                  className="accent-black"
                />
                Trending
              </label>
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-600" role="alert">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E5E5E5]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 border border-[#D4D4D4] px-5 text-xs font-bold uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 bg-black px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer"
              >
                {editing ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ProductCsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        existingProducts={products}
        onAddProduct={onAddProduct}
        onUpdateProduct={onUpdateProduct}
      />
    </div>
  );
};
