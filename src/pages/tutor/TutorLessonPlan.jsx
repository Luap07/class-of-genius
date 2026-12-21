import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ClipboardList,
  Edit3,
  ExternalLink,
  Eye,
  File,
  FileText,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Link2,
  Loader2,
  Menu,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
/* =========================================================
   CONFIGURATION
========================================================= */

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const TOKEN_KEY = "scholiqen_academy_token";
const USER_KEY = "scholiqen_academy_user";

const SLIDES_STUDIO_ROUTE =
  "/academy/tutor/teaching-studio/slides";

const CHALLENGES_STUDIO_ROUTE =
  "/academy/tutor/teaching-studio/challenges";

  const GAMES_QUESTIONS_ROUTE =
  "/academy/tutor/teaching-studio/games-questions";

const RESOURCE_CATEGORIES = [
  {
    id: "slides",
    label: "Slides",
    description: "Presentation materials",
    icon: Presentation,
    color: "text-violet-700",
    background: "bg-violet-50",
    border: "border-violet-100",
    acceptsFile: true,
  },
  {
    id: "pdf",
    label: "PDFs",
    description: "PDF learning materials",
    icon: FileText,
    color: "text-rose-700",
    background: "bg-rose-50",
    border: "border-rose-100",
    acceptsFile: true,
  },
  {
    id: "study_notes",
    label: "Study Notes",
    description: "Written lesson notes",
    icon: BookOpen,
    color: "text-cyan-700",
    background: "bg-cyan-50",
    border: "border-cyan-100",
    acceptsFile: false,
  },
  {
    id: "questions",
    label: "Questions",
    description: "Practice and revision questions",
    icon: HelpCircle,
    color: "text-amber-700",
    background: "bg-amber-50",
    border: "border-amber-100",
    acceptsFile: false,
  },
  {
    id: "videos",
    label: "Videos",
    description: "Video learning materials",
    icon: Video,
    color: "text-blue-700",
    background: "bg-blue-50",
    border: "border-blue-100",
    acceptsFile: true,
  },
  {
    id: "games",
    label: "Games",
    description: "Interactive learning activities",
    icon: Gamepad2,
    color: "text-emerald-700",
    background: "bg-emerald-50",
    border: "border-emerald-100",
    acceptsFile: false,
  },
  {
    id: "challenges",
    label: "Challenges",
    description: "Learning challenges",
    icon: Sparkles,
    color: "text-orange-700",
    background: "bg-orange-50",
    border: "border-orange-100",
    acceptsFile: false,
  },
  {
    id: "assignments",
    label: "Assignments",
    description: "Tasks for students",
    icon: ClipboardList,
    color: "text-indigo-700",
    background: "bg-indigo-50",
    border: "border-indigo-100",
    acceptsFile: false,
  },
  {
    id: "documents",
    label: "Documents",
    description: "Additional documents",
    icon: File,
    color: "text-slate-700",
    background: "bg-slate-100",
    border: "border-slate-200",
    acceptsFile: true,
  },
  {
    id: "links",
    label: "Links",
    description: "External learning resources",
    icon: Link2,
    color: "text-teal-700",
    background: "bg-teal-50",
    border: "border-teal-100",
    acceptsFile: false,
  },
];

const FILE_ACCEPT =
  ".pdf,.ppt,.pptx,.doc,.docx,.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov";

/* =========================================================
   STORAGE AND AUTHENTICATION
========================================================= */

const getStoredJson = (key) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
};

const getAcademyUser = () => {
  const candidates = [
    getStoredJson(USER_KEY),
    getStoredJson("tutor"),
    getStoredJson("academyTutor"),
    getStoredJson("scholiqen_user"),
  ];

  const storedUser = candidates.find(Boolean) || {};

  return (
    storedUser.user?.user ||
    storedUser.user ||
    storedUser.data?.user ||
    storedUser.data ||
    storedUser
  );
};

const getTutorReference = () => {
  const user = getAcademyUser();

  const candidates = [
    user?.tutorReference,
    user?.tutor_reference,
    user?.academyTutorReference,
    user?.academy_tutor_reference,
    user?.userReference,
    user?.user_reference,
    user?.reference,
    user?.tutor?.reference,
    user?.tutor?.tutorReference,
    user?.tutor?.tutor_reference,
    user?.academyTutor?.reference,
    user?.user?.reference,
    user?.data?.reference,
    localStorage.getItem("tutorReference"),
    localStorage.getItem("tutor_reference"),
  ];

  return (
    candidates.find(
      (value) =>
        typeof value === "string" &&
        value.trim().startsWith("SQA-")
    )?.trim() || ""
  );
};

const getAcademyToken = () =>
  localStorage.getItem(TOKEN_KEY) ||
  localStorage.getItem("academy_token") ||
  localStorage.getItem("scholiqen_token") ||
  localStorage.getItem("access_token") ||
  localStorage.getItem("token") ||
  "";

const getAuthHeaders = (extra = {}) => {
  const token = getAcademyToken();
  const reference = getTutorReference();

  return {
    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),
    ...(reference
      ? { "x-tutor-reference": reference }
      : {}),
    ...extra,
  };
};

/* =========================================================
   GENERAL HELPERS
========================================================= */

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

const getLessonTitle = (lesson) =>
  clean(
    lesson?.title ||
    lesson?.lesson_title ||
    lesson?.name
  ) || "Untitled lesson";

const getLessonSubject = (lesson) =>
  clean(
    lesson?.subject ||
    lesson?.subject_name
  ) || "General";

const getClassName = (lesson) =>
  clean(
    lesson?.class_name ||
    lesson?.className ||
    lesson?.grade ||
    lesson?.class
  ) || "Unassigned class";

const getDescription = (lesson) =>
  clean(lesson?.description) ||
  "No lesson description added yet.";

const getLessonStatus = (lesson) =>
  clean(lesson?.status).toLowerCase() || "draft";

const getLessonDate = (lesson) => {
  const value =
    lesson?.updated_at ||
    lesson?.created_at ||
    lesson?.createdAt;

  if (!value) return "Recently created";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently created";
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const normalizeResourceType = (value) => {
  const type = clean(value)
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const aliases = {
    presentation: "slides",
    presentations: "slides",
    powerpoint: "slides",
    ppt: "slides",
    pptx: "slides",
    pdfs: "pdf",
    study_note: "study_notes",
    notes: "study_notes",
    revision_questions: "questions",
    question: "questions",
    video: "videos",
    challenge: "challenges",
    assignment: "assignments",
    document: "documents",
    link: "links",
    external_link: "links",
  };

  return aliases[type] || type;
};

const getPresentationId = (resource) => {
  const value =
    resource?.presentation_id ||
    resource?.presentationId ||
    resource?.slide_presentation_id ||
    resource?.slidePresentationId ||
    resource?.presentation?.id ||
    resource?.slides_presentation?.id ||
    resource?.metadata?.presentation_id;

  return value === undefined || value === null
    ? ""
    : String(value);
};

const isNativeSlidePresentation = (resource) => {
  if (!resource) return false;

  const id = clean(resource.id);

  return (
    resource.is_slide_presentation === true ||
    resource.isSlidePresentation === true ||
    Boolean(getPresentationId(resource)) ||
    id.startsWith("presentation:")
  );
};

const getResourceCategory = (resource) => {
  if (isNativeSlidePresentation(resource)) {
    return RESOURCE_CATEGORIES.find(
      (category) => category.id === "slides"
    );
  }

  const type = normalizeResourceType(
    resource?.resource_type ||
    resource?.resourceType ||
    resource?.category ||
    resource?.type
  );

  const found = RESOURCE_CATEGORIES.find(
    (category) => category.id === type
  );

  if (found) return found;

  const fileName = clean(
    resource?.file_name ||
    resource?.filename ||
    resource?.original_name ||
    resource?.title
  ).toLowerCase();

  if (fileName.endsWith(".pdf")) {
    return RESOURCE_CATEGORIES.find(
      (item) => item.id === "pdf"
    );
  }

  if (/\.(ppt|pptx)$/.test(fileName)) {
    return RESOURCE_CATEGORIES.find(
      (item) => item.id === "slides"
    );
  }

  if (/\.(mp4|webm|mov)$/.test(fileName)) {
    return RESOURCE_CATEGORIES.find(
      (item) => item.id === "videos"
    );
  }

  return RESOURCE_CATEGORIES.find(
    (item) => item.id === "documents"
  );
};

const getResourceName = (resource) =>
  clean(
    resource?.title ||
    resource?.file_name ||
    resource?.filename ||
    resource?.original_name ||
    resource?.name
  ) || "Untitled material";

const getResourceUrl = (resource) =>
  clean(
    resource?.external_url ||
    resource?.externalUrl ||
    resource?.file_url ||
    resource?.fileUrl ||
    resource?.download_url ||
    resource?.downloadUrl ||
    resource?.public_url ||
    resource?.publicUrl ||
    resource?.storage_url ||
    resource?.storageUrl ||
    resource?.file_path ||
    resource?.filePath ||
    resource?.path ||
    resource?.url ||
    resource?.file?.url ||
    resource?.file?.file_url ||
    resource?.attachment?.url
  );

const getResourceContent = (resource) => {
  const candidates = [
    resource?.content,
    resource?.body,
    resource?.instructions,
    resource?.description,
    resource?.text,
    resource?.question_text,
    resource?.content_text,
    resource?.lesson_content,
    resource?.details,
  ];

  const value = candidates.find(
    (item) =>
      typeof item === "string" &&
      item.trim()
  );

  if (value) return value.trim();

  if (Array.isArray(resource?.questions)) {
    return resource.questions
      .map((item, index) => {
        const question = clean(
          item?.question ||
          item?.text ||
          item
        );

        const answer = clean(
          item?.answer ||
          item?.correct_answer
        );

        return (
          `${index + 1}. ${question}` +
          (answer ? `\nAnswer: ${answer}` : "")
        );
      })
      .filter(Boolean)
      .join("\n\n");
  }

  return "";
};

const formatFileSize = (bytes) => {
  const value = Number(bytes);

  if (!value || Number.isNaN(value)) return "";

  if (value < 1024) return `${value} B`;

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
};

/* =========================================================
   API RESPONSE HELPERS
========================================================= */

const parseResponse = async (response) => {
  const responseText = await response.text();

  let data = {};

  try {
    data = responseText
      ? JSON.parse(responseText)
      : {};
  } catch {
    data = { message: responseText };
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.error ||
      `Request failed (${response.status})`
    );
  }

  return data;
};

const getArrayFromResponse = (data) => {
  if (Array.isArray(data)) return data;

  const candidates = [
    data?.lessons,
    data?.data?.lessons,
    data?.results,
    data?.data?.results,
    data?.data,
    data?.result,
  ];

  return candidates.find(Array.isArray) || [];
};

/*
  Collects resources from different supported response shapes.

  Handles:
  - { resources: [] }
  - { data: { resources: [] } }
  - { lesson: { resources: [] } }
  - { data: { lesson: { resources: [] } } }
  - direct arrays
*/

const getResourcesFromResponse = (data) => {
  const resources = [];
  const visited = new WeakSet();

  const resourceKeys = new Set([
    "resources",
    "files",
    "slide_presentations",
    "slidePresentations",
    "presentations",
  ]);

  const scan = (value) => {
    if (!value || typeof value !== "object") return;

    if (visited.has(value)) return;

    visited.add(value);

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item && typeof item === "object") {
          resources.push(item);
        }
      });
      return;
    }

    Object.entries(value).forEach(([key, child]) => {
      if (
        resourceKeys.has(key) &&
        Array.isArray(child)
      ) {
        child.forEach((item) => {
          if (
            item &&
            typeof item === "object"
          ) {
            resources.push(item);
          }
        });
      }

      if (child && typeof child === "object") {
        scan(child);
      }
    });
  };

  scan(data);

  const seen = new Set();

  return resources.filter((resource, index) => {
    const presentationId = getPresentationId(resource);

    const id = clean(
      resource?.id ||
      resource?.resource_id ||
      resource?.resourceId
    );

    const name = getResourceName(resource);
    const url = getResourceUrl(resource);

    const key = presentationId
      ? `presentation:${presentationId}`
      : id
        ? `resource:${id}`
        : name || url
          ? `${name}:${url}`
          : `unknown:${index}`;

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
};

/* =========================================================
   API HELPERS
========================================================= */

const tutorQuery = () => {
  const reference = getTutorReference();

  return `tutorReference=${encodeURIComponent(reference)}`;
};

const lessonUrl = (id) =>
  `${API_BASE}/api/academy/tutor/lessons/${encodeURIComponent(id)}`;

const requestJson = async (url, options = {}) => {
  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  const response = await fetch(url, {
    ...options,
    headers: getAuthHeaders({
      ...(isFormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    }),
  });

  return parseResponse(response);
};

const getReturnedLesson = (data) =>
  data?.lesson ||
  data?.data?.lesson ||
  data?.data ||
  data?.result ||
  data;

/* =========================================================
   SHARED STYLES
========================================================= */

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100";

const labelClass =
  "mb-2 block text-xs font-bold text-slate-600";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700";

/* =========================================================
   SMALL UI COMPONENTS
========================================================= */

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.22em] text-blue-600">
            {eyebrow}
          </p>
        )}

        <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h2>

        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_3px_15px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {label}
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            {detail}
          </p>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-blue-700">
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  icon: Icon = BookOpen,
  title,
  description,
  action,
}) {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/80 px-6 py-12 text-center shadow-sm">
      <div className="mb-5 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-blue-700">
        <Icon size={27} />
      </div>

      <h3 className="text-lg font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>

      {action && (
        <div className="mt-6">{action}</div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = clean(status).toLowerCase();
  const published = normalized === "published";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
        published
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-amber-200 bg-amber-50 text-amber-700"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          published
            ? "bg-emerald-500"
            : "bg-amber-500"
        }`}
      />
      {published ? "Published" : normalized || "Draft"}
    </span>
  );
}

/* =========================================================
   NOTIFICATION
========================================================= */

function NotificationToast({ notification }) {
  const isError = notification.type === "error";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, x: 20 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, y: 15 }}
      className={`fixed bottom-5 right-5 z-[200] flex max-w-[calc(100vw-40px)] items-center gap-3 rounded-xl border bg-white px-4 py-3 shadow-xl ${
        isError
          ? "border-red-200 text-red-700"
          : "border-emerald-200 text-emerald-700"
      }`}
    >
      {isError ? (
        <AlertCircle size={17} />
      ) : (
        <CheckCircle2 size={17} />
      )}

      <p className="text-xs font-semibold">
        {notification.message}
      </p>
    </motion.div>
  );
}

/* =========================================================
   LESSON CARD
========================================================= */

function LessonCard({
  lesson,
  onOpen,
  onEdit,
  onDelete,
}) {
  const resourceCount = Number(
    lesson?.resource_count ||
    lesson?.resources?.length ||
    0
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_3px_16px_rgba(15,23,42,0.035)] transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
    >
      <div className="h-1 bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-500" />

      <div className="p-5">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
            <BookOpen size={21} />
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status={getLessonStatus(lesson)} />

            <button
              type="button"
              title="Edit lesson"
              onClick={() => onEdit(lesson)}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <Edit3 size={15} />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(lesson)}
          className="block w-full text-left"
        >
          <h3 className="line-clamp-2 min-h-[48px] text-lg font-bold text-slate-900 transition group-hover:text-blue-700">
            {getLessonTitle(lesson)}
          </h3>

          <p className="mt-2 line-clamp-2 min-h-[40px] text-sm leading-5 text-slate-500">
            {getDescription(lesson)}
          </p>
        </button>

        <div className="mt-5 flex flex-wrap gap-2">
          <span className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-800">
            {getLessonSubject(lesson)}
          </span>

          <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600">
            {getClassName(lesson)}
          </span>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <FileText size={14} />
            {resourceCount} materials
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <CalendarDays size={13} />
            {getLessonDate(lesson)}
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => onOpen(lesson)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-800"
          >
            <Eye size={15} />
            Open workspace
          </button>

          <button
            type="button"
            title="Delete lesson"
            onClick={() => onDelete(lesson)}
            className="rounded-xl border border-red-100 bg-red-50 px-3 text-red-600 transition hover:bg-red-100"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   RESOURCE CARD
========================================================= */

function ResourceCard({
  resource,
  onOpen,
  onDelete,
}) {
  const category = getResourceCategory(resource);
  const Icon = category?.icon || File;

  return (
    <div className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,0.025)] transition hover:border-blue-200 hover:shadow-sm">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          category?.background || "bg-slate-100"
        } ${category?.color || "text-slate-600"}`}
      >
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-slate-800">
          {getResourceName(resource)}
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
          <span>{category?.label || "Material"}</span>

          {resource?.file_size && (
            <>
              <span>•</span>
              <span>{formatFileSize(resource.file_size)}</span>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpen(resource)}
        title="Open material"
        aria-label={`Open ${getResourceName(resource)}`}
        className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
      >
        {category?.id === "links" ? (
          <ExternalLink size={15} />
        ) : (
          <ArrowUpRight size={16} />
        )}
      </button>

      <button
        type="button"
        onClick={() => onDelete(resource)}
        title="Delete material"
        className="rounded-lg border border-red-100 p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

/* =========================================================
   RESOURCE VIEWER
========================================================= */

function ResourceViewerModal({ resource, onClose }) {
  if (!resource) return null;

  const category = getResourceCategory(resource);
  const Icon = category?.icon || FileText;
  const content = getResourceContent(resource);

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12 }}
        className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`shrink-0 rounded-xl p-3 ${
                category?.background || "bg-blue-50"
              } ${category?.color || "text-blue-700"}`}
            >
              <Icon size={21} />
            </div>

            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold text-slate-900">
                {getResourceName(resource)}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {category?.label || "Lesson material"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100"
            aria-label="Close material"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-7">
          <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
            {content ||
              "No written content is available for this material."}
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 p-4">
          <button
            type="button"
            onClick={onClose}
            className={secondaryButton}
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* =========================================================
   ADD RESOURCE MODAL
========================================================= */

function AddResourceModal({
  category,
  onClose,
  onSave,
  saving,
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const selectedCategory = RESOURCE_CATEGORIES.find(
    (item) => item.id === category
  );

  const Icon = selectedCategory?.icon || File;

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Enter a title for this material.");
      return;
    }

    if (selectedCategory?.acceptsFile && !file) {
      setError("Please select a file to upload.");
      return;
    }

    if (category === "links") {
      if (!externalUrl.trim()) {
        setError("Enter the resource URL.");
        return;
      }

      try {
        const parsed = new URL(externalUrl);

        if (
          !["http:", "https:"].includes(parsed.protocol)
        ) {
          throw new Error();
        }
      } catch {
        setError(
          "Enter a valid URL beginning with https:// or http://."
        );
        return;
      }
    }

    if (
      !selectedCategory?.acceptsFile &&
      category !== "links" &&
      !content.trim()
    ) {
      setError("Add some content before saving.");
      return;
    }

    await onSave({
      title: title.trim(),
      content: content.trim(),
      externalUrl: externalUrl.trim(),
      file,
      resourceType: category,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20 }}
        className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div
              className={`rounded-xl p-3 ${
                selectedCategory?.background || "bg-slate-100"
              } ${selectedCategory?.color || "text-slate-700"}`}
            >
              <Icon size={21} />
            </div>

            <div>
              <h3 className="font-bold text-slate-900">
                Add {selectedCategory?.label || "Material"}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Add a new resource to this lesson.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={submit}
          className="space-y-5 p-5 sm:p-6"
        >
          <div>
            <label className={labelClass}>
              Material title
            </label>

            <input
              value={title}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder="Enter material title"
              className={inputClass}
            />
          </div>

          {selectedCategory?.acceptsFile ? (
            <div>
              <label className={labelClass}>
                Select file
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/70 px-5 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50">
                <Upload
                  size={25}
                  className="mb-3 text-blue-700"
                />

                <span className="text-sm font-bold text-slate-800">
                  {file
                    ? file.name
                    : "Choose a file to upload"}
                </span>

                <span className="mt-2 text-xs text-slate-500">
                  {category === "slides"
                    ? "PowerPoint presentations (.ppt, .pptx)"
                    : "PDF, PPT, DOC, images and supported video files"}
                </span>

                {file && (
                  <span className="mt-2 text-xs font-semibold text-blue-700">
                    {formatFileSize(file.size)}
                  </span>
                )}

                <input
                  type="file"
                  accept={
                    category === "slides"
                      ? ".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                      : FILE_ACCEPT
                  }
                  className="hidden"
                  onChange={(event) =>
                    setFile(
                      event.target.files?.[0] || null
                    )
                  }
                />
              </label>
            </div>
          ) : category === "links" ? (
            <div>
              <label className={labelClass}>
                Resource URL
              </label>

              <input
                type="url"
                value={externalUrl}
                onChange={(event) =>
                  setExternalUrl(event.target.value)
                }
                placeholder="https://example.com"
                className={inputClass}
              />
            </div>
          ) : (
            <div>
              <label className={labelClass}>
                Content
              </label>

              <textarea
                value={content}
                onChange={(event) =>
                  setContent(event.target.value)
                }
                rows={7}
                placeholder={
                  category === "questions"
                    ? "Write your questions here..."
                    : category === "assignments"
                      ? "Describe the assignment and instructions..."
                      : category === "games"
                        ? "Describe the learning game and how students should play..."
                        : "Write the learning material here..."
                }
                className={`${inputClass} resize-y leading-6`}
              />
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
              <AlertCircle size={15} />
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className={primaryButton}
            >
              {saving ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Plus size={16} />
              )}

              {saving ? "Saving..." : "Save material"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

/* =========================================================
   EDIT LESSON MODAL
========================================================= */

function EditLessonModal({
  lesson,
  onClose,
  onSave,
  saving,
}) {
  const [form, setForm] = useState({
    title: getLessonTitle(lesson),
    description: clean(lesson?.description),
    subject: getLessonSubject(lesson),
    className: getClassName(lesson),
    content: clean(lesson?.content),
    status: getLessonStatus(lesson),
  });

  const update = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const submit = (event) => {
    event.preventDefault();

    if (!form.title.trim()) return;

    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Edit lesson
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Update your lesson information.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 p-6"
        >
          <div>
            <label className={labelClass}>
              Lesson title
            </label>

            <input
              value={form.title}
              onChange={(event) =>
                update("title", event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>
                Subject
              </label>

              <input
                value={form.subject}
                onChange={(event) =>
                  update("subject", event.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                Class
              </label>

              <input
                value={form.className}
                onChange={(event) =>
                  update("className", event.target.value)
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              Description
            </label>

            <textarea
              rows={3}
              value={form.description}
              onChange={(event) =>
                update("description", event.target.value)
              }
              className={`${inputClass} resize-y`}
            />
          </div>

          <div>
            <label className={labelClass}>
              Lesson content
            </label>

            <textarea
              rows={6}
              value={form.content}
              onChange={(event) =>
                update("content", event.target.value)
              }
              placeholder="Add lesson content..."
              className={`${inputClass} resize-y leading-6`}
            />
          </div>

          <div>
            <label className={labelClass}>
              Lesson status
            </label>

            <select
              value={form.status}
              onChange={(event) =>
                update("status", event.target.value)
              }
              className={inputClass}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className={secondaryButton}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className={primaryButton}
            >
              {saving && (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              )}

              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

/* =========================================================
   LESSON WORKSPACE
========================================================= */

function LessonWorkspace({
  lesson,
  onBack,
  onEdit,
  onRefreshLessons,
  notify,
}) {
  const navigate = useNavigate();

  const [fullLesson, setFullLesson] = useState(lesson);

  const [resources, setResources] = useState(
    Array.isArray(lesson?.resources)
      ? lesson.resources
      : Array.isArray(lesson?.files)
        ? lesson.files
        : []
  );

  const [activeCategory, setActiveCategory] =
    useState("all");

  const [showAddResource, setShowAddResource] =
    useState(false);

  const [showSlideOptions, setShowSlideOptions] =
    useState(false);

  const [viewingResource, setViewingResource] =
    useState(null);

  const [addingCategory, setAddingCategory] =
    useState("study_notes");

  const [loading, setLoading] = useState(true);
  const [savingResource, setSavingResource] =
    useState(false);

  const [error, setError] = useState("");

  /* -------------------------------------------------------
     NAVIGATE TO SLIDES STUDIO
  ------------------------------------------------------- */

  const openSlidesStudio = () => {
    setShowAddResource(false);
    setShowSlideOptions(false);

    navigate(SLIDES_STUDIO_ROUTE, {
      state: {
        lessonContext: {
          id: lesson.id,
          title: getLessonTitle(fullLesson || lesson),
          subject: getLessonSubject(fullLesson || lesson),
          className: getClassName(fullLesson || lesson),
          grade:
            fullLesson?.grade ||
            lesson?.grade ||
            getClassName(lesson),
        },
      },
    });
  };

  /* -------------------------------------------------------
     NAVIGATE TO CHALLENGE STUDIO
  ------------------------------------------------------- */

  const openChallengesStudio = () => {
    setShowAddResource(false);
    setShowSlideOptions(false);
    setViewingResource(null);

    navigate(CHALLENGES_STUDIO_ROUTE, {
      state: {
        lessonContext: {
          id: lesson.id,
          title: getLessonTitle(fullLesson || lesson),
          subject: getLessonSubject(fullLesson || lesson),
          className: getClassName(fullLesson || lesson),
          grade:
            fullLesson?.grade ||
            lesson?.grade ||
            getClassName(lesson),
        },
      },
    });
  };
const openGamesQuestionsStudio = () => {
  setShowAddResource(false);
  setShowSlideOptions(false);
  setViewingResource(null);

  navigate(GAMES_QUESTIONS_ROUTE, {
    state: {
      lessonContext: {
        id: lesson.id,
        title: getLessonTitle(fullLesson || lesson),
        subject: getLessonSubject(fullLesson || lesson),
        className: getClassName(fullLesson || lesson),
        grade:
          fullLesson?.grade ||
          lesson?.grade ||
          getClassName(lesson),
      },
    },
  });
};
  /* -------------------------------------------------------
     LOAD LESSON AND RESOURCES
  ------------------------------------------------------- */

  const loadLesson = useCallback(async () => {
    if (!lesson?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await requestJson(
        `${lessonUrl(lesson.id)}?${tutorQuery()}`
      );

      const currentLesson = getReturnedLesson(data);

      setFullLesson(currentLesson);

      const returnedResources =
        getResourcesFromResponse(data);

      if (returnedResources.length > 0) {
        setResources(returnedResources);
      } else {
        const lessonResources =
          currentLesson?.resources ||
          currentLesson?.files ||
          [];

        setResources(
          Array.isArray(lessonResources)
            ? lessonResources
            : []
        );
      }
    } catch (err) {
      setError(
        err.message ||
        "Unable to load lesson materials."
      );

      setResources(
        Array.isArray(lesson?.resources)
          ? lesson.resources
          : Array.isArray(lesson?.files)
            ? lesson.files
            : []
      );
    } finally {
      setLoading(false);
    }
  }, [lesson]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  /* -------------------------------------------------------
     RESOURCE FILTERING
  ------------------------------------------------------- */

  const filteredResources = useMemo(() => {
    if (activeCategory === "all") {
      return resources;
    }

    return resources.filter(
      (resource) =>
        getResourceCategory(resource)?.id ===
        activeCategory
    );
  }, [resources, activeCategory]);

  const categoryCounts = useMemo(() => {
    const counts = {};

    resources.forEach((resource) => {
      const category =
        getResourceCategory(resource)?.id;

      if (category) {
        counts[category] =
          (counts[category] || 0) + 1;
      }
    });

    return counts;
  }, [resources]);

  /* -------------------------------------------------------
     CATEGORY NAVIGATION
  ------------------------------------------------------- */
const chooseCategory = (category) => {
  if (category === "challenges") {
    openChallengesStudio();
    return;
  }

  if (category === "games") {
    openGamesQuestionsStudio();
    return;
  }

  if (category === "slides") {
    setShowAddResource(false);
    setShowSlideOptions(true);
    return;
  }

  setActiveCategory(category);
  setAddingCategory(category);
  setShowAddResource(true);
};
  /* -------------------------------------------------------
     ADD RESOURCE
  ------------------------------------------------------- */

  const addResource = async (values) => {
    const reference = getTutorReference();

    if (!reference) {
      notify(
        "Tutor reference was not found. Please sign in again.",
        "error"
      );
      return;
    }

    setSavingResource(true);

    try {
      const url =
        `${lessonUrl(lesson.id)}/resources?${tutorQuery()}`;

      let data;

      if (values.file) {
        const formData = new FormData();

        formData.append("file", values.file);
        formData.append("title", values.title);
        formData.append(
          "resource_type",
          values.resourceType
        );
        formData.append("tutorReference", reference);

        data = await requestJson(url, {
          method: "POST",
          body: formData,
        });
      } else {
        data = await requestJson(url, {
          method: "POST",
          body: JSON.stringify({
            title: values.title,
            content: values.content,
            external_url: values.externalUrl,
            resource_type: values.resourceType,
            tutorReference: reference,
            tutor_reference: reference,
            reference,
          }),
        });
      }

      const newResource =
        data?.resource ||
        data?.data?.resource ||
        data?.data;

      if (
        newResource &&
        typeof newResource === "object" &&
        !Array.isArray(newResource)
      ) {
        setResources((previous) => [
          newResource,
          ...previous,
        ]);
      } else {
        await loadLesson();
      }

      setShowAddResource(false);

      notify(
        "Material added successfully.",
        "success"
      );

      onRefreshLessons();
    } catch (err) {
      notify(
        err.message || "Unable to add material.",
        "error"
      );
    } finally {
      setSavingResource(false);
    }
  };

  /* -------------------------------------------------------
     DELETE RESOURCE
  ------------------------------------------------------- */

  const deleteResource = async (resource) => {
    const resourceId =
      resource?.id ||
      resource?.resource_id ||
      resource?.resourceId;

    if (!resourceId) {
      notify(
        "This material does not have a valid resource ID.",
        "error"
      );
      return;
    }

    const confirmed = window.confirm(
      `Delete "${getResourceName(resource)}"?`
    );

    if (!confirmed) return;

    try {
      await requestJson(
        `${lessonUrl(lesson.id)}/resources/${encodeURIComponent(resourceId)}?${tutorQuery()}`,
        {
          method: "DELETE",
          body: JSON.stringify({
            tutorReference: getTutorReference(),
          }),
        }
      );

      setResources((previous) =>
        previous.filter((item) => {
          const id =
            item.id ||
            item.resource_id ||
            item.resourceId;

          return String(id) !== String(resourceId);
        })
      );

      notify("Material deleted.", "success");
      onRefreshLessons();
    } catch (err) {
      notify(
        err.message || "Unable to delete material.",
        "error"
      );
    }
  };

  /* -------------------------------------------------------
     OPEN RESOURCE
  ------------------------------------------------------- */

  const openResource = (resource) => {
    if (!resource) return;

    const presentationId =
      getPresentationId(resource);

    const nativeSlide =
      isNativeSlidePresentation(resource);

    const categoryId =
      getResourceCategory(resource)?.id;

    if (nativeSlide && presentationId) {
      navigate(SLIDES_STUDIO_ROUTE, {
        state: {
          openPresentationId: presentationId,
          lessonContext: {
            id: lesson.id,
            title: getLessonTitle(
              fullLesson || lesson
            ),
            subject: getLessonSubject(
              fullLesson || lesson
            ),
            className: getClassName(
              fullLesson || lesson
            ),
            grade:
              fullLesson?.grade ||
              lesson?.grade ||
              getClassName(lesson),
          },
        },
      });

      return;
    }

    const rawUrl = getResourceUrl(resource);

    if (rawUrl) {
      const absoluteUrl =
        /^https?:\/\//i.test(rawUrl)
          ? rawUrl
          : `${API_BASE}${
              rawUrl.startsWith("/") ? "" : "/"
            }${rawUrl}`;

      const opened = window.open(
        absoluteUrl,
        "_blank",
        "noopener,noreferrer"
      );

      if (!opened) {
        notify(
          "Your browser blocked the new tab. Allow pop-ups for Scholiqen and try again.",
          "error"
        );
      }

      return;
    }

    const nestedId =
      resource?.presentation?.presentation_id ||
      resource?.presentation?.presentationId;

    if (nestedId) {
      navigate(SLIDES_STUDIO_ROUTE, {
        state: {
          openPresentationId: String(nestedId),
          lessonContext: {
            id: lesson.id,
            title: getLessonTitle(
              fullLesson || lesson
            ),
          },
        },
      });

      return;
    }

    const content = getResourceContent(resource);

    if (content) {
      setViewingResource(resource);
      return;
    }

    notify(
      categoryId === "slides"
        ? "This slide is attached to the lesson, but its presentation ID or file URL was not returned by the server. Refresh the lesson or check the slide attachment response."
        : "This material has no opening link or readable content. Check that the lesson API returns its file URL or content field.",
      "error"
    );
  };

  /* -------------------------------------------------------
     WORKSPACE UI
  ------------------------------------------------------- */

  return (
    <div className="min-h-screen bg-[#edf3f9] text-slate-800">
      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-700"
          >
            <ArrowLeft size={17} />
            Back to lesson library
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadLesson}
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 shadow-sm transition hover:border-blue-200 hover:text-blue-700"
              title="Refresh lesson"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                onEdit(fullLesson || lesson)
              }
              className={secondaryButton}
            >
              <Edit3 size={14} />
              Edit lesson
            </button>
          </div>
        </div>

        {/* LESSON HERO */}

        <div className="relative mb-8 overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-cyan-50 p-6 shadow-[0_5px_25px_rgba(30,64,175,0.045)] sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-cyan-200/40 blur-3xl" />

          <div className="relative z-10">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">
                <BookOpen size={12} />
                Lesson workspace
              </span>

              <StatusBadge
                status={getLessonStatus(
                  fullLesson || lesson
                )}
              />
            </div>

            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                  {getLessonTitle(
                    fullLesson || lesson
                  )}
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                  {getDescription(
                    fullLesson || lesson
                  )}
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="rounded-lg border border-blue-100 bg-white/80 px-3 py-2 text-xs font-semibold text-blue-800">
                    {getLessonSubject(
                      fullLesson || lesson
                    )}
                  </span>

                  <span className="rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-600">
                    {getClassName(
                      fullLesson || lesson
                    )}
                  </span>

                  <span className="rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-500">
                    {resources.length} materials
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    chooseCategory("slides")
                  }
                  className={secondaryButton}
                >
                  <Presentation size={15} />
                  Create or Upload Slides
                </button>

                <button
                  type="button"
                  onClick={() =>
                    chooseCategory("study_notes")
                  }
                  className={primaryButton}
                >
                  <Plus size={15} />
                  Add material
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={BookOpen}
            label="Lesson materials"
            value={resources.length}
            detail="Resources in this lesson"
          />

          <StatCard
            icon={Presentation}
            label="Presentation materials"
            value={categoryCounts.slides || 0}
            detail="Slides and presentations"
          />

          <StatCard
            icon={ClipboardList}
            label="Learning activities"
            value={
              (categoryCounts.assignments || 0) +
              (categoryCounts.questions || 0) +
              (categoryCounts.challenges || 0)
            }
            detail="Questions, tasks and challenges"
          />
        </div>

        {/* RESOURCE WORKSPACE */}

        <div className="grid gap-7 lg:grid-cols-[260px_minmax(0,1fr)]">

          {/* SIDEBAR */}

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_3px_15px_rgba(15,23,42,0.035)]">
            <div className="mb-4 flex items-center justify-between px-2">
              <p className="text-xs font-bold uppercase tracking-[0.17em] text-slate-500">
                Material library
              </p>

              <span className="rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">
                {resources.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                setActiveCategory("all")
              }
              className={`mb-2 flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition ${
                activeCategory === "all"
                  ? "border border-blue-100 bg-blue-50 font-bold text-blue-800"
                  : "text-slate-600 hover:bg-slate-50 hover:text-blue-700"
              }`}
            >
              <span className="flex items-center gap-3">
                <Menu size={16} />
                All materials
              </span>

              <span className="text-xs">
                {resources.length}
              </span>
            </button>

            <div className="space-y-1">
              {RESOURCE_CATEGORIES.map((category) => {
                const Icon = category.icon;
                const active =
                  activeCategory === category.id;

                return (
                  <button
                    type="button"
                    key={category.id}
                    onClick={() =>
                      chooseCategory(category.id)
                    }
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition ${
                      active
                        ? "border border-blue-100 bg-blue-50 font-bold text-blue-800"
                        : "text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={16} />
                      {category.label}
                    </span>

                    <span className="text-xs text-slate-400">
                      {categoryCounts[category.id] || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* MAIN MATERIAL AREA */}

          <main className="min-w-0">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {activeCategory === "all"
                    ? "All teaching materials"
                    : RESOURCE_CATEGORIES.find(
                        (item) =>
                          item.id === activeCategory
                      )?.label}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Organise and manage the resources for this lesson.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  chooseCategory(
                    activeCategory === "all"
                      ? "study_notes"
                      : activeCategory
                  )
                }
                className={primaryButton}
              >
                <Plus size={16} />
                Add material
              </button>
            </div>

            {/* RESOURCE CATEGORY CARDS */}

            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {RESOURCE_CATEGORIES.map((category) => {
                const Icon = category.icon;
                const active =
                  activeCategory === category.id;

                return (
                  <button
                    type="button"
                    key={category.id}
                    onClick={() =>
                      chooseCategory(category.id)
                    }
                    className={`group flex min-h-[125px] flex-col items-start justify-between rounded-2xl border bg-white p-4 text-left shadow-[0_2px_10px_rgba(15,23,42,0.025)] transition hover:-translate-y-1 hover:shadow-md ${
                      active
                        ? "border-blue-300 ring-2 ring-blue-100"
                        : "border-slate-200 hover:border-blue-200"
                    }`}
                  >
                    <span
                      className={`rounded-xl border p-2.5 ${category.background} ${category.color} ${category.border}`}
                    >
                      <Icon size={19} />
                    </span>

                    <div>
                      <span className="block text-xs font-bold text-slate-800 transition group-hover:text-blue-700">
                        {category.label}
                      </span>

                      <span className="mt-1 block text-[10px] leading-4 text-slate-400">
                        {categoryCounts[category.id] || 0} materials
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {error && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex min-h-[250px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
                <Loader2
                  size={28}
                  className="animate-spin text-blue-700"
                />
              </div>
            ) : filteredResources.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No materials here yet"
                description="Add slides, PDFs, notes, questions, videos, games, assignments, documents or links to build your lesson."
                action={
                  <button
                    type="button"
                    onClick={() =>
                      chooseCategory(
                        activeCategory === "all"
                          ? "study_notes"
                          : activeCategory
                      )
                    }
                    className={primaryButton}
                  >
                    <Plus size={15} />
                    Add your first material
                  </button>
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredResources.map(
                  (resource, index) => (
                    <motion.div
                      key={
                        resource.id ||
                        resource.resource_id ||
                        resource.resourceId ||
                        `${getResourceName(resource)}-${index}`
                      }
                      initial={{
                        opacity: 0,
                        y: 8,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        delay: index * 0.025,
                      }}
                    >
                      <ResourceCard
                        resource={resource}
                        onOpen={openResource}
                        onDelete={deleteResource}
                      />
                    </motion.div>
                  )
                )}
              </div>
            )}

            <div className="mt-8 rounded-2xl border border-blue-100 bg-gradient-to-r from-white via-blue-50 to-cyan-50 p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="rounded-xl border border-blue-100 bg-white p-2.5 text-blue-700">
                  <Sparkles size={19} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Build a complete learning experience
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-slate-600">
                    Add presentations, study notes, revision questions,
                    assignments, videos, interactive games and
                    challenges to give students different ways to
                    understand this lesson.
                  </p>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* RESOURCE VIEWER */}

      <AnimatePresence>
        {viewingResource && (
          <ResourceViewerModal
            resource={viewingResource}
            onClose={() =>
              setViewingResource(null)
            }
          />
        )}
      </AnimatePresence>

      {/* SLIDES OPTIONS */}

      <AnimatePresence>
        {showSlideOptions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{
                opacity: 0,
                y: 18,
                scale: 0.98,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: 12,
              }}
              className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <div className="mb-2 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
                    <Presentation size={22} />
                  </div>

                  <h3 className="text-xl font-bold text-slate-900">
                    Add lesson slides
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Create a new presentation or upload a PowerPoint file.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setShowSlideOptions(false)
                  }
                  className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={openSlidesStudio}
                  className="rounded-2xl border border-violet-200 bg-violet-50/70 p-5 text-left transition hover:border-violet-400 hover:bg-violet-50"
                >
                  <Presentation
                    className="mb-4 text-violet-700"
                    size={25}
                  />

                  <span className="block text-sm font-bold text-slate-900">
                    Create New Slide
                  </span>

                  <span className="mt-2 block text-xs leading-5 text-slate-500">
                    Open Slides Studio and create a separate presentation for this lesson.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowSlideOptions(false);
                    setAddingCategory("slides");
                    setShowAddResource(true);
                  }}
                  className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 text-left transition hover:border-blue-400 hover:bg-blue-50"
                >
                  <Upload
                    className="mb-4 text-blue-700"
                    size={25}
                  />

                  <span className="block text-sm font-bold text-slate-900">
                    Upload Slides
                  </span>

                  <span className="mt-2 block text-xs leading-5 text-slate-500">
                    Attach an existing .ppt or .pptx file to this lesson.
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD RESOURCE */}

      <AnimatePresence>
        {showAddResource && (
          <AddResourceModal
            category={addingCategory}
            onClose={() =>
              setShowAddResource(false)
            }
            onSave={addResource}
            saving={savingResource}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* =========================================================
   MAIN TUTOR LESSON PLAN
========================================================= */

export default function TutorLessonPlan() {
  const navigate = useNavigate();

  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] =
    useState("all");

  const [subjectFilter, setSubjectFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [selectedLesson, setSelectedLesson] =
    useState(null);

  const [editingLesson, setEditingLesson] =
    useState(null);

  const [savingEdit, setSavingEdit] = useState(false);
  const [notification, setNotification] =
    useState(null);

  const notify = useCallback(
    (message, type = "success") => {
      setNotification({ message, type });
    },
    []
  );

  useEffect(() => {
    if (!notification) return;

    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [notification]);

  /* -------------------------------------------------------
     LOAD LESSONS
  ------------------------------------------------------- */

  const loadLessons = useCallback(
    async (showRefresh = false) => {
      const reference = getTutorReference();

      if (!reference) {
        setLoading(false);
        setRefreshing(false);

        notify(
          "Your tutor reference could not be found. Please sign in again.",
          "error"
        );

        return;
      }

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const data = await requestJson(
          `${API_BASE}/api/academy/tutor/lessons?${tutorQuery()}`
        );

        setLessons(getArrayFromResponse(data));
      } catch (err) {
        notify(
          err.message || "Unable to load your lessons.",
          "error"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  /* -------------------------------------------------------
     FILTER OPTIONS
  ------------------------------------------------------- */

  const classes = useMemo(
    () => [
      ...new Set(
        lessons
          .map((lesson) => getClassName(lesson))
          .filter(Boolean)
      ),
    ].sort(),
    [lessons]
  );

  const subjects = useMemo(
    () => [
      ...new Set(
        lessons
          .map((lesson) => getLessonSubject(lesson))
          .filter(Boolean)
      ),
    ].sort(),
    [lessons]
  );

  const filteredLessons = useMemo(() => {
    const query = search.trim().toLowerCase();

    return lessons.filter((lesson) => {
      const matchesSearch =
        !query ||
        getLessonTitle(lesson)
          .toLowerCase()
          .includes(query) ||
        getLessonSubject(lesson)
          .toLowerCase()
          .includes(query) ||
        getClassName(lesson)
          .toLowerCase()
          .includes(query) ||
        getDescription(lesson)
          .toLowerCase()
          .includes(query);

      const matchesClass =
        classFilter === "all" ||
        getClassName(lesson) === classFilter;

      const matchesSubject =
        subjectFilter === "all" ||
        getLessonSubject(lesson) === subjectFilter;

      const matchesStatus =
        statusFilter === "all" ||
        getLessonStatus(lesson) === statusFilter;

      return (
        matchesSearch &&
        matchesClass &&
        matchesSubject &&
        matchesStatus
      );
    });
  }, [
    lessons,
    search,
    classFilter,
    subjectFilter,
    statusFilter,
  ]);

  /* -------------------------------------------------------
     STATISTICS
  ------------------------------------------------------- */

  const stats = useMemo(() => {
    const published = lessons.filter(
      (lesson) =>
        getLessonStatus(lesson) === "published"
    ).length;

    const drafts = lessons.filter(
      (lesson) =>
        getLessonStatus(lesson) !== "published"
    ).length;

    const materials = lessons.reduce(
      (total, lesson) =>
        total +
        Number(
          lesson.resource_count ||
          lesson.resources?.length ||
          0
        ),
      0
    );

    return {
      total: lessons.length,
      published,
      drafts,
      materials,
    };
  }, [lessons]);

  /* -------------------------------------------------------
     CREATE LESSON
  ------------------------------------------------------- */

  const createLesson = () => {
    navigate("/academy/tutor/lessons/create");
  };

  /* -------------------------------------------------------
     DELETE LESSON
  ------------------------------------------------------- */

  const deleteLesson = async (lesson) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${getLessonTitle(lesson)}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await requestJson(
        `${lessonUrl(lesson.id)}?${tutorQuery()}`,
        {
          method: "DELETE",
          body: JSON.stringify({
            tutorReference: getTutorReference(),
            tutor_reference: getTutorReference(),
            reference: getTutorReference(),
          }),
        }
      );

      setLessons((previous) =>
        previous.filter(
          (item) =>
            String(item.id) !== String(lesson.id)
        )
      );

      if (
        selectedLesson &&
        String(selectedLesson.id) ===
          String(lesson.id)
      ) {
        setSelectedLesson(null);
      }

      notify(
        "Lesson deleted successfully.",
        "success"
      );
    } catch (err) {
      notify(
        err.message || "Unable to delete lesson.",
        "error"
      );
    }
  };

  /* -------------------------------------------------------
     UPDATE LESSON
  ------------------------------------------------------- */

  const saveLessonEdit = async (values) => {
    if (!editingLesson?.id) return;

    setSavingEdit(true);

    const reference = getTutorReference();

    try {
      const data = await requestJson(
        `${lessonUrl(editingLesson.id)}?${tutorQuery()}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            reference,
            tutorReference: reference,
            tutor_reference: reference,
            title: values.title,
            description: values.description,
            content: values.content,
            subject: values.subject,
            class_name: values.className,
            className: values.className,
            grade: values.className,
            status: values.status,
          }),
        }
      );

      const updated = getReturnedLesson(data);

      setLessons((previous) =>
        previous.map((item) =>
          String(item.id) ===
          String(editingLesson.id)
            ? {
                ...item,
                ...updated,
                ...values,
              }
            : item
        )
      );

      if (
        selectedLesson &&
        String(selectedLesson.id) ===
          String(editingLesson.id)
      ) {
        setSelectedLesson((previous) => ({
          ...previous,
          ...updated,
          ...values,
        }));
      }

      setEditingLesson(null);

      notify(
        "Lesson updated successfully.",
        "success"
      );
    } catch (err) {
      notify(
        err.message || "Unable to update lesson.",
        "error"
      );
    } finally {
      setSavingEdit(false);
    }
  };

  /* -------------------------------------------------------
     OPEN WORKSPACE
  ------------------------------------------------------- */

  if (selectedLesson) {
    return (
      <>
        <LessonWorkspace
          lesson={selectedLesson}
          onBack={() => setSelectedLesson(null)}
          onEdit={(lesson) =>
            setEditingLesson(lesson)
          }
          onRefreshLessons={() =>
            loadLessons(true)
          }
          notify={notify}
        />

        <AnimatePresence>
          {editingLesson && (
            <EditLessonModal
              lesson={editingLesson}
              onClose={() =>
                setEditingLesson(null)
              }
              onSave={saveLessonEdit}
              saving={savingEdit}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {notification && (
            <NotificationToast
              notification={notification}
            />
          )}
        </AnimatePresence>
      </>
    );
  }

  /* -------------------------------------------------------
     LESSON LIBRARY
  ------------------------------------------------------- */

  return (
    <div className="min-h-screen bg-[#edf3f9] text-slate-800">
      <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-6 lg:px-8">

        {/* PAGE HEADER */}

        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-700 shadow-sm">
              <Sparkles size={12} />
              Scholiqen Academy
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Teaching Studio
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
              Create, organise and manage your lessons and teaching
              materials in one workspace.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => loadLessons(true)}
              disabled={refreshing}
              className={secondaryButton}
            >
              <RefreshCw
                size={15}
                className={
                  refreshing ? "animate-spin" : ""
                }
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={createLesson}
              className={primaryButton}
            >
              <Plus size={16} />
              Create lesson
            </button>
          </div>
        </div>

        {/* FEATURE BANNER */}

        <div className="relative mb-8 overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-cyan-50 p-6 shadow-[0_5px_25px_rgba(30,64,175,0.045)] sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-2 text-blue-700">
                <GraduationCap size={19} />

                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                  Your teaching workspace
                </span>
              </div>

              <h2 className="text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
                Everything you need to prepare a great lesson.
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Keep your lesson plans, presentations, study notes,
                questions, videos and student activities organised
                together.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-blue-100 bg-white/80 p-4 shadow-sm">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-blue-700">
                <BookOpen size={25} />
              </div>

              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.total}
                </p>

                <p className="text-xs font-medium text-slate-500">
                  Total lessons
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="mb-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={BookOpen}
            label="Total lessons"
            value={stats.total}
            detail="Your lesson library"
          />

          <StatCard
            icon={CheckCircle2}
            label="Published lessons"
            value={stats.published}
            detail="Available lessons"
          />

          <StatCard
            icon={Clock3}
            label="Draft lessons"
            value={stats.drafts}
            detail="Still being prepared"
          />

          <StatCard
            icon={FileText}
            label="Teaching materials"
            value={stats.materials}
            detail="Files and learning resources"
          />
        </div>

        {/* LESSON LIBRARY */}

        <SectionHeading
          eyebrow="Your content"
          title="Lesson library"
          description="Find a lesson, update its information or open its Teaching Studio workspace."
          action={
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 shadow-sm">
              {filteredLessons.length} of {lessons.length} lessons
            </span>
          }
        />

        {/* SEARCH AND FILTERS */}

        <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_3px_15px_rgba(15,23,42,0.035)]">
          <div className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_repeat(3,minmax(140px,180px))]">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search lessons, subjects or classes..."
                className={`${inputClass} pl-11`}
              />
            </div>

            <select
              value={classFilter}
              onChange={(event) =>
                setClassFilter(event.target.value)
              }
              className={inputClass}
            >
              <option value="all">All classes</option>

              {classes.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              value={subjectFilter}
              onChange={(event) =>
                setSubjectFilter(event.target.value)
              }
              className={inputClass}
            >
              <option value="all">All subjects</option>

              {subjects.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              className={inputClass}
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        {/* LESSON GRID */}

        {loading ? (
          <div className="flex min-h-[350px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Loader2
              size={32}
              className="animate-spin text-blue-700"
            />

            <p className="mt-4 text-sm text-slate-500">
              Loading your lessons...
            </p>
          </div>
        ) : filteredLessons.length === 0 ? (
          lessons.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Your lesson library is ready"
              description="Create your first lesson to start organising presentations, notes, questions, videos and other teaching materials."
              action={
                <button
                  type="button"
                  onClick={createLesson}
                  className={primaryButton}
                >
                  <Plus size={16} />
                  Create your first lesson
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No matching lessons"
              description="Try changing your search or filters to find the lesson you are looking for."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setClassFilter("all");
                    setSubjectFilter("all");
                    setStatusFilter("all");
                  }}
                  className={secondaryButton}
                >
                  Clear filters
                </button>
              }
            />
          )
        ) : (
          <motion.div
            layout
            className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            <AnimatePresence>
              {filteredLessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  onOpen={setSelectedLesson}
                  onEdit={setEditingLesson}
                  onDelete={deleteLesson}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* BOTTOM INFORMATION */}

        <div className="mt-10 flex flex-col justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>Scholiqen Academy · Teaching Studio</p>

          <p>
            Organise your lessons. Prepare your students. Teach better.
          </p>
        </div>
      </div>

      {/* EDIT MODAL */}

      <AnimatePresence>
        {editingLesson && (
          <EditLessonModal
            lesson={editingLesson}
            onClose={() =>
              setEditingLesson(null)
            }
            onSave={saveLessonEdit}
            saving={savingEdit}
          />
        )}
      </AnimatePresence>

      {/* NOTIFICATION */}

      <AnimatePresence>
        {notification && (
          <NotificationToast
            notification={notification}
          />
        )}
      </AnimatePresence>
    </div>
  );
}