
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileText,
  Loader2,
  Megaphone,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  BookMarked,
  X,
  Eye,
  GraduationCap,
  ClipboardList,
  Sparkles,
  CalendarCheck,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const OVERVIEW_ENDPOINT = `${API_BASE}/api/academy/student/overview`;
const ASSIGNMENTS_ENDPOINT = `${API_BASE}/api/academy/student/assignments`;
const ANNOUNCEMENTS_ENDPOINT = `${API_BASE}/api/academy/student/announcements`;

const STUDENT_STORAGE_KEYS = [
  "scholiqen_student",
  "academyStudent",
  "student",
  "scholiqen_user",
  "scholiqen_current_user",
];

const TOKEN_STORAGE_KEYS = [
  "scholiqen_academy_token",
  "academyToken",
  "scholiqen_student_token",
  "studentToken",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
];

const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const safeParse = (value, fallback = null) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const getStoredStudent = () => {
  for (const key of STUDENT_STORAGE_KEYS) {
    const value = safeParse(localStorage.getItem(key));
    if (value && typeof value === "object") return value;
  }
  return {};
};

const getStudentReference = (student) =>
  student?.studentReference ||
  student?.student_reference ||
  student?.reference ||
  student?.studentId ||
  student?.student_id ||
  "";

const getStudentName = (student) =>
  student?.fullName ||
  student?.full_name ||
  student?.name ||
  [student?.firstName, student?.lastName].filter(Boolean).join(" ") ||
  [student?.first_name, student?.last_name].filter(Boolean).join(" ") ||
  "Student";

const getAuthHeaders = () => {
  const headers = {};
  let token = "";

  for (const key of TOKEN_STORAGE_KEYS) {
    const value = localStorage.getItem(key);
    if (value && value !== "undefined" && value !== "null") {
      token = value;
      break;
    }
  }

  const student = getStoredStudent();
  const reference = getStudentReference(student);

  if (token) {
    headers.Authorization = token.startsWith("Bearer ")
      ? token
      : `Bearer ${token}`;
  }

  if (reference) {
    headers["x-student-reference"] = String(reference);
  }

  return headers;
};

const request = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        `Request failed (${response.status})`
    );
  }

  return data;
};

const asArray = (value) => (Array.isArray(value) ? value : []);

const firstArray = (...values) => {
  for (const value of values) {
    if (Array.isArray(value)) return value;
  }
  return [];
};

const getText = (...values) => {
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return "";
};

const getDate = (item) =>
  item?.createdAt ||
  item?.created_at ||
  item?.lastOpenedAt ||
  item?.last_opened_at ||
  item?.openedAt ||
  item?.opened_at ||
  item?.submittedAt ||
  item?.submitted_at ||
  item?.updatedAt ||
  item?.updated_at ||
  null;

const isToday = (value) => {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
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

const getLessonId = (item) =>
  item?.lessonId ||
  item?.lesson_id ||
  item?.id ||
  item?.resourceId ||
  item?.resource_id;

const getTopic = (item) =>
  getText(
    item?.topic,
    item?.topicName,
    item?.topic_name,
    item?.eventData?.topic,
    item?.event_data?.topic,
    item?.metadata?.topic,
    item?.title,
    item?.lessonTitle,
    item?.lesson_title,
    item?.eventData?.lessonTitle,
    item?.event_data?.lessonTitle
  );

const getSubject = (item) =>
  getText(
    item?.subject,
    item?.subjectName,
    item?.subject_name,
    item?.eventData?.subject,
    item?.event_data?.subject
  );

const getActivityType = (item) =>
  getText(
    item?.eventType,
    item?.event_type,
    item?.type,
    item?.activityType,
    item?.activity_type
  ).toLowerCase();

const getAnnouncementTitle = (item) =>
  getText(item?.title, item?.announcementTitle, item?.announcement_title);

const getAnnouncementBody = (item) =>
  getText(
    item?.message,
    item?.content,
    item?.body,
    item?.description,
    item?.announcement
  );

const getAssignmentTitle = (item) =>
  getText(
    item?.title,
    item?.assignmentTitle,
    item?.assignment_title,
    "Assignment"
  );

const getAssignmentId = (item) =>
  item?.id || item?.assignmentId || item?.assignment_id;

const isSubmittedAssignment = (item) => {
  const status = getText(item?.status, item?.submissionStatus).toLowerCase();

  return Boolean(
    item?.submittedAt ||
      item?.submitted_at ||
      item?.submission?.submittedAt ||
      item?.submission?.submitted_at ||
      ["submitted", "graded", "marked", "completed"].includes(status)
  );
};

const getPlannerStorageKey = (student) => {
  const reference = getStudentReference(student) || "current-student";
  return `scholiqen_student_study_planner_${reference}`;
};

const getInitialPlanner = (student) => {
  const saved = safeParse(
    localStorage.getItem(getPlannerStorageKey(student)),
    []
  );
  return Array.isArray(saved) ? saved : [];
};

/* -------------------------------------------------------------------------- */
/* Reusable UI                                                                */
/* -------------------------------------------------------------------------- */

function SectionHeading({ icon: Icon, title, description, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-[150px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-7 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
        <Icon size={21} />
      </div>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
        {description}
      </p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, description, accent }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_5px_22px_rgba(15,23,42,0.035)] sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">
            {label}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-[11px] leading-4 text-slate-500 sm:text-xs">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </motion.div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[420px] items-center justify-center">
      <div className="text-center">
        <Loader2 className="mx-auto animate-spin text-blue-700" size={34} />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Loading your learning overview...
        </p>
      </div>
    </div>
  );
}

function PlannerItem({ item, onDelete }) {
  return (
    <div className="group flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3 transition hover:border-blue-100 hover:shadow-sm">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
        <BookMarked size={16} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold text-slate-800">
          {item.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
          {item.subject && <span>{item.subject}</span>}
          {item.time && (
            <>
              <span>·</span>
              <span>{item.time}</span>
            </>
          )}
          {item.date && (
            <>
              <span>·</span>
              <span>{formatDate(item.date)}</span>
            </>
          )}
        </div>
        {item.note && (
          <p className="mt-1 text-xs leading-5 text-slate-500">{item.note}</p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDelete(item.id)}
        title="Remove plan item"
        className="rounded-lg p-2 text-slate-300 opacity-100 transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Student Overview                                                     */
/* -------------------------------------------------------------------------- */

export default function StudentOverview() {
  const navigate = useNavigate();

  const [student] = useState(() => getStoredStudent());
  const studentName = getStudentName(student);
  const firstName = studentName.split(" ")[0] || "Student";

  const [overview, setOverview] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [openingLesson, setOpeningLesson] = useState(null);
  const [showAllReading, setShowAllReading] = useState(false);

  const [plannerItems, setPlannerItems] = useState(() =>
    getInitialPlanner(student)
  );
  const [plannerMode, setPlannerMode] = useState("weekly");
  const [plannerFormOpen, setPlannerFormOpen] = useState(false);
  const [plannerTitle, setPlannerTitle] = useState("");
  const [plannerSubject, setPlannerSubject] = useState("");
  const [plannerDay, setPlannerDay] = useState("Monday");
  const [plannerDate, setPlannerDate] = useState("");
  const [plannerTime, setPlannerTime] = useState("");
  const [plannerNote, setPlannerNote] = useState("");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderMessage, setReminderMessage] = useState("");

  /* LOAD OVERVIEW, ASSIGNMENTS AND ANNOUNCEMENTS */

  const loadOverview = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    setError("");

    try {
      const [
        overviewResult,
        assignmentResult,
        announcementResult,
      ] = await Promise.allSettled([
        request(OVERVIEW_ENDPOINT),
        request(ASSIGNMENTS_ENDPOINT),
        request(ANNOUNCEMENTS_ENDPOINT),
      ]);

      if (overviewResult.status === "rejected") {
        throw overviewResult.reason;
      }

      const overviewData =
        overviewResult.value?.overview ||
        overviewResult.value?.data ||
        overviewResult.value ||
        {};

      setOverview(overviewData);

      if (assignmentResult.status === "fulfilled") {
        const assignmentData = assignmentResult.value;

        const list = firstArray(
          assignmentData?.assignments,
          assignmentData?.tasks,
          assignmentData?.data?.assignments,
          assignmentData?.data,
          Array.isArray(assignmentData) ? assignmentData : null
        );

        setAssignments(list);
      } else {
        console.warn(
          "Student assignments could not be loaded:",
          assignmentResult.reason
        );
        setAssignments([]);
      }

      if (announcementResult.status === "fulfilled") {
        const announcementData = announcementResult.value;

        const list = firstArray(
          announcementData?.announcements,
          announcementData?.data?.announcements,
          announcementData?.data,
          Array.isArray(announcementData) ? announcementData : null
        );

        setAnnouncements(list);
      } else {
        console.warn(
          "Student announcements could not be loaded:",
          announcementResult.reason
        );

        setAnnouncements(
          firstArray(
            overviewData?.announcements,
            overviewData?.tutorAnnouncements,
            overviewData?.tutor_announcements
          )
        );
      }
    } catch (err) {
      setError(err.message || "Unable to load your student overview.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    localStorage.setItem(
      getPlannerStorageKey(student),
      JSON.stringify(plannerItems)
    );
  }, [plannerItems, student]);

  const subjects = useMemo(
    () =>
      firstArray(
        overview?.subjects,
        overview?.enrolledSubjects,
        overview?.enrolled_subjects
      ),
    [overview]
  );

  const lessonList = useMemo(
    () =>
      firstArray(
        overview?.lessons,
        overview?.continueLearning,
        overview?.continue_learning
      ),
    [overview]
  );

  const recentActivity = useMemo(
    () =>
      firstArray(
        overview?.recentActivity,
        overview?.recent_activity,
        overview?.activity
      ),
    [overview]
  );

  const tasks = useMemo(() => {
    const overviewTasks = firstArray(
      overview?.tasks,
      overview?.assignments,
      overview?.upcomingTasks
    );

    const combined = [...overviewTasks, ...assignments];
    const seen = new Set();

    return combined.filter((item) => {
      const id = getAssignmentId(item);
      const key = id ? String(id) : getAssignmentTitle(item);

      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [overview, assignments]);

  const topicEventsToday = useMemo(() => {
    const matchingEvents = recentActivity.filter((item) => {
      const type = getActivityType(item);
      const date = getDate(item);

      const isTopicEvent =
        !type ||
        type.includes("lesson_opened") ||
        type.includes("topic_opened") ||
        type.includes("resource_opened");

      return isTopicEvent && isToday(date) && Boolean(getTopic(item));
    });

    const uniqueTopics = new Set();

    matchingEvents.forEach((item) => {
      const subject = getSubject(item).toLowerCase();
      const topic = getTopic(item).toLowerCase();
      uniqueTopics.add(`${subject}::${topic}`);
    });

    const suppliedCount =
      overview?.stats?.topicsViewedToday ??
      overview?.stats?.topics_viewed_today ??
      overview?.topicsViewedToday ??
      overview?.topics_viewed_today;

    return typeof suppliedCount === "number"
      ? suppliedCount
      : uniqueTopics.size;
  }, [recentActivity, overview]);

  const submittedCount = useMemo(() => {
    const suppliedCount =
      overview?.stats?.tasksSubmitted ??
      overview?.stats?.tasks_submitted ??
      overview?.tasksSubmitted ??
      overview?.tasks_submitted;

    if (typeof suppliedCount === "number") return suppliedCount;

    const uniqueSubmitted = new Set();

    tasks.forEach((task) => {
      if (isSubmittedAssignment(task)) {
        const id = getAssignmentId(task);
        if (id) uniqueSubmitted.add(String(id));
      }
    });

    return uniqueSubmitted.size;
  }, [overview, tasks]);

  const recentReading = useMemo(() => {
    const openedEvents = recentActivity
      .filter((item) => {
        const type = getActivityType(item);
        return (
          !type ||
          type.includes("lesson_opened") ||
          type.includes("topic_opened") ||
          type.includes("resource_opened")
        );
      })
      .filter((item) => getTopic(item));

    const combined = [...openedEvents, ...lessonList];
    const unique = new Map();

    combined.forEach((item) => {
      const topic = getTopic(item);
      const subject = getSubject(item);
      const id = getLessonId(item);
      const key = id
        ? `lesson-${id}`
        : `${subject.toLowerCase()}-${topic.toLowerCase()}`;

      if (!topic || unique.has(key)) return;

      unique.set(key, {
        ...item,
        displayTopic: topic,
        displaySubject: subject || "Learning topic",
        displayDate: getDate(item),
        displayId: id,
      });
    });

    return [...unique.values()].sort((a, b) => {
      const first = new Date(a.displayDate || 0).getTime();
      const second = new Date(b.displayDate || 0).getTime();
      return second - first;
    });
  }, [recentActivity, lessonList]);

  const visibleReading = showAllReading
    ? recentReading
    : recentReading.slice(0, 4);

  const handleOpenLesson = async (item) => {
    const lessonId = getLessonId(item);

    if (!lessonId) {
      navigate("/academy/student/lessons");
      return;
    }

    setOpeningLesson(String(lessonId));

    try {
      await request(
        `${API_BASE}/api/academy/student/overview/lessons/${encodeURIComponent(
          lessonId
        )}/open`,
        { method: "POST" }
      );
    } catch (err) {
      console.warn("Unable to record lesson opening:", err);
    } finally {
      navigate("/academy/student/lessons");
      setOpeningLesson(null);
    }
  };

  const handleAddPlannerItem = (event) => {
    event.preventDefault();

    if (!plannerTitle.trim()) return;

    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: plannerTitle.trim(),
      subject: plannerSubject.trim(),
      day: plannerMode === "weekly" ? plannerDay : "",
      date: plannerMode === "monthly" ? plannerDate : "",
      time: plannerTime,
      note: plannerNote.trim(),
      mode: plannerMode,
      createdAt: new Date().toISOString(),
    };

    setPlannerItems((previous) => [item, ...previous]);

    setPlannerTitle("");
    setPlannerSubject("");
    setPlannerDay("Monday");
    setPlannerDate("");
    setPlannerTime("");
    setPlannerNote("");
    setPlannerFormOpen(false);
  };

  const handleDeletePlannerItem = (id) => {
    setPlannerItems((previous) => previous.filter((item) => item.id !== id));
  };

  const requestReminderPermission = async () => {
    if (!("Notification" in window)) {
      setReminderMessage("Notifications are not supported by this browser.");
      return;
    }

    if (Notification.permission === "granted") {
      setReminderEnabled(true);
      setReminderMessage("Browser reminders are enabled on this device.");
      return;
    }

    if (Notification.permission === "denied") {
      setReminderEnabled(false);
      setReminderMessage(
        "Notifications are blocked in your browser settings."
      );
      return;
    }

    const permission = await Notification.requestPermission();

    if (permission === "granted") {
      setReminderEnabled(true);
      setReminderMessage("Browser reminders are enabled on this device.");
    } else {
      setReminderEnabled(false);
      setReminderMessage("Notification permission was not granted.");
    }
  };

  const handleTaskClick = (task) => {
    navigate("/academy/student/tasks");
  };

  const enrolledSubjectCount =
    overview?.stats?.subjects ??
    overview?.stats?.totalSubjects ??
    overview?.stats?.total_subjects ??
    subjects.length;

  if (loading) return <LoadingState />;

  return (
    <div className="min-h-full bg-[#edf3f9] px-3 py-5 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* Welcome header */}

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#102b50] via-[#174477] to-[#087eaa] px-5 py-7 text-white shadow-[0_15px_40px_rgba(16,43,80,0.16)] sm:px-8 sm:py-9"
        >
          <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-100">
                <Sparkles size={13} />
                YOUR LEARNING SPACE
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
                Welcome back, {firstName}
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/90 sm:text-base">
                Keep learning, stay on top of your tasks, and make progress
                with your personal study plan.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white">
                  <GraduationCap size={15} />
                  {enrolledSubjectCount} enrolled{" "}
                  {enrolledSubjectCount === 1 ? "subject" : "subjects"}
                </span>

                <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white">
                  <CalendarDays size={15} />
                  {new Date().toLocaleDateString(undefined, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => loadOverview(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </motion.section>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <div className="flex-1">
              <p className="font-semibold">Unable to refresh your overview</p>
              <p className="mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => loadOverview()}
              className="rounded-lg px-3 py-1.5 font-semibold hover:bg-red-100"
            >
              Retry
            </button>
          </div>
        )}

        {/* Monitoring cards */}

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Your Learning Activity
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                A live view of your recorded learning and submissions.
              </p>
            </div>
            <Activity className="text-blue-700" size={20} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatCard
              icon={Eye}
              label="Topics Viewed Today"
              value={topicEventsToday}
              description="Distinct topics recorded as opened today"
              accent="bg-blue-50 text-blue-700"
            />
            <StatCard
              icon={CheckCircle2}
              label="Tasks Submitted"
              value={submittedCount}
              description="Assignments with a recorded submission"
              accent="bg-emerald-50 text-emerald-700"
            />
          </div>
        </section>

        {/* Continue reading */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_5px_22px_rgba(15,23,42,0.035)] sm:p-5">
          <SectionHeading
            icon={BookOpen}
            title="Continue Reading"
            description="Pick up from topics you have recently opened."
            action={
              <button
                type="button"
                onClick={() => navigate("/academy/student/lessons")}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
              >
                All lessons <ArrowRight size={14} />
              </button>
            }
          />

          {visibleReading.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Your reading history will appear here"
              description="When you open a lesson or topic, it will appear here so you can return to it easily."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {visibleReading.map((item, index) => (
                <button
                  type="button"
                  key={`${item.displayId || item.displayTopic}-${index}`}
                  onClick={() => handleOpenLesson(item)}
                  disabled={
                    openingLesson &&
                    openingLesson === String(item.displayId)
                  }
                  className="group flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
                    {openingLesson === String(item.displayId) ? (
                      <Loader2 size={19} className="animate-spin" />
                    ) : (
                      <BookMarked size={19} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800 group-hover:text-blue-800">
                      {item.displayTopic}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {item.displaySubject}
                    </p>
                    {item.displayDate && (
                      <p className="mt-1 text-[10px] text-slate-400">
                        Opened {formatDate(item.displayDate)}
                        {formatTime(item.displayDate)
                          ? ` · ${formatTime(item.displayDate)}`
                          : ""}
                      </p>
                    )}
                  </div>

                  <ChevronRight
                    size={18}
                    className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-700"
                  />
                </button>
              ))}
            </div>
          )}

          {recentReading.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllReading((value) => !value)}
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              {showAllReading ? "Show less" : "View all recent topics"}
              <ChevronDown
                size={14}
                className={showAllReading ? "rotate-180" : ""}
              />
            </button>
          )}
        </section>

        {/* Announcements */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_5px_22px_rgba(15,23,42,0.035)] sm:p-5">
          <SectionHeading
            icon={Megaphone}
            title="Tutor Announcements"
            description="Updates and messages shared by your tutors."
          />

          {announcements.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No announcements available"
              description="When your tutors publish announcements for your class or subjects, they will appear here."
            />
          ) : (
            <div className="space-y-3">
              {announcements.map((announcement, index) => (
                <div
                  key={
                    announcement.id ||
                    announcement.announcementId ||
                    `announcement-${index}`
                  }
                  className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <Bell size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-800">
                        {getAnnouncementTitle(announcement) ||
                          "Tutor announcement"}
                      </h3>

                      {getDate(announcement) && (
                        <span className="text-[10px] text-slate-400">
                          {formatDate(getDate(announcement))}
                        </span>
                      )}
                    </div>

                    {getText(
                      announcement?.subject,
                      announcement?.subjectName,
                      announcement?.subject_name
                    ) && (
                      <p className="mt-1 text-[11px] font-semibold text-blue-700">
                        {getText(
                          announcement?.subject,
                          announcement?.subjectName,
                          announcement?.subject_name
                        )}
                      </p>
                    )}

                    <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                      {getAnnouncementBody(announcement) ||
                        "An announcement has been published."}
                    </p>

                    {getText(
                      announcement?.tutorName,
                      announcement?.tutor_name
                    ) && (
                      <p className="mt-2 text-[11px] font-semibold text-blue-700">
                        {getText(
                          announcement?.tutorName,
                          announcement?.tutor_name
                        )}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Study planner */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_5px_22px_rgba(15,23,42,0.035)] sm:p-5">
          <SectionHeading
            icon={CalendarCheck}
            title="My Study Planner"
            description="Organise the subjects and topics you want to study."
            action={
              <button
                type="button"
                onClick={() => setPlannerFormOpen((value) => !value)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-800"
              >
                {plannerFormOpen ? <X size={14} /> : <Plus size={14} />}
                {plannerFormOpen ? "Close" : "Add to plan"}
              </button>
            }
          />

          <div className="mb-4 flex w-fit items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setPlannerMode("weekly")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                plannerMode === "weekly"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Weekly Plan
            </button>
            <button
              type="button"
              onClick={() => setPlannerMode("monthly")}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                plannerMode === "monthly"
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Monthly Plan
            </button>
          </div>

          <AnimatePresence>
            {plannerFormOpen && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleAddPlannerItem}
                className="mb-5 overflow-hidden rounded-2xl border border-blue-100 bg-blue-50/50 p-4"
              >
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  Add a study activity
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Topic or activity *
                    </label>
                    <input
                      required
                      value={plannerTitle}
                      onChange={(event) => setPlannerTitle(event.target.value)}
                      placeholder="e.g. Study quadratic equations"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Subject
                    </label>
                    <input
                      value={plannerSubject}
                      onChange={(event) =>
                        setPlannerSubject(event.target.value)
                      }
                      placeholder="e.g. Mathematics"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  {plannerMode === "weekly" ? (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Day
                      </label>
                      <select
                        value={plannerDay}
                        onChange={(event) => setPlannerDay(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                      >
                        {WEEK_DAYS.map((day) => (
                          <option key={day} value={day}>
                            {day}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                        Study date
                      </label>
                      <input
                        required
                        type="date"
                        value={plannerDate}
                        onChange={(event) => setPlannerDate(event.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Time (optional)
                    </label>
                    <input
                      type="time"
                      value={plannerTime}
                      onChange={(event) => setPlannerTime(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Note (optional)
                    </label>
                    <input
                      value={plannerNote}
                      onChange={(event) => setPlannerNote(event.target.value)}
                      placeholder="Add a reminder or goal"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPlannerFormOpen(false)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                  >
                    Save study activity
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          <div className="space-y-3">
            {plannerMode === "weekly" ? (
              WEEK_DAYS.map((day) => {
                const dayItems = plannerItems.filter(
                  (item) => item.mode === "weekly" && item.day === day
                );

                return (
                  <div
                    key={day}
                    className="grid grid-cols-1 gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0 sm:grid-cols-[105px_1fr]"
                  >
                    <div className="flex items-center gap-2 pt-2">
                      <span className="h-2 w-2 rounded-full bg-blue-500" />
                      <p className="text-xs font-bold text-slate-700">{day}</p>
                    </div>

                    <div className="space-y-2">
                      {dayItems.length ? (
                        dayItems.map((item) => (
                          <PlannerItem
                            key={item.id}
                            item={item}
                            onDelete={handleDeletePlannerItem}
                          />
                        ))
                      ) : (
                        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-400">
                          No study activity planned.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              (() => {
                const monthlyItems = plannerItems
                  .filter((item) => item.mode === "monthly")
                  .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

                return monthlyItems.length ? (
                  monthlyItems.map((item) => (
                    <PlannerItem
                      key={item.id}
                      item={item}
                      onDelete={handleDeletePlannerItem}
                    />
                  ))
                ) : (
                  <EmptyState
                    icon={CalendarDays}
                    title="Your monthly plan is empty"
                    description="Add the topics and study activities you want to complete this month."
                  />
                );
              })()
            )}
          </div>

          <div className="mt-5 rounded-xl border border-cyan-100 bg-cyan-50/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <Bell className="mt-0.5 shrink-0 text-cyan-700" size={17} />
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Browser reminders
                  </p>
                  <p className="mt-0.5 text-[11px] leading-5 text-slate-500">
                    Allow browser notifications to receive reminders while
                    this dashboard is open.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={requestReminderPermission}
                className="rounded-lg border border-cyan-200 bg-white px-3 py-2 text-[11px] font-bold text-cyan-800 hover:bg-cyan-50"
              >
                {reminderEnabled ? "Enabled" : "Enable reminders"}
              </button>
            </div>

            {reminderMessage && (
              <p className="mt-2 text-[11px] text-slate-600">
                {reminderMessage}
              </p>
            )}
          </div>
        </section>

        {/* Tasks and assignments */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_5px_22px_rgba(15,23,42,0.035)] sm:p-5">
          <SectionHeading
            icon={ClipboardList}
            title="Tasks and Assignments"
            description="Assignments published for your class and subjects."
            action={
              <button
                type="button"
                onClick={() => navigate("/academy/student/tasks")}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
              >
                View all <ArrowRight size={14} />
              </button>
            }
          />

          {tasks.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No tasks available"
              description="When your tutors publish assignments for your class, they will appear here."
            />
          ) : (
            <div className="space-y-2">
              {tasks.slice(0, 6).map((task, index) => {
                const submitted = isSubmittedAssignment(task);
                const dueDate =
                  task?.dueDate ||
                  task?.due_date ||
                  task?.deadline ||
                  task?.dueAt;

                return (
                  <button
                    type="button"
                    key={getAssignmentId(task) || `task-${index}`}
                    onClick={() => handleTaskClick(task)}
                    className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        submitted
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {submitted ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <FileText size={18} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {getAssignmentTitle(task)}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                        {getSubject(task) && <span>{getSubject(task)}</span>}
                        {dueDate && (
                          <>
                            <span>·</span>
                            <span>Due {formatDate(dueDate)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        submitted
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {submitted ? "Submitted" : "View task"}
                    </span>
                    <ChevronRight
                      size={16}
                      className="shrink-0 text-slate-300"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Subjects */}

        <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_5px_22px_rgba(15,23,42,0.035)] sm:p-5">
          <SectionHeading
            icon={GraduationCap}
            title="My Subjects"
            description="Subjects available through your current enrolment."
            action={
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                {subjects.length}{" "}
                {subjects.length === 1 ? "subject" : "subjects"}
              </span>
            }
          />

          {subjects.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No enrolled subjects found"
              description="Your enrolled subjects will appear here when your student enrolment is available."
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((subject, index) => {
                const name =
                  typeof subject === "string"
                    ? subject
                    : getText(
                        subject?.subject,
                        subject?.subjectName,
                        subject?.subject_name,
                        subject?.name,
                        subject?.title,
                        "Subject"
                      );

                return (
                  <button
                    type="button"
                    key={subject?.id || subject?.subjectId || `${name}-${index}`}
                    onClick={() => navigate("/academy/student/lessons")}
                    className="group flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
                      <BookOpen size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">
                        {name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Open subject lessons
                      </p>
                    </div>
                    <ChevronRight
                      size={16}
                      className="text-slate-300 transition group-hover:text-blue-700"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div className="pb-3 text-center text-[11px] text-slate-400">
          Scholiqen Academy · Your learning activity is shown from recorded
          student data.
        </div>
      </div>
    </div>
  );
}
