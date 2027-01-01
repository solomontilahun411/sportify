import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Download,
  Package,
  ShieldCheck,
  ShoppingCart,
  Users,
  Boxes,
  Tag,
  MessageSquare,
  MessageCircleQuestion,
  RefreshCcw,
  Gift,
  Inbox,
  Mail,
  Settings,
} from 'lucide-react';
import { AnalyticsTab } from '../components/admin/AnalyticsTab';
import { BulkOrdersTab } from '../components/admin/BulkOrdersTab';
import { CouponsTab } from '../components/admin/CouponsTab';
import { CustomersTab } from '../components/admin/CustomersTab';
import { ExportReportsBar } from '../components/admin/ExportReportsBar';
import { GiftCardsTab } from '../components/admin/GiftCardsTab';
import { InventoryTab } from '../components/admin/InventoryTab';
import { OrdersTab } from '../components/admin/OrdersTab';
import { ProductsTab } from '../components/admin/ProductsTab';
import { QuestionsTab } from '../components/admin/QuestionsTab';
import { ReturnsTab } from '../components/admin/ReturnsTab';
import { ReviewsTab } from '../components/admin/ReviewsTab';
import { SettingsTab } from '../components/admin/SettingsTab';
import { SubscribersTab } from '../components/admin/SubscribersTab';
import { SupportTab } from '../components/admin/SupportTab';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { Order, OrderStatus } from '../types/store';
import { buildOrdersCsv, downloadCsvFile } from '../utils/adminReportsAndFit';
import { loadSupportMessages } from '../utils/ethiopiaDeliveryAndClub';
import { loadReturnRequests } from '../utils/returnsAndGiftCards';
import { LOW_STOCK_THRESHOLD } from '../utils/storeLogic';
import { loadSubscribers } from '../utils/storeSettingsAndNewsletter';
import { loadBulkInquiries } from '../utils/wholesaleAndBulkImport';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'bulk-orders'
  | 'returns'
  | 'gift-cards'
  | 'coupons'
  | 'reviews'
  | 'qa'
  | 'support'
  | 'subscribers'
  | 'customers'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const { user, allUsers, login } = useAuth();
  const {
    products,
    orders,
    coupons,
    reviews,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrderStatus,
    verifyOrderPayment,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [openReturnsCount, setOpenReturnsCount] = useState(
    () => loadReturnRequests().filter((r) => r.status === 'Requested').length
  );
  const [openSupportCount, setOpenSupportCount] = useState(
    () => loadSupportMessages().filter((m) => m.status !== 'resolved').length
  );
  const [activeSubscribersCount, setActiveSubscribersCount] = useState(
    () => loadSubscribers().filter((s) => s.isActive).length
  );
  const [newBulkCount, setNewBulkCount] = useState(
    () => loadBulkInquiries().filter((b) => b.status === 'new').length
  );
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const metrics = useMemo(() => {
    const lowStock = products.filter((p) => p.stock <= LOW_STOCK_THRESHOLD).length;
    return { lowStock };
  }, [products]);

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
            onClick={() => setTab('products')}
            className="inline-flex h-10 items-center gap-2 bg-black px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer"
          >
            <Package className="h-4 w-4" /> Manage Products
          </button>
        </div>
      </div>

      {/* Export & Reports Bar */}
      <div className="mt-5">
        <ExportReportsBar orders={orders} products={products} users={allUsers} />
      </div>

      {/* Tabs */}
      <div className="mt-4 flex flex-wrap gap-x-1 gap-y-0 border-b border-[#E5E5E5] print:hidden">
        {(
          [
            { id: 'overview', label: 'Analytics', icon: BarChart3 },
            { id: 'products', label: `Products (${products.length})`, icon: Package },
            { id: 'inventory', label: `Inventory (${metrics.lowStock})`, icon: Boxes },
            { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
            {
              id: 'bulk-orders',
              label: newBulkCount > 0 ? `Bulk Orders (${newBulkCount})` : 'Bulk Orders',
              icon: Briefcase,
            },
            { id: 'returns', label: openReturnsCount > 0 ? `Returns (${openReturnsCount})` : 'Returns', icon: RefreshCcw },
            { id: 'gift-cards', label: 'Gift Cards', icon: Gift },
            { id: 'coupons', label: `Coupons (${coupons.length})`, icon: Tag },
            { id: 'reviews', label: `Reviews (${reviews.length})`, icon: MessageSquare },
            { id: 'qa', label: 'Q&A', icon: MessageCircleQuestion },
            {
              id: 'support',
              label: openSupportCount > 0 ? `Support (${openSupportCount})` : 'Support',
              icon: Inbox,
            },
            {
              id: 'subscribers',
              label:
                activeSubscribersCount > 0
                  ? `Subscribers (${activeSubscribersCount})`
                  : 'Subscribers',
              icon: Mail,
            },
            { id: 'customers', label: `Customers (${allUsers.length})`, icon: Users },
            { id: 'settings', label: 'Settings', icon: Settings },
          ] as { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-black text-black'
                  : 'border-transparent text-[#666666] hover:text-black'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'overview' && <AnalyticsTab products={products} orders={orders} />}

        {tab === 'products' && (
          <ProductsTab
            products={products}
            onAddProduct={addProduct}
            onUpdateProduct={updateProduct}
            onDeleteProduct={deleteProduct}
          />
        )}

        {tab === 'orders' && (
          <OrdersTab
            orders={orders}
            onUpdateStatus={(orderId, status: OrderStatus) => updateOrderStatus(orderId, status)}
            onVerifyPayment={verifyOrderPayment}
            onOpenInvoice={(order) => setInvoiceOrder(order)}
          />
        )}

        {tab === 'bulk-orders' && <BulkOrdersTab onCountChange={setNewBulkCount} />}

        {tab === 'returns' && <ReturnsTab onCountChange={setOpenReturnsCount} />}

        {tab === 'gift-cards' && <GiftCardsTab />}

        {tab === 'inventory' && <InventoryTab />}

        {tab === 'coupons' && <CouponsTab />}

        {tab === 'reviews' && <ReviewsTab />}

        {tab === 'qa' && <QuestionsTab />}

        {tab === 'support' && <SupportTab onCountChange={setOpenSupportCount} />}

        {tab === 'subscribers' && <SubscribersTab onCountChange={setActiveSubscribersCount} />}

        {tab === 'customers' && (
          <CustomersTab
            users={allUsers}
            orders={orders}
            onOpenInvoice={(order) => setInvoiceOrder(order)}
          />
        )}

        {tab === 'settings' && <SettingsTab />}
      </div>

      </main>
      <OrderInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </>
  );
};
