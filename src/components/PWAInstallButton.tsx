import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'utility' | 'menu' | 'footer';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'utility' }) => {
  const { mode, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (mode === 'hidden') return null;

  const handleClick = () => {
    if (mode === 'prompt') {
      void install();
      return;
    }
    setShowIOSGuide(true);
  };

  const buttonClasses =
    variant === 'footer'
      ? 'mt-5 inline-flex items-center gap-2 border border-white/30 bg-transparent px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white hover:bg-white hover:text-black transition-colors cursor-pointer'
      : variant === 'menu'
        ? 'flex w-full items-center gap-2 py-2 text-left text-sm font-medium text-black hover:underline cursor-pointer'
        : 'inline-flex items-center gap-1 font-medium text-[#111111] hover:underline whitespace-nowrap cursor-pointer';

  const label = mode === 'ios' ? 'Get App' : 'Install App';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses}
        aria-label="Install SPORTIFY app"
      >
        <Download className={variant === 'utility' ? 'h-3 w-3 shrink-0' : 'h-4 w-4 shrink-0'} />
        <span>{label}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install SPORTIFY on iOS"
        >
          <div
            className="fixed inset-0 bg-black/55"
            onClick={() => setShowIOSGuide(false)}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm border border-[#E5E5E5] bg-white p-6 text-[#111111] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#467867]">
                  iPhone &amp; iPad
                </p>
                <h3 className="mt-1 font-display text-2xl font-extrabold uppercase tracking-wide text-black">
                  Add SPORTIFY to Home Screen
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="flex h-8 w-8 items-center justify-center text-[#555555] hover:bg-[#F5F5F5] hover:text-black cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-[#333333]">
              <li className="flex items-start gap-2.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center bg-black text-[11px] font-bold text-white tabular-nums">
                  1
                </span>
                <span>
                  Tap the <strong className="text-black inline-flex items-center gap-1">Share <Share className="h-3.5 w-3.5" /></strong> button in your Safari toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center bg-black text-[11px] font-bold text-white tabular-nums">
                  2
                </span>
                <span>
                  Scroll down and tap <strong className="text-black">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center bg-black text-[11px] font-bold text-white tabular-nums">
                  3
                </span>
                <span>
                  Tap <strong className="text-black">Add</strong> in the top-right corner to launch SPORTIFY full-screen.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 h-11 w-full bg-black text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
