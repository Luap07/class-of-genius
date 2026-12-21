
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookMarked,
  ChevronRight,
  ClipboardList,
  Download,
  ExternalLink,
  File,
  FileText,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  Layers3,
  Link as LinkIcon,
  Loader2,
  NotebookPen,
  Presentation,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  Video,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

/* =========================================================
   API CONFIGURATION
========================================================= */

const API_ORIGIN = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const API_BASE = API_ORIGIN.endsWith("/api/academy")
  ? API_ORIGIN
  : `${API_ORIGIN.replace(/\/api$/, "")}/api/academy`;

/* =========================================================
   RESOURCE TYPES
========================================================= */

const RESOURCE_TYPES = [
  { id: "all", label: "All materials", icon: FolderOpen },
  { id: "slides", label: "Slides", icon: Presentation },
  { id: "pdf", label: "PDFs", icon: FileText },
  { id: "documents", label: "Documents", icon: File },
  { id: "study_notes", label: "Study Notes", icon: NotebookPen },
  { id: "questions", label: "Questions", icon: ClipboardList },
  { id: "videos", label: "Videos", icon: Video },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "challenges", label: "Challenges", icon: Trophy },
  { id: "assignments", label: "Assignments", icon: BookMarked },
  { id: "links", label: "Links", icon: LinkIcon },
];

/* =========================================================
   GENERAL HELPERS
========================================================= */

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

const normalizeText = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeSubject = (value) => normalizeText(value);

const normalizeMatch = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/&/g, " and ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeClass = (value) =>
  normalizeText(value)
    .replace(/^grade\s+/i, "")
    .replace(/^class\s+/i, "");

const safeParse = (value) => {
  if (!value) return null;
  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const firstValue = (...values) => {
  for (const value of values) {
    if (
      value !== undefined &&
      value !== null &&
      clean(value)
    ) {
      return value;
    }
  }

  return "";
};

const getArray = (value) => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    const parsed = safeParse(value);
    return Array.isArray(parsed) ? parsed : [];
  }

  return [];
};

/* =========================================================
   STUDENT INFORMATION
========================================================= */

const getStudentFromStorage = () => {
  const keys = [
    "scholiqen_academy_user",
    "scholiqen_current_user",
    "academy_user",
    "student",
    "currentStudent",
    "loggedInStudent",
    "scholiqen_user",
  ];

  for (const key of keys) {
    try {
      const parsed = safeParse(localStorage.getItem(key));

      if (parsed && typeof parsed === "object") {
        return parsed.user || parsed.student || parsed;
      }
    } catch {
      // Continue checking storage.
    }
  }

  return {};
};

const getStudentToken = () => {
  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
    "scholiqen_auth_token",
  ];

  for (const key of keys) {
    const value = clean(localStorage.getItem(key));
    if (value) return value;
  }

  return "";
};

const getStudentReference = (student) =>
  clean(
    firstValue(
      student.studentReference,
      student.student_reference,
      student.reference,
      student.enrollmentReference,
      student.enrollment_reference,
      student.student?.studentReference,
      student.student?.student_reference,
      student.enrollment?.studentReference,
      student.enrollment?.student_reference
    )
  );

const getStudentClass = (student) =>
  clean(
    firstValue(
      student.className,
      student.class_name,
      student.studentClass,
      student.student_class,
      student.grade,
      student.level,
      student.student?.className,
      student.student?.class_name,
      student.student?.grade,
      student.enrollment?.className,
      student.enrollment?.class_name,
      student.enrollment?.grade
    )
  );

const extractSubjectNames = (student) => {
  const sources = [
    student.subjects,
    student.registeredSubjects,
    student.registered_subjects,
    student.selectedSubjects,
    student.selected_subjects,
    student.subjectChoices,
    student.subject_choices,
    student.student?.subjects,
    student.student?.registeredSubjects,
    student.student?.registered_subjects,
    student.enrollment?.subjects,
    student.enrollment?.registeredSubjects,
    student.enrollment?.registered_subjects,
    student.application?.subjects,
    student.application?.registered_subjects,
  ];

  const subjects = [];

  sources.forEach((source) => {
    let parsed = source;

    if (typeof parsed === "string") {
      const json = safeParse(parsed);

      parsed = Array.isArray(json)
        ? json
        : source.split(",").map((item) => item.trim());
    }

    if (!Array.isArray(parsed)) return;

    parsed.forEach((item) => {
      const name =
        typeof item === "string"
          ? item
          : firstValue(
              item?.name,
              item?.subject,
              item?.subjectName,
              item?.subject_name
            );

      if (clean(name)) subjects.push(clean(name));
    });
  });

  return [
    ...new Map(
      subjects.map((subject) => [
        normalizeSubject(subject),
        subject,
      ])
    ).values(),
  ];
};

/* =========================================================
   RESOURCE INFORMATION
========================================================= */

const getResourceTitle = (resource = {}) =>
  clean(
    firstValue(
      resource.title,
      resource.name,
      resource.fileName,
      resource.file_name,
      resource.originalName,
      resource.original_name,
      resource.originalFilename,
      resource.original_filename,
      resource.presentationTitle,
      resource.presentation_title,
      resource.topic
    )
  ) || "Untitled material";

const getResourceDescription = (resource = {}) =>
  clean(
    firstValue(
      resource.description,
      resource.content,
      resource.instructions
    )
  );

/* =========================================================
   RESOURCE TYPE DETECTION
========================================================= */

const getResourceType = (resource = {}) => {
  const type = normalizeText(
    firstValue(
      resource.resourceType,
      resource.resource_type,
      resource.materialType,
      resource.material_type,
      resource.category,
      resource.type,
      resource.gameType,
      resource.game_type,
      resource.activityType,
      resource.activity_type,
      resource.mode
    )
  ).replace(/\s+/g, "_");

  const filename = clean(
    firstValue(
      resource.fileName,
      resource.file_name,
      resource.originalName,
      resource.original_name,
      resource.originalFilename,
      resource.original_filename,
      resource.filename,
      resource.file,
      resource.title,
      resource.name,
      resource.path,
      resource.filePath,
      resource.file_path,
      resource.fileUrl,
      resource.file_url,
      resource.downloadUrl,
      resource.download_url
    )
  ).toLowerCase();

  const mime = clean(
    firstValue(
      resource.mimeType,
      resource.mime_type,
      resource.fileType,
      resource.file_type,
      resource.mimetype,
      resource.mime
    )
  ).toLowerCase();

  const presentationId = firstValue(
    resource.presentation_id,
    resource.presentationId
  );

  if (
    presentationId ||
    resource.is_slide_presentation
  ) {
    return "slides";
  }

  if (
    /\.(ppt|pptx|pptm|pps|ppsx)(?:[?#].*)?$/i.test(filename) ||
    mime.includes("powerpoint") ||
    mime.includes("presentation")
  ) {
    return "slides";
  }

  if (
    /\.pdf(?:[?#].*)?$/i.test(filename) ||
    mime.includes("application/pdf") ||
    mime.includes("/pdf") ||
    mime === "pdf" ||
    ["pdf", "portable_document"].includes(type)
  ) {
    return "pdf";
  }

  if (
    /\.(mp4|mov|webm|m4v|avi|mkv)(?:[?#].*)?$/i.test(filename) ||
    mime.startsWith("video/") ||
    ["video", "videos", "movie"].includes(type)
  ) {
    return "videos";
  }

  if (
    /\.(png|jpe?g|webp|gif|svg)(?:[?#].*)?$/i.test(filename) ||
    mime.startsWith("image/")
  ) {
    return "documents";
  }

  if (
    ["game", "games", "game_question", "game_questions",
      "game_activity", "game_activities", "multiplayer_game",
      "solo_game"].includes(type)
  ) {
    return "games";
  }

  if (
    ["study_note", "study_notes", "note", "notes"].includes(type)
  ) {
    return "study_notes";
  }

  if (
    ["question", "questions", "quiz", "quizzes",
      "question_bank"].includes(type)
  ) {
    return "questions";
  }

  if (
    ["challenge", "challenges"].includes(type)
  ) {
    return "challenges";
  }

  if (
    ["assignment", "assignments", "homework"].includes(type)
  ) {
    return "assignments";
  }

  if (
    ["link", "links", "url", "website"].includes(type)
  ) {
    return "links";
  }

  if (
    ["slide", "slides", "presentation",
      "presentations", "ppt", "pptx"].includes(type)
  ) {
    return "slides";
  }

  if (
    /\.(doc|docx|rtf|odt|xls|xlsx|csv|txt)(?:[?#].*)?$/i.test(filename) ||
    mime.includes("word") ||
    mime.includes("officedocument") ||
    mime.includes("spreadsheet") ||
    mime.includes("text/plain") ||
    ["document", "documents", "doc", "docx", "word"].includes(type)
  ) {
    return "documents";
  }

  if (RESOURCE_TYPES.some((item) => item.id === type)) {
    return type;
  }

  return "documents";
};

/* =========================================================
   FILE URL DETECTION
========================================================= */

const resolveUrl = (value) => {
  const url = clean(value);

  if (!url) return "";

  if (/^(https?:|blob:|data:)/i.test(url)) {
    return url;
  }

  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};

const getResourceFileUrl = (resource = {}) =>
  resolveUrl(
    firstValue(
      resource.fileUrl,
      resource.file_url,
      resource.downloadUrl,
      resource.download_url,
      resource.storageUrl,
      resource.storage_url,
      resource.filePath,
      resource.file_path,
      resource.storagePath,
      resource.storage_path,
      resource.file?.url,
      resource.file?.path,
      resource.path,
      resource.url
    )
  );

const getResourceExternalUrl = (resource = {}) =>
  clean(
    firstValue(
      resource.externalUrl,
      resource.external_url,
      resource.link,
      resource.website
    )
  );

const getResourceIdentity = (resource = {}) =>
  [
    resource.id,
    resource.presentation_id,
    resource.presentationId,
    resource.lesson_id,
    normalizeSubject(resource.subject),
    normalizeText(resource.topic),
    getResourceType(resource),
    getResourceTitle(resource).toLowerCase(),
    getResourceFileUrl(resource),
  ].join("|");

/* =========================================================
   NORMALIZE RESOURCE
========================================================= */

const normalizeResource = (resource = {}, lesson = {}) => {
  const type = getResourceType(resource);

  const presentationId = clean(
    firstValue(
      resource.presentationId,
      resource.presentation_id,
      resource.is_slide_presentation ? resource.id : ""
    )
  );

  const lessonId = clean(
    firstValue(
      resource.lesson_id,
      resource.lessonId,
      lesson.id
    )
  );

  const fileUrl = getResourceFileUrl(resource);

  const filename = clean(
    firstValue(
      resource.fileName,
      resource.file_name,
      resource.originalName,
      resource.original_name,
      resource.originalFilename,
      resource.original_filename,
      resource.filename,
      resource.file
    )
  );

  return {
    ...resource,
    id: resource.id,
    title: getResourceTitle(resource),
    name: getResourceTitle(resource),
    fileName: filename,
    file_name: filename,
    resourceType: type,
    resource_type: type,
    category: type,

    mimeType: firstValue(
      resource.mimeType,
      resource.mime_type,
      resource.fileType,
      resource.file_type
    ),

    subject: clean(
      firstValue(resource.subject, lesson.subject)
    ),

    topic: clean(
      firstValue(
        resource.topic,
        resource.lessonTitle,
        resource.lesson_title,
        lesson.topic,
        lesson.title,
        lesson.name
      )
    ),

    class_name: clean(
      firstValue(
        resource.class_name,
        resource.className,
        lesson.class_name,
        lesson.className,
        lesson.grade
      )
    ),

    grade: clean(
      firstValue(
        resource.grade,
        lesson.grade,
        lesson.class_name
      )
    ),

    lesson_id: lessonId,
    lessonId,

    presentation_id: presentationId,
    presentationId,

    fileUrl,
    file_url: fileUrl,

    externalUrl: getResourceExternalUrl(resource),
    content: clean(resource.content),

    is_slide_presentation: Boolean(
      resource.is_slide_presentation || presentationId
    ),
  };
};

/* =========================================================
   API HELPERS
========================================================= */

const buildHeaders = (studentReference) => {
  const token = getStudentToken();

  const headers = {
    Accept: "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["x-academy-token"] = token;
    headers["x-student-token"] = token;
  }

  if (studentReference) {
    headers["x-student-reference"] = studentReference;
  }

  return headers;
};

const requestJson = async (url, studentReference, signal) => {
  const response = await fetch(url, {
    method: "GET",
    headers: buildHeaders(studentReference),
    credentials: "include",
    signal,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed (${response.status})`
    );
  }

  return data;
};

/* =========================================================
   RESPONSE EXTRACTION
========================================================= */

const extractLessons = (data) => {
  if (Array.isArray(data)) return data;

  const candidates = [
    data?.lessons,
    data?.data?.lessons,
    data?.data,
    data?.results,
    data?.rows,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }

  return [];
};

const extractLessonDetails = (data) =>
  data?.lesson ||
  data?.data?.lesson ||
  data?.data ||
  data ||
  {};

const extractResourcesFromLesson = (lesson = {}) => {
  const resources = [];
  const visited = new Set();

  const collectionKeys = [
    "resources",
    "materials",
    "slides",
    "presentations",
    "slidePresentations",
    "slide_presentations",
    "lessonResources",
    "lesson_resources",
    "uploadedMaterials",
    "uploaded_materials",
    "documents",
    "files",
  ];

  const visit = (object, depth = 0) => {
    if (
      !object ||
      typeof object !== "object" ||
      depth > 4 ||
      visited.has(object)
    ) {
      return;
    }

    visited.add(object);

    if (Array.isArray(object)) {
      object.forEach((item) => visit(item, depth + 1));
      return;
    }

    collectionKeys.forEach((key) => {
      const collection = object[key];

      if (Array.isArray(collection)) {
        collection.forEach((resource) => {
          if (!resource || typeof resource !== "object") return;

          resources.push(normalizeResource(resource, lesson));
        });
      } else if (
        collection &&
        typeof collection === "object"
      ) {
        if (
          collection.id !== undefined ||
          collection.file_url ||
          collection.fileUrl ||
          collection.path
        ) {
          resources.push(normalizeResource(collection, lesson));
        } else {
          visit(collection, depth + 1);
        }
      } else if (typeof collection === "string") {
        const parsed = safeParse(collection);

        if (Array.isArray(parsed)) {
          parsed.forEach((resource) => {
            if (resource && typeof resource === "object") {
              resources.push(normalizeResource(resource, lesson));
            }
          });
        }
      }
    });

    if (object.data && typeof object.data === "object") {
      visit(object.data, depth + 1);
    }

    if (object.lesson && typeof object.lesson === "object") {
      visit(object.lesson, depth + 1);
    }
  };

  visit(lesson);

  return [
    ...new Map(
      resources.map((resource) => [
        getResourceIdentity(resource),
        resource,
      ])
    ).values(),
  ];
};

/* =========================================================
   COVER DESIGNS
========================================================= */

const COVER_DESIGNS = [
  {
    background: "#15365B",
    accent: "#39C6D8",
    light: "#DCEEFF",
    label: "LEARN & DISCOVER",
    symbol: "book",
  },
  {
    background: "#33245F",
    accent: "#B89BFF",
    light: "#F0E8FF",
    label: "KNOWLEDGE HUB",
    symbol: "layers",
  },
  {
    background: "#075B57",
    accent: "#66E2B9",
    light: "#D9FFF0",
    label: "STUDY MATERIAL",
    symbol: "notes",
  },
  {
    background: "#783B32",
    accent: "#FFC28C",
    light: "#FFF0DD",
    label: "EXPLORE IDEAS",
    symbol: "bulb",
  },
  {
    background: "#253D75",
    accent: "#83B8FF",
    light: "#E4F1FF",
    label: "ACADEMIC SERIES",
    symbol: "grid",
  },
  {
    background: "#57416D",
    accent: "#F0B7DB",
    light: "#FFEAF7",
    label: "YOUR LEARNING SPACE",
    symbol: "spark",
  },
];

const getCoverIndex = (resource) => {
  const identity = [
    resource?.id,
    resource?.title,
    resource?.fileName,
    resource?.file_name,
    resource?.topic,
  ].join("-");

  let hash = 0;

  for (let i = 0; i < identity.length; i++) {
    hash = (hash * 31 + identity.charCodeAt(i)) >>> 0;
  }

  return hash % COVER_DESIGNS.length;
};

function ResourceArtwork({ resource }) {
  const design = COVER_DESIGNS[getCoverIndex(resource)];

  const actualImage = firstValue(
    resource?.thumbnailUrl,
    resource?.thumbnail_url,
    resource?.coverImage,
    resource?.cover_image,
    resource?.imageUrl,
    resource?.image_url,
    resource?.previewImage,
    resource?.preview_image
  );

  const imageUrl = actualImage ? resolveUrl(actualImage) : "";

  if (imageUrl) {
    return (
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={imageUrl}
          alt={getResourceTitle(resource)}
          className="h-full w-full object-cover"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      </div>
    );
  }

  const gradientId = `cover-gradient-${getCoverIndex(resource)}`;

  return (
    <div className="h-48 w-full overflow-hidden">
      <svg
        viewBox="0 0 600 300"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={`${getResourceTitle(resource)} cover`}
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1="0"
            x2="1"
            y2="1"
          >
            <stop offset="0%" stopColor={design.background} />
            <stop offset="100%" stopColor="#101D36" />
          </linearGradient>
        </defs>

        <rect width="600" height="300" fill={`url(#${gradientId})`} />

        <circle cx="510" cy="35" r="145" fill={design.accent} opacity=".12" />
        <circle cx="550" cy="270" r="120" fill={design.accent} opacity=".13" />
        <circle cx="30" cy="280" r="100" fill={design.light} opacity=".07" />

        {design.symbol === "book" && (
          <g
            transform="translate(385 65)"
            fill="none"
            stroke={design.accent}
            strokeWidth="9"
            strokeLinejoin="round"
          >
            <path d="M0 20 Q55 0 105 25 V165 Q55 140 0 160Z" />
            <path d="M105 25 Q155 0 210 20 V160 Q155 140 105 165Z" />
            <path d="M105 25 V165" />
            <path d="M25 55 L75 48 M25 85 L75 78 M135 55 L185 48 M135 85 L185 78" strokeWidth="5" />
          </g>
        )}

        {design.symbol === "layers" && (
          <g
            transform="translate(390 65)"
            fill="none"
            stroke={design.accent}
            strokeWidth="9"
            strokeLinejoin="round"
          >
            <path d="M105 0 L210 60 L105 120 L0 60Z" />
            <path d="M15 100 L105 155 L195 100" />
            <path d="M15 140 L105 195 L195 140" />
          </g>
        )}

        {design.symbol === "notes" && (
          <g
            transform="translate(420 45)"
            fill="none"
            stroke={design.accent}
            strokeWidth="9"
            strokeLinecap="round"
          >
            <rect x="0" y="0" width="145" height="190" rx="16" />
            <path d="M30 55 H115 M30 90 H115 M30 125 H95 M30 160 H105" />
          </g>
        )}

        {design.symbol === "bulb" && (
          <g
            transform="translate(425 40)"
            fill="none"
            stroke={design.accent}
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M100 20 A75 75 0 0 0 45 150 Q55 170 55 190 H145 Q145 170 155 150 A75 75 0 0 0 100 20Z" />
            <path d="M65 190 H135 M70 215 H130 M100 -5 V-25 M10 45 L-10 30 M190 45 L210 30" />
          </g>
        )}

        {design.symbol === "grid" && (
          <g
            transform="translate(405 55)"
            fill="none"
            stroke={design.accent}
            strokeWidth="9"
          >
            <rect x="0" y="0" width="80" height="80" rx="12" />
            <rect x="105" y="0" width="80" height="80" rx="12" />
            <rect x="0" y="105" width="80" height="80" rx="12" />
            <rect x="105" y="105" width="80" height="80" rx="12" />
          </g>
        )}

        {design.symbol === "spark" && (
          <g
            transform="translate(425 40)"
            fill="none"
            stroke={design.accent}
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M100 0 L125 75 L200 100 L125 125 L100 200 L75 125 L0 100 L75 75Z" />
            <path d="M200 0 V35 M185 17 H215 M0 195 V225 M-15 210 H15" />
          </g>
        )}

        <text
          x="40"
          y="65"
          fill={design.light}
          fontSize="15"
          fontWeight="700"
          letterSpacing="3"
        >
          {design.label}
        </text>

        <text
          x="40"
          y="145"
          fill="white"
          fontSize="34"
          fontWeight="800"
        >
          {getResourceTitle(resource).length > 24
            ? `${getResourceTitle(resource).slice(0, 22)}...`
            : getResourceTitle(resource)}
        </text>

        <rect x="40" y="175" width="65" height="5" rx="3" fill={design.accent} />

        <text
          x="40"
          y="225"
          fill={design.light}
          fontSize="15"
          opacity=".85"
        >
          SCHOLIQEN LEARNING MATERIALS
        </text>
      </svg>
    </div>
  );
}

/* =========================================================
   PAGE HEADER
========================================================= */

function PageHeader({
  selectedSubject,
  selectedTopic,
  onBack,
  backLabel,
}) {
  const heading = selectedTopic
    ? selectedTopic
    : selectedSubject
      ? selectedSubject
      : "Your learning subjects";

  const description = selectedTopic
    ? `Explore the learning materials your tutor has provided for ${selectedTopic}.`
    : selectedSubject
      ? `Choose a topic in ${selectedSubject} to open its learning workspace.`
      : "Choose one of your registered subjects to access your learning topics and materials.";

  return (
    <div className="w-full space-y-5">
      {selectedSubject && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
          <ArrowLeft size={17} />
          {backLabel}
        </button>
      )}

      <div className="relative w-full overflow-hidden rounded-[28px] bg-[#102e55] px-6 py-8 text-white shadow-xl sm:px-9 sm:py-10 lg:px-12">
        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-blue-400/20 blur-3xl" />
        <div className="absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />

        <div className="relative z-10 max-w-4xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-blue-100">
            <Sparkles size={14} />
            STUDENT LEARNING SPACE
          </div>

          <h1 className="break-words text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
            {heading}
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
            {description}
          </p>
        </div>

        <div className="absolute bottom-5 right-7 hidden opacity-20 sm:block">
          <GraduationCap size={100} strokeWidth={1} />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
        <Icon size={21} />
      </div>

      <div className="min-w-0">
        <p className="text-xl font-extrabold text-slate-900">
          {value}
        </p>

        <p className="truncate text-xs font-medium text-slate-500">
          {label}
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   SUBJECT CARD
========================================================= */

function SubjectCard({
  subject,
  topicCount,
  materialCount,
  index,
  onClick,
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.3) }}
      onClick={onClick}
      className="group flex min-h-[190px] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl sm:p-6"
    >
      <div className="flex w-full items-start justify-between gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-cyan-500 text-white shadow-lg shadow-blue-900/15">
          <BookOpen size={23} />
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
          Registered
        </span>
      </div>

      <div className="mt-5 flex w-full min-w-0 items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-extrabold text-slate-900 transition group-hover:text-blue-700">
            {subject}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {topicCount} {topicCount === 1 ? "topic" : "topics"}
          </p>

          <p className="mt-1 text-xs font-medium text-slate-400">
            {materialCount} learning materials
          </p>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition group-hover:bg-blue-700 group-hover:text-white">
          <ArrowRight size={17} />
        </div>
      </div>
    </motion.button>
  );
}

/* =========================================================
   TOPIC CARD
========================================================= */

function TopicCard({ topic, index, onClick }) {
  const count = topic.resources.length;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.035, 0.25) }}
      onClick={onClick}
      className="group flex min-h-[170px] w-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#15365B] to-[#2389B8] text-white shadow-md">
          <BookMarked size={22} />
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-blue-700">
          TOPIC
        </span>
      </div>

      <div className="mt-5 flex min-w-0 items-end justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words text-lg font-extrabold text-slate-900 transition group-hover:text-blue-700">
            {topic.title}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            {count} {count === 1 ? "material" : "materials"} available
          </p>
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition group-hover:bg-blue-700 group-hover:text-white">
          <ChevronRight size={18} />
        </div>
      </div>
    </motion.button>
  );
}

/* =========================================================
   RESOURCE CARD
========================================================= */

function ResourceCard({ resource, index, onOpen }) {
  const type = getResourceType(resource);

  const config =
    RESOURCE_TYPES.find((item) => item.id === type) ||
    RESOURCE_TYPES[0];

  const Icon = config.icon;

  const slideCount = Array.isArray(resource.slides)
    ? resource.slides.length
    : Number(resource.slide_count || resource.slideCount || 0);

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.035, 0.25) }}
      onClick={() => onOpen(resource)}
      className="group w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
    >
      <div className="relative">
        <ResourceArtwork resource={resource} />

        <div className="absolute bottom-3 left-3">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#102b4e]/90 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
            <Icon size={14} />
            {config.label}
          </span>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <h3 className="break-words text-xl font-extrabold tracking-tight text-slate-900 transition group-hover:text-blue-700">
          {resource.topic || getResourceTitle(resource)}
        </h3>

        <p className="mt-1 text-sm font-semibold text-slate-600">
          {config.label}
        </p>

        <p className="mt-2 line-clamp-1 text-xs text-slate-500">
          {resource.subject || "Learning material"}
          {slideCount > 0 ? ` · ${slideCount} slides` : ""}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
            Published
          </span>

          <span className="flex items-center gap-1 text-xs font-bold text-blue-700 transition group-hover:gap-2">
            Open material
            <ChevronRight size={16} />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({
  title,
  description,
  onRetry,
}) {
  return (
    <div className="flex w-full flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        <FolderOpen size={30} />
      </div>

      <h3 className="mt-5 text-lg font-extrabold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      )}
    </div>
  );
}

/* =========================================================
   RESOURCE PREVIEW
========================================================= */

function ResourcePreview({ resource, onClose }) {
  if (!resource) return null;

  const type = getResourceType(resource);
  const fileUrl = getResourceFileUrl(resource);
  const externalUrl = getResourceExternalUrl(resource);
  const content = getResourceDescription(resource);

  const isPdf = type === "pdf";
  const isVideo = type === "videos";

  const isImage =
    /\.(png|jpe?g|webp|gif|svg)(?:[?#].*)?$/i.test(fileUrl);

  const isWordDocument =
    /\.(doc|docx)$/i.test(
      clean(resource.fileName || resource.file_name || fileUrl)
    );

  const officeViewerUrl =
    isWordDocument && fileUrl.startsWith("https://")
      ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`
      : "";

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#071426]/80 p-3 backdrop-blur-sm sm:p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 25, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.98 }}
          className="my-auto flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-7">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                {type.replace(/_/g, " ")}
              </p>

              <h2 className="mt-1 truncate text-base font-extrabold text-slate-900 sm:text-lg">
                {getResourceTitle(resource)}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-red-50 hover:text-red-600"
              aria-label="Close preview"
            >
              <X size={20} />
            </button>
          </div>

          <div className="min-h-[300px] flex-1 overflow-auto bg-slate-50">
            {isPdf && fileUrl ? (
              <iframe
                src={fileUrl}
                title={getResourceTitle(resource)}
                className="h-[72vh] w-full border-0"
              />
            ) : isVideo && fileUrl ? (
              <div className="flex min-h-[350px] items-center justify-center bg-black p-3">
                <video
                  src={fileUrl}
                  controls
                  className="max-h-[72vh] w-full"
                />
              </div>
            ) : isImage && fileUrl ? (
              <div className="flex min-h-[350px] items-center justify-center p-5">
                <img
                  src={fileUrl}
                  alt={getResourceTitle(resource)}
                  className="max-h-[70vh] max-w-full rounded-xl object-contain"
                />
              </div>
            ) : officeViewerUrl ? (
              <iframe
                src={officeViewerUrl}
                title={getResourceTitle(resource)}
                className="h-[72vh] w-full border-0 bg-white"
              />
            ) : content ? (
              <div className="mx-auto max-w-4xl whitespace-pre-wrap px-5 py-8 text-sm leading-8 text-slate-700 sm:px-9">
                {content}
              </div>
            ) : (
              <div className="flex min-h-[350px] flex-col items-center justify-center px-5 text-center">
                <FileText size={42} className="text-slate-300" />

                <h3 className="mt-4 font-bold text-slate-800">
                  Document ready to open
                </h3>

                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  This file is uploaded, but your browser cannot preview this file type directly. Use the button below to open or download it.
                </p>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
            <span className="text-xs font-medium text-slate-500">
              Scholiqen Learning Materials
            </span>

            {fileUrl ? (
              <a
                href={fileUrl}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                <Download size={16} />
                Open / Download
              </a>
            ) : externalUrl ? (
              <a
                href={externalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800"
              >
                <ExternalLink size={16} />
                Open resource
              </a>
            ) : null}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* =========================================================
   TOPIC GROUPING
========================================================= */

const buildTopics = (lessons, materials, selectedSubject) => {
  const subjectKey = normalizeSubject(selectedSubject);

  const subjectLessons = lessons.filter(
    (lesson) =>
      normalizeSubject(lesson.subject) === subjectKey
  );

  const subjectResources = materials.filter(
    (resource) =>
      normalizeSubject(resource.subject) === subjectKey
  );

  const topicMap = new Map();

  const ensureTopic = (title, lesson = {}) => {
    const topicTitle = clean(title) || "General learning";
    const key = normalizeText(topicTitle);

    if (!topicMap.has(key)) {
      topicMap.set(key, {
        key,
        title: topicTitle,
        subject: selectedSubject,
        lessons: [],
        lessonIds: [],
        resources: [],
      });
    }

    const topic = topicMap.get(key);

    if (lesson.id !== undefined && lesson.id !== null) {
      const lessonId = String(lesson.id);

      if (!topic.lessonIds.includes(lessonId)) {
        topic.lessonIds.push(lessonId);
        topic.lessons.push(lesson);
      }
    }

    return topic;
  };

  subjectLessons.forEach((lesson) => {
    ensureTopic(
      firstValue(lesson.topic, lesson.title, lesson.name),
      lesson
    );
  });

  subjectResources.forEach((resource) => {
    const topic = ensureTopic(
      firstValue(
        resource.topic,
        resource.lessonTitle,
        resource.lesson_title
      )
    );

    const identity = getResourceIdentity(resource);

    if (
      !topic.resources.some(
        (item) => getResourceIdentity(item) === identity
      )
    ) {
      topic.resources.push(resource);
    }
  });

  subjectResources.forEach((resource) => {
    const lessonId = clean(
      resource.lesson_id || resource.lessonId
    );

    if (!lessonId) return;

    const matchingLesson = subjectLessons.find(
      (lesson) => String(lesson.id) === lessonId
    );

    if (!matchingLesson) return;

    const targetTopic = ensureTopic(
      firstValue(
        matchingLesson.topic,
        matchingLesson.title,
        matchingLesson.name
      ),
      matchingLesson
    );

    const identity = getResourceIdentity(resource);

    if (
      !targetTopic.resources.some(
        (item) => getResourceIdentity(item) === identity
      )
    ) {
      targetTopic.resources.push(resource);
    }
  });

  return [...topicMap.values()].sort((a, b) =>
    a.title.localeCompare(b.title)
  );
};

/* =========================================================
   MAIN STUDENT LESSONS COMPONENT
========================================================= */

export default function StudentLessons() {
  const navigate = useNavigate();

  /* -------------------------------------------------------
     STATE
  ------------------------------------------------------- */

  const [student, setStudent] = useState(() =>
    getStudentFromStorage()
  );

  const [lessons, setLessons] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [publishedChallenges, setPublishedChallenges] = useState([]);

  const [registeredSubjects, setRegisteredSubjects] = useState([]);

  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedTopic, setSelectedTopic] = useState(null);

  const [selectedType, setSelectedType] = useState("all");
  const [search, setSearch] = useState("");

  const [previewResource, setPreviewResource] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detailWarning, setDetailWarning] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  /* -------------------------------------------------------
     STUDENT DETAILS
  ------------------------------------------------------- */

  const studentReference = useMemo(
    () => getStudentReference(student),
    [student]
  );

  const studentClass = useMemo(
    () => getStudentClass(student),
    [student]
  );

  /* -------------------------------------------------------
     LOAD STUDENT PROFILE
  ------------------------------------------------------- */

  useEffect(() => {
    const storedStudent = getStudentFromStorage();

    if (storedStudent && Object.keys(storedStudent).length) {
      setStudent(storedStudent);
    }
  }, []);

  /* -------------------------------------------------------
     LOAD LESSONS AND MATERIALS
  ------------------------------------------------------- */

  useEffect(() => {
    const controller = new AbortController();

    const loadLearningContent = async () => {
      setLoading(true);
      setError("");
      setDetailWarning("");

      try {
        const query = new URLSearchParams();

        if (studentClass) {
          query.set("class", studentClass);
        }

        if (studentReference) {
          query.set("studentReference", studentReference);
        }

        const lessonsUrl =
          `${API_BASE}/student/lessons` +
          (query.toString() ? `?${query.toString()}` : "");

        const lessonsResponse = await requestJson(
          lessonsUrl,
          studentReference,
          controller.signal
        );

        const lessonList = extractLessons(lessonsResponse);

        const publishedLessons = lessonList.filter((lesson) => {
          const status = normalizeText(
            firstValue(
              lesson.status,
              lesson.publication_status,
              lesson.publicationStatus
            )
          );

          return (
            !status ||
            ["published", "active", "approved"].includes(status)
          );
        });

        setLessons(publishedLessons);

        const initialResources = [];

        publishedLessons.forEach((lesson) => {
          initialResources.push(
            ...extractResourcesFromLesson(lesson)
          );
        });

        const detailResults = await Promise.allSettled(
          publishedLessons
            .filter((lesson) => lesson.id !== undefined && lesson.id !== null)
            .map(async (lesson) => {
              const detailQuery = new URLSearchParams();

              if (studentReference) {
                detailQuery.set(
                  "studentReference",
                  studentReference
                );
              }

              const detailUrl =
                `${API_BASE}/student/lessons/${encodeURIComponent(
                  lesson.id
                )}` +
                (detailQuery.toString()
                  ? `?${detailQuery.toString()}`
                  : "");

              const detailResponse = await requestJson(
                detailUrl,
                studentReference,
                controller.signal
              );

              const detailedLesson =
                extractLessonDetails(detailResponse);

              return {
                lesson,
                detailedLesson,
                resources: extractResourcesFromLesson(
                  detailedLesson
                ),
              };
            })
        );

        let failedDetails = 0;

        const allResources = [...initialResources];

        detailResults.forEach((result) => {
          if (result.status === "fulfilled") {
            const { resources } = result.value;
            allResources.push(...resources);
          } else {
            if (result.reason?.name !== "AbortError") {
              failedDetails += 1;
            }
          }
        });

        const uniqueResources = [
          ...new Map(
            allResources.map((resource) => [
              getResourceIdentity(resource),
              resource,
            ])
          ).values(),
        ];

        const classFilteredResources = uniqueResources.filter(
          (resource) => {
            if (!studentClass) return true;

            const resourceClass = clean(
              firstValue(
                resource.class_name,
                resource.className,
                resource.grade
              )
            );

            if (!resourceClass) return true;

            return (
              normalizeClass(resourceClass) ===
              normalizeClass(studentClass)
            );
          }
        );

        setMaterials(classFilteredResources);

        if (failedDetails > 0) {
          setDetailWarning(
            "Some lesson details could not be loaded. The available learning materials are still displayed."
          );
        }
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Student lessons loading error:", err);

        setError(
          err.message ||
          "Unable to load your learning materials."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadLearningContent();

    return () => controller.abort();
  }, [
    studentClass,
    studentReference,
    refreshKey,
  ]);

  /* -------------------------------------------------------
     LOAD PUBLISHED CHALLENGES
  ------------------------------------------------------- */

  useEffect(() => {
    const controller = new AbortController();

    const loadChallenges = async () => {
      try {
        const query = new URLSearchParams();

        if (studentReference) {
          query.set("studentReference", studentReference);
        }

        if (studentClass) {
          query.set("class", studentClass);
        }

        const url =
          `${API_BASE}/student/challenges` +
          (query.toString() ? `?${query.toString()}` : "");

        const response = await requestJson(
          url,
          studentReference,
          controller.signal
        );

        const candidates = [
          response?.challenges,
          response?.data?.challenges,
          response?.data,
          response?.results,
          response?.rows,
        ];

        let challengeList = [];

        for (const candidate of candidates) {
          if (Array.isArray(candidate)) {
            challengeList = candidate;
            break;
          }
        }

        const published = challengeList.filter((challenge) => {
          const status = normalizeText(
            firstValue(
              challenge.status,
              challenge.publication_status,
              challenge.publicationStatus
            )
          );

          return (
            !status ||
            ["published", "active", "live"].includes(status)
          );
        });

        setPublishedChallenges(published);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error(
            "Student challenges loading error:",
            err
          );
        }

        setPublishedChallenges([]);
      }
    };

    loadChallenges();

    return () => controller.abort();
  }, [
    studentClass,
    studentReference,
    refreshKey,
  ]);

  /* -------------------------------------------------------
     REGISTERED SUBJECTS
  ------------------------------------------------------- */

  const subjectNames = useMemo(() => {
    const fromStudent = extractSubjectNames(student);

    const fromLessons = lessons
      .map((lesson) => clean(lesson.subject))
      .filter(Boolean);

    const fromMaterials = materials
      .map((resource) => clean(resource.subject))
      .filter(Boolean);

    const combined = [
      ...fromStudent,
      ...fromLessons,
      ...fromMaterials,
    ];

    return [
      ...new Map(
        combined.map((subject) => [
          normalizeSubject(subject),
          subject,
        ])
      ).values(),
    ];
  }, [student, lessons, materials]);

  useEffect(() => {
    setRegisteredSubjects(subjectNames);
  }, [subjectNames]);

  /* -------------------------------------------------------
     SUBJECT TOPICS
  ------------------------------------------------------- */

  const topics = useMemo(() => {
    if (!selectedSubject) return [];

    return buildTopics(
      lessons,
      materials,
      selectedSubject
    );
  }, [
    lessons,
    materials,
    selectedSubject,
  ]);

  /* -------------------------------------------------------
     CURRENT TOPIC MATERIALS
  ------------------------------------------------------- */

  const selectedTopicMaterials = useMemo(() => {
    if (!selectedTopic) return [];

    return selectedTopic.resources.filter((resource) => {
      const matchesType =
        selectedType === "all" ||
        getResourceType(resource) === selectedType;

      const searchValue = normalizeMatch(search);

      const matchesSearch =
        !searchValue ||
        normalizeMatch(getResourceTitle(resource)).includes(
          searchValue
        ) ||
        normalizeMatch(resource.description).includes(
          searchValue
        ) ||
        normalizeMatch(resource.topic).includes(
          searchValue
        );

      return matchesType && matchesSearch;
    });
  }, [
    selectedTopic,
    selectedType,
    search,
  ]);

  /* -------------------------------------------------------
     RESOURCE COUNTS
  ------------------------------------------------------- */

  const topicTypeCounts = useMemo(() => {
    const counts = {};

    RESOURCE_TYPES.forEach((item) => {
      counts[item.id] = 0;
    });

    if (!selectedTopic) return counts;

    selectedTopic.resources.forEach((resource) => {
      const type = getResourceType(resource);

      counts[type] = (counts[type] || 0) + 1;
    });

    counts.all = selectedTopic.resources.length;

    return counts;
  }, [selectedTopic]);

  /* -------------------------------------------------------
     CHALLENGE COUNT FOR SELECTED TOPIC
  ------------------------------------------------------- */

  const selectedTopicChallengeCount = useMemo(() => {
    if (!selectedSubject || !selectedTopic) return 0;

    const selectedSubjectKey = normalizeMatch(
      selectedSubject
    );

    const selectedTopicKey = normalizeMatch(
      selectedTopic.title
    );

    return publishedChallenges.filter((challenge) => {
      const challengeSubject = normalizeMatch(
        firstValue(
          challenge.subject,
          challenge.subject_name,
          challenge.subjectName
        )
      );

      const challengeTopic = normalizeMatch(
        firstValue(
          challenge.topic,
          challenge.topic_name,
          challenge.topicName,
          challenge.lesson_title,
          challenge.lessonTitle
        )
      );

      const subjectMatches =
        !challengeSubject ||
        challengeSubject === selectedSubjectKey;

      const topicMatches =
        !challengeTopic ||
        challengeTopic === selectedTopicKey;

      return subjectMatches && topicMatches;
    }).length;
  }, [
    publishedChallenges,
    selectedSubject,
    selectedTopic,
  ]);

  /* -------------------------------------------------------
     SUBJECT STATISTICS
  ------------------------------------------------------- */

  const getSubjectTopicCount = useCallback(
    (subject) => {
      return buildTopics(
        lessons,
        materials,
        subject
      ).length;
    },
    [lessons, materials]
  );

  const getSubjectMaterialCount = useCallback(
    (subject) => {
      return materials.filter(
        (resource) =>
          normalizeSubject(resource.subject) ===
          normalizeSubject(subject)
      ).length;
    },
    [materials]
  );

  const totalTopicCount = useMemo(
    () =>
      registeredSubjects.reduce(
        (total, subject) =>
          total + getSubjectTopicCount(subject),
        0
      ),
    [
      registeredSubjects,
      getSubjectTopicCount,
    ]
  );

  /* -------------------------------------------------------
     NAVIGATION
  ------------------------------------------------------- */

  const openSubject = useCallback((subject) => {
    setSelectedSubject(subject);
    setSelectedTopic(null);
    setSelectedType("all");
    setSearch("");
  }, []);

  const openTopic = useCallback((topic) => {
    setSelectedTopic(topic);
    setSelectedType("all");
    setSearch("");
  }, []);

  const goBack = useCallback(() => {
    if (selectedTopic) {
      setSelectedTopic(null);
      setSelectedType("all");
      setSearch("");
      return;
    }

    if (selectedSubject) {
      setSelectedSubject("");
      setSelectedTopic(null);
      setSelectedType("all");
      setSearch("");
    }
  }, [
    selectedSubject,
    selectedTopic,
  ]);

  /* -------------------------------------------------------
     OPEN TOPIC CHALLENGES
  ------------------------------------------------------- */

  const openTopicChallenges = useCallback(() => {
    if (!selectedSubject || !selectedTopic) return;

    const query = new URLSearchParams();

    query.set("subject", selectedSubject);
    query.set("topic", selectedTopic.title);

    navigate(
      `/academy/student/challenges?${query.toString()}`
    );
  }, [
    navigate,
    selectedSubject,
    selectedTopic,
  ]);

  /* -------------------------------------------------------
     OPEN TOPIC GAMES
  ------------------------------------------------------- */

  const openTopicGames = useCallback(() => {
    if (!selectedSubject || !selectedTopic) return;

    const query = new URLSearchParams();

    query.set("subject", selectedSubject);
    query.set("topic", selectedTopic.title);

    navigate(
      `/academy/student/games?${query.toString()}`
    );
  }, [
    navigate,
    selectedSubject,
    selectedTopic,
  ]);

  /* -------------------------------------------------------
     OPEN RESOURCE
  ------------------------------------------------------- */

  const openResource = useCallback(
    (resource) => {
      if (!resource) return;

      const type = getResourceType(resource);

      const id = clean(resource.id);

      const presentationId = clean(
        firstValue(
          resource.presentation_id,
          resource.presentationId,
          resource.is_slide_presentation ? resource.id : ""
        )
      );

      if (
        type === "slides" &&
        presentationId
      ) {
        navigate(
          `/academy/student/slides/${encodeURIComponent(
            presentationId
          )}`
        );

        return;
      }

      if (
        type === "slides" &&
        id
      ) {
        navigate(
          `/academy/student/slides/resource-${encodeURIComponent(
            id
          )}`
        );

        return;
      }

      if (type === "pdf" && id) {
        navigate(
          `/academy/student/pdf/${encodeURIComponent(
            id
          )}?source=lesson`
        );

        return;
      }

      const externalUrl = getResourceExternalUrl(resource);

      if (externalUrl) {
        window.open(
          externalUrl,
          "_blank",
          "noopener,noreferrer"
        );

        return;
      }

      setPreviewResource(resource);
    },
    [navigate]
  );

  /* -------------------------------------------------------
     REFRESH
  ------------------------------------------------------- */

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  /* -------------------------------------------------------
     LOADING SCREEN
  ------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-[65vh] w-full items-center justify-center bg-[#eef3f9] px-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-lg">
            <Loader2
              size={30}
              className="animate-spin"
            />
          </div>

          <h2 className="mt-5 text-lg font-extrabold text-slate-900">
            Loading your learning centre
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Getting your subjects, topics and learning materials ready.
          </p>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------
     ERROR SCREEN
  ------------------------------------------------------- */

  if (error && !lessons.length && !materials.length) {
    return (
      <div className="min-h-[65vh] bg-[#eef3f9] px-4 py-10 sm:px-7">
        <div className="mx-auto max-w-4xl">
          <PageHeader />

          <div className="mt-7 rounded-2xl border border-red-200 bg-white p-6">
            <div className="flex items-center gap-3 text-red-600">
              <X size={22} />

              <h2 className="font-extrabold">
                Unable to load learning materials
              </h2>
            </div>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              {error}
            </p>

            <button
              type="button"
              onClick={refresh}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800"
            >
              <RefreshCw size={16} />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <div className="min-h-screen w-full bg-[#eef3f9] px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto w-full max-w-[1500px] space-y-7">

        {/* -------------------------------------------------
            HEADER
        ------------------------------------------------- */}

        <PageHeader
          selectedSubject={selectedSubject}
          selectedTopic={selectedTopic?.title || ""}
          onBack={goBack}
          backLabel={
            selectedTopic
              ? "Back to topics"
              : "Back to subjects"
          }
        />

        {/* -------------------------------------------------
            NOTIFICATION
        ------------------------------------------------- */}

        {detailWarning && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {detailWarning}
          </div>
        )}

        {/* =================================================
            LEVEL 1: SUBJECTS
        ================================================= */}

        {!selectedSubject && (
          <div className="space-y-7">

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <StatCard
                icon={BookOpen}
                label="Registered subjects"
                value={registeredSubjects.length}
              />

              <StatCard
                icon={Layers3}
                label="Available topics"
                value={totalTopicCount}
              />

              <StatCard
                icon={FileText}
                label="Learning materials"
                value={materials.length}
              />
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  MY ACADEMICS
                </p>

                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                  My registered subjects
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Select a subject to explore its topics and learning resources.
                </p>
              </div>

              <button
                type="button"
                onClick={refresh}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-blue-200 hover:text-blue-700"
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {registeredSubjects.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {registeredSubjects.map((subject, index) => (
                  <SubjectCard
                    key={normalizeSubject(subject)}
                    subject={subject}
                    index={index}
                    topicCount={getSubjectTopicCount(subject)}
                    materialCount={getSubjectMaterialCount(subject)}
                    onClick={() => openSubject(subject)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No registered subjects found"
                description="Your registered subjects will appear here once they are available in your student account."
                onRetry={refresh}
              />
            )}
          </div>
        )}

        {/* =================================================
            LEVEL 2: TOPICS
        ================================================= */}

        {selectedSubject && !selectedTopic && (
          <div className="space-y-6">

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  SUBJECT TOPICS
                </p>

                <h2 className="mt-1 text-2xl font-extrabold text-slate-900">
                  {selectedSubject}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Select a topic to open its learning materials, games and challenges.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                <p className="text-xs text-slate-500">
                  Available topics
                </p>

                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {topics.length}
                </p>
              </div>
            </div>

            {topics.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {topics.map((topic, index) => (
                  <TopicCard
                    key={topic.key}
                    topic={topic}
                    index={index}
                    onClick={() => openTopic(topic)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No topics available yet"
                description={`Your tutor has not added any topics or learning materials for ${selectedSubject} yet.`}
                onRetry={refresh}
              />
            )}
          </div>
        )}

        {/* =================================================
            LEVEL 3: TOPIC WORKSPACE
        ================================================= */}

        {selectedSubject && selectedTopic && (
          <div className="space-y-6">

            {/* TOPIC INTRODUCTION */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                      {selectedSubject}
                    </span>

                    <ChevronRight
                      size={15}
                      className="text-slate-400"
                    />

                    <span className="text-xs font-semibold text-slate-500">
                      Topic workspace
                    </span>
                  </div>

                  <h2 className="mt-3 break-words text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {selectedTopic.title}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Access your tutor's materials, games and challenges for this topic.
                  </p>
                </div>

                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-cyan-500 text-white shadow-lg">
                  <BookOpen size={27} />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-extrabold text-slate-900">
                    {selectedTopic.resources.length}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Materials
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-extrabold text-slate-900">
                    {topicTypeCounts.slides || 0}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Slides
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-extrabold text-slate-900">
                    {topicTypeCounts.games || 0}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Games
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-extrabold text-slate-900">
                    {selectedTopicChallengeCount}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Challenges
                  </p>
                </div>
              </div>
            </div>

            {/* TOPIC NAVIGATION */}

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Topic learning centre
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  Choose what you want to access in this topic.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">

                {RESOURCE_TYPES.map((item) => {
                  const Icon = item.icon;

                  const isChallengeItem =
                    item.id === "challenges";

                  const isGameItem =
                    item.id === "games";

                  const isNavigationItem =
                    isChallengeItem || isGameItem;

                  const active =
                    !isNavigationItem &&
                    selectedType === item.id;

                  const count = item.id === "all"
                    ? selectedTopic.resources.length
                    : topicTypeCounts[item.id] || 0;

                  const displayCount = isChallengeItem
                    ? selectedTopicChallengeCount
                    : count;

                  const handleClick = () => {
                    if (isChallengeItem) {
                      openTopicChallenges();
                      return;
                    }

                    if (isGameItem) {
                      openTopicGames();
                      return;
                    }

                    setSelectedType(item.id);
                    setSearch("");
                  };

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={handleClick}
                      className={[
                        "group flex min-h-[105px] flex-col justify-between rounded-xl border p-3 text-left transition duration-200",
                        active
                          ? "border-blue-700 bg-blue-700 text-white shadow-lg shadow-blue-900/15"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50",
                        isNavigationItem
                          ? "hover:-translate-y-0.5"
                          : "",
                      ].join(" ")}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <div
                          className={[
                            "flex h-9 w-9 items-center justify-center rounded-xl",
                            active
                              ? "bg-white/15 text-white"
                              : "bg-white text-blue-700 shadow-sm",
                          ].join(" ")}
                        >
                          <Icon size={19} />
                        </div>

                        <span
                          className={[
                            "rounded-full px-2 py-1 text-[10px] font-extrabold",
                            active
                              ? "bg-white/15 text-white"
                              : "bg-white text-slate-600",
                          ].join(" ")}
                        >
                          {displayCount}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-1">
                        <span className="text-xs font-extrabold">
                          {item.label}
                        </span>

                        {isNavigationItem && (
                          <ChevronRight
                            size={15}
                            className="shrink-0"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MATERIAL SEARCH */}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  LEARNING MATERIALS
                </p>

                <h3 className="mt-1 text-xl font-extrabold text-slate-900">
                  {selectedType === "all"
                    ? "All topic materials"
                    : RESOURCE_TYPES.find(
                        (item) => item.id === selectedType
                      )?.label || "Topic materials"}
                </h3>
              </div>

              <div className="relative w-full sm:max-w-sm">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search topic materials..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {/* MATERIAL GRID */}

            {selectedTopicMaterials.length ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {selectedTopicMaterials.map((resource, index) => (
                  <ResourceCard
                    key={getResourceIdentity(resource)}
                    resource={resource}
                    index={index}
                    onOpen={openResource}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title={
                  search
                    ? "No matching materials found"
                    : selectedType === "all"
                      ? "No learning materials yet"
                      : `No ${selectedType.replace(/_/g, " ")} available`
                }
                description={
                  search
                    ? "Try another search term to find materials in this topic."
                    : selectedType === "all"
                      ? "Your tutor has not uploaded learning materials for this topic yet."
                      : "There are currently no materials in this category for this topic."
                }
              />
            )}

          </div>
        )}

        {/* -------------------------------------------------
            RESOURCE PREVIEW
        ------------------------------------------------- */}

        {previewResource && (
          <ResourcePreview
            resource={previewResource}
            onClose={() => setPreviewResource(null)}
          />
        )}

      </div>
    </div>
  );
}
