import React from 'react';
import { Check, Info, AlertCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 left-4 right-4 sm:top-auto sm:right-auto sm:bottom-5 sm:left-5 z-[60] flex flex-col gap-2 sm:max-w-sm"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'error' ? AlertCircle : toast.type === 'info' ? Info : Check;
        const barColor =
          toast.type === 'error'
            ? 'bg-red-600'
            : toast.type === 'info'
              ? 'bg-neutral-500'
              : 'bg-[#467867]';

        return (
          <div
            key={toast.id}
            className="flex items-center gap-3 bg-[#111111] text-white px-4 py-3 border border-white/10 shadow-lg"
          >
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center ${barColor}`}>
              <Icon className="h-3.5 w-3.5 text-white" />
            </span>
            <p className="text-sm leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-neutral-400 hover:text-white transition-colors p-1 shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
