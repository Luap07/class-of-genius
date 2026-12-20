import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Copy,
  Save,
  Presentation,
  ChevronUp,
  ChevronDown,
  Type,
  Eye,
  X,
  Check,
  Sparkles,
  Layers,
  ImagePlus,
  Square,
  Circle,
  Minus,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Palette,
  MousePointer2,
  PanelRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Pencil,
  Edit3,
  Send,
  Loader2,
  Cloud,
 } from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";
/* ============================================================
   API CONFIGURATION
============================================================ */

const STORAGE_KEY = "scholiqen_tutor_slides_v1";

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
)
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const SLIDES_API = `${API_BASE}/api/academy`;

console.log("Scholiqen Slides API:", SLIDES_API);

const getAcademyToken = () =>
  localStorage.getItem("scholiqen_academy_token") ||
  localStorage.getItem("academy_token") ||
  localStorage.getItem("scholiqen_token") ||
  localStorage.getItem("access_token") ||
  localStorage.getItem("token") ||
  "";

const getTutorReference = () => {
  const userKeys = [
    "scholiqen_academy_user",
    "tutor",
    "academyTutor",
    "scholiqen_user",
    "currentTutor",
    "loggedInTutor",
  ];

  const users = userKeys.map((key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  }).filter(Boolean);

  const candidates = [
    ...users.flatMap((user) => [
      user.reference,
      user.tutorReference,
      user.tutor_reference,
      user.applicationReference,
      user.application_reference,
      user.tutor?.reference,
      user.tutor?.tutorReference,
      user.tutor?.tutor_reference,
      user.user?.reference,
      user.data?.reference,
    ]),
    localStorage.getItem("tutorReference"),
    localStorage.getItem("tutor_reference"),
  ];

  return candidates.find((value) =>
    typeof value === "string" && value.trim().startsWith("SQA-")
  )?.trim() || "";
};

const getAuthHeaders = (hasBody = false) => {
  const token = getAcademyToken();

  return {
    Accept: "application/json",
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
          "x-academy-token": token,
        }
      : {}),
  };
};

const isServerId = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(id || "")
  );

const readApiData = (data) => {
  if (Array.isArray(data)) return data;

  return (
    data?.presentations ||
    data?.slides ||
    data?.presentation ||
    data?.data?.presentations ||
    data?.data?.slides ||
    data?.data?.presentation ||
    data?.data ||
    []
  );
};

const getReturnedPresentation = (response) => {
  const candidates = [
    response?.presentation,
    response?.slide,
    response?.data?.presentation,
    response?.data?.slide,
    response?.data,
    response,
  ];

  return (
    candidates.find(
      (item) =>
        item &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        item.id !== undefined &&
        item.id !== null
    ) || null
  );
};


const apiRequest = async (url, options = {}) => {
  let response;

  const method = String(options.method || "GET").toUpperCase();

  const headers = {
    ...getAuthHeaders(Boolean(options.body)),
    ...(options.headers || {}),
  };

  console.log("Scholiqen API request:", {
    method,
    url,
  });

  try {
    response = await fetch(url, {
      ...options,
      method,
      credentials: "include",
      headers,
    });
  } catch (error) {
    console.error("Scholiqen network connection error:", {
      url,
      method,
      error,
    });

    throw new Error(
      `Cannot connect to the backend at ${url}. Check that your backend is running, the API URL is correct, and CORS allows your frontend. Browser error: ${error.message}`
    );
  }

  const responseText = await response.text();

  let data = {};

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Invalid backend response:", {
        status: response.status,
        responseText,
      });

      throw new Error(
        `The backend returned an invalid response. HTTP ${response.status}.`
      );
    }
  }

  console.log("Scholiqen API response:", {
    url,
    status: response.status,
    data,
  });

  if (!response.ok) {
    const message =
      data.message ||
      data.error ||
      data.details ||
      data.detail ||
      `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  if (data?.success === false) {
    throw new Error(
      data.message ||
        data.error ||
        "The server rejected the request."
    );
  }

  return data;
};

/* ============================================================
   THEMES
============================================================ */

const themes = [
  {
    id: "blue",
    name: "Academic Blue",
    background: "#102d50",
    accent: "#38bdf8",
    text: "#ffffff",
  },
  {
    id: "light",
    name: "Clean White",
    background: "#f8fafc",
    accent: "#2563eb",
    text: "#172554",
  },
  {
    id: "dark",
    name: "Midnight",
    background: "#111827",
    accent: "#a78bfa",
    text: "#ffffff",
  },
  {
    id: "green",
    name: "Fresh Green",
    background: "#123c35",
    accent: "#4ade80",
    text: "#ffffff",
  },
  {
    id: "cream",
    name: "Warm Paper",
    background: "#fff7e8",
    accent: "#c07832",
    text: "#422b1b",
  },
];

const makeId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const createElement = (type, values = {}) => ({
  id: makeId(),
  type,
  x: 8,
  y: 12,
  w: type === "text" ? 65 : 30,
  h: type === "text" ? 22 : 30,
  content: "",
  fontSize: 28,
  color: "#ffffff",
  fontFamily: "Arial",
  bold: false,
  italic: false,
  underline: false,
  align: "left",
  fill: "#2563eb",
  stroke: "#2563eb",
  strokeWidth: 2,
  ...values,
});

const createSlide = (number = 1) => ({
  id: makeId(),
  background: null,
  notes: "",
  elements: [
    createElement("text", {
      x: 8,
      y: 18,
      w: 82,
      h: 25,
      content:
        number === 1
          ? "Your presentation title"
          : `New slide ${number}`,
      fontSize: 42,
      bold: true,
    }),
    createElement("text", {
      x: 8,
      y: 48,
      w: 78,
      h: 24,
      content: "Add your lesson explanation here.",
      fontSize: 21,
      color: "#dbeafe",
    }),
  ],
});

const createPresentation = () => ({
  id: makeId(),
  title: "My Presentation",
  subject: "",
  className: "",
  topic: "",
  theme: "blue",
  status: "draft",
  _serverSaved: false,
  slides: [createSlide(1)],
  updatedAt: new Date().toISOString(),
});

function normalizePresentation(item) {
  const slides = Array.isArray(item?.slides) ? item.slides : [];

  return {
    ...item,
    id: item?.id ?? makeId(),
    title: item?.title || "My Presentation",
    subject: item?.subject || "",
    className: item?.className || item?.grade || "",
    topic: item?.topic || "",
    theme: item?.theme || "blue",
    status: item?.status || "draft",
    slides: slides.map((slide, index) => {
      if (Array.isArray(slide.elements)) {
        return {
          ...slide,
          id: slide.id || makeId(),
          elements: slide.elements.map((element) => ({
            ...element,
            id: element.id || makeId(),
            fontSize: Number(element.fontSize) || 20,
          })),
        };
      }

      const elements = [
        createElement("text", {
          x: 8,
          y: 18,
          w: 82,
          h: 25,
          content: slide.title || `Slide ${index + 1}`,
          fontSize: 40,
          bold: true,
        }),
        createElement("text", {
          x: 8,
          y: 48,
          w: 78,
          h: 24,
          content: slide.body || "",
          fontSize: 21,
        }),
      ];

      (slide.bullets || []).forEach((bullet, bulletIndex) => {
        elements.push(
          createElement("text", {
            x: 10,
            y: 72 + bulletIndex * 6,
            w: 75,
            h: 6,
            content: `• ${bullet}`,
            fontSize: 16,
          })
        );
      });

      return {
        ...slide,
        id: slide.id || makeId(),
        elements,
      };
    }),
  };
}

function readSavedPresentations() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(saved)
      ? saved.map((item) => ({
          ...normalizePresentation(item),
          _serverSaved:
            item?._serverSaved === true ||
            item?.localBackup === false ||
            isServerId(item?.id),
        }))
      : [];
  } catch (error) {
    console.error("Unable to read presentations:", error);
    return [];
  }
}

/* ============================================================
   SLIDE PREVIEW
============================================================ */

function SlidePreview({
  slide,
  theme,
  interactive = false,
  selectedElementId = null,
  onElementPointerDown,
  onElementClick,
  onResizePointerDown,
  canvasRef,
  onCanvasPointerDown,
  onCanvasPointerMove,
  onCanvasPointerUp,
  zoom = 100,
}) {
  const elements = slide?.elements || [];

  return (
    <div
      ref={canvasRef}
      onPointerDown={onCanvasPointerDown}
      onPointerMove={onCanvasPointerMove}
      onPointerUp={onCanvasPointerUp}
      onPointerCancel={onCanvasPointerUp}
      className={`relative aspect-video w-full overflow-hidden ${
        interactive ? "select-none" : ""
      }`}
      style={{
        background: slide?.background || theme.background,
        touchAction: interactive ? "none" : "auto",
        maxWidth: interactive ? `${zoom}%` : "100%",
        containerType: "inline-size",
        minWidth: 0,
      }}
    >
      {elements.map((element) => {
        const isSelected = selectedElementId === element.id;

        const commonStyle = {
          position: "absolute",
          left: `${element.x}%`,
          top: `${element.y}%`,
          width: `${element.w}%`,
          height: `${element.h}%`,
          color: element.color || "#ffffff",
          fontFamily: element.fontFamily || "Arial",
          fontSize: `${Math.max(
            5,
            (Number(element.fontSize) || 20) / 10
          )}cqw`,
          fontWeight: element.bold ? 800 : 400,
          fontStyle: element.italic ? "italic" : "normal",
          textDecoration: element.underline ? "underline" : "none",
          textAlign: element.align || "left",
          lineHeight: 1.2,
          overflow: "hidden",
          boxSizing: "border-box",
        };

        return (
          <div
            key={element.id}
            onPointerDown={
              interactive
                ? (event) =>
                    onElementPointerDown?.(event, element)
                : undefined
            }
            onClick={
              interactive
                ? (event) => onElementClick?.(event, element)
                : undefined
            }
            className={`absolute ${
              interactive ? "cursor-move" : ""
            } ${
              isSelected
                ? "z-20 outline outline-2 outline-cyan-400"
                : "z-10"
            }`}
            style={commonStyle}
          >
            {element.type === "text" && (
              <div className="h-full w-full whitespace-pre-wrap break-words">
                {element.content}
              </div>
            )}

            {element.type === "image" && (
              <img
                src={element.src}
                alt=""
                draggable={false}
                className="pointer-events-none h-full w-full"
                style={{ objectFit: element.fit || "cover" }}
              />
            )}

            {element.type === "shape" && (
              <div
                className="h-full w-full"
                style={{
                  background:
                    element.shape === "line"
                      ? "transparent"
                      : element.fill || "#2563eb",
                  borderRadius:
                    element.shape === "circle"
                      ? "50%"
                      : element.shape === "line"
                      ? "0"
                      : "3px",
                  border:
                    element.shape === "line"
                      ? "none"
                      : `${element.strokeWidth || 0}px solid ${
                          element.stroke || "transparent"
                        }`,
                  position: "relative",
                }}
              >
                {element.shape === "line" && (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: "50%",
                      height: `${element.strokeWidth || 3}px`,
                      transform: "translateY(-50%)",
                      background:
                        element.fill || element.color || "#2563eb",
                    }}
                  />
                )}
              </div>
            )}

            {interactive && isSelected && (
              <button
                type="button"
                onPointerDown={(event) =>
                  onResizePointerDown?.(event, element)
                }
                onClick={(event) => event.stopPropagation()}
                className="absolute -bottom-2 -right-2 z-30 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-cyan-500 text-white shadow"
                title="Resize object"
              >
                <Maximize2 size={11} />
              </button>
            )}
          </div>
        );
      })}

      {interactive && elements.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white/60">
          <Layers size={35} />
          <p className="mt-3 text-sm">Your slide is empty</p>
          <p className="mt-1 text-xs">
            Add text, images or shapes from the toolbar.
          </p>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   MAIN COMPONENT
============================================================ */

export default function TutorSlides() {
  const location = useLocation();
  const navigate = useNavigate();

  const lessonContext = location.state?.lessonContext || null;

  const attachedPresentationRef = useRef("");
  const hasHandledInitialOpenRef = useRef(false);

  const [presentations, setPresentations] = useState(
    readSavedPresentations
  );

  const [presentation, setPresentation] = useState(null);
  const [activeSlideId, setActiveSlideId] = useState(null);
  const [selectedElementId, setSelectedElementId] = useState(null);

  const [showPreview, setShowPreview] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [showThemes, setShowThemes] = useState(false);
  const [showProperties, setShowProperties] = useState(true);

  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [zoom, setZoom] = useState(100);
  const [renamingId, setRenamingId] = useState(null);
  const [fontSizeDraft, setFontSizeDraft] = useState("28");

  const [isLoadingSlides, setIsLoadingSlides] = useState(true);
  const [isSavingSlides, setIsSavingSlides] = useState(false);
  const [isPublishingSlides, setIsPublishingSlides] = useState(false);
  const [serverConnected, setServerConnected] = useState(false);

  const imageInputRef = useRef(null);
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const activeSlide = useMemo(
    () =>
      presentation?.slides.find(
        (slide) => slide.id === activeSlideId
      ) || presentation?.slides[0],
    [presentation, activeSlideId]
  );

  const activeTheme = useMemo(
    () =>
      themes.find(
        (theme) => theme.id === presentation?.theme
      ) || themes[0],
    [presentation?.theme]
  );

  const selectedElement = useMemo(
    () =>
      activeSlide?.elements?.find(
        (element) => element.id === selectedElementId
      ) || null,
    [activeSlide, selectedElementId]
  );

  const filteredPresentations = useMemo(
    () =>
      presentations.filter((item) =>
        `${item.title} ${item.subject} ${item.topic}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [presentations, search]
  );

  /* ============================================================
     LOAD PRESENTATIONS FROM BACKEND
  ============================================================ */

  useEffect(() => {
    let cancelled = false;

    const loadPresentations = async () => {
      setIsLoadingSlides(true);

      const token = getAcademyToken();

      if (!token) {
        setIsLoadingSlides(false);
        setNotice("Tutor login token not found. Please log in again.");
        return;
      }

      try {
        const response = await apiRequest(
          `${SLIDES_API}/tutor/slides`
        );

        const serverItems = readApiData(response);

        if (!Array.isArray(serverItems)) {
          throw new Error("The server returned an invalid slides list.");
        }

        const serverPresentations = serverItems.map((item) => ({
          ...normalizePresentation(item),
          _serverSaved: true,
          localBackup: false,
        }));

        if (cancelled) return;

        const localPresentations = readSavedPresentations();

        const serverIds = new Set(
          serverPresentations.map((item) => String(item.id))
        );

        const unsyncedLocal = localPresentations.filter(
          (item) =>
            item._serverSaved !== true &&
            !isServerId(item.id) &&
            !serverIds.has(String(item.id))
        );

        const merged = [
          ...serverPresentations,
          ...unsyncedLocal,
        ];

        setPresentations(merged);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        setServerConnected(true);
      } catch (error) {
        console.error("Unable to load tutor slides:", error);

        if (!cancelled) {
          setServerConnected(false);
          setNotice(
            `Could not load slides from your account: ${error.message}`
          );
        }
      } finally {
        if (!cancelled) setIsLoadingSlides(false);
      }
    };

    loadPresentations();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (selectedElement?.type === "text") {
      setFontSizeDraft(
        String(Number(selectedElement.fontSize) || 28)
      );
    }
  }, [selectedElementId, selectedElement?.fontSize]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(presentations)
      );
    } catch (error) {
      console.error("Unable to save local presentations:", error);
    }
  }, [presentations]);

  useEffect(() => {
    if (!notice) return;

    const timeout = setTimeout(() => setNotice(""), 5500);

    return () => clearTimeout(timeout);
  }, [notice]);

  /* ============================================================
     UPDATE HELPERS
  ============================================================ */

  const updatePresentation = useCallback((updates) => {
    setPresentation((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        ...updates,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateSlide = useCallback(
    (updates) => {
      if (!activeSlideId) return;

      setPresentation((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          updatedAt: new Date().toISOString(),
          slides: previous.slides.map((slide) =>
            slide.id === activeSlideId
              ? { ...slide, ...updates }
              : slide
          ),
        };
      });
    },
    [activeSlideId]
  );

  const updateElement = useCallback(
    (elementId, updates) => {
      if (!activeSlideId) return;

      setPresentation((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          updatedAt: new Date().toISOString(),
          slides: previous.slides.map((slide) => {
            if (slide.id !== activeSlideId) return slide;

            return {
              ...slide,
              elements: (slide.elements || []).map((element) =>
                element.id === elementId
                  ? { ...element, ...updates }
                  : element
              ),
            };
          }),
        };
      });
    },
    [activeSlideId]
  );

  /* ============================================================
     OPEN PRESENTATIONS
  ============================================================ */

  const openNewPresentation = () => {
    const next = createPresentation();

    if (lessonContext) {
      next.title = `${lessonContext.title || "Lesson"} - Slides`;
      next.subject = lessonContext.subject || "";
      next.className = lessonContext.className || lessonContext.grade || "";
      next.topic = lessonContext.title || "";
    }

    setPresentation(next);
    setActiveSlideId(next.slides[0].id);
    setSelectedElementId(null);
  };

  const openPresentation = (item) => {
    const normalized = normalizePresentation(item);

    setPresentation(normalized);
    setActiveSlideId(normalized.slides[0]?.id || null);
    setSelectedElementId(null);
    setShowPreview(false);
  };

  useEffect(() => {
  if (isLoadingSlides || presentation) return;

  // Only process the initial navigation request once.
  if (hasHandledInitialOpenRef.current) return;

  hasHandledInitialOpenRef.current = true;

  if (location.state?.openPresentationId) {
    const match = presentations.find(
      (item) =>
        String(item.id) ===
        String(location.state.openPresentationId)
    );

    if (match) {
      openPresentation(match);
    }

    return;
  }

  if (lessonContext?.id) {
    attachedPresentationRef.current = `new:${lessonContext.id}`;
    openNewPresentation();
  }
}, [
  isLoadingSlides,
  presentation,
  presentations,
  location.state?.openPresentationId,
  lessonContext?.id,
]);

  /* ============================================================
     SAVE PRESENTATION TO BACKEND
  ============================================================ */

const saveDraft = async ({ throwOnError = false } = {}) => {
  if (!presentation) {
    const error = new Error("No presentation is currently open.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  if (isSavingSlides) {
    const error = new Error("A save operation is already in progress.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  const token = getAcademyToken();

  if (!token) {
    const error = new Error("Your login session is missing. Please log in again.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  // Always obtain a usable title before constructing the request.
  const presentationTitle = String(
    presentation.title ?? ""
  ).trim() || "My Presentation";

  const cleaned = normalizePresentation({
    ...presentation,
    title: presentationTitle,
    subject: String(presentation.subject ?? "").trim(),
    className: String(
      presentation.className ?? presentation.grade ?? ""
    ).trim(),
    topic: String(presentation.topic ?? "").trim(),
    updatedAt: new Date().toISOString(),
  });

  if (!cleaned.title) {
    const error = new Error("Enter a presentation title before saving.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  if (!cleaned.subject) {
    const error = new Error("Enter the subject before saving this presentation.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  if (!cleaned.className) {
    const error = new Error("Enter the class or grade before saving.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  if (!Array.isArray(cleaned.slides) || cleaned.slides.length === 0) {
    const error = new Error("Add at least one slide before saving.");
    if (throwOnError) throw error;
    setNotice(error.message);
    return null;
  }

  setIsSavingSlides(true);

  try {
    // The backend validates req.body.title directly.
    const payload = {
      title: cleaned.title,
      presentationTitle: cleaned.title,
      subject: cleaned.subject,
      grade: cleaned.className,
      className: cleaned.className,
      topic: cleaned.topic,
      theme: cleaned.theme,
      slides: cleaned.slides,
    };

    const isExisting =
      cleaned._serverSaved === true || isServerId(cleaned.id);

    const url = isExisting
      ? `${SLIDES_API}/tutor/slides/${encodeURIComponent(cleaned.id)}`
      : `${SLIDES_API}/tutor/slides`;

    const method = isExisting ? "PUT" : "POST";

    console.log("SCHOLIQEN PRESENTATION SAVE:", {
      method,
      url,
      title: payload.title,
      subject: payload.subject,
      grade: payload.grade,
      slideCount: payload.slides.length,
      payload,
    });

    const response = await apiRequest(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    console.log("SCHOLIQEN SAVE RESPONSE:", response);

    const returned = getReturnedPresentation(response);

    if (!returned || returned.id === undefined || returned.id === null) {
      throw new Error(
        "The backend did not return a saved presentation ID. Check the backend POST/PUT response."
      );
    }

    const serverId = String(returned.id).trim();

    if (!serverId) {
      throw new Error("The backend returned an invalid presentation ID.");
    }

    const saved = normalizePresentation({
      ...cleaned,
      ...returned,
      id: serverId,
      title: String(returned.title || cleaned.title).trim(),
      subject: returned.subject || cleaned.subject,
      className:
        returned.className ||
        returned.grade ||
        cleaned.className,
      grade:
        returned.grade ||
        returned.className ||
        cleaned.className,
      topic: returned.topic ?? cleaned.topic,
      theme: returned.theme || cleaned.theme,
      slides:
        Array.isArray(returned.slides) && returned.slides.length
          ? returned.slides
          : cleaned.slides,
      status: returned.status || "draft",
      _serverSaved: true,
      localBackup: false,
    });

    setPresentation(saved);

    setPresentations((previous) => [
      saved,
      ...previous.filter(
        (item) => String(item.id) !== serverId
      ),
    ]);

    setServerConnected(true);

    let attachMessage = "";
    if (lessonContext?.id) {
      const attachKey = `${lessonContext.id}:${serverId}`;
      if (attachedPresentationRef.current !== attachKey) {
        try {
          await apiRequest(
            `${SLIDES_API}/tutor/lessons/${encodeURIComponent(lessonContext.id)}/slides?reference=${encodeURIComponent(getTutorReference())}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                presentationId: serverId,
                tutorReference: getTutorReference(),
                tutor_reference: getTutorReference(),
                reference: getTutorReference(),
              }),
            }
          );
          attachedPresentationRef.current = attachKey;
          attachMessage = " It has also been attached to the lesson.";
        } catch (attachError) {
          console.error("Presentation saved but lesson attachment failed:", attachError);
          attachMessage = ` The presentation is saved, but lesson attachment failed: ${attachError.message}`;
        }
      }
    }

    setNotice(`Presentation successfully saved to your Scholiqen account.${attachMessage}`);

    return saved;
  } catch (error) {
    console.error("Unable to save presentation:", error);

    const localCopy = {
      ...cleaned,
      _serverSaved: false,
      localBackup: true,
    };

    setPresentations((previous) => [
      localCopy,
      ...previous.filter(
        (item) => String(item.id) !== String(localCopy.id)
      ),
    ]);

    setServerConnected(false);

    setNotice(
      `Server save failed: ${error.message}. Your local backup has been kept.`
    );

    if (throwOnError) {
      throw error;
    }

    return null;
  } finally {
    setIsSavingSlides(false);
  }
};

  /* ============================================================
     PUBLISH PRESENTATION TO STUDENTS
  ============================================================ */

const publishPresentation = async () => {
  if (!presentation || isPublishingSlides) return;

  const title = String(presentation.title ?? "").trim();

  if (!title) {
    setNotice("Enter a presentation title before publishing.");
    return;
  }

  if (!String(presentation.subject ?? "").trim()) {
    setNotice("Enter the subject before publishing.");
    return;
  }

  if (
    !String(
      presentation.className ?? presentation.grade ?? ""
    ).trim()
  ) {
    setNotice("Enter the class or grade before publishing.");
    return;
  }

  if (!presentation.slides?.length) {
    setNotice("Add at least one slide before publishing.");
    return;
  }

  setIsPublishingSlides(true);

  try {
    // Save the latest version first.
    const saved = await saveDraft({ throwOnError: true });

    if (
      !saved ||
      saved._serverSaved !== true ||
      !saved.id
    ) {
      throw new Error(
        "The presentation was not confirmed as saved on the server."
      );
    }
    const currentTitle = String(
  presentation.title ||
  presentation.presentationTitle ||
  title ||
  ""
).trim();

console.log("SLIDE TITLE DEBUG:", {
  presentationTitle: presentation.title,
  alternativeTitle: presentation.presentationTitle,
  titleVariable: title,
  finalTitle: currentTitle,
});

    const serverId = String(saved.id);

    // Send title and presentation data with the publish request too.
    const publishPayload = {
      title: currentTitle,
      presentationTitle: currentTitle,
      subject: saved.subject,
      grade: saved.className || saved.grade,
      className: saved.className || saved.grade,
      topic: saved.topic || "",
      theme: saved.theme || "blue",
      slides: saved.slides,
    };

    if (!publishPayload.title) {
      throw new Error("The presentation title is missing.");
    }

    const publishUrl =
      `${SLIDES_API}/tutor/slides/` +
      `${encodeURIComponent(serverId)}/publish`;

    console.log("SCHOLIQEN PRESENTATION PUBLISH:", {
      url: publishUrl,
      presentationId: serverId,
      title: publishPayload.title,
      payload: publishPayload,
    });

    const response = await apiRequest(publishUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(publishPayload),
    });

    console.log("SCHOLIQEN PUBLISH RESPONSE:", response);

    const returned = getReturnedPresentation(response);

    const published = normalizePresentation({
      ...saved,
      ...(returned || {}),
      id: serverId,
      title: returned?.title || publishPayload.title,
      subject: returned?.subject || saved.subject,
      className:
        returned?.className ||
        returned?.grade ||
        saved.className,
      slides:
        Array.isArray(returned?.slides) && returned.slides.length
          ? returned.slides
          : saved.slides,
      status: returned?.status || "published",
      _serverSaved: true,
      localBackup: false,
    });

    setPresentation(published);

    setPresentations((previous) => [
      published,
      ...previous.filter(
        (item) => String(item.id) !== serverId
      ),
    ]);

    setServerConnected(true);

    setNotice(
      "Presentation published successfully. Students can now access it."
    );
  } catch (error) {
    console.error("Unable to publish presentation:", error);

    setNotice(`Publishing failed: ${error.message}`);
  } finally {
    setIsPublishingSlides(false);
  }
};
  /* ============================================================
     RENAME AND DELETE PRESENTATIONS
  ============================================================ */

  const renamePresentation = (id, title) => {
    setPresentations((previous) =>
      previous.map((item) =>
        String(item.id) === String(id)
          ? {
              ...item,
              title,
              updatedAt: new Date().toISOString(),
            }
          : item
      )
    );

    setPresentation((previous) =>
      previous && String(previous.id) === String(id)
        ? { ...previous, title }
        : previous
    );
  };

  const deletePresentation = async (id) => {
    if (
      !window.confirm(
        "Delete this presentation from your account?"
      )
    ) {
      return;
    }

    try {
      const itemToDelete = presentations.find(
        (item) => String(item.id) === String(id)
      );

      if (itemToDelete?._serverSaved || isServerId(id)) {
        await apiRequest(
          `${SLIDES_API}/tutor/slides/${encodeURIComponent(id)}`,
          {
            method: "DELETE",
          }
        );
      }

      setPresentations((previous) =>
        previous.filter(
          (item) => String(item.id) !== String(id)
        )
      );

      if (
        presentation &&
        String(presentation.id) === String(id)
      ) {
        setPresentation(null);
        setActiveSlideId(null);
      }

      setNotice("Presentation deleted.");
    } catch (error) {
      console.error("Unable to delete presentation:", error);

      setNotice(
        `Unable to delete presentation: ${error.message}`
      );
    }
  };

  /* ============================================================
     SLIDE MANAGEMENT
  ============================================================ */

  const addSlide = () => {
    if (!presentation) return;

    const next = createSlide(
      presentation.slides.length + 1
    );

    updatePresentation({
      slides: [...presentation.slides, next],
    });

    setActiveSlideId(next.id);
    setSelectedElementId(null);
  };

  const duplicateSlide = () => {
    if (!activeSlide || !presentation) return;

    const duplicate = {
      ...activeSlide,
      id: makeId(),
      elements: (activeSlide.elements || []).map(
        (element) => ({
          ...element,
          id: makeId(),
        })
      ),
    };

    const index = presentation.slides.findIndex(
      (slide) => slide.id === activeSlide.id
    );

    const slides = [...presentation.slides];

    slides.splice(index + 1, 0, duplicate);

    updatePresentation({ slides });

    setActiveSlideId(duplicate.id);
    setSelectedElementId(null);
  };

  const deleteSlide = () => {
    if (!presentation || !activeSlide) return;

    if (presentation.slides.length <= 1) {
      setNotice("A presentation must have at least one slide.");
      return;
    }

    const index = presentation.slides.findIndex(
      (slide) => slide.id === activeSlide.id
    );

    const remaining = presentation.slides.filter(
      (slide) => slide.id !== activeSlide.id
    );

    updatePresentation({ slides: remaining });

    setActiveSlideId(
      remaining[Math.min(index, remaining.length - 1)].id
    );

    setSelectedElementId(null);
  };

  const moveSlide = (direction) => {
    if (!presentation) return;

    const slides = [...presentation.slides];

    const index = slides.findIndex(
      (slide) => slide.id === activeSlideId
    );

    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= slides.length) return;

    [slides[index], slides[nextIndex]] = [
      slides[nextIndex],
      slides[index],
    ];

    updatePresentation({ slides });
  };

  /* ============================================================
     ADD OBJECTS
  ============================================================ */

  const addText = () => {
    if (!activeSlide) return;

    const element = createElement("text", {
      x: 25,
      y: 30,
      w: 48,
      h: 20,
      content: "Type your text here",
      fontSize: 28,
      color: activeTheme.text,
    });

    updateSlide({
      elements: [...(activeSlide.elements || []), element],
    });

    setSelectedElementId(element.id);
    setShowProperties(true);
  };

  const addShape = (shape) => {
    if (!activeSlide) return;

    const element = createElement("shape", {
      shape,
      x: 35,
      y: 30,
      w: shape === "line" ? 35 : 25,
      h: shape === "line" ? 5 : 25,
      fill: activeTheme.accent,
      stroke: activeTheme.accent,
      strokeWidth: 3,
    });

    updateSlide({
      elements: [...(activeSlide.elements || []), element],
    });

    setSelectedElementId(element.id);
    setShowProperties(true);
  };

  const addImage = (event) => {
    const file = event.target.files?.[0];

    if (!file || !activeSlide) return;

    if (!file.type.startsWith("image/")) {
      setNotice("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 1.5 * 1024 * 1024) {
      setNotice("Image is too large. Maximum size is 1.5 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const element = createElement("image", {
        x: 32,
        y: 25,
        w: 38,
        h: 38,
        src: reader.result,
        fit: "cover",
      });

      setPresentation((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          updatedAt: new Date().toISOString(),
          slides: previous.slides.map((slide) =>
            slide.id === activeSlideId
              ? {
                  ...slide,
                  elements: [
                    ...(slide.elements || []),
                    element,
                  ],
                }
              : slide
          ),
        };
      });

      setSelectedElementId(element.id);
      setShowProperties(true);
    };

    reader.onerror = () =>
      setNotice("Unable to read this image.");

    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const deleteElement = (
    elementId = selectedElementId
  ) => {
    if (!elementId || !activeSlide) return;

    updateSlide({
      elements: (activeSlide.elements || []).filter(
        (element) => element.id !== elementId
      ),
    });

    setSelectedElementId(null);
    setNotice("Object deleted.");
  };

  /* ============================================================
     FONT SIZE
  ============================================================ */

  const commitFontSize = () => {
    if (!selectedElement || selectedElement.type !== "text") {
      return;
    }

    const parsed = Number(fontSizeDraft);

    const finalSize = Math.max(
      8,
      Math.min(100, Number.isFinite(parsed) ? parsed : 28)
    );

    setFontSizeDraft(String(finalSize));

    updateElement(selectedElement.id, {
      fontSize: finalSize,
    });
  };

  const changeFontSize = (value) => {
    const size = Math.max(
      8,
      Math.min(100, Number(value) || 8)
    );

    setFontSizeDraft(String(size));

    if (selectedElement?.type === "text") {
      updateElement(selectedElement.id, {
        fontSize: size,
      });
    }
  };

  /* ============================================================
     KEYBOARD SHORTCUTS
  ============================================================ */

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!selectedElementId || showPreview || !presentation) {
        return;
      }

      const target = event.target;

      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (isTyping) return;

      if (
        event.key === "Delete" ||
        event.key === "Backspace"
      ) {
        event.preventDefault();
        deleteElement(selectedElementId);
      }

      if (event.key === "Escape") {
        setSelectedElementId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () =>
      window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedElementId,
    showPreview,
    presentation,
    activeSlide,
  ]);

  /* ============================================================
     DRAG AND RESIZE
  ============================================================ */

  const startDrag = (
    event,
    element,
    mode = "move"
  ) => {
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();

    setSelectedElementId(element.id);

    const rect = canvasRef.current?.getBoundingClientRect();

    if (!rect) return;

    dragRef.current = {
      id: element.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      original: {
        x: element.x,
        y: element.y,
        w: element.w,
        h: element.h,
      },
      canvasWidth: rect.width,
      canvasHeight: rect.height,
    };
  };

  const handleCanvasPointerMove = (event) => {
    const drag = dragRef.current;

    if (!drag) return;

    const dx =
      ((event.clientX - drag.startX) /
        drag.canvasWidth) *
      100;

    const dy =
      ((event.clientY - drag.startY) /
        drag.canvasHeight) *
      100;

    if (drag.mode === "resize") {
      updateElement(drag.id, {
        w: Math.max(
          5,
          Math.min(
            100 - drag.original.x,
            drag.original.w + dx
          )
        ),
        h: Math.max(
          3,
          Math.min(
            100 - drag.original.y,
            drag.original.h + dy
          )
        ),
      });
    } else {
      updateElement(drag.id, {
        x: Math.max(
          0,
          Math.min(
            100 - drag.original.w,
            drag.original.x + dx
          )
        ),
        y: Math.max(
          0,
          Math.min(
            100 - drag.original.h,
            drag.original.y + dy
          )
        ),
      });
    }
  };

  const stopDrag = () => {
    dragRef.current = null;
  };

  const changePreview = (direction) => {
    setPreviewIndex((previous) =>
      Math.max(
        0,
        Math.min(
          presentation.slides.length - 1,
          previous + direction
        )
      )
    );
  };

  const applyTheme = (themeId) => {
    updatePresentation({ theme: themeId });
    setShowThemes(false);
  };

  const openPreview = () => {
    if (!presentation?.slides?.length) return;

    setPreviewIndex(0);
    setShowPreview(true);
  };

  /* ============================================================
     PREVIEW MODE
  ============================================================ */

  if (showPreview && presentation) {
    const slide = presentation.slides[previewIndex];

    return (
      <div className="fixed inset-0 z-[100] flex flex-col bg-[#020617] p-4 md:p-8">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-white">
              {presentation.title}
            </p>

            <p className="text-xs text-slate-400">
              Slide {previewIndex + 1} of{" "}
              {presentation.slides.length}
            </p>
          </div>

          <button
            onClick={() => setShowPreview(false)}
            className="rounded-xl border border-white/10 p-3 text-white hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-hidden">
          <div className="w-full max-w-6xl overflow-hidden rounded-xl shadow-2xl">
            <SlidePreview
              slide={slide}
              theme={activeTheme}
            />
          </div>
        </div>

        <div className="mt-5 flex justify-center gap-3">
          <button
            onClick={() => changePreview(-1)}
            disabled={previewIndex === 0}
            className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-white disabled:opacity-30"
          >
            <ArrowLeft className="mr-2 inline" size={16} />
            Previous
          </button>

          <button
            onClick={() => changePreview(1)}
            disabled={
              previewIndex ===
              presentation.slides.length - 1
            }
            className="rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 disabled:opacity-30"
          >
            Next
            <ArrowRight className="ml-2 inline" size={16} />
          </button>
        </div>
      </div>
    );
  }

  /* ============================================================
     EDITOR MODE
  ============================================================ */

  if (presentation) {
    return (
      <div className="min-h-screen bg-[#edf1f6] text-slate-900">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
          <div className="flex min-h-[65px] flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => {
                  setPresentation(null);
                  setActiveSlideId(null);
                  setSelectedElementId(null);
                }}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
              >
                <ArrowLeft size={19} />
              </button>

              <div className="min-w-0">
                <input
                  value={presentation.title}
                  onChange={(event) =>
                    updatePresentation({
                      title: event.target.value,
                    })
                  }
                  className="w-full max-w-[280px] bg-transparent text-sm font-bold outline-none md:max-w-sm"
                  placeholder="Enter presentation name"
                />

                <p className="text-[10px] text-slate-500">
                  Scholiqen · Slides Studio
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowThemes(true)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Palette className="mr-1 inline" size={15} />
                Themes
              </button>

              <button
                onClick={openPreview}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Eye className="mr-1 inline" size={15} />
                Preview
              </button>

              <button
                onClick={saveDraft}
                disabled={isSavingSlides || isPublishingSlides}
                className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-black text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {isSavingSlides ? (
                  <Loader2 className="mr-1 inline animate-spin" size={15} />
                ) : (
                  <Save className="mr-1 inline" size={15} />
                )}
                {isSavingSlides ? "Saving..." : "Save"}
              </button>

              <button
                onClick={publishPresentation}
                disabled={isSavingSlides || isPublishingSlides}
                className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isPublishingSlides ? (
                  <Loader2 className="mr-1 inline animate-spin" size={15} />
                ) : (
                  <Send className="mr-1 inline" size={15} />
                )}
                {isPublishingSlides ? "Publishing..." : "Publish"}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 border-t border-slate-100 bg-slate-50 px-3 py-2">
            <button
              onClick={() => setSelectedElementId(null)}
              className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white"
            >
              <MousePointer2 className="mr-1 inline" size={15} />
              Select
            </button>

            <button
              onClick={addText}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Type className="mr-1 inline" size={15} />
              Text box
            </button>

            <button
              onClick={() => imageInputRef.current?.click()}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <ImagePlus className="mr-1 inline" size={15} />
              Image
            </button>

            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={addImage}
            />

            <button
              onClick={() => addShape("rectangle")}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Square className="mr-1 inline" size={15} />
              Rectangle
            </button>

            <button
              onClick={() => addShape("circle")}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Circle className="mr-1 inline" size={15} />
              Circle
            </button>

            <button
              onClick={() => addShape("line")}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Minus className="mr-1 inline" size={15} />
              Line
            </button>

            <button
              onClick={() => deleteElement()}
              disabled={!selectedElement}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-30"
            >
              <Trash2 className="mr-1 inline" size={15} />
              Delete
            </button>

            <div className="ml-auto flex items-center gap-1">
              <button
                onClick={() =>
                  setZoom((value) => Math.max(50, value - 10))
                }
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-200"
              >
                <ZoomOut size={16} />
              </button>

              <span className="w-10 text-center text-[11px] font-semibold text-slate-600">
                {zoom}%
              </span>

              <button
                onClick={() =>
                  setZoom((value) => Math.min(120, value + 10))
                }
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-200"
              >
                <ZoomIn size={16} />
              </button>

              <button
                onClick={() =>
                  setShowProperties((value) => !value)
                }
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-200"
                title="Toggle properties"
              >
                <PanelRight size={16} />
              </button>
            </div>
          </div>
        </header>

        <div
          className={`grid min-h-[calc(100vh-115px)] ${
            showProperties
              ? "lg:grid-cols-[190px_minmax(0,1fr)_270px]"
              : "lg:grid-cols-[190px_minmax(0,1fr)]"
          }`}
        >
          {/* SLIDE LIST */}

          <aside className="border-r border-slate-200 bg-white p-3">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black">Slides</h3>
                <p className="text-[10px] text-slate-400">
                  {presentation.slides.length} slides
                </p>
              </div>

              <button
                onClick={addSlide}
                className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                title="Add slide"
              >
                <Plus size={17} />
              </button>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-3 lg:flex-col lg:overflow-visible">
              {presentation.slides.map((slide, index) => (
                <button
                  key={slide.id}
                  onClick={() => {
                    setActiveSlideId(slide.id);
                    setSelectedElementId(null);
                  }}
                  className={`min-w-[145px] rounded-xl border-2 p-1.5 text-left lg:min-w-0 ${
                    activeSlideId === slide.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="overflow-hidden rounded-md">
                    <SlidePreview
                      slide={slide}
                      theme={activeTheme}
                    />
                  </div>

                  <div className="flex items-center justify-between px-1 pt-2">
                    <span className="text-[10px] font-bold text-slate-500">
                      Slide {index + 1}
                    </span>

                    {activeSlideId === slide.id && (
                      <span className="text-[9px] font-bold text-blue-600">
                        Selected
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {/* MAIN CANVAS */}

          <main className="min-w-0 p-3 md:p-6">
            <div className="mx-auto max-w-[1200px]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-black text-slate-800">
                    Slide workspace
                  </h2>

                  <p className="text-[11px] text-slate-500">
                    Select an object, drag it to move it, or use the corner handle to resize it.
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveSlide(-1)}
                    disabled={
                      presentation.slides[0]?.id === activeSlideId
                    }
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    title="Move slide up"
                  >
                    <ChevronUp size={16} />
                  </button>

                  <button
                    onClick={() => moveSlide(1)}
                    disabled={
                      presentation.slides[
                        presentation.slides.length - 1
                      ]?.id === activeSlideId
                    }
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                    title="Move slide down"
                  >
                    <ChevronDown size={16} />
                  </button>

                  <button
                    onClick={duplicateSlide}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
                    title="Duplicate slide"
                  >
                    <Copy size={16} />
                  </button>

                  <button
                    onClick={deleteSlide}
                    className="rounded-lg border border-red-100 bg-white p-2 text-red-500 hover:bg-red-50"
                    title="Delete slide"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="flex min-h-[300px] items-center justify-center overflow-auto rounded-2xl border border-slate-200 bg-[#dce4ee] p-3 md:p-7">
                <div className="flex w-full items-center justify-center">
                  <SlidePreview
                    slide={activeSlide}
                    theme={activeTheme}
                    interactive
                    selectedElementId={selectedElementId}
                    canvasRef={canvasRef}
                    zoom={zoom}
                    onElementPointerDown={(event, element) =>
                      startDrag(event, element)
                    }
                    onElementClick={(event, element) => {
                      event.stopPropagation();
                      setSelectedElementId(element.id);
                    }}
                    onResizePointerDown={(event, element) =>
                      startDrag(event, element, "resize")
                    }
                    onCanvasPointerDown={() =>
                      setSelectedElementId(null)
                    }
                    onCanvasPointerMove={handleCanvasPointerMove}
                    onCanvasPointerUp={stopDrag}
                  />
                </div>
              </div>

              {/* PRESENTATION DETAILS */}

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <input
                  value={presentation.subject}
                  onChange={(event) =>
                    updatePresentation({
                      subject: event.target.value,
                    })
                  }
                  placeholder="Subject"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-400"
                />

                <input
                  value={presentation.className}
                  onChange={(event) =>
                    updatePresentation({
                      className: event.target.value,
                    })
                  }
                  placeholder="Class / Grade"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-400"
                />

                <input
                  value={presentation.topic}
                  onChange={(event) =>
                    updatePresentation({
                      topic: event.target.value,
                    })
                  }
                  placeholder="Topic"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs outline-none focus:border-blue-400"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] text-slate-500">
                    16:9 presentation · {presentation.slides.length} slides
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    Status: {presentation.status || "Draft"}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {presentation._serverSaved
                      ? "Saved to server"
                      : "Not yet saved to server"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={saveDraft}
                    disabled={isSavingSlides || isPublishingSlides}
                    className="rounded-xl bg-[#12365d] px-5 py-3 text-xs font-black text-white hover:bg-[#194b7c] disabled:opacity-60"
                  >
                    {isSavingSlides ? (
                      <Loader2
                        className="mr-2 inline animate-spin"
                        size={15}
                      />
                    ) : (
                      <Save className="mr-2 inline" size={15} />
                    )}

                    {isSavingSlides
                      ? "Saving..."
                      : "Save presentation"}
                  </button>

                  <button
                    onClick={publishPresentation}
                    disabled={isSavingSlides || isPublishingSlides}
                    className="rounded-xl bg-emerald-600 px-5 py-3 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isPublishingSlides ? (
                      <Loader2
                        className="mr-2 inline animate-spin"
                        size={15}
                      />
                    ) : (
                      <Send className="mr-2 inline" size={15} />
                    )}

                    {isPublishingSlides
                      ? "Publishing..."
                      : "Publish to students"}
                  </button>
                </div>
              </div>
            </div>
          </main>

          {/* PROPERTIES PANEL */}

          {showProperties && (
            <aside className="border-l border-slate-200 bg-white p-4">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black">Properties</h3>
                  <p className="text-[10px] text-slate-400">
                    Format selected object
                  </p>
                </div>

                <button
                  onClick={() => setShowProperties(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                >
                  <X size={16} />
                </button>
              </div>

              {!selectedElement ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center">
                  <MousePointer2
                    className="mx-auto text-slate-300"
                    size={25}
                  />

                  <p className="mt-3 text-xs font-bold text-slate-600">
                    Nothing selected
                  </p>

                  <p className="mt-1 text-[10px] leading-5 text-slate-400">
                    Select a text box, image or shape on your slide to edit it.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedElement.type === "text" && (
                    <>
                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Text content
                        </label>

                        <textarea
                          key={`${activeSlideId}-${selectedElement.id}`}
                          rows={5}
                          value={selectedElement.content ?? ""}
                          onChange={(event) =>
                            updateElement(selectedElement.id, {
                              content: event.target.value,
                            })
                          }
                          placeholder="Type your text here..."
                          spellCheck
                          className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-800 outline-none focus:border-blue-400 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Font family
                        </label>

                        <select
                          value={
                            selectedElement.fontFamily || "Arial"
                          }
                          onChange={(event) =>
                            updateElement(selectedElement.id, {
                              fontFamily: event.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <option>Arial</option>
                          <option>Georgia</option>
                          <option>Verdana</option>
                          <option>Tahoma</option>
                          <option>Trebuchet MS</option>
                          <option>Times New Roman</option>
                        </select>
                      </div>

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Font size
                          </label>

                          <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold text-blue-700">
                            {fontSizeDraft}px
                          </span>
                        </div>

                        <input
                          type="number"
                          min="8"
                          max="100"
                          step="1"
                          value={fontSizeDraft}
                          onChange={(event) =>
                            setFontSizeDraft(event.target.value)
                          }
                          onBlur={commitFontSize}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              commitFontSize();
                              event.currentTarget.blur();
                            }
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        />

                        <input
                          type="range"
                          min="8"
                          max="100"
                          step="1"
                          value={Math.max(
                            8,
                            Math.min(
                              100,
                              Number(fontSizeDraft) || 28
                            )
                          )}
                          onChange={(event) =>
                            changeFontSize(event.target.value)
                          }
                          className="mt-3 w-full cursor-pointer accent-blue-600"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Text style
                        </label>

                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                bold: !selectedElement.bold,
                              })
                            }
                            className={`rounded-lg border p-2 ${
                              selectedElement.bold
                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                : "border-slate-200 text-slate-600"
                            }`}
                            title="Bold"
                          >
                            <Bold size={16} />
                          </button>

                          <button
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                italic: !selectedElement.italic,
                              })
                            }
                            className={`rounded-lg border p-2 ${
                              selectedElement.italic
                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                : "border-slate-200 text-slate-600"
                            }`}
                            title="Italic"
                          >
                            <Italic size={16} />
                          </button>

                          <button
                            onClick={() =>
                              updateElement(selectedElement.id, {
                                underline: !selectedElement.underline,
                              })
                            }
                            className={`rounded-lg border p-2 ${
                              selectedElement.underline
                                ? "border-blue-500 bg-blue-50 text-blue-700"
                                : "border-slate-200 text-slate-600"
                            }`}
                            title="Underline"
                          >
                            <Underline size={16} />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Alignment
                        </label>

                        <div className="flex gap-2">
                          {[
                            ["left", AlignLeft],
                            ["center", AlignCenter],
                            ["right", AlignRight],
                          ].map(([align, Icon]) => (
                            <button
                              key={align}
                              onClick={() =>
                                updateElement(selectedElement.id, {
                                  align,
                                })
                              }
                              className={`rounded-lg border p-2 ${
                                selectedElement.align === align
                                  ? "border-blue-500 bg-blue-50 text-blue-700"
                                  : "border-slate-200 text-slate-600"
                              }`}
                            >
                              <Icon size={16} />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Text colour
                        </label>

                        <input
                          type="color"
                          value={
                            selectedElement.color || "#ffffff"
                          }
                          onChange={(event) =>
                            updateElement(selectedElement.id, {
                              color: event.target.value,
                            })
                          }
                          className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 p-1"
                        />
                      </div>
                    </>
                  )}

                  {selectedElement.type === "shape" && (
                    <>
                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Shape colour
                        </label>

                        <input
                          type="color"
                          value={
                            selectedElement.fill || "#2563eb"
                          }
                          onChange={(event) =>
                            updateElement(selectedElement.id, {
                              fill: event.target.value,
                              color: event.target.value,
                            })
                          }
                          className="h-11 w-full cursor-pointer rounded-lg border border-slate-200 p-1"
                        />
                      </div>

                      {selectedElement.shape !== "line" && (
                        <div>
                          <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            Border colour
                          </label>

                          <input
                            type="color"
                            value={
                              selectedElement.stroke ||
                              selectedElement.fill ||
                              "#2563eb"
                            }
                            onChange={(event) =>
                              updateElement(selectedElement.id, {
                                stroke: event.target.value,
                              })
                            }
                            className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 p-1"
                          />
                        </div>
                      )}

                      <div>
                        <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Border thickness
                        </label>

                        <input
                          type="range"
                          min="1"
                          max="15"
                          value={selectedElement.strokeWidth || 3}
                          onChange={(event) =>
                            updateElement(selectedElement.id, {
                              strokeWidth: Number(event.target.value),
                            })
                          }
                          className="w-full accent-blue-600"
                        />

                        <p className="text-right text-[10px] text-slate-500">
                          {selectedElement.strokeWidth || 3}px
                        </p>
                      </div>
                    </>
                  )}

                  {selectedElement.type === "image" && (
                    <div>
                      <p className="text-xs font-bold text-slate-700">
                        Image settings
                      </p>

                      <label className="mb-2 mt-4 block text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Image fit
                      </label>

                      <select
                        value={selectedElement.fit || "cover"}
                        onChange={(event) =>
                          updateElement(selectedElement.id, {
                            fit: event.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <option value="cover">Fill frame</option>
                        <option value="contain">Fit inside frame</option>
                      </select>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-4">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      Position and size
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ["X", "x"],
                        ["Y", "y"],
                        ["Width", "w"],
                        ["Height", "h"],
                      ].map(([label, key]) => (
                        <label
                          key={key}
                          className="text-[10px] text-slate-500"
                        >
                          {label} (%)

                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={Math.round(
                              selectedElement[key] || 0
                            )}
                            onChange={(event) => {
                              const rawValue =
                                event.target.value;

                              if (rawValue === "") return;

                              const value = Math.max(
                                0,
                                Math.min(100, Number(rawValue))
                              );

                              updateElement(
                                selectedElement.id,
                                {
                                  [key]: value,
                                }
                              );
                            }}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-xs"
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      deleteElement(selectedElement.id)
                    }
                    className="w-full rounded-xl border border-red-100 bg-red-50 py-3 text-xs font-bold text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="mr-2 inline" size={14} />
                    Delete this object
                  </button>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* THEMES MODAL */}

        {showThemes && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    Choose a slide theme
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Choose a background style for your presentation.
                  </p>
                </div>

                <button
                  onClick={() => setShowThemes(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {themes.map((theme) => (
                  <button
                    key={theme.id}
                    onClick={() => applyTheme(theme.id)}
                    className={`rounded-2xl border-2 p-3 text-left ${
                      presentation.theme === theme.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div
                      className="flex aspect-video flex-col justify-center rounded-xl p-5"
                      style={{
                        background: theme.background,
                        color: theme.text,
                      }}
                    >
                      <div
                        className="mb-3 h-1.5 w-10 rounded-full"
                        style={{
                          background: theme.accent,
                        }}
                      />

                      <p className="text-lg font-black">
                        Your lesson title
                      </p>

                      <p className="mt-2 text-xs opacity-70">
                        Presentation preview
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-800">
                        {theme.name}
                      </span>

                      {presentation.theme === theme.id && (
                        <Check
                          size={17}
                          className="text-blue-600"
                        />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {notice && (
          <div className="fixed bottom-5 right-5 z-[120] max-w-sm rounded-xl bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">
            {notice}
          </div>
        )}
      </div>
    );
  }

  /* ============================================================
     PRESENTATIONS DASHBOARD
  ============================================================ */

  return (
    <div className="min-h-screen bg-[#eef3f9] px-4 py-7 md:px-8 md:py-9">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-blue-700">
              <Presentation size={16} />
              Teaching Studio
            </div>

            <h1 className="text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
              Slides Studio
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              Design classroom presentations with text, images, shapes and custom layouts.
            </p>
          </div>

          <button
            onClick={openNewPresentation}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#12365d] px-6 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#194b7c]"
          >
            <Plus size={18} />
            Create Presentation
          </button>
        </div>

        {/* HERO */}

        <div className="relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-[#102e50] via-[#123c65] to-[#075985] p-7 text-white shadow-xl md:p-9">
          <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />

          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
              <Sparkles size={13} />
              Presentation workspace
            </span>

            <h2 className="mt-5 text-2xl font-black leading-tight md:text-3xl">
              Create slides the way you want to teach.
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/80">
              Arrange your lesson content, add images and build visual explanations for your students.
            </p>

            <button
              onClick={openNewPresentation}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#12365d] hover:bg-cyan-50"
            >
              Start creating
              <ArrowRight size={17} />
            </button>
          </div>

          <div className="pointer-events-none absolute bottom-0 right-8 hidden opacity-20 md:block">
            <Presentation size={190} strokeWidth={0.8} />
          </div>
        </div>

        {/* STATUS */}

        <div className="mb-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
          {serverConnected ? (
            <>
              <Cloud size={16} className="text-emerald-600" />

              <span className="font-semibold text-emerald-700">
                Connected to your Scholiqen account
              </span>
            </>
          ) : (
            <>
              <Cloud size={16} className="text-amber-600" />

              <span className="font-semibold text-slate-600">
                {isLoadingSlides
                  ? "Loading your account presentations..."
                  : "Account connection not confirmed"}
              </span>
            </>
          )}

          {isLoadingSlides && (
            <Loader2
              size={14}
              className="ml-auto animate-spin text-blue-600"
            />
          )}
        </div>

        {/* STATISTICS */}

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              label: "Saved presentations",
              value: presentations.length,
              icon: Presentation,
            },
            {
              label: "Total slides",
              value: presentations.reduce(
                (sum, item) =>
                  sum + (item.slides?.length || 0),
                0
              ),
              icon: Layers,
            },
            {
              label: "Available themes",
              value: themes.length,
              icon: Palette,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <item.icon size={21} />
              </div>

              <p className="mt-4 text-3xl font-black text-slate-900">
                {item.value}
              </p>

              <p className="mt-1 text-sm font-medium text-slate-500">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* PRESENTATION LIST */}

        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              My Presentations
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Open, edit, rename or publish your presentations.
            </p>
          </div>

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search presentations..."
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-400 sm:w-64"
          />
        </div>

        {filteredPresentations.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <Presentation size={30} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-800">
              {isLoadingSlides
                ? "Loading presentations..."
                : search
                ? "No matching presentations"
                : "Your slide workspace is ready"}
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {isLoadingSlides
                ? "Please wait while your account presentations are retrieved."
                : search
                ? "Try another search."
                : "Create your first presentation and start designing your lesson slides."}
            </p>

            {!search && !isLoadingSlides && (
              <button
                onClick={openNewPresentation}
                className="mt-6 rounded-xl bg-[#12365d] px-5 py-3 text-sm font-bold text-white hover:bg-[#194b7c]"
              >
                <Plus className="mr-2 inline" size={16} />
                Create your first presentation
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredPresentations.map((item) => {
              const theme =
                themes.find((t) => t.id === item.theme) ||
                themes[0];

              const firstSlide = item.slides?.[0];

              return (
                <div
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => openPresentation(item)}
                    className="flex w-full items-center justify-center bg-[#e5ebf3] p-3"
                    title="Open presentation"
                  >
                    <div className="w-full overflow-hidden rounded-xl bg-white shadow-md">
                      <SlidePreview
                        slide={
                          firstSlide || {
                            elements: [],
                            background: theme.background,
                          }
                        }
                        theme={theme}
                      />
                    </div>
                  </button>

                  <div className="p-4">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {renamingId === item.id ? (
                          <input
                            autoFocus
                            value={item.title || ""}
                            onChange={(event) =>
                              renamePresentation(
                                item.id,
                                event.target.value
                              )
                            }
                            onBlur={() => setRenamingId(null)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.currentTarget.blur();
                              }

                              if (event.key === "Escape") {
                                setRenamingId(null);
                              }
                            }}
                            onClick={(event) =>
                              event.stopPropagation()
                            }
                            placeholder="Enter presentation name"
                            className="w-full rounded-lg border border-blue-300 bg-blue-50 px-2 py-1.5 text-sm font-bold outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setRenamingId(item.id)}
                            className="group/title flex max-w-full items-center gap-2 text-left"
                            title="Click to rename"
                          >
                            <h3 className="truncate text-sm font-bold text-slate-800">
                              {item.title || "My Presentation"}
                            </h3>

                            <Pencil
                              size={13}
                              className="shrink-0 text-slate-400 opacity-0 group-hover/title:opacity-100"
                            />
                          </button>
                        )}

                        <p className="mt-1 text-xs text-slate-400">
                          {item.subject || "No subject"}
                          <span className="px-1">·</span>
                          {item.slides?.length || 0} slides
                        </p>

                        {item.topic && (
                          <p className="mt-1 truncate text-[11px] text-slate-400">
                            {item.topic}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => deletePresentation(item.id)}
                        className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500"
                        title="Delete presentation"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div className="mb-3 flex items-center justify-between">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          item.status === "published"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {item.status === "published"
                          ? "Published"
                          : "Draft"}
                      </span>

                      <span className="text-[10px] text-slate-400">
                        {item.className ||
                          item.grade ||
                          "Class not set"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openPresentation(item)}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#12365d] py-2.5 text-xs font-bold text-white hover:bg-[#194b7c]"
                      >
                        <Edit3 size={14} />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => setRenamingId(item.id)}
                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Pencil size={14} />
                        Rename
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* INFORMATION */}

        <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700">
              <Save size={19} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Saving and publishing
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-600">
                Save stores your presentation in your Scholiqen tutor account.
                Publish makes it available to students whose class and subject
                match the presentation. Drafts remain private to you.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
