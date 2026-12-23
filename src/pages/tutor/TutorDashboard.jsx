
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FolderOpen,
  GraduationCap,
  Loader2,
  Radio,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
  CalendarDays,
  ChevronRight,
  Activity,
  Plus,
  PenTool,
} from "lucide-react";

/* ============================================================
   CONFIGURATION
============================================================ */

const ACADEMY_USER_KEY = "scholiqen_academy_user";

const TUTOR_REFERENCE_KEYS = [
  "tutorReference",
  "tutor",
  "academyTutor",
  "scholiqen_user",
];

const LIVE_CLASS_ROUTE = "/academy/tutor/live";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const REFRESH_INTERVAL = 15000;

/* ============================================================
   HELPERS
============================================================ */

const safeArray = (value) =>
  Array.isArray(value) ? value : [];

const firstDefined = (object, keys, fallback = null) => {
  if (!object || typeof object !== "object") return fallback;

  for (const key of keys) {
    if (object[key] !== undefined && object[key] !== null) {
      return object[key];
    }
  }

  return fallback;
};

const getArrayFromResponse = (response, keys = []) => {
  if (Array.isArray(response)) return response;

  if (!response || typeof response !== "object") return [];

  for (const key of keys) {
    if (Array.isArray(response[key])) return response[key];
  }

  if (response.data && typeof response.data === "object") {
    for (const key of keys) {
      if (Array.isArray(response.data[key])) {
        return response.data[key];
      }
    }
  }

  return [];
};

const toNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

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

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
};

const getActivityDate = (activity) =>
  firstDefined(
    activity,
    [
      "createdAt",
      "created_at",
      "startedAt",
      "started_at",
      "updatedAt",
      "updated_at",
      "scheduledAt",
      "scheduled_at",
    ],
    null
  );

const getActivityLabel = (activity) => {
  const type = String(
    firstDefined(
      activity,
      ["activityType", "activity_type", "type"],
      "Activity"
    )
  ).toLowerCase();

  const labels = {
    live_class: "Live class",
    live: "Live class",
    task: "Task",
    assignment: "Assignment",
    material: "Material",
    lesson: "Lesson",
    submission: "Submission",
    attendance: "Attendance",
    class: "Class",
  };

  return labels[type] || type.replace(/_/g, " ");
};

const getTutorReference = () => {
  for (const key of TUTOR_REFERENCE_KEYS) {
    const stored = localStorage.getItem(key);

    if (!stored) continue;

    try {
      const parsed = JSON.parse(stored);

      if (typeof parsed === "string" && parsed.trim()) {
        return parsed.trim();
      }

      if (parsed && typeof parsed === "object") {
        const reference = firstDefined(
          parsed,
          [
            "reference",
            "tutorReference",
            "tutor_reference",
            "applicationReference",
            "application_reference",
          ],
          ""
        );

        if (reference) return String(reference).trim();
      }
    } catch {
      if (String(stored).trim()) {
        return String(stored).trim();
      }
    }
  }

  return "";
};

/* ============================================================
   API REQUEST
============================================================ */

const request = async (endpoint, tutorReference, options = {}) => {
  const headers = {
    Accept: "application/json",
    ...(options.body
      ? { "Content-Type": "application/json" }
      : {}),
    "x-tutor-reference": tutorReference,
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      firstDefined(
        data,
        ["message", "error"],
        `Request failed with status ${response.status}`
      )
    );
  }

  return data;
};

/* ============================================================
   SMALL UI COMPONENTS
============================================================ */

const SectionHeader = ({ title, description, action, onAction }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 className="text-lg font-bold tracking-tight text-slate-800">
        {title}
      </h2>
      {description && (
        <p className="mt-1 text-sm text-slate-500">
          {description}
        </p>
      )}
    </div>

    {action && (
      <button
        type="button"
        onClick={onAction}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 transition hover:text-sky-900"
      >
        {action}
        <ChevronRight size={15} />
      </button>
    )}
  </div>
);

const LoadingState = ({ message = "Loading your dashboard..." }) => (
  <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-8 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
      <Loader2 size={20} className="animate-spin" />
    </div>
    <p className="mt-3 text-sm font-semibold text-slate-700">
      {message}
    </p>
    <p className="mt-1 text-xs text-slate-400">
      Connecting to your Academy workspace.
    </p>
  </div>
);

const EmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="flex min-h-[210px] flex-col items-center justify-center px-5 py-8 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-100 bg-slate-50 text-slate-400">
      <Icon size={23} />
    </div>

    <h3 className="mt-4 text-sm font-bold text-slate-700">
      {title}
    </h3>

    <p className="mt-1 max-w-xs text-xs leading-6 text-slate-500">
      {description}
    </p>

    {actionLabel && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-800"
      >
        {actionLabel}
        <ArrowRight size={14} />
      </button>
    )}
  </div>
);

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconStyle,
  onClick,
  loading,
  index,
}) => (
  <motion.button
    type="button"
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35, delay: index * 0.06 }}
    onClick={onClick}
    className="group relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-sky-200 hover:shadow-lg hover:shadow-slate-200/50"
  >
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500">
          {title}
        </p>

        <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-800">
          {loading ? (
            <span className="inline-block h-9 w-12 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            value
          )}
        </p>

        <p className="mt-1.5 text-xs text-slate-400">
          {description}
        </p>
      </div>

      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconStyle}`}
      >
        <Icon size={21} />
      </div>
    </div>

    <div className="mt-5 flex items-center gap-1 text-xs font-bold text-slate-400 transition group-hover:text-sky-700">
      View details
      <ArrowRight
        size={13}
        className="transition group-hover:translate-x-1"
      />
    </div>
  </motion.button>
);

const QuickAction = ({ icon: Icon, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md"
  >
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 transition group-hover:bg-sky-100">
      <Icon size={19} />
    </div>

    <div className="min-w-0 flex-1">
      <p className="text-sm font-bold text-slate-800">
        {title}
      </p>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>

    <ArrowRight
      size={15}
      className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-700"
    />
  </button>
);

/* ============================================================
   DASHBOARD
============================================================ */

const TutorDashboard = () => {
  const navigate = useNavigate();
  const mountedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [classes, setClasses] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [liveClasses, setLiveClasses] = useState([]);
  const [activities, setActivities] = useState([]);

  /* ----------------------------------------------------------
     TUTOR SESSION
  ---------------------------------------------------------- */

  const tutor = useMemo(() => {
    try {
      const stored = localStorage.getItem(ACADEMY_USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error("Unable to read tutor session:", error);
      return null;
    }
  }, []);

  const tutorReference = useMemo(
    () => getTutorReference() || String(
      firstDefined(
        tutor,
        [
          "reference",
          "tutorReference",
          "tutor_reference",
          "applicationReference",
          "application_reference",
        ],
        ""
      )
    ).trim(),
    [tutor]
  );

  const tutorName = useMemo(() => {
    if (!tutor) return "Tutor";

    const fullName = [
      tutor.firstName,
      tutor.middleName,
      tutor.lastName,
      tutor.first_name,
      tutor.middle_name,
      tutor.last_name,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    return (
      fullName ||
      tutor.fullName ||
      tutor.full_name ||
      tutor.name ||
      "Tutor"
    );
  }, [tutor]);

  const firstName = tutorName.split(" ")[0] || "Tutor";

  /* ----------------------------------------------------------
     DATA LOADERS
  ---------------------------------------------------------- */

  const loadClasses = useCallback(async (reference) => {
    const query = `?reference=${encodeURIComponent(reference)}`;

    const response = await request(
      `/api/academy/tutor/classes${query}`,
      reference
    );

    return getArrayFromResponse(response, [
      "classes",
      "registeredClasses",
      "results",
      "rows",
    ]);
  }, []);

  const loadTasks = useCallback(async (reference) => {
    const query = `?reference=${encodeURIComponent(reference)}`;

    const response = await request(
      `/api/academy/tutor/tasks${query}`,
      reference
    );

    return getArrayFromResponse(response, [
      "tasks",
      "results",
      "rows",
    ]);
  }, []);

  const loadSubmissions = useCallback(async (reference) => {
    const query = `?reference=${encodeURIComponent(reference)}`;

    const response = await request(
      `/api/academy/tutor/tasks/submissions${query}`,
      reference
    );

    return getArrayFromResponse(response, [
      "submissions",
      "results",
      "rows",
    ]);
  }, []);

  const loadLiveClasses = useCallback(async (reference) => {
    const query = `?reference=${encodeURIComponent(reference)}`;

    const response = await request(
      `/api/academy/tutor/live-classes${query}`,
      reference
    );

    return getArrayFromResponse(response, [
      "liveClasses",
      "live_classes",
      "classes",
      "results",
      "rows",
    ]);
  }, []);

  const loadActivities = useCallback(async (reference, classList) => {
    const uniqueClasses = safeArray(classList).slice(0, 20);

    if (!uniqueClasses.length) return [];

    const classRequests = uniqueClasses.map(async (item) => {
      const grade = firstDefined(
        item,
        ["grade", "classGrade", "class_grade"],
        ""
      );

      const subjects = safeArray(item.subjects).slice(0, 10);

      if (!subjects.length) return [];

      const subjectRequests = subjects.map(async (subject) => {
        const subjectName =
          typeof subject === "string"
            ? subject
            : firstDefined(
                subject,
                ["name", "subject", "title"],
                ""
              );

        if (!subjectName) return [];

        const query =
          `?reference=${encodeURIComponent(reference)}` +
          `&grade=${encodeURIComponent(grade)}` +
          `&subject=${encodeURIComponent(subjectName)}`;

        try {
          const response = await request(
            `/api/academy/tutor/class-activities${query}`,
            reference
          );

          return getArrayFromResponse(response, [
            "activities",
            "results",
            "rows",
          ]);
        } catch (activityError) {
          console.warn(
            "Unable to load class activity:",
            activityError
          );
          return [];
        }
      });

      return (await Promise.all(subjectRequests)).flat();
    });

    return (await Promise.all(classRequests)).flat();
  }, []);

  /* ----------------------------------------------------------
     LOAD DASHBOARD
  ---------------------------------------------------------- */

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!tutorReference) {
        setLoading(false);
        setError("Your tutor session could not be identified. Please log in again.");
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        setError("");

        const [
          classResult,
          taskResult,
          submissionResult,
          liveResult,
        ] = await Promise.allSettled([
          loadClasses(tutorReference),
          loadTasks(tutorReference),
          loadSubmissions(tutorReference),
          loadLiveClasses(tutorReference),
        ]);

        if (!mountedRef.current) return;

        let loadedClasses = classes;

        if (classResult.status === "fulfilled") {
          loadedClasses = safeArray(classResult.value);
          setClasses(loadedClasses);
        } else {
          console.warn("Classes request failed:", classResult.reason);
        }

        if (taskResult.status === "fulfilled") {
          setTasks(safeArray(taskResult.value));
        } else {
          console.warn("Tasks request failed:", taskResult.reason);
        }

        if (submissionResult.status === "fulfilled") {
          setSubmissions(safeArray(submissionResult.value));
        } else {
          console.warn(
            "Submissions request failed:",
            submissionResult.reason
          );
        }

        if (liveResult.status === "fulfilled") {
          setLiveClasses(safeArray(liveResult.value));
        } else {
          console.warn("Live classes request failed:", liveResult.reason);
        }

        const activityData = await loadActivities(
          tutorReference,
          loadedClasses
        );

        if (!mountedRef.current) return;

        setActivities(safeArray(activityData));
        setLastUpdated(new Date());
      } catch (dashboardError) {
        console.error("Tutor dashboard refresh error:", dashboardError);

        if (mountedRef.current) {
          setError(
            dashboardError.message ||
              "Unable to refresh your dashboard."
          );
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [
      tutorReference,
      classes,
      loadClasses,
      loadTasks,
      loadSubmissions,
      loadLiveClasses,
      loadActivities,
    ]
  );

  /* ----------------------------------------------------------
     INITIAL LOAD AND POLLING
  ---------------------------------------------------------- */

  useEffect(() => {
    mountedRef.current = true;

    loadDashboard();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        loadDashboard({ silent: true });
      }
    }, REFRESH_INTERVAL);

    return () => {
      mountedRef.current = false;
      window.clearInterval(interval);
    };
  }, [loadDashboard]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadDashboard({ silent: true });
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [loadDashboard]);

  /* ----------------------------------------------------------
     CALCULATED STATISTICS
  ---------------------------------------------------------- */

  const totalClasses = classes.length;

  const totalStudents = useMemo(() => {
    const studentIds = new Set();
    let fallbackCount = 0;

    classes.forEach((item, index) => {
      const students = safeArray(item.students);

      students.forEach((student, studentIndex) => {
        const id = firstDefined(
          student,
          [
            "id",
            "studentId",
            "student_id",
            "enrollmentId",
            "enrollment_id",
            "email",
            "studentReference",
            "student_reference",
          ],
          `class-${index}-student-${studentIndex}`
        );

        studentIds.add(String(id));
      });

      const count = firstDefined(
        item,
        [
          "verifiedStudentCount",
          "verified_student_count",
          "studentCount",
          "student_count",
        ],
        null
      );

      if (count !== null && students.length === 0) {
        fallbackCount += toNumber(count);
      }
    });

    return studentIds.size + fallbackCount;
  }, [classes]);

  const activeTasks = useMemo(
    () =>
      tasks.filter((task) => {
        const status = String(
          firstDefined(
            task,
            ["status", "taskStatus", "task_status"],
            "active"
          )
        ).toLowerCase();

        return ![
          "completed",
          "closed",
          "cancelled",
          "canceled",
          "archived",
          "expired",
        ].includes(status);
      }).length,
    [tasks]
  );

  const pendingReviews = useMemo(
    () =>
      submissions.filter((submission) => {
        const status = String(
          firstDefined(
            submission,
            ["status", "submissionStatus", "submission_status"],
            "pending"
          )
        ).toLowerCase();

        return [
          "pending",
          "submitted",
          "awaiting_review",
          "awaiting-review",
          "ungraded",
          "review",
        ].includes(status);
      }).length,
    [submissions]
  );

  const activeLiveClasses = useMemo(
    () =>
      liveClasses.filter((item) => {
        const status = String(
          firstDefined(item, ["status", "state"], "")
        ).toLowerCase();

        return (
          ["live", "active", "started"].includes(status) ||
          Boolean(firstDefined(item, ["isLive", "is_live"], false))
        );
      }),
    [liveClasses]
  );

  const liveClassToShow =
    activeLiveClasses[0] || liveClasses[0] || null;

  /* ----------------------------------------------------------
     RECENT ACTIVITY
  ---------------------------------------------------------- */

  const recentActivity = useMemo(() => {
    const combined = [
      ...activities,

      ...tasks.map((task) => ({
        ...task,
        activityType: "task",
        title: firstDefined(task, ["title", "name"], "Task created"),
        createdAt: firstDefined(
          task,
          ["createdAt", "created_at"],
          null
        ),
      })),

      ...liveClasses.map((live) => ({
        ...live,
        activityType: "live_class",
        title: firstDefined(
          live,
          ["title", "className", "class_name", "subject"],
          "Live class"
        ),
        createdAt: firstDefined(
          live,
          [
            "createdAt",
            "created_at",
            "scheduledAt",
            "scheduled_at",
            "startedAt",
            "started_at",
          ],
          null
        ),
      })),
    ];

    const seen = new Set();

    return combined
      .filter((item) => {
        const id = String(
          firstDefined(
            item,
            ["id", "activityId", "activity_id"],
            `${getActivityLabel(item)}-${getActivityDate(item)}-${item.title || ""}`
          )
        );

        if (seen.has(id)) return false;

        seen.add(id);
        return true;
      })
      .filter((item) => {
        const date = getActivityDate(item);
        return date && !Number.isNaN(new Date(date).getTime());
      })
      .sort(
        (a, b) =>
          new Date(getActivityDate(b)).getTime() -
          new Date(getActivityDate(a)).getTime()
      )
      .slice(0, 8);
  }, [activities, tasks, liveClasses]);

  /* ----------------------------------------------------------
     DASHBOARD NAVIGATION DATA
  ---------------------------------------------------------- */

  const stats = [
    {
      title: "My Classes",
      value: totalClasses,
      description: "Classes assigned to you",
      icon: BookOpen,
      iconStyle: "bg-sky-50 text-sky-700",
      path: "/academy/tutor/classes",
    },
    {
      title: "Students",
      value: totalStudents,
      description: "Students across your classes",
      icon: Users,
      iconStyle: "bg-violet-50 text-violet-700",
      path: "/academy/tutor/students",
    },
    {
      title: "Active Tasks",
      value: activeTasks,
      description: "Tasks currently running",
      icon: ClipboardList,
      iconStyle: "bg-emerald-50 text-emerald-700",
      path: "/academy/tutor/tasks",
    },
    {
      title: "Pending Reviews",
      value: pendingReviews,
      description: "Submissions awaiting review",
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-700",
      path: "/academy/tutor/tasks",
    },
  ];

  const quickActions = [
    {
      title: "Create a task",
      description: "Set work for your students.",
      icon: ClipboardList,
      path: "/academy/tutor/tasks/create",
    },
    {
      title: "Start a live class",
      description: "Teach students in your virtual classroom.",
      icon: Radio,
      path: LIVE_CLASS_ROUTE,
    },
    {
      title: "Upload materials",
      description: "Share PDFs, slides and study resources.",
      icon: FolderOpen,
      path: "/academy/tutor/materials/upload",
    },
    {
      title: "Create a lesson",
      description: "Prepare and organise a lesson.",
      icon: GraduationCap,
      path: "/academy/tutor/lessons/create",
    },
  ];

  /* ----------------------------------------------------------
     RENDER
  ---------------------------------------------------------- */

  return (
    <div className="min-h-full space-y-8 bg-[#edf3f9] px-1 pb-8">

      {/* TOP STATUS BAR */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:px-5">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span
              className={`absolute inline-flex h-full w-full rounded-full opacity-40 ${
                loading ? "bg-amber-400" : "bg-emerald-400"
              }`}
            />
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                loading ? "bg-amber-500" : "bg-emerald-500"
              }`}
            />
          </span>

          <div>
            <p className="text-xs font-bold text-slate-700">
              {loading ? "Updating dashboard" : "Your workspace is up to date"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              {lastUpdated
                ? `Last checked at ${formatTime(lastUpdated)}`
                : "Connecting to your Academy data"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard({ silent: true })}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <RefreshCw size={14} />
          )}
          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-red-600"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-red-800">
              Dashboard update issue
            </p>
            <p className="mt-1 text-xs leading-5 text-red-700">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadDashboard()}
            className="shrink-0 text-xs font-bold text-red-700 hover:text-red-900"
          >
            Try again
          </button>
        </div>
      )}

      {/* WELCOME HERO */}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-[28px] bg-[#15365f] px-6 py-8 shadow-xl shadow-slate-300/40 sm:px-9 sm:py-10"
      >
        <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-36 right-[25%] h-72 w-72 rounded-full bg-indigo-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
              <Sparkles size={13} className="text-sky-300" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-100">
                Tutor workspace
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px]">
              Welcome back, {firstName}.
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-blue-100/75">
              Everything you need to manage your teaching is right here.
              Check your classes, guide your students, review submissions
              and continue building great learning experiences.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate("/academy/tutor/classes")}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs font-extrabold text-[#15365f] shadow-lg transition hover:-translate-y-0.5 hover:bg-sky-50"
              >
                View my classes
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={() => navigate(LIVE_CLASS_ROUTE)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-xs font-bold text-white transition hover:bg-white/15"
              >
                <Radio size={15} />
                Open live classroom
              </button>
            </div>
          </div>

          <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm lg:w-64">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                <CheckCircle2 size={24} />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Tutor account
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-200">
                    Workspace active
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-100/50">
                Signed in as
              </p>
              <p className="mt-1 truncate text-sm font-bold text-white">
                {tutorName}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* TEACHING OVERVIEW */}

      <section>
        <SectionHeader
          title="Teaching overview"
          description="A quick look at your teaching activity."
        />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat, index) => (
            <StatCard
              key={stat.title}
              {...stat}
              index={index}
              loading={loading}
              onClick={() => navigate(stat.path)}
            />
          ))}
        </div>
      </section>

      {/* QUICK ACTIONS */}

      <section>
        <SectionHeader
          title="Quick actions"
          description="Get straight to the tools you use most."
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <QuickAction
              key={action.title}
              {...action}
              onClick={() => navigate(action.path)}
            />
          ))}
        </div>
      </section>

      {/* CLASSES AND LIVE CLASS */}

      <div className="grid items-start gap-5 xl:grid-cols-[1.2fr_0.8fr]">

        {/* MY CLASSES */}

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                My classes
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your assigned teaching groups.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate("/academy/tutor/classes")}
              className="rounded-lg px-2 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-50"
            >
              View all
            </button>
          </div>

          <div className="p-4 sm:p-5">
            {loading && classes.length === 0 ? (
              <LoadingState message="Loading your classes..." />
            ) : classes.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No classes assigned yet"
                description="Your assigned classes will appear here when they are connected to your tutor account."
                actionLabel="Open classes"
                onAction={() => navigate("/academy/tutor/classes")}
              />
            ) : (
              <div className="space-y-3">
                {classes.slice(0, 6).map((item, index) => {
                  const grade = firstDefined(
                    item,
                    ["grade", "classGrade", "class_grade"],
                    "Class"
                  );

                  const className = firstDefined(
                    item,
                    ["className", "class_name", "name"],
                    "Assigned class"
                  );

                  const students = safeArray(item.students);

                  const studentCount = firstDefined(
                    item,
                    [
                      "verifiedStudentCount",
                      "verified_student_count",
                      "studentCount",
                      "student_count",
                    ],
                    students.length
                  );

                  const subjects = safeArray(item.subjects)
                    .map((subject) =>
                      typeof subject === "string"
                        ? subject
                        : firstDefined(
                            subject,
                            ["name", "subject", "title"],
                            ""
                          )
                    )
                    .filter(Boolean);

                  return (
                    <motion.button
                      key={
                        item.id ||
                        `${className}-${grade}-${index}`
                      }
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.04 }}
                      type="button"
                      onClick={() => navigate("/academy/tutor/classes")}
                      className="group flex w-full items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-left transition hover:border-sky-200 hover:bg-sky-50/60"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-sky-700 shadow-sm ring-1 ring-slate-100">
                        <BookOpen size={20} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800">
                          {className}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span>{grade}</span>
                          <span className="flex items-center gap-1">
                            <Users size={12} />
                            {toNumber(studentCount)} students
                          </span>
                        </div>

                        {subjects.length > 0 && (
                          <p className="mt-2 truncate text-[11px] text-slate-400">
                            {subjects.slice(0, 4).join(" · ")}
                          </p>
                        )}
                      </div>

                      <ArrowRight
                        size={16}
                        className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-sky-700"
                      />
                    </motion.button>
                  );
                })}

                {classes.length > 6 && (
                  <button
                    type="button"
                    onClick={() => navigate("/academy/tutor/classes")}
                    className="w-full rounded-xl py-3 text-xs font-bold text-sky-700 transition hover:bg-sky-50"
                  >
                    View all {classes.length} classes
                    <ArrowRight size={13} className="ml-1 inline" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* LIVE CLASSROOM */}

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Live classroom
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Your online teaching sessions.
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                activeLiveClasses.length > 0
                  ? "bg-red-50 text-red-600"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  activeLiveClasses.length > 0
                    ? "animate-pulse bg-red-500"
                    : "bg-slate-400"
                }`}
              />
              {activeLiveClasses.length > 0 ? "Live now" : "Offline"}
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {loading && liveClasses.length === 0 ? (
              <LoadingState message="Checking live classroom..." />
            ) : liveClassToShow ? (
              <div>
                <div className="rounded-2xl bg-[#15365f] p-5 text-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sky-200">
                        <Radio size={21} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">
                          {firstDefined(
                            liveClassToShow,
                            [
                              "title",
                              "className",
                              "class_name",
                              "subject",
                            ],
                            "Live class"
                          )}
                        </p>

                        <p className="mt-1 truncate text-xs text-blue-100/65">
                          {firstDefined(
                            liveClassToShow,
                            ["grade", "classGrade", "class_grade"],
                            "Teaching session"
                          )}
                          {firstDefined(
                            liveClassToShow,
                            ["subject"],
                            ""
                          ) && ` · ${liveClassToShow.subject}`}
                        </p>
                      </div>
                    </div>

                    {activeLiveClasses.length > 0 && (
                      <span className="rounded-full bg-red-400/15 px-2.5 py-1 text-[9px] font-bold text-red-200">
                        LIVE
                      </span>
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3">
                      <p className="text-[10px] text-blue-100/60">
                        Room
                      </p>
                      <p className="mt-1 truncate text-sm font-bold">
                        {firstDefined(
                          liveClassToShow,
                          ["roomCode", "room_code"],
                          "Not assigned"
                        )}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.07] p-3">
                      <p className="text-[10px] text-blue-100/60">
                        Students
                      </p>
                      <p className="mt-1 text-sm font-bold">
                        {toNumber(
                          firstDefined(
                            liveClassToShow,
                            [
                              "participantCount",
                              "participant_count",
                              "studentCount",
                              "student_count",
                            ],
                            0
                          )
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(LIVE_CLASS_ROUTE)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-3 text-xs font-bold text-white transition hover:bg-sky-800"
                >
                  {activeLiveClasses.length > 0
                    ? "Open live classroom"
                    : "Manage live classroom"}
                  <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <EmptyState
                icon={Radio}
                title="No live session at the moment"
                description="When you schedule or start a live teaching session, its details will appear here."
                actionLabel="Open live classroom"
                onAction={() => navigate(LIVE_CLASS_ROUTE)}
              />
            )}
          </div>
        </section>
      </div>

      {/* RECENT ACTIVITY */}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Recent activity
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              A timeline of activity across your teaching workspace.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-500">
            <RefreshCw size={11} />
            Updates every 15 seconds
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {loading && recentActivity.length === 0 ? (
            <LoadingState message="Loading recent activity..." />
          ) : recentActivity.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No activity to show yet"
              description="Your recent tasks, class activities and live sessions will appear here as you use your workspace."
            />
          ) : (
            <div className="space-y-1">
              {recentActivity.map((activity, index) => {
                const type = getActivityLabel(activity);
                const date = getActivityDate(activity);

                return (
                  <motion.div
                    key={`${activity.id || index}-${date}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.035 }}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-50 sm:px-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                      <ActivityTypeIcon type={type} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-700">
                        {firstDefined(
                          activity,
                          ["title", "name"],
                          "Academy activity"
                        )}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="capitalize">{type}</span>
                        <span>·</span>
                        <span>{formatDate(date)}</span>
                        {formatTime(date) && (
                          <>
                            <span>·</span>
                            <span>{formatTime(date)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <span className="hidden rounded-lg bg-slate-50 px-2.5 py-1 text-[10px] font-semibold capitalize text-slate-500 sm:inline-flex">
                      {type}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* TEACHING WORKSPACE */}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <Sparkles size={19} />
              </div>

              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Your teaching workspace
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your teaching tools, all in one place.
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-500">
              Manage live teaching sessions, prepare lessons, share learning
              materials and work with your students through the Scholiqen
              teaching environment.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            <WorkspaceButton
              icon={Radio}
              label="Live class"
              onClick={() => navigate(LIVE_CLASS_ROUTE)}
            />

            <WorkspaceButton
              icon={PenTool}
              label="Whiteboard"
              onClick={() => navigate("/academy/tutor/whiteboard")}
            />

            <WorkspaceButton
              icon={FolderOpen}
              label="Materials"
              onClick={() => navigate("/academy/tutor/materials")}
            />
          </div>
        </div>
      </section>
    </div>
  );
};

/* ============================================================
   ACTIVITY ICON
============================================================ */

const ActivityTypeIcon = ({ type }) => {
  const value = String(type || "").toLowerCase();

  if (value.includes("live")) return <Radio size={17} />;
  if (value.includes("task")) return <ClipboardList size={17} />;
  if (value.includes("material")) return <FolderOpen size={17} />;
  if (value.includes("lesson")) return <GraduationCap size={17} />;
  if (value.includes("submission")) return <CheckCircle2 size={17} />;
  if (value.includes("class")) return <BookOpen size={17} />;

  return <TrendingUp size={17} />;
};

/* ============================================================
   WORKSPACE BUTTON
============================================================ */

const WorkspaceButton = ({ icon: Icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"
  >
    <Icon size={15} />
    {label}
  </button>
);

export default TutorDashboard;
