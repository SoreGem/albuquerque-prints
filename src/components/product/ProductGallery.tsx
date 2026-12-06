"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import PosterImage from "./PosterImage";

interface ProductGalleryProps {
  images: string[];
  title: string;
  /** Classes for the frame preview; applied to the cover photo only. */
  coverFrameClassName?: string;
  /** Overlay (e.g. the element badge) shown on the cover photo only. */
  coverOverlay?: ReactNode;
}

/**
 * Marketplace-style gallery: thumbnail rail + hover zoom on desktop,
 * swipe carousel with dots on mobile, and a full-screen viewer on click/tap.
 */
export default function ProductGallery({ images, title, coverFrameClassName = "", coverOverlay }: ProductGalleryProps) {
  const [active, setActive] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const count = images.length;

  const go = useCallback(
    (index: number) => setActive(((index % count) + count) % count),
    [count],
  );

  // Keep the mobile carousel in sync when the active photo changes elsewhere (viewer, dots).
  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const target = carousel.children[active] as HTMLElement | undefined;
    if (target && Math.abs(carousel.scrollLeft - target.offsetLeft) > 4) {
      carousel.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
    }
  }, [active]);

  function onCarouselScroll() {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const index = Math.round(carousel.scrollLeft / carousel.clientWidth);
    if (index !== active && index >= 0 && index < count) setActive(index);
  }

  const isCover = active === 0;

  return (
    <div className="min-w-0 space-y-3">
      {/* Desktop: thumbnail rail + main photo */}
      <div className="hidden gap-3 sm:flex">
        {count > 1 && (
          <div className="flex max-h-[560px] w-16 shrink-0 flex-col gap-2 overflow-y-auto pr-0.5" role="tablist" aria-label="Product photos">
            {images.map((image, index) => (
              <button
                key={image}
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={`Photo ${index + 1} of ${count}`}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
                className={`relative aspect-[3/4] w-full shrink-0 overflow-hidden border-2 bg-neutral-900 transition-colors ${
                  index === active ? "border-yellow-400" : "border-neutral-800 hover:border-neutral-500"
                }`}
              >
                <PosterImage src={image} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-1 items-center justify-center border border-neutral-800 bg-neutral-900/60 p-6 lg:p-10">
          <div
            className={`relative aspect-[3/4] w-full max-w-sm cursor-zoom-in overflow-hidden transition-all duration-300 ${
              isCover ? coverFrameClassName : "border border-neutral-800"
            }`}
            onMouseMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              setZoom({
                x: ((event.clientX - rect.left) / rect.width) * 100,
                y: ((event.clientY - rect.top) / rect.height) * 100,
              });
            }}
            onMouseLeave={() => setZoom(null)}
            onClick={() => setViewerOpen(true)}
          >
            <div className="relative h-full w-full overflow-hidden">
              <PosterImage
                key={images[active]}
                src={images[active]}
                alt={`${title}, photo ${active + 1} of ${count}`}
                fill
                priority={active === 0}
                sizes="(max-width: 1024px) 60vw, 420px"
                className="object-cover transition-transform duration-150 ease-out"
                style={zoom ? { transform: "scale(2.2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              />
            </div>
            {isCover && coverOverlay}
            <span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 bg-neutral-950/80 px-2 py-1 font-mono text-[10px] text-neutral-300">
              <Expand className="h-3 w-3" /> Click to enlarge
            </span>
          </div>
        </div>
      </div>

      {/* Mobile: swipe carousel */}
      <div className="sm:hidden">
        <div
          ref={carouselRef}
          onScroll={onCarouselScroll}
          className="flex snap-x snap-mandatory overflow-x-auto border border-neutral-800 bg-neutral-900/60 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setViewerOpen(true)}
              className="w-full shrink-0 snap-center p-6"
              aria-label={`Enlarge photo ${index + 1} of ${count}`}
            >
              <div className={`relative mx-auto aspect-[3/4] w-full max-w-xs ${index === 0 ? coverFrameClassName : ""}`}>
                <PosterImage
                  src={image}
                  alt={`${title}, photo ${index + 1} of ${count}`}
                  fill
                  priority={index === 0}
                  sizes="90vw"
                  className="object-cover"
                />
                {index === 0 && coverOverlay}
              </div>
            </button>
          ))}
        </div>
        {count > 1 && (
          <div className="mt-3 flex justify-center gap-1.5">
            {images.map((image, index) => (
              <button
                key={image}
                type="button"
                aria-label={`Show photo ${index + 1}`}
                onClick={() => go(index)}
                className={`h-1.5 rounded-full transition-all ${index === active ? "w-5 bg-yellow-400" : "w-1.5 bg-neutral-600"}`}
              />
            ))}
          </div>
        )}
      </div>

      {viewerOpen && (
        <PhotoViewer images={images} title={title} active={active} onSelect={go} onClose={() => setViewerOpen(false)} />
      )}
    </div>
  );
}

function PhotoViewer({
  images,
  title,
  active,
  onSelect,
  onClose,
}: {
  images: string[];
  title: string;
  active: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const count = images.length;
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onSelect(active + 1);
      if (event.key === "ArrowLeft") onSelect(active - 1);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [active, onClose, onSelect]);

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-neutral-950/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${title} photos`}>
      <div className="flex items-center justify-between p-4">
        <p className="font-mono text-xs text-neutral-400">
          {title} · {active + 1} / {count}
        </p>
        <button type="button" onClick={onClose} aria-label="Close photos" className="border border-neutral-700 p-2 text-neutral-300 hover:border-yellow-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex-1"
        onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const delta = event.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(delta) > 40) onSelect(active + (delta < 0 ? 1 : -1));
          touchStart.current = null;
        }}
      >
        <PosterImage
          key={images[active]}
          src={images[active]}
          alt={`${title}, photo ${active + 1} of ${count}`}
          fill
          sizes="100vw"
          className="object-contain p-4"
        />
        {count > 1 && (
          <>
            <button type="button" onClick={() => onSelect(active - 1)} aria-label="Previous photo" className="absolute left-3 top-1/2 -translate-y-1/2 border border-neutral-700 bg-neutral-950/80 p-2 text-white hover:border-yellow-400">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => onSelect(active + 1)} aria-label="Next photo" className="absolute right-3 top-1/2 -translate-y-1/2 border border-neutral-700 bg-neutral-950/80 p-2 text-white hover:border-yellow-400">
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto p-4">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => onSelect(index)}
              aria-label={`Show photo ${index + 1}`}
              className={`relative aspect-[3/4] w-12 shrink-0 overflow-hidden border-2 ${index === active ? "border-yellow-400" : "border-neutral-800 opacity-60 hover:opacity-100"}`}
            >
              <PosterImage src={image} alt="" fill sizes="48px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
