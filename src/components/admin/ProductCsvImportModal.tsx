import React, { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Upload, X } from 'lucide-react';
import { ASSETS } from '../../data/catalogData';
import type { Product } from '../../types/store';
import { downloadCsvFile } from '../../utils/adminReportsAndFit';
import {
  buildProductImportTemplateCsv,
  MAX_IMPORT_ROWS,
  parseProductImportCsv,
  type ProductCsvImportRow,
} from '../../utils/wholesaleAndBulkImport';

interface ProductCsvImportModalProps {
  open: boolean;
  onClose: () => void;
  existingProducts: Product[];
  onAddProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => void;
  onUpdateProduct: (id: string, patch: Partial<Product>) => void;
}

export const ProductCsvImportModal: React.FC<ProductCsvImportModalProps> = ({
  open,
  onClose,
  existingProducts,
  onAddProduct,
  onUpdateProduct,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [rawCsv, setRawCsv] = useState('');
  const [parseError, setParseError] = useState('');
  const [rows, setRows] = useState<ProductCsvImportRow[]>([]);
  const [resultSummary, setResultSummary] = useState<{
    created: number;
    updated: number;
    skipped: number;
  } | null>(null);

  const stats = useMemo(() => {
    const createCount = rows.filter((r) => r.action === 'create').length;
    const updateCount = rows.filter((r) => r.action === 'update').length;
    const errorCount = rows.filter((r) => r.action === 'error').length;
    return { createCount, updateCount, errorCount };
  }, [rows]);

  if (!open) return null;

  const analyzeCsv = (text: string) => {
    setRawCsv(text);
    setResultSummary(null);
    if (!text.trim()) {
      setRows([]);
      setParseError('');
      return;
    }
    const parsed = parseProductImportCsv(text, existingProducts, ASSETS.runningShoe);
    if (!parsed.ok) {
      setParseError(parsed.error);
      setRows([]);
      return;
    }
    setParseError('');
    setRows(parsed.rows);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setParseError('CSV file must be 2 MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      analyzeCsv(String(reader.result ?? ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleDownloadTemplate = () => {
    downloadCsvFile('sportify-products-template.csv', buildProductImportTemplateCsv());
  };

  const handleLoadSample = () => {
    analyzeCsv(buildProductImportTemplateCsv().replace(/^\uFEFF/, ''));
  };

  const handleImport = () => {
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (const row of rows) {
      if (row.action === 'create' && row.payload) {
        onAddProduct(row.payload);
        created += 1;
      } else if (row.action === 'update' && row.matchId && row.payload) {
        onUpdateProduct(row.matchId, row.payload);
        updated += 1;
      } else {
        skipped += 1;
      }
    }

    setResultSummary({ created, updated, skipped });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col border border-black bg-white">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-6 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#467867]">
              Bulk Catalog Upload
            </p>
            <h3 className="font-display text-2xl font-extrabold uppercase text-black">
              Import Products from CSV
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CSV import modal"
            className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] text-black hover:border-black cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F5F5F5] p-4">
            <div className="text-xs text-[#444444]">
              <p className="font-bold text-black">
                Required columns: <span className="font-mono">name, price</span>
              </p>
              <p className="mt-0.5">
                Optional: <span className="font-mono">sku, category, sport, gender, original_price, stock, sizes, description, image_url, featured, new_arrival</span> (max {MAX_IMPORT_ROWS} rows).
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex h-9 items-center border border-[#D4D4D4] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
              >
                Load Sample
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex h-9 items-center gap-1.5 border border-black bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-[#EFEFEF] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Template CSV
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-10 items-center gap-2 border border-dashed border-black bg-white px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#F5F5F5] cursor-pointer"
            >
              <Upload className="h-4 w-4" /> Choose CSV File
            </button>
            <span className="text-xs text-[#666666]">or paste CSV text below</span>
          </div>

          <textarea
            value={rawCsv}
            onChange={(e) => analyzeCsv(e.target.value)}
            rows={5}
            placeholder="sku,name,category,sport,gender,price,stock,sizes&#10;SP-RUN-501,Abyssinia Tempo Carbon,running-shoes,running,unisex,145,32,US 8|US 9|US 10"
            className="w-full border border-[#D4D4D4] p-3 font-mono text-xs outline-none focus:border-black"
          />

          {parseError && (
            <div className="flex items-center gap-2 border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {resultSummary && (
            <div className="flex items-center gap-2 border border-[#467867] bg-[#ECF5F2] px-4 py-3 text-xs font-semibold text-[#2F5B4C]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Import complete: {resultSummary.created} created, {resultSummary.updated} updated
                {resultSummary.skipped > 0 ? `, ${resultSummary.skipped} skipped` : ''}.
              </span>
            </div>
          )}

          {rows.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider">
                <span className="bg-black px-2 py-0.5 text-white tabular-nums">
                  {stats.createCount} New
                </span>
                <span className="bg-[#ECF5F2] px-2 py-0.5 text-[#2F5B4C] tabular-nums">
                  {stats.updateCount} Update
                </span>
                {stats.errorCount > 0 && (
                  <span className="bg-red-100 px-2 py-0.5 text-red-700 tabular-nums">
                    {stats.errorCount} Invalid
                  </span>
                )}
              </div>

              <div className="overflow-x-auto border border-[#E5E5E5]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5E5E5] bg-[#F5F5F5] text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                    <tr>
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Product Name</th>
                      <th className="px-3 py-2">Price</th>
                      <th className="px-3 py-2">Stock</th>
                      <th className="px-3 py-2">Status / Issue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEFEF]">
                    {rows.map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="px-3 py-2 tabular-nums text-[#666666]">{r.rowNumber}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                              r.action === 'create'
                                ? 'bg-black text-white'
                                : r.action === 'update'
                                  ? 'bg-[#ECF5F2] text-[#2F5B4C]'
                                  : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {r.action}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono">{r.sku}</td>
                        <td className="px-3 py-2 font-semibold text-black">{r.name}</td>
                        <td className="px-3 py-2 tabular-nums">${r.price.toFixed(2)}</td>
                        <td className="px-3 py-2 tabular-nums">{r.stock}</td>
                        <td className="px-3 py-2 text-[#666666]">
                          {r.error ? (
                            <span className="text-red-600">{r.error}</span>
                          ) : r.action === 'update' ? (
                            'Matches existing SKU/name'
                          ) : (
                            'Ready to create'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E5E5] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 border border-[#D4D4D4] px-5 text-xs font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={stats.createCount + stats.updateCount === 0}
            onClick={handleImport}
            className="h-10 bg-black px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
          >
            Import {stats.createCount + stats.updateCount} Valid Row(s)
          </button>
        </div>
      </div>
    </div>
  );
};
