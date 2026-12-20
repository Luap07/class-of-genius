
import React, { useEffect, useRef, useState } from "react";

/* =========================================================
   TUTOR PRESENTATION THEMES
========================================================= */

const THEMES = {
  blue: {
    background: "#102d50",
    accent: "#38bdf8",
    text: "#ffffff",
  },
  light: {
    background: "#f8fafc",
    accent: "#2563eb",
    text: "#172554",
  },
  dark: {
    background: "#111827",
    accent: "#a78bfa",
    text: "#ffffff",
  },
  green: {
    background: "#123c35",
    accent: "#4ade80",
    text: "#ffffff",
  },
  cream: {
    background: "#fff7e8",
    accent: "#c07832",
    text: "#422b1b",
  },
};

const getImage = (slide) =>
  slide?.imageUrl ||
  slide?.image_url ||
  slide?.backgroundImage ||
  slide?.background_image ||
  slide?.image ||
  "";

const getElements = (slide) =>
  Array.isArray(slide?.elements)
    ? slide.elements
    : Array.isArray(slide?.objects)
      ? slide.objects
      : Array.isArray(slide?.content)
        ? slide.content
        : [];

const BASE_WIDTH = 1280;

/* =========================================================
   SLIDE CANVAS
========================================================= */

export default function SlideCanvas({
  slide,
  slideNumber,
  totalSlides,
  isFullscreen = false,
  theme = "blue",

  // Optional lesson information from StudentSlideViewer
  presentationTitle = "",
  subject = "",
  grade = "",
}) {
  const canvasRef = useRef(null);

  const [canvasSize, setCanvasSize] = useState({
    width: 1280,
    height: 720,
  });

  const activeTheme =
    THEMES[String(theme || "blue").toLowerCase()] ||
    THEMES.blue;

  const backgroundImage = getImage(slide);
  const elements = getElements(slide);

  // PowerPoint PDF pages are already complete slides.
  const isRenderedPowerPointPage = Boolean(backgroundImage);

  const slideBackground =
    slide?.background ||
    slide?.backgroundColor ||
    activeTheme.background;

  // Resolve lesson information without inventing values.
  const displayTopic =
    presentationTitle ||
    slide?.topic ||
    slide?.lessonTitle ||
    slide?.lesson_title ||
    slide?.title ||
    "";

  const displaySubject =
    subject ||
    slide?.subject ||
    slide?.subjectName ||
    slide?.subject_name ||
    "";

  const displayGrade =
    grade ||
    slide?.grade ||
    slide?.className ||
    slide?.class_name ||
    "";

  /* =====================================================
     MEASURE CANVAS
  ===================================================== */

  useEffect(() => {
    const node = canvasRef.current;
    if (!node) return;

    const updateSize = () => {
      const rect = node.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      setCanvasSize({
        width: rect.width,
        height: rect.height,
      });
    };

    updateSize();

    let observer;

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateSize);
      observer.observe(node);
    }

    window.addEventListener("resize", updateSize);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, [isFullscreen]);

  if (!slide) return null;

  const scale = canvasSize.width / BASE_WIDTH;

  const scaledFont = (value, fallback) => {
    const size = Number(value);

    return Math.max(
      10,
      (Number.isFinite(size) && size > 0 ? size : fallback) *
        scale
    );
  };

  /* =====================================================
     CANVAS DIMENSIONS
  ===================================================== */

  const canvasStyle = isFullscreen
    ? {
        width: "100vw",
        height: "100dvh",
        minWidth: "100vw",
        minHeight: "100dvh",
        maxWidth: "none",
        maxHeight: "none",
        aspectRatio: "auto",
      }
    : {
        width: "100%",
        aspectRatio: "16 / 9",
        maxWidth: "1152px",
      };

  return (
    <div
      ref={canvasRef}
      className={
        isFullscreen
          ? "relative h-full w-full shrink-0 overflow-hidden rounded-none shadow-none"
          : "relative mx-auto w-full overflow-hidden rounded-xl shadow-2xl"
      }
      style={{
        ...canvasStyle,
        background: slideBackground,
        color: activeTheme.text,
        containerType: "inline-size",
      }}
    >
      {/* =================================================
          FULLSCREEN EXTENDED BACKGROUND

          Uses the original slide as a soft background
          instead of leaving black bars around it.
      ================================================= */}

      {isFullscreen && backgroundImage && (
        <>
          <img
            src={backgroundImage}
            alt=""
            aria-hidden="true"
            draggable="false"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-50"
          />

          <div className="pointer-events-none absolute inset-0 bg-slate-950/20" />
        </>
      )}

      {/* =================================================
          ORIGINAL POWERPOINT SLIDE

          object-contain ensures the slide is never cropped.
      ================================================= */}

      {backgroundImage && (
        <img
          src={backgroundImage}
          alt=""
          draggable="false"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full object-contain"
        />
      )}

      {/* =================================================
          PRESENTATION INFORMATION

          Only shown when actual lesson information exists.
      ================================================= */}

      {isFullscreen &&
        (displayTopic || displaySubject || displayGrade) && (
          <div className="pointer-events-none absolute left-5 top-5 z-20 max-w-[min(380px,75vw)] rounded-xl border border-white/15 bg-slate-950/65 px-4 py-3 text-white shadow-lg backdrop-blur-md md:left-8 md:top-7">
            {displaySubject && (
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300 md:text-xs">
                {displaySubject}
              </p>
            )}

            {displayTopic && (
              <h2 className="mt-1 truncate text-base font-extrabold md:text-xl">
                {displayTopic}
              </h2>
            )}

            {displayGrade && (
              <p className="mt-1 text-xs font-medium text-slate-300">
                {displayGrade}
              </p>
            )}
          </div>
        )}

      {/* =================================================
          NATIVE SCHOLIQEN SLIDE CONTENT

          PowerPoint pages already contain their own
          titles, text and images. Do not overlay them.
      ================================================= */}

      {!isRenderedPowerPointPage && (
        <>
          {slide.title && (
            <h2
              className="absolute left-[7%] top-[9%] z-10 max-w-[86%] font-bold leading-tight"
              style={{
                fontSize: `${scaledFont(48, 48)}px`,
                color: activeTheme.text,
              }}
            >
              {slide.title}
            </h2>
          )}

          {slide.text && (
            <p
              className="absolute left-[7%] top-[30%] z-10 max-w-[80%] whitespace-pre-wrap leading-relaxed"
              style={{
                fontSize: `${scaledFont(26, 26)}px`,
                color: activeTheme.text,
              }}
            >
              {slide.text}
            </p>
          )}

          {elements.map((element, index) => {
            if (!element || typeof element !== "object") {
              return null;
            }

            const type = String(
              element.type || element.kind || ""
            ).toLowerCase();

            const style = {
              position: "absolute",
              left:
                element.x != null ? `${element.x}%` : "7%",
              top:
                element.y != null
                  ? `${element.y}%`
                  : `${20 + index * 12}%`,
              width:
                element.width != null
                  ? `${element.width}%`
                  : "auto",
              height:
                element.height != null
                  ? `${element.height}%`
                  : "auto",
              color: element.color || activeTheme.text,
              fontSize: `${scaledFont(element.fontSize, 26)}px`,
              fontWeight: element.bold ? 700 : 400,
              textAlign: element.align || "left",
              zIndex: 5,
            };

            // IMAGE ELEMENT
            if (
              type.includes("image") ||
              element.imageUrl ||
              element.image_url ||
              element.src
            ) {
              const src =
                element.src ||
                element.imageUrl ||
                element.image_url ||
                element.url;

              return src ? (
                <img
                  key={element.id || index}
                  src={src}
                  alt={element.alt || ""}
                  draggable="false"
                  className="object-contain"
                  style={style}
                />
              ) : null;
            }

            // TEXT ELEMENT
            if (
              type.includes("text") ||
              type.includes("heading") ||
              element.text ||
              element.content
            ) {
              return (
                <div
                  key={element.id || index}
                  className="whitespace-pre-wrap break-words"
                  style={style}
                >
                  {element.text || element.content}
                </div>
              );
            }

            return null;
          })}
        </>
      )}

      {/* No generated slide numbers or PowerPoint labels. */}
    </div>
  );
}
