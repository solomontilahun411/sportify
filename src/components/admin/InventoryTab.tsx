import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, PackagePlus, Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { classifyInventoryStatus, LOW_STOCK_THRESHOLD } from '../../utils/storeLogic';
import { SafeImage } from '../SafeImage';

type StockFilter = 'all' | 'low' | 'out';

export const InventoryTab: React.FC = () => {
  const { products, adjustProductStock, setProductStock } = useStore();
  const [filter, setFilter] = useState<StockFilter>('all');
  const [query, setQuery] = useState('');
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});

  const stats = useMemo(() => {
    const out = products.filter((p) => p.stock <= 0).length;
    const low = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD).length;
    const healthy = products.filter((p) => p.stock > LOW_STOCK_THRESHOLD).length;
    const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
    return { out, low, healthy, totalUnits };
  }, [products]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => {
        if (filter === 'low' && !(p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD)) return false;
        if (filter === 'out' && p.stock > 0) return false;
        if (q) {
          const hay = `${p.name} ${p.sku} ${p.categoryLabel}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.stock - b.stock);
  }, [filter, products, query]);

  const handleSetExact = (productId: string, fallback: number) => {
    const raw = draftStock[productId];
    if (raw === undefined || raw.trim() === '') return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setProductStock(productId, parsed);
    setDraftStock((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
    void fallback;
  };

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="bg-[#F5F5F5] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Total Units
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-black tabular-nums">
            {stats.totalUnits}
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Healthy Stock (&gt;{LOW_STOCK_THRESHOLD})
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-[#467867] tabular-nums">
            {stats.healthy}
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Low Stock (1–{LOW_STOCK_THRESHOLD})
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-amber-700 tabular-nums">
            {stats.low}
          </p>
        </div>
        <div className="bg-[#F5F5F5] p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
            Out of Stock
          </p>
          <p className="mt-2 font-display text-4xl font-extrabold text-red-600 tabular-nums">
            {stats.out}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 border border-[#E5E5E5] bg-[#F5F5F5] p-1">
          {(
            [
              { id: 'all', label: `All (${products.length})` },
              { id: 'low', label: `Low Stock (${stats.low})` },
              { id: 'out', label: `Out of Stock (${stats.out})` },
            ] as { id: StockFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === item.id ? 'bg-black text-white' : 'text-[#444444] hover:text-black'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex h-10 items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
          <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SKU or product..."
            aria-label="Search inventory"
            className="w-48 bg-transparent text-xs outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-[#E5E5E5]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Units</th>
              <th className="px-4 py-3 text-right">Quick Restock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEF]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-[#666666]">
                  No SKUs match the current inventory filter.
                </td>
              </tr>
            ) : (
              rows.map((prod) => {
                const status = classifyInventoryStatus(prod.stock);
                const inputVal = draftStock[prod.id] ?? String(prod.stock);
                return (
                  <tr key={prod.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-12 shrink-0 bg-[#F5F5F5] overflow-hidden">
                          <SafeImage src={prod.images[0]} alt={prod.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-black truncate">{prod.name}</p>
                          <p className="text-xs text-[#666666]">{prod.categoryLabel}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#555555] font-mono tabular-nums">
                      {prod.sku}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {status === 'Out of Stock' ? (
                        <span className="inline-flex items-center gap-1 text-red-600">
                          <AlertTriangle className="h-3.5 w-3.5" /> Out of Stock
                        </span>
                      ) : status === 'Low Stock' ? (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <AlertTriangle className="h-3.5 w-3.5" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#467867]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> In Stock
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={inputVal}
                          onChange={(e) =>
                            setDraftStock((prev) => ({ ...prev, [prod.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSetExact(prod.id, prod.stock);
                          }}
                          aria-label={`Stock units for ${prod.name}`}
                          className="h-9 w-20 border border-[#D4D4D4] px-2 text-xs font-semibold tabular-nums outline-none focus:border-black"
                        />
                        {draftStock[prod.id] !== undefined &&
                          draftStock[prod.id] !== String(prod.stock) && (
                            <button
                              type="button"
                              onClick={() => handleSetExact(prod.id, prod.stock)}
                              className="h-9 bg-black px-2.5 text-[11px] font-bold uppercase text-white cursor-pointer"
                            >
                              Set
                            </button>
                          )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjustProductStock(prod.id, -1)}
                          disabled={prod.stock === 0}
                          aria-label={`Remove 1 unit from ${prod.name}`}
                          className="h-8 border border-[#D4D4D4] px-2.5 text-xs font-semibold text-black hover:border-black disabled:opacity-40 cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustProductStock(prod.id, 10)}
                          aria-label={`Restock 10 units of ${prod.name}`}
                          className="inline-flex h-8 items-center gap-1 border border-black bg-white px-2.5 text-xs font-bold text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                        >
                          <PackagePlus className="h-3.5 w-3.5" /> +10
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustProductStock(prod.id, 25)}
                          aria-label={`Restock 25 units of ${prod.name}`}
                          className="h-8 bg-black px-2.5 text-xs font-bold text-white hover:bg-neutral-800 cursor-pointer"
                        >
                          +25
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
