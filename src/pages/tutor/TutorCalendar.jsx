
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Video,
  X,
  RefreshCw,
  AlertCircle,
  Loader2,
  BookOpen,
} from "lucide-react";

// ============================================================
// CONFIGURATION
// ============================================================

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const MONTH_NAMES = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ============================================================
// TUTOR REFERENCE
// ============================================================

function extractTutorReference(value) {
  if (!value) return "";

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (!trimmed) return "";

    try {
      const parsed = JSON.parse(trimmed);

      if (parsed && typeof parsed === "object") {
        return extractTutorReference(parsed);
      }
    } catch {
      // A plain string may itself be a tutor reference.
    }

    return trimmed.startsWith("SQA-") ? trimmed : "";
  }

  if (typeof value !== "object") return "";

  const direct =
    value.tutorReference ||
    value.tutor_reference ||
    value.reference ||
    value.applicationReference ||
    value.application_reference;

  if (direct) return String(direct).trim();

  return (
    extractTutorReference(value.tutor) ||
    extractTutorReference(value.user) ||
    ""
  );
}

function getTutorReference() {
  const keys = [
    "scholiqen_academy_user",
    "scholiqen_tutor_user",
    "academy_tutor_user",
    "tutor_user",
    "scholiqen_user",
    "academy_user",
    "tutor",
    "academyTutor",
    "tutorReference",
    "tutor_reference",
  ];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      const reference = extractTutorReference(raw);

      if (reference) return reference;
    } catch {
      // Ignore storage errors.
    }
  }

  return "";
}

// ============================================================
// AUTH TOKEN
// ============================================================

function getAcademyToken() {
  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    try {
      const token = localStorage.getItem(key);

      if (token) return token;
    } catch {
      // Ignore storage errors.
    }
  }

  return "";
}

// ============================================================
// API FETCH
// ============================================================

async function apiFetch(endpoint) {
  const tutorReference = getTutorReference();
  const token = getAcademyToken();

  const headers = {
    Accept: "application/json",
  };

  if (tutorReference) {
    headers["x-tutor-reference"] = tutorReference;
    headers["x-tutor-ref"] = tutorReference;
    headers["x-academy-tutor-reference"] = tutorReference;
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      method: "GET",
      headers,
      credentials: "include",
    }
  );

  const contentType =
    response.headers.get("content-type") || "";

  let data;

  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  } else {
    const message = await response.text();

    data = { message };
  }

  if (!response.ok) {
    throw new Error(
      data?.details ||
      data?.message ||
      data?.error ||
      `Request failed (${response.status})`
    );
  }

  return data;
}

// ============================================================
// RESPONSE ARRAY HELPER
// ============================================================

function findArray(response, possibleKeys) {
  if (Array.isArray(response)) return response;

  if (!response || typeof response !== "object") {
    return [];
  }

  for (const key of possibleKeys) {
    if (Array.isArray(response[key])) {
      return response[key];
    }
  }

  if (response.data) {
    const nested = findArray(
      response.data,
      possibleKeys
    );

    if (nested.length) return nested;

    if (Array.isArray(response.data)) {
      return response.data;
    }
  }

  if (response.result) {
    const nested = findArray(
      response.result,
      possibleKeys
    );

    if (nested.length) return nested;
  }

  return [];
}

// ============================================================
// DATE HELPERS
// ============================================================

function parseDate(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? null
    : date;
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function startOfWeek(date) {
  const result = new Date(date);

  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - result.getDay());

  return result;
}

function formatTime(value) {
  const date = parseDate(value);

  if (!date) return "";

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatLongDate(value) {
  const date = parseDate(value);

  if (!date) return "";

  return date.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(value) {
  const date = parseDate(value);

  if (!date) return "";

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  });
}

// ============================================================
// NORMALIZE LIVE CLASS
// ============================================================

function normalizeLiveClass(item, index = 0) {
  if (!item || typeof item !== "object") return null;

  const scheduledAt =
    item.scheduledAt ||
    item.scheduled_at ||
    item.scheduledStart ||
    item.scheduled_start ||
    item.scheduledDate ||
    item.scheduled_date ||
    item.startAt ||
    item.start_at ||
    item.startsAt ||
    item.starts_at ||
    item.startTime ||
    item.start_time ||
    item.date;

  const date = parseDate(scheduledAt);

  if (!date) return null;

  const sourceId =
    item.id ||
    item.roomCode ||
    item.room_code ||
    item.reference ||
    `live-${index}`;

  return {
    id: `live-${sourceId}`,
    sourceId,
    type: "live",
    title:
      item.title ||
      item.name ||
      item.topic ||
      "Live Class",
    description:
      item.description ||
      item.instructions ||
      "",
    date,
    className:
      item.className ||
      item.class_name ||
      item.grade ||
      item.class ||
      "",
    subject:
      item.subject ||
      item.subject_name ||
      "",
    status: item.status || "scheduled",
    roomCode:
      item.roomCode ||
      item.room_code ||
      "",
  };
}

// ============================================================
// NORMALIZE ASSIGNMENT
// ============================================================

function normalizeAssignment(item, index = 0) {
  if (!item || typeof item !== "object") return null;

  const dueAt =
    item.dueAt ||
    item.due_at ||
    item.dueDate ||
    item.due_date ||
    item.deadline ||
    item.deadlineAt ||
    item.deadline_at ||
    item.submissionDeadline ||
    item.submission_deadline;

  const date = parseDate(dueAt);

  if (!date) return null;

  const sourceId =
    item.id ||
    item.reference ||
    item.assignmentReference ||
    item.assignment_reference ||
    `assignment-${index}`;

  return {
    id: `assignment-${sourceId}`,
    sourceId,
    type: "assignment",
    title:
      item.title ||
      item.name ||
      item.assignmentTitle ||
      item.assignment_title ||
      "Assignment",
    description:
      item.description ||
      item.instructions ||
      "",
    date,
    className:
      item.grade ||
      item.className ||
      item.class_name ||
      item.class ||
      "",
    subject:
      item.subject ||
      item.subject_name ||
      "",
    status: item.status || "scheduled",
  };
}

// ============================================================
// EVENT CARD
// ============================================================

function EventCard({ event, onClick, compact = false }) {
  const isLive = event.type === "live";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border p-3 text-left transition ${
        isLive
          ? "border-blue-200 bg-blue-50 hover:border-blue-300 hover:bg-blue-100"
          : "border-amber-200 bg-amber-50 hover:border-amber-300 hover:bg-amber-100"
      }`}
    >
      <div className="flex items-start gap-2">
        <div
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
            isLive
              ? "bg-blue-100 text-blue-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {isLive ? (
            <Video className="h-3.5 w-3.5" />
          ) : (
            <FileText className="h-3.5 w-3.5" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-[#203954]">
            {event.title}
          </p>

          {!compact && (
            <p className="mt-1 truncate text-[10px] text-[#71839a]">
              {event.className || "Class"}
              {event.subject ? ` · ${event.subject}` : ""}
            </p>
          )}

          <p className="mt-1 flex items-center gap-1 text-[10px] text-[#657b94]">
            <Clock3 className="h-3 w-3" />
            {formatTime(event.date)}
          </p>
        </div>
      </div>
    </button>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function TutorCalendar() {
  const today = useMemo(() => new Date(), []);

  const [currentDate, setCurrentDate] = useState(
    new Date(
      today.getFullYear(),
      today.getMonth(),
      1
    )
  );

  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [view, setView] = useState("month");

  // ==========================================================
  // LOAD CALENDAR DATA
  // ==========================================================

  const loadCalendar = useCallback(async () => {
    setError("");

    const tutorReference = getTutorReference();

    if (!tutorReference) {
      setEvents([]);
      setLoading(false);

      setError(
        "Tutor reference was not found. Please log in again."
      );

      return;
    }

    try {
      const [liveResult, assignmentResult] =
        await Promise.allSettled([
          apiFetch("/api/academy/tutor/live-classes"),
          apiFetch("/api/academy/tutor/assignments"),
        ]);

      let liveClasses = [];
      let assignments = [];

      // LIVE CLASSES

      if (liveResult.status === "fulfilled") {
        const data = findArray(
          liveResult.value,
          [
            "sessions",
            "liveClasses",
            "live_classes",
            "classes",
            "results",
          ]
        );

        liveClasses = data
          .map(normalizeLiveClass)
          .filter(Boolean);
      } else {
        console.error(
          "Live classes request failed:",
          liveResult.reason
        );
      }

      // ASSIGNMENTS

      if (assignmentResult.status === "fulfilled") {
        const data = findArray(
          assignmentResult.value,
          [
            "assignments",
            "tasks",
            "results",
          ]
        );

        assignments = data
          .map(normalizeAssignment)
          .filter(Boolean);
      } else {
        console.error(
          "Assignments request failed:",
          assignmentResult.reason
        );
      }

      // ERROR HANDLING

      const errors = [];

      if (liveResult.status === "rejected") {
        errors.push(
          `Live classes: ${
            liveResult.reason?.message ||
            "Unable to load live classes."
          }`
        );
      }

      if (assignmentResult.status === "rejected") {
        errors.push(
          `Assignments: ${
            assignmentResult.reason?.message ||
            "Unable to load assignments."
          }`
        );
      }

      if (errors.length) {
        setError(errors.join(" "));
      }

      // COMBINE EVENTS

      const combined = [
        ...liveClasses,
        ...assignments,
      ].sort(
        (a, b) =>
          a.date.getTime() - b.date.getTime()
      );

      setEvents(combined);

      console.log("Tutor Calendar loaded:", {
        tutorReference,
        liveClasses: liveClasses.length,
        assignments: assignments.length,
        total: combined.length,
      });
    } catch (err) {
      console.error("Tutor Calendar error:", err);

      setError(
        err?.message ||
        "Unable to load your calendar."
      );

      setEvents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  // ==========================================================
  // REFRESH
  // ==========================================================

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadCalendar();
  };

  // ==========================================================
  // VISIBLE DAYS
  // ==========================================================

  const visibleDays = useMemo(() => {
    const days = [];

    if (view === "day") {
      const day = new Date(currentDate);

      day.setHours(0, 0, 0, 0);

      return [day];
    }

    if (view === "week") {
      const first = startOfWeek(currentDate);

      for (let i = 0; i < 7; i++) {
        const day = new Date(first);

        day.setDate(first.getDate() + i);

        days.push(day);
      }

      return days;
    }

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    for (let i = 0; i < firstDay.getDay(); i++) {
      days.push(null);
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    while (days.length % 7 !== 0) {
      days.push(null);
    }

    return days;
  }, [currentDate, view]);

  // ==========================================================
  // EVENTS FOR A DAY
  // ==========================================================

  const eventsForDay = useCallback(
    (day) => {
      if (!day) return [];

      return events
        .filter((event) =>
          isSameDay(event.date, day)
        )
        .sort(
          (a, b) =>
            a.date.getTime() - b.date.getTime()
        );
    },
    [events]
  );

  // ==========================================================
  // MONTH / WEEK / DAY NAVIGATION
  // ==========================================================

  const navigatePrevious = () => {
    setCurrentDate((previous) => {
      const next = new Date(previous);

      if (view === "month") {
        next.setMonth(next.getMonth() - 1, 1);
      } else if (view === "week") {
        next.setDate(next.getDate() - 7);
      } else {
        next.setDate(next.getDate() - 1);
      }

      return next;
    });
  };

  const navigateNext = () => {
    setCurrentDate((previous) => {
      const next = new Date(previous);

      if (view === "month") {
        next.setMonth(next.getMonth() + 1, 1);
      } else if (view === "week") {
        next.setDate(next.getDate() + 7);
      } else {
        next.setDate(next.getDate() + 1);
      }

      return next;
    });
  };

  const goToday = () => {
    setCurrentDate(new Date(today));
  };

  const calendarHeading = useMemo(() => {
    if (view === "month") {
      return `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }

    if (view === "day") {
      return currentDate.toLocaleDateString([], {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    }

    const first = startOfWeek(currentDate);
    const last = new Date(first);

    last.setDate(first.getDate() + 6);

    if (first.getMonth() === last.getMonth()) {
      return `${MONTH_NAMES[first.getMonth()]} ${first.getDate()} – ${last.getDate()}, ${first.getFullYear()}`;
    }

    return `${formatShortDate(first)} – ${formatShortDate(last)}, ${last.getFullYear()}`;
  }, [currentDate, view]);

  // ==========================================================
  // MONTH EVENTS
  // ==========================================================

  const monthEvents = useMemo(() => {
    return events.filter(
      (event) =>
        event.date.getFullYear() === currentDate.getFullYear() &&
        event.date.getMonth() === currentDate.getMonth()
    );
  }, [events, currentDate]);

  // ==========================================================
  // UPCOMING EVENTS
  // ==========================================================

  const upcomingEvents = useMemo(() => {
    const now = new Date();

    return events
      .filter((event) => event.date >= now)
      .sort(
        (a, b) =>
          a.date.getTime() - b.date.getTime()
      )
      .slice(0, 5);
  }, [events]);

  // ==========================================================
  // DAY CELL
  // ==========================================================

  const renderDayCell = (day, index) => {
    const dayEvents = eventsForDay(day);

    const isToday =
      day && isSameDay(day, today);

    const isSelected =
      day && isSameDay(day, currentDate);

    return (
      <div
        key={
          day
            ? `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`
            : `empty-${index}`
        }
        className={`min-h-[125px] border-b border-r border-[#e5ebf2] p-2 ${
          view === "day" ? "min-h-[350px]" : ""
        } ${view === "week" ? "min-h-[220px]" : ""}`}
      >
        {day && (
          <>
            <div className="mb-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setCurrentDate(new Date(day));
                  setView("day");
                }}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition ${
                  isToday
                    ? "bg-[#1769e8] text-white"
                    : isSelected && view !== "month"
                    ? "bg-blue-100 text-[#1769e8]"
                    : "text-[#526983] hover:bg-blue-50 hover:text-[#1769e8]"
                }`}
              >
                {day.getDate()}
              </button>

              {dayEvents.length > 0 && (
                <span className="rounded-full bg-[#edf3f9] px-2 py-1 text-[10px] font-semibold text-[#526983]">
                  {dayEvents.length}
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              {dayEvents
                .slice(0, view === "month" ? 3 : 20)
                .map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    compact={view === "month"}
                    onClick={() => setSelectedEvent(event)}
                  />
                ))}

              {view === "month" && dayEvents.length > 3 && (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentDate(new Date(day));
                    setView("day");
                  }}
                  className="px-1 text-[10px] font-semibold text-[#1769e8] hover:underline"
                >
                  +{dayEvents.length - 3} more
                </button>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="min-h-screen bg-[#edf3f9] p-3 text-[#172b45] sm:p-4 md:p-6">
      <div className="mx-auto max-w-[1600px]">

        {/* HEADER */}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50">
              <CalendarDays className="h-6 w-6 text-[#1769e8]" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#142c4b]">
                Calendar
              </h1>

              <p className="mt-1 text-sm text-[#687d95]">
                View your planned classes and assignments.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="flex items-center gap-2 rounded-xl border border-[#d7e1ed] bg-white px-3 py-2.5 text-xs font-semibold text-[#38516d] shadow-sm transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={goToday}
              className="rounded-xl border border-[#d7e1ed] bg-white px-4 py-2.5 text-xs font-semibold text-[#38516d] shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
            >
              Today
            </button>

            <div className="flex items-center rounded-xl border border-[#d7e1ed] bg-white shadow-sm">
              <button
                type="button"
                onClick={navigatePrevious}
                className="rounded-l-xl p-2.5 text-[#526983] transition hover:bg-blue-50 hover:text-[#1769e8]"
                aria-label="Previous period"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="min-w-[175px] px-2 text-center text-xs font-bold text-[#203954]">
                {calendarHeading}
              </div>

              <button
                type="button"
                onClick={navigateNext}
                className="rounded-r-xl p-2.5 text-[#526983] transition hover:bg-blue-50 hover:text-[#1769e8]"
                aria-label="Next period"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex rounded-xl border border-[#d7e1ed] bg-white p-1 shadow-sm">
              {["month", "week", "day"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setView(item)}
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold capitalize transition ${
                    view === item
                      ? "bg-[#1769e8] text-white shadow-sm"
                      : "text-[#687d95] hover:bg-blue-50 hover:text-[#1769e8]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* STATS */}

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#dce5ef] bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-[#71839a]">
              Planned this month
            </p>

            <p className="mt-2 text-2xl font-bold text-[#142c4b]">
              {monthEvents.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#dce5ef] bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-[#71839a]">
              Live classes
            </p>

            <p className="mt-2 text-2xl font-bold text-[#1769e8]">
              {monthEvents.filter(
                (event) => event.type === "live"
              ).length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#dce5ef] bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-[#71839a]">
              Assignments
            </p>

            <p className="mt-2 text-2xl font-bold text-amber-600">
              {monthEvents.filter(
                (event) => event.type === "assignment"
              ).length}
            </p>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1">{error}</p>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-500 hover:text-red-800"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* CALENDAR PANEL */}

        <div className="overflow-hidden rounded-2xl border border-[#d8e2ed] bg-white shadow-sm">

          {/* DAY NAMES */}

          <div className="grid grid-cols-7 border-b border-[#e5ebf2] bg-[#f7f9fc]">
            {DAY_NAMES.map((day) => (
              <div
                key={day}
                className="border-r border-[#e5ebf2] px-1 py-3 text-center text-[10px] font-bold uppercase tracking-wide text-[#71839a] last:border-r-0 sm:text-xs"
              >
                {day}
              </div>
            ))}
          </div>

          {/* LOADING */}

          {loading ? (
            <div className="flex min-h-[450px] flex-col items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#1769e8]" />

              <p className="mt-3 text-xs font-medium text-[#71839a]">
                Loading your calendar...
              </p>
            </div>
          ) : events.length === 0 ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center px-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#edf3f9]">
                <CalendarDays className="h-8 w-8 text-[#8da2b9]" />
              </div>

              <h3 className="mt-4 text-sm font-bold text-[#263f5c]">
                No calendar activities yet
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-6 text-[#8293a8]">
                Your scheduled live classes and assignment deadlines will appear here once they are available.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {visibleDays.map((day, index) =>
                renderDayCell(day, index)
              )}
            </div>
          )}
        </div>

        {/* UPCOMING */}

        <div className="mt-5 rounded-2xl border border-[#d8e2ed] bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#142c4b]">
                Upcoming activities
              </h2>

              <p className="mt-1 text-xs text-[#8293a8]">
                Your next planned classes and assignment deadlines.
              </p>
            </div>

            <BookOpen className="h-5 w-5 text-[#1769e8]" />
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#dce5ef] bg-[#f8fafd] py-8 text-center text-xs text-[#8293a8]">
              No upcoming activities.
            </div>
          ) : (
            <div className="space-y-2">
              {upcomingEvents.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => setSelectedEvent(event)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#e5ebf2] bg-[#f8fafd] p-3 text-left transition hover:border-blue-200 hover:bg-blue-50"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      event.type === "live"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {event.type === "live" ? (
                      <Video className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#203954]">
                      {event.title}
                    </p>

                    <p className="mt-1 truncate text-[10px] text-[#8293a8]">
                      {event.className || "Class"}
                      {event.subject ? ` · ${event.subject}` : ""}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-[11px] font-bold text-[#38516d]">
                      {formatTime(event.date)}
                    </p>

                    <p className="mt-1 text-[10px] text-[#8293a8]">
                      {formatShortDate(event.date)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-[10px] font-medium text-[#8293a8]">
            Calendar synchronizes with your tutor activities.
          </p>

          <p className="text-[10px] font-medium text-[#8293a8]">
            {events.length} total activities
          </p>
        </div>
      </div>

      {/* EVENT DETAILS MODAL */}

      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border border-[#d8e2ed] bg-white p-5 shadow-2xl sm:p-6"
            >
              <div className="mb-5 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      selectedEvent.type === "live"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {selectedEvent.type === "live" ? (
                      <Video className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8293a8]">
                      {selectedEvent.type === "live"
                        ? "Live class"
                        : "Assignment"}
                    </p>

                    <h3 className="mt-1 break-words text-lg font-bold text-[#142c4b]">
                      {selectedEvent.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-lg p-2 text-[#71839a] transition hover:bg-[#edf3f9] hover:text-[#203954]"
                  aria-label="Close event details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-[#e5ebf2] bg-[#f8fafd] p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8293a8]">
                    Date and time
                  </p>

                  <p className="mt-2 text-sm font-bold text-[#263f5c]">
                    {formatLongDate(selectedEvent.date)}
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[#1769e8]">
                    {formatTime(selectedEvent.date)}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e5ebf2] bg-[#f8fafd] p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8293a8]">
                      Class
                    </p>

                    <p className="mt-2 text-sm font-semibold text-[#263f5c]">
                      {selectedEvent.className || "Not specified"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e5ebf2] bg-[#f8fafd] p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8293a8]">
                      Subject
                    </p>

                    <p className="mt-2 text-sm font-semibold text-[#263f5c]">
                      {selectedEvent.subject || "Not specified"}
                    </p>
                  </div>
                </div>

                {selectedEvent.description && (
                  <div className="rounded-xl border border-[#e5ebf2] bg-[#f8fafd] p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8293a8]">
                      Description
                    </p>

                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#38516d]">
                      {selectedEvent.description}
                    </p>
                  </div>
                )}

                {selectedEvent.status && (
                  <div className="rounded-xl border border-[#e5ebf2] bg-[#f8fafd] p-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8293a8]">
                      Status
                    </p>

                    <p className="mt-2 text-sm font-semibold capitalize text-[#263f5c]">
                      {selectedEvent.status}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="mt-5 w-full rounded-xl bg-[#1769e8] px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-700"
              >
                Close details
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
