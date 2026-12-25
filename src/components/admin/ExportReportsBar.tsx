import React from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useStore } from '../../context/StoreContext';
import type { Order, Product, User } from '../../types/store';
import {
  buildCustomersCsv,
  buildInventoryCsv,
  buildOrdersCsv,
  buildSummaryReportCsv,
  downloadCsvFile,
} from '../../utils/adminReportsAndFit';

interface ExportReportsBarProps {
  orders: Order[];
  products: Product[];
  users: User[];
}

export const ExportReportsBar: React.FC<ExportReportsBarProps> = ({
  orders,
  products,
  users,
}) => {
  const { t } = useLanguage();
  const { addToast } = useStore();
  const stamp = new Date().toISOString().slice(0, 10);

  const runExport = (label: string, filename: string, content: string) => {
    downloadCsvFile(filename, content);
    addToast(`${label} downloaded (${filename})`, 'success');
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3 print:hidden">
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#555555] mr-1">
        <FileSpreadsheet className="h-3.5 w-3.5 text-black" />
        <span>Export &amp; Reports:</span>
      </span>

      <button
        type="button"
        onClick={() =>
          runExport(t('adminExport.ordersCsv'), `sportify-orders-${stamp}.csv`, buildOrdersCsv(orders))
        }
        className="inline-flex h-8 items-center gap-1.5 border border-[#D4D4D4] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="h-3 w-3" />
        <span>{t('adminExport.ordersCsv')}</span>
      </button>

      <button
        type="button"
        onClick={() =>
          runExport(
            t('adminExport.customersCsv'),
            `sportify-customers-${stamp}.csv`,
            buildCustomersCsv(users, orders)
          )
        }
        className="inline-flex h-8 items-center gap-1.5 border border-[#D4D4D4] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="h-3 w-3" />
        <span>{t('adminExport.customersCsv')}</span>
      </button>

      <button
        type="button"
        onClick={() =>
          runExport(
            t('adminExport.inventoryCsv'),
            `sportify-inventory-${stamp}.csv`,
            buildInventoryCsv(products)
          )
        }
        className="inline-flex h-8 items-center gap-1.5 border border-[#D4D4D4] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="h-3 w-3" />
        <span>{t('adminExport.inventoryCsv')}</span>
      </button>

      <button
        type="button"
        onClick={() =>
          runExport(
            t('adminExport.summaryCsv'),
            `sportify-summary-report-${stamp}.csv`,
            buildSummaryReportCsv(products, orders, users)
          )
        }
        className="inline-flex h-8 items-center gap-1.5 border border-black bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
      >
        <FileSpreadsheet className="h-3 w-3" />
        <span>{t('adminExport.summaryCsv')}</span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex h-8 items-center gap-1.5 border border-[#D4D4D4] bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-[#444444] hover:border-black hover:text-black transition-colors cursor-pointer whitespace-nowrap"
      >
        <Printer className="h-3 w-3" />
        <span>{t('adminExport.printReport')}</span>
      </button>
    </div>
  );
};
