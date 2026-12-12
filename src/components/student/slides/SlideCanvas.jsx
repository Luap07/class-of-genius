
import React from "react";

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

export default function SlideCanvas({ slide, slideNumber, totalSlides }) {
  if (!slide) return null;

  const background = getImage(slide);
  const elements = getElements(slide);

  return (
    <div className="relative mx-auto aspect-video w-full max-w-6xl overflow-hidden rounded-xl bg-white shadow-2xl">
      {background && (
        <img
          src={background}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      {slide.backgroundColor && (
        <div
          className="absolute inset-0"
          style={{ backgroundColor: slide.backgroundColor }}
        />
      )}

      {slide.title && (
        <h2 className="absolute left-[7%] top-[9%] z-10 max-w-[86%] text-3xl font-bold leading-tight text-slate-900 md:text-5xl">
          {slide.title}
        </h2>
      )}

      {slide.text && (
        <p className="absolute left-[7%] top-[30%] z-10 max-w-[80%] whitespace-pre-wrap text-lg leading-relaxed text-slate-700 md:text-2xl">
          {slide.text}
        </p>
      )}

      {elements.map((element, index) => {
        const type = String(element.type || element.kind || "").toLowerCase();
        const style = {
          position: "absolute",
          left: element.x != null ? `${element.x}%` : "7%",
          top: element.y != null ? `${element.y}%` : `${20 + index * 12}%`,
          width: element.width != null ? `${element.width}%` : "auto",
          height: element.height != null ? `${element.height}%` : "auto",
          color: element.color || "#1e293b",
          fontSize: element.fontSize
            ? `${element.fontSize}px`
            : "clamp(14px, 2vw, 26px)",
          fontWeight: element.bold ? 700 : 400,
          textAlign: element.align || "left",
          zIndex: 5,
        };

        if (
          type.includes("image") ||
          element.imageUrl ||
          element.image_url ||
          element.src
        ) {
          const src =
            element.src || element.imageUrl || element.image_url || element.url;

          return src ? (
            <img
              key={element.id || index}
              src={src}
              alt={element.alt || ""}
              className="object-contain"
              style={style}
            />
          ) : null;
        }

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

      {slideNumber != null && totalSlides > 1 && (
        <div className="absolute bottom-4 right-5 z-20 rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white">
          {slideNumber} / {totalSlides}
        </div>
      )}
    </div>
  );
}
