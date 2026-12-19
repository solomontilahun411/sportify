import React, { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  loading?: 'lazy' | 'eager';
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#ECECEC] text-[#555555] ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 40 26" fill="none" className="h-6 w-9 opacity-30 mb-2" aria-hidden="true">
          <path d="M2 23L10.5 3H16L7.5 23H2Z" fill="currentColor" />
          <path d="M12.5 23L21 3H26.5L18 23H12.5Z" fill="currentColor" />
          <path d="M23 23L31.5 3H38L29.5 23H23Z" fill="currentColor" />
        </svg>
        <span className="text-xs font-medium tracking-wide text-center px-3">
          {fallbackLabel ?? alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
