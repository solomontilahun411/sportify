import React from 'react';

interface BrandLogoProps {
  inverted?: boolean;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Original SPORTIFY geometric mark: three angled kinetic chevrons symbolizing forward speed.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  inverted = false,
  showWordmark = true,
  size = 'md',
}) => {
  const iconDims = size === 'sm' ? 'h-5 w-7' : size === 'lg' ? 'h-8 w-11' : 'h-6 w-8';
  const textClass =
    size === 'sm'
      ? 'text-lg tracking-[0.14em]'
      : size === 'lg'
        ? 'text-2xl tracking-[0.16em]'
        : 'text-xl tracking-[0.14em]';

  return (
    <span className={`inline-flex items-center gap-2 select-none whitespace-nowrap shrink-0 ${inverted ? 'text-white' : 'text-black'}`}>
      <svg
        viewBox="0 0 40 26"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconDims}
        aria-hidden="true"
      >
        <path d="M2 23L10.5 3H16L7.5 23H2Z" fill="currentColor" />
        <path d="M12.5 23L21 3H26.5L18 23H12.5Z" fill="currentColor" />
        <path d="M23 23L31.5 3H38L29.5 23H23Z" fill="currentColor" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-extrabold leading-none ${textClass}`}>
          SPORTIFY
        </span>
      )}
    </span>
  );
};
