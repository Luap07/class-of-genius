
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
  ExternalLink,
  GraduationCap,
  Info,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  Search,
  UserRound,
  Video,
  Users,
} from "lucide-react";

import { motion } from "framer-motion";
import { useOutletContext } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const LIVE_CLASSES_ENDPOINT =
  `${API_URL}/api/academy/student/live-classes`;

/* =========================================================
   IMAGE ASSETS
========================================================= */

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1600&q=85";

const TUTOR_IMAGES = [
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=500&q=85",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=500&q=85",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=85",
  "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=500&q=85",
];

const getTutorImage = (item, index) => {
  const value = String(
    item?.subject || item?.tutorName || index
  );

  const imageIndex = value
    .split("")
    .reduce((total, char) => total + char.charCodeAt(0), 0)
    % TUTOR_IMAGES.length;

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
    "student",
  ];

  for (const key of keys) {
    try {
      const stored = localStorage.getItem(key);

      if (!stored) continue;

      const parsed = JSON.parse(stored);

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
    "student_token",
    "access_token",
    "auth_token",
    "token",
  ];

  for (const key of tokenKeys) {
    const value = localStorage.getItem(key);
    if (value) return value.trim();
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
});

const formatDateTime = (value) => {
  if (!value) return "Schedule not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatShortDate = (value) => {
  if (!value) return "Date not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-NG", {
    timeZone: "Africa/Lagos",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

const formatTime = (value) => {
  if (!value) return "Time not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("en-NG", {
    timeZone: "Africa/Lagos",
    hour: "numeric",
    minute: "2-digit",
  });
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
   MAIN COMPONENT
========================================================= */

export default function StudentLiveClasses() {
  const outletContext = useOutletContext() || {};
  const student = outletContext.student;

  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [joiningId, setJoiningId] = useState(null);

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
        const response = await fetch(
          LIVE_CLASSES_ENDPOINT,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
            credentials: "include",
          }
        );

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

  useEffect(() => {
    loadClasses();

    const interval = window.setInterval(() => {
      loadClasses({ silent: true });
    }, 15000);

    return () => window.clearInterval(interval);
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
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(query)
      )
    );
  }, [classes, search]);

  const liveClasses = useMemo(
    () =>
      filteredClasses.filter(
        (item) => item.status === "live"
      ),
    [filteredClasses]
  );

  const upcomingClasses = useMemo(
    () =>
      filteredClasses
        .filter((item) => item.status === "upcoming")
        .sort((a, b) => {
          const first = new Date(a.scheduledAt).getTime() || 0;
          const second = new Date(b.scheduledAt).getTime() || 0;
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

  const totalLive = classes.filter(
    (item) => item.status === "live"
  ).length;

  const totalUpcoming = classes.filter(
    (item) => item.status === "upcoming"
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

  /* =========================================================
     CLASS CARD
  ========================================================= */

  const ClassCard = ({ item, variant = "upcoming" }) => {
    const isLive = variant === "live";
    const isCompleted = variant === "completed";
    const isJoining = joiningId === String(item.id);

    const tutorImage = getTutorImage(
      item,
      String(item.id).length
    );

    return (
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-r from-[#071A3B] via-[#0B2857] to-[#092044] transition-all duration-300 hover:border-cyan-400/40 hover:shadow-xl ${
          isLive
            ? "border-blue-400/50 shadow-[0_5px_25px_rgba(37,99,235,0.12)]"
            : "border-[#244A7C]"
        }`}
      >
        <div className="pointer-events-none absolute -right-10 -bottom-16 h-52 w-52 rounded-full border-[25px] border-blue-400/[0.04]" />

        <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-4 lg:p-5">

          {/* TUTOR PORTRAIT */}

          <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#DCE8F7] sm:h-[132px] sm:w-[145px] lg:h-[138px] lg:w-[160px]">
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
              <span className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-md bg-red-600 px-2.5 py-1.5 text-[10px] font-bold tracking-wide text-white shadow-lg">
                <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                LIVE
              </span>
            )}
          </div>

          {/* CLASS DETAILS */}

          <div className="relative z-10 min-w-0 flex-1">

            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold text-white">
                {item.subject}
              </h3>

              {isLive && (
                <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
                  Live now
                </span>
              )}

              {isCompleted && (
                <span className="rounded-full bg-slate-400/10 px-3 py-1 text-[10px] font-semibold text-slate-300">
                  Completed
                </span>
              )}
            </div>

            {item.title !== item.subject && (
              <p className="mt-1 text-sm font-medium text-blue-200">
                {item.title}
              </p>
            )}

            <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-white">
              <UserRound
                size={17}
                className="text-cyan-300"
              />
              {item.tutorName}
            </div>

            <div className="mt-1 flex items-center gap-2 text-xs text-cyan-200">
              <GraduationCap size={17} />
              {item.subject} Tutor
            </div>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-3 text-sm text-slate-300">
              <span className="flex items-center gap-2">
                <CalendarDays
                  size={16}
                  className="text-cyan-300"
                />
                {formatShortDate(item.scheduledAt)}
              </span>

              <span className="flex items-center gap-2">
                <Clock3
                  size={16}
                  className="text-cyan-300"
                />
                {formatTime(item.scheduledAt)}
              </span>
            </div>
          </div>

          {/* ACTION AREA */}

          <div className="relative z-10 flex w-full shrink-0 flex-col items-stretch gap-3 sm:w-[190px] sm:items-stretch">

            {isLive && (
              <div className="flex items-center justify-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                LIVE NOW
              </div>
            )}

            {isLive ? (
              <button
                type="button"
                onClick={() => joinClass(item)}
                disabled={Boolean(joiningId)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-4 py-4 text-sm font-bold text-[#06234A] shadow-lg shadow-cyan-500/10 transition hover:from-cyan-300 hover:to-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isJoining ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Joining...
                  </>
                ) : (
                  <>
                    <Video size={19} />
                    Join Live Class
                    <ArrowRight size={17} />
                  </>
                )}
              </button>
            ) : isCompleted ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-4 text-sm font-semibold text-emerald-300">
                <CheckCircle2 size={18} />
                Class ended
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-blue-400/20 bg-blue-500/20 px-4 py-4 text-sm font-semibold text-blue-200">
                <Clock3 size={17} />
                Upcoming
              </div>
            )}
          </div>
        </div>
      </motion.article>
    );
  };

  /* =========================================================
     CLASS SECTION
  ========================================================= */

  const Section = ({
    title,
    icon: Icon,
    items,
    variant,
  }) => {
    if (!items.length) return null;

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Icon
              size={22}
              className={
                variant === "live"
                  ? "text-red-400"
                  : variant === "completed"
                    ? "text-emerald-400"
                    : "text-cyan-400"
              }
            />

            <h3 className="text-xl font-bold text-white">
              {title}
            </h3>

            {variant === "live" && (
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
            )}
          </div>

          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300">
            {items.length} {items.length === 1 ? "class" : "classes"}
          </span>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <ClassCard
              key={item.id}
              item={item}
              variant={variant}
            />
          ))}
        </div>
      </section>
    );
  };

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <div className="min-h-full bg-[#EDF3FC] text-[#10294F]">

      <div className="mx-auto max-w-[1500px] space-y-5 p-3 sm:p-5 lg:p-7">

        {/* HERO */}

        <section className="relative isolate min-h-[245px] overflow-hidden rounded-2xl bg-[#08285B] shadow-lg sm:min-h-[260px]">

          <img
            src={HERO_IMAGE}
            alt="A welcoming learning environment"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#061C49] via-[#092B65]/95 to-[#092B65]/20" />

          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[42px] border-blue-300/10" />

          <div className="relative z-10 flex min-h-[245px] items-center px-6 py-8 sm:min-h-[260px] sm:px-10 lg:px-12">

            <div className="max-w-xl">

              <span className="inline-flex items-center gap-2 rounded-full bg-blue-500/80 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-lg">
                <GraduationCap size={17} />
                Student learning
              </span>

              <h1 className="mt-4 text-4xl font-extrabold leading-tight text-white sm:text-5xl">
                Live Classes
              </h1>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-blue-100 sm:text-base">
                Attend your scheduled lessons and connect with your tutors.
              </p>

              <div className="mt-5 flex items-center gap-3 text-sm font-semibold text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-400 text-[#08285B]">
                  <Play size={17} fill="currentColor" />
                </span>
                Learn live. Connect directly.
              </div>
            </div>
          </div>
        </section>

        {/* ERROR */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle
              size={19}
              className="mt-0.5 shrink-0"
            />

            <p className="flex-1">{error}</p>

            <button
              type="button"
              onClick={() => loadClasses()}
              className="shrink-0 font-semibold text-amber-900 hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <section className="grid gap-4 sm:grid-cols-2">

          <div className="relative flex items-center gap-5 overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-r from-[#DCEEFF] to-[#C7E2FF] p-5 shadow-sm">

            <div className="absolute -right-5 -top-8 text-blue-300/30">
              <CalendarDays size={120} />
            </div>

            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md">
              <CalendarDays size={34} />
            </div>

            <div className="relative">
              <p className="text-4xl font-extrabold leading-none text-[#10294F]">
                {String(totalUpcoming).padStart(2, "0")}
              </p>

              <p className="mt-2 text-sm font-semibold text-[#334D76]">
                Upcoming classes
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-5 overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-r from-[#D9F8F1] to-[#BFF1E7] p-5 shadow-sm">

            <div className="absolute -right-5 -top-8 text-teal-300/30">
              <Video size={120} />
            </div>

            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-500 text-white shadow-md">
              <Video size={34} />
            </div>

            <div className="relative">
              <p className="text-4xl font-extrabold leading-none text-[#10294F]">
                {String(totalLive).padStart(2, "0")}
              </p>

              <p className="mt-2 text-sm font-semibold text-[#334D76]">
                Live now
              </p>
            </div>
          </div>
        </section>

        {/* CLASSES AREA */}

        <section className="overflow-hidden rounded-2xl bg-[#03132F] p-4 shadow-xl sm:p-5 lg:p-6">

          {/* SEARCH AND REFRESH */}

          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h2 className="text-2xl font-extrabold text-white">
                Your Classes
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Your scheduled lessons and live sessions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">

              <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search your classes..."
                  className="w-full rounded-xl border border-white/10 bg-[#0B2347] py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                />
              </div>

              <button
                type="button"
                onClick={() => loadClasses({ silent: true })}
                disabled={loading || refreshing}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B2347] px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={refreshing ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* LOADING */}

          {loading ? (
            <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-white/10 bg-[#071A38]">
              <div className="flex items-center gap-3 text-sm font-medium text-slate-400">
                <Loader2
                  size={22}
                  className="animate-spin text-cyan-400"
                />
                Loading your classes...
              </div>
            </div>
          ) : filteredClasses.length === 0 ? (

            /* EMPTY STATE */

            <div className="rounded-xl border border-white/10 bg-[#071A38] px-6 py-16 text-center">

              <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-[#102C55]">
                <img
                  src={HERO_IMAGE}
                  alt="Learning environment"
                  className="h-full w-full object-cover"
                />
              </div>

              <h3 className="mt-5 text-xl font-bold text-white">
                {search
                  ? "No matching classes"
                  : "No live classes available"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                {search
                  ? "Try searching with another class, subject or tutor name."
                  : "Your tutor's scheduled classes will appear here once they have been assigned to your class and subjects."}
              </p>
            </div>

          ) : (

            <div className="space-y-8">

              <Section
                title="Live Now"
                icon={Radio}
                items={liveClasses}
                variant="live"
              />

              <Section
                title="Upcoming Classes"
                icon={CalendarDays}
                items={upcomingClasses}
                variant="upcoming"
              />

              <Section
                title="Completed Classes"
                icon={CheckCircle2}
                items={completedClasses}
                variant="completed"
              />

            </div>
          )}
        </section>

        {/* FOOTER */}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D9E5F5] py-5">

          <div className="flex items-center gap-2 text-sm font-bold text-[#17365F]">
            <GraduationCap size={25} />
            Scholiqen Academy
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-[#607797]">
            <Radio size={16} className="text-[#1766C8]" />
            Live learning
          </div>
        </footer>

        {!loading && classes.length > 0 && (
          <p className="pb-2 text-center text-[11px] text-[#8495AE]">
            Your class status refreshes automatically every 15 seconds.
          </p>
        )}

      </div>
    </div>
  );
}
