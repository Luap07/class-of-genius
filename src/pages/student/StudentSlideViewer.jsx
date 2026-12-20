
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";

import { motion } from "framer-motion";

import {
  ArrowLeft,
  BookOpen,
  LoaderCircle,
  Presentation,
  AlertCircle,
} from "lucide-react";

import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

import SlideCanvas from "../../components/student/slides/SlideCanvas";
import SlideThumbnails from "../../components/student/slides/SlideThumbnails";
import SlideControls from "../../components/student/slides/SlideControls";

/* =========================================================
   PDF.JS WORKER
========================================================= */

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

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

const firstValue = (...values) =>
  values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
  ) || "";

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

/* =========================================================
   RESOURCE IDENTIFICATION
========================================================= */

const isPowerPointResource = (id) =>
  /^resource-/i.test(clean(id));

const getPowerPointResourceId = (id) =>
  clean(id).replace(/^resource-/i, "");

/* =========================================================
   PRESENTATION HELPERS
========================================================= */

const getResourceId = (resource) =>
  clean(
    firstValue(
      resource?.id,
      resource?.presentationId,
      resource?.presentation_id,
      resource?.resourceId,
      resource?.resource_id,
      resource?.lessonId,
      resource?.lesson_id
    )
  );

const getResourceTitle = (resource) =>
  clean(
    firstValue(
      resource?.topic,
      resource?.lessonTitle,
      resource?.lesson_title,
      resource?.presentationTitle,
      resource?.presentation_title,
      resource?.title,
      resource?.name,
      resource?.file_name,
      resource?.fileName,
      "Lesson"
    )
  );

const getResourceSubject = (resource) =>
  clean(
    firstValue(
      resource?.subject,
      resource?.subjectName,
      resource?.subject_name,
      resource?.lessonSubject,
      resource?.lesson_subject
    )
  );

const getResourceGrade = (resource) =>
  clean(
    firstValue(
      resource?.grade,
      resource?.className,
      resource?.class_name,
      resource?.class,
      resource?.schoolLevel,
      resource?.school_level
    )
  );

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

const requestJson = async (url, signal) => {
  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: getStudentHeaders(),
    signal,
  });

  const data = await response.json().catch(() => ({}));

  return {
    response,
    data,
  };
};

/* =========================================================
   POWERPOINT PDF ERROR HANDLING
========================================================= */

const getPdfResponseError = async (response) => {
  try {
    const contentType =
      response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const data = await response.json();

      return (
        data?.message ||
        data?.error ||
        "The PowerPoint could not be converted."
      );
    }

    const text = await response.text();

    if (text) {
      try {
        const data = JSON.parse(text);

        return (
          data?.message ||
          data?.error ||
          "The PowerPoint could not be converted."
        );
      } catch {
        return text.slice(0, 500);
      }
    }
  } catch {
    // Use default error.
  }

  return `Unable to prepare this PowerPoint (${response.status}).`;
};

/* =========================================================
   POWERPOINT PDF TO IMAGE SLIDES
========================================================= */

const convertPdfToSlides = async (
  pdfBuffer,
  onProgress,
  isCancelled
) => {
  let loadingTask = null;

  try {
    loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(pdfBuffer),
    });

    const pdfDocument = await loadingTask.promise;

    if (isCancelled()) {
      return [];
    }

    const totalPages = pdfDocument.numPages;

    if (!totalPages) {
      throw new Error(
        "This PowerPoint does not contain any readable slides."
      );
    }

    const renderedSlides = [];

    for (
      let pageNumber = 1;
      pageNumber <= totalPages;
      pageNumber += 1
    ) {
      if (isCancelled()) {
        return [];
      }

      const page = await pdfDocument.getPage(pageNumber);

      const viewport = page.getViewport({
        scale: 1.6,
      });

      const canvas = document.createElement("canvas");

      const context = canvas.getContext("2d", {
        alpha: false,
      });

      if (!context) {
        throw new Error(
          "Your browser could not prepare the presentation canvas."
        );
      }

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = page.render({
        canvasContext: context,
        viewport,
        background: "#ffffff",
      });

      await renderTask.promise;

      if (isCancelled()) {
        canvas.width = 0;
        canvas.height = 0;
        return [];
      }

      const imageUrl = canvas.toDataURL("image/png");

      renderedSlides.push({
        id: `powerpoint-slide-${pageNumber}`,
        imageUrl,
        background: "#ffffff",
        isPowerPointPage: true,
      });

      canvas.width = 0;
      canvas.height = 0;

      page.cleanup?.();

      if (onProgress) {
        onProgress({
          current: pageNumber,
          total: totalPages,
        });
      }
    }

    return renderedSlides;
  } finally {
    // PDF.js versions differ; destroy the loading task safely.
    try {
      if (
        loadingTask &&
        typeof loadingTask.destroy === "function"
      ) {
        await loadingTask.destroy();
      }
    } catch (cleanupError) {
      console.warn(
        "PDF.js cleanup warning:",
        cleanupError
      );
    }
  }
};

/* =========================================================
   MAIN STUDENT SLIDE VIEWER
========================================================= */

export default function StudentSlideViewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const viewerRef = useRef(null);

  // Resource passed from StudentLessons when opening a file.
  const routeResource = location.state?.resource || null;

  const [resource, setResource] = useState(
    routeResource
  );

  const [slides, setSlides] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [conversionProgress, setConversionProgress] =
    useState(null);

  const [showThumbnails, setShowThumbnails] =
    useState(false);

  const [isFullscreen, setIsFullscreen] =
    useState(false);

  const currentSlide = slides[currentIndex];

  const isPowerPoint = isPowerPointResource(id);

  const title = useMemo(
    () => getResourceTitle(resource),
    [resource]
  );

  const subject = useMemo(
    () => getResourceSubject(resource),
    [resource]
  );

  const grade = useMemo(
    () => getResourceGrade(resource),
    [resource]
  );

  const slideCount = slides.length;

  /* =====================================================
     LOAD NATIVE PRESENTATION OR POWERPOINT RESOURCE
  ===================================================== */

  useEffect(() => {
    const controller = new AbortController();

    let cancelled = false;

    const isCancelled = () =>
      cancelled || controller.signal.aborted;

    /* ===================================================
       LOAD POWERPOINT
    =================================================== */

    const loadPowerPoint = async () => {
      const resourceId = getPowerPointResourceId(id);

      if (!resourceId) {
        throw new Error(
          "The PowerPoint resource ID is missing."
        );
      }

      setConversionProgress({
        current: 0,
        total: 0,
      });

      const url =
        `${API_URL}/api/academy/student/lesson-resources/` +
        `${encodeURIComponent(resourceId)}/powerpoint-pdf`;

      const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: {
          ...getStudentHeaders(),
          Accept: "application/pdf, application/json",
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          await getPdfResponseError(response)
        );
      }

      const contentType =
        response.headers.get("content-type") || "";

      if (
        !contentType.includes("application/pdf") &&
        !contentType.includes("application/octet-stream")
      ) {
        throw new Error(
          "The server did not return a valid PowerPoint preview. Please check the backend conversion endpoint."
        );
      }

      const pdfBuffer = await response.arrayBuffer();

      if (isCancelled()) return;

      if (!pdfBuffer.byteLength) {
        throw new Error(
          "The converted PowerPoint file is empty."
        );
      }

      const renderedSlides = await convertPdfToSlides(
        pdfBuffer,
        (progress) => {
          if (!isCancelled()) {
            setConversionProgress(progress);
          }
        },
        isCancelled
      );

      if (isCancelled()) return;

      if (!renderedSlides.length) {
        throw new Error(
          "No slides could be extracted from this PowerPoint."
        );
      }

      // Preserve the real lesson details passed from StudentLessons.
      const actualResource = {
        ...(routeResource || {}),
        id: resourceId,

        title: firstValue(
          routeResource?.topic,
          routeResource?.lesson_title,
          routeResource?.lessonTitle,
          routeResource?.title,
          routeResource?.file_name,
          routeResource?.fileName,
          "Lesson"
        ),

        topic: firstValue(
          routeResource?.topic,
          routeResource?.lesson_title,
          routeResource?.lessonTitle
        ),

        subject: getResourceSubject(routeResource),
        grade: getResourceGrade(routeResource),

        resource_type: "slides",
        theme: routeResource?.theme || "blue",
      };

      setResource(actualResource);
      setSlides(renderedSlides);
      setCurrentIndex(0);
    };

    /* ===================================================
       LOAD NATIVE SCHOLIQEN PRESENTATION
    =================================================== */

    const loadNativePresentation = async () => {
      const presentationUrl =
        `${API_URL}/api/academy/student/slides/` +
        encodeURIComponent(id);

      let selectedResource = null;
      let detailError = "";

      const detailResult = await requestJson(
        presentationUrl,
        controller.signal
      );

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

      if (isCancelled()) return;

      if (!selectedResource) {
        const listResult = await requestJson(
          `${API_URL}/api/academy/student/slides`,
          controller.signal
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

      if (isCancelled()) return;

      if (!selectedResource) {
        throw new Error(
          detailError ||
            "This presentation could not be found. Make sure your tutor has published it and that it belongs to your class."
        );
      }

      const presentationSlides = getSlides(
        selectedResource
      );

      if (!presentationSlides.length) {
        throw new Error(
          "The presentation was found, but it does not contain any slides. Please ask your tutor to check the presentation."
        );
      }

      setResource(selectedResource);

      setSlides(
        presentationSlides.map(resolveSlideAssets)
      );

      setCurrentIndex(0);
    };

    /* ===================================================
       MAIN LOADER
    =================================================== */

    const loadPresentation = async () => {
      setLoading(true);
      setError("");
      setSlides([]);
      setCurrentIndex(0);
      setConversionProgress(null);

      try {
        const token = localStorage.getItem(
          AUTH_TOKEN_KEY
        );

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

        if (isPowerPointResource(id)) {
          await loadPowerPoint();
        } else {
          await loadNativePresentation();
        }
      } catch (err) {
        if (
          err?.name === "AbortError" ||
          isCancelled()
        ) {
          return;
        }

        console.error(
          "Student presentation loading error:",
          err
        );

        setError(
          err?.message ||
            "Something went wrong while opening the presentation."
        );
      } finally {
        if (!isCancelled()) {
          setLoading(false);
        }
      }
    };

    loadPresentation();

    return () => {
      cancelled = true;
      controller.abort();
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
      Math.min(slideCount - 1, index + 1)
    );
  }, [slideCount]);

  /* =====================================================
     FULLSCREEN
  ===================================================== */

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const viewer = viewerRef.current;

        if (!viewer) return;

        if (viewer.requestFullscreen) {
          await viewer.requestFullscreen();
        } else if (viewer.webkitRequestFullscreen) {
          viewer.webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
    } catch (err) {
      console.error("Fullscreen error:", err);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const active =
        document.fullscreenElement === viewerRef.current ||
        document.webkitFullscreenElement === viewerRef.current;

      setIsFullscreen(Boolean(active));
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    document.addEventListener(
      "webkitfullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );

      document.removeEventListener(
        "webkitfullscreenchange",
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
        event.target instanceof HTMLTextAreaElement ||
        event.target?.isContentEditable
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
        (
          document.fullscreenElement ||
          document.webkitFullscreenElement
        )
      ) {
        document.exitFullscreen?.();
        document.webkitExitFullscreen?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [goNext, goPrevious]);

  /* =====================================================
     PRESENTATION HEADER
  ===================================================== */

  const displayTitle =
    title && title !== "Lesson"
      ? title
      : "Lesson";

  /* =====================================================
     USER INTERFACE
  ===================================================== */

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-[99999] h-[100dvh] w-screen overflow-hidden bg-[#142238]"
          : "min-h-screen bg-[#eef3f9] px-4 py-5 md:px-7 md:py-7"
      }
    >
      {/* =================================================
          NORMAL HEADER
      ================================================= */}

      {!isFullscreen && (
        <header className="mx-auto mb-6 flex max-w-[1500px] flex-wrap items-center justify-between gap-4">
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
                {subject || "Student Learning"}
              </p>

              <h1 className="truncate text-lg font-extrabold text-slate-900 md:text-xl">
                {loading
                  ? "Preparing lesson..."
                  : displayTitle}
              </h1>

              {grade && (
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {grade}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 shadow-sm">
            <BookOpen
              size={16}
              className="text-cyan-600"
            />

            <span>
              {slideCount}{" "}
              {slideCount === 1 ? "slide" : "slides"}
            </span>
          </div>
        </header>
      )}

      {/* =================================================
          CONTENT
      ================================================= */}

      <div
        className={
          isFullscreen
            ? "h-full w-full"
            : "mx-auto max-w-[1500px]"
        }
      >
        {/* =================================================
            LOADING
        ================================================= */}

        {loading ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 text-center">
            <LoaderCircle
              className="mb-4 animate-spin text-cyan-600"
              size={38}
            />

            <p className="font-semibold text-slate-700">
              Preparing your lesson...
            </p>

            <p className="mt-1 text-sm text-slate-400">
              {isPowerPoint
                ? "Converting your presentation into readable slides"
                : "Loading your lesson slides"}
            </p>

            {isPowerPoint &&
              conversionProgress?.total > 0 && (
                <div className="mt-6 w-full max-w-sm">
                  <div className="mb-2 flex justify-between text-xs font-semibold text-slate-500">
                    <span>Rendering slides</span>

                    <span>
                      {conversionProgress.current} /{" "}
                      {conversionProgress.total}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-cyan-600 transition-all duration-300"
                      style={{
                        width: `${
                          (conversionProgress.current /
                            conversionProgress.total) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}
          </div>
        ) : error ? (
          /* =================================================
             ERROR
          ================================================= */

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
          /* =================================================
             PRESENTATION WORKSPACE
          ================================================= */

          <div
            className={
              isFullscreen
                ? "h-full w-full"
                : "space-y-5"
            }
          >
            <motion.div
              ref={viewerRef}
              initial={
                isFullscreen
                  ? false
                  : { opacity: 0, y: 12 }
              }
              animate={{ opacity: 1, y: 0 }}
              className={
                isFullscreen
                  ? "relative flex h-full w-full flex-col overflow-hidden bg-transparent"
                  : "relative flex flex-col gap-5"
              }
            >
              {/* =================================================
                  FULLSCREEN LESSON INFORMATION
              ================================================= */}

              {isFullscreen && (
                <div className="pointer-events-none absolute left-4 top-4 z-30 max-w-[min(420px,75vw)] rounded-xl border border-white/15 bg-slate-950/65 px-4 py-3 text-white shadow-lg backdrop-blur-md md:left-7 md:top-6">
                  {subject && (
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300 md:text-xs">
                      {subject}
                    </p>
                  )}

                  <h2 className="mt-1 truncate text-base font-extrabold md:text-xl">
                    {displayTitle}
                  </h2>

                  {grade && (
                    <p className="mt-1 text-xs font-medium text-slate-300">
                      {grade}
                    </p>
                  )}
                </div>
              )}

              {/* =================================================
                  SLIDE AREA
              ================================================= */}

              <div
                className={
                  isFullscreen
                    ? "flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-transparent p-0"
                    : "flex min-h-[300px] items-center justify-center rounded-3xl border border-slate-200 bg-[#dce4ee] p-2 shadow-inner md:min-h-[500px] md:p-5"
                }
              >
                <SlideCanvas
                  slide={currentSlide}
                  slideNumber={currentIndex + 1}
                  totalSlides={slideCount}
                  isFullscreen={isFullscreen}
                  theme={resource?.theme || "blue"}
                />
              </div>

              {/* =================================================
                  PRESENTATION CONTROLS
              ================================================= */}

              <div
                className={
                  isFullscreen
                    ? "absolute bottom-0 left-0 right-0 z-50 px-3 pb-3 pt-8 md:px-6 md:pb-5"
                    : "relative"
                }
              >
                <SlideControls
                  currentIndex={currentIndex}
                  totalSlides={slideCount}
                  onPrevious={goPrevious}
                  onNext={goNext}
                  onFullscreen={toggleFullscreen}
                  isFullscreen={isFullscreen}
                  showThumbnails={showThumbnails}
                  onToggleThumbnails={() =>
                    setShowThumbnails((visible) => !visible)
                  }
                />
              </div>
            </motion.div>

            {/* =================================================
                THUMBNAILS
            ================================================= */}

            {!isFullscreen && showThumbnails && (
              <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-800">
                    Lesson slides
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

            {!isFullscreen && (
              <p className="text-center text-xs text-slate-500">
                Use the left and right arrow keys to move between slides. Select fullscreen for a larger presentation.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
