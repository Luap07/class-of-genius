
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  Search,
  UserRound,
  Video,
  Users,
  Sparkles,
  BookMarked,
  ChevronRight,
  CalendarCheck,
  Timer,
  X,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import { useOutletContext } from "react-router-dom";

/* =========================================================
   API
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const LIVE_CLASSES_ENDPOINT =
  `${API_URL}/api/academy/student/live-classes`;

/* =========================================================
   IMAGE ASSETS
========================================================= */

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=90";

const TUTOR_IMAGES = [
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=85",
  "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=600&q=85",
];

const getTutorImage = (item, index) => {
  const value = String(
    item?.subject || item?.tutorName || index
  );

  const imageIndex =
    value
      .split("")
      .reduce((total, char) => total + char.charCodeAt(0), 0) %
    TUTOR_IMAGES.length;

  return TUTOR_IMAGES[imageIndex];
};

/* =========================================================
   STUDENT SESSION
========================================================= */

const getStoredStudent = () => {
  if (typeof window === "undefined") return {};

  const keys = [
    "scholiqen_academy_user",
    "scholiqen_current_user",
    "scholiqen_student",
    "academyStudent",
    "student",
    "scholiqen_user",
  ];

  for (const key of keys) {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) continue;

      let parsed;

      try {
        parsed = JSON.parse(stored);
      } catch {
        continue;
      }

      if (parsed && typeof parsed === "object") {
        return parsed.user || parsed.student || parsed;
      }
    } catch (error) {
      console.warn(`Unable to read ${key}:`, error);
    }
  }

  return {};
};

const getStudentToken = (student) => {
  const contextToken =
    student?.token ||
    student?.accessToken ||
    student?.access_token ||
    student?.authToken ||
    student?.auth_token;

  if (contextToken) return String(contextToken).trim();

  if (typeof window === "undefined") return "";

  const tokenKeys = [
    "scholiqen_academy_token",
    "scholiqen_academy_student_token",
    "scholiqen_auth_token",
    "academy_token",
    "scholiqen_token",
    "student_token",
    "access_token",
    "auth_token",
    "token",
  ];

  for (const key of tokenKeys) {
    try {
      const value = localStorage.getItem(key);

      if (!value) continue;

      try {
        const parsed = JSON.parse(value);

        if (parsed && typeof parsed === "object") {
          const token =
            parsed.token ||
            parsed.accessToken ||
            parsed.access_token;

          if (token) return String(token).trim();
        }
      } catch {
        return value.trim();
      }
    } catch {
      // Continue checking other keys.
    }
  }

  return "";
};

/* =========================================================
   STATUS AND DATA HELPERS
========================================================= */

const normalizeStatus = (value) => {
  const status = String(value || "scheduled")
    .trim()
    .toLowerCase();

  if (
    ["live", "active", "started", "in_progress"].includes(status)
  ) {
    return "live";
  }

  if (
    ["ended", "completed", "finished", "archived"].includes(status)
  ) {
    return "completed";
  }

  return "upcoming";
};

const normalizeClass = (item, index) => ({
  id:
    item?.id ??
    item?.classId ??
    item?.class_id ??
    `live-${index}`,

  title:
    item?.title ||
    item?.name ||
    item?.classTitle ||
    "Live Class",

  subject:
    item?.subject ||
    item?.subjectName ||
    item?.subject_name ||
    "General",

  tutorName:
    item?.tutorName ||
    item?.tutor_name ||
    item?.tutor?.name ||
    item?.teacherName ||
    "Assigned Tutor",

  className:
    item?.className ||
    item?.class_name ||
    item?.grade ||
    "Student Class",

  scheduledAt:
    item?.scheduledAt ||
    item?.scheduled_at ||
    item?.scheduled_start ||
    item?.startTime ||
    item?.start_time ||
    item?.date ||
    "",

  startedAt:
    item?.startedAt ||
    item?.started_at ||
    item?.actual_start ||
    "",

  endedAt:
    item?.endedAt ||
    item?.ended_at ||
    item?.actual_end ||
    "",

  status: normalizeStatus(item?.status),

  joinUrl:
    item?.joinUrl ||
    item?.join_url ||
    item?.googleMeetUrl ||
    item?.google_meet_url ||
    item?.meetingUrl ||
    item?.meeting_url ||
    "",

  participants: Number(
    item?.participants ||
    item?.participantCount ||
    item?.participant_count ||
    0
  ),

  description:
    item?.description ||
    item?.message ||
    item?.class_description ||
    "",

  meetMessage:
    item?.meet_message ||
    item?.google_meet_message ||
    "",

  duration:
    item?.duration ||
    item?.duration_minutes ||
    null,
});

/* =========================================================
   DATE HELPERS
========================================================= */

const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDateTime = (value) => {
  const date = parseDate(value);

  if (!date) return "Schedule not available";

  return date.toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatShortDate = (value) => {
  const date = parseDate(value);

  if (!date) return "Date not available";

  return date.toLocaleDateString("en-NG", {
    timeZone: "Africa/Lagos",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

const formatTime = (value) => {
  const date = parseDate(value);

  if (!date) return "Time not available";

  return date.toLocaleTimeString("en-NG", {
    timeZone: "Africa/Lagos",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatDayNumber = (value) => {
  const date = parseDate(value);

  if (!date) return "--";

  return date.toLocaleDateString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "2-digit",
  });
};

const formatMonth = (value) => {
  const date = parseDate(value);

  if (!date) return "---";

  return date.toLocaleDateString("en-NG", {
    timeZone: "Africa/Lagos",
    month: "short",
  });
};

const getCountdown = (value) => {
  const date = parseDate(value);

  if (!date) return "";

  const difference = date.getTime() - Date.now();

  if (difference <= 0) return "Starting soon";

  const days = Math.floor(difference / 86400000);
  const hours = Math.floor((difference % 86400000) / 3600000);
  const minutes = Math.floor(
    (difference % 3600000) / 60000
  );

  if (days > 0) {
    return `In ${days} day${days === 1 ? "" : "s"}`;
  }

  if (hours > 0) {
    return `In ${hours} hour${hours === 1 ? "" : "s"}`;
  }

  return `In ${minutes} minute${minutes === 1 ? "" : "s"}`;
};

const getErrorMessage = async (response) => {
  try {
    const data = await response.json();

    return (
      data?.message ||
      data?.error ||
      "Something went wrong. Please try again."
    );
  } catch {
    return "Something went wrong. Please try again.";
  }
};

const isValidMeetUrl = (value) => {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.hostname === "meet.google.com"
    );
  } catch {
    return false;
  }
};

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
  label,
  value,
  description,
  icon: Icon,
  color = "blue",
}) {
  const colors = {
    blue: {
      icon: "bg-blue-600 text-white",
      glow: "bg-blue-100",
      border: "border-blue-100",
      number: "text-[#10294F]",
    },
    cyan: {
      icon: "bg-cyan-600 text-white",
      glow: "bg-cyan-100",
      border: "border-cyan-100",
      number: "text-[#10294F]",
    },
    emerald: {
      icon: "bg-emerald-600 text-white",
      glow: "bg-emerald-100",
      border: "border-emerald-100",
      number: "text-[#10294F]",
    },
    violet: {
      icon: "bg-violet-600 text-white",
      glow: "bg-violet-100",
      border: "border-violet-100",
      number: "text-[#10294F]",
    },
  };

  const theme = colors[color] || colors.blue;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative overflow-hidden rounded-2xl border ${theme.border} bg-white p-5 shadow-[0_5px_25px_rgba(15,35,70,0.035)] transition duration-300 hover:-translate-y-1 hover:shadow-lg`}
    >
      <div
        className={`absolute -right-7 -top-8 h-28 w-28 rounded-full ${theme.glow} opacity-60 blur-2xl`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
            {label}
          </p>

          <p
            className={`mt-3 text-3xl font-extrabold tracking-tight ${theme.number}`}
          >
            {String(value).padStart(2, "0")}
          </p>

          <p className="mt-2 text-xs font-medium text-slate-500">
            {description}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${theme.icon} shadow-lg`}
        >
          <Icon size={23} />
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   CLASS CARD
========================================================= */

function ClassCard({
  item,
  variant = "upcoming",
  joiningId,
  onJoin,
}) {
  const isLive = variant === "live";
  const isCompleted = variant === "completed";
  const isJoining = joiningId === String(item.id);

  const tutorImage = getTutorImage(
    item,
    String(item.id).length
  );

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`group relative overflow-hidden rounded-2xl border bg-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_15px_35px_rgba(15,35,70,0.09)] ${
        isLive
          ? "border-emerald-200 shadow-[0_5px_25px_rgba(16,185,129,0.07)]"
          : "border-slate-200"
      }`}
    >
      <div
        className={`absolute left-0 top-0 h-full w-1 ${
          isLive
            ? "bg-emerald-500"
            : isCompleted
              ? "bg-slate-300"
              : "bg-blue-500"
        }`}
      />

      <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">

        {/* TUTOR IMAGE */}

        <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-[126px] sm:w-[140px]">
          <img
            src={tutorImage}
            alt={`${item.tutorName} tutor`}
            loading="lazy"
            className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />

          {isLive && (
            <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1.5 text-[10px] font-bold tracking-wide text-white shadow-lg">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
              LIVE NOW
            </span>
          )}
        </div>

        {/* CLASS DETAILS */}

        <div className="min-w-0 flex-1">

          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-extrabold text-[#122D53] sm:text-xl">
              {item.subject}
            </h3>

            {isLive && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-emerald-700">
                Live now
              </span>
            )}

            {isCompleted && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Completed
              </span>
            )}
          </div>

          {item.title !== item.subject && (
            <p className="mt-1 text-sm font-semibold text-blue-700">
              {item.title}
            </p>
          )}

          {item.description && (
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
              {item.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <UserRound size={15} className="text-blue-600" />
              {item.tutorName}
            </span>

            <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <GraduationCap size={15} className="text-blue-600" />
              {item.className}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <CalendarDays size={15} className="text-blue-600" />
              {formatShortDate(item.scheduledAt)}
            </span>

            <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Clock3 size={15} className="text-blue-600" />
              {formatTime(item.scheduledAt)}
            </span>

            {item.duration && (
              <span className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Timer size={15} className="text-blue-600" />
                {item.duration} minutes
              </span>
            )}
          </div>
        </div>

        {/* ACTION AREA */}

        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-[185px]">

          {isLive ? (
            <>
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                SESSION IS ACTIVE
              </div>

              <button
                type="button"
                onClick={() => onJoin(item)}
                disabled={Boolean(joiningId)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0879C9] to-[#06A6C5] px-4 py-4 text-sm font-bold text-white shadow-lg shadow-cyan-600/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isJoining ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Joining...
                  </>
                ) : (
                  <>
                    <Video size={18} />
                    Join Live Class
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </>
          ) : isCompleted ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-sm font-semibold text-emerald-700">
              <CheckCircle2 size={18} />
              Class ended
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-700">
                <Clock3 size={16} />
                {getCountdown(item.scheduledAt)}
              </div>

              <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold text-slate-600">
                <CalendarCheck size={17} />
                Scheduled
              </div>
            </>
          )}
        </div>
      </div>
    </motion.article>
  );
}

/* =========================================================
   CLASS SECTION
========================================================= */

function ClassSection({
  title,
  subtitle,
  icon: Icon,
  items,
  variant,
  joiningId,
  onJoin,
}) {
  if (!items.length) return null;

  const colors = {
    live: "text-red-600 bg-red-50 border-red-100",
    upcoming: "text-blue-700 bg-blue-50 border-blue-100",
    completed: "text-emerald-700 bg-emerald-50 border-emerald-100",
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${colors[variant]}`}
          >
            <Icon size={21} />
          </div>

          <div>
            <h3 className="text-base font-extrabold text-[#142F55] sm:text-lg">
              {title}
            </h3>

            <p className="mt-0.5 text-[11px] text-slate-400">
              {subtitle}
            </p>
          </div>

          {variant === "live" && (
            <span className="ml-1 h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
          )}
        </div>

        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-500">
          {items.length} {items.length === 1 ? "class" : "classes"}
        </span>
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <ClassCard
            key={item.id}
            item={item}
            variant={variant}
            joiningId={joiningId}
            onJoin={onJoin}
          />
        ))}
      </div>
    </section>
  );
}

/* =========================================================
   NEXT CLASS FEATURE
========================================================= */

function NextClassPanel({ item, onJoin, joiningId }) {
  if (!item) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-50 blur-2xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <CalendarDays size={27} />
          </div>

          <div className="flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-600">
              Your schedule
            </p>

            <h3 className="mt-1 text-lg font-extrabold text-[#142F55]">
              No upcoming class scheduled
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              When your tutor schedules another lesson, it will appear here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isJoining = joiningId === String(item.id);

  return (
    <div className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-[#08285B] via-[#10477C] to-[#087D9D] p-5 shadow-[0_12px_35px_rgba(8,40,91,0.15)] sm:p-7">
      <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full border-[35px] border-white/[0.06]" />

      <div className="pointer-events-none absolute -bottom-20 right-1/3 h-52 w-52 rounded-full bg-cyan-300/10 blur-3xl" />

      <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-white/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.17em] text-cyan-100 backdrop-blur-md">
            <Sparkles size={12} />
            Next on your timetable
          </div>

          <h3 className="mt-4 text-2xl font-extrabold text-white sm:text-3xl">
            {item.subject}
          </h3>

          <p className="mt-1 text-sm font-medium text-blue-100">
            {item.title}
          </p>

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-blue-50">
              <CalendarDays size={16} className="text-cyan-200" />
              {formatDateTime(item.scheduledAt)}
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-blue-50">
              <UserRound size={16} className="text-cyan-200" />
              {item.tutorName}
            </div>
          </div>

          {item.description && (
            <p className="mt-4 max-w-xl text-xs leading-6 text-blue-100/80">
              {item.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md sm:min-w-[210px]">
          <div className="text-center">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-100">
              Class date
            </p>

            <div className="mt-2 flex items-center justify-center gap-2">
              <span className="text-4xl font-extrabold text-white">
                {formatDayNumber(item.scheduledAt)}
              </span>

              <span className="text-left text-xs font-bold uppercase text-cyan-100">
                {formatMonth(item.scheduledAt)}
              </span>
            </div>

            <p className="mt-2 text-sm font-semibold text-white">
              {formatTime(item.scheduledAt)}
            </p>
          </div>

          {item.status === "live" ? (
            <button
              type="button"
              onClick={() => onJoin(item)}
              disabled={Boolean(joiningId)}
              className="flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 text-sm font-extrabold text-[#08285B] transition hover:bg-cyan-200 disabled:opacity-60"
            >
              {isJoining ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Video size={17} />
              )}
              {isJoining ? "Joining..." : "Join class"}
            </button>
          ) : (
            <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-center text-xs font-bold text-white">
              {getCountdown(item.scheduledAt)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentLiveClasses() {
  const outletContext = useOutletContext() || {};

  const student = useMemo(
    () => outletContext.student || getStoredStudent(),
    [outletContext.student]
  );

  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [joiningId, setJoiningId] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  /* =======================================================
     LOAD CLASSES
  ======================================================= */

  const loadClasses = useCallback(
    async ({ silent = false } = {}) => {
      const token = getStudentToken(student);

      if (!token) {
        setClasses([]);
        setError(
          "Your student login session was not found. Please log in again."
        );
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await fetch(LIVE_CLASSES_ENDPOINT, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error(await getErrorMessage(response));
        }

        const data = await response.json();

        const rawItems = Array.isArray(data)
          ? data
          : data?.sessions ||
            data?.liveClasses ||
            data?.live_classes ||
            data?.classes ||
            data?.data ||
            [];

        if (!Array.isArray(rawItems)) {
          throw new Error(
            "The server returned an invalid live classes response."
          );
        }

        setClasses(rawItems.map(normalizeClass));
        setLastUpdated(new Date());
        setError("");
      } catch (err) {
        console.error("STUDENT LIVE CLASSES ERROR:", err);

        setError(
          err.message ||
            "Unable to load your live classes. Please try again."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [student]
  );

  /* =======================================================
     INITIAL LOAD AND AUTO REFRESH
  ======================================================= */

  useEffect(() => {
    loadClasses();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadClasses({ silent: true });
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadClasses({ silent: true });
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [loadClasses]);

  /* =======================================================
     FILTERS
  ======================================================= */

  const filteredClasses = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return classes;

    return classes.filter((item) =>
      [
        item.title,
        item.subject,
        item.tutorName,
        item.className,
        item.description,
      ].some((value) =>
        String(value || "").toLowerCase().includes(query)
      )
    );
  }, [classes, search]);

  const liveClasses = useMemo(
    () => filteredClasses.filter((item) => item.status === "live"),
    [filteredClasses]
  );

  const upcomingClasses = useMemo(
    () =>
      filteredClasses
        .filter((item) => item.status === "upcoming")
        .sort((a, b) => {
          const first = parseDate(a.scheduledAt)?.getTime() ?? Infinity;
          const second = parseDate(b.scheduledAt)?.getTime() ?? Infinity;

          return first - second;
        }),
    [filteredClasses]
  );

  const completedClasses = useMemo(
    () =>
      filteredClasses.filter(
        (item) => item.status === "completed"
      ),
    [filteredClasses]
  );

  const nextClass = useMemo(
    () => upcomingClasses[0] || null,
    [upcomingClasses]
  );

  const totalLive = classes.filter(
    (item) => item.status === "live"
  ).length;

  const totalUpcoming = classes.filter(
    (item) => item.status === "upcoming"
  ).length;

  const totalCompleted = classes.filter(
    (item) => item.status === "completed"
  ).length;

  /* =======================================================
     JOIN GOOGLE MEET
  ======================================================= */

  const joinClass = async (classItem) => {
    if (!classItem?.id || joiningId) return;

    if (classItem.status !== "live") {
      setError(
        "You can join this class when your tutor starts it."
      );
      return;
    }

    const token = getStudentToken(student);

    if (!token) {
      setError(
        "Your student login session has expired. Please log in again."
      );
      return;
    }

    if (!classItem.joinUrl || !isValidMeetUrl(classItem.joinUrl)) {
      setError(
        "The Google Meet link is not available. Please contact your tutor."
      );
      return;
    }

    setJoiningId(String(classItem.id));
    setError("");

    try {
      const response = await fetch(
        `${LIVE_CLASSES_ENDPOINT}/${encodeURIComponent(
          classItem.id
        )}/meet-click`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data = await response.json();

      if (data?.success === false) {
        throw new Error(
          data?.message || "Unable to register your join request."
        );
      }

      const returnedSession = data?.session || {};

      const returnedUrl =
        returnedSession?.google_meet_url ||
        returnedSession?.meeting_url ||
        returnedSession?.join_url ||
        returnedSession?.joinUrl ||
        data?.google_meet_url ||
        data?.join_url ||
        classItem.joinUrl;

      if (!isValidMeetUrl(returnedUrl)) {
        throw new Error(
          "The Google Meet link returned by the server is invalid."
        );
      }

      // A recorded link click is not proof of class attendance.
      window.location.assign(returnedUrl);
    } catch (err) {
      console.error("JOIN GOOGLE MEET ERROR:", err);

      setError(
        err.message ||
          "Unable to join the class. Please try again."
      );

      setJoiningId(null);
    }
  };

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="min-h-full bg-[#EDF3FC] text-[#10294F]">
      <div className="mx-auto max-w-[1500px] space-y-6 p-3 sm:p-5 lg:p-7">

        {/* =================================================
            PREMIUM HERO
        ================================================= */}

        <section className="relative isolate min-h-[285px] overflow-hidden rounded-[25px] bg-[#08285B] shadow-[0_15px_45px_rgba(8,40,91,0.15)] sm:min-h-[305px]">

          <img
            src={HERO_IMAGE}
            alt="Students learning in a classroom"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#061A3D] via-[#08295B]/95 to-[#08295B]/25" />

          <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full border-[45px] border-white/[0.07]" />

          <div className="pointer-events-none absolute -right-8 -bottom-36 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

          <div className="relative z-10 flex min-h-[285px] items-center px-6 py-9 sm:min-h-[305px] sm:px-10 lg:px-12">
            <div className="max-w-2xl">

              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.19em] text-cyan-100 backdrop-blur-md">
                <GraduationCap size={16} />
                Scholiqen Academy
              </div>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Live Classes
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-7 text-blue-100/90 sm:text-base">
                Your classroom is just a click away. Join live lessons,
                meet your tutors and stay connected with your learning
                timetable.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md">
                  <Radio size={15} className="text-emerald-300" />
                  Live learning
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white backdrop-blur-md">
                  <Video size={15} className="text-cyan-200" />
                  Google Meet classes
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            ERROR MESSAGE
        ================================================= */}

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
            >
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-amber-600"
              />

              <p className="flex-1 leading-6">{error}</p>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
                className="rounded-lg p-1 text-amber-700 transition hover:bg-amber-100"
              >
                <X size={17} />
              </button>

              <button
                type="button"
                onClick={() => loadClasses()}
                className="shrink-0 font-bold text-amber-900 hover:underline"
              >
                Retry
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* =================================================
            DASHBOARD SUMMARY
        ================================================= */}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="All classes"
            value={classes.length}
            description="Your assigned sessions"
            icon={BookOpen}
            color="blue"
          />

          <StatCard
            label="Live now"
            value={classes.filter((item) => item.status === "live").length}
            description="Sessions currently active"
            icon={Radio}
            color="emerald"
          />

          <StatCard
            label="Upcoming"
            value={classes.filter((item) => item.status === "upcoming").length}
            description="Lessons on your timetable"
            icon={CalendarDays}
            color="cyan"
          />

          <StatCard
            label="Completed"
            value={totalCompleted}
            description="Finished class sessions"
            icon={CheckCircle2}
            color="violet"
          />
        </section>

        {/* =================================================
            NEXT CLASS
        ================================================= */}

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarCheck size={19} className="text-blue-700" />

            <h2 className="text-base font-extrabold text-[#142F55]">
              Your Next Class
            </h2>
          </div>

          {loading ? (
            <div className="flex min-h-[150px] items-center justify-center rounded-2xl border border-blue-100 bg-white">
              <Loader2
                size={23}
                className="animate-spin text-blue-600"
              />
            </div>
          ) : (
            <NextClassPanel
              item={nextClass}
              onJoin={joinClass}
              joiningId={joiningId}
            />
          )}
        </section>

        {/* =================================================
            CLASSROOM HEADER AND SEARCH
        ================================================= */}

        <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_8px_35px_rgba(15,35,70,0.045)]">

          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">

            <div>
              <div className="flex items-center gap-2">
                <div className="h-6 w-1 rounded-full bg-gradient-to-b from-cyan-500 to-blue-700" />

                <h2 className="text-xl font-extrabold text-[#142F55]">
                  Your Classroom
                </h2>
              </div>

              <p className="mt-1.5 pl-3 text-xs text-slate-500">
                View your lessons and connect with your tutors.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

              <div className="relative min-w-0 sm:w-64">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search classes, tutors..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => loadClasses({ silent: true })}
                disabled={loading || refreshing}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* =================================================
              CLASS CONTENT
          ================================================= */}

          <div className="space-y-8 bg-[#F8FAFD] p-4 sm:p-6">

            {loading ? (
              <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
                <div className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
                    <Loader2
                      size={26}
                      className="animate-spin text-blue-600"
                    />
                  </div>

                  <p className="mt-4 text-sm font-bold text-slate-700">
                    Loading your classroom
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Fetching your scheduled sessions...
                  </p>
                </div>
              </div>
            ) : filteredClasses.length === 0 ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">

                <div className="flex h-20 w-20 items-center justify-center rounded-[25px] bg-gradient-to-br from-blue-50 to-cyan-100 text-blue-700 shadow-inner">
                  {search ? (
                    <Search size={32} strokeWidth={1.6} />
                  ) : (
                    <BookMarked size={34} strokeWidth={1.6} />
                  )}
                </div>

                <h3 className="mt-5 text-xl font-extrabold text-[#142F55]">
                  {search
                    ? "No matching classes"
                    : "Your classroom is waiting"}
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  {search
                    ? "We couldn't find a class matching your search. Try another subject or tutor name."
                    : "Your tutor's scheduled classes will appear here when they are assigned to your class and registered subjects."}
                </p>

                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="mt-5 rounded-xl bg-[#102F5B] px-5 py-3 text-xs font-bold text-white transition hover:bg-blue-800"
                  >
                    Clear search
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => loadClasses({ silent: true })}
                    disabled={refreshing}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:opacity-60"
                  >
                    <RefreshCw
                      size={14}
                      className={refreshing ? "animate-spin" : ""}
                    />
                    Check again
                  </button>
                )}
              </div>
            ) : (
              <>
                <ClassSection
                  title="Live Now"
                  subtitle="Your tutors are currently teaching"
                  icon={Radio}
                  items={liveClasses}
                  variant="live"
                  joiningId={joiningId}
                  onJoin={joinClass}
                />

                <ClassSection
                  title="Upcoming Classes"
                  subtitle="Prepare for your next lessons"
                  icon={CalendarDays}
                  items={upcomingClasses}
                  variant="upcoming"
                  joiningId={joiningId}
                  onJoin={joinClass}
                />

                <ClassSection
                  title="Completed Classes"
                  subtitle="Your previously scheduled sessions"
                  icon={CheckCircle2}
                  items={completedClasses}
                  variant="completed"
                  joiningId={joiningId}
                  onJoin={joinClass}
                />
              </>
            )}
          </div>
        </section>

        {/* =================================================
            LEARNING INFORMATION
        ================================================= */}

        <section className="grid gap-4 lg:grid-cols-2">

          <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-blue-100/60 blur-2xl" />

            <div className="relative flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/15">
                <Video size={23} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#142F55]">
                  Joining your live class
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  When your tutor starts a session, select the Join Live
                  Class button to open the Google Meet classroom.
                  Make sure your internet connection is stable.
                </p>
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-cyan-100 bg-gradient-to-br from-white to-cyan-50 p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-cyan-100/60 blur-2xl" />

            <div className="relative flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-600 text-white shadow-lg shadow-cyan-600/15">
                <GraduationCap size={24} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#142F55]">
                  Get ready to learn
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  Keep your learning materials nearby, join with your
                  correct Google account and follow your tutor's
                  instructions throughout each lesson.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* =================================================
            FOOTER
        ================================================= */}

        <footer className="flex flex-col gap-3 border-t border-[#D9E5F5] py-5 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#102F5B] text-white">
              <GraduationCap size={21} />
            </div>

            <div>
              <p className="text-xs font-extrabold tracking-wide text-[#17365F]">
                SCHOLIQEN ACADEMY
              </p>

              <p className="text-[10px] text-slate-400">
                Your learning journey continues here.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {lastUpdated && (
              <span className="text-[10px] font-medium text-slate-400">
                Last updated:{" "}
                {lastUpdated.toLocaleTimeString("en-NG", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            )}

            <span className="flex items-center gap-2 text-[10px] font-semibold text-blue-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live class updates enabled
            </span>
          </div>
        </footer>

        <p className="pb-2 text-center text-[10px] text-slate-400">
          Class information refreshes automatically every 15 seconds while this page is open.
        </p>
      </div>
    </div>
  );
}
