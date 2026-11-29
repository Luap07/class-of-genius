
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useOutletContext,
} from "react-router-dom";

import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Loader2,
  PlayCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

/* =========================================================
   STORAGE
========================================================= */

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
];

/* =========================================================
   HELPERS
========================================================= */

const clean = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const firstValue = (...values) => {
  for (const value of values) {
    if (Array.isArray(value)) {
      const result = value.filter(Boolean).join(" ").trim();
      if (result) return result;
      continue;
    }

    const result = clean(value);
    if (result) return result;
  }

  return "";
};

const safeParseJSON = (value) => {
  if (value === undefined || value === null) return null;

  if (typeof value === "object") return value;

  try {
    return JSON.parse(String(value).trim());
  } catch {
    return null;
  }
};

const toNumber = (value, fallback = 0) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : fallback;
};

const clampProgress = (value) => {
  return Math.max(
    0,
    Math.min(100, Math.round(toNumber(value, 0)))
  );
};

const slugify = (value) => {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/* =========================================================
   STORAGE HELPERS
========================================================= */

const getStoredStudent = () => {
  if (typeof window === "undefined") return null;

  for (const key of STUDENT_STORAGE_KEYS) {
    try {
      const raw = window.localStorage.getItem(key);

      if (!raw) continue;

      const parsed = safeParseJSON(raw);

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
        return parsed.student || parsed.user || parsed;
      }
    } catch {
      // Ignore malformed storage.
    }
  }

  return null;
};

const getStoredToken = () => {
  if (typeof window === "undefined") return "";

  for (const key of TOKEN_STORAGE_KEYS) {
    try {
      const value = window.localStorage.getItem(key);

      if (value && value.trim()) {
        return value.trim();
      }
    } catch {
      // Ignore storage errors.
    }
  }

  return "";
};

/* =========================================================
   STUDENT HELPERS
========================================================= */

const getStudentName = (student) => {
  if (!student) return "Student";

  return (
    firstValue(
      student.full_name,
      student.fullName,
      student.student_name,
      student.studentName,
      student.name,
      [student.first_name, student.last_name]
    ) || "Student"
  );
};

/* =========================================================
   NORMALIZE SUBJECT VALUE
========================================================= */

const normalizeSubjectValue = (value) => {
  if (value === undefined || value === null) return [];

  if (Array.isArray(value)) return value;

  if (typeof value === "object") {
    const keys = Object.keys(value);

    if (
      keys.length > 0 &&
      keys.every(
        (key) =>
          typeof value[key] === "boolean" ||
          typeof value[key] === "number" ||
          value[key] === null
      )
    ) {
      return keys
        .filter((key) => Boolean(value[key]))
        .map((key) => key);
    }

    return [value];
  }

  const text = String(value).trim();

  if (!text) return [];

  const parsed = safeParseJSON(text);

  if (parsed !== null) {
    return normalizeSubjectValue(parsed);
  }

  if (text.includes(",") || text.includes(";") || text.includes("|")) {
    return text
      .split(/[,;|]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [text];
};

/* =========================================================
   NORMALIZE SUBJECT
========================================================= */

const normalizeSubject = (subject, index, student) => {
  if (typeof subject === "string") {
    const name = subject.trim();

    if (!name) return null;

    const id = slugify(name) || `subject-${index + 1}`;

    const studentClass = firstValue(
      student?.grade,
      student?.class,
      student?.current_class
    );

    return {
      id,
      subjectId: id,
      name,
      code: "",
      category: "All",
      description: "",
      lessons: 0,
      lessonCount: 0,
      completedLessons: 0,
      hours: 0,
      progress: 0,
      progressPercentage: 0,
      status: "Available",
      class: studentClass,
      grade: studentClass,
      studentId: firstValue(
        student?.student_id,
        student?.studentId,
        student?.id
      ),
      enrollmentId: firstValue(
        student?.enrollment_id,
        student?.enrollmentId,
        student?.studentEnrollmentId,
        student?.student_enrollment_id
      ),
    };
  }

  if (!subject || typeof subject !== "object") {
    return null;
  }

  const nested =
    subject.subject && typeof subject.subject === "object"
      ? subject.subject
      : subject;

  const name = firstValue(
    nested.name,
    nested.subject,
    nested.subject_name,
    nested.subjectName,
    nested.title,
    nested.label
  );

  if (!name) return null;

  const progress = clampProgress(
    firstValue(
      nested.progress,
      nested.progress_percent,
      nested.progressPercentage,
      nested.completion,
      nested.completion_percent,
      nested.completionPercentage
    )
  );

  const lessons = Math.max(
    0,
    Math.round(
      toNumber(
        firstValue(
          nested.lessons,
          nested.lesson_count,
          nested.lessonCount,
          nested.total_lessons,
          nested.totalLessons
        ),
        0
      )
    )
  );

  const hours = Math.max(
    0,
    toNumber(
      firstValue(
        nested.hours,
        nested.total_hours,
        nested.totalHours,
        nested.duration_hours,
        nested.durationHours
      ),
      0
    )
  );

  const id =
    firstValue(
      nested.id,
      nested.subject_id,
      nested.subjectId,
      nested.slug,
      nested.subject_slug
    ) ||
    slugify(name) ||
    `subject-${index + 1}`;

  const resolvedClass = firstValue(
    nested.class,
    nested.className,
    nested.grade,
    nested.level,
    student?.grade,
    student?.class,
    student?.current_class
  );

  return {
    id,
    subjectId: id,
    name: String(name).trim(),
    code: String(
      firstValue(
        nested.code,
        nested.subject_code,
        nested.subjectCode
      )
    ).trim(),
    category: String(
      firstValue(
        nested.category,
        nested.subject_category,
        nested.subjectCategory,
        "All"
      )
    ).trim(),
    description: String(
      firstValue(
        nested.description,
        nested.summary,
        nested.overview
      )
    ).trim(),
    lessons,
    lessonCount: lessons,
    completedLessons: Math.max(
      0,
      Math.round(
        toNumber(
          firstValue(
            nested.completedLessons,
            nested.completed_lessons
          ),
          0
        )
      )
    ),
    hours,
    progress,
    progressPercentage: progress,
    status: String(
      firstValue(
        nested.status,
        progress >= 100
          ? "Completed"
          : progress > 0
            ? "In Progress"
            : "Available"
      )
    ),
    class: resolvedClass,
    grade: firstValue(
      nested.grade,
      nested.class,
      nested.className,
      nested.level,
      student?.grade,
      student?.class,
      student?.current_class
    ),
    studentId: firstValue(
      nested.studentId,
      nested.student_id,
      student?.student_id,
      student?.studentId,
      student?.id
    ),
    enrollmentId: firstValue(
      nested.enrollmentId,
      nested.enrollment_id,
      student?.enrollment_id,
      student?.enrollmentId,
      student?.studentEnrollmentId,
      student?.student_enrollment_id
    ),
  };
};

/* =========================================================
   EXTRACT SUBJECTS
========================================================= */

const extractSubjectCandidates = (payload) => {
  if (!payload) return [];

  if (Array.isArray(payload)) return payload;

  if (payload.subjects !== undefined) {
    return normalizeSubjectValue(payload.subjects);
  }

  if (payload.data?.subjects !== undefined) {
    return normalizeSubjectValue(payload.data.subjects);
  }

  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  if (payload.student?.subjects !== undefined) {
    return normalizeSubjectValue(payload.student.subjects);
  }

  if (payload.enrollment?.subjects !== undefined) {
    return normalizeSubjectValue(payload.enrollment.subjects);
  }

  return [];
};

/* =========================================================
   EXTRACT CLASS
========================================================= */

const getPayloadClass = (payload) => {
  return firstValue(
    payload?.class,
    payload?.grade,
    payload?.className,
    payload?.studentClass,
    payload?.student_class,

    payload?.student?.grade,
    payload?.student?.class,
    payload?.student?.current_class,

    payload?.enrollment?.grade,
    payload?.enrollment?.class,
    payload?.enrollment?.current_class,

    payload?.data?.class,
    payload?.data?.grade,
    payload?.data?.className
  );
};

/* =========================================================
   SUBJECT CARD
========================================================= */

function SubjectCard({ subject, onOpen }) {
  const completed = subject.progress >= 100;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition duration-200 hover:border-cyan-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
            <BookOpen size={21} />
          </div>

          <div className="min-w-0">
            {subject.code && (
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {subject.code}
              </p>
            )}

            <h3 className="truncate text-sm font-bold text-slate-900">
              {subject.name}
            </h3>
          </div>
        </div>

        {completed ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
            <CheckCircle2 size={12} />
            Completed
          </span>
        ) : subject.progress > 0 ? (
          <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
            In progress
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
            Not started
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="min-h-[40px] text-xs leading-5 text-slate-500">
          {subject.description ||
            `Study ${subject.name} lessons and track your learning progress.`}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <PlayCircle size={14} />
            {subject.lessons}{" "}
            {subject.lessons === 1 ? "lesson" : "lessons"}
          </span>

          <span className="flex items-center gap-1.5">
            <Clock3 size={14} />
            {subject.hours} hrs
          </span>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Learning progress
            </span>

            <span className="text-xs font-semibold text-slate-700">
              {subject.progress}%
            </span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                completed ? "bg-emerald-500" : "bg-cyan-600"
              }`}
              style={{
                width: `${subject.progress}%`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(subject)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-cyan-600 hover:bg-cyan-50 hover:text-cyan-700"
        >
          {completed
            ? "Review subject"
            : subject.progress > 0
              ? "Continue learning"
              : "View lessons"}

          <ArrowRight size={14} />
        </button>
      </div>
    </article>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function StudentSubjects() {
  const navigate = useNavigate();

  const outletContext = useOutletContext();

  const contextStudent = outletContext?.student || null;

  const [localStudent] = useState(() => getStoredStudent());

  const student = contextStudent || localStudent;

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [studentClass, setStudentClass] = useState(
    firstValue(
      student?.grade,
      student?.class,
      student?.current_class
    )
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  /* =======================================================
     LOAD SUBJECTS
  ======================================================= */

  const loadSubjects = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const storedStudent = getStoredStudent();

        const currentStudent =
          contextStudent || storedStudent || student || null;

        const token = getStoredToken();

        const studentId = firstValue(
          currentStudent?.student_id,
          currentStudent?.studentId,
          currentStudent?.id
        );

        const enrollmentId = firstValue(
          currentStudent?.enrollment_id,
          currentStudent?.enrollmentId,
          currentStudent?.studentEnrollmentId,
          currentStudent?.student_enrollment_id
        );

        const email = firstValue(
          currentStudent?.email,
          currentStudent?.student_email,
          currentStudent?.email_address
        );

        const params = new URLSearchParams();

        if (studentId) {
          params.set("studentId", studentId);
        }

        if (enrollmentId) {
          params.set("enrollmentId", enrollmentId);
        }

        if (email) {
          params.set("email", email);
        }

        const url =
          `${API_URL}/api/academy/student/subjects` +
          (params.toString() ? `?${params.toString()}` : "");

        const headers = {
          Accept: "application/json",
        };

        if (token) {
          headers.Authorization = `Bearer ${token}`;
          headers["x-academy-token"] = token;
        }

        const response = await fetch(url, {
          method: "GET",
          headers,
          credentials: "include",
          cache: "no-store",
        });

        let payload = null;

        try {
          payload = await response.json();
        } catch {
          payload = null;
        }

        if (!response.ok) {
          throw new Error(
            payload?.message ||
              payload?.error ||
              `Unable to load subjects (${response.status}).`
          );
        }

        const rawSubjects = extractSubjectCandidates(payload);

        const normalized = rawSubjects
          .map((item, index) =>
            normalizeSubject(item, index, currentStudent)
          )
          .filter(Boolean);

        /* DEDUPLICATE SUBJECTS */

        const subjectMap = new Map();

        for (const subject of normalized) {
          const idKey = clean(
            subject.subjectId || subject.id
          )
            .toLowerCase()
            .trim();

          const nameKey = subject.name.toLowerCase().trim();

          const key = idKey || nameKey;

          if (!key) continue;

          if (!subjectMap.has(key)) {
            subjectMap.set(key, subject);
          }
        }

        const uniqueSubjects = Array.from(subjectMap.values());

        const resolvedClass = firstValue(
          getPayloadClass(payload),
          ...uniqueSubjects
            .map((item) => item.class)
            .filter(Boolean),
          currentStudent?.grade,
          currentStudent?.class,
          currentStudent?.current_class
        );

        setStudentClass(resolvedClass);
        setSubjects(uniqueSubjects);
        setLastUpdated(new Date());
      } catch (requestError) {
        console.error("STUDENT SUBJECTS ERROR:", requestError);

        setSubjects([]);

        setError(
          requestError?.message ||
            "Unable to load your subjects."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [contextStudent, student]
  );

  /* =======================================================
     EFFECTS
  ======================================================= */

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadSubjects(true);
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [loadSubjects]);

  /* =======================================================
     FILTER OPTIONS
  ======================================================= */

  const filterOptions = useMemo(() => {
    const categories = subjects
      .map((subject) => subject.category)
      .filter((category) => category && category !== "All");

    return [
      "All",
      ...Array.from(new Set(categories)),
    ];
  }, [subjects]);

  /* =======================================================
     FILTERED SUBJECTS
  ======================================================= */

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    return subjects.filter((subject) => {
      const matchesSearch =
        !query ||
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query) ||
        subject.category.toLowerCase().includes(query);

      const matchesFilter =
        filter === "All" || subject.category === filter;

      return matchesSearch && matchesFilter;
    });
  }, [subjects, search, filter]);

  /* =======================================================
     SUMMARY
  ======================================================= */

  const completedSubjects = subjects.filter(
    (subject) => subject.progress >= 100
  ).length;

  const activeSubjects = subjects.filter(
    (subject) => subject.progress > 0 && subject.progress < 100
  ).length;

  const averageProgress =
    subjects.length > 0
      ? Math.round(
          subjects.reduce(
            (total, subject) => total + subject.progress,
            0
          ) / subjects.length
        )
      : 0;

  /* =======================================================
     OPEN SUBJECT
  ======================================================= */

  const handleOpenSubject = (subject) => {
    const subjectId = subject.id || slugify(subject.name);

    navigate(
      `/academy/student/lessons?subject=${encodeURIComponent(
        subjectId
      )}`
    );
  };

  /* =======================================================
     LOADING STATE
  ======================================================= */

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex flex-col items-center text-center">
          <Loader2
            size={30}
            className="animate-spin text-cyan-600"
          />

          <p className="mt-4 text-sm font-semibold text-slate-800">
            Loading subjects...
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Retrieving your enrolled subjects.
          </p>
        </div>
      </div>
    );
  }

  /* =======================================================
     MAIN PAGE
  ======================================================= */

  return (
    <div className="w-full space-y-5">

      {/* PAGE HEADER */}

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen
              size={19}
              className="text-cyan-700"
            />

            <h2 className="text-xl font-bold text-slate-900">
              My Subjects
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            View your enrolled subjects and continue your lessons.
          </p>

          {studentClass && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <GraduationCap
                size={14}
                className="text-cyan-700"
              />

              {studentClass}
            </div>
          )}

          {lastUpdated && (
            <p className="mt-1 text-[11px] text-slate-400">
              Last updated:{" "}
              {lastUpdated.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => loadSubjects(true)}
          disabled={refreshing}
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-cyan-300 hover:bg-cyan-50 hover:text-cyan-700 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw
            size={15}
            className={refreshing ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </section>

      {/* SUMMARY */}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Total subjects
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {subjects.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            In progress
          </p>

          <p className="mt-2 text-2xl font-bold text-blue-700">
            {activeSubjects}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Completed
          </p>

          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {completedSubjects}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Average progress
          </p>

          <p className="mt-2 text-2xl font-bold text-cyan-700">
            {averageProgress}%
          </p>
        </div>
      </section>

      {/* SEARCH AND FILTERS */}

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subjects..."
            className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-100"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500">
            <SlidersHorizontal size={14} />
            Filter:
          </span>

          {filterOptions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={[
                "shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition",
                filter === item
                  ? "bg-cyan-700 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
              ].join(" ")}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <AlertCircle
            size={19}
            className="mt-0.5 shrink-0 text-red-600"
          />

          <div className="min-w-0">
            <p className="text-sm font-semibold text-red-800">
              Unable to load subjects
            </p>

            <p className="mt-1 text-xs leading-5 text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={() => loadSubjects()}
              className="mt-3 text-xs font-semibold text-red-800 underline underline-offset-2 hover:text-red-950"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* SUBJECT LIST */}

      {!error && filteredSubjects.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">
              Enrolled subjects
            </h3>

            <span className="text-xs text-slate-500">
              Showing {filteredSubjects.length} of {subjects.length}
            </span>
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredSubjects.map((subject) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                onOpen={handleOpenSubject}
              />
            ))}
          </section>
        </>
      )}

      {/* EMPTY STATE */}

      {!error && filteredSubjects.length === 0 && (
        <section className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            {search || filter !== "All" ? (
              <Search size={23} />
            ) : (
              <BookOpen size={23} />
            )}
          </div>

          <h3 className="mt-4 text-base font-bold text-slate-900">
            {search || filter !== "All"
              ? "No subjects found"
              : "No subjects assigned yet"}
          </h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
            {search || filter !== "All"
              ? "Try another search term or select a different category."
              : "Your enrolled subjects will appear here once they are available in your Academy enrollment."}
          </p>

          {search || filter !== "All" ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("All");
              }}
              className="mt-4 rounded-lg bg-cyan-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-800"
            >
              Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => loadSubjects(true)}
              disabled={refreshing}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />

              Refresh subjects
            </button>
          )}
        </section>
      )}
    </div>
  );
}
