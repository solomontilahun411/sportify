import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Star } from 'lucide-react';
import { SafeImage } from '../SafeImage';
import { ProfitAndZonesPanel } from './ProfitAndZonesPanel';
import type { Order, Product } from '../../types/store';
import {
  computeCategoryOrSportSales,
  computeInventoryHealth,
  computeOrderStatusBreakdown,
  computeTopProducts,
} from '../../utils/storeAnalytics';
import { LOW_STOCK_THRESHOLD } from '../../utils/storeLogic';

interface AnalyticsTabProps {
  products: Product[];
  orders: Order[];
}

const STATUS_BAR_COLORS: Record<string, string> = {
  'Pending Payment': '#A3A3A3',
  Processing: '#525252',
  Shipped: '#467867',
  Delivered: '#111111',
  Cancelled: '#DC2626',
};

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ products, orders }) => {
  const [groupBy, setGroupBy] = useState<'category' | 'sport'>('category');
  const [metricMode, setMetricMode] = useState<'salesIndex' | 'orderRevenue'>('salesIndex');

  const kpis = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const lowStock = products.filter((p) => p.stock <= LOW_STOCK_THRESHOLD).length;
    const avgOrder = activeOrders.length ? totalSales / activeOrders.length : 0;
    const totalUnitsSold = activeOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, item) => s + item.quantity, 0),
      0
    );
    return {
      totalSales,
      totalOrders: orders.length,
      activeOrdersCount: activeOrders.length,
      lowStock,
      avgOrder,
      totalUnitsSold,
    };
  }, [orders, products]);

  const revenueData = useMemo(() => {
    const raw = computeCategoryOrSportSales(products, orders, groupBy);
    return [...raw].sort((a, b) => b[metricMode] - a[metricMode]);
  }, [products, orders, groupBy, metricMode]);

  const statusBreakdown = useMemo(() => computeOrderStatusBreakdown(orders), [orders]);

  const inventoryHealth = useMemo(
    () => computeInventoryHealth(products, LOW_STOCK_THRESHOLD),
    [products]
  );

  const inventoryPieData = useMemo(
    () =>
      [
        { name: 'Healthy Stock', value: inventoryHealth.healthy, color: '#111111' },
        { name: 'Low Stock', value: inventoryHealth.lowStock, color: '#467867' },
        { name: 'Out of Stock', value: inventoryHealth.outOfStock, color: '#DC2626' },
      ].filter((d) => d.value > 0),
    [inventoryHealth]
  );

  const topProducts = useMemo(() => computeTopProducts(products, orders, 6), [products, orders]);

  return (
    <div className="space-y-8">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="bg-[#F5F5F5] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Net Sales
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-black tabular-nums">
            ${kpis.totalSales.toFixed(0)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666] tabular-nums">
            {kpis.activeOrdersCount} active orders · {kpis.totalUnitsSold} units
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Total Orders
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-black tabular-nums">
            {kpis.totalOrders}
          </p>
          <p className="mt-1 text-[11px] text-[#666666] tabular-nums">
            {kpis.totalOrders - kpis.activeOrdersCount} cancelled
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Avg Order Value
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-black tabular-nums">
            ${kpis.avgOrder.toFixed(0)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">Excluding cancelled</p>
        </div>
        <div className="bg-[#F5F5F5] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Low Stock SKUs
          </p>
          <p
            className={`mt-2 font-display text-4xl font-extrabold tabular-nums ${
              kpis.lowStock > 0 ? 'text-[#467867]' : 'text-black'
            }`}
          >
            {kpis.lowStock}
          </p>
          <p className="mt-1 text-[11px] text-[#666666] tabular-nums">
            {inventoryHealth.totalUnits.toLocaleString()} total units on hand
          </p>
        </div>
      </div>

      {/* Profit, Margin & Delivery Zone Analytics */}
      <ProfitAndZonesPanel products={products} orders={orders} />

      {/* Main Revenue / Demand Bar Chart */}
      <div className="border border-[#E5E5E5] bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-[#EFEFEF] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              {metricMode === 'salesIndex' ? 'Sales Demand Index' : 'Order Revenue'} by{' '}
              {groupBy === 'category' ? 'Category' : 'Sport'}
            </h2>
            <p className="mt-0.5 text-xs text-[#666666]">
              {metricMode === 'salesIndex'
                ? 'Weighted by catalog pricing and sell-through velocity'
                : 'Actual merchandise value across non-cancelled orders'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#D4D4D4]">
              <button
                type="button"
                onClick={() => setGroupBy('category')}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  groupBy === 'category' ? 'bg-black text-white' : 'bg-white text-[#555555] hover:text-black'
                }`}
              >
                Category
              </button>
              <button
                type="button"
                onClick={() => setGroupBy('sport')}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  groupBy === 'sport' ? 'bg-black text-white' : 'bg-white text-[#555555] hover:text-black'
                }`}
              >
                Sport
              </button>
            </div>
            <div className="inline-flex border border-[#D4D4D4]">
              <button
                type="button"
                onClick={() => setMetricMode('salesIndex')}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  metricMode === 'salesIndex'
                    ? 'bg-[#467867] text-white'
                    : 'bg-white text-[#555555] hover:text-black'
                }`}
              >
                Index
              </button>
              <button
                type="button"
                onClick={() => setMetricMode('orderRevenue')}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  metricMode === 'orderRevenue'
                    ? 'bg-[#467867] text-white'
                    : 'bg-white text-[#555555] hover:text-black'
                }`}
              >
                Orders
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData} margin={{ top: 10, right: 20, left: 4, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFEFEF" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#444444' }}
                axisLine={{ stroke: '#D4D4D4' }}
                tickLine={false}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={58}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#666666' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${Number(v).toLocaleString()}`}
              />
              <Tooltip
                cursor={{ fill: '#F5F5F5' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #111111',
                  borderRadius: 0,
                  fontSize: '12px',
                }}
                formatter={(value) => [
                  `$${Number(value ?? 0).toLocaleString()}`,
                  metricMode === 'salesIndex' ? 'Sales Index' : 'Order Revenue',
                ]}
              />
              <Bar
                dataKey={metricMode}
                fill={metricMode === 'salesIndex' ? '#111111' : '#467867'}
                radius={[0, 0, 0, 0]}
                maxBarSize={56}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Secondary Charts Grid: Orders by Status + Inventory Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Orders by Status */}
        <div className="border border-[#E5E5E5] bg-white p-6">
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            Orders by Status
          </h2>
          <p className="mt-0.5 text-xs text-[#666666]">
            Fulfillment pipeline distribution across all {orders.length} orders
          </p>
          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={statusBreakdown}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EFEFEF" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#666666' }}
                  axisLine={{ stroke: '#D4D4D4' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="status"
                  width={120}
                  tick={{ fontSize: 11, fill: '#111111' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F5F5F5' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #111111',
                    borderRadius: 0,
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value ?? 0} orders`, 'Count']}
                />
                <Bar dataKey="count" maxBarSize={24} isAnimationActive={false}>
                  {statusBreakdown.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_BAR_COLORS[entry.status] ?? '#111111'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Health Donut */}
        <div className="border border-[#E5E5E5] bg-white p-6">
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            Inventory Health
          </h2>
          <p className="mt-0.5 text-xs text-[#666666]">
            {products.length} catalog SKUs · low-stock threshold ≤ {LOW_STOCK_THRESHOLD} units
          </p>
          <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
            <div className="h-52 w-52 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={inventoryPieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {inventoryPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #111111',
                      borderRadius: 0,
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value ?? 0} SKUs`, 'Count']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 w-full space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-2">
                <span className="inline-flex items-center gap-2 font-semibold text-black">
                  <span className="h-3 w-3 bg-[#111111]" />
                  Healthy Stock
                </span>
                <span className="font-bold tabular-nums">{inventoryHealth.healthy} SKUs</span>
              </div>
              <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-2">
                <span className="inline-flex items-center gap-2 font-semibold text-black">
                  <span className="h-3 w-3 bg-[#467867]" />
                  Low Stock (1–{LOW_STOCK_THRESHOLD})
                </span>
                <span className="font-bold text-[#467867] tabular-nums">
                  {inventoryHealth.lowStock} SKUs
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-2">
                <span className="inline-flex items-center gap-2 font-semibold text-black">
                  <span className="h-3 w-3 bg-[#DC2626]" />
                  Out of Stock
                </span>
                <span className="font-bold text-red-600 tabular-nums">
                  {inventoryHealth.outOfStock} SKUs
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 text-[#555555]">
                <span>Total Warehouse Units</span>
                <span className="font-bold text-black tabular-nums">
                  {inventoryHealth.totalUnits.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="border border-[#E5E5E5] bg-white">
        <div className="border-b border-[#EFEFEF] px-6 py-4">
          <h2 className="font-display text-2xl font-bold uppercase text-black">Top Products</h2>
          <p className="text-xs text-[#666666]">
            Ranked by order revenue, units sold, and customer review volume
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
              <tr>
                <th className="px-6 py-3">Product</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Units Sold</th>
                <th className="px-4 py-3 text-right">Order Revenue</th>
                <th className="px-4 py-3 text-right">Rating</th>
                <th className="px-6 py-3 text-right">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF]">
              {topProducts.map((row) => (
                <tr key={row.productId} className="hover:bg-[#FAFAFA]">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-14 shrink-0 overflow-hidden bg-[#F5F5F5]">
                        <SafeImage
                          src={row.image}
                          alt={row.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-black truncate">{row.name}</p>
                        <p className="text-xs text-[#666666]">{row.categoryLabel}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">${row.price}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {row.unitsSold}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-black tabular-nums">
                    ${row.revenue.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-black">
                      <Star className="h-3.5 w-3.5 fill-black text-black" />
                      {row.rating.toFixed(1)}
                      <span className="text-[#888888]">({row.reviewCount})</span>
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right tabular-nums">
                    <span
                      className={`text-xs font-semibold ${
                        row.stock <= 0
                          ? 'text-red-600'
                          : row.stock <= LOW_STOCK_THRESHOLD
                            ? 'text-[#467867]'
                            : 'text-[#111111]'
                      }`}
                    >
                      {row.stock}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
