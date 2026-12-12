import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ExternalLink,
  File,
  FileText,
  Filter,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Layers3,
  Library,
  Loader2,
  Play,
  PlayCircle,
  Presentation,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trophy,
  Video,
  X,
  AlertCircle,
  ClipboardList,
  BookText,
} from "lucide-react";

import {
  useNavigate,
  useOutletContext,
} from "react-router-dom";

/* ============================================================
   CONFIGURATION
============================================================ */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const AUTH_TOKEN_KEY = "scholiqen_academy_token";
const AUTH_USER_KEY = "scholiqen_academy_user";

/* ============================================================
   TEXT HELPERS
============================================================ */

const normalizeText = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");

const normalizeClass = (value) => {
  const text = normalizeText(value);

  if (!text) return "";

  return text
    .replace(/^class\s+/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
};

const normalizeSubject = (value) => {
  const text = normalizeText(value);

  if (!text) return "";

  const lower = text.toLowerCase();

  const aliases = {
    maths: "Mathematics",
    math: "Mathematics",
    mathematics: "Mathematics",

    english: "English Language",
    "english studies": "English Language",
    "english language": "English Language",

    ict: "Computer Studies",
    "computer science": "Computer Studies",
    "computer studies": "Computer Studies",

    biology: "Biology",
    chemistry: "Chemistry",
    physics: "Physics",

    "basic science": "Basic Science",
    "basic technology": "Basic Technology",

    civic: "Civic Education",
    "civic education": "Civic Education",

    crs: "Christian Religious Studies",
    "christian religious studies":
      "Christian Religious Studies",

    irs: "Islamic Religious Studies",
    "islamic religious studies":
      "Islamic Religious Studies",

    phe: "Physical and Health Education",
    "physical education":
      "Physical and Health Education",
    "physical and health education":
      "Physical and Health Education",

    cca: "Cultural and Creative Arts",
    "cultural and creative arts":
      "Cultural and Creative Arts",

    economics: "Economics",
    geography: "Geography",
    government: "Government",
    commerce: "Commerce",

    literature: "Literature in English",
    "literature in english":
      "Literature in English",

    accounting: "Financial Accounting",
    "financial accounting":
      "Financial Accounting",
  };

  return aliases[lower] || text;
};

/* ============================================================
   STUDENT SESSION
============================================================ */

const getStudentFromStorage = () => {
  const keys = [
    AUTH_USER_KEY,
    "scholiqen_student",
    "academyStudent",
    "student",
    "scholiqen_user",
  ];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      const parsed = JSON.parse(raw);
      const user = parsed?.user || parsed;

      if (user && typeof user === "object") {
        return user;
      }
    } catch (error) {
      console.error(`Unable to read ${key}:`, error);
    }
  }

  return null;
};

const getStudentClass = (student) => {
  if (!student) return "";

  return (
    student.grade ||
    student.class ||
    student.className ||
    student.gradeLevel ||
    student.grade_level ||
    student.studentClass ||
    student.student_class ||
    student.enrolledClass ||
    student.enrolled_class ||
    ""
  );
};

const getStudentName = (student) => {
  if (!student) return "Student";

  return (
    student.fullName ||
    student.full_name ||
    student.firstName ||
    student.first_name ||
    student.name ||
    student.username ||
    "Student"
  );
};

const getStudentSubjects = (student) => {
  if (!student) return [];

  const possibleSubjects =
    student.subjects ||
    student.subject ||
    student.enrolledSubjects ||
    student.enrolled_subjects ||
    student.registeredSubjects ||
    student.registered_subjects ||
    [];

  if (Array.isArray(possibleSubjects)) {
    return possibleSubjects
      .map((subject) => {
        if (typeof subject === "string") {
          return normalizeSubject(subject);
        }

        return normalizeSubject(
          subject?.name ||
          subject?.subject ||
          subject?.title ||
          ""
        );
      })
      .filter(Boolean);
  }

  if (typeof possibleSubjects === "string") {
    return possibleSubjects
      .split(",")
      .map(normalizeSubject)
      .filter(Boolean);
  }

  return [];
};

/* ============================================================
   RESOURCE HELPERS
============================================================ */

const getResourceId = (resource) =>
  resource?.id ||
  resource?.presentation_id ||
  resource?.presentationId ||
  resource?.resource_id ||
  resource?.resourceId ||
  resource?.lesson_id ||
  resource?.lessonId ||
  "";

const getLessonTitle = (lesson) =>
  normalizeText(
    lesson?.title ||
    lesson?.name ||
    lesson?.resource_title ||
    lesson?.resourceTitle ||
    lesson?.file_name ||
    lesson?.fileName ||
    "Untitled learning material"
  );

const getLessonSubject = (lesson) =>
  normalizeSubject(
    lesson?.subject ||
    lesson?.subject_name ||
    lesson?.subjectName ||
    lesson?.category ||
    lesson?.category_name ||
    ""
  );

const getLessonDescription = (lesson) =>
  normalizeText(
    lesson?.description ||
    lesson?.content ||
    lesson?.summary ||
    lesson?.learning_objectives ||
    lesson?.learningObjectives ||
    ""
  );

const getResourceTopic = (resource) =>
  normalizeText(
    resource?.topic_name ||
    resource?.topicName ||
    resource?.topic_title ||
    resource?.topicTitle ||
    resource?.topic ||
    resource?.chapter_name ||
    resource?.chapterName ||
    resource?.chapter_title ||
    resource?.chapterTitle ||
    resource?.chapter ||
    resource?.unit_name ||
    resource?.unitName ||
    resource?.unit_title ||
    resource?.unitTitle ||
    resource?.unit ||
    resource?.module_name ||
    resource?.moduleName ||
    resource?.module ||
    ""
  );

const getLessonClass = (lesson) =>
  lesson?.class ||
  lesson?.class_name ||
  lesson?.className ||
  lesson?.grade ||
  lesson?.grade_level ||
  lesson?.gradeLevel ||
  lesson?.student_class ||
  lesson?.studentClass ||
  "";

const resolveMediaUrl = (url) => {
  if (!url) return "";

  const value = String(url).trim();

  if (!value) return "";

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("blob:") ||
    value.startsWith("data:")
  ) {
    return value;
  }

  if (value.startsWith("/")) {
    return `${API_URL}${value}`;
  }

  return `${API_URL}/${value}`;
};

const getLessonUrl = (lesson) => {
  const url =
    lesson?.resource_link ||
    lesson?.resourceLink ||
    lesson?.resource_url ||
    lesson?.resourceUrl ||
    lesson?.video_url ||
    lesson?.videoUrl ||
    lesson?.file_url ||
    lesson?.fileUrl ||
    lesson?.document_url ||
    lesson?.documentUrl ||
    lesson?.presentation_url ||
    lesson?.presentationUrl ||
    lesson?.external_url ||
    lesson?.externalUrl ||
    lesson?.url ||
    lesson?.src ||
    "";

  return resolveMediaUrl(url);
};

const getLessonThumbnail = (lesson) =>
  resolveMediaUrl(
    lesson?.thumbnail_url ||
    lesson?.thumbnailUrl ||
    lesson?.thumbnail ||
    lesson?.poster ||
    lesson?.image_url ||
    lesson?.imageUrl ||
    ""
  );

/* ============================================================
   TUTOR PRESENTATION RESPONSE HELPERS
============================================================ */

/*
  The student slides endpoint may return presentations in
  different response wrappers.

  This helper safely extracts the actual array.
*/

const extractPresentationList = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }

  const possibleLists = [
    payload?.presentations,
    payload?.slides,
    payload?.data?.presentations,
    payload?.data?.slides,
    payload?.data,
    payload?.results,
  ];

  return (
    possibleLists.find(Array.isArray) || []
  );
};

/*
  Convert tutor presentations into the same resource structure
  used by the existing student learning catalogue.

  This allows the existing subject, topic and material cards
  to display tutor slides without redesigning the page.
*/
const normalizeStudentPresentation = (presentation) => {
  const id =
    presentation?.id ||
    presentation?.presentation_id ||
    presentation?.presentationId ||
    "";

  return {
    ...presentation,

    id,

    title:
      presentation?.title ||
      presentation?.presentationTitle ||
      presentation?.presentation_title ||
      "Untitled presentation",

    subject:
      presentation?.subject ||
      presentation?.subject_name ||
      presentation?.subjectName ||
      presentation?.subject_title ||
      "",

    grade:
      presentation?.grade ||
      presentation?.class ||
      presentation?.className ||
      presentation?.class_name ||
      presentation?.grade_level ||
      "",

    className:
      presentation?.className ||
      presentation?.class_name ||
      presentation?.class ||
      presentation?.grade ||
      "",

    topic:
      presentation?.topic ||
      presentation?.topic_name ||
      presentation?.topicName ||
      presentation?.topic_title ||
      "Tutor presentations",

    resource_type: "presentation",
    resourceType: "presentation",
    type: "presentation",

    status: presentation?.status || "published",

    slides: Array.isArray(presentation?.slides)
      ? presentation.slides
      : [],

    publishedAt:
      presentation?.publishedAt ||
      presentation?.published_at ||
      null,

    createdAt:
      presentation?.createdAt ||
      presentation?.created_at ||
      null,
  };
};
const getResourceTypeKey = (lesson) => {
  return getLessonType(lesson);
};

/* ============================================================
   RESOURCE TYPE DETECTION
============================================================ */

const getLessonType = (lesson) => {
  const rawType = normalizeText(
    lesson?.resource_type ||
    lesson?.resourceType ||
    lesson?.file_type ||
    lesson?.fileType ||
    lesson?.type ||
    lesson?.activity_type ||
    lesson?.activityType ||
    lesson?.mime_type ||
    lesson?.mimeType ||
    ""
  ).toLowerCase();

  const url = getLessonUrl(lesson).toLowerCase();

  const fileName = normalizeText(
    lesson?.file_name ||
    lesson?.fileName ||
    lesson?.title ||
    ""
  ).toLowerCase();

  if (
    rawType.includes("video") ||
    rawType.includes("mp4") ||
    rawType.includes("webm") ||
    rawType.includes("mov") ||
    /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url)
  ) {
    return "video";
  }

  if (
    rawType.includes("presentation") ||
    rawType.includes("powerpoint") ||
    rawType.includes("slide") ||
    /\.(ppt|pptx)(\?|#|$)/i.test(url) ||
    /\.(ppt|pptx)$/i.test(fileName)
  ) {
    return "presentation";
  }

  if (
    rawType.includes("pdf") ||
    /\.pdf(\?|#|$)/i.test(url) ||
    fileName.endsWith(".pdf")
  ) {
    return "pdf";
  }

  if (
    rawType.includes("quiz") ||
    rawType.includes("question") ||
    rawType.includes("mcq") ||
    rawType.includes("assessment") ||
    rawType.includes("test")
  ) {
    return "questions";
  }

  if (
    rawType.includes("game") ||
    rawType.includes("puzzle")
  ) {
    return "game";
  }

  if (
    rawType.includes("challenge") ||
    rawType.includes("competition")
  ) {
    return "challenge";
  }

  if (
    rawType.includes("assignment") ||
    rawType.includes("task")
  ) {
    return "assignment";
  }

  if (
    rawType.includes("document") ||
    rawType.includes("word") ||
    /\.(doc|docx)(\?|#|$)/i.test(url) ||
    /\.(doc|docx)$/i.test(fileName)
  ) {
    return "document";
  }

  if (
    rawType.includes("note") ||
    rawType.includes("text") ||
    rawType.includes("reading") ||
    rawType.includes("lesson")
  ) {
    return "reading";
  }

  if (
    rawType.includes("link") ||
    rawType.includes("url") ||
    lesson?.external_url ||
    lesson?.externalUrl
  ) {
    return "link";
  }

  return getLessonUrl(lesson) ? "video" : "reading";
};

const RESOURCE_CONFIG = {
  video: {
    label: "Video lesson",
    shortLabel: "Videos",
    icon: Video,
    color: "text-blue-700",
    background: "bg-blue-50",
    border: "border-blue-100",
  },

  presentation: {
    label: "Presentation slides",
    shortLabel: "Slides",
    icon: Presentation,
    color: "text-amber-700",
    background: "bg-amber-50",
    border: "border-amber-100",
  },

  pdf: {
    label: "PDF material",
    shortLabel: "PDFs",
    icon: FileText,
    color: "text-rose-700",
    background: "bg-rose-50",
    border: "border-rose-100",
  },

  document: {
    label: "Document",
    shortLabel: "Documents",
    icon: File,
    color: "text-indigo-700",
    background: "bg-indigo-50",
    border: "border-indigo-100",
  },

  reading: {
    label: "Study notes",
    shortLabel: "Study notes",
    icon: BookMarked,
    color: "text-emerald-700",
    background: "bg-emerald-50",
    border: "border-emerald-100",
  },

  questions: {
    label: "Questions and assessment",
    shortLabel: "Questions",
    icon: ClipboardList,
    color: "text-violet-700",
    background: "bg-violet-50",
    border: "border-violet-100",
  },

  game: {
    label: "Learning game",
    shortLabel: "Games",
    icon: Gamepad2,
    color: "text-orange-700",
    background: "bg-orange-50",
    border: "border-orange-100",
  },

  challenge: {
    label: "Learning challenge",
    shortLabel: "Challenges",
    icon: Trophy,
    color: "text-amber-700",
    background: "bg-amber-50",
    border: "border-amber-100",
  },

  assignment: {
    label: "Assignment",
    shortLabel: "Assignments",
    icon: BookText,
    color: "text-cyan-700",
    background: "bg-cyan-50",
    border: "border-cyan-100",
  },

  link: {
    label: "External resource",
    shortLabel: "Links",
    icon: ExternalLink,
    color: "text-slate-700",
    background: "bg-slate-100",
    border: "border-slate-200",
  },
};

const getLessonTypeLabel = (lesson) =>
  RESOURCE_CONFIG[getLessonType(lesson)]?.label ||
  "Learning material";

/* ============================================================
   PROGRESS HELPERS
============================================================ */

const getLessonStatus = (lesson) => {
  const completed =
    lesson?.completed === true ||
    lesson?.completed === 1 ||
    lesson?.completed === "1" ||
    String(lesson?.completed).toLowerCase() === "true" ||
    Boolean(lesson?.completed_at || lesson?.completedAt);

  if (completed) return "completed";

  const progress = Number(
    lesson?.progress_percentage ??
    lesson?.progressPercentage ??
    lesson?.progress ??
    lesson?.completion_percentage ??
    0
  );

  if (progress > 0) return "in-progress";

  return "not-started";
};

const getLessonProgress = (lesson) => {
  if (getLessonStatus(lesson) === "completed") {
    return 100;
  }

  return Math.min(
    100,
    Math.max(
      0,
      Number(
        lesson?.progress_percentage ??
        lesson?.progressPercentage ??
        lesson?.progress ??
        lesson?.completion_percentage ??
        0
      ) || 0
    )
  );
};

const STATUS_CONFIG = {
  completed: {
    label: "Completed",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
  },

  "in-progress": {
    label: "In progress",
    className: "border-amber-200 bg-amber-50 text-amber-700",
    icon: Clock3,
  },

  "not-started": {
    label: "Not started",
    className: "border-slate-200 bg-slate-50 text-slate-600",
    icon: PlayCircle,
  },
};

/* ============================================================
   DATE AND DURATION
============================================================ */

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getLessonDate = (lesson) =>
  lesson?.published_at ||
  lesson?.publishedAt ||
  lesson?.created_at ||
  lesson?.createdAt ||
  lesson?.uploaded_at ||
  lesson?.uploadedAt ||
  "";

const getLessonDuration = (lesson) => {
  const value =
    lesson?.duration_minutes ??
    lesson?.durationMinutes ??
    lesson?.duration ??
    lesson?.estimated_duration ??
    lesson?.estimatedDuration ??
    "";

  if (!value) return "";

  if (typeof value === "string") return value;

  const minutes = Number(value);

  if (!Number.isFinite(minutes) || minutes <= 0) {
    return "";
  }

  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return remaining
      ? `${hours}h ${remaining}m`
      : `${hours}h`;
  }

  return `${minutes} min`;
};

/* ============================================================
   SUBJECT VISUALS
============================================================ */

const SUBJECT_VISUALS = [
  {
    match: ["mathematics", "math"],
    icon: Activity,
    color: "blue",
    description: "Numbers, calculations and problem solving.",
  },
  {
    match: ["english", "literature"],
    icon: BookOpen,
    color: "indigo",
    description: "Language, communication and literature.",
  },
  {
    match: ["physics"],
    icon: FlaskConical,
    color: "violet",
    description: "Understand how the physical world works.",
  },
  {
    match: ["chemistry"],
    icon: FlaskConical,
    color: "emerald",
    description: "Explore matter, reactions and experiments.",
  },
  {
    match: ["biology"],
    icon: Activity,
    color: "green",
    description: "Explore living things and life processes.",
  },
  {
    match: ["economics", "commerce"],
    icon: Layers3,
    color: "amber",
    description: "Understand resources, trade and markets.",
  },
  {
    match: ["government", "civic"],
    icon: GraduationCap,
    color: "blue",
    description: "Learn about society, government and citizenship.",
  },
  {
    match: ["geography"],
    icon: Library,
    color: "cyan",
    description: "Explore places, environments and the earth.",
  },
];

const getSubjectVisual = (subject) => {
  const lower = subject.toLowerCase();

  return (
    SUBJECT_VISUALS.find((item) =>
      item.match.some((word) => lower.includes(word))
    ) || {
      icon: BookOpen,
      color: "blue",
      description: "Explore lessons and learning materials.",
    }
  );
};

const SUBJECT_COLORS = {
  blue: {
    icon: "bg-blue-50 text-blue-700 border-blue-100",
    accent: "bg-blue-600",
    soft: "bg-blue-50",
    text: "text-blue-700",
  },
  indigo: {
    icon: "bg-indigo-50 text-indigo-700 border-indigo-100",
    accent: "bg-indigo-600",
    soft: "bg-indigo-50",
    text: "text-indigo-700",
  },
  violet: {
    icon: "bg-violet-50 text-violet-700 border-violet-100",
    accent: "bg-violet-600",
    soft: "bg-violet-50",
    text: "text-violet-700",
  },
  emerald: {
    icon: "bg-emerald-50 text-emerald-700 border-emerald-100",
    accent: "bg-emerald-600",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
  },
  green: {
    icon: "bg-green-50 text-green-700 border-green-100",
    accent: "bg-green-600",
    soft: "bg-green-50",
    text: "text-green-700",
  },
  amber: {
    icon: "bg-amber-50 text-amber-700 border-amber-100",
    accent: "bg-amber-600",
    soft: "bg-amber-50",
    text: "text-amber-700",
  },
  cyan: {
    icon: "bg-cyan-50 text-cyan-700 border-cyan-100",
    accent: "bg-cyan-600",
    soft: "bg-cyan-50",
    text: "text-cyan-700",
  },
};

/* ============================================================
   REUSABLE UI
============================================================ */

function StatusBadge({ lesson }) {
  const status = getLessonStatus(lesson);
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${config.className}`}>
      <Icon size={12} />
      {config.label}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F7F8FC]">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white shadow-sm">
          <Loader2 size={27} className="animate-spin text-blue-700" />
        </div>
        <p className="text-sm font-medium text-slate-500">
          Preparing your learning centre...
        </p>
      </div>
    </div>
  );
}

function EmptyState({
  icon: Icon = Library,
  title,
  description,
  action,
  onAction,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700">
        <Icon size={29} />
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-900">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
        {description}
      </p>

      {action && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-800"
        >
          {action}
        </button>
      )}
    </div>
  );
}

function PageHeading({
  eyebrow,
  title,
  description,
  children,
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
      <div>
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
          <GraduationCap size={17} />
          {eyebrow}
        </div>

        <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
          {title}
        </h1>

        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {children}
    </div>
  );
}

/* ============================================================
   SUBJECT CARD
============================================================ */

function SubjectCard({
  subject,
  resources,
  onClick,
}) {
  const visual = getSubjectVisual(subject);
  const colors = SUBJECT_COLORS[visual.color];
  const Icon = visual.icon;

  const completed = resources.filter(
    (item) => getLessonStatus(item) === "completed"
  ).length;

  const topicCount = new Set(
    resources
      .map(getResourceTopic)
      .filter(Boolean)
      .map((topic) => topic.toLowerCase())
  ).size;

  const progress = resources.length
    ? Math.round((completed / resources.length) * 100)
    : 0;

  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      onClick={onClick}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left shadow-sm shadow-slate-200/50 transition hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/50"
    >
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${colors.icon}`}>
            <Icon size={23} />
          </div>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-500">
            {resources.length} materials
          </span>
        </div>

        <h3 className="mt-5 text-lg font-black text-slate-900 transition group-hover:text-blue-700">
          {subject}
        </h3>

        <p className="mt-2 min-h-[40px] text-xs leading-5 text-slate-500">
          {visual.description}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-lg font-black text-slate-900">
              {topicCount}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500">
              Topics identified
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-lg font-black text-slate-900">
              {completed}
            </p>
            <p className="mt-0.5 text-[10px] font-medium text-slate-500">
              Completed items
            </p>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-[10px]">
            <span className="font-medium text-slate-500">
              Learning progress
            </span>
            <span className={`font-bold ${colors.text}`}>
              {progress}%
            </span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${colors.accent} transition-all`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 sm:px-6">
        <span className="text-xs font-extrabold text-blue-700">
          Explore subject
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-700 transition group-hover:bg-blue-700 group-hover:text-white">
          <ArrowRight size={16} />
        </span>
      </div>
    </motion.button>
  );
}

/* ============================================================
   TOPIC CARD
============================================================ */

function TopicCard({
  topic,
  resources,
  onClick,
}) {
  const completed = resources.filter(
    (item) => getLessonStatus(item) === "completed"
  ).length;

  const progress = resources.length
    ? Math.round((completed / resources.length) * 100)
    : 0;

  const availableTypes = [
    ...new Set(resources.map(getLessonType)),
  ];

  const typeIcons = availableTypes
    .slice(0, 4)
    .map((type) => ({
      type,
      config: RESOURCE_CONFIG[type] || RESOURCE_CONFIG.reading,
    }));

  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      onClick={onClick}
      className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/50"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
          <BookOpen size={21} />
        </div>

        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-500">
          {resources.length} {resources.length === 1 ? "item" : "items"}
        </span>
      </div>

      <h3 className="mt-4 text-base font-extrabold leading-6 text-slate-900 transition group-hover:text-blue-700">
        {topic}
      </h3>

      <p className="mt-2 text-xs leading-5 text-slate-500">
        Study the available lessons and materials for this topic.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {typeIcons.length ? (
          typeIcons.map(({ type, config }) => {
            const Icon = config.icon;

            return (
              <span
                key={type}
                title={config.label}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border ${config.background} ${config.border} ${config.color}`}
              >
                <Icon size={15} />
              </span>
            );
          })
        ) : (
          <span className="text-[10px] text-slate-400">
            No materials yet
          </span>
        )}
      </div>

      <div className="mt-auto pt-5">
        <div className="mb-2 flex items-center justify-between text-[10px]">
          <span className="text-slate-500">Topic progress</span>
          <span className="font-bold text-blue-700">{progress}%</span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-xs font-bold text-blue-700">
            Open topic
          </span>
          <ChevronRight
            size={17}
            className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700"
          />
        </div>
      </div>
    </motion.button>
  );
}

/* ============================================================
   LEARNING MATERIAL CARD
============================================================ */

function MaterialCard({
  lesson,
  onOpen,
}) {
  const type = getLessonType(lesson);
  const config = RESOURCE_CONFIG[type] || RESOURCE_CONFIG.reading;
  const Icon = config.icon;
  const thumbnail = getLessonThumbnail(lesson);
  const duration = getLessonDuration(lesson);
  const date = formatDate(getLessonDate(lesson));

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-blue-200 hover:shadow-lg hover:shadow-blue-100/40"
    >
      <div className="flex gap-4 p-4 sm:p-5">
        <div className="relative flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-32">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={getLessonTitle(lesson)}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className={`flex h-full w-full items-center justify-center ${config.background} ${config.color}`}>
              <Icon size={29} />
            </div>
          )}

          {type === "video" && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/10">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-blue-700 shadow">
                <Play size={15} fill="currentColor" />
              </span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${config.background} ${config.border} ${config.color}`}>
              <Icon size={12} />
              {config.label}
            </span>

            <StatusBadge lesson={lesson} />
          </div>

          <h3 className="line-clamp-2 text-sm font-extrabold leading-5 text-slate-900 transition group-hover:text-blue-700">
            {getLessonTitle(lesson)}
          </h3>

          {getLessonDescription(lesson) && (
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
              {getLessonDescription(lesson)}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-[10px] text-slate-400">
            {duration && (
              <span className="inline-flex items-center gap-1">
                <Clock3 size={12} />
                {duration}
              </span>
            )}

            {date && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} />
                {date}
              </span>
            )}

            {(lesson?.tutor_name || lesson?.tutorName) && (
              <span className="inline-flex items-center gap-1">
                <GraduationCap size={12} />
                {lesson.tutor_name || lesson.tutorName}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(lesson)}
          className="hidden h-10 w-10 shrink-0 items-center justify-center self-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:flex"
          title="Open material"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="border-t border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${getLessonProgress(lesson)}%` }}
            />
          </div>

          <span className="text-[10px] font-bold text-slate-500">
            {getLessonProgress(lesson)}%
          </span>

          <button
            type="button"
            onClick={() => onOpen(lesson)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-[10px] font-extrabold text-white transition hover:bg-blue-800"
          >
            {getLessonStatus(lesson) === "completed"
              ? "Review"
              : "Open"}
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}

/* ============================================================
   MAIN STUDENT LEARNING PAGE
============================================================ */

export default function StudentLessons() {
  const navigate = useNavigate();
  const outletContext = useOutletContext() || {};

  const studentFromContext =
    outletContext?.student ||
    outletContext?.user ||
    null;

  const [student, setStudent] = useState(
    () => studentFromContext || getStudentFromStorage()
  );

  const [lessons, setLessons] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [currentView, setCurrentView] = useState("subjects");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");

  const [selectedType, setSelectedType] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  /* ==========================================================
     STUDENT CONTEXT
  ========================================================== */

  useEffect(() => {
    if (studentFromContext) {
      setStudent(studentFromContext);
    }
  }, [studentFromContext]);

  const studentClass = useMemo(
    () => getStudentClass(student),
    [student]
  );

  const normalizedStudentClass = useMemo(
    () => normalizeClass(studentClass),
    [studentClass]
  );

  const studentName = useMemo(
    () => getStudentName(student),
    [student]
  );

  /* ==========================================================
     FETCH STUDENT RESOURCES AND TUTOR PRESENTATIONS
  ========================================================== */

  const fetchLessons = useCallback(
    async ({ showRefresh = false } = {}) => {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      const currentStudent =
        studentFromContext ||
        student ||
        getStudentFromStorage();

      const currentClass = getStudentClass(currentStudent);
      const normalizedClass = normalizeClass(currentClass);

      if (!token) {
        setError(
          "Your student session has expired. Please log in again."
        );
        setLessons([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (!currentClass) {
        setError(
          "Your registered class could not be identified. Please contact your school administrator."
        );
        setLessons([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      try {
        if (showRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const params = new URLSearchParams();
        params.set("class", currentClass);

        const requestHeaders = {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "x-academy-token": token,
        };

        /*
          Fetch both endpoints together.

          1. Normal learning resources
          2. Published tutor presentations

          If the presentation request fails, the normal learning
          resources will still be displayed.
        */

        const [resourcesResult, presentationsResult] =
          await Promise.allSettled([
            fetch(
              `${API_URL}/api/academy/student/resources?${params.toString()}`,
              {
                method: "GET",
                headers: requestHeaders,
                credentials: "include",
              }
            ),

            fetch(
              `${API_URL}/api/academy/student/slides`,
              {
                method: "GET",
                headers: requestHeaders,
                credentials: "include",
              }
            ),
          ]);

        /* ================================================
           NORMAL STUDENT RESOURCES
        ================================================ */

        if (resourcesResult.status === "rejected") {
          throw resourcesResult.reason;
        }

        const resourcesResponse = resourcesResult.value;

        const resourcesContentType =
          resourcesResponse.headers.get("content-type") || "";

        let resourcesPayload;

        if (resourcesContentType.includes("application/json")) {
          resourcesPayload = await resourcesResponse.json();
        } else {
          const responseText = await resourcesResponse.text();

          throw new Error(
            responseText ||
            `The learning resources endpoint returned an unexpected response (${resourcesResponse.status}).`
          );
        }

        if (!resourcesResponse.ok) {
          throw new Error(
            resourcesPayload?.message ||
            resourcesPayload?.error ||
            `Unable to load learning materials (${resourcesResponse.status}).`
          );
        }

        const rawResources = Array.isArray(resourcesPayload)
          ? resourcesPayload
          : Array.isArray(resourcesPayload?.resources)
            ? resourcesPayload.resources
            : Array.isArray(resourcesPayload?.lessons)
              ? resourcesPayload.lessons
              : Array.isArray(resourcesPayload?.data)
                ? resourcesPayload.data
                : Array.isArray(resourcesPayload?.results)
                  ? resourcesPayload.results
                  : [];

        const classFilteredResources = rawResources.filter(
          (resource) => {
            const resourceClass = normalizeClass(
              getLessonClass(resource)
            );

            if (!resourceClass) return true;

            return resourceClass === normalizedClass;
          }
        );

        /* ================================================
           PUBLISHED TUTOR PRESENTATIONS
        ================================================ */

        let presentations = [];

        if (presentationsResult.status === "fulfilled") {
          try {
            const presentationsResponse =
              presentationsResult.value;

            const presentationsContentType =
              presentationsResponse.headers.get("content-type") || "";

            let presentationsPayload;

            if (presentationsContentType.includes("application/json")) {
              presentationsPayload =
                await presentationsResponse.json();
            } else {
              const responseText =
                await presentationsResponse.text();

              throw new Error(
                responseText ||
                `The student slides endpoint returned an unexpected response (${presentationsResponse.status}).`
              );
            }

            if (!presentationsResponse.ok) {
              throw new Error(
                presentationsPayload?.message ||
                presentationsPayload?.error ||
                `Unable to load tutor presentations (${presentationsResponse.status}).`
              );
            }

            const rawPresentations =
              extractPresentationList(presentationsPayload);

            presentations = rawPresentations
              .map(normalizeStudentPresentation)
              .filter((presentation) => {
                const presentationId =
                  getResourceId(presentation);

                const status = normalizeText(
                  presentation.status
                ).toLowerCase();

                const presentationClass = normalizeClass(
                  getLessonClass(presentation)
                );

                const isPublished =
                  !status || status === "published";

                const matchesClass =
                  !presentationClass ||
                  presentationClass === normalizedClass;

                return (
                  Boolean(presentationId) &&
                  isPublished &&
                  matchesClass
                );
              });

          } catch (presentationError) {
            console.error(
              "Student tutor presentations fetch error:",
              presentationError
            );

            /*
              Do not block normal learning resources when the
              presentation endpoint has a problem.
            */

            presentations = [];
          }
        } else {
          console.error(
            "Student presentations request failed:",
            presentationsResult.reason
          );
        }

        /* ================================================
           COMBINE BOTH RESOURCE TYPES
        ================================================ */

        const combinedLessons = [
          ...classFilteredResources,
          ...presentations,
        ];

        /*
          Prevent duplicate entries if a presentation has also
          been returned by the normal resources endpoint.
        */

        const uniqueLessons = Array.from(
          new Map(
            combinedLessons.map((lesson, index) => {
              const id = getResourceId(lesson);

              const type = getResourceTypeKey(lesson);

              const uniqueKey = id
                ? `${type}-${id}`
                : `${type}-${getLessonTitle(lesson)}-${index}`;

              return [uniqueKey, lesson];
            })
          ).values()
        );

        setLessons(uniqueLessons);

        console.log("Student learning catalogue loaded:", {
          resources: classFilteredResources.length,
          presentations: presentations.length,
          total: uniqueLessons.length,
        });

      } catch (fetchError) {
        console.error(
          "Student learning resources fetch error:",
          fetchError
        );

        setError(
          fetchError?.message ||
          "Unable to load your learning materials."
        );

        setLessons([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      student,
      studentFromContext,
    ]
  );

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  /* ==========================================================
     SUBJECT CATALOGUE
  ========================================================== */

  const subjects = useMemo(() => {
    const enrolledSubjects = getStudentSubjects(student);

    const resourceSubjects = lessons
      .map(getLessonSubject)
      .filter(Boolean);

    return Array.from(
      new Set([
        ...enrolledSubjects,
        ...resourceSubjects,
      ])
    ).sort((a, b) => a.localeCompare(b));
  }, [lessons, student]);

  const subjectResources = useMemo(() => {
    if (!selectedSubject) return [];

    return lessons.filter(
      (lesson) =>
        normalizeSubject(getLessonSubject(lesson)) ===
        normalizeSubject(selectedSubject)
    );
  }, [lessons, selectedSubject]);

  /* ==========================================================
     TOPIC CATALOGUE
  ========================================================== */

  const topics = useMemo(() => {
    const grouped = new Map();

    subjectResources.forEach((resource) => {
      const topicName = getResourceTopic(resource);

      if (!topicName) return;

      const key = topicName.toLowerCase();

      if (!grouped.has(key)) {
        grouped.set(key, {
          name: topicName,
          resources: [],
        });
      }

      grouped.get(key).resources.push(resource);
    });

    return Array.from(grouped.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [subjectResources]);

  const selectedTopicData = useMemo(() => {
    if (!selectedTopic) return null;

    return topics.find(
      (topic) =>
        topic.name.toLowerCase() === selectedTopic.toLowerCase()
    ) || null;
  }, [topics, selectedTopic]);

  const topicResources = selectedTopicData?.resources || [];

  /* ==========================================================
     STATISTICS
  ========================================================== */

  const statistics = useMemo(() => {
    const completed = lessons.filter(
      (lesson) => getLessonStatus(lesson) === "completed"
    ).length;

    const inProgress = lessons.filter(
      (lesson) => getLessonStatus(lesson) === "in-progress"
    ).length;

    const total = lessons.length;

    return {
      total,
      completed,
      inProgress,
      notStarted: Math.max(0, total - completed - inProgress),
      percentage: total
        ? Math.round((completed / total) * 100)
        : 0,
    };
  }, [lessons]);

  /* ==========================================================
     SEARCH
  ========================================================== */

  const filteredSubjects = useMemo(() => {
    const query = normalizeText(search).toLowerCase();

    if (!query) return subjects;

    return subjects.filter((subject) =>
      subject.toLowerCase().includes(query)
    );
  }, [subjects, search]);

  const filteredTopics = useMemo(() => {
    const query = normalizeText(search).toLowerCase();

    if (!query) return topics;

    return topics.filter((topic) =>
      topic.name.toLowerCase().includes(query)
    );
  }, [topics, search]);

  const filteredTopicResources = useMemo(() => {
    const query = normalizeText(search).toLowerCase();

    return topicResources.filter((lesson) => {
      const title = getLessonTitle(lesson).toLowerCase();
      const description = getLessonDescription(lesson).toLowerCase();

      const matchesSearch =
        !query ||
        title.includes(query) ||
        description.includes(query);

      const matchesType =
        selectedType === "All" ||
        getLessonType(lesson) === selectedType;

      const matchesStatus =
        selectedStatus === "All" ||
        getLessonStatus(lesson) === selectedStatus;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [
    topicResources,
    search,
    selectedType,
    selectedStatus,
  ]);

  /* ==========================================================
     CONTINUE LEARNING
  ========================================================== */

  const continueLearning = useMemo(
    () =>
      lessons.find(
        (lesson) => getLessonStatus(lesson) === "in-progress"
      ),
    [lessons]
  );

  /* ==========================================================
     NAVIGATION BETWEEN LEARNING LEVELS
  ========================================================== */

  const openSubject = useCallback((subject) => {
    setSelectedSubject(subject);
    setSelectedTopic("");
    setSearch("");
    setSelectedType("All");
    setSelectedStatus("All");
    setCurrentView("topics");
  }, []);

  const openTopic = useCallback((topic) => {
    setSelectedTopic(topic);
    setSearch("");
    setSelectedType("All");
    setSelectedStatus("All");
    setCurrentView("topic");
  }, []);

  const goToSubjects = useCallback(() => {
    setCurrentView("subjects");
    setSelectedSubject("");
    setSelectedTopic("");
    setSearch("");
    setSelectedType("All");
    setSelectedStatus("All");
  }, []);

  const goToTopics = useCallback(() => {
    setCurrentView("topics");
    setSelectedTopic("");
    setSearch("");
    setSelectedType("All");
    setSelectedStatus("All");
  }, []);

  /* ==========================================================
     OPEN LEARNING MATERIAL
  ========================================================== */

  const openLesson = useCallback(
    (lesson) => {
      const id = getResourceId(lesson);

      if (!id) {
        setError(
          "This learning material does not have a valid resource ID."
        );
        return;
      }

      const type = getLessonType(lesson);
      const url = getLessonUrl(lesson);

      if (type === "video") {
        navigate(`/video/${encodeURIComponent(id)}`);
        return;
      }

      /*
        Tutor-created Teaching Studio presentations open
        in the dedicated student presentation viewer.
      */

      if (type === "presentation") {
        navigate(
          `/academy/student/slides/${encodeURIComponent(id)}`,
          {
            state: {
              resource: lesson,
            },
          }
        );
        return;
      }

      const hasLessonContent = Boolean(
        lesson?.content ||
        lesson?.description ||
        lesson?.questions ||
        lesson?.activities ||
        lesson?.sections ||
        lesson?.slides
      );

      if (
        [
          "questions",
          "game",
          "challenge",
          "assignment",
          "reading",
        ].includes(type) &&
        hasLessonContent
      ) {
        navigate(
          `/academy/student/lessons/${encodeURIComponent(id)}`
        );
        return;
      }

      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
        return;
      }

      if (hasLessonContent) {
        navigate(
          `/academy/student/lessons/${encodeURIComponent(id)}`
        );
        return;
      }

      setError(
        "This material has not been given an accessible file or lesson content yet."
      );
    },
    [navigate]
  );

  /* ==========================================================
     RESET SEARCH AND FILTERS
  ========================================================== */

  const resetFilters = useCallback(() => {
    setSearch("");
    setSelectedType("All");
    setSelectedStatus("All");
  }, []);

  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {
    return <LoadingState />;
  }

  /* ==========================================================
     SHARED PAGE HEADER
  ========================================================== */

  const pageDescription =
    currentView === "subjects"
      ? "Choose a subject to explore the topics and learning materials available for your class."
      : currentView === "topics"
        ? `Explore the topics and lessons available in ${selectedSubject}.`
        : `Study ${selectedTopic} through the learning materials available in ${selectedSubject}.`;

  return (
    <div className="min-h-full bg-[#F7F8FC] text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">

        {/* PAGE HEADER */}

        <PageHeading
          eyebrow="Student learning centre"
          title="My Learning"
          description={pageDescription}
        >
          <button
            type="button"
            onClick={() => fetchLessons({ showRefresh: true })}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh learning
          </button>
        </PageHeading>

        {/* STUDENT CLASS DETAILS */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <GraduationCap size={22} />
            </div>

            <div>
              <p className="text-sm font-extrabold text-slate-900">
                Welcome, {studentName}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Your personalised class learning catalogue
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {studentClass && (
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                <BookOpen size={14} />
                {studentClass}
              </span>
            )}

            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
              <Library size={14} />
              {subjects.length} subjects
            </span>
          </div>
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 shadow-sm"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <AlertCircle size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-red-700">
                Learning centre notice
              </p>
              <p className="mt-1 break-words text-xs leading-5 text-slate-600">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}

        {/* LEARNING OVERVIEW */}

        {currentView === "subjects" && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "Subjects",
                  value: subjects.length,
                  icon: BookOpen,
                  color: "blue",
                },
                {
                  label: "Learning materials",
                  value: statistics.total,
                  icon: Library,
                  color: "indigo",
                },
                {
                  label: "Completed",
                  value: statistics.completed,
                  icon: CheckCircle2,
                  color: "emerald",
                },
                {
                  label: "In progress",
                  value: statistics.inProgress,
                  icon: Clock3,
                  color: "amber",
                },
              ].map((item) => {
                const Icon = item.icon;

                const colorClasses = {
                  blue: "bg-blue-50 text-blue-700",
                  indigo: "bg-indigo-50 text-indigo-700",
                  emerald: "bg-emerald-50 text-emerald-700",
                  amber: "bg-amber-50 text-amber-700",
                };

                return (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          {item.label}
                        </p>
                        <p className="mt-2 text-2xl font-black text-slate-900">
                          {item.value}
                        </p>
                      </div>

                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${colorClasses[item.color]}`}>
                        <Icon size={20} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Sparkles size={17} />
                    </span>
                    <h2 className="text-sm font-bold text-slate-900">
                      Your learning progress
                    </h2>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Based on the completion information available for your learning materials.
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-3xl font-black text-blue-700">
                    {statistics.percentage}%
                  </p>
                  <p className="text-[10px] font-semibold text-slate-400">
                    Materials completed
                  </p>
                </div>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${statistics.percentage}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full rounded-full bg-gradient-to-r from-blue-700 to-sky-400"
                />
              </div>

              <div className="mt-3 flex justify-between text-[10px] text-slate-400">
                <span>{statistics.completed} completed</span>
                <span>{statistics.total} total materials</span>
              </div>
            </div>
          </motion.section>
        )}

        {/* CONTINUE LEARNING */}

        {currentView === "subjects" && continueLearning && (
          <section className="mb-8">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-700 shadow-sm">
                <PlayCircle size={18} />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Continue learning
                </h2>
                <p className="text-[11px] text-slate-500">
                  Pick up where you left off
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                    Resume learning
                  </span>
                  <StatusBadge lesson={continueLearning} />
                </div>

                <h3 className="text-lg font-black text-slate-900">
                  {getLessonTitle(continueLearning)}
                </h3>

                <p className="mt-1 text-xs text-slate-500">
                  {getLessonSubject(continueLearning)}
                  {getResourceTopic(continueLearning)
                    ? ` · ${getResourceTopic(continueLearning)}`
                    : ""}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openLesson(continueLearning)}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-xs font-extrabold text-white transition hover:bg-blue-800"
              >
                Continue lesson
                <ArrowRight size={15} />
              </button>
            </div>
          </section>
        )}

        {/* BREADCRUMB NAVIGATION */}

        {currentView !== "subjects" && (
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm">
            <button
              type="button"
              onClick={goToSubjects}
              className="font-semibold text-slate-500 transition hover:text-blue-700"
            >
              My Learning
            </button>

            <ChevronRight size={14} className="text-slate-300" />

            {currentView === "topics" ? (
              <span className="font-bold text-blue-700">
                {selectedSubject}
              </span>
            ) : (
              <>
                <button
                  type="button"
                  onClick={goToTopics}
                  className="font-semibold text-slate-500 transition hover:text-blue-700"
                >
                  {selectedSubject}
                </button>

                <ChevronRight size={14} className="text-slate-300" />

                <span className="font-bold text-blue-700">
                  {selectedTopic}
                </span>
              </>
            )}
          </div>
        )}

        {/* SEARCH */}

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                currentView === "subjects"
                  ? "Search your subjects..."
                  : currentView === "topics"
                    ? "Search topics in this subject..."
                    : "Search lessons and materials in this topic..."
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:bg-white focus:ring-4 focus:ring-blue-50"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </section>

        {/* MAIN VIEWS */}

        <AnimatePresence mode="wait">

          {/* SUBJECTS VIEW */}

          {currentView === "subjects" && (
            <motion.section
              key="subjects"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    Your subjects
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Select a subject to explore its topics and lessons.
                  </p>
                </div>

                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500">
                  {filteredSubjects.length} subjects
                </span>
              </div>

              {filteredSubjects.length ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredSubjects.map((subject) => {
                    const resources = lessons.filter(
                      (lesson) =>
                        normalizeSubject(getLessonSubject(lesson)) ===
                        normalizeSubject(subject)
                    );

                    return (
                      <SubjectCard
                        key={subject}
                        subject={subject}
                        resources={resources}
                        onClick={() => openSubject(subject)}
                      />
                    );
                  })}
                </div>
              ) : (
                <EmptyState
                  icon={BookOpen}
                  title={
                    search
                      ? "No matching subjects"
                      : "No subjects available"
                  }
                  description={
                    search
                      ? "Try searching with a different subject name."
                      : "Your registered subjects will appear here. If your subjects are missing, check your student enrolment details."
                  }
                  action={search ? "Clear search" : undefined}
                  onAction={search ? () => setSearch("") : undefined}
                />
              )}
            </motion.section>
          )}

          {/* TOPICS VIEW */}

          {currentView === "topics" && (
            <motion.section
              key="topics"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={goToSubjects}
                    className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900"
                  >
                    <ArrowLeft size={14} />
                    Back to subjects
                  </button>

                  <h2 className="text-xl font-black text-slate-900">
                    {selectedSubject}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Explore the topics available for your class.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <p className="text-lg font-black text-slate-900">
                    {topics.length}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500">
                    Topics identified
                  </p>
                </div>
              </div>

              {filteredTopics.length ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredTopics.map((topic) => (
                    <TopicCard
                      key={topic.name}
                      topic={topic.name}
                      resources={topic.resources}
                      onClick={() => openTopic(topic.name)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={BookMarked}
                  title={
                    search
                      ? "No matching topics"
                      : "Topics are not available yet"
                  }
                  description={
                    search
                      ? "Try another topic name."
                      : `There are no topic names attached to the ${selectedSubject} resources returned for your class yet. Once topic or chapter information is added to the learning materials, the topics will appear here.`
                  }
                  action={search ? "Clear search" : undefined}
                  onAction={search ? () => setSearch("") : undefined}
                />
              )}
            </motion.section>
          )}

          {/* TOPIC DETAIL VIEW */}

          {currentView === "topic" && (
            <motion.section
              key="topic-detail"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <div className="mb-6">
                <button
                  type="button"
                  onClick={goToTopics}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 transition hover:text-blue-900"
                >
                  <ArrowLeft size={14} />
                  Back to {selectedSubject} topics
                </button>

                <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
                  <div className="bg-gradient-to-r from-blue-700 to-indigo-700 p-5 text-white sm:p-7">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold text-white">
                          <BookOpen size={13} />
                          {selectedSubject}
                        </span>

                        <h2 className="mt-4 text-2xl font-black sm:text-3xl">
                          {selectedTopic}
                        </h2>

                        <p className="mt-2 max-w-xl text-xs leading-5 text-blue-100">
                          Your learning materials and activities for this topic are organised below.
                        </p>
                      </div>

                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                        <Layers3 size={30} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-5">
                    {[
                      {
                        label: "Materials",
                        value: topicResources.length,
                        icon: Library,
                      },
                      {
                        label: "Completed",
                        value: topicResources.filter(
                          (item) => getLessonStatus(item) === "completed"
                        ).length,
                        icon: CheckCircle2,
                      },
                      {
                        label: "In progress",
                        value: topicResources.filter(
                          (item) => getLessonStatus(item) === "in-progress"
                        ).length,
                        icon: Clock3,
                      },
                      {
                        label: "Activities",
                        value: topicResources.filter((item) =>
                          ["questions", "game", "challenge", "assignment"].includes(
                            getLessonType(item)
                          )
                        ).length,
                        icon: Target,
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      return (
                        <div
                          key={item.label}
                          className="rounded-xl bg-slate-50 p-3"
                        >
                          <div className="flex items-center gap-2 text-slate-500">
                            <Icon size={14} />
                            <span className="text-[10px] font-medium">
                              {item.label}
                            </span>
                          </div>

                          <p className="mt-2 text-xl font-black text-slate-900">
                            {item.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* LEARNING CONTENT TYPES */}

              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[
                  { type: "video", icon: Video },
                  { type: "presentation", icon: Presentation },
                  { type: "pdf", icon: FileText },
                  { type: "reading", icon: BookMarked },
                  { type: "questions", icon: ClipboardList },
                  { type: "game", icon: Gamepad2 },
                  { type: "challenge", icon: Trophy },
                  { type: "assignment", icon: BookText },
                  { type: "document", icon: File },
                  { type: "link", icon: ExternalLink },
                ].map((item) => {
                  const config = RESOURCE_CONFIG[item.type];
                  const Icon = item.icon;

                  const count = topicResources.filter(
                    (resource) => getLessonType(resource) === item.type
                  ).length;

                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() =>
                        setSelectedType(
                          selectedType === item.type
                            ? "All"
                            : item.type
                        )
                      }
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selectedType === item.type
                          ? "border-blue-300 bg-blue-50 ring-2 ring-blue-100"
                          : "border-slate-200 bg-white hover:border-blue-200"
                      }`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${config.background} ${config.border} ${config.color}`}>
                        <Icon size={17} />
                      </span>

                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold text-slate-800">
                          {config.shortLabel}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-slate-400">
                          {count} available
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* FILTERS */}

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2">
                  <Filter size={16} className="text-blue-700" />
                  <span className="text-xs font-bold text-slate-700">
                    Filter learning materials
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedType}
                    onChange={(event) =>
                      setSelectedType(event.target.value)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 outline-none focus:border-blue-300"
                  >
                    <option value="All">All material types</option>
                    {Object.entries(RESOURCE_CONFIG).map(([key, config]) => (
                      <option key={key} value={key}>
                        {config.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedStatus}
                    onChange={(event) =>
                      setSelectedStatus(event.target.value)
                    }
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 outline-none focus:border-blue-300"
                  >
                    <option value="All">All statuses</option>
                    <option value="not-started">Not started</option>
                    <option value="in-progress">In progress</option>
                    <option value="completed">Completed</option>
                  </select>

                  {(selectedType !== "All" ||
                    selectedStatus !== "All" ||
                    search) && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                    >
                      <X size={13} />
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* MATERIALS LIST */}

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Topic learning materials
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Videos, notes, slides, PDFs, questions and activities.
                  </p>
                </div>

                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500">
                  {filteredTopicResources.length} materials
                </span>
              </div>

              {filteredTopicResources.length ? (
                <div className="grid gap-3">
                  {filteredTopicResources.map((lesson, index) => (
                    <MaterialCard
                      key={
                        `${getResourceTypeKey(lesson)}-${getResourceId(lesson) || index}`
                      }
                      lesson={lesson}
                      onOpen={openLesson}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={selectedType === "game" ? Gamepad2 : Library}
                  title={
                    topicResources.length
                      ? "No matching materials"
                      : "No materials in this topic yet"
                  }
                  description={
                    topicResources.length
                      ? "Try changing your filters or search."
                      : "Learning materials assigned to this topic will appear here when they are published."
                  }
                  action={
                    topicResources.length
                      ? "Clear filters"
                      : undefined
                  }
                  onAction={
                    topicResources.length
                      ? resetFilters
                      : undefined
                  }
                />
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {/* FOOTER */}

        <div className="mt-10 flex flex-col items-center justify-center gap-2 border-t border-slate-200 py-6 text-center">
          <div className="flex items-center gap-2 text-blue-700">
            <GraduationCap size={17} />
            <span className="text-xs font-bold">
              Learn, practise and grow with Scholiqen
            </span>
          </div>

          <p className="max-w-lg text-[10px] leading-5 text-slate-400">
            Your learning centre organises subjects, topics and materials
            around your enrolled class. Keep learning at your own pace.
          </p>
        </div>
      </div>
    </div>
  );
}