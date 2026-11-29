import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion } from "framer-motion";

import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock3,
  Crown,
  Flame,
  GraduationCap,
  Lock,
  Medal,
  RefreshCw,
  Star,
  Target,
  Trophy,
  TrendingUp,
  Users,
  Wifi,
  WifiOff,
  Zap,
  CalendarDays,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import {
  useNavigate,
  useOutletContext,
} from "react-router-dom";

/* =========================================================
   CONFIGURATION
========================================================= */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const REFRESH_INTERVAL = 5000;

/* =========================================================
   HELPERS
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

        if (parsed && typeof parsed === "object") {
          return parsed;
        }
      } catch {
        // Continue.
      }
    }
  }

  return {};
};

/* =========================================================
   STUDENT REFERENCE
========================================================= */

const extractStudentReference = (
  source,
  depth = 0
) => {
  if (!source || depth > 6) return "";

  if (typeof source === "string") {
    const parsed = parseStoredValue(source);

    if (parsed && typeof parsed === "object") {
      return extractStudentReference(
        parsed,
        depth + 1
      );
    }

    return "";
  }

  if (typeof source !== "object") return "";

  const keys = [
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

  for (const key of keys) {
    const value = clean(source[key]);

    if (value) return value;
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

const getToken = () => {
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
        const value = clean(store.getItem(key));

        if (value) return value;
      } catch {
        // Continue.
      }
    }
  }

  return "";
};

const getStudentReference = (contextStudent) => {
  const fromContext =
    extractStudentReference(contextStudent);

  if (fromContext) return fromContext;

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

  const fromStorage =
    extractStudentReference(storedStudent);

  if (fromStorage) return fromStorage;

  const directKeys = [
    "studentReference",
    "student_reference",
    "student_ref",
    "studentRef",
    "student_reference_number",
  ];

  for (const store of [
    window.localStorage,
    window.sessionStorage,
  ]) {
    for (const key of directKeys) {
      try {
        const value = clean(store.getItem(key));

        if (value) return value;
      } catch {
        // Continue.
      }
    }
  }

  const token = getToken();

  if (token) {
    try {
      const payload = token.split(".")[1];

      if (payload) {
        const decoded = JSON.parse(
          window.atob(
            payload
              .replace(/-/g, "+")
              .replace(/_/g, "/")
          )
        );

        return extractStudentReference(decoded);
      }
    } catch {
      // Not a readable JWT.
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

  return Number.isNaN(date.getTime())
    ? null
    : date;
};

const getLessonCompletionDate = (lesson) => {
  return getDate(
    lesson?.completed_at ||
    lesson?.completedAt ||
    lesson?.completed_date ||
    lesson?.completedDate ||
    lesson?.updated_at ||
    lesson?.updatedAt
  );
};

const formatDate = (value) => {
  const date = getDate(value);

  if (!date) return "Date unavailable";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const isCompleted = (lesson) => {
  return (
    lesson?.completed === true ||
    lesson?.completed === "true" ||
    lesson?.completed === 1 ||
    lesson?.completed === "1" ||
    lesson?.status === "completed" ||
    lesson?.progress === 100
  );
};

/* =========================================================
   TOKEN-AWARE LESSON API
========================================================= */

const fetchStudentLessons = async (
  studentReference,
  signal
) => {
  if (!studentReference) {
    throw new Error(
      "Student reference not found. Please sign in again."
    );
  }

  const token = getToken();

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

  const response = await fetch(url.toString(), {
    method: "GET",
    headers,
    credentials: "include",
    signal,
  });

  let data;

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
      `Unable to load achievements (${response.status}).`
    );
  }

  if (Array.isArray(data.lessons)) {
    return data.lessons;
  }

  if (Array.isArray(data.data)) {
    return data.data;
  }

  return [];
};

/* =========================================================
   STREAK CALCULATION
========================================================= */

const getDayKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const calculateLearningStreak = (lessons) => {
  const completedDates = lessons
    .filter(isCompleted)
    .map(getLessonCompletionDate)
    .filter(Boolean)
    .map(getDayKey);

  const uniqueDays = [...new Set(completedDates)];

  if (!uniqueDays.length) {
    return {
      current: 0,
      longest: 0,
      dates: [],
    };
  }

  uniqueDays.sort((a, b) => b.localeCompare(a));

  const dateSet = new Set(uniqueDays);

  const today = new Date();
  const todayKey = getDayKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = getDayKey(yesterday);

  let current = 0;

  let cursor = new Date(today);

  if (
    !dateSet.has(todayKey) &&
    !dateSet.has(yesterdayKey)
  ) {
    current = 0;
  } else {
    if (dateSet.has(yesterdayKey)) {
      cursor = yesterday;
    }

    while (dateSet.has(getDayKey(cursor))) {
      current += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  const ascending = [...uniqueDays].sort();

  let longest = 0;
  let running = 0;
  let previous = null;

  ascending.forEach((key) => {
    const currentDate = new Date(`${key}T00:00:00`);

    if (previous) {
      const difference = Math.round(
        (currentDate - previous) / 86400000
      );

      running =
        difference === 1
          ? running + 1
          : 1;
    } else {
      running = 1;
    }

    longest = Math.max(longest, running);

    previous = currentDate;
  });

  return {
    current,
    longest,
    dates: uniqueDays,
  };
};

/* =========================================================
   SUBJECT MASTERY
========================================================= */

const calculateSubjects = (lessons) => {
  const map = new Map();

  lessons.forEach((lesson) => {
    const subject =
      clean(lesson.subject) || "Other";

    if (!map.has(subject)) {
      map.set(subject, {
        subject,
        total: 0,
        completed: 0,
      });
    }

    const item = map.get(subject);

    item.total += 1;

    if (isCompleted(lesson)) {
      item.completed += 1;
    }
  });

  return Array.from(map.values()).map((item) => ({
    ...item,
    percentage:
      item.total > 0
        ? Math.round(
            (item.completed / item.total) * 100
          )
        : 0,
  }));
};

/* =========================================================
   ACHIEVEMENT DEFINITIONS
========================================================= */

const createAchievement = ({
  id,
  title,
  description,
  category,
  icon,
  color,
  current = 0,
  target = 1,
  earnedDate = null,
  available = true,
  unavailableReason = "",
}) => {
  const progress = available
    ? Math.min(
        100,
        Math.round((current / Math.max(target, 1)) * 100)
      )
    : 0;

  const unlocked =
    available &&
    current >= target;

  return {
    id,
    title,
    description,
    category,
    icon,
    color,
    current,
    target,
    progress,
    unlocked,
    date: unlocked
      ? earnedDate || null
      : null,
    requirement: `${target} ${
      id.includes("lesson")
        ? "lessons completed"
        : "required"
    }`,
    available,
    unavailableReason,
  };
};

/* =========================================================
   BUILD LIVE ACHIEVEMENTS
========================================================= */

const buildAchievements = (
  lessons,
  extraMetrics = {}
) => {
  const completed = lessons.filter(isCompleted);

  const completedCount = completed.length;

  const subjects = calculateSubjects(lessons);

  const bestSubject = subjects.reduce(
    (best, subject) => {
      if (!best || subject.percentage > best.percentage) {
        return subject;
      }

      return best;
    },
    null
  );

  const streak = calculateLearningStreak(lessons);

  const completedDates = completed
    .map(getLessonCompletionDate)
    .filter(Boolean)
    .sort((a, b) => a - b);

  const firstLessonDate =
    completedDates.length
      ? formatDate(completedDates[0])
      : null;

  const achievementList = [
    createAchievement({
      id: "first-lesson",
      title: "First Step",
      description: "Complete your first lesson.",
      category: "Learning",
      icon: BookOpen,
      color: "blue",
      current: completedCount,
      target: 1,
      earnedDate: firstLessonDate,
    }),

    createAchievement({
      id: "ten-lessons",
      title: "Getting Started",
      description: "Complete 10 lessons.",
      category: "Learning",
      icon: GraduationCap,
      color: "blue",
      current: completedCount,
      target: 10,
    }),

    createAchievement({
      id: "fifty-lessons",
      title: "Knowledge Builder",
      description: "Complete 50 lessons.",
      category: "Learning",
      icon: Award,
      color: "violet",
      current: completedCount,
      target: 50,
    }),

    createAchievement({
      id: "hundred-lessons",
      title: "Learning Machine",
      description: "Complete 100 lessons.",
      category: "Learning",
      icon: Crown,
      color: "amber",
      current: completedCount,
      target: 100,
    }),

    createAchievement({
      id: "perfect-score",
      title: "Perfect Score",
      description: "Score 100% on an academic assessment.",
      category: "Performance",
      icon: Star,
      color: "yellow",
      current: extraMetrics.perfectScores || 0,
      target: 1,
      available:
        Number.isFinite(extraMetrics.perfectScores),
      unavailableReason:
        "Assessment score data is not connected yet.",
    }),

    createAchievement({
      id: "high-achiever",
      title: "High Achiever",
      description: "Reach an average academic score of 80% or higher.",
      category: "Performance",
      icon: Trophy,
      color: "orange",
      current: extraMetrics.averageScore || 0,
      target: 80,
      available:
        Number.isFinite(extraMetrics.averageScore),
      unavailableReason:
        "Academic assessment data is not connected yet.",
    }),

    createAchievement({
      id: "task-master",
      title: "Task Master",
      description: "Complete 20 academic tasks.",
      category: "Tasks",
      icon: Target,
      color: "emerald",
      current: extraMetrics.completedTasks || 0,
      target: 20,
      available:
        Number.isFinite(extraMetrics.completedTasks),
      unavailableReason:
        "Task completion data is not connected yet.",
    }),

    createAchievement({
      id: "cbt-challenger",
      title: "CBT Challenger",
      description: "Complete 10 CBT practice examinations.",
      category: "CBT",
      icon: Zap,
      color: "purple",
      current: extraMetrics.completedCBTs || 0,
      target: 10,
      available:
        Number.isFinite(extraMetrics.completedCBTs),
      unavailableReason:
        "CBT examination data is not connected yet.",
    }),

    createAchievement({
      id: "consistent-learner",
      title: "Consistent Learner",
      description: "Maintain a learning streak of 7 consecutive days.",
      category: "Consistency",
      icon: Flame,
      color: "red",
      current: streak.current,
      target: 7,
    }),

    createAchievement({
      id: "study-champion",
      title: "Study Champion",
      description: "Complete 25 hours of learning activity.",
      category: "Consistency",
      icon: Clock3,
      color: "pink",
      current: extraMetrics.studyHours || 0,
      target: 25,
      available:
        Number.isFinite(extraMetrics.studyHours),
      unavailableReason:
        "Study-time tracking data is not connected yet.",
    }),

    createAchievement({
      id: "subject-master",
      title: "Subject Master",
      description: "Reach 90% lesson completion in any subject.",
      category: "Mastery",
      icon: Medal,
      color: "indigo",
      current: bestSubject?.percentage || 0,
      target: 90,
    }),

    createAchievement({
      id: "community-learner",
      title: "Community Learner",
      description: "Participate in 10 academic discussions.",
      category: "Community",
      icon: Users,
      color: "teal",
      current: extraMetrics.discussions || 0,
      target: 10,
      available:
        Number.isFinite(extraMetrics.discussions),
      unavailableReason:
        "Discussion participation data is not connected yet.",
    }),
  ];

  return {
    achievements: achievementList,
    completedCount,
    totalLessons: lessons.length,
    unlockedCount: achievementList.filter(
      (item) => item.unlocked
    ).length,
    totalCount: achievementList.length,
    streak,
    subjects,
    bestSubject,
  };
};

/* =========================================================
   COLOR STYLES
========================================================= */

const COLOR_STYLES = {
  blue: {
    icon: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    bar: "bg-blue-500",
  },
  violet: {
    icon: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    bar: "bg-violet-500",
  },
  amber: {
    icon: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    bar: "bg-amber-500",
  },
  yellow: {
    icon: "text-yellow-700",
    bg: "bg-yellow-50",
    border: "border-yellow-200",
    bar: "bg-yellow-500",
  },
  orange: {
    icon: "text-orange-700",
    bg: "bg-orange-50",
    border: "border-orange-200",
    bar: "bg-orange-500",
  },
  emerald: {
    icon: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    bar: "bg-emerald-500",
  },
  purple: {
    icon: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    bar: "bg-purple-500",
  },
  red: {
    icon: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
    bar: "bg-red-500",
  },
  pink: {
    icon: "text-pink-700",
    bg: "bg-pink-50",
    border: "border-pink-200",
    bar: "bg-pink-500",
  },
  indigo: {
    icon: "text-indigo-700",
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    bar: "bg-indigo-500",
  },
  teal: {
    icon: "text-teal-700",
    bg: "bg-teal-50",
    border: "border-teal-200",
    bar: "bg-teal-500",
  },
};
/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentAchievements() {
  const navigate = useNavigate();

  const outletContext = useOutletContext() || {};

  const studentFromContext =
    outletContext.student ||
    outletContext.user ||
    outletContext.currentStudent ||
    outletContext.currentUser ||
    outletContext.studentData ||
    null;

  const student = useMemo(() => {
    if (studentFromContext) return studentFromContext;

    return getStoredObject([
      "scholiqen_academy_user",
      "scholiqen_student",
      "academyStudent",
      "student",
      "scholiqen_user",
    ]);
  }, [studentFromContext]);

  const studentReference = useMemo(
    () => getStudentReference(student),
    [student]
  );

  const studentName =
    clean(
      student?.firstName ||
      student?.first_name ||
      student?.name ||
      student?.fullName ||
      student?.full_name
    ) || "Student";

  const [lessons, setLessons] = useState([]);

  const [activeFilter, setActiveFilter] = useState("All");

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [connected, setConnected] = useState(false);

  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);

  const abortRef = useRef(null);

  const mountedRef = useRef(false);

  const requestRunningRef = useRef(false);

  /* -------------------------------------------------------
     LIVE FETCH
  ------------------------------------------------------- */

  const loadAchievements = useCallback(
    async (manual = false) => {
      if (!studentReference) {
        setLoading(false);
        setConnected(false);

        setError(
          "Your student reference could not be found. Please sign in again."
        );

        return;
      }

      if (requestRunningRef.current) return;

      if (abortRef.current) {
        abortRef.current.abort();
      }

      const controller = new AbortController();

      abortRef.current = controller;

      requestRunningRef.current = true;

      if (manual) {
        setRefreshing(true);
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
        if (err.name === "AbortError") return;

        if (!mountedRef.current) return;

        setConnected(false);

        setError(
          err.message ||
          "Unable to load your achievements."
        );
      } finally {
        requestRunningRef.current = false;

        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [studentReference]
  );

  /* -------------------------------------------------------
     AUTO REFRESH EVERY 5 SECONDS
  ------------------------------------------------------- */

  useEffect(() => {
    mountedRef.current = true;

    loadAchievements();

    const interval = setInterval(() => {
      loadAchievements();
    }, REFRESH_INTERVAL);

    return () => {
      mountedRef.current = false;

      clearInterval(interval);

      if (abortRef.current) {
        abortRef.current.abort();
      }

      requestRunningRef.current = false;
    };
  }, [loadAchievements]);

  /* -------------------------------------------------------
     LIVE ACHIEVEMENT DATA
  ------------------------------------------------------- */

  const achievementData = useMemo(
    () => buildAchievements(lessons),
    [lessons]
  );

  const {
    achievements,
    completedCount,
    totalLessons,
    unlockedCount,
    totalCount,
    streak,
    subjects,
    bestSubject,
  } = achievementData;

  const lockedCount = totalCount - unlockedCount;

  const completionPercentage =
    totalCount > 0
      ? Math.round(
          (unlockedCount / totalCount) * 100
        )
      : 0;

  const categories = [
    "All",
    "Learning",
    "Performance",
    "Tasks",
    "CBT",
    "Consistency",
    "Mastery",
    "Community",
  ];

  const filteredAchievements = useMemo(() => {
    if (activeFilter === "All") {
      return achievements;
    }

    return achievements.filter(
      (achievement) =>
        achievement.category === activeFilter
    );
  }, [achievements, activeFilter]);

  const unlockedAchievements = useMemo(
    () =>
      achievements.filter(
        (achievement) => achievement.unlocked
      ),
    [achievements]
  );

  const nextAchievement = useMemo(
    () =>
      achievements.find(
        (achievement) =>
          !achievement.unlocked &&
          achievement.available
      ) || null,
    [achievements]
  );

  /* -------------------------------------------------------
     NAVIGATION
  ------------------------------------------------------- */

  const goToProgress = () => {
    navigate("/academy/student/progress");
  };

  const goToLessons = () => {
    navigate("/academy/student/lessons");
  };

  const goToSubjects = () => {
    navigate("/academy/student/subjects");
  };

  /* -------------------------------------------------------
     LOADING SCREEN
  ------------------------------------------------------- */

  if (loading && lessons.length === 0) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F5F7FB]">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-200 bg-violet-50">
            <RefreshCw className="h-6 w-6 animate-spin text-violet-700" />
          </div>

          <h2 className="text-lg font-semibold text-slate-900">
            Loading achievements
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Checking your latest learning activity...
          </p>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------
     DASHBOARD
  ------------------------------------------------------- */

  return (
    <div className="student-achievements-page min-h-screen bg-[#F5F7FB] px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <style>{`
        .student-achievements-page {
          background: #F5F7FB;
          color: #0F172A;
        }

        .student-achievements-page button:focus-visible {
          outline: 3px solid rgba(124, 58, 237, 0.25);
          outline-offset: 3px;
        }
      `}</style>

      <div className="mx-auto max-w-7xl space-y-7">

        {/* HEADER */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
              <Trophy size={15} />
              Student achievements
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
              Your Achievements
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Every lesson completed is progress worth celebrating. Track your milestones and keep building your academic record.
            </p>

            <p className="mt-2 text-sm font-medium text-slate-700">
              Welcome back, {studentName}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
              {connected ? (
                <Wifi size={15} className="text-emerald-600" />
              ) : (
                <WifiOff size={15} className="text-red-500" />
              )}

              <span className={`text-xs font-medium ${
                connected
                  ? "text-emerald-700"
                  : "text-red-600"
              }`}>
                {connected ? "Live connection" : "Connection issue"}
              </span>
            </div>

            <button
              type="button"
              onClick={goToProgress}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <TrendingUp size={17} />
              View Progress
            </button>

            <button
              type="button"
              onClick={() => loadAchievements(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />

              {refreshing ? "Updating..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* CONNECTION ERROR */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />

              <div className="flex-1">
                <h3 className="text-sm font-semibold text-red-800">
                  Achievement data could not be updated
                </h3>

                <p className="mt-1 text-sm text-red-700">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={() => loadAchievements(true)}
                  className="mt-3 text-sm font-semibold text-red-800 underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LIVE STATUS */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {lastUpdated
              ? `Last updated ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for activity data"}
          </span>

          <span className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${
              connected ? "bg-emerald-500" : "bg-red-500"
            }`} />

            Automatic refresh every 5 seconds
          </span>
        </div>

        {/* SUMMARY CARDS */}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Achievements Earned",
              value: unlockedCount,
              description: "Milestones unlocked",
              icon: Trophy,
              iconColor: "text-amber-700",
              iconBg: "bg-amber-50",
              border: "border-amber-200",
            },
            {
              title: "Available Achievements",
              value: totalCount,
              description: "Total achievement types",
              icon: Award,
              iconColor: "text-blue-700",
              iconBg: "bg-blue-50",
              border: "border-blue-200",
            },
            {
              title: "Completion Rate",
              value: `${completionPercentage}%`,
              description: `${lockedCount} achievements remaining`,
              icon: Target,
              iconColor: "text-violet-700",
              iconBg: "bg-violet-50",
              border: "border-violet-200",
            },
            {
              title: "Learning Streak",
              value: `${streak.current} days`,
              description: `Longest: ${streak.longest} days`,
              icon: Flame,
              iconColor: "text-orange-700",
              iconBg: "bg-orange-50",
              border: "border-orange-200",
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

                    <h3 className="mt-3 text-3xl font-bold text-slate-900">
                      {item.value}
                    </h3>
                  </div>

                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.iconBg}`}>
                    <Icon className={`h-6 w-6 ${item.iconColor}`} />
                  </div>
                </div>

                <p className="mt-4 text-xs text-slate-500">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </section>

        {/* OVERALL ACHIEVEMENT PROGRESS */}
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-violet-50 via-white to-blue-50 p-6 shadow-sm sm:p-8">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                <Sparkles size={14} />
                Achievement overview
              </div>

              <h2 className="text-2xl font-bold text-slate-900">
                Your learning journey
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                You have earned {unlockedCount} out of {totalCount} achievement milestones. Keep completing lessons to unlock more.
              </p>

              <div className="mt-6 max-w-xl">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">
                    Achievement completion
                  </span>

                  <span className="font-bold text-violet-700">
                    {completionPercentage}%
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-200">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${completionPercentage}%`,
                    }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
                  />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-5 text-xs text-slate-500">
                <span>
                  <strong className="text-slate-900">
                    {completedCount}
                  </strong>{" "}
                  lessons completed
                </span>

                <span>
                  <strong className="text-slate-900">
                    {totalLessons}
                  </strong>{" "}
                  total lessons
                </span>

                <span>
                  <strong className="text-slate-900">
                    {subjects.length}
                  </strong>{" "}
                  subjects
                </span>
              </div>
            </div>

            <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-full border-[12px] border-violet-100 bg-white shadow-sm">
              <div className="text-center">
                <Trophy className="mx-auto mb-2 h-7 w-7 text-violet-700" />

                <p className="text-4xl font-bold text-slate-900">
                  {completionPercentage}%
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Unlocked
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* NEXT ACHIEVEMENT */}
        {nextAchievement && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-4">
                <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                  COLOR_STYLES[nextAchievement.color]?.bg ||
                  "bg-violet-50"
                } ${
                  COLOR_STYLES[nextAchievement.color]?.icon ||
                  "text-violet-700"
                }`}>
                  <nextAchievement.icon size={27} />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                    Next milestone
                  </p>

                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    {nextAchievement.title}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {nextAchievement.description}
                  </p>
                </div>
              </div>

              <div className="w-full lg:max-w-sm">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Progress
                  </span>

                  <span className="font-semibold text-slate-800">
                    {nextAchievement.current} / {nextAchievement.target}
                  </span>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      COLOR_STYLES[nextAchievement.color]?.bar ||
                      "bg-violet-500"
                    }`}
                    style={{
                      width: `${nextAchievement.progress}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500">
                  {nextAchievement.requirement}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* SUBJECT MASTERY */}
        {subjects.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Subject mastery
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Lesson completion across your subjects
                </p>
              </div>

              <Medal className="h-6 w-6 text-violet-700" />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {subjects.slice(0, 6).map((subject, index) => (
                <div
                  key={subject.subject}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="truncate text-sm font-semibold text-slate-800">
                      {subject.subject}
                    </span>

                    <span className="text-sm font-bold text-violet-700">
                      {subject.percentage}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all"
                      style={{
                        width: `${subject.percentage}%`,
                      }}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    {subject.completed} of {subject.total} lessons completed
                  </p>
                </div>
              ))}
            </div>

            {bestSubject && (
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />

                <p className="text-sm text-emerald-800">
                  Your strongest subject is{" "}
                  <strong>{bestSubject.subject}</strong> with{" "}
                  <strong>{bestSubject.percentage}%</strong> lesson completion.
                </p>
              </div>
            )}
          </section>
        )}

        {/* FILTERS */}
        <section>
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900">
              Achievement collection
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Explore the milestones available on your learning journey.
            </p>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => {
              const active = activeFilter === category;

              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveFilter(category)}
                  className={`whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                    active
                      ? "border-violet-700 bg-violet-700 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:bg-violet-50"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* ACHIEVEMENT GRID */}
        <section>
          {filteredAchievements.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
              <Award className="mx-auto h-10 w-10 text-slate-300" />

              <h3 className="mt-4 text-lg font-semibold text-slate-900">
                No achievements found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Try another category.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredAchievements.map(
                (achievement, index) => {
                  const Icon = achievement.icon;

                  const styles =
                    COLOR_STYLES[achievement.color] ||
                    COLOR_STYLES.violet;

                  return (
                    <motion.article
                      key={achievement.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: Math.min(index * 0.035, 0.25),
                      }}
                      className={`relative overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${
                        achievement.unlocked
                          ? styles.border
                          : "border-slate-200"
                      }`}
                    >
                      {/* STATUS */}
                      <div className="absolute right-4 top-4">
                        {achievement.unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                            <CheckCircle2 size={11} />
                            Earned
                          </span>
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-400">
                            <Lock size={14} />
                          </span>
                        )}
                      </div>

                      {/* ICON */}
                      <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${styles.bg} ${styles.icon}`}>
                        <Icon size={27} />
                      </div>

                      {/* TITLE */}
                      <div className="mb-2 pr-12">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {achievement.category}
                        </p>

                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                          {achievement.title}
                        </h3>
                      </div>

                      <p className="min-h-[48px] text-sm leading-6 text-slate-500">
                        {achievement.description}
                      </p>

                      {/* EARNED */}
                      {achievement.unlocked ? (
                        <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                          <span className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                            <CheckCircle2 size={14} />
                            Achievement earned
                          </span>

                          <span className="text-xs text-slate-400">
                            {achievement.date
                              ? formatDate(achievement.date)
                              : "Unlocked"}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-5 border-t border-slate-100 pt-4">
                          {achievement.available ? (
                            <>
                              <div className="mb-2 flex items-center justify-between text-xs">
                                <span className="text-slate-500">
                                  Progress
                                </span>

                                <span className="font-semibold text-slate-700">
                                  {achievement.current} / {achievement.target}
                                </span>
                              </div>

                              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full transition-all duration-700 ${styles.bar}`}
                                  style={{
                                    width: `${achievement.progress}%`,
                                  }}
                                />
                              </div>

                              <p className="mt-2 text-xs text-slate-500">
                                {achievement.requirement}
                              </p>
                            </>
                          ) : (
                            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                              <p className="text-xs font-medium text-slate-600">
                                Awaiting activity data
                              </p>

                              <p className="mt-1 text-[11px] leading-5 text-slate-400">
                                {achievement.unavailableReason}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.article>
                  );
                }
              )}
            </div>
          )}
        </section>

        {/* UNLOCKED ACHIEVEMENTS */}
        {unlockedAchievements.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
                <Crown className="h-5 w-5 text-amber-700" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Your earned achievements
                </h2>

                <p className="text-xs text-slate-500">
                  Milestones confirmed by your learning activity
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {unlockedAchievements.map((achievement) => {
                const Icon = achievement.icon;

                const styles =
                  COLOR_STYLES[achievement.color] ||
                  COLOR_STYLES.violet;

                return (
                  <div
                    key={achievement.id}
                    className={`inline-flex items-center gap-2 rounded-full border ${styles.border} ${styles.bg} px-3 py-2`}
                  >
                    <Icon
                      size={14}
                      className={styles.icon}
                    />

                    <span className="text-xs font-semibold text-slate-700">
                      {achievement.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* MOTIVATION */}
        <section className="rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-blue-50 p-6 shadow-sm sm:p-7">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100">
                <Flame className="h-6 w-6 text-violet-700" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Keep going, {studentName}.
                </h3>

                <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                  You have completed {completedCount} lessons and earned {unlockedCount} achievements. Stay consistent and keep building your knowledge.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={goToLessons}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-800"
            >
              <BookOpen size={17} />
              Continue Learning
              <ArrowRight size={16} />
            </button>
          </div>
        </section>

        {/* FOOTER */}
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <span>Scholiqen Academy · Student Achievements</span>

          <span>
            {lastUpdated
              ? `Updated ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for live data"}
          </span>
        </div>
      </div>
    </div>
  );
}