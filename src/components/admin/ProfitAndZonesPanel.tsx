import React, { useMemo, useState } from 'react';
import { Download, MapPin, TrendingUp } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useStore } from '../../context/StoreContext';
import type { Order, Product } from '../../types/store';
import { downloadCsvFile } from '../../utils/adminReportsAndFit';
import {
  buildProfitAndZoneCsv,
  clampDefaultCostPercent,
  computeDeliveryZoneRevenue,
  computeProfitAndMarginReport,
} from '../../utils/profitAndZoneAnalytics';

interface ProfitAndZonesPanelProps {
  products: Product[];
  orders: Order[];
}

export const ProfitAndZonesPanel: React.FC<ProfitAndZonesPanelProps> = ({
  products,
  orders,
}) => {
  const { formatPrice } = useCurrency();
  const { addToast } = useStore();
  const [defaultCostPct, setDefaultCostPct] = useState(55);

  const profit = useMemo(
    () => computeProfitAndMarginReport(products, orders, defaultCostPct),
    [defaultCostPct, orders, products]
  );

  const zoneRows = useMemo(() => computeDeliveryZoneRevenue(orders), [orders]);

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(
      `sportify-profit-zones-${stamp}.csv`,
      buildProfitAndZoneCsv(profit, zoneRows)
    );
    addToast('Exported Profit & Delivery Zone CSV report.', 'success');
  };

  return (
    <section className="space-y-6 border border-[#E5E5E5] bg-white p-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EFEFEF] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#467867]">
            <TrendingUp className="h-3.5 w-3.5" /> Profit, Margin &amp; Regional Demand
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold uppercase text-black">
            Profitability &amp; Delivery Zone Report
          </h2>
          <p className="mt-0.5 text-xs text-[#666666]">
            Uses exact <span className="font-semibold text-black">Unit Cost ($)</span> where set (
            {profit.exactCostProductsCount} SKUs) and default cost ratio for the remaining{' '}
            {profit.estimatedCostProductsCount} SKUs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 border border-[#D4D4D4] bg-[#FAFAFA] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#444444]">
            <span>Est. Cost %</span>
            <input
              type="number"
              min={5}
              max={95}
              value={defaultCostPct}
              onChange={(e) => setDefaultCostPct(clampDefaultCostPercent(Number(e.target.value)))}
              aria-label="Default estimated cost percentage"
              className="h-7 w-14 border border-[#D4D4D4] bg-white px-2 text-xs text-black tabular-nums outline-none focus:border-black"
            />
          </label>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-10 items-center gap-2 border border-black px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#F5F5F5] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Report CSV
          </button>
        </div>
      </div>

      {/* Profit KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="bg-[#F5F5F5] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
            Merchandise Revenue
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {formatPrice(profit.totalRevenue, { compact: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-[#666666] tabular-nums">
            Discounts: -{formatPrice(profit.totalDiscount, { compact: true })}
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
            Total COGS
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {formatPrice(profit.totalCost, { compact: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-[#666666] tabular-nums">
            Shipping: {formatPrice(profit.totalShippingCollected, { compact: true })}
          </p>
        </div>
        <div className="border border-[#467867] bg-[#ECF5F2] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2F5B4C]">
            Net Profit
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-[#2F5B4C] tabular-nums">
            {formatPrice(profit.netProfit, { compact: true })}
          </p>
          <p className="mt-0.5 text-[11px] text-[#2F5B4C]">Excluding cancelled orders</p>
        </div>
        <div className="bg-black p-4 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-300">
            Gross Margin
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-white tabular-nums">
            {profit.marginPercent.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-300">
            {profit.exactCostProductsCount > 0 ? 'Mixed exact & est.' : `Based on ${defaultCostPct}% cost`}
          </p>
        </div>
      </div>

      {/* Two-column breakdown: Zone Revenue + Product Profit */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1.35fr]">
        {/* Delivery Zone Revenue */}
        <div className="border border-[#EFEFEF] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EFEFEF] pb-2.5">
            <MapPin className="h-4 w-4 text-[#467867]" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Sales by Delivery Zone &amp; City
            </h3>
          </div>

          {zoneRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#666666]">No active orders yet.</p>
          ) : (
            <div className="space-y-3.5">
              {zoneRows.map((zone) => (
                <div key={zone.zoneKey} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-semibold text-black truncate">{zone.label}</span>
                    <span className="shrink-0 font-bold text-black tabular-nums">
                      {formatPrice(zone.revenue, { compact: true })}{' '}
                      <span className="font-normal text-[#666666]">
                        ({zone.ordersCount} · {zone.sharePercent}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[#EFEFEF]">
                    <div
                      className="h-full bg-[#111111]"
                      style={{ width: `${Math.max(4, Math.min(100, zone.sharePercent))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Product Profit & Margin Table */}
        <div className="border border-[#EFEFEF] overflow-x-auto">
          <div className="border-b border-[#EFEFEF] bg-[#F5F5F5] px-4 py-2.5">
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Profit &amp; Margin by Product
            </h3>
          </div>
          {profit.productRows.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#666666]">
              Place orders to populate product profit breakdown.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#EFEFEF] text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                <tr>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-3 py-2.5 text-right">Qty</th>
                  <th className="px-3 py-2.5 text-right">Revenue</th>
                  <th className="px-3 py-2.5 text-right">Cost</th>
                  <th className="px-3 py-2.5 text-right">Profit</th>
                  <th className="px-4 py-2.5 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {profit.productRows.slice(0, 8).map((row) => (
                  <tr key={row.productId} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-black">{row.name}</p>
                      <p className="text-[10px] uppercase tracking-wider text-[#767677]">
                        {row.isExactCost ? 'Exact cost' : 'Est. cost'}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{row.unitsSold}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {formatPrice(row.revenue, { compact: true })}
                    </td>
                    <td className="px-3 py-2.5 text-right text-[#666666] tabular-nums">
                      {formatPrice(row.totalCost, { compact: true })}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-[#2F5B4C] tabular-nums">
                      {formatPrice(row.netProfit, { compact: true })}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                      {row.marginPercent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
};
