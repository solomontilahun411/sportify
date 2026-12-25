import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Users,
  X,
  Edit3,
  Boxes,
  Tag,
  MessageSquare,
  RefreshCcw,
  Gift,
} from 'lucide-react';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';
import { CouponsTab } from '../components/admin/CouponsTab';
import { CustomersTab } from '../components/admin/CustomersTab';
import { ExportReportsBar } from '../components/admin/ExportReportsBar';
import { GiftCardsTab } from '../components/admin/GiftCardsTab';
import { InventoryTab } from '../components/admin/InventoryTab';
import { OrdersTab } from '../components/admin/OrdersTab';
import { ReturnsTab } from '../components/admin/ReturnsTab';
import { ReviewsTab } from '../components/admin/ReviewsTab';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { ASSETS } from '../data/catalogData';
import type { Gender, Order, OrderStatus, Product, ProductCategory, SportSlug } from '../types/store';
import { buildOrdersCsv, downloadCsvFile } from '../utils/adminReportsAndFit';
import { loadReturnRequests } from '../utils/returnsAndGiftCards';
import { LOW_STOCK_THRESHOLD } from '../utils/storeLogic';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'returns'
  | 'gift-cards'
  | 'coupons'
  | 'reviews'
  | 'customers';

export const AdminDashboardPage: React.FC = () => {
  const { user, allUsers, login } = useAuth();
  const { products, orders, coupons, reviews, addProduct, updateProduct, deleteProduct, updateOrderStatus } =
    useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [openReturnsCount, setOpenReturnsCount] = useState(
    () => loadReturnRequests().filter((r) => r.status === 'Requested').length
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Form state for add/edit product
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [price, setPrice] = useState('120');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [category, setCategory] = useState<ProductCategory>('running-shoes');
  const [sport, setSport] = useState<SportSlug>('running');
  const [gender, setGender] = useState<Gender>('unisex');
  const [image, setImage] = useState(ASSETS.runningShoe);

  const metrics = useMemo(() => {
    const lowStock = products.filter((p) => p.stock <= LOW_STOCK_THRESHOLD).length;
    return { lowStock };
  }, [products]);

  const openAddModal = () => {
    setEditing(null);
    setName('');
    setSubtitle('');
    setPrice('120');
    setOriginalPrice('');
    setStock('25');
    setCategory('running-shoes');
    setSport('running');
    setGender('unisex');
    setImage(ASSETS.runningShoe);
    setModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditing(prod);
    setName(prod.name);
    setSubtitle(prod.subtitle);
    setPrice(String(prod.price));
    setOriginalPrice(prod.originalPrice ? String(prod.originalPrice) : '');
    setStock(String(prod.stock));
    setCategory(prod.category);
    setSport(prod.sport);
    setGender(prod.gender);
    setImage(prod.images[0] ?? ASSETS.runningShoe);
    setModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Math.max(1, Number(price) || 0);
    const numOrig = originalPrice ? Number(originalPrice) : undefined;
    const discountPercent =
      numOrig && numOrig > numPrice ? Math.round(((numOrig - numPrice) / numOrig) * 100) : undefined;
    const categoryLabelMap: Record<ProductCategory, string> = {
      'running-shoes': 'Running Shoes',
      'basketball-shoes': 'Basketball Shoes',
      'lifestyle-sneakers': 'Lifestyle Sneakers',
      sportswear: 'Sportswear',
      'training-clothes': 'Training Clothes',
      accessories: 'Accessories',
    };
    const sportLabelMap: Record<SportSlug, string> = {
      football: 'Football',
      basketball: 'Basketball',
      running: 'Running',
      'gym-training': 'Gym & Training',
      tennis: 'Tennis',
      outdoor: 'Outdoor',
    };

    if (editing) {
      updateProduct(editing.id, {
        name: name.trim(),
        subtitle: subtitle.trim(),
        price: numPrice,
        originalPrice: numOrig,
        discountPercent,
        stock: Math.max(0, Number(stock) || 0),
        category,
        categoryLabel: categoryLabelMap[category],
        sport,
        sportLabel: sportLabelMap[sport],
        gender,
        images: [image, ...editing.images.slice(1)],
      });
    } else {
      addProduct({
        slug: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        sku: `SP-${Math.floor(1000 + Math.random() * 9000)}`,
        name: name.trim(),
        subtitle: subtitle.trim() || 'New seasonal athletic release',
        description: `${name.trim()} engineered for breathable comfort and responsive support across training and street wear.`,
        price: numPrice,
        originalPrice: numOrig,
        discountPercent,
        category,
        categoryLabel: categoryLabelMap[category],
        sport,
        sportLabel: sportLabelMap[sport],
        gender,
        sizes: ['S', 'M', 'L', 'XL'],
        colors: [{ name: 'Core Black', hex: '#111111' }],
        images: [image],
        stock: Math.max(0, Number(stock) || 0),
        isNew: true,
        isFeatured: true,
        specs: ['Engineered breathable performance construction', 'Durable all-surface outsole'],
      });
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`sportify-orders-${stamp}.csv`, buildOrdersCsv(orders));
  };

  if (!user || user.role !== 'admin') {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="border border-[#E5E5E5] bg-white p-10">
          <ShieldCheck className="mx-auto h-10 w-10 text-black mb-4" />
          <h1 className="font-display text-4xl font-extrabold uppercase text-black">
            Protected Admin Console
          </h1>
          <p className="mt-2 text-sm text-[#666666] leading-relaxed">
            Administrator access is required to manage inventory, products, customers, and order
            fulfillment.
          </p>
          <button
            type="button"
            onClick={() => login('admin@sportify.store', 'admin123')}
            className="mt-6 h-11 bg-black px-6 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 cursor-pointer"
          >
            Sign In as Demo Admin
          </button>
          <p className="mt-3 text-xs text-[#888888]">
            Demo credentials: admin@sportify.store / admin123
          </p>
        </div>
      </main>
    );
  }

  return (
    <>
      <main
        className={`mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 ${
          invoiceOrder ? 'print:hidden' : ''
        }`}
      >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#467867]">
            Admin Console · {user.email}
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
            Store Operations
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-2 border border-black px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#F5F5F5] cursor-pointer"
          >
            <Download className="h-4 w-4" /> Export Sales CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex h-10 items-center gap-2 bg-black px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Export & Reports Bar */}
      <div className="mt-5">
        <ExportReportsBar orders={orders} products={products} users={allUsers} />
      </div>

      {/* Tabs */}
      <div className="mt-4 flex overflow-x-auto gap-1 border-b border-[#E5E5E5] print:hidden">
        {(
          [
            { id: 'overview', label: 'Analytics', icon: BarChart3 },
            { id: 'products', label: `Products (${products.length})`, icon: Package },
            { id: 'inventory', label: `Inventory (${metrics.lowStock} low)`, icon: Boxes },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
            { id: 'returns', label: openReturnsCount > 0 ? `Returns (${openReturnsCount})` : 'Returns', icon: RefreshCcw },
            { id: 'gift-cards', label: 'Gift Cards', icon: Gift },
            { id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
            { id: 'reviews', label: `Reviews (${reviews.length})`, icon: MessageSquare },
            { id: 'customers', label: `Customers (${allUsers.length})`, icon: Users },
          ] as { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-black text-black'
                  : 'border-transparent text-[#666666] hover:text-black'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'overview' && <AnalyticsTab products={products} orders={orders} />}

        {tab === 'products' && (
          <div className="overflow-x-auto border border-[#E5E5E5]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {products.map((prod) => (
                  <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-14 shrink-0 bg-[#F5F5F5] overflow-hidden">
                          <SafeImage src={prod.images[0]} alt={prod.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-black truncate">{prod.name}</p>
                          <p className="text-xs text-[#666666] tabular-nums">{prod.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#444444]">{prod.categoryLabel}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">${prod.price}</td>
                    <td className="px-4 py-3 tabular-nums">
                      <span
                        className={`text-xs font-semibold ${
                          prod.stock <= 10 ? 'text-red-600' : 'text-[#111111]'
                        }`}
                      >
                        {prod.stock} units
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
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
                        onClick={() => deleteProduct(prod.id)}
                        aria-label={`Delete ${prod.name}`}
                        className="inline-flex p-2 text-[#767677] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' && (
          <OrdersTab
            orders={orders}
            onUpdateStatus={(orderId, status: OrderStatus) => updateOrderStatus(orderId, status)}
            onOpenInvoice={(order) => setInvoiceOrder(order)}
          />
        )}

        {tab === 'returns' && <ReturnsTab onCountChange={setOpenReturnsCount} />}

        {tab === 'gift-cards' && <GiftCardsTab />}

        {tab === 'inventory' && <InventoryTab />}

        {tab === 'coupons' && <CouponsTab />}

        {tab === 'reviews' && <ReviewsTab />}

        {tab === 'customers' && (
          <CustomersTab
            users={allUsers}
            orders={orders}
            onOpenInvoice={(order) => setInvoiceOrder(order)}
          />
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 w-full max-w-lg bg-white p-6 sm:p-8 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h2 className="font-display text-2xl font-bold uppercase text-black">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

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
                Subtitle
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Price ($) *
                </label>
                <input
                  required
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-10 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Original ($)
                </label>
                <input
                  type="number"
                  min={0}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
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
                className="h-10 border border-[#D4D4D4] bg-white px-2 text-xs"
              >
                <option value="running-shoes">Running Shoes</option>
                <option value="basketball-shoes">Basketball Shoes</option>
                <option value="lifestyle-sneakers">Lifestyle</option>
                <option value="sportswear">Sportswear</option>
                <option value="training-clothes">Training</option>
                <option value="accessories">Accessories</option>
              </select>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportSlug)}
                className="h-10 border border-[#D4D4D4] bg-white px-2 text-xs"
              >
                <option value="running">Running</option>
                <option value="basketball">Basketball</option>
                <option value="football">Football</option>
                <option value="gym-training">Gym &amp; Training</option>
                <option value="tennis">Tennis</option>
                <option value="outdoor">Outdoor</option>
              </select>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="h-10 border border-[#D4D4D4] bg-white px-2 text-xs"
              >
                <option value="unisex">Unisex</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="kids">Kids</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                Product Image Preset
              </label>
              <select
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-xs"
              >
                <option value={ASSETS.runningShoe}>Running Shoe Studio</option>
                <option value={ASSETS.trailRunner}>Trail Running Shoe (Olive/Black)</option>
                <option value={ASSETS.footballCleat}>Football Cleats (Black/White)</option>
                <option value={ASSETS.basketballShoe}>Basketball Shoe Studio</option>
                <option value={ASSETS.heroSneaker}>Suede Lifestyle Sneaker</option>
                <option value={ASSETS.performanceHoodie}>Heavyweight Fleece Hoodie</option>
                <option value={ASSETS.trackJacketBlack}>Matte Black Track Jacket</option>
                <option value={ASSETS.knitApparel}>Knit Track Apparel</option>
                <option value={ASSETS.trainingBackpack}>Ballistic Training Backpack</option>
                <option value={ASSETS.trainingGearKit}>Home Gym Equipment Kit</option>
                <option value={ASSETS.marathonRunners}>Outdoor Running Shell</option>
                <option value={ASSETS.gymTraining}>Gym &amp; Training Gear</option>
              </select>
            </div>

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
      </main>
      <OrderInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </>
  );
};
