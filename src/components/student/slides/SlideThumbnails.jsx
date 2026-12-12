
import React from "react";

export default function SlideThumbnails({
  slides = [],
  activeIndex = 0,
  onSelect,
}) {
  return (
    <div className="flex gap-3 overflow-x-auto px-1 pb-3">
      {slides.map((slide, index) => {
        const preview =
          slide.thumbnail ||
          slide.thumbnailUrl ||
          slide.imageUrl ||
          slide.image_url ||
          slide.backgroundImage ||
          slide.image ||
          "";

        return (
          <button
            key={slide.id || index}
            type="button"
            onClick={() => onSelect(index)}
            className={`group w-36 shrink-0 rounded-xl border-2 p-1.5 text-left transition ${
              activeIndex === index
                ? "border-cyan-500 bg-cyan-50 shadow-md"
                : "border-slate-200 bg-white hover:border-slate-400"
            }`}
          >
            <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-100">
              {preview ? (
                <img
                  src={preview}
                  alt={`Slide ${index + 1}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-2 text-center text-xs font-semibold text-slate-500">
                  {slide.title || `Slide ${index + 1}`}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 px-1 pt-2">
              <span className="text-xs font-bold text-slate-500">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="truncate text-xs font-semibold text-slate-700">
                {slide.title || `Slide ${index + 1}`}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
