
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";

import {
  ArrowLeft,
  BookOpen,
  LoaderCircle,
  Presentation,
  AlertCircle,
} from "lucide-react";

import SlideCanvas from "../../components/student/slides/SlideCanvas";
import SlideThumbnails from "../../components/student/slides/SlideThumbnails";
import SlideControls from "../../components/student/slides/SlideControls";

/* =========================================================
   API CONFIGURATION
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const AUTH_TOKEN_KEY = "scholiqen_academy_token";
const AUTH_USER_KEY = "scholiqen_academy_user";

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

/* =========================================================
   STUDENT INFORMATION
========================================================= */

const readStudent = () => {
  try {
    const stored = localStorage.getItem(AUTH_USER_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

const getStudentClass = () => {
  const student = readStudent();

  return clean(
    student.class ||
      student.grade ||
      student.currentClass ||
      student.current_class ||
      student.studentClass ||
      student.student_class ||
      student.gradeLevel ||
      student.grade_level
  );
};

/* =========================================================
   PRESENTATION HELPERS
========================================================= */

const getResourceId = (resource) =>
  clean(
    resource?.id ||
      resource?.presentationId ||
      resource?.presentation_id ||
      resource?.resourceId ||
      resource?.resource_id ||
      resource?.lessonId ||
      resource?.lesson_id
  );

const getResourceTitle = (resource) =>
  clean(
    resource?.title ||
      resource?.name ||
      resource?.presentationTitle ||
      resource?.presentation_title ||
      resource?.lessonTitle ||
      resource?.lesson_title ||
      resource?.topic ||
      "Presentation"
  );

/*
  Handles different response structures from the backend.

  Supported examples:
  { presentation: {...} }
  { data: { presentation: {...} } }
  { success: true, data: {...} }
  { id: 1, title: "...", slides: [...] }
*/

const unwrapPresentation = (payload) => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidates = [
    payload.presentation,
    payload.slide,
    payload.data?.presentation,
    payload.data?.slide,
    payload.data,
    payload.result,
    payload,
  ];

  for (const candidate of candidates) {
    if (
      candidate &&
      typeof candidate === "object" &&
      !Array.isArray(candidate) &&
      (
        Array.isArray(candidate.slides) ||
        typeof candidate.slides === "string"
      )
    ) {
      return candidate;
    }
  }

  return null;
};

const getPresentationList = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }

  const candidates = [
    payload?.presentations,
    payload?.slides,
    payload?.data?.presentations,
    payload?.data?.slides,
    payload?.data,
    payload?.results,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
};

/* =========================================================
   SLIDE EXTRACTION
========================================================= */

const getSlides = (resource) => {
  if (!resource) return [];

  const parseSlides = (value) => {
    if (Array.isArray(value)) return value;

    if (typeof value === "string") {
      try {
        return parseSlides(JSON.parse(value));
      } catch {
        return [];
      }
    }

    if (value && typeof value === "object") {
      if (Array.isArray(value.slides)) {
        return value.slides;
      }

      if (value.slides !== undefined) {
        return parseSlides(value.slides);
      }

      if (value.content !== undefined) {
        return parseSlides(value.content);
      }
    }

    return [];
  };

  const candidates = [
    resource.slides,
    resource.presentation?.slides,
    resource.content?.slides,
    resource.data?.slides,
    resource.presentationData?.slides,
    resource.presentation_data?.slides,
    resource.content,
    resource.presentation,
    resource.presentationData,
    resource.presentation_data,
  ];

  for (const candidate of candidates) {
    const result = parseSlides(candidate);

    if (result.length) return result;
  }

  return [];
};
/* =========================================================
   IMAGE AND ASSET URL RESOLUTION
========================================================= */

const resolveSlideAssets = (slide) => {
  if (!slide || typeof slide !== "object") {
    return slide;
  }

  const resolve = (value) => {
    if (typeof value !== "string" || !value.trim()) {
      return value;
    }

    if (
      value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("data:") ||
      value.startsWith("blob:")
    ) {
      return value;
    }

    return `${API_URL}/${value.replace(/^\/+/, "")}`;
  };

  const result = { ...slide };

  [
    "imageUrl",
    "image_url",
    "backgroundImage",
    "background_image",
    "image",
    "thumbnail",
    "thumbnailUrl",
    "thumbnail_url",
  ].forEach((key) => {
    if (typeof result[key] === "string") {
      result[key] = resolve(result[key]);
    }
  });

  ["elements", "objects", "content"].forEach((key) => {
    if (!Array.isArray(result[key])) return;

    result[key] = result[key].map((element) => {
      if (!element || typeof element !== "object") {
        return element;
      }

      const next = { ...element };

      [
        "src",
        "url",
        "imageUrl",
        "image_url",
      ].forEach((field) => {
        if (typeof next[field] === "string") {
          next[field] = resolve(next[field]);
        }
      });

      return next;
    });
  });

  return result;
};

/* =========================================================
   AUTHENTICATED API REQUEST
========================================================= */

const getStudentHeaders = () => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);

  return {
    Accept: "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
          "x-academy-token": token,
          "x-student-token": token,
        }
      : {}),
  };
};

const requestJson = async (url) => {
  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: getStudentHeaders(),
  });

  const data = await response.json().catch(() => ({}));

  return {
    response,
    data,
  };
};

/* =========================================================
   MAIN STUDENT SLIDE VIEWER
========================================================= */

export default function StudentSlideViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const viewerRef = useRef(null);

  const [resource, setResource] = useState(null);
  const [slides, setSlides] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showThumbnails, setShowThumbnails] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const currentSlide = slides[currentIndex];

  const title = useMemo(
    () => getResourceTitle(resource),
    [resource]
  );

  /* =====================================================
     LOAD PUBLISHED PRESENTATION FROM TUTOR SLIDES
  ===================================================== */

  useEffect(() => {
    let cancelled = false;

    const loadPresentation = async () => {
      setLoading(true);
      setError("");

      setResource(null);
      setSlides([]);
      setCurrentIndex(0);

      try {
        const token = localStorage.getItem(AUTH_TOKEN_KEY);

        if (!token) {
          throw new Error(
            "Your student login session could not be found. Please log in again."
          );
        }

        if (!id) {
          throw new Error(
            "The presentation ID is missing."
          );
        }

        /*
          IMPORTANT:

          This endpoint loads the actual presentation
          created and published by the tutor.

          It does not depend on the general resources table.
        */

        const presentationUrl =
          `${API_URL}/api/academy/student/slides/${encodeURIComponent(id)}`;

        let selectedResource = null;
        let detailError = "";

        const detailResult = await requestJson(presentationUrl);

        if (detailResult.response.ok) {
          selectedResource = unwrapPresentation(
            detailResult.data
          );
        } else {
          detailError =
            detailResult.data?.message ||
            detailResult.data?.error ||
            `Unable to load presentation (${detailResult.response.status}).`;
        }

        /*
          Fallback:

          If the individual presentation endpoint does not
          return a presentation, check the published list.
        */

        if (!selectedResource) {
          const listResult = await requestJson(
            `${API_URL}/api/academy/student/slides`
          );

          if (!listResult.response.ok) {
            throw new Error(
              detailError ||
                listResult.data?.message ||
                listResult.data?.error ||
                "Unable to load your published presentations."
            );
          }

          const presentations = getPresentationList(
            listResult.data
          );

          selectedResource = presentations.find(
            (item) => getResourceId(item) === clean(id)
          );
        }

        if (!selectedResource) {
          throw new Error(
            "This presentation could not be found. Make sure your tutor has published it and that it belongs to your class."
          );
        }

        /*
          Confirm that the returned presentation contains
          actual slide data.
        */

        const presentationSlides = getSlides(
          selectedResource
        );

        if (!presentationSlides.length) {
          throw new Error(
            "The presentation was found, but it does not contain any slides. Please ask your tutor to check and publish the presentation again."
          );
        }

        if (cancelled) return;

        setResource(selectedResource);

        setSlides(
          presentationSlides.map(resolveSlideAssets)
        );

        setCurrentIndex(0);
      } catch (err) {
        console.error(
          "Student presentation loading error:",
          err
        );

        if (!cancelled) {
          setError(
            err?.message ||
              "Something went wrong while opening the presentation."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPresentation();

    return () => {
      cancelled = true;
    };
  }, [id]);

  /* =====================================================
     SLIDE NAVIGATION
  ===================================================== */

  const goPrevious = useCallback(() => {
    setCurrentIndex((index) =>
      Math.max(0, index - 1)
    );
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((index) =>
      Math.min(slides.length - 1, index + 1)
    );
  }, [slides.length]);

  /* =====================================================
     FULLSCREEN
  ===================================================== */

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await viewerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch (err) {
      console.error(
        "Fullscreen could not be changed:",
        err
      );
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        Boolean(document.fullscreenElement)
      );
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  /* =====================================================
     KEYBOARD CONTROLS
  ===================================================== */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (
        event.key === "ArrowRight" ||
        event.key === "PageDown"
      ) {
        event.preventDefault();
        goNext();
      }

      if (
        event.key === "ArrowLeft" ||
        event.key === "PageUp"
      ) {
        event.preventDefault();
        goPrevious();
      }

      if (
        event.key === "Escape" &&
        document.fullscreenElement
      ) {
        document.exitFullscreen?.();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [goNext, goPrevious]);

  /* =====================================================
     USER INTERFACE
  ===================================================== */

  return (
    <div className="min-h-screen bg-[#eef3f9] px-4 py-5 md:px-7 md:py-7">
      <div className="mx-auto max-w-[1500px]">

        {/* HEADER */}

        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50"
              aria-label="Go back"
            >
              <ArrowLeft size={20} />
            </button>

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#102b4e] text-cyan-300">
              <Presentation size={21} />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">
                Student Learning
              </p>

              <h1 className="truncate text-lg font-extrabold text-slate-900 md:text-xl">
                {loading
                  ? "Opening presentation..."
                  : title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm">
            <BookOpen
              size={16}
              className="text-cyan-600"
            />

            <span>
              {slides.length}{" "}
              {slides.length === 1 ? "slide" : "slides"}
            </span>
          </div>
        </header>

        {/* LOADING STATE */}

        {loading ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white">
            <LoaderCircle
              className="mb-4 animate-spin text-cyan-600"
              size={38}
            />

            <p className="font-semibold text-slate-700">
              Loading your presentation...
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Preparing your lesson slides
            </p>
          </div>

        ) : error ? (

          /* ERROR STATE */

          <div className="flex min-h-[55vh] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 text-center shadow-sm">

            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <AlertCircle size={30} />
            </div>

            <h2 className="text-xl font-extrabold text-slate-900">
              Presentation unavailable
            </h2>

            <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mt-6 rounded-xl bg-[#102b4e] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#183d69]"
            >
              Back to lessons
            </button>
          </div>

        ) : (

          /* PRESENTATION VIEWER */

          <motion.div
            ref={viewerRef}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`space-y-5 ${
              isFullscreen
                ? "flex min-h-screen flex-col justify-center bg-[#e8edf4] p-4"
                : ""
            }`}
          >

            {/* CURRENT SLIDE */}

            <div className="rounded-3xl border border-slate-200 bg-[#dce4ee] p-2 shadow-inner md:p-5">
              <SlideCanvas
                slide={currentSlide}
                slideNumber={currentIndex + 1}
                totalSlides={slides.length}
              />
            </div>

            {/* SLIDE CONTROLS */}

            <SlideControls
              currentIndex={currentIndex}
              totalSlides={slides.length}
              onPrevious={goPrevious}
              onNext={goNext}
              onFullscreen={toggleFullscreen}
              isFullscreen={isFullscreen}
              showThumbnails={showThumbnails}
              onToggleThumbnails={() =>
                setShowThumbnails((visible) => !visible)
              }
            />

            {/* SLIDE THUMBNAILS */}

            {showThumbnails && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-800">
                    Presentation slides
                  </h2>

                  <span className="text-xs font-medium text-slate-400">
                    Select a slide to view it
                  </span>
                </div>

                <SlideThumbnails
                  slides={slides}
                  activeIndex={currentIndex}
                  onSelect={setCurrentIndex}
                />
              </section>
            )}

            <p className="text-center text-xs text-slate-500">
              Tip: Use the left and right arrow keys on your keyboard to move
              between slides.
            </p>

          </motion.div>
        )}

      </div>
    </div>
  );
}
