import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  computeCountdown,
  getOrCreateDropTargetMs,
  padCountdownUnit,
} from '../utils/bundleAndCountdown';

export const DropCountdownBanner: React.FC = () => {
  const { t } = useLanguage();
  const [targetMs] = useState(() =>
    getOrCreateDropTargetMs(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const parts = computeCountdown(targetMs, nowMs);

  const units = [
    { key: 'days', label: t('countdown.days'), value: padCountdownUnit(parts.days) },
    { key: 'hrs', label: t('countdown.hrs'), value: padCountdownUnit(parts.hours) },
    { key: 'min', label: t('countdown.min'), value: padCountdownUnit(parts.minutes) },
    { key: 'sec', label: t('countdown.sec'), value: padCountdownUnit(parts.seconds) },
  ];

  return (
    <section className="w-full bg-black text-white border-b border-neutral-800">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-7 px-4 py-10 sm:px-6 lg:flex-row lg:px-10 lg:py-11">
        <div className="text-center lg:text-left">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7FB8A3]">
            {t('countdown.kicker')}
          </p>
          <h2 className="mt-1.5 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide leading-none">
            {t('countdown.heading')}
          </h2>
          <p className="mt-2 text-sm text-neutral-300 max-w-md">
            {t('countdown.sub')}
          </p>
        </div>

        <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
          <div
            role="timer"
            aria-label="Flash sale countdown timer"
            aria-live="off"
            className="grid grid-cols-4 gap-2 sm:gap-3"
          >
            {units.map((unit) => (
              <div
                key={unit.key}
                className="flex min-w-[60px] sm:min-w-[68px] flex-col items-center border border-neutral-700 bg-neutral-950 px-2.5 py-2.5"
              >
                <span className="font-display text-2xl sm:text-3xl font-extrabold leading-none text-white tabular-nums">
                  {unit.value}
                </span>
                <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/catalog?sale=true"
              className="inline-flex h-11 items-center gap-2.5 bg-white px-6 text-xs font-bold tracking-[0.14em] uppercase text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
            >
              <span>{t('countdown.shopSale')}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#bundle-builder"
              className="inline-flex h-11 items-center border border-neutral-600 px-5 text-xs font-bold tracking-[0.12em] uppercase text-white transition-colors hover:border-white whitespace-nowrap"
            >
              {t('countdown.buildKit')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
