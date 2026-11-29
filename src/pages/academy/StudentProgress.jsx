import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion } from "framer-motion";

import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  RefreshCw,
  TrendingUp,
  Award,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Target,
  Wifi,
  WifiOff,
} from "lucide-react";

import {
  useNavigate,
  useOutletContext,
} from "react-router-dom";

/* =========================================================
   CONSTANTS
========================================================= */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const REFRESH_INTERVAL = 5000;

const SUBJECT_COLORS = [
  "#8B5CF6",
  "#06B6D4",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#3B82F6",
  "#F97316",
  "#14B8A6",
];

const PERIOD_OPTIONS = [
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
  { label: "This Year", value: "year" },
];

/* =========================================================
   GENERAL HELPERS
========================================================= */

const clean = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

const parseStoredValue = (value) => {
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const getStoredObject = (keys = []) => {
  const stores = [
    window.localStorage,
    window.sessionStorage,
  ];

  for (const store of stores) {
    for (const key of keys) {
      try {
        const value = store.getItem(key);

        if (!value) continue;

        const parsed = parseStoredValue(value);

        if (
          parsed &&
          typeof parsed === "object"
        ) {
          return parsed;
        }
      } catch {
        // Continue checking other keys.
      }
    }
  }

  return {};
};

/* =========================================================
   STUDENT REFERENCE EXTRACTION
========================================================= */

const extractStudentReference = (
  source,
  depth = 0
) => {
  if (!source || depth > 6) {
    return "";
  }

  if (typeof source === "string") {
    const parsed = parseStoredValue(source);

    if (
      parsed &&
      typeof parsed === "object"
    ) {
      return extractStudentReference(
        parsed,
        depth + 1
      );
    }

    return "";
  }

  if (typeof source !== "object") {
    return "";
  }

  const referenceKeys = [
    "studentReference",
    "student_reference",
    "studentRef",
    "student_ref",
    "referenceNumber",
    "reference_number",
    "studentReferenceNumber",
    "student_reference_number",
    "reference",
  ];

  for (const key of referenceKeys) {
    const value = clean(source[key]);

    if (value) {
      return value;
    }
  }

  const nestedKeys = [
    "student",
    "user",
    "data",
    "profile",
    "account",
    "academyUser",
    "academy_user",
    "studentData",
    "student_data",
    "currentStudent",
    "current_student",
    "currentUser",
    "current_user",
  ];

  for (const key of nestedKeys) {
    if (!source[key]) continue;

    const result = extractStudentReference(
      source[key],
      depth + 1
    );

    if (result) return result;
  }

  return "";
};

/* =========================================================
   GET ACADEMY TOKEN
========================================================= */

const getAcademyToken = () => {
  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  const stores = [
    window.localStorage,
    window.sessionStorage,
  ];

  for (const store of stores) {
    for (const key of keys) {
      try {
        const value = clean(
          store.getItem(key)
        );

        if (value) return value;
      } catch {
        // Continue.
      }
    }
  }

  return "";
};

/* =========================================================
   GET STUDENT REFERENCE
========================================================= */

const getStudentReference = (student) => {
  // 1. Check the React Router outlet context.
  const contextReference =
    extractStudentReference(student);

  if (contextReference) {
    return contextReference;
  }

  // 2. Check known student session objects.
  const storedStudent = getStoredObject([
    "scholiqen_academy_user",
    "academy_user",
    "academy_student",
    "scholiqen_student",
    "student",
    "studentUser",
    "student_user",
    "currentStudent",
    "current_student",
    "scholiqen_user",
    "user",
  ]);

  const storedReference =
    extractStudentReference(storedStudent);

  if (storedReference) {
    return storedReference;
  }

  // 3. Check separately stored reference values.
  const directKeys = [
    "studentReference",
    "student_reference",
    "student_ref",
    "studentRef",
    "student_reference_number",
    "referenceNumber",
  ];

  const stores = [
    window.localStorage,
    window.sessionStorage,
  ];

  for (const store of stores) {
    for (const key of directKeys) {
      try {
        const value = clean(
          store.getItem(key)
        );

        if (value) return value;
      } catch {
        // Continue.
      }
    }
  }

  // 4. Scan student-related session objects.
  for (const store of stores) {
    try {
      for (
        let index = 0;
        index < store.length;
        index++
      ) {
        const key = store.key(index);

        if (!key) continue;

        const normalizedKey =
          key.toLowerCase();

        if (
          !normalizedKey.includes("student") &&
          !normalizedKey.includes("academy_user") &&
          !normalizedKey.includes("scholiqen_user")
        ) {
          continue;
        }

        const parsed = parseStoredValue(
          store.getItem(key)
        );

        const reference =
          extractStudentReference(parsed);

        if (reference) return reference;
      }
    } catch {
      // Continue.
    }
  }

  // 5. Check readable JWT claims.
  const token = getAcademyToken();

  if (token) {
    try {
      const payload = token.split(".")[1];

      if (payload) {
        const normalized = payload
          .replace(/-/g, "+")
          .replace(/_/g, "/");

        const decoded = JSON.parse(
          window.atob(normalized)
        );

        const reference =
          extractStudentReference(decoded);

        if (reference) return reference;
      }
    } catch {
      // Token may not be a readable JWT.
    }
  }

  return "";
};

/* =========================================================
   DATE HELPERS
========================================================= */

const getDate = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
};

const formatDate = (value) => {
  const date = getDate(value);

  if (!date) return "Date unavailable";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatTime = (value) => {
  const date = getDate(value);

  if (!date) return "";

  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getTimeAgo = (value) => {
  const date = getDate(value);

  if (!date) return "Recently";

  const difference =
    Date.now() - date.getTime();

  const minutes = Math.floor(
    difference / 60000
  );

  if (minutes < 1) return "Just now";

  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hr${hours > 1 ? "s" : ""} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `${days} day${days > 1 ? "s" : ""} ago`;
  }

  return formatDate(value);
};

/* =========================================================
   ACTIVITY PERIOD HELPERS
========================================================= */

const getPeriodStart = (period) => {
  const now = new Date();
  const start = new Date(now);

  if (period === "week") {
    const day = start.getDay();

    start.setDate(
      start.getDate() - day
    );

    start.setHours(0, 0, 0, 0);

    return start;
  }

  if (period === "month") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    return start;
  }

  start.setMonth(0, 1);
  start.setHours(0, 0, 0, 0);

  return start;
};

const getPeriodDays = (period) => {
  if (period === "week") return 7;

  if (period === "month") {
    return new Date(
      new Date().getFullYear(),
      new Date().getMonth() + 1,
      0
    ).getDate();
  }

  const year = new Date().getFullYear();

  return (
    (new Date(year, 11, 31) -
      new Date(year, 0, 1)) /
      86400000
  ) + 1;
};

const getActivityLabel = (date, period) => {
  if (period === "week") {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
    });
  }

  if (period === "month") {
    return date.toLocaleDateString("en-US", {
      day: "numeric",
    });
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
  });
};

/* =========================================================
   API
========================================================= */

const fetchStudentLessons = async (
  studentReference,
  signal
) => {
  if (!studentReference) {
    throw new Error(
      "Your student reference could not be found. Please sign in again."
    );
  }

  const token = getAcademyToken();

  const headers = {
    Accept: "application/json",
    "x-student-reference": studentReference,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["x-academy-token"] = token;
  }

  const url = new URL(
    `${API_BASE_URL}/api/academy/student/lessons`
  );

  url.searchParams.set(
    "reference",
    studentReference
  );

  url.searchParams.set(
    "studentReference",
    studentReference
  );

  const response = await fetch(
    url.toString(),
    {
      method: "GET",
      headers,
      credentials: "include",
      signal,
    }
  );

  let data = {};

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "The server returned an invalid response."
    );
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message ||
      `Unable to load your lesson progress (${response.status}).`
    );
  }

  return Array.isArray(data.lessons)
    ? data.lessons
    : [];
};

/* =========================================================
   DATA PROCESSING
========================================================= */

const isLessonCompleted = (lesson) => {
  return (
    lesson?.completed === true ||
    lesson?.completed === "true" ||
    lesson?.completed === 1 ||
    lesson?.completed === "1"
  );
};

const calculateProgress = (lessons = []) => {
  const totalLessons = lessons.length;

  const completedLessons =
    lessons.filter(isLessonCompleted);

  const completedCount =
    completedLessons.length;

  const percentage =
    totalLessons > 0
      ? Math.round(
          (completedCount / totalLessons) * 100
        )
      : 0;

  const subjectMap = new Map();

  lessons.forEach((lesson) => {
    const subject =
      clean(lesson.subject) || "Other";

    if (!subjectMap.has(subject)) {
      subjectMap.set(subject, {
        subject,
        total: 0,
        completed: 0,
        lessons: [],
      });
    }

    const item = subjectMap.get(subject);

    item.total += 1;

    if (isLessonCompleted(lesson)) {
      item.completed += 1;
    }

    item.lessons.push(lesson);
  });

  const subjects = Array.from(
    subjectMap.values()
  )
    .map((item, index) => ({
      ...item,
      percentage:
        item.total > 0
          ? Math.round(
              (item.completed / item.total) * 100
            )
          : 0,
      color:
        SUBJECT_COLORS[
          index % SUBJECT_COLORS.length
        ],
    }))
    .sort((a, b) => {
      return (
        b.percentage - a.percentage ||
        b.completed - a.completed
      );
    });

  const completedWithDates =
    completedLessons
      .filter((lesson) => {
        return getDate(lesson.completed_at);
      })
      .sort((a, b) => {
        return (
          new Date(b.completed_at) -
          new Date(a.completed_at)
        );
      });

  return {
    totalLessons,
    completedCount,
    remainingLessons: Math.max(
      0,
      totalLessons - completedCount
    ),
    percentage,
    subjects,
    completedLessons: completedWithDates,
    recentActivity: completedWithDates.slice(0, 6),
    bestSubject:
      subjects.find(
        (subject) => subject.completed > 0
      ) || null,
  };
};

/* =========================================================
   ACTIVITY CHART DATA
========================================================= */

const buildActivityData = (
  lessons,
  period
) => {
  const now = new Date();
  const start = getPeriodStart(period);

  const completedLessons = lessons.filter(
    (lesson) => {
      const date = getDate(
        lesson.completed_at
      );

      return (
        isLessonCompleted(lesson) &&
        date &&
        date >= start &&
        date <= now
      );
    }
  );

  if (period === "week") {
    return Array.from(
      { length: 7 },
      (_, index) => {
        const date = new Date(start);

        date.setDate(
          start.getDate() + index
        );

        const count = completedLessons.filter(
          (lesson) => {
            const completedAt = getDate(
              lesson.completed_at
            );

            return (
              completedAt &&
              completedAt.toDateString() ===
                date.toDateString()
            );
          }
        ).length;

        return {
          label: getActivityLabel(date, period),
          count,
          date,
        };
      }
    );
  }

  if (period === "month") {
    const days = getPeriodDays("month");

    return Array.from(
      { length: days },
      (_, index) => {
        const date = new Date(
          start.getFullYear(),
          start.getMonth(),
          index + 1
        );

        const count = completedLessons.filter(
          (lesson) => {
            const completedAt = getDate(
              lesson.completed_at
            );

            return (
              completedAt &&
              completedAt.toDateString() ===
                date.toDateString()
            );
          }
        ).length;

        return {
          label: String(index + 1),
          count,
          date,
        };
      }
    );
  }

  return Array.from(
    { length: 12 },
    (_, index) => {
      const date = new Date(
        now.getFullYear(),
        index,
        1
      );

      const count = completedLessons.filter(
        (lesson) => {
          const completedAt = getDate(
            lesson.completed_at
          );

          return (
            completedAt &&
            completedAt.getFullYear() ===
              date.getFullYear() &&
            completedAt.getMonth() ===
              date.getMonth()
          );
        }
      ).length;

      return {
        label: date.toLocaleDateString(
          "en-US",
          { month: "short" }
        ),
        count,
        date,
      };
    }
  );
};/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentProgress() {
  const navigate = useNavigate();

  const outletContext =
    useOutletContext() || {};

  const student =
    outletContext.student ||
    outletContext.user ||
    outletContext.currentStudent ||
    outletContext.currentUser ||
    outletContext.studentData ||
    outletContext;

  const studentReference = useMemo(
    () => getStudentReference(student),
    [student]
  );

  const [lessons, setLessons] = useState([]);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [connected, setConnected] = useState(false);

  const [lastUpdated, setLastUpdated] = useState(null);

  const [period, setPeriod] = useState("week");

  const abortControllerRef = useRef(null);

  const mountedRef = useRef(false);

  const requestRunningRef = useRef(false);

  /* -------------------------------------------------------
     FETCH PROGRESS
  ------------------------------------------------------- */

  const loadProgress = useCallback(
    async (manual = false) => {
      if (!studentReference) {
        setLoading(false);
        setConnected(false);

        setError(
          "Your student reference could not be found. Please sign in again."
        );

        return;
      }

      if (requestRunningRef.current) {
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();

      abortControllerRef.current = controller;

      requestRunningRef.current = true;

      if (manual) {
        setRefreshing(true);
      } else if (lessons.length === 0) {
        setLoading(true);
      }

      try {
        const result = await fetchStudentLessons(
          studentReference,
          controller.signal
        );

        if (!mountedRef.current) return;

        setLessons(result);
        setConnected(true);
        setError("");
        setLastUpdated(new Date());
      } catch (err) {
        if (err.name === "AbortError") {
          return;
        }

        if (!mountedRef.current) return;

        setConnected(false);

        setError(
          err.message ||
          "Unable to connect to the progress server."
        );
      } finally {
        requestRunningRef.current = false;

        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [studentReference, lessons.length]
  );

  /* -------------------------------------------------------
     AUTOMATIC LIVE UPDATES
  ------------------------------------------------------- */

  useEffect(() => {
    mountedRef.current = true;

    loadProgress();

    const interval = setInterval(() => {
      loadProgress();
    }, REFRESH_INTERVAL);

    return () => {
      mountedRef.current = false;

      clearInterval(interval);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      requestRunningRef.current = false;
    };
  }, [loadProgress]);

  /* -------------------------------------------------------
     CALCULATED DATA
  ------------------------------------------------------- */

  const progress = useMemo(
    () => calculateProgress(lessons),
    [lessons]
  );

  const activityData = useMemo(
    () => buildActivityData(lessons, period),
    [lessons, period]
  );

  const totalActivity = useMemo(
    () =>
      activityData.reduce(
        (total, item) => total + item.count,
        0
      ),
    [activityData]
  );

  const maxActivity = useMemo(
    () =>
      Math.max(
        1,
        ...activityData.map(
          (item) => item.count
        )
      ),
    [activityData]
  );

  const studentName =
    clean(
      student?.firstName ||
      student?.first_name ||
      student?.name ||
      student?.fullName ||
      student?.full_name
    ) || "Student";

  const greeting = useMemo(() => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";

    return "Good evening";
  }, []);

  /* -------------------------------------------------------
     NAVIGATION
  ------------------------------------------------------- */

  const goToSubjects = () => {
    navigate("/academy/student/subjects");
  };

  const goToLessons = () => {
    navigate("/academy/student/lessons");
  };

  const goToCBT = () => {
    navigate("/academy/student/cbt");
  };

  const goToAchievements = () => {
    navigate("/academy/student/achievements");
  };

  /* -------------------------------------------------------
     LOADING SCREEN
  ------------------------------------------------------- */

  if (loading && lessons.length === 0) {
    return (
      <div className="student-progress-page min-h-[70vh] flex items-center justify-center bg-[#F5F7FB] text-slate-900">
        <style>{`
          .student-progress-page {
            background: #F5F7FB;
            color: #0F172A;
          }
        `}</style>

        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl border border-violet-200 bg-violet-50 flex items-center justify-center mx-auto mb-5">
            <RefreshCw className="w-6 h-6 text-violet-700 animate-spin" />
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            Loading your progress
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            Getting your latest learning activity...
          </p>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------
     DASHBOARD
  ------------------------------------------------------- */

  return (
    <div className="student-progress-page min-h-screen bg-[#F5F7FB] text-slate-900 px-4 py-6 sm:px-6 lg:px-8">
      <style>{`
        .student-progress-page {
          background: #F5F7FB;
          color: #0F172A;
          min-height: 100vh;
        }

        .student-progress-page [class*="bg-[#111522]"],
        .student-progress-page [class*="bg-[#191E2D]"],
        .student-progress-page [class*="bg-[#17152B]"],
        .student-progress-page [class*="bg-[#101827]"] {
          background: #FFFFFF !important;
        }

        .student-progress-page [class*="bg-white/[0.02]"],
        .student-progress-page [class*="bg-white/[0.03]"],
        .student-progress-page [class*="bg-white/[0.04]"],
        .student-progress-page [class*="bg-white/[0.06]"] {
          background-color: #F8FAFC !important;
        }

        .student-progress-page [class*="border-white/"],
        .student-progress-page [class*="border-violet-500/20"] {
          border-color: #E2E8F0 !important;
        }

        .student-progress-page [class*="text-white"],
        .student-progress-page [class*="text-gray-200"],
        .student-progress-page [class*="text-gray-300"] {
          color: #1E293B !important;
        }

        .student-progress-page [class*="text-gray-400"],
        .student-progress-page [class*="text-gray-500"],
        .student-progress-page [class*="text-gray-600"] {
          color: #64748B !important;
        }

        .student-progress-page section,
        .student-progress-page [class*="rounded-2xl border"],
        .student-progress-page [class*="rounded-3xl border"] {
          box-shadow: 0 2px 10px rgba(15, 23, 42, 0.035);
        }

        .student-progress-page select {
          background: #FFFFFF !important;
          color: #334155 !important;
          border-color: #E2E8F0 !important;
        }

        .student-progress-page option {
          background: #FFFFFF;
          color: #1E293B;
        }

        .student-progress-page button[class*="border-white/"] {
          border-color: #E2E8F0 !important;
        }

        .student-progress-page button[class*="bg-white/"] {
          background-color: #F8FAFC !important;
        }

        .student-progress-page button[class*="bg-white/"]:hover {
          background-color: #F1F5F9 !important;
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-7">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-sm text-violet-700 mb-2">
              <Activity className="w-4 h-4" />
              <span>Learning overview</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {greeting}, {studentName}
            </h1>

            <p className="text-slate-500 text-sm mt-2">
              Track your learning progress and celebrate your achievements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white shadow-sm">
              {connected ? (
                <Wifi className="w-4 h-4 text-emerald-600" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}

              <span className={`text-xs font-medium ${
                connected ? "text-emerald-700" : "text-red-600"
              }`}>
                {connected ? "Connected" : "Disconnected"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => loadProgress(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-white transition shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${
                refreshing ? "animate-spin" : ""
              }`} />

              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <WifiOff className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-red-700">
                  Unable to update your progress
                </h3>

                <p className="text-sm text-red-600 mt-1 break-words">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => loadProgress(true)}
                  className="mt-3 text-sm font-semibold text-red-700 hover:text-red-900 transition"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LAST UPDATED */}
        <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            {lastUpdated
              ? `Last updated ${getTimeAgo(lastUpdated)}`
              : "Waiting for your latest activity"}
          </span>

          <span>
            Automatic updates every 5 seconds
          </span>
        </div>

        {/* OVERALL PROGRESS */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-blue-50 via-white to-slate-50 p-6 sm:p-8 shadow-sm"
        >
          <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-blue-100/70 blur-3xl pointer-events-none" />

          <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs text-violet-700 mb-5">
                <TrendingUp className="w-3.5 h-3.5" />
                Overall learning progress
              </div>

              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
                {progress.percentage}%
                <span className="text-lg font-medium text-slate-500 ml-2">
                  completed
                </span>
              </h2>

              <p className="text-sm text-slate-500 mt-3 max-w-md leading-relaxed">
                Keep learning, complete your lessons, and build consistent study habits. Every completed lesson moves you forward.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={goToLessons}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-700 hover:bg-violet-800 px-5 py-3 text-sm font-semibold text-white transition shadow-sm"
                >
                  Continue learning
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={goToSubjects}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 transition"
                >
                  View subjects
                </button>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <div className="relative w-48 h-48 sm:w-56 sm:h-56">
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full -rotate-90"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="82"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="13"
                  />

                  <circle
                    cx="100"
                    cy="100"
                    r="82"
                    fill="none"
                    stroke="#7C3AED"
                    strokeWidth="13"
                    strokeLinecap="round"
                    strokeDasharray={`${(progress.percentage / 100) * 515.22} 515.22`}
                    className="transition-all duration-1000"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <GraduationCap className="w-7 h-7 text-violet-700 mb-2" />

                  <span className="text-4xl font-bold text-slate-900">
                    {progress.percentage}%
                  </span>

                  <span className="text-xs text-slate-500 mt-1">
                    Course progress
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
                {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              title: "Total Lessons",
              value: progress.totalLessons,
              description: "Available lessons",
              icon: BookOpen,
              color: "text-blue-700",
              bg: "bg-blue-500/10",
              border: "border-blue-200",
            },
            {
              title: "Completed",
              value: progress.completedCount,
              description: "Lessons completed",
              icon: CheckCircle2,
              color: "text-emerald-700",
              bg: "bg-emerald-500/10",
              border: "border-emerald-200",
            },
            {
              title: "Remaining",
              value: progress.remainingLessons,
              description: "Lessons to complete",
              icon: Target,
              color: "text-amber-700",
              bg: "bg-amber-500/10",
              border: "border-amber-200",
            },
            {
              title: "Subjects",
              value: progress.subjects.length,
              description: "Subjects with lessons",
              icon: GraduationCap,
              color: "text-violet-700",
              bg: "bg-violet-500/10",
              border: "border-violet-200",
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                className={`rounded-2xl border ${item.border} bg-white p-5 shadow-sm`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">
                      {item.title}
                    </p>

                    <h3 className="text-3xl font-bold text-slate-900 mt-3">
                      {item.value}
                    </h3>
                  </div>

                  <div className={`w-12 h-12 rounded-xl ${item.bg} flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${item.color}`} />
                  </div>
                </div>

                <p className="text-xs text-slate-500 mt-4">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* ACTIVITY AND SUBJECTS */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

          {/* ACTIVITY CHART */}
          <section className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Learning activity
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Your completed lessons over time
                </p>
              </div>

              <select
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white text-sm text-slate-700 px-3 py-2 outline-none focus:border-violet-500"
              >
                {PERIOD_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="text-3xl font-bold text-slate-900">
                {totalActivity}
              </div>

              <div className="text-xs text-slate-500">
                <span className="block text-emerald-700 font-medium">
                  Completed lessons
                </span>

                <span>During this period</span>
              </div>
            </div>

            <div className="mt-7 h-52 flex items-end gap-1.5 sm:gap-3">
              {activityData.map((item, index) => {
                const height =
                  item.count > 0
                    ? Math.max(
                        8,
                        (item.count / maxActivity) * 100
                      )
                    : 3;

                return (
                  <div
                    key={`${item.label}-${index}`}
                    className="flex-1 h-full flex flex-col items-center justify-end min-w-0"
                    title={`${item.count} completed lesson${item.count === 1 ? "" : "s"}`}
                  >
                    <span className="text-[10px] text-slate-500 mb-2">
                      {item.count > 0 ? item.count : ""}
                    </span>

                    <div className="w-full h-full flex items-end justify-center">
                      <div
                        className={`w-full max-w-10 rounded-t-md transition-all duration-500 ${
                          item.count > 0
                            ? "bg-gradient-to-t from-violet-700 to-violet-400"
                            : "bg-slate-100"
                        }`}
                        style={{
                          height: `${height}%`,
                          minHeight: "3px",
                        }}
                      />
                    </div>

                    <span className="text-[10px] sm:text-xs text-slate-500 mt-3 truncate max-w-full">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {totalActivity === 0 && (
              <p className="text-center text-xs text-slate-500 mt-4">
                No completed lessons recorded during this period.
              </p>
            )}
          </section>

          {/* SUBJECT PROGRESS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Subject progress
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Progress across your subjects
                </p>
              </div>

              <BookOpen className="w-5 h-5 text-violet-700" />
            </div>

            {progress.subjects.length === 0 ? (
              <div className="py-12 text-center">
                <BookOpen className="w-9 h-9 text-slate-300 mx-auto mb-3" />

                <p className="text-sm text-slate-500">
                  No subject lessons available yet.
                </p>
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {progress.subjects.slice(0, 6).map((subject) => (
                  <div key={subject.subject}>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="text-sm text-slate-700 truncate">
                        {subject.subject}
                      </span>

                      <span className="text-xs font-semibold text-slate-500 shrink-0">
                        {subject.percentage}%
                      </span>
                    </div>

                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${subject.percentage}%`,
                          backgroundColor: subject.color,
                        }}
                      />
                    </div>

                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {subject.completed} of {subject.total} lessons completed
                    </p>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={goToSubjects}
              className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 hover:bg-slate-50 py-3 text-sm font-medium text-slate-700 transition"
            >
              View all subjects
              <ChevronRight className="w-4 h-4" />
            </button>
          </section>
        </div>

        {/* LOWER DASHBOARD */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* RECENT ACTIVITY */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Recent activity
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Your recently completed lessons
                </p>
              </div>

              <Clock3 className="w-5 h-5 text-violet-700" />
            </div>

            {progress.recentActivity.length === 0 ? (
              <div className="py-10 text-center">
                <CalendarDays className="w-9 h-9 text-slate-300 mx-auto mb-3" />

                <p className="text-sm text-slate-500">
                  No completed lessons to display yet.
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  Completed lessons will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {progress.recentActivity.map((lesson, index) => (
                  <div
                    key={
                      lesson.id ||
                      lesson.lesson_id ||
                      `${lesson.title}-${index}`
                    }
                    className="flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                      <CircleCheck className="w-5 h-5 text-emerald-700" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {lesson.title ||
                          lesson.lesson_title ||
                          "Completed lesson"}
                      </p>

                      <p className="text-xs text-slate-500 mt-1">
                        {lesson.subject || "Other"}
                      </p>

                      <p className="text-[11px] text-slate-400 mt-1">
                        {formatDate(lesson.completed_at)}
                        {formatTime(lesson.completed_at)
                          ? ` · ${formatTime(lesson.completed_at)}`
                          : ""}
                      </p>
                    </div>

                    <span className="text-[10px] text-emerald-700 shrink-0">
                      Completed
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* ACHIEVEMENTS */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Learning highlights
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Your progress milestones
                </p>
              </div>

              <Award className="w-5 h-5 text-amber-600" />
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="w-11 h-11 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6 text-amber-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-800">
                    Lessons completed
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    You have completed {progress.completedCount} lesson{progress.completedCount === 1 ? "" : "s"}.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="w-11 h-11 rounded-xl bg-violet-50 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-6 h-6 text-violet-700" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-800">
                    Overall progress
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    You have completed {progress.percentage}% of your available lessons.
                  </p>
                </div>
              </div>

              {progress.bestSubject && (
                <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                    <Target className="w-6 h-6 text-emerald-700" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-slate-800">
                      Strongest subject
                    </h3>

                    <p className="text-xs text-slate-500 mt-1">
                      {progress.bestSubject.subject} — {progress.bestSubject.percentage}% completed.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={goToAchievements}
              className="mt-5 w-full flex items-center justify-center gap-2 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 py-3 text-sm font-medium text-violet-700 transition"
            >
              View achievements
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </div>

        {/* QUICK ACTIONS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">
              Quick access
            </h2>

            <p className="text-xs text-slate-500 mt-1">
              Continue with your learning activities
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {[
              {
                title: "My Subjects",
                description: "Explore your registered subjects",
                icon: BookOpen,
                action: goToSubjects,
                color: "text-blue-700",
                bg: "bg-blue-50",
              },
              {
                title: "My Lessons",
                description: "Continue your learning",
                icon: GraduationCap,
                action: goToLessons,
                color: "text-violet-700",
                bg: "bg-violet-50",
              },
              {
                title: "CBT Practice",
                description: "Test your knowledge",
                icon: Target,
                action: goToCBT,
                color: "text-emerald-700",
                bg: "bg-emerald-50",
              },
              {
                title: "Achievements",
                description: "View your milestones",
                icon: Award,
                action: goToAchievements,
                color: "text-amber-700",
                bg: "bg-amber-50",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.action}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-violet-200 p-4 text-left transition"
                >
                  <div className={`w-11 h-11 rounded-xl ${item.bg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 ${item.color}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {item.title}
                    </h3>

                    <p className="text-xs text-slate-500 mt-1">
                      {item.description}
                    </p>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-violet-700 transition shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* FOOTER */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 pt-5 pb-3 text-xs text-slate-400">
          <span>
            Scholiqen Academy · Student Progress
          </span>

          <span>
            Keep learning. Keep growing.
          </span>
        </div>
      </div>
    </div>
  );
}