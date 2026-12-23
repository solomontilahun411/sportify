import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[65] flex items-center gap-2.5 border border-white/15 bg-[#111111] px-4 py-2.5 text-xs font-medium text-white shadow-xl"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      <span>Offline Mode — Browsing cached gear.</span>
    </div>
  );
};
