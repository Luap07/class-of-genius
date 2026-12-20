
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
  const buttonBase =
    "flex h-10 items-center justify-center rounded-xl transition disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div
      className={
        isFullscreen
          ? "mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#101827]/90 px-3 py-3 text-white shadow-2xl backdrop-blur-xl md:px-5"
          : "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
      }
    >

      {/* PREVIOUS / NEXT */}

      <div className="flex items-center gap-2">

        <button
          type="button"
          onClick={onPrevious}
          disabled={currentIndex <= 0}
          className={`${buttonBase} h-10 w-10 border ${
            isFullscreen
              ? "border-white/15 text-white hover:bg-white/10"
              : "border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
          aria-label="Previous slide"
          title="Previous slide"
        >
          <ChevronLeft size={21} />
        </button>

        <span
          className={`min-w-20 text-center text-sm font-bold ${
            isFullscreen ? "text-white" : "text-slate-700"
          }`}
        >
          {currentIndex + 1} / {totalSlides}
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={currentIndex >= totalSlides - 1}
          className={`${buttonBase} h-10 w-10 border ${
            isFullscreen
              ? "border-white/15 text-white hover:bg-white/10"
              : "border-slate-200 text-slate-700 hover:bg-slate-100"
          }`}
          aria-label="Next slide"
          title="Next slide"
        >
          <ChevronRight size={21} />
        </button>
      </div>

      {/* VIEW OPTIONS */}

      <div className="flex items-center gap-2">

        <button
          type="button"
          onClick={onToggleThumbnails}
          className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
            isFullscreen
              ? "text-slate-200 hover:bg-white/10"
              : showThumbnails
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-600 hover:bg-slate-100"
          }`}
          aria-label="Toggle slide thumbnails"
          title="Toggle slide thumbnails"
        >
          <PanelBottom size={17} />

          <span className="hidden sm:inline">
            Slides
          </span>
        </button>

        <button
          type="button"
          onClick={onFullscreen}
          className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
            isFullscreen
              ? "bg-cyan-500 text-white hover:bg-cyan-400"
              : "bg-slate-900 text-white hover:bg-slate-700"
          }`}
          aria-label={
            isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
          }
          title={
            isFullscreen ? "Exit fullscreen" : "Enter fullscreen"
          }
        >
          {isFullscreen ? (
            <Minimize size={17} />
          ) : (
            <Maximize size={17} />
          )}

          <span className="hidden sm:inline">
            {isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          </span>
        </button>
      </div>
    </div>
  );
}
