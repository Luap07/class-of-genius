import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useOutletContext } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  GraduationCap,
  Info,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
  Hourglass,
  Play,
  ClipboardCheck,
} from "lucide-react";

import CBTInstructions from "../academy/student-cbt/CBTInstructions";
import CBTExamScreen from "../academy/student-cbt/CBTExamScreen";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const CBT_BASE = `${API_BASE}/api/academy/student/cbt`;

const TOKEN_KEYS = [
  "scholiqen_academy_token",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
];

const PANEL =
  "rounded-2xl border border-slate-200/90 bg-white shadow-[0_5px_24px_rgba(15,23,42,0.045)]";

const clean = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

const firstValue = (...values) =>
  values.find(
    (value) =>
      value !== undefined &&
      value !== null &&
      value !== ""
  );

const normalizeSubject = (value) =>
  clean(
    typeof value === "string"
      ? value
      : value?.subject ||
          value?.name ||
          value?.title ||
          value?.subject_name
  ).toLowerCase();

const getToken = () => {
  for (const key of TOKEN_KEYS) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  return "";
};

const getExamId = (item) =>
  firstValue(
    item?.examId,
    item?.exam_id,
    item?.school_exam_id,
    item?.exam?.id,
    item?.schoolExam?.id,
    item?.id,
    ""
  );

const getExamFromSubject = (item) =>
  item?.exam || item?.schoolExam || item;

const getQuestionId = (question, index) =>
  clean(
    firstValue(
      question?.id,
      question?.question_id,
      question?.uuid,
      index
    )
  );

const formatDateTime = (value) => {
  if (!value) return "Not set";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const isTrue = (value) =>
  value === true ||
  value === 1 ||
  ["true", "1", "yes"].includes(clean(value).toLowerCase());

/* =========================================================
   SUBMISSION DETECTION
========================================================= */

const getAttemptObjects = (item) => {
  if (!item || typeof item !== "object") return [];

  const exam = getExamFromSubject(item);

  const objects = [
    item,
    item.attempt,
    item.latestAttempt,
    item.latest_attempt,
    item.completedAttempt,
    item.completed_attempt,
    item.submittedAttempt,
    item.submitted_attempt,
    exam,
    exam?.attempt,
    exam?.latestAttempt,
    exam?.latest_attempt,
    exam?.completedAttempt,
    exam?.completed_attempt,
    exam?.submittedAttempt,
    exam?.submitted_attempt,
  ];

  [
    item.attempts,
    item.data?.attempts,
    exam?.attempts,
  ].forEach((array) => {
    if (Array.isArray(array)) objects.push(...array);
  });

  return objects.filter(
    (value) => value && typeof value === "object"
  );
};

const getSubmissionTimestamp = (item) => {
  const timestamps = [
    item?.submittedAt,
    item?.submitted_at,
    item?.submitted_at_time,
    item?.completed_at,
    item?.completedAt,
    item?.exam?.submittedAt,
    item?.exam?.submitted_at,
    item?.schoolExam?.submittedAt,
    item?.schoolExam?.submitted_at,
  ];

  getAttemptObjects(item).forEach((attempt) => {
    timestamps.push(
      attempt?.submittedAt,
      attempt?.submitted_at,
      attempt?.submitted_at_time,
      attempt?.completedAt,
      attempt?.completed_at
    );
  });

  return firstValue(...timestamps, null);
};

const isExamSubmitted = (item) => {
  if (!item || typeof item !== "object") return false;

  const flags = [
    item?.submitted,
    item?.isSubmitted,
    item?.is_submitted,
    item?.hasSubmitted,
    item?.has_submitted,
    item?.exam?.submitted,
    item?.exam?.is_submitted,
    item?.schoolExam?.submitted,
    item?.schoolExam?.is_submitted,
  ];

  const objects = getAttemptObjects(item);

  objects.forEach((attempt) => {
    flags.push(
      attempt?.submitted,
      attempt?.isSubmitted,
      attempt?.is_submitted,
      attempt?.hasSubmitted,
      attempt?.has_submitted
    );
  });

  if (flags.some(isTrue)) return true;

  const statuses = objects
    .map((attempt) =>
      clean(
        firstValue(
          attempt?.attempt_status,
          attempt?.attemptStatus,
          attempt?.status
        )
      ).toLowerCase()
    )
    .filter(Boolean);

  if (
    statuses.some((status) =>
      ["submitted", "completed", "complete"].includes(status)
    )
  ) {
    return true;
  }

  const expiredWithSubmission = objects.some((attempt) => {
    const status = clean(
      firstValue(
        attempt?.attempt_status,
        attempt?.attemptStatus,
        attempt?.status
      )
    ).toLowerCase();

    return (
      status === "expired" &&
      Boolean(
        firstValue(
          attempt?.submitted_at,
          attempt?.submittedAt,
          attempt?.completed_at,
          attempt?.completedAt
        )
      )
    );
  });

  return (
    expiredWithSubmission ||
    Boolean(getSubmissionTimestamp(item))
  );
};

const makeSubmittedSubject = (
  subject,
  submittedAt = new Date().toISOString(),
  attemptId = null
) => ({
  ...subject,
  submitted: true,
  isSubmitted: true,
  is_submitted: true,
  has_submitted: true,
  submittedAt,
  submitted_at: submittedAt,
  attemptId: firstValue(
    attemptId,
    subject?.attemptId,
    subject?.attempt_id,
    subject?.submitted_attempt_id,
    null
  ),
  attemptStatus: "submitted",
  attempt_status: "submitted",
  attempt: {
    ...(subject?.attempt || {}),
    id: firstValue(
      attemptId,
      subject?.attempt?.id,
      subject?.attempt_id,
      null
    ),
    status: "submitted",
    attempt_status: "submitted",
    submitted: true,
    submitted_at: submittedAt,
  },
});

/* =========================================================
   SCHEDULE
========================================================= */

const getScheduleStatus = (item, now = Date.now()) => {
  const exam = getExamFromSubject(item);

  const explicit = clean(
    firstValue(
      item?.availability_status,
      item?.schedule_status
    )
  ).toLowerCase();

  if (
    ["not_scheduled", "not scheduled", "unscheduled"].includes(
      explicit
    )
  ) {
    return "not_scheduled";
  }

  const start = firstValue(
    item?.scheduled_start_at,
    item?.startAt,
    item?.start_at,
    exam?.scheduled_start_at,
    exam?.start_at,
    exam?.startAt
  );

  const end = firstValue(
    item?.scheduled_end_at,
    item?.endAt,
    item?.end_at,
    exam?.scheduled_end_at,
    exam?.end_at,
    exam?.endAt
  );

  if (!start || !end) {
    if (explicit === "upcoming") return "upcoming";
    if (explicit === "closed") return "closed";
    return "not_scheduled";
  }

  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();

  if (
    !Number.isFinite(startMs) ||
    !Number.isFinite(endMs) ||
    endMs <= startMs
  ) {
    return "not_scheduled";
  }

  if (now < startMs) return "upcoming";
  if (now > endMs) return "closed";

  return "available";
};

const STATUS = {
  available: {
    label: "Available",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    border: "border-emerald-200",
    background: "bg-emerald-50",
  },
  upcoming: {
    label: "Upcoming",
    dot: "bg-amber-500",
    text: "text-amber-700",
    border: "border-amber-200",
    background: "bg-amber-50",
  },
  closed: {
    label: "Closed",
    dot: "bg-rose-500",
    text: "text-rose-700",
    border: "border-rose-200",
    background: "bg-rose-50",
  },
  not_scheduled: {
    label: "Not scheduled",
    dot: "bg-slate-400",
    text: "text-slate-600",
    border: "border-slate-200",
    background: "bg-slate-50",
  },
  submitted: {
    label: "Submitted",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
    border: "border-emerald-200",
    background: "bg-emerald-50",
  },
};

const readQuestionList = (payload) =>
  [
    payload?.questions,
    payload?.attempt?.questions,
    payload?.data?.questions,
    payload?.data?.attempt?.questions,
  ].find(Array.isArray) || [];

const readAttempt = (payload) =>
  payload?.attempt ||
  payload?.data?.attempt ||
  payload?.data ||
  {};

const readErrorMessage = (payload, fallback) =>
  clean(
    firstValue(
      payload?.message,
      payload?.error,
      payload?.details,
      payload?.data?.message,
      fallback
    )
  );

const isAlreadySubmittedError = (error) => {
  const message = clean(error?.message).toLowerCase();
  const code = clean(error?.code).toLowerCase();

  return (
    error?.status === 409 ||
    [
      "attempt_already_completed",
      "attempt_already_submitted",
      "exam_already_submitted",
      "already_submitted",
      "already_completed",
    ].includes(code) ||
    message.includes("already completed") ||
    message.includes("already submitted") ||
    message.includes("has been submitted") ||
    message.includes("attempt already")
  );
};

const getEnrolledSubjectNames = (value) => {
  let subjects = value;

  if (typeof subjects === "string") {
    try {
      subjects = JSON.parse(subjects);
    } catch {
      subjects = subjects.split(",").map((item) => item.trim());
    }
  }

  if (!Array.isArray(subjects)) return [];

  return subjects
    .map((subject) =>
      typeof subject === "string"
        ? clean(subject)
        : clean(
            firstValue(
              subject?.subject,
              subject?.name,
              subject?.subject_name,
              subject?.title
            )
          )
    )
    .filter(Boolean);
};

const getPayloadArray = (payload, ...keys) => {
  for (const key of keys) {
    const value = key
      .split(".")
      .reduce((object, part) => object?.[part], payload);

    if (Array.isArray(value)) return value;
  }

  return [];
};

/* =========================================================
   COUNTDOWN
========================================================= */

const getCountdownDetails = (startAt, endAt, now) => {
  if (!startAt || !endAt) {
    return {
      status: "not_set",
      label: "Schedule not set",
      target: null,
      message:
        "The administrator has not configured the examination schedule yet.",
    };
  }

  const start = new Date(startAt).getTime();
  const end = new Date(endAt).getTime();

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    end <= start
  ) {
    return {
      status: "not_set",
      label: "Schedule unavailable",
      target: null,
      message: "The examination schedule is incomplete or invalid.",
    };
  }

  if (now < start) {
    return {
      status: "upcoming",
      label: "Examination begins in",
      target: start,
      message: "The Academy examination period has not started yet.",
    };
  }

  if (now <= end) {
    return {
      status: "active",
      label: "Examination closes in",
      target: end,
      message: "The Academy examination period is currently active.",
    };
  }

  return {
    status: "ended",
    label: "Examination schedule has ended",
    target: null,
    message: "The scheduled Academy examination period is over.",
  };
};

function CountdownUnit({ value, label }) {
  return (
    <div className="rounded-xl border border-blue-100 bg-white px-2 py-3 text-center shadow-sm sm:px-4">
      <div className="font-mono text-2xl font-black tabular-nums text-slate-900 sm:text-3xl">
        {String(value).padStart(2, "0")}
      </div>
      <div className="mt-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </div>
    </div>
  );
}

function AcademyScheduleCountdown({ startAt, endAt, now }) {
  const countdown = getCountdownDetails(startAt, endAt, now);

  let days = 0;
  let hours = 0;
  let minutes = 0;
  let seconds = 0;

  if (countdown.target) {
    const total = Math.max(
      0,
      Math.ceil((countdown.target - now) / 1000)
    );

    days = Math.floor(total / 86400);
    hours = Math.floor((total % 86400) / 3600);
    minutes = Math.floor((total % 3600) / 60);
    seconds = total % 60;
  }

  const active = countdown.status === "active";
  const ended = countdown.status === "ended";

  return (
    <div className="mt-5 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-600 shadow-sm">
            <Hourglass size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-blue-600">
              Academy examination countdown
            </p>
            <h3 className="mt-1 text-base font-extrabold text-slate-900">
              {countdown.label}
            </h3>
          </div>
        </div>

        <span
          className={`rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
            ended
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : active
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-blue-200 bg-blue-50 text-blue-700"
          }`}
        >
          {ended ? "Ended" : active ? "Active" : "Upcoming"}
        </span>
      </div>

      {countdown.target ? (
        <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
          <CountdownUnit value={days} label="Days" />
          <CountdownUnit value={hours} label="Hours" />
          <CountdownUnit value={minutes} label="Minutes" />
          <CountdownUnit value={seconds} label="Seconds" />
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          {countdown.message}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   UI COMPONENTS
========================================================= */

function StatusPill({ status }) {
  const item = STATUS[status] || STATUS.not_scheduled;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-bold ${item.border} ${item.background} ${item.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
      {item.label}
    </span>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled = false,
  loading = false,
  type = "button",
  className = "",
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/15 transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

function SecondaryButton({
  children,
  onClick,
  disabled = false,
  className = "",
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50/50 disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

function StatCard({ icon: Icon, label, value, tone = "blue" }) {
  const tones = {
    blue: "border-blue-100 bg-blue-50 text-blue-600",
    green: "border-emerald-100 bg-emerald-50 text-emerald-600",
    amber: "border-amber-100 bg-amber-50 text-amber-600",
    rose: "border-rose-100 bg-rose-50 text-rose-600",
  };

  return (
    <div className={`${PANEL} p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${tones[tone]}`}
        >
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-3 text-3xl font-black tracking-tight text-slate-950">
        {value}
      </p>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
        <Icon size={14} />
        {label}
      </div>
      <div className="text-sm font-bold text-slate-900">
        {value || "—"}
      </div>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentCBT() {
  const outletContext = useOutletContext() || {};

  const [screen, setScreen] = useState("welcome");

  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [student, setStudent] = useState(
    outletContext?.student || outletContext?.user || null
  );

  const [examInfo, setExamInfo] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [activeSubmittedCard, setActiveSubmittedCard] = useState(null);

  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [markedQuestions, setMarkedQuestions] = useState([]);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [mobileQuestionNav, setMobileQuestionNav] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const [submittedMessage, setSubmittedMessage] = useState("");
  const [submissionTimestamp, setSubmissionTimestamp] = useState(null);

  const [scheduleNow, setScheduleNow] = useState(Date.now());

  const submittingRef = useRef(false);
  const answersRef = useRef({});
  const attemptRef = useRef(null);
  const questionsRef = useRef([]);
  const deadlineRef = useRef(null);
  const saveTimerRef = useRef(null);
  const lastSavedRef = useRef("");
  const timerSubmittingRef = useRef(false);

  const token = useMemo(() => getToken(), []);

  /* =========================================================
     API REQUEST
  ========================================================= */

  const apiRequest = useCallback(
    async (path, options = {}) => {
      const currentToken = getToken() || token;

      const headers = {
        Accept: "application/json",

        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),

        ...(currentToken
          ? {
              Authorization: `Bearer ${currentToken}`,
              "x-academy-token": currentToken,
              "x-student-token": currentToken,
            }
          : {}),

        ...(options.headers || {}),
      };

      const response = await fetch(`${CBT_BASE}${path}`, {
        ...options,
        headers,
        credentials: "include",
      });

      const contentType = response.headers.get("content-type") || "";
      let payload = {};

      if (contentType.includes("application/json")) {
        payload = await response.json();
      } else {
        const raw = await response.text();
        payload = raw ? { message: raw } : {};
      }

      if (!response.ok || payload?.success === false) {
        const requestError = new Error(
          readErrorMessage(
            payload,
            `Request failed (${response.status})`
          )
        );

        requestError.status = response.status;
        requestError.code =
          payload?.code || payload?.errorCode || null;
        requestError.payload = payload;

        throw requestError;
      }

      return payload;
    },
    [token]
  );

  /* =========================================================
     MARK SUBJECT SUBMITTED
  ========================================================= */

  const markSubjectSubmitted = useCallback(
    (subjectRow, timestamp, attemptId = null) => {
      const submittedAt =
        timestamp || new Date().toISOString();

      const targetExamId = getExamId(subjectRow);
      const targetSubject = normalizeSubject(subjectRow?.subject);

      setSubjects((current) =>
        current.map((item) => {
          const sameExam =
            targetExamId &&
            getExamId(item) &&
            String(getExamId(item)) === String(targetExamId);

          const sameSubject =
            targetSubject &&
            normalizeSubject(item.subject) === targetSubject;

          if (!sameExam && !sameSubject) return item;

          return makeSubmittedSubject(
            item,
            submittedAt,
            attemptId
          );
        })
      );

      if (selectedSubject) {
        const sameExam =
          targetExamId &&
          String(getExamId(selectedSubject)) === String(targetExamId);

        const sameSubject =
          targetSubject &&
          normalizeSubject(selectedSubject.subject) === targetSubject;

        if (sameExam || sameSubject) {
          setSelectedSubject((current) =>
            current
              ? makeSubmittedSubject(current, submittedAt, attemptId)
              : current
          );
        }
      }

      if (selectedExam && targetExamId) {
        if (
          String(getExamId(selectedExam)) === String(targetExamId)
        ) {
          setSelectedExam((current) =>
            current
              ? makeSubmittedSubject(current, submittedAt, attemptId)
              : current
          );
        }
      }
    },
    [selectedSubject, selectedExam]
  );

  /* =========================================================
     LOAD DASHBOARD
  ========================================================= */

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const payload = await apiRequest("/exams");

      const sourceStudent =
        payload?.student ||
        payload?.data?.student ||
        outletContext?.student ||
        outletContext?.user ||
        null;

      if (sourceStudent) setStudent(sourceStudent);

      const rawSubjectRows = getPayloadArray(
        payload,
        "subjects",
        "data.subjects"
      );

      const rawExams = getPayloadArray(
        payload,
        "exams",
        "data.exams"
      );

      const enrollmentSubjects = firstValue(
        payload?.registeredSubjects,
        payload?.enrolledSubjects,
        payload?.student?.subjects,
        sourceStudent?.subjects,
        payload?.data?.registeredSubjects,
        payload?.data?.enrolledSubjects,
        []
      );

      const enrolledNames =
        getEnrolledSubjectNames(enrollmentSubjects);

      const rowNames = rawSubjectRows
        .map((row) =>
          clean(
            firstValue(
              row?.subject,
              row?.subject_name,
              row?.name
            )
          )
        )
        .filter(Boolean);

      const names = enrolledNames.length
        ? enrolledNames
        : rowNames;

      const allNames = [
        ...new Map(
          names.map((name) => [
            normalizeSubject(name),
            name,
          ])
        ).values(),
      ];

      const mappedSubjects = allNames.map((subjectName) => {
        const existingRow =
          rawSubjectRows.find(
            (row) =>
              normalizeSubject(
                row?.subject ||
                  row?.subject_name ||
                  row?.name
              ) === normalizeSubject(subjectName)
          ) || null;

        const examInList =
          rawExams.find(
            (exam) =>
              normalizeSubject(exam?.subject) ===
              normalizeSubject(subjectName)
          ) || null;

        const nestedExam =
          existingRow?.exam ||
          existingRow?.schoolExam ||
          null;

        const rowExamId = firstValue(
          existingRow?.exam_id,
          existingRow?.examId,
          existingRow?.school_exam_id,
          nestedExam?.id
        );

        const matchingExamById = rowExamId
          ? rawExams.find(
              (exam) =>
                String(exam?.id) === String(rowExamId)
            )
          : null;

        const exam =
          nestedExam ||
          matchingExamById ||
          examInList ||
          null;

        const combined = {
          ...(existingRow || {}),
          subject: subjectName,
          exam: exam || null,

          examId: firstValue(
            exam?.id,
            rowExamId,
            existingRow?.exam_id,
            null
          ),

          scheduled_start_at: firstValue(
            existingRow?.scheduled_start_at,
            existingRow?.startAt,
            existingRow?.start_at,
            exam?.scheduled_start_at,
            exam?.start_at,
            exam?.startAt
          ),

          scheduled_end_at: firstValue(
            existingRow?.scheduled_end_at,
            existingRow?.endAt,
            existingRow?.end_at,
            exam?.scheduled_end_at,
            exam?.end_at,
            exam?.endAt
          ),

          duration_minutes: firstValue(
            existingRow?.duration_minutes,
            exam?.duration_minutes,
            exam?.durationMinutes
          ),

          total_questions: firstValue(
            existingRow?.total_questions,
            existingRow?.question_count,
            exam?.total_questions,
            exam?.question_count
          ),

          instructions: firstValue(
            existingRow?.instructions,
            exam?.instructions,
            ""
          ),

          title: firstValue(
            existingRow?.title,
            exam?.title,
            `${subjectName} Examination`
          ),

          submitted: Boolean(
            existingRow?.submitted ||
              existingRow?.isSubmitted ||
              existingRow?.is_submitted ||
              existingRow?.has_submitted ||
              exam?.submitted ||
              exam?.isSubmitted ||
              exam?.is_submitted ||
              exam?.has_submitted
          ),

          isSubmitted: Boolean(
            existingRow?.submitted ||
              existingRow?.isSubmitted ||
              existingRow?.is_submitted ||
              existingRow?.has_submitted ||
              exam?.submitted ||
              exam?.isSubmitted ||
              exam?.is_submitted ||
              exam?.has_submitted
          ),

          submittedAt: firstValue(
            existingRow?.submittedAt,
            existingRow?.submitted_at,
            existingRow?.latest_attempt?.submitted_at,
            existingRow?.latestAttempt?.submitted_at,
            existingRow?.attempt?.submitted_at,
            exam?.submittedAt,
            exam?.submitted_at,
            exam?.latest_attempt?.submitted_at,
            exam?.latestAttempt?.submitted_at,
            exam?.attempt?.submitted_at,
            null
          ),

          submitted_at: firstValue(
            existingRow?.submitted_at,
            existingRow?.submittedAt,
            existingRow?.latest_attempt?.submitted_at,
            existingRow?.latestAttempt?.submitted_at,
            existingRow?.attempt?.submitted_at,
            exam?.submitted_at,
            exam?.submittedAt,
            exam?.latest_attempt?.submitted_at,
            exam?.latestAttempt?.submitted_at,
            null
          ),

          attemptId: firstValue(
            existingRow?.attemptId,
            existingRow?.attempt_id,
            existingRow?.submitted_attempt_id,
            existingRow?.latest_attempt?.id,
            existingRow?.latestAttempt?.id,
            existingRow?.attempt?.id,
            exam?.attemptId,
            exam?.attempt_id,
            exam?.submitted_attempt_id,
            exam?.latest_attempt?.id,
            exam?.latestAttempt?.id,
            exam?.attempt?.id,
            null
          ),

          attemptStatus: firstValue(
            existingRow?.attemptStatus,
            existingRow?.attempt_status,
            existingRow?.latest_attempt?.status,
            existingRow?.latestAttempt?.status,
            existingRow?.attempt?.status,
            exam?.attemptStatus,
            exam?.attempt_status,
            exam?.latest_attempt?.status,
            exam?.latestAttempt?.status,
            exam?.attempt?.status,
            null
          ),

          attempt_status: firstValue(
            existingRow?.attempt_status,
            existingRow?.attemptStatus,
            existingRow?.latest_attempt?.status,
            existingRow?.latestAttempt?.status,
            existingRow?.attempt?.status,
            exam?.attempt_status,
            exam?.attemptStatus,
            exam?.latest_attempt?.status,
            exam?.latestAttempt?.status,
            exam?.attempt?.status,
            null
          ),

          latest_attempt: firstValue(
            existingRow?.latest_attempt,
            existingRow?.latestAttempt,
            exam?.latest_attempt,
            exam?.latestAttempt,
            null
          ),

          latestAttempt: firstValue(
            existingRow?.latestAttempt,
            existingRow?.latest_attempt,
            exam?.latestAttempt,
            exam?.latest_attempt,
            null
          ),

          attempts: firstValue(
            existingRow?.attempts,
            exam?.attempts,
            []
          ),
        };

        const submitted =
          isExamSubmitted(combined) ||
          isExamSubmitted(exam);

        const submittedAt = firstValue(
          getSubmissionTimestamp(combined),
          getSubmissionTimestamp(exam),
          null
        );

        const finalSubject = submitted
          ? makeSubmittedSubject(
              combined,
              submittedAt,
              combined.attemptId
            )
          : {
              ...combined,
              submitted: false,
              isSubmitted: false,
            };

        return {
          ...finalSubject,
          status: getScheduleStatus(finalSubject, Date.now()),
        };
      });

      setSubjects(mappedSubjects);

      setExamInfo(
        payload?.examInfo ||
          payload?.examination ||
          payload?.details ||
          payload?.data?.examInfo ||
          null
      );

      setNotice(
        mappedSubjects.length
          ? ""
          : "No registered subjects were returned for this student. Please contact the Academy administrator."
      );
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to load your examination subjects."
      );
    } finally {
      setLoading(false);
    }
  }, [apiRequest, outletContext]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  /* =========================================================
     REFRESH SCHEDULE AND STATUS
  ========================================================= */

  useEffect(() => {
    if (screen !== "subjects") return undefined;

    const tick = window.setInterval(
      () => setScheduleNow(Date.now()),
      1000
    );

    return () => window.clearInterval(tick);
  }, [screen]);

  useEffect(() => {
    if (screen !== "subjects") return undefined;

    let active = true;

    const refreshSchedule = async () => {
      try {
        const payload = await apiRequest("/exams");

        if (!active) return;

        const latest =
          payload?.examInfo ||
          payload?.examination ||
          payload?.details ||
          payload?.data?.examInfo ||
          null;

        if (latest) setExamInfo(latest);

        setScheduleNow(Date.now());
      } catch (refreshError) {
        console.warn(
          "Unable to refresh Academy examination schedule:",
          refreshError.message
        );
      }
    };

    const interval = window.setInterval(refreshSchedule, 30000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [screen, apiRequest]);

  useEffect(() => {
    if (screen !== "subjects") return undefined;

    const interval = window.setInterval(() => {
      setSubjects((current) =>
        current.map((item) => ({
          ...item,
          status: isExamSubmitted(item)
            ? "submitted"
            : getScheduleStatus(item, Date.now()),
        }))
      );
    }, 15000);

    return () => window.clearInterval(interval);
  }, [screen]);

  /* =========================================================
     OPEN SUBJECT
  ========================================================= */

  const openSubject = useCallback(
    async (subjectRow) => {
      setError("");
      setNotice("");

      if (isExamSubmitted(subjectRow)) {
        setActiveSubmittedCard(
          `${normalizeSubject(subjectRow.subject)}-${getExamId(subjectRow) || "none"}`
        );
        return;
      }

      const status = getScheduleStatus(subjectRow, Date.now());

      if (status !== "available") {
        setError(
          status === "upcoming"
            ? "This subject's examination has not started yet."
            : status === "closed"
              ? "The scheduled time for this examination has ended."
              : "An examination has not been scheduled for this subject yet."
        );
        return;
      }

      const examId = getExamId(subjectRow);

      if (!examId) {
        setError(
          "The examination for this subject could not be found."
        );
        return;
      }

      setLoading(true);

      try {
        const payload = await apiRequest(
          `/exams/${encodeURIComponent(examId)}`
        );

        const exam =
          payload?.exam ||
          payload?.data?.exam ||
          payload?.data ||
          getExamFromSubject(subjectRow);

        if (isExamSubmitted(exam)) {
          const submittedAt =
            getSubmissionTimestamp(exam) ||
            new Date().toISOString();

          markSubjectSubmitted(
            subjectRow,
            submittedAt,
            exam?.attemptId ||
              exam?.attempt_id ||
              exam?.latest_attempt?.id
          );

          setActiveSubmittedCard(
            `${normalizeSubject(subjectRow.subject)}-${examId}`
          );

          return;
        }

        setSelectedSubject(subjectRow);

        setSelectedExam({
          ...exam,
          id: firstValue(exam?.id, examId),

          subject: firstValue(
            exam?.subject,
            subjectRow.subject
          ),

          duration_minutes: firstValue(
            exam?.duration_minutes,
            exam?.durationMinutes,
            subjectRow.duration_minutes
          ),

          scheduled_start_at: firstValue(
            exam?.scheduled_start_at,
            exam?.start_at,
            subjectRow.scheduled_start_at
          ),

          scheduled_end_at: firstValue(
            exam?.scheduled_end_at,
            exam?.end_at,
            subjectRow.scheduled_end_at
          ),

          instructions: firstValue(
            exam?.instructions,
            subjectRow.instructions,
            ""
          ),

          title: firstValue(
            exam?.title,
            subjectRow.title,
            `${subjectRow.subject} Examination`
          ),

          total_questions: firstValue(
            exam?.total_questions,
            exam?.question_count,
            subjectRow.total_questions
          ),
        });

        setScreen("subject-details");
      } catch (requestError) {
        if (isAlreadySubmittedError(requestError)) {
          const submittedAt =
            getSubmissionTimestamp(requestError.payload) ||
            new Date().toISOString();

          markSubjectSubmitted(subjectRow, submittedAt);

          setActiveSubmittedCard(
            `${normalizeSubject(subjectRow.subject)}-${examId}`
          );

          setError("");
        } else {
          setError(
            requestError.message ||
              "Unable to open this examination."
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [apiRequest, markSubjectSubmitted]
  );

  /* =========================================================
     START EXAM
  ========================================================= */

  const startExam = useCallback(async () => {
    if (!selectedExam?.id || !selectedSubject) return;

    if (
      isExamSubmitted(selectedSubject) ||
      isExamSubmitted(selectedExam)
    ) {
      setScreen("subjects");
      setError("");
      await loadDashboard();
      return;
    }

    if (
      getScheduleStatus(selectedSubject, Date.now()) !==
      "available"
    ) {
      setError("This examination is not currently available.");
      setScreen("subjects");
      await loadDashboard();
      return;
    }

    setStarting(true);
    setError("");

    submittingRef.current = false;
    timerSubmittingRef.current = false;

    try {
      const payload = await apiRequest(
        `/exams/${encodeURIComponent(selectedExam.id)}/start`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      const newAttempt = readAttempt(payload);
      const questionList = readQuestionList(payload);

      if (!newAttempt?.id && !newAttempt?.attempt_id) {
        throw new Error(
          "The server did not return an examination attempt."
        );
      }

      if (!questionList.length) {
        throw new Error(
          "No questions have been uploaded for this subject yet."
        );
      }

      const attemptId = firstValue(
        newAttempt.id,
        newAttempt.attempt_id
      );

      const normalizedAttempt = {
        ...newAttempt,
        id: attemptId,
      };

      setAttempt(normalizedAttempt);
      attemptRef.current = normalizedAttempt;

      setQuestions(questionList);
      questionsRef.current = questionList;

      const initialAnswers =
        newAttempt?.answers &&
        typeof newAttempt.answers === "object"
          ? newAttempt.answers
          : payload?.answers &&
              typeof payload.answers === "object"
            ? payload.answers
            : {};

      setAnswers(initialAnswers);
      answersRef.current = initialAnswers;
      lastSavedRef.current = JSON.stringify(initialAnswers);

      setCurrentQuestionIndex(0);
      setMarkedQuestions([]);

      const serverRemaining = Number(
        firstValue(
          payload?.remaining_seconds,
          payload?.remainingSeconds,
          newAttempt?.remaining_seconds,
          newAttempt?.remainingSeconds
        )
      );

      const expiry = firstValue(
        newAttempt?.expires_at,
        newAttempt?.expiresAt,
        payload?.expires_at,
        payload?.expiresAt
      );

      let deadline = null;

      if (expiry) {
        const parsed = new Date(expiry).getTime();
        if (Number.isFinite(parsed)) deadline = parsed;
      }

      if (
        !deadline &&
        Number.isFinite(serverRemaining) &&
        serverRemaining > 0
      ) {
        deadline = Date.now() + serverRemaining * 1000;
      }

      if (!deadline) {
        const duration = Number(
          firstValue(
            newAttempt?.duration_minutes,
            selectedExam?.duration_minutes,
            selectedExam?.durationMinutes,
            60
          )
        );

        deadline =
          Date.now() + Math.max(1, duration) * 60 * 1000;
      }

      deadlineRef.current = deadline;

      setRemainingSeconds(
        Math.max(
          0,
          Math.floor((deadline - Date.now()) / 1000)
        )
      );

      setMobileQuestionNav(false);
      setShowSubmitConfirm(false);
      setScreen("exam");
    } catch (requestError) {
      if (isAlreadySubmittedError(requestError)) {
        const submittedAt =
          getSubmissionTimestamp(requestError.payload) ||
          new Date().toISOString();

        markSubjectSubmitted(
          selectedSubject,
          submittedAt,
          requestError?.payload?.attempt?.id ||
            requestError?.payload?.attempt_id
        );

        setScreen("subjects");
        setSelectedExam(null);
        setSelectedSubject(null);
        setError("");

        await loadDashboard();
        markSubjectSubmitted(selectedSubject, submittedAt);
      } else {
        setError(
          requestError.message ||
            "Unable to start this examination."
        );
      }
    } finally {
      setStarting(false);
    }
  }, [
    apiRequest,
    loadDashboard,
    markSubjectSubmitted,
    selectedExam,
    selectedSubject,
  ]);

  /* =========================================================
     SAVE ANSWERS
  ========================================================= */

  const saveAnswers = useCallback(
    async (answersToSave = answersRef.current, quiet = false) => {
      const currentAttempt = attemptRef.current;

      if (!currentAttempt?.id || !questionsRef.current.length) {
        return;
      }

      const serialized = JSON.stringify(answersToSave || {});

      if (serialized === lastSavedRef.current) return;

      if (!quiet) setSaving(true);

      try {
        await apiRequest(
          `/attempts/${encodeURIComponent(currentAttempt.id)}/answers`,
          {
            method: "PUT",
            body: JSON.stringify({
              answers: answersToSave || {},
            }),
          }
        );

        lastSavedRef.current = serialized;
      } catch (requestError) {
        if (!quiet) {
          setError(
            requestError.message ||
              "Unable to save your answers."
          );
        }
      } finally {
        if (!quiet) setSaving(false);
      }
    },
    [apiRequest]
  );

  const updateAnswer = useCallback(
    (questionId, answer) => {
      const next = {
        ...answersRef.current,
        [questionId]: answer,
      };

      answersRef.current = next;
      setAnswers(next);

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        saveAnswers(next, true);
      }, 650);
    },
    [saveAnswers]
  );

  /* =========================================================
     SUBMIT EXAM
  ========================================================= */

  const submitExam = useCallback(
    async (automatic = false) => {
      const currentAttempt = attemptRef.current;

      if (!currentAttempt?.id || submittingRef.current) return;

      submittingRef.current = true;
      setSubmitting(true);
      setShowSubmitConfirm(false);
      setError("");

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      try {
        const serialized = JSON.stringify(
          answersRef.current || {}
        );

        if (serialized !== lastSavedRef.current) {
          await apiRequest(
            `/attempts/${encodeURIComponent(currentAttempt.id)}/answers`,
            {
              method: "PUT",
              body: JSON.stringify({
                answers: answersRef.current || {},
              }),
            }
          );

          lastSavedRef.current = serialized;
        }

        const submissionPayload = await apiRequest(
          `/attempts/${encodeURIComponent(currentAttempt.id)}/submit`,
          {
            method: "POST",
            body: JSON.stringify({
              answers: answersRef.current || {},
              automatic,
            }),
          }
        );

        const result =
          submissionPayload?.result ||
          submissionPayload?.data?.result ||
          submissionPayload?.data ||
          submissionPayload;

        const submittedAt = firstValue(
          result?.submittedAt,
          result?.submitted_at,
          submissionPayload?.submittedAt,
          submissionPayload?.submitted_at,
          result?.attempt?.submitted_at,
          new Date().toISOString()
        );

        const submittedAttemptId = firstValue(
          result?.attempt?.id,
          result?.attempt_id,
          submissionPayload?.attempt?.id,
          currentAttempt.id
        );

        setSubmissionTimestamp(submittedAt);

        setSubmittedMessage(
          automatic
            ? "Your examination time has ended. Your answers have been submitted."
            : "Your examination has been submitted successfully."
        );

        markSubjectSubmitted(
          selectedSubject || selectedExam,
          submittedAt,
          submittedAttemptId
        );

        setScreen("submitted");

        setAttempt(null);
        attemptRef.current = null;
        deadlineRef.current = null;
      } catch (requestError) {
        submittingRef.current = false;

        setError(
          requestError.message ||
            "Your examination could not be submitted. Please try again."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [
      apiRequest,
      markSubjectSubmitted,
      selectedExam,
      selectedSubject,
    ]
  );

  /* =========================================================
     INDIVIDUAL EXAM TIMER
  ========================================================= */

  useEffect(() => {
    if (screen !== "exam" || !deadlineRef.current) {
      return undefined;
    }

    const tick = () => {
      const seconds = Math.max(
        0,
        Math.floor(
          (deadlineRef.current - Date.now()) / 1000
        )
      );

      setRemainingSeconds(seconds);

      if (
        seconds <= 0 &&
        !timerSubmittingRef.current &&
        !submittingRef.current
      ) {
        timerSubmittingRef.current = true;
        submitExam(true);
      }
    };

    tick();

    const interval = window.setInterval(tick, 1000);

    return () => window.clearInterval(interval);
  }, [screen, submitExam]);

  useEffect(
    () => () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    },
    []
  );

  /* =========================================================
     RETURN TO SUBJECTS
  ========================================================= */

  const returnToSubjects = useCallback(async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    setScreen("subjects");

    setSelectedSubject(null);
    setSelectedExam(null);
    setQuestions([]);
    setAnswers({});

    answersRef.current = {};
    questionsRef.current = [];

    setAttempt(null);
    attemptRef.current = null;

    setCurrentQuestionIndex(0);
    setMarkedQuestions([]);
    setRemainingSeconds(0);

    setMobileQuestionNav(false);
    setShowSubmitConfirm(false);

    setError("");
    setNotice("");

    submittingRef.current = false;
    timerSubmittingRef.current = false;
    deadlineRef.current = null;

    await loadDashboard();
  }, [loadDashboard]);

  /* =========================================================
     QUESTION STATE
  ========================================================= */

  const currentQuestion =
    questions[currentQuestionIndex] || null;

  const currentQuestionId = currentQuestion
    ? getQuestionId(currentQuestion, currentQuestionIndex)
    : "";

  const currentOptions = useMemo(() => {
    if (!currentQuestion) return [];

    const raw = firstValue(
      currentQuestion?.options,
      currentQuestion?.answers,
      currentQuestion?.choices,
      []
    );

    let options = raw;

    if (typeof raw === "string") {
      try {
        options = JSON.parse(raw);
      } catch {
        options = [];
      }
    }

    if (!Array.isArray(options)) {
      options =
        options && typeof options === "object"
          ? Object.entries(options).map(([label, text]) => ({
              label,
              text,
            }))
          : [];
    }

    return options.map((option, index) => {
      if (typeof option === "string") {
        return {
          label: String.fromCharCode(65 + index),
          text: option,
          value: option,
        };
      }

      const fallbackLetter = String.fromCharCode(65 + index);

      const label = clean(
        firstValue(
          option?.key,
          option?.option_key,
          option?.letter,
          option?.option_label,
          typeof option?.label === "string" &&
            option.label.length <= 3
            ? option.label
            : null,
          typeof option?.value === "string" &&
            option.value.length <= 3
            ? option.value
            : null,
          fallbackLetter
        )
      );

      const text = clean(
        firstValue(
          option?.text,
          option?.content,
          option?.answer,
          option?.option_text,
          typeof option?.label === "string" &&
            option.label.length > 3
            ? option.label
            : null,
          typeof option?.value === "string" &&
            option.value.length > 3
            ? option.value
            : null,
          ""
        )
      );

      return {
        ...option,
        label,
        text,
        value: clean(
          firstValue(
            option?.key,
            option?.option_key,
            option?.letter,
            option?.option_label,
            typeof option?.value === "string" &&
              option.value.length <= 3
              ? option.value
              : null,
            label
          )
        ),
      };
    });
  }, [currentQuestion]);

  const currentAnswer = currentQuestionId
    ? answers[currentQuestionId]
    : undefined;

  const answeredCount = useMemo(
    () =>
      questions.filter((question, index) => {
        const value = answers[getQuestionId(question, index)];

        return (
          value !== undefined &&
          value !== null &&
          clean(value) !== ""
        );
      }).length,
    [answers, questions]
  );

  const unansweredCount = Math.max(
    0,
    questions.length - answeredCount
  );

  const selectAnswer = useCallback(
    (option) => {
      if (!currentQuestionId) return;

      const selectedValue =
        option !== null && typeof option === "object"
          ? firstValue(
              option.value,
              option.text,
              option.label,
              option.content,
              option.id
            )
          : option;

      const answer = clean(selectedValue);
      if (!answer) return;

      updateAnswer(currentQuestionId, answer);
    },
    [currentQuestionId, updateAnswer]
  );

  const toggleMarked = useCallback((questionId) => {
    setMarkedQuestions((current) =>
      current.includes(questionId)
        ? current.filter((id) => id !== questionId)
        : [...current, questionId]
    );
  }, []);

  const goToQuestion = useCallback(
    (index) => {
      if (index < 0 || index >= questions.length) return;

      setCurrentQuestionIndex(index);
      setMobileQuestionNav(false);
    },
    [questions.length]
  );

  /* =========================================================
     DASHBOARD DATA
  ========================================================= */

  const submittedSubjects = useMemo(
    () => subjects.filter(isExamSubmitted),
    [subjects]
  );

  const activeSubjects = useMemo(
    () => subjects.filter((item) => !isExamSubmitted(item)),
    [subjects]
  );

  const subjectCounts = useMemo(
    () => ({
      available: activeSubjects.filter(
        (item) =>
          getScheduleStatus(item, scheduleNow) === "available"
      ).length,

      upcoming: activeSubjects.filter(
        (item) =>
          getScheduleStatus(item, scheduleNow) === "upcoming"
      ).length,

      closed: activeSubjects.filter(
        (item) =>
          getScheduleStatus(item, scheduleNow) === "closed"
      ).length,

      submitted: submittedSubjects.length,
    }),
    [activeSubjects, submittedSubjects, scheduleNow]
  );

  const studentName = clean(
    firstValue(
      student?.full_name,
      student?.name,
      [
        student?.first_name,
        student?.middle_name,
        student?.last_name,
      ]
        .filter(Boolean)
        .join(" "),
      "Student"
    )
  );

  const generalStart = firstValue(
    examInfo?.scheduled_start_at,
    examInfo?.start_at,
    examInfo?.startAt,
    examInfo?.exam_start_at,
    examInfo?.schedule_start_at
  );

  const generalEnd = firstValue(
    examInfo?.scheduled_end_at,
    examInfo?.end_at,
    examInfo?.endAt,
    examInfo?.exam_end_at,
    examInfo?.schedule_end_at
  );

  const generalTitle = firstValue(
    examInfo?.title,
    examInfo?.exam_title,
    "General Examination Schedule"
  );

  /* =========================================================
     WELCOME
  ========================================================= */

  const renderWelcome = () => (
    <main className="mx-auto flex min-h-[calc(100vh-90px)] w-full max-w-[1500px] items-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid w-full items-center gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#082c61] via-[#0c4b91] to-[#1474c9] px-6 py-10 text-white shadow-xl shadow-blue-900/10 sm:px-10 sm:py-12"
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border-[35px] border-white/[0.06]" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-cyan-300/10 blur-3xl" />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-50">
              <ShieldCheck size={14} />
              Secure Academy examination
            </span>

            <h1 className="mt-7 max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              Excel in Your Exams with Scholiqen Academy
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-blue-100 sm:text-base">
              Take your computer-based examinations, track your
              submissions and continue your learning journey with
              confidence.
            </p>

            <PrimaryButton
              onClick={() => setScreen("details")}
              className="mt-7 bg-white text-blue-800 shadow-none hover:bg-blue-50"
            >
              Continue to Examination
              <ArrowRight size={17} />
            </PrimaryButton>

            <div className="mt-9 flex flex-wrap gap-5 text-xs font-medium text-blue-100">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={15} />
                Secure examination
              </span>
              <span className="flex items-center gap-2">
                <Clock3 size={15} />
                Timed sessions
              </span>
              <span className="flex items-center gap-2">
                <ClipboardCheck size={15} />
                Automatic answer saving
              </span>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className={`${PANEL} p-6 sm:p-8`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-600">
            <GraduationCap size={30} />
          </div>

          <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
            Welcome back
          </p>

          <h2 className="mt-2 text-2xl font-black text-slate-950">
            {studentName}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your examination portal is ready. Review your
            examination instructions and registered subjects
            before beginning.
          </p>

          <div className="mt-7 space-y-4">
            {[
              ["01", "Review examination details"],
              ["02", "Check your registered subjects"],
              ["03", "Start an available examination"],
              ["04", "Submit your answers"],
            ].map(([number, label]) => (
              <div key={number} className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-xs font-black text-blue-700">
                  {number}
                </span>
                <span className="text-sm font-semibold text-slate-700">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </main>
  );

  /* =========================================================
     SUBJECTS DASHBOARD
  ========================================================= */

  const renderSubjects = () => (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Dashboard heading */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">
            Scholiqen Academy / Student CBT
          </p>

          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
            Your Examination Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Welcome back, {studentName}. Manage your registered
            examinations from here.
          </p>
        </div>

        <SecondaryButton
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh dashboard
        </SecondaryButton>
      </div>

      {/* Hero */}
      <section className="relative mb-6 overflow-hidden rounded-[22px] bg-gradient-to-r from-[#092e65] via-[#104f91] to-[#1476c9] px-6 py-7 text-white shadow-lg shadow-blue-900/10 sm:px-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[30px] border-white/[0.06]" />
        <div className="pointer-events-none absolute right-32 top-0 h-48 w-48 rounded-full bg-cyan-300/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-50">
              <Sparkles size={13} />
              Your learning journey continues
            </span>

            <h2 className="mt-4 text-2xl font-black leading-tight sm:text-3xl">
              Excel in Your Exams with Scholiqen Academy
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
              Take your CBT examinations, complete your registered
              subjects and keep track of your examination progress.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
              <GraduationCap size={34} />
            </div>

            <div>
              <p className="text-xs font-medium text-blue-100">
                Registered subjects
              </p>
              <p className="text-3xl font-black">
                {subjects.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={BookOpen}
          label="Registered subjects"
          value={subjects.length}
          tone="blue"
        />
        <StatCard
          icon={Play}
          label="Available now"
          value={subjectCounts.available}
          tone="green"
        />
        <StatCard
          icon={Clock3}
          label="Upcoming"
          value={subjectCounts.upcoming}
          tone="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Submitted"
          value={subjectCounts.submitted}
          tone="green"
        />
      </div>

      {/* General schedule */}
      <section className={`${PANEL} mb-6 p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-blue-600">
              <CalendarDays size={17} />
              <p className="text-[10px] font-black uppercase tracking-[0.17em]">
                Academy-wide schedule
              </p>
            </div>

            <h2 className="mt-2 text-lg font-black text-slate-900">
              {generalTitle}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              General examination dates and times configured by
              the Academy administrator.
            </p>
          </div>

          <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[10px] font-bold text-blue-700">
            Live schedule
          </span>
        </div>

        <AcademyScheduleCountdown
          startAt={generalStart}
          endAt={generalEnd}
          now={scheduleNow}
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <InfoTile
            icon={CalendarDays}
            label="General start"
            value={formatDateTime(generalStart)}
          />
          <InfoTile
            icon={Clock3}
            label="General end"
            value={formatDateTime(generalEnd)}
          />
        </div>
      </section>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
          >
            <Info size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto text-rose-500 hover:text-rose-700"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {notice && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {notice}
        </div>
      )}

      {/* Available examinations */}
      <section className={`${PANEL} p-5 sm:p-6`}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                <ClipboardCheck size={18} />
              </span>

              <div>
                <h2 className="text-lg font-black text-slate-950">
                  Available CBT Examinations
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your registered subjects and their examination status.
                </p>
              </div>
            </div>
          </div>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-bold text-slate-600">
            {subjects.length} subject{subjects.length === 1 ? "" : "s"}
          </span>
        </div>

        {loading && !subjects.length ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 className="animate-spin text-blue-600" size={20} />
            Loading your registered subjects...
          </div>
        ) : subjects.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {subjects.map((item, index) => {
              const submitted = isExamSubmitted(item);

              const status = submitted
                ? "submitted"
                : getScheduleStatus(item, scheduleNow);

              const exam = getExamFromSubject(item);
              const presentation =
                STATUS[status] || STATUS.not_scheduled;

              const canOpen =
                !submitted &&
                status === "available" &&
                Boolean(getExamId(item));

              const cardKey = `${normalizeSubject(item.subject)}-${getExamId(item) || "none"}`;

              const submittedLabelVisible =
                submitted && activeSubmittedCard === cardKey;

              return (
                <motion.article
                  key={cardKey}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(index * 0.035, 0.2),
                  }}
                  className={`group relative flex min-h-[270px] flex-col overflow-hidden rounded-2xl border bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                    submitted
                      ? "border-emerald-200"
                      : "border-slate-200 hover:border-blue-200"
                  }`}
                >
                  <div
                    className={`flex flex-1 flex-col ${
                      submitted
                        ? "opacity-60 grayscale-[0.5]"
                        : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
                          submitted
                            ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                            : "border-blue-100 bg-blue-50 text-blue-600"
                        }`}
                      >
                        {submitted ? (
                          <CheckCircle2 size={22} />
                        ) : (
                          <BookOpen size={22} />
                        )}
                      </div>

                      <StatusPill status={status} />
                    </div>

                    <div className="mt-5">
                      <h3 className="text-lg font-black text-slate-950">
                        {item.subject}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {clean(
                          firstValue(
                            item.title,
                            exam?.title,
                            `${item.subject} Examination`
                          )
                        )}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <CalendarDays
                          size={14}
                          className="shrink-0 text-slate-400"
                        />
                        <span>
                          Starts: {formatDateTime(item.scheduled_start_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <CalendarDays
                          size={14}
                          className="shrink-0 text-slate-400"
                        />
                        <span>
                          Ends: {formatDateTime(item.scheduled_end_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <Clock3
                          size={14}
                          className="shrink-0 text-slate-400"
                        />
                        <span>
                          Duration:{" "}
                          {item.duration_minutes
                            ? `${item.duration_minutes} minutes`
                            : "Set by administrator"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <FileText
                          size={14}
                          className="shrink-0 text-slate-400"
                        />
                        <span>
                          {item.total_questions
                            ? `${item.total_questions} questions`
                            : "Questions set by administrator"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-auto pt-6">
                      {submitted ? (
                        <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-700">
                          <CheckCircle2 size={16} />
                          Examination submitted
                        </div>
                      ) : canOpen ? (
                        <PrimaryButton
                          className="w-full"
                          onClick={() => openSubject(item)}
                          loading={
                            loading &&
                            selectedSubject?.subject === item.subject
                          }
                        >
                          <Play size={15} fill="currentColor" />
                          Start CBT
                          <ArrowRight size={15} />
                        </PrimaryButton>
                      ) : (
                        <div
                          className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold ${presentation.border} ${presentation.background} ${presentation.text}`}
                        >
                          {status === "upcoming" ? (
                            <LockKeyhole size={15} />
                          ) : status === "closed" ? (
                            <Clock3 size={15} />
                          ) : (
                            <CalendarDays size={15} />
                          )}

                          {status === "upcoming"
                            ? "Not yet available"
                            : status === "closed"
                              ? "Examination closed"
                              : "Not scheduled"}
                        </div>
                      )}
                    </div>
                  </div>

                  {submitted && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSubmittedCard(
                          submittedLabelVisible ? null : cardKey
                        );
                      }}
                      className="absolute right-3 top-3 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 shadow-sm"
                    >
                      {submittedLabelVisible
                        ? "Submitted"
                        : "View status"}
                    </button>
                  )}
                </motion.article>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-400">
              <BookOpen size={30} />
            </div>

            <h3 className="mt-4 text-lg font-black text-slate-900">
              No registered subjects found
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              Your enrolled subjects could not be loaded. Please
              contact the Academy administrator to confirm your
              enrollment.
            </p>

            <SecondaryButton
              onClick={loadDashboard}
              disabled={loading}
              className="mt-5"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Try again
            </SecondaryButton>
          </div>
        )}
      </section>

      {/* Submission summary */}
      {submittedSubjects.length > 0 && (
        <section className={`${PANEL} mt-6 p-5 sm:p-6`}>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
              <Trophy size={19} />
            </span>

            <div>
              <h2 className="font-black text-slate-900">
                Completed examinations
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Subjects you have already submitted.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {submittedSubjects.map((item) => (
              <span
                key={`${normalizeSubject(item.subject)}-${getExamId(item)}`}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"
              >
                <CheckCircle2 size={14} />
                {item.subject}
              </span>
            ))}
          </div>
        </section>
      )}
    </main>
  );

  /* =========================================================
     SUBJECT DETAILS
  ========================================================= */

  const renderSubjectDetails = () => {
    const alreadySubmitted =
      isExamSubmitted(selectedSubject) ||
      isExamSubmitted(selectedExam);

    const status = alreadySubmitted
      ? "submitted"
      : getScheduleStatus(selectedSubject || {}, Date.now());

    const canStart = status === "available" && !alreadySubmitted;

    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-7 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => {
            setError("");
            setScreen("subjects");
          }}
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-700"
        >
          <ArrowLeft size={16} />
          Back to examinations
        </button>

        <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
          <div className="bg-gradient-to-r from-[#082d65] to-[#126ac0] px-6 py-7 text-white sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-100">
                  Subject examination
                </p>

                <h1 className="mt-2 text-2xl font-black sm:text-3xl">
                  {selectedExam?.subject || selectedSubject?.subject}
                </h1>

                <p className="mt-2 text-sm text-blue-100">
                  {selectedExam?.class_name ||
                    selectedSubject?.class_name ||
                    "Academy Examination"}
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                <BookOpen size={28} />
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black text-slate-900">
                Examination details
              </h2>
              <StatusPill status={status} />
            </div>

            {alreadySubmitted && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center gap-2 font-bold text-emerald-700">
                  <CheckCircle2 size={17} />
                  This examination has already been submitted.
                </div>

                <p className="mt-2 text-sm text-slate-600">
                  Submission time:{" "}
                  {formatDateTime(
                    getSubmissionTimestamp(selectedSubject) ||
                      getSubmissionTimestamp(selectedExam)
                  )}
                </p>
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <InfoTile
                icon={CalendarDays}
                label="Scheduled start"
                value={formatDateTime(
                  selectedExam?.scheduled_start_at
                )}
              />

              <InfoTile
                icon={CalendarDays}
                label="Scheduled end"
                value={formatDateTime(
                  selectedExam?.scheduled_end_at
                )}
              />

              <InfoTile
                icon={Clock3}
                label="Examination duration"
                value={
                  selectedExam?.duration_minutes
                    ? `${selectedExam.duration_minutes} minutes`
                    : "Set by administrator"
                }
              />

              <InfoTile
                icon={FileText}
                label="Total questions"
                value={
                  selectedExam?.total_questions ||
                  "As uploaded by administrator"
                }
              />
            </div>

            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-5">
              <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                <Info size={16} className="text-blue-600" />
                Examination instructions
              </h3>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {clean(
                  firstValue(
                    selectedExam?.instructions,
                    "Read each question carefully. Select the option that best answers the question. Your answers are saved automatically. You may move between questions before submitting."
                  )
                )}
              </p>
            </div>

            <div className="mt-7 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
              <SecondaryButton
                onClick={() => {
                  setError("");
                  setScreen("subjects");
                }}
              >
                <ArrowLeft size={15} />
                Back to subjects
              </SecondaryButton>

              <PrimaryButton
                onClick={startExam}
                loading={starting}
                disabled={!canStart}
              >
                {alreadySubmitted
                  ? "Already submitted"
                  : canStart
                    ? "Start CBT examination"
                    : "Examination not available"}

                <ArrowRight size={17} />
              </PrimaryButton>
            </div>
          </div>
        </section>
      </main>
    );
  };

  /* =========================================================
     SUBMITTED
  ========================================================= */

  const renderSubmitted = () => (
    <main className="mx-auto flex min-h-[calc(100vh-90px)] w-full max-w-3xl items-center px-4 py-12 sm:px-6">
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className={`${PANEL} w-full px-6 py-10 text-center sm:px-10`}
      >
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600">
          <CheckCircle2 size={42} />
        </div>

        <p className="mt-6 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">
          Submission complete
        </p>

        <h1 className="mt-3 text-3xl font-black text-slate-950">
          Examination Submitted
        </h1>

        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-600">
          {submittedMessage ||
            "Your answers have been submitted successfully."}
        </p>

        {submissionTimestamp && (
          <div className="mx-auto mt-6 max-w-md rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-left">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-emerald-700">
              <CalendarDays size={15} />
              Submission date and time
            </div>

            <p className="mt-2 text-base font-black text-slate-900">
              {formatDateTime(submissionTimestamp)}
            </p>
          </div>
        )}

        <p className="mt-5 text-xs leading-6 text-slate-500">
          You can return to your registered subjects to continue
          with another examination when it becomes available.
          This subject will remain marked as submitted.
        </p>

        <PrimaryButton
          className="mt-8"
          onClick={returnToSubjects}
        >
          Return to examination dashboard
          <ArrowRight size={16} />
        </PrimaryButton>
      </motion.section>
    </main>
  );

  /* =========================================================
     MAIN RENDER
  ========================================================= */

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#F1F5FB] text-slate-900">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-blue-500/[0.035] blur-[110px]" />
        <div className="absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-indigo-500/[0.035] blur-[110px]" />
      </div>

      <div className="relative">
        {screen === "welcome" && renderWelcome()}

        {screen === "details" && (
          <CBTInstructions
            examInfo={examInfo}
            student={student}
            onBack={() => setScreen("welcome")}
            onContinue={() => {
              setError("");
              setScreen("subjects");
            }}
          />
        )}

        {screen === "subjects" && renderSubjects()}

        {screen === "subject-details" && renderSubjectDetails()}

        {screen === "exam" && (
          <CBTExamScreen
            selectedExam={selectedExam}
            questions={questions}
            answers={answers}
            currentQuestionIndex={currentQuestionIndex}
            currentQuestion={currentQuestion}
            currentQuestionId={currentQuestionId}
            currentOptions={currentOptions}
            currentAnswer={currentAnswer}
            markedQuestions={markedQuestions}
            remainingSeconds={remainingSeconds}
            answeredCount={answeredCount}
            unansweredCount={unansweredCount}
            saving={saving}
            submitting={submitting}
            error={error}
            mobileQuestionNav={mobileQuestionNav}
            showSubmitConfirm={showSubmitConfirm}
            onSelectAnswer={selectAnswer}
            onToggleMarked={toggleMarked}
            onGoToQuestion={goToQuestion}
            onToggleMobileNav={() =>
              setMobileQuestionNav((value) => !value)
            }
            onCloseMobileNav={() => setMobileQuestionNav(false)}
            onShowSubmitConfirm={() => setShowSubmitConfirm(true)}
            onCloseSubmitConfirm={() =>
              setShowSubmitConfirm(false)
            }
            onSubmit={() => submitExam(false)}
            onReturnToSubjects={returnToSubjects}
          />
        )}

        {screen === "submitted" && renderSubmitted()}
      </div>
    </div>
  );
}