
import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize,
  Minimize,
  PanelBottom,
} from "lucide-react";

export default function SlideControls({
  currentIndex,
  totalSlides,
  onPrevious,
  onNext,
  onFullscreen,
  isFullscreen,
  onToggleThumbnails,
  showThumbnails,
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrevious}
          disabled={currentIndex <= 0}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Previous slide"
        >
          <ChevronLeft size={20} />
        </button>

        <span className="min-w-20 text-center text-sm font-bold text-slate-700">
          {currentIndex + 1} / {totalSlides}
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={currentIndex >= totalSlides - 1}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Next slide"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleThumbnails}
          className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
            showThumbnails
              ? "bg-cyan-50 text-cyan-700"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <PanelBottom size={17} />
          <span className="hidden sm:inline">Slides</span>
        </button>

        <button
          type="button"
          onClick={onFullscreen}
          className="flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-3 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          {isFullscreen ? <Minimize size={17} /> : <Maximize size={17} />}
          <span className="hidden sm:inline">
            {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          </span>
        </button>
      </div>
    </div>
  );
}
