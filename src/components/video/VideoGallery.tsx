import React, { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, X, Image as ImageIcon } from "lucide-react";

interface VideoGalleryProps {
  images?: string[];
}

export function VideoGallery({ images }: VideoGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) {
    return null;
  }

  const openLightbox = (index: number) => {
    setCurrentIndex(index);
    setLightboxOpen(true);
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    document.body.style.overflow = "";
  }, []);

  const goToNext = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    },
    [images.length],
  );

  const goToPrev = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    },
    [images.length],
  );

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightboxOpen) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowRight") goToNext();
      if (e.key === "ArrowLeft") goToPrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, closeLightbox, goToNext, goToPrev]);

  // Swipe handlers for mobile
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) goToNext();
    if (isRightSwipe) goToPrev();
  };

  return (
    <div className="w-full min-w-0">
      <div className="flex w-full max-w-full overflow-x-auto overflow-y-hidden scroll-smooth gap-2.5 sm:gap-3.5 pb-2 pt-1 scrollbar-hide snap-x snap-mandatory">
        {images.map((img, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => openLightbox(idx)}
            className="relative flex-none w-[128px] sm:w-[152px] md:w-[168px] lg:w-[184px] shrink-0 aspect-[9/16] rounded-xl overflow-hidden group cursor-pointer border border-neutral-700 hover:border-neutral-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 shadow-md bg-neutral-900 active:scale-[0.98] transition-all duration-200 snap-start"
            aria-label={`View image ${idx + 1} of ${images.length}`}
          >
            <div className="absolute inset-0 bg-neutral-900" />
            <img
              src={img}
              alt={`Gallery image ${idx + 1}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-500 ease-out"
            />
            <div className="absolute bottom-2 right-2 z-10 bg-neutral-950/85 backdrop-blur-xs border border-neutral-700 px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-neutral-300 tabular-nums opacity-90 group-hover:text-neutral-50 transition-colors">
              {idx + 1}/{images.length}
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Image gallery lightbox"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/95 backdrop-blur-xl"
        >
          {/* Header */}
          <div className="absolute top-0 inset-x-0 p-4 sm:p-6 flex items-center justify-between z-10">
            <div className="text-neutral-50 font-semibold text-xs sm:text-sm tabular-nums bg-neutral-900/90 px-3.5 py-1.5 rounded-full backdrop-blur-md border border-neutral-700">
              {currentIndex + 1} / {images.length}
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              className="w-11 h-11 flex items-center justify-center bg-neutral-900/90 hover:bg-neutral-800 rounded-full text-neutral-300 hover:text-neutral-50 backdrop-blur-md border border-neutral-700 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" strokeWidth={1.9} />
            </button>
          </div>

          {/* Navigation Prev */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={goToPrev}
              className="absolute left-2 sm:left-8 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-neutral-900/90 hover:bg-neutral-800 rounded-full text-neutral-300 hover:text-neutral-50 backdrop-blur-md border border-neutral-700 z-10 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.9} />
            </button>
          )}

          {/* Navigation Next */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={goToNext}
              className="absolute right-2 sm:right-8 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-neutral-900/90 hover:bg-neutral-800 rounded-full text-neutral-300 hover:text-neutral-50 backdrop-blur-md border border-neutral-700 z-10 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={1.9} />
            </button>
          )}

          {/* Image Container */}
          <div
            className="w-full h-full flex items-center justify-center p-14 sm:p-16 md:p-20 outline-none"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onClick={closeLightbox}
          >
            <img
              src={images[currentIndex]}
              alt={`Gallery view ${currentIndex + 1}`}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain rounded-xl border border-neutral-800 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
