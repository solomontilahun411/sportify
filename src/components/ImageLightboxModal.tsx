import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { SafeImage } from './SafeImage';

interface ImageLightboxModalProps {
  isOpen: boolean;
  images: string[];
  initialIndex: number;
  productName: string;
  onClose: () => void;
  onSelectIndex?: (index: number) => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  isOpen,
  images,
  initialIndex,
  productName,
  onClose,
  onSelectIndex,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (isOpen) {
      setIndex(initialIndex);
      setZoomed(false);
      setOrigin({ x: 50, y: 50 });
    }
  }, [isOpen, initialIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setIndex((prev) => {
          const next = (prev + 1) % images.length;
          onSelectIndex?.(next);
          return next;
        });
        setZoomed(false);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setIndex((prev) => {
          const next = (prev - 1 + images.length) % images.length;
          onSelectIndex?.(next);
          return next;
        });
        setZoomed(false);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, images.length, onClose, onSelectIndex]);

  if (!isOpen || images.length === 0) return null;

  const currentSrc = images[index] ?? images[0];

  const handleStep = (delta: number) => {
    const next = (index + delta + images.length) % images.length;
    setIndex(next);
    setZoomed(false);
    onSelectIndex?.(next);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${productName} fullscreen gallery`}
      className="fixed inset-0 z-50 flex flex-col bg-white print:hidden"
    >
      {/* Top Toolbar */}
      <div className="flex h-14 items-center justify-between border-b border-[#E5E5E5] px-4 sm:px-6 shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-black truncate">
            {productName}
          </p>
          <p className="text-[11px] text-[#666666] tabular-nums">
            Image {index + 1} of {images.length}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            aria-label={zoomed ? 'Zoom out image' : 'Zoom in image'}
            className="flex h-10 items-center gap-1.5 border border-[#D4D4D4] px-3 text-xs font-semibold uppercase tracking-wider text-black hover:border-black transition-colors cursor-pointer"
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
            <span className="hidden sm:inline">{zoomed ? 'Reset' : 'Zoom'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fullscreen gallery"
            className="flex h-10 w-10 items-center justify-center bg-black text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Stage */}
      <div className="relative flex-1 flex items-center justify-center bg-[#F5F5F5] overflow-hidden p-4 sm:p-8">
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Previous product image"
            className="absolute left-3 sm:left-6 z-10 flex h-11 w-11 items-center justify-center border border-[#D4D4D4] bg-white text-black hover:bg-black hover:text-white hover:border-black transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          onClick={() => setZoomed((z) => !z)}
          onMouseMove={handleMouseMove}
          className={`relative max-h-full max-w-5xl w-full aspect-[4/3] overflow-hidden bg-[#EAEAEA] ${
            zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
          }`}
        >
          <div
            className="h-full w-full transition-transform duration-300 ease-out"
            style={{
              transform: zoomed ? 'scale(1.75)' : 'scale(1)',
              transformOrigin: `${origin.x}% ${origin.y}%`,
            }}
          >
            <SafeImage
              src={currentSrc}
              alt={`${productName} enlarged view ${index + 1}`}
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Next product image"
            className="absolute right-3 sm:right-6 z-10 flex h-11 w-11 items-center justify-center border border-[#D4D4D4] bg-white text-black hover:bg-black hover:text-white hover:border-black transition-colors cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {images.length > 1 && (
        <div className="flex items-center justify-center gap-3 border-t border-[#E5E5E5] bg-white px-4 py-3 shrink-0 overflow-x-auto">
          {images.map((img, idx) => (
            <button
              key={`${img}-lb-${idx}`}
              type="button"
              onClick={() => {
                setIndex(idx);
                setZoomed(false);
                onSelectIndex?.(idx);
              }}
              aria-label={`Select view ${idx + 1}`}
              className={`h-14 w-20 shrink-0 overflow-hidden border-2 bg-[#F5F5F5] transition-colors cursor-pointer ${
                index === idx ? 'border-black' : 'border-transparent hover:border-[#BDBDBD]'
              }`}
            >
              <SafeImage
                src={img}
                alt={`${productName} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
