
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
  Activity,
  Atom,
  BookOpen,
  Calculator,
  ChevronRight,
  Code2,
  Compass,
  FlaskConical,
  Globe2,
  GraduationCap,
  Languages,
  Leaf,
  Landmark,
  Loader2,
  Palette,
  RefreshCw,
  Search,
  Scale,
  Sparkles,
  Telescope,
  Music2,
  BookMarked,
  PenTool,
  Shapes,
  X,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

/* =========================================================
   LIBRARY IMAGE
========================================================= */

const LIBRARY_IMAGE =
  "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1600&q=90";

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
  "scholiqen_academy_user",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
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
  if (!value) return null;
  if (typeof value === "object") return value;

  try {
    return JSON.parse(String(value).trim());
  } catch {
    return null;
  }
};

const slugify = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/* =========================================================
   STUDENT STORAGE
========================================================= */

const getStoredStudent = () => {
  if (typeof window === "undefined") return null;

  for (const key of STUDENT_STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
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
      const raw = localStorage.getItem(key);
      if (!raw) continue;

      const parsed = safeParseJSON(raw);

      if (parsed && typeof parsed === "object") {
        const token = firstValue(
          parsed.token,
          parsed.accessToken,
          parsed.access_token
        );

        if (token) return token;
      }

      if (typeof raw === "string" && raw.trim()) {
        return raw.trim();
      }
    } catch {
      // Ignore storage errors.
    }
  }

  return "";
};

/* =========================================================
   SUBJECT NORMALIZATION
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
      return keys.filter((key) => Boolean(value[key]));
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

const extractSubjects = (payload) => {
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

const normalizeSubject = (subject, index) => {
  if (typeof subject === "string") {
    const name = subject.trim();
    if (!name) return null;

    return {
      id: slugify(name) || `subject-${index + 1}`,
      name,
    };
  }

  if (!subject || typeof subject !== "object") return null;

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

  return {
    id:
      firstValue(
        nested.id,
        nested.subject_id,
        nested.subjectId,
        nested.slug,
        nested.subject_slug
      ) || slugify(name) || `subject-${index + 1}`,
    name,
  };
};

const getStudentClass = (payload, student) =>
  firstValue(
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
    payload?.data?.className,
    student?.grade,
    student?.class,
    student?.current_class
  );

/* =========================================================
   SUBJECT ICONS
========================================================= */

const subjectIcon = (name) => {
  const value = name.toLowerCase();

  if (/math|further math|mathematics/.test(value)) return Calculator;
  if (/physics|chemistry/.test(value)) return Atom;
  if (/biology|agric|agriculture/.test(value)) return Leaf;
  if (/science/.test(value)) return FlaskConical;
  if (/computer|ict|technology|coding/.test(value)) return Code2;
  if (/english|literature|language/.test(value)) return Languages;
  if (/geography|social studies/.test(value)) return Globe2;
  if (/history|government|civic/.test(value)) return Landmark;
  if (/economics|commerce|business/.test(value)) return Activity;
  if (/art|drawing|creative/.test(value)) return Palette;
  if (/music/.test(value)) return Music2;
  if (/physical|health|sport/.test(value)) return Shapes;
  if (/religious|christian|islamic/.test(value)) return BookMarked;
  if (/basic|technical|engineering/.test(value)) return Telescope;
  if (/law/.test(value)) return Scale;
  if (/french|yoruba|igbo|hausa/.test(value)) return Languages;
  if (/design|craft/.test(value)) return PenTool;
  if (/business|accounting/.test(value)) return Compass;

  return BookOpen;
};

const palettes = [
  {
    icon: "bg-cyan-50 text-cyan-700",
    glow: "group-hover:bg-cyan-600",
    line: "group-hover:border-cyan-300",
  },
  {
    icon: "bg-indigo-50 text-indigo-700",
    glow: "group-hover:bg-indigo-600",
    line: "group-hover:border-indigo-300",
  },
  {
    icon: "bg-violet-50 text-violet-700",
    glow: "group-hover:bg-violet-600",
    line: "group-hover:border-violet-300",
  },
  {
    icon: "bg-sky-50 text-sky-700",
    glow: "group-hover:bg-sky-600",
    line: "group-hover:border-sky-300",
  },
  {
    icon: "bg-emerald-50 text-emerald-700",
    glow: "group-hover:bg-emerald-600",
    line: "group-hover:border-emerald-300",
  },
  {
    icon: "bg-amber-50 text-amber-700",
    glow: "group-hover:bg-amber-600",
    line: "group-hover:border-amber-300",
  },
];

/* =========================================================
   SUBJECT CARD
========================================================= */

function SubjectCard({ subject, index, onOpen }) {
  const Icon = subjectIcon(subject.name);
  const palette = palettes[index % palettes.length];

  return (
    <button
      type="button"
      onClick={() => onOpen(subject)}
      className={[
        "group relative flex min-h-[126px] w-full items-center gap-4",
        "overflow-hidden rounded-2xl border border-slate-200/80",
        "bg-white p-5 text-left shadow-[0_4px_20px_rgba(15,23,42,0.035)]",
        "transition-all duration-300",
        "hover:-translate-y-1 hover:shadow-[0_15px_35px_rgba(15,23,42,0.09)]",
        palette.line,
      ].join(" ")}
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-slate-50 opacity-80 transition duration-500 group-hover:scale-150 group-hover:bg-cyan-50" />

      <div className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-0 bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-500 group-hover:w-full" />

      <div
        className={[
          "relative z-10 flex h-[58px] w-[58px] shrink-0",
          "items-center justify-center rounded-2xl transition-all duration-300",
          palette.icon,
          palette.glow,
          "group-hover:text-white group-hover:shadow-lg",
        ].join(" ")}
      >
        <Icon size={25} strokeWidth={1.8} />
      </div>

      <div className="relative z-10 min-w-0 flex-1">
        <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.19em] text-slate-400">
          Registered subject
        </p>

        <h3 className="text-[15px] font-bold leading-snug text-slate-800 transition-colors group-hover:text-cyan-800">
          {subject.name}
        </h3>

        <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-slate-400 transition-colors group-hover:text-cyan-700">
          Open subject
          <ChevronRight
            size={13}
            className="transition-transform group-hover:translate-x-1"
          />
        </p>
      </div>

      <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-100 bg-slate-50 text-slate-400 transition-all duration-300 group-hover:border-cyan-100 group-hover:bg-cyan-50 group-hover:text-cyan-700">
        <ChevronRight size={17} />
      </div>
    </button>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function StudentSubjects() {
  const navigate = useNavigate();
  const outletContext = useOutletContext();

  const contextStudent = outletContext?.student || null;

  const [student, setStudent] = useState(
    () => contextStudent || getStoredStudent()
  );

  const [subjects, setSubjects] = useState([]);
  const [studentClass, setStudentClass] = useState("");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  /* =======================================================
     LOAD REGISTERED SUBJECTS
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
        const currentStudent =
          contextStudent ||
          getStoredStudent() ||
          student ||
          null;

        if (currentStudent) {
          setStudent(currentStudent);
        }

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

        if (studentId) params.set("studentId", studentId);
        if (enrollmentId) params.set("enrollmentId", enrollmentId);
        if (email) params.set("email", email);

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
              `Unable to load registered subjects (${response.status}).`
          );
        }

        const rawSubjects = extractSubjects(payload);

        const normalized = rawSubjects
          .map((item, index) => normalizeSubject(item, index))
          .filter(Boolean);

        const uniqueSubjects = [];
        const seen = new Set();

        normalized.forEach((subject) => {
          const key = subject.name.toLowerCase().trim();

          if (!key || seen.has(key)) return;

          seen.add(key);
          uniqueSubjects.push(subject);
        });

        setSubjects(uniqueSubjects);
        setStudentClass(getStudentClass(payload, currentStudent));
      } catch (requestError) {
        console.error(
          "STUDENT REGISTERED SUBJECTS ERROR:",
          requestError
        );

        setSubjects([]);

        setError(
          requestError?.message ||
            "Unable to load your registered subjects."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [contextStudent, student]
  );

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  /* =======================================================
     REFRESH WHEN PAGE BECOMES VISIBLE
  ======================================================= */

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadSubjects(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [loadSubjects]);

  /* =======================================================
     FILTER SUBJECTS
  ======================================================= */

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return subjects;

    return subjects.filter((subject) =>
      subject.name.toLowerCase().includes(query)
    );
  }, [subjects, search]);

  /* =======================================================
     OPEN SUBJECT
  ======================================================= */

  const handleOpenSubject = (subject) => {
    const subjectId = subject.id || slugify(subject.name);

    navigate(
      `/academy/student/lessons?subject=${encodeURIComponent(subjectId)}`
    );
  };

  /* =======================================================
     LOADING STATE
  ======================================================= */

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50">
            <Loader2
              size={30}
              className="animate-spin text-cyan-700"
            />
          </div>

          <p className="mt-5 text-sm font-bold text-slate-800">
            Preparing your subjects
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Please wait a moment...
          </p>
        </div>
      </div>
    );
  }

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="relative w-full space-y-6 pb-8">

      {/* =================================================
          PREMIUM HEADER WITH FULL LIBRARY IMAGE
      ================================================= */}

      <section className="
        relative isolate overflow-hidden rounded-[24px]
        bg-gradient-to-br from-[#071a35]
        via-[#103c65] to-[#087d9d]
        shadow-[0_15px_45px_rgba(7,26,53,0.15)]
      ">

        {/* Full-height library image */}

        <div className="
          absolute inset-y-0 right-0 hidden
          w-[48%] overflow-hidden sm:block
        ">
          <img
            src={LIBRARY_IMAGE}
            alt="Interior of a real library with rows of bookshelves"
            loading="lazy"
            className="h-full w-full object-cover object-center"
          />

          {/* Blend photograph into the original header */}

          <div className="
            absolute inset-0
            bg-gradient-to-r from-[#103c65]
            via-[#103c65]/40 to-[#071a35]/10
          " />

          <div className="
            absolute inset-0
            bg-gradient-to-t from-[#071a35]/55
            via-transparent to-[#071a35]/10
          " />

          <div className="absolute bottom-6 right-6 text-right">
            <p className="
              text-[9px] font-bold uppercase
              tracking-[0.2em] text-cyan-200
            ">
              Scholiqen Academy Library
            </p>

            <p className="mt-1 text-sm font-bold text-white">
              Discover. Learn. Grow.
            </p>
          </div>
        </div>

        {/* Header decorations */}

        <div className="
          pointer-events-none absolute -right-16 -top-24
          h-72 w-72 rounded-full border border-white/10
        " />

        <div className="
          pointer-events-none absolute -right-5 -top-12
          h-52 w-52 rounded-full border border-white/10
        " />

        <div className="
          pointer-events-none absolute -bottom-28
          right-1/3 h-64 w-64 rounded-full
          bg-cyan-300/10 blur-3xl
        " />

        <div className="
          pointer-events-none absolute -left-16 bottom-0
          h-44 w-44 rounded-full
          bg-blue-400/10 blur-3xl
        " />

        {/* Left header content */}

        <div className="
          relative z-10 flex min-h-[260px]
          items-center px-6 py-8 sm:px-9 sm:py-10
        ">
          <div className="max-w-[58%]">
            <div className="
              mb-4 inline-flex items-center gap-2
              rounded-full border border-white/15
              bg-white/10 px-3 py-1.5 backdrop-blur-md
            ">
              <Sparkles size={12} className="text-cyan-200" />

              <span className="
                text-[9px] font-bold uppercase
                tracking-[0.2em] text-cyan-50
              ">
                Scholiqen Academy
              </span>
            </div>

            <h1 className="
              text-2xl font-extrabold tracking-tight
              text-white sm:text-3xl
            ">
              Your Registered

              <span className="block text-cyan-200">
                Subjects
              </span>
            </h1>

            <p className="
              mt-3 max-w-md text-xs leading-6
              text-blue-100/80 sm:text-sm
            ">
              Explore the subjects included in your Academy enrollment.
              Select any subject to open its learning materials.
            </p>

            {studentClass && (
              <div className="
                mt-5 inline-flex items-center gap-2
                rounded-xl border border-white/15
                bg-white/10 px-3.5 py-2.5 backdrop-blur-md
              ">
                <GraduationCap
                  size={17}
                  className="text-cyan-200"
                />

                <span className="text-xs font-semibold text-white">
                  {studentClass}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =================================================
          SUBJECT SECTION HEADER
      ================================================= */}

      <section className="
        flex flex-col justify-between gap-4
        sm:flex-row sm:items-end
      ">
        <div>
          <div className="flex items-center gap-2">
            <div className="
              h-6 w-1 rounded-full
              bg-gradient-to-b from-cyan-500 to-blue-700
            " />

            <h2 className="
              text-base font-extrabold
              tracking-tight text-slate-900
            ">
              My Subjects
            </h2>
          </div>

          <p className="mt-1.5 pl-3 text-xs text-slate-500">
            Select a subject to explore its content.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadSubjects(true)}
          disabled={refreshing}
          className="
            inline-flex h-10 items-center justify-center
            gap-2 self-start rounded-xl border
            border-slate-200 bg-white px-4
            text-xs font-semibold text-slate-600
            shadow-sm transition hover:border-cyan-300
            hover:bg-cyan-50 hover:text-cyan-700
            disabled:cursor-not-allowed disabled:opacity-60
            sm:self-auto
          "
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />

          Refresh
        </button>
      </section>

      {/* =================================================
          SEARCH
      ================================================= */}

      {subjects.length > 0 && (
        <section className="
          flex flex-col gap-3
          sm:flex-row sm:items-center sm:justify-between
        ">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={17}
              className="
                pointer-events-none absolute left-4
                top-1/2 -translate-y-1/2 text-slate-400
              "
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a registered subject..."
              className="
                h-12 w-full rounded-xl border
                border-slate-200 bg-white pl-11 pr-11
                text-sm text-slate-800 shadow-sm outline-none
                transition placeholder:text-slate-400
                focus:border-cyan-500
                focus:ring-4 focus:ring-cyan-500/10
              "
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="
                  absolute right-3.5 top-1/2
                  -translate-y-1/2 rounded-lg p-1
                  text-slate-400 transition
                  hover:bg-slate-100 hover:text-slate-700
                "
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="
            flex items-center gap-2 text-[11px]
            font-medium text-slate-400
          ">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            From your enrollment
          </div>
        </section>
      )}

      {/* =================================================
          ERROR
      ================================================= */}

      {error && (
        <div className="
          flex items-start gap-3 rounded-2xl
          border border-red-200 bg-red-50 p-5
        ">
          <div className="
            flex h-9 w-9 shrink-0 items-center
            justify-center rounded-xl bg-red-100 text-red-600
          ">
            <X size={18} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-red-800">
              Unable to load your subjects
            </p>

            <p className="mt-1 text-xs leading-5 text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={() => loadSubjects()}
              className="
                mt-3 inline-flex items-center gap-2
                text-xs font-bold text-red-800
                underline underline-offset-4
              "
            >
              <RefreshCw size={13} />
              Try again
            </button>
          </div>
        </div>
      )}

      {/* =================================================
          SUBJECT GRID
      ================================================= */}

      {!error && filteredSubjects.length > 0 && (
        <section className="
          grid grid-cols-1 gap-4
          sm:grid-cols-2 xl:grid-cols-3
        ">
          {filteredSubjects.map((subject, index) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              index={index}
              onOpen={handleOpenSubject}
            />
          ))}
        </section>
      )}

      {/* =================================================
          EMPTY STATE
      ================================================= */}

      {!error && filteredSubjects.length === 0 && (
        <section className="
          relative flex min-h-[300px] flex-col
          items-center justify-center overflow-hidden
          rounded-[24px] border border-slate-200
          bg-white px-6 py-12 text-center shadow-sm
        ">
          <div className="
            pointer-events-none absolute -right-10
            -top-10 h-40 w-40 rounded-full
            bg-cyan-50/80 blur-2xl
          " />

          <div className="
            pointer-events-none absolute -bottom-12
            -left-10 h-40 w-40 rounded-full
            bg-blue-50/80 blur-2xl
          " />

          <div className="
            relative flex h-20 w-20 items-center
            justify-center rounded-[25px]
            bg-gradient-to-br from-cyan-50
            to-blue-100 text-cyan-700 shadow-inner
          ">
            {search ? (
              <Search size={31} strokeWidth={1.6} />
            ) : (
              <BookOpen size={34} strokeWidth={1.6} />
            )}
          </div>

          <h3 className="
            relative mt-6 text-lg
            font-extrabold text-slate-900
          ">
            {search
              ? "No matching subjects"
              : "No registered subjects yet"}
          </h3>

          <p className="
            relative mt-2 max-w-sm
            text-sm leading-6 text-slate-500
          ">
            {search
              ? "We couldn't find a subject matching your search. Try another name."
              : "Your registered subjects will appear here once they are available in your Academy enrollment."}
          </p>

          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="
                relative mt-5 rounded-xl
                bg-slate-900 px-5 py-3
                text-xs font-bold text-white
                transition hover:bg-cyan-800
              "
            >
              Clear search
            </button>
          ) : (
            <button
              type="button"
              onClick={() => loadSubjects(true)}
              disabled={refreshing}
              className="
                relative mt-5 inline-flex
                items-center gap-2 rounded-xl
                border border-slate-200 bg-white
                px-5 py-3 text-xs font-bold
                text-slate-700 transition
                hover:border-cyan-300 hover:bg-cyan-50
                hover:text-cyan-700 disabled:opacity-60
              "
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

      {/* =================================================
          FOOTER DETAIL
      ================================================= */}

      {!error && subjects.length > 0 && (
        <div className="
          flex items-center justify-center gap-2
          border-t border-slate-200/70 pt-5 text-center
        ">
          <GraduationCap size={15} className="text-cyan-700" />

          <p className="
            text-[10px] font-medium
            tracking-wide text-slate-400
          ">
            SCHOLIQEN ACADEMY · YOUR LEARNING SPACE
          </p>
        </div>
      )}
    </div>
  );
}
