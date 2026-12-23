import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FileBadge,
  FileText,
  Flame,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Users,
  X,
  Zap,
  CalendarDays,
  Crown,
  ArrowUpRight,
  AlertCircle,
  Loader2,
  ClipboardCheck,
  Eye,
  ListChecks,
  GraduationCap,
  Lock,
  Medal,
  ClipboardList,
} from "lucide-react";

/* =========================================================
   CONFIGURATION
========================================================= */

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const API_BASE = API_BASE_URL.endsWith("/api/academy")
  ? API_BASE_URL
  : API_BASE_URL.endsWith("/api")
    ? `${API_BASE_URL}/academy`
    : `${API_BASE_URL}/api/academy`;

const REFRESH_INTERVAL = 30000;

/*
  Keep these paths aligned with the routes in your backend.
  The activity summary is used for actual recorded study time.
*/
const API_ROUTES = {
  activity: "/student/activity/summary",
  challenges: "/student/challenges",
  tasks: "/student/tasks",
  assignments: "/student/assignments",
  cbtAttempts: "/student/cbt/attempts",
  certificates: "/student/certificates",
};

const TOKEN_KEYS = [
  "scholiqen_academy_token",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
  "scholiqen_auth_token",
];

const USER_KEYS = [
  "scholiqen_academy_user",
  "scholiqen_current_user",
  "academy_user",
  "student",
  "currentStudent",
  "loggedInStudent",
  "scholiqen_user",
];

/* =========================================================
   STORAGE AND API HELPERS
========================================================= */

function getStoredValue(keys) {
  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value) return value;
    } catch {
      // Ignore unavailable localStorage.
    }
  }

  return null;
}

function getStudentToken() {
  return getStoredValue(TOKEN_KEYS);
}

function getStudentUser() {
  for (const key of USER_KEYS) {
    try {
      const value = localStorage.getItem(key);
      if (!value) continue;

      const parsed = JSON.parse(value);

      if (parsed && typeof parsed === "object") {
        return parsed.user || parsed.student || parsed;
      }
    } catch {
      // Continue checking other keys.
    }
  }

  return {};
}

function getStudentName() {
  const user = getStudentUser();

  return (
    user.fullName ||
    user.full_name ||
    user.name ||
    user.studentName ||
    user.student_name ||
    user.firstName ||
    user.first_name ||
    "Student"
  );
}

function buildHeaders(extra = {}) {
  const token = getStudentToken();

  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: buildHeaders(options.headers || {}),
  });

  const contentType = response.headers.get("content-type") || "";

  let data = null;

  if (contentType.includes("application/json")) {
    data = await response.json().catch(() => null);
  } else if (!options.responseType) {
    const text = await response.text().catch(() => "");
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.error ||
      `Request failed (${response.status})`
    );
  }

  return {
    response,
    data,
  };
}

function extractArray(data, possibleKeys = []) {
  if (Array.isArray(data)) return data;

  if (!data || typeof data !== "object") return [];

  for (const key of possibleKeys) {
    if (Array.isArray(data[key])) return data[key];
  }

  if (Array.isArray(data.data)) return data.data;

  if (data.data && typeof data.data === "object") {
    for (const key of possibleKeys) {
      if (Array.isArray(data.data[key])) {
        return data.data[key];
      }
    }

    if (Array.isArray(data.data.data)) {
      return data.data.data;
    }
  }

  return [];
}

function extractActivity(data) {
  if (!data || typeof data !== "object") return {};

  return (
    data.summary ||
    data.activity ||
    data.data?.summary ||
    data.data?.activity ||
    data.data ||
    data
  );
}

function formatNumber(value) {
  const number = Number(value || 0);

  return new Intl.NumberFormat().format(
    Number.isFinite(number) ? number : 0
  );
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds || 0));

  if (total < 60) return `${Math.round(total)} sec`;

  const minutes = Math.floor(total / 60);

  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes
    ? `${hours} hr ${remainingMinutes} min`
    : `${hours} hr`;
}

function getActivityVisits(activity) {
  return Number(
    activity?.visits ??
    activity?.total_visits ??
    activity?.visit_count ??
    activity?.sessions ??
    0
  );
}

/*
  Only use time values supplied by the activity-tracking backend.
  Do not calculate study time from lessons, page visits or lesson counts.
*/
function getActiveSeconds(activity) {
  const seconds = Number(
    activity?.active_seconds ??
    activity?.total_active_seconds ??
    activity?.study_seconds ??
    activity?.total_seconds ??
    activity?.total_study_seconds ??
    0
  );

  if (seconds > 0) return seconds;

  const minutes = Number(
    activity?.active_minutes ??
    activity?.total_active_minutes ??
    activity?.study_minutes ??
    0
  );

  return minutes * 60;
}

function getActivityStreak(activity) {
  return Number(
    activity?.streak ??
    activity?.current_streak ??
    activity?.streak_days ??
    activity?.active_streak ??
    0
  );
}

function getIdentifier(item) {
  return (
    item?.id ||
    item?.task_id ||
    item?.assignment_id ||
    item?.challenge_id ||
    item?.certificate_id ||
    item?.attempt_id ||
    item?.uuid ||
    item?.reference ||
    item?.code ||
    ""
  );
}

function getErrorMessage(error) {
  return error?.message || "Something went wrong. Please try again.";
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return String(date);
  }

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getPercentage(score, total) {
  const numericScore = Number(score);
  const numericTotal = Number(total);

  if (!Number.isFinite(numericScore)) return 0;

  if (
    Number.isFinite(numericTotal) &&
    numericTotal > 0 &&
    numericScore <= numericTotal
  ) {
    return Math.round((numericScore / numericTotal) * 100);
  }

  return Math.max(0, Math.min(100, Math.round(numericScore)));
}

/* =========================================================
   CBT ATTEMPT NORMALIZATION
========================================================= */

function normalizeCBTAttempt(attempt) {
  const rawScore =
    attempt?.percentage ??
    attempt?.score_percentage ??
    attempt?.scorePercent ??
    attempt?.score ??
    attempt?.marks_obtained ??
    attempt?.marksObtained ??
    0;

  const total =
    attempt?.total_marks ??
    attempt?.totalMarks ??
    attempt?.total_questions ??
    attempt?.totalQuestions ??
    attempt?.maximum_score ??
    attempt?.max_score ??
    0;

  const percentage = getPercentage(rawScore, total);

  return {
    ...attempt,
    id: getIdentifier(attempt),
    subject:
      attempt?.subject ||
      attempt?.subject_name ||
      attempt?.exam_subject ||
      "General",
    title:
      attempt?.title ||
      attempt?.exam_title ||
      attempt?.test_title ||
      attempt?.quiz_title ||
      attempt?.topic ||
      "CBT Practice",
    percentage,
    score: Number(rawScore || 0),
    total: Number(total || 0),
    passed:
      Boolean(
        attempt?.passed ||
        attempt?.is_passed ||
        attempt?.isPass
      ) || percentage >= 50,
    completedAt:
      attempt?.completed_at ||
      attempt?.submitted_at ||
      attempt?.attempted_at ||
      attempt?.created_at ||
      "",
  };
}

/* =========================================================
   CBT MILESTONES
   Milestones are based on CBT practice records and scores.
========================================================= */

function buildMilestones(attempts) {
  const completedAttempts = attempts.filter((attempt) => {
    const status = String(
      attempt.status || attempt.attempt_status || ""
    ).toLowerCase();

    return (
      Boolean(attempt.completedAt) ||
      Boolean(attempt.submitted_at) ||
      Boolean(attempt.completed) ||
      Boolean(attempt.is_completed) ||
      ["completed", "submitted", "marked"].includes(status)
    );
  });

  const scores = completedAttempts.map(
    (attempt) => attempt.percentage
  );

  const totalAttempts = completedAttempts.length;

  const bestScore = scores.length
    ? Math.max(...scores)
    : 0;

  const passedAttempts = completedAttempts.filter(
    (attempt) => attempt.percentage >= 50
  ).length;

  const highScoreAttempts = completedAttempts.filter(
    (attempt) => attempt.percentage >= 80
  ).length;

  const perfectAttempts = completedAttempts.filter(
    (attempt) => attempt.percentage >= 100
  ).length;

  const recentFive = completedAttempts.slice(0, 5);

  const consistentHighScores =
    recentFive.length >= 5 &&
    recentFive.every((attempt) => attempt.percentage >= 80);

  const definitions = [
    {
      id: "first-practice",
      title: "First Practice",
      description: "Complete your first CBT practice.",
      requirement: "1 completed CBT practice",
      progress: totalAttempts,
      target: 1,
      icon: BookOpen,
    },
    {
      id: "practice-regular",
      title: "Practice Regular",
      description: "Complete 10 CBT practices.",
      requirement: "10 completed CBT practices",
      progress: totalAttempts,
      target: 10,
      icon: ClipboardCheck,
    },
    {
      id: "practice-champion",
      title: "Practice Champion",
      description: "Complete 50 CBT practices.",
      requirement: "50 completed CBT practices",
      progress: totalAttempts,
      target: 50,
      icon: Trophy,
    },
    {
      id: "first-pass",
      title: "First Pass",
      description: "Achieve a score of at least 50% in a CBT practice.",
      requirement: "At least one passing score",
      progress: passedAttempts,
      target: 1,
      icon: CheckCircle2,
    },
    {
      id: "high-achiever",
      title: "High Achiever",
      description: "Score at least 80% in a CBT practice.",
      requirement: "One score of 80% or higher",
      progress: highScoreAttempts,
      target: 1,
      icon: Star,
    },
    {
      id: "excellence",
      title: "Excellence",
      description: "Achieve a perfect score in a CBT practice.",
      requirement: "One score of 100%",
      progress: perfectAttempts,
      target: 1,
      icon: Crown,
    },
    {
      id: "consistent-performer",
      title: "Consistent Performer",
      description: "Score at least 80% in five consecutive CBT practices.",
      requirement: "5 consecutive scores of 80% or higher",
      progress: consistentHighScores ? 5 : recentFive.filter(
        (attempt) => attempt.percentage >= 80
      ).length,
      target: 5,
      icon: Flame,
    },
    {
      id: "score-master",
      title: "Score Master",
      description: "Reach an overall best CBT score of 90% or higher.",
      requirement: "Best CBT score of 90%",
      progress: bestScore,
      target: 90,
      icon: Medal,
    },
  ];

  return definitions.map((milestone) => ({
    ...milestone,
    earned: milestone.progress >= milestone.target,
    percentage: Math.min(
      100,
      Math.round(
        (milestone.progress / milestone.target) * 100
      )
    ),
  }));
}

/* =========================================================
   TASK NORMALIZATION
========================================================= */

function normalizeTask(task) {
  const status = String(
    task?.student_status ||
    task?.submission_status ||
    task?.status ||
    task?.progress_status ||
    ""
  ).toLowerCase();

  const completed =
    Boolean(
      task?.completed ||
      task?.is_completed ||
      task?.completed_at ||
      task?.submitted_at
    ) ||
    [
      "completed",
      "submitted",
      "approved",
      "graded",
      "marked",
    ].includes(status);

  return {
    ...task,
    id: getIdentifier(task),
    title:
      task?.title ||
      task?.task_title ||
      task?.name ||
      "Untitled Task",
    description:
      task?.description ||
      task?.instructions ||
      task?.details ||
      "Open this task to view its instructions.",
    subject:
      task?.subject ||
      task?.subject_name ||
      "General",
    status,
    completed,
    dueDate:
      task?.due_date ||
      task?.deadline ||
      task?.submission_deadline ||
      "",
    route:
      task?.route ||
      task?.url ||
      task?.task_url ||
      "",
  };
}

/* =========================================================
   ASSIGNMENT NORMALIZATION
========================================================= */

function normalizeAssignment(assignment) {
  const status = String(
    assignment?.student_status ||
    assignment?.submission_status ||
    assignment?.status ||
    assignment?.progress_status ||
    ""
  ).toLowerCase();

  const submitted =
    Boolean(
      assignment?.submitted ||
      assignment?.is_submitted ||
      assignment?.submitted_at ||
      assignment?.submission_id
    ) ||
    [
      "submitted",
      "marked",
      "graded",
      "approved",
      "completed",
    ].includes(status);

  return {
    ...assignment,
    id: getIdentifier(assignment),
    title:
      assignment?.title ||
      assignment?.assignment_title ||
      assignment?.name ||
      "Untitled Assignment",
    description:
      assignment?.description ||
      assignment?.instructions ||
      assignment?.details ||
      "Open this assignment to view the instructions.",
    subject:
      assignment?.subject ||
      assignment?.subject_name ||
      "General",
    status,
    submitted,
    dueDate:
      assignment?.due_date ||
      assignment?.deadline ||
      assignment?.submission_deadline ||
      "",
    route:
      assignment?.route ||
      assignment?.url ||
      assignment?.assignment_url ||
      "",
  };
}

/* =========================================================
   CHALLENGE NORMALIZATION
========================================================= */

function normalizeChallenge(challenge) {
  const status = String(
    challenge?.student_status ||
    challenge?.participation_status ||
    challenge?.progress_status ||
    challenge?.status ||
    ""
  ).toLowerCase();

  const completed =
    Boolean(
      challenge?.completed ||
      challenge?.is_completed ||
      challenge?.completed_at
    ) ||
    ["completed", "passed", "successful"].includes(status);

  const joined =
    Boolean(
      challenge?.joined ||
      challenge?.is_joined ||
      challenge?.participation_id
    ) ||
    ["joined", "in_progress", "in-progress", "started"].includes(status);

  return {
    ...challenge,
    id: getIdentifier(challenge),
    title:
      challenge?.title ||
      challenge?.name ||
      challenge?.challenge_title ||
      "Untitled Challenge",
    description:
      challenge?.description ||
      challenge?.instructions ||
      challenge?.details ||
      "Complete this challenge to demonstrate your knowledge.",
    subject:
      challenge?.subject ||
      challenge?.subject_name ||
      "General",
    topic:
      challenge?.topic ||
      challenge?.category ||
      "",
    status,
    completed,
    joined,
    available: !completed && !joined,
    progress: Number(
      challenge?.progress ??
      challenge?.progress_percentage ??
      0
    ),
    deadline:
      challenge?.deadline ||
      challenge?.end_date ||
      challenge?.due_date ||
      "",
  };
}

/* =========================================================
   CERTIFICATE NORMALIZATION
========================================================= */

function normalizeCertificate(certificate) {
  return {
    ...certificate,
    id: getIdentifier(certificate),
    title:
      certificate?.title ||
      certificate?.certificate_title ||
      certificate?.challenge_title ||
      certificate?.name ||
      "Certificate of Achievement",
    recipient:
      certificate?.student_name ||
      certificate?.recipient_name ||
      certificate?.recipient ||
      getStudentName(),
    certificateNumber:
      certificate?.certificate_number ||
      certificate?.certificate_no ||
      certificate?.serial_number ||
      certificate?.reference ||
      "",
    issuedAt:
      certificate?.issued_at ||
      certificate?.issue_date ||
      certificate?.created_at ||
      "",
    issuer:
      certificate?.issuer_name ||
      certificate?.issued_by_name ||
      "Scholiqen Academy",
    challengeTitle:
      certificate?.challenge_title ||
      certificate?.challenge?.title ||
      "",
    verificationCode:
      certificate?.verification_code ||
      certificate?.verification_reference ||
      certificate?.certificate_number ||
      "",
  };
}

/* =========================================================
   NAVIGATION HELPER
========================================================= */

function openRecord(navigate, item, fallback) {
  if (!item) return;

  const destination =
    item.route ||
    item.url ||
    item.task_url ||
    item.assignment_url ||
    item.challenge_url;

  if (
    typeof destination === "string" &&
    destination.startsWith("http")
  ) {
    window.open(destination, "_blank", "noopener,noreferrer");
    return;
  }

  if (destination) {
    navigate(destination);
    return;
  }

  if (item.id) {
    navigate(`${fallback}/${encodeURIComponent(item.id)}`);
    return;
  }

  navigate(fallback);
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentAchievements() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("overview");

  const [activity, setActivity] = useState({});
  const [challenges, setChallenges] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [cbtAttempts, setCbtAttempts] = useState([]);
  const [certificates, setCertificates] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [downloadingId, setDownloadingId] = useState("");

  const [search, setSearch] = useState("");
  const [recordFilter, setRecordFilter] = useState("all");

  /* -------------------------------------------------------
     LOAD STUDENT DATA
  ------------------------------------------------------- */

  const loadAchievements = useCallback(
    async (showLoader = false) => {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError("");

      const requests = await Promise.allSettled([
        apiRequest(API_ROUTES.activity),
        apiRequest(API_ROUTES.challenges),
        apiRequest(API_ROUTES.tasks),
        apiRequest(API_ROUTES.assignments),
        apiRequest(API_ROUTES.cbtAttempts),
        apiRequest(API_ROUTES.certificates),
      ]);

      const [
        activityResult,
        challengeResult,
        taskResult,
        assignmentResult,
        cbtResult,
        certificateResult,
      ] = requests;

      if (activityResult.status === "fulfilled") {
        setActivity(
          extractActivity(activityResult.value.data)
        );
      } else {
        setActivity({});
      }

      if (challengeResult.status === "fulfilled") {
        setChallenges(
          extractArray(challengeResult.value.data, [
            "challenges",
            "items",
          ]).map(normalizeChallenge)
        );
      } else {
        setChallenges([]);
      }

      if (taskResult.status === "fulfilled") {
        setTasks(
          extractArray(taskResult.value.data, [
            "tasks",
            "items",
          ]).map(normalizeTask)
        );
      } else {
        setTasks([]);
      }

      if (assignmentResult.status === "fulfilled") {
        setAssignments(
          extractArray(assignmentResult.value.data, [
            "assignments",
            "items",
          ]).map(normalizeAssignment)
        );
      } else {
        setAssignments([]);
      }

      if (cbtResult.status === "fulfilled") {
        setCbtAttempts(
          extractArray(cbtResult.value.data, [
            "attempts",
            "results",
            "practices",
            "history",
            "items",
          ]).map(normalizeCBTAttempt)
        );
      } else {
        setCbtAttempts([]);
      }

      if (certificateResult.status === "fulfilled") {
        setCertificates(
          extractArray(certificateResult.value.data, [
            "certificates",
            "items",
          ]).map(normalizeCertificate)
        );
      } else {
        setCertificates([]);
      }

      const failures = requests.filter(
        (result) => result.status === "rejected"
      );

      if (failures.length === requests.length) {
        setError(
          "We could not load your achievements. Please check your connection and try again."
        );
      } else if (failures.length > 0) {
        setError(
          "Some information could not be loaded. Check your connection or refresh to try again."
        );
      }

      setLastUpdated(new Date());
      setLoading(false);
      setRefreshing(false);
    },
    []
  );

  useEffect(() => {
    loadAchievements(true);

    const interval = setInterval(() => {
      loadAchievements(false);
    }, REFRESH_INTERVAL);

    return () => clearInterval(interval);
  }, [loadAchievements]);

  /* -------------------------------------------------------
     CALCULATED DATA
  ------------------------------------------------------- */

  const activeSeconds = getActiveSeconds(activity);
  const visits = getActivityVisits(activity);
  const streak = getActivityStreak(activity);

  const completedCBTAttempts = useMemo(
    () =>
      cbtAttempts.filter((attempt) => {
        const status = String(
          attempt.status || attempt.attempt_status || ""
        ).toLowerCase();

        return (
          Boolean(attempt.completedAt) ||
          Boolean(attempt.submitted_at) ||
          Boolean(attempt.completed) ||
          Boolean(attempt.is_completed) ||
          ["completed", "submitted", "marked"].includes(status)
        );
      }),
    [cbtAttempts]
  );

  const milestones = useMemo(
    () => buildMilestones(cbtAttempts),
    [cbtAttempts]
  );

  const earnedMilestones = milestones.filter(
    (milestone) => milestone.earned
  ).length;

  const bestCBTScore = completedCBTAttempts.length
    ? Math.max(
        ...completedCBTAttempts.map(
          (attempt) => attempt.percentage
        )
      )
    : 0;

  const averageCBTScore = completedCBTAttempts.length
    ? Math.round(
        completedCBTAttempts.reduce(
          (sum, attempt) => sum + attempt.percentage,
          0
        ) / completedCBTAttempts.length
      )
    : 0;

  const availableChallenges = challenges.filter(
    (item) => item.available
  );

  const joinedChallenges = challenges.filter(
    (item) => item.joined && !item.completed
  );

  const completedChallenges = challenges.filter(
    (item) => item.completed
  );

  const pendingTasks = tasks.filter(
    (task) => !task.completed
  );

  const completedTasks = tasks.filter(
    (task) => task.completed
  );

  const pendingAssignments = assignments.filter(
    (assignment) => !assignment.submitted
  );

  const submittedAssignments = assignments.filter(
    (assignment) => assignment.submitted
  );

  /* -------------------------------------------------------
     FILTERING
  ------------------------------------------------------- */

  const filteredChallenges = useMemo(() => {
    const query = search.trim().toLowerCase();

    return challenges.filter((challenge) => {
      const matchesSearch =
        !query ||
        challenge.title.toLowerCase().includes(query) ||
        challenge.subject.toLowerCase().includes(query) ||
        challenge.description.toLowerCase().includes(query) ||
        challenge.topic.toLowerCase().includes(query);

      let matchesFilter = true;

      if (recordFilter === "available") {
        matchesFilter = challenge.available;
      } else if (recordFilter === "joined") {
        matchesFilter = challenge.joined && !challenge.completed;
      } else if (recordFilter === "completed") {
        matchesFilter = challenge.completed;
      }

      return matchesSearch && matchesFilter;
    });
  }, [challenges, search, recordFilter]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.subject.toLowerCase().includes(query) ||
        task.description.toLowerCase().includes(query);

      const matchesFilter =
        recordFilter === "all" ||
        (recordFilter === "pending" && !task.completed) ||
        (recordFilter === "completed" && task.completed);

      return matchesSearch && matchesFilter;
    });
  }, [tasks, search, recordFilter]);

  const filteredAssignments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const matchesSearch =
        !query ||
        assignment.title.toLowerCase().includes(query) ||
        assignment.subject.toLowerCase().includes(query) ||
        assignment.description.toLowerCase().includes(query);

      const matchesFilter =
        recordFilter === "all" ||
        (recordFilter === "pending" && !assignment.submitted) ||
        (recordFilter === "completed" && assignment.submitted);

      return matchesSearch && matchesFilter;
    });
  }, [assignments, search, recordFilter]);

  /* -------------------------------------------------------
     OPEN TASK / ASSIGNMENT / CHALLENGE
  ------------------------------------------------------- */

  const openChallenge = (challenge) => {
    openRecord(
      navigate,
      challenge,
      "/academy/student/challenges"
    );
  };

  const openTask = (task) => {
    openRecord(
      navigate,
      task,
      "/academy/student/tasks"
    );
  };

  const openAssignment = (assignment) => {
    openRecord(
      navigate,
      assignment,
      "/academy/student/assignments"
    );
  };

  /* -------------------------------------------------------
     DOWNLOAD OFFICIAL CERTIFICATE
  ------------------------------------------------------- */

  const downloadCertificate = async (certificate) => {
    if (!certificate?.id || downloadingId) return;

    setDownloadingId(certificate.id);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE}/student/certificates/${encodeURIComponent(
          certificate.id
        )}/download`,
        {
          method: "GET",
          headers: buildHeaders(),
        }
      );

      if (!response.ok) {
        let message = "Unable to download this certificate.";

        try {
          const data = await response.json();
          message = data.message || data.error || message;
        } catch {
          // Keep default message.
        }

        throw new Error(message);
      }

      const blob = await response.blob();

      const contentDisposition =
        response.headers.get("content-disposition") || "";

      const filenameMatch = contentDisposition.match(
        /filename="?([^"]+)"?/i
      );

      const filename =
        filenameMatch?.[1] ||
        `Scholiqen-Certificate-${certificate.certificateNumber || certificate.id}.pdf`;

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = filename;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDownloadingId("");
    }
  };

  /* -------------------------------------------------------
     RENDER
  ------------------------------------------------------- */

  if (loading) {
    return (
      <div className="min-h-screen bg-[#edf3fa] flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-lg flex items-center justify-center mx-auto mb-4">
            <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
          </div>

          <h2 className="text-lg font-bold text-slate-800">
            Loading your achievements
          </h2>

          <p className="text-sm text-slate-500 mt-1">
            Preparing your learning journey...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#edf3fa] text-slate-800">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-7">

        {/* HEADER */}

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-7">
          <div>
            <div className="flex items-center gap-2 text-blue-700 text-xs font-bold uppercase tracking-[0.16em] mb-2">
              <Sparkles size={15} />
              Student development
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#122b4c]">
              Achievements & Certificates
            </h1>

            <p className="text-slate-500 mt-2 text-sm sm:text-base">
              Track your study time, CBT performance, tasks, assignments and achievements.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadAchievements(false)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-sm shadow-sm hover:bg-slate-50 transition disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* HERO */}

        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#10294b] via-[#173d70] to-[#1764a9] p-6 sm:p-8 lg:p-10 mb-7 shadow-xl">
          <div className="absolute -right-16 -top-24 w-72 h-72 rounded-full border-[35px] border-white/5" />
          <div className="absolute right-28 -bottom-32 w-72 h-72 rounded-full border-[35px] border-white/5" />

          <div className="relative z-10 grid lg:grid-cols-[1.4fr_0.8fr] gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-blue-100 text-xs font-bold mb-5">
                <Trophy size={14} />
                YOUR LEARNING JOURNEY
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight max-w-2xl">
                Every practice session brings you closer to excellence.
              </h2>

              <p className="text-blue-100/80 text-sm sm:text-base mt-4 max-w-xl leading-7">
                Build your knowledge through CBT practice, complete your tasks and assignments, participate in challenges and earn recognition for your achievements.
              </p>

              <div className="flex flex-wrap gap-3 mt-7">
                <button
                  type="button"
                  onClick={() => setActiveTab("cbt")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#15365f] font-bold text-sm hover:bg-blue-50 transition shadow-lg"
                >
                  View CBT performance
                  <ArrowUpRight size={17} />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("certificates")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-sm hover:bg-white/15 transition"
                >
                  <FileBadge size={17} />
                  My certificates
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <BannerStat
                icon={Target}
                label="CBT practices"
                value={completedCBTAttempts.length}
              />

              <BannerStat
                icon={Star}
                label="Best CBT score"
                value={`${bestCBTScore}%`}
              />

              <BannerStat
                icon={Award}
                label="Certificates issued"
                value={certificates.length}
              />

              <BannerStat
                icon={Flame}
                label="Study streak"
                value={`${streak} days`}
              />
            </div>
          </div>
        </div>

        {/* QUICK METRICS */}

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
          <MetricCard
            icon={Clock3}
            label="Active study time"
            value={formatDuration(activeSeconds)}
            detail="Recorded time spent studying"
            color="violet"
          />

          <MetricCard
            icon={ClipboardCheck}
            label="CBT practices"
            value={formatNumber(completedCBTAttempts.length)}
            detail="Completed practice attempts"
            color="blue"
          />

          <MetricCard
            icon={Target}
            label="Average CBT score"
            value={`${averageCBTScore}%`}
            detail="Across completed practices"
            color="cyan"
          />

          <MetricCard
            icon={Medal}
            label="CBT milestones"
            value={`${earnedMilestones}/${milestones.length}`}
            detail="Performance milestones achieved"
            color="amber"
          />
        </div>

        {/* TABS */}

        <div className="bg-white border border-slate-200 rounded-2xl p-2 flex flex-wrap gap-2 mb-6 shadow-sm">
          <TabButton
            active={activeTab === "overview"}
            onClick={() => setActiveTab("overview")}
            icon={Target}
          >
            Overview
          </TabButton>

          <TabButton
            active={activeTab === "cbt"}
            onClick={() => setActiveTab("cbt")}
            icon={ClipboardCheck}
            count={completedCBTAttempts.length}
          >
            CBT Practice
          </TabButton>

          <TabButton
            active={activeTab === "tasks"}
            onClick={() => {
              setActiveTab("tasks");
              setRecordFilter("all");
            }}
            icon={ListChecks}
            count={tasks.length}
          >
            Tasks
          </TabButton>

          <TabButton
            active={activeTab === "assignments"}
            onClick={() => {
              setActiveTab("assignments");
              setRecordFilter("all");
            }}
            icon={FileText}
            count={assignments.length}
          >
            Assignments
          </TabButton>

          <TabButton
            active={activeTab === "challenges"}
            onClick={() => {
              setActiveTab("challenges");
              setRecordFilter("all");
            }}
            icon={Trophy}
            count={challenges.length}
          >
            Challenges
          </TabButton>

          <TabButton
            active={activeTab === "certificates"}
            onClick={() => setActiveTab("certificates")}
            icon={FileBadge}
            count={certificates.length}
          >
            My Certificates
          </TabButton>

          <TabButton
            active={activeTab === "milestones"}
            onClick={() => setActiveTab("milestones")}
            icon={Medal}
          >
            Milestones
          </TabButton>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-6"
            >
              <OverviewSection
                challenges={challenges}
                tasks={tasks}
                assignments={assignments}
                certificates={certificates}
                activeSeconds={activeSeconds}
                visits={visits}
                averageCBTScore={averageCBTScore}
                bestCBTScore={bestCBTScore}
                completedCBTAttempts={completedCBTAttempts}
                onChallenges={() => setActiveTab("challenges")}
                onTasks={() => setActiveTab("tasks")}
                onAssignments={() => setActiveTab("assignments")}
                onCBT={() => setActiveTab("cbt")}
                onCertificates={() => setActiveTab("certificates")}
                onOpenChallenge={openChallenge}
                onOpenTask={openTask}
                onOpenAssignment={openAssignment}
                onDownload={downloadCertificate}
                downloadingId={downloadingId}
              />
            </motion.div>
          )}

          {activeTab === "cbt" && (
            <motion.div
              key="cbt"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <CBTSection
                attempts={completedCBTAttempts}
                averageScore={averageCBTScore}
                bestScore={bestCBTScore}
                onPractice={() =>
                  navigate("/academy/student/cbt")
                }
              />
            </motion.div>
          )}

          {activeTab === "tasks" && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <RecordsSection
                title="My Tasks"
                description="View tasks assigned to you and keep track of your submissions."
                icon={ListChecks}
                records={filteredTasks}
                total={tasks.length}
                search={search}
                setSearch={setSearch}
                filter={recordFilter}
                setFilter={setRecordFilter}
                type="task"
                onOpen={openTask}
                emptyTitle="No tasks available"
                emptyDescription="Tasks assigned to you will appear here."
              />
            </motion.div>
          )}

          {activeTab === "assignments" && (
            <motion.div
              key="assignments"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <RecordsSection
                title="My Assignments"
                description="Keep track of assignments, deadlines and submitted work."
                icon={FileText}
                records={filteredAssignments}
                total={assignments.length}
                search={search}
                setSearch={setSearch}
                filter={recordFilter}
                setFilter={setRecordFilter}
                type="assignment"
                onOpen={openAssignment}
                emptyTitle="No assignments available"
                emptyDescription="Assignments assigned to you will appear here."
              />
            </motion.div>
          )}

          {activeTab === "challenges" && (
            <motion.div
              key="challenges"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <ChallengesSection
                challenges={filteredChallenges}
                total={challenges.length}
                search={search}
                setSearch={setSearch}
                challengeFilter={recordFilter}
                setChallengeFilter={setRecordFilter}
                onOpen={openChallenge}
              />
            </motion.div>
          )}

          {activeTab === "certificates" && (
            <motion.div
              key="certificates"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <CertificatesSection
                certificates={certificates}
                onPreview={setSelectedCertificate}
                onDownload={downloadCertificate}
                downloadingId={downloadingId}
              />
            </motion.div>
          )}

          {activeTab === "milestones" && (
            <motion.div
              key="milestones"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <MilestonesSection milestones={milestones} />
            </motion.div>
          )}
        </AnimatePresence>

        {lastUpdated && (
          <p className="text-center text-xs text-slate-400 mt-8">
            Last updated {lastUpdated.toLocaleTimeString()}
          </p>
        )}
      </div>

      {/* CERTIFICATE PREVIEW */}

      <AnimatePresence>
        {selectedCertificate && (
          <CertificatePreview
            certificate={selectedCertificate}
            onClose={() => setSelectedCertificate(null)}
            onDownload={() =>
              downloadCertificate(selectedCertificate)
            }
            downloading={
              downloadingId === selectedCertificate.id
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* =========================================================
   HERO STAT
========================================================= */

function BannerStat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-white/10 border border-white/15 p-4 backdrop-blur-sm">
      <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white mb-3">
        <Icon size={18} />
      </div>

      <div className="text-2xl font-extrabold text-white">
        {value}
      </div>

      <div className="text-xs text-blue-100/80 mt-1">
        {label}
      </div>
    </div>
  );
}

/* =========================================================
   METRIC CARD
========================================================= */

function MetricCard({
  icon: Icon,
  label,
  value,
  detail,
  color = "blue",
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
    cyan: "bg-cyan-50 text-cyan-700",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {label}
          </p>

          <h3 className="text-xl sm:text-2xl font-extrabold text-[#18365b] mt-2">
            {value}
          </h3>

          <p className="text-xs text-slate-400 mt-1">
            {detail}
          </p>
        </div>

        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   TAB BUTTON
========================================================= */

function TabButton({
  active,
  onClick,
  icon: Icon,
  count,
  children,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
        active
          ? "bg-[#15365f] text-white shadow-md"
          : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      <Icon size={17} />
      {children}

      {count !== undefined && (
        <span
          className={`text-xs rounded-full min-w-5 h-5 px-1.5 flex items-center justify-center ${
            active
              ? "bg-white/20 text-white"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

/* =========================================================
   OVERVIEW
========================================================= */

function OverviewSection({
  challenges,
  tasks,
  assignments,
  certificates,
  activeSeconds,
  visits,
  averageCBTScore,
  bestCBTScore,
  completedCBTAttempts,
  onChallenges,
  onTasks,
  onAssignments,
  onCBT,
  onCertificates,
  onOpenChallenge,
  onOpenTask,
  onOpenAssignment,
  onDownload,
  downloadingId,
}) {
  const activeChallenges = challenges.filter(
    (challenge) =>
      challenge.joined && !challenge.completed
  );

  const recentChallenges = [
    ...activeChallenges,
    ...challenges.filter((challenge) => challenge.available),
  ].slice(0, 3);

  const pendingTasks = tasks.filter(
    (task) => !task.completed
  );

  const pendingAssignments = assignments.filter(
    (assignment) => !assignment.submitted
  );

  return (
    <div className="grid xl:grid-cols-[1.4fr_0.8fr] gap-6">
      <div className="space-y-6">

        {/* CBT PERFORMANCE */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#17365d]">
                CBT performance
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Your achievements are determined by your practice results.
              </p>
            </div>

            <button
              type="button"
              onClick={onCBT}
              className="text-sm font-bold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
            >
              View performance
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <SummaryNumber
              label="Practices"
              value={completedCBTAttempts.length}
              color="blue"
            />

            <SummaryNumber
              label="Average score"
              value={`${averageCBTScore}%`}
              color="violet"
            />

            <SummaryNumber
              label="Best score"
              value={`${bestCBTScore}%`}
              color="green"
            />
          </div>

          {completedCBTAttempts.length > 0 ? (
            <div className="mt-5 space-y-3">
              {completedCBTAttempts.slice(0, 3).map((attempt) => (
                <CBTAttemptRow
                  key={attempt.id || `${attempt.title}-${attempt.completedAt}`}
                  attempt={attempt}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={ClipboardCheck}
              title="No CBT practice records yet"
              description="Your CBT scores and performance milestones will appear here after you complete a practice."
            />
          )}
        </div>

        {/* LEARNING JOURNEY */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="mb-5">
            <h3 className="text-lg font-extrabold text-[#17365d]">
              Your learning journey
            </h3>

            <p className="text-sm text-slate-500 mt-1">
              Your recorded study activity and time spent learning.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <JourneyStat
              icon={Clock3}
              label="Active study time"
              value={formatDuration(activeSeconds)}
            />

            <JourneyStat
              icon={Users}
              label="Learning visits"
              value={formatNumber(visits)}
            />
          </div>

          <div className="mt-4 rounded-xl bg-blue-50 border border-blue-100 p-4">
            <div className="flex items-start gap-3">
              <Clock3 size={19} className="text-blue-700 mt-0.5" />

              <div>
                <p className="text-sm font-bold text-blue-900">
                  Your study time matters
                </p>

                <p className="text-xs text-blue-800/80 leading-6 mt-1">
                  This time should come from recorded active study sessions, not simply opening lessons or visiting pages.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* TASKS */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#17365d]">
                Tasks
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Tasks assigned to you.
              </p>
            </div>

            <button
              type="button"
              onClick={onTasks}
              className="text-sm font-bold text-blue-700 inline-flex items-center gap-1"
            >
              View all
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <SummaryNumber
              label="Pending"
              value={pendingTasks.length}
              color="violet"
            />

            <SummaryNumber
              label="Completed"
              value={tasks.length - pendingTasks.length}
              color="green"
            />
          </div>

          {tasks.length > 0 ? (
            <div className="space-y-3">
              {tasks.slice(0, 3).map((task) => (
                <RecordRow
                  key={task.id}
                  item={task}
                  type="task"
                  onClick={() => onOpenTask(task)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={ListChecks}
              title="No tasks available"
              description="Your assigned tasks will appear here."
            />
          )}
        </div>

        {/* ASSIGNMENTS */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#17365d]">
                Assignments
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Your assigned work and submissions.
              </p>
            </div>

            <button
              type="button"
              onClick={onAssignments}
              className="text-sm font-bold text-blue-700 inline-flex items-center gap-1"
            >
              View all
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <SummaryNumber
              label="Pending"
              value={pendingAssignments.length}
              color="violet"
            />

            <SummaryNumber
              label="Submitted"
              value={assignments.length - pendingAssignments.length}
              color="green"
            />
          </div>

          {assignments.length > 0 ? (
            <div className="space-y-3">
              {assignments.slice(0, 3).map((assignment) => (
                <RecordRow
                  key={assignment.id}
                  item={assignment}
                  type="assignment"
                  onClick={() => onOpenAssignment(assignment)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileText}
              title="No assignments available"
              description="Your assigned work will appear here."
            />
          )}
        </div>

        {/* CHALLENGES */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <div>
              <h3 className="text-lg font-extrabold text-[#17365d]">
                Challenge centre
              </h3>

              <p className="text-sm text-slate-500 mt-1">
                Challenges published for students.
              </p>
            </div>

            <button
              type="button"
              onClick={onChallenges}
              className="text-sm font-bold text-blue-700 inline-flex items-center gap-1"
            >
              View all
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            <SummaryNumber
              label="Available"
              value={challenges.filter((item) => item.available).length}
              color="blue"
            />

            <SummaryNumber
              label="In progress"
              value={activeChallenges.length}
              color="violet"
            />

            <SummaryNumber
              label="Completed"
              value={challenges.filter((item) => item.completed).length}
              color="green"
            />
          </div>

          {recentChallenges.length > 0 ? (
            <div className="space-y-3">
              {recentChallenges.map((challenge) => (
                <ChallengeRow
                  key={challenge.id}
                  challenge={challenge}
                  onClick={() => onOpenChallenge(challenge)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Trophy}
              title="No challenges yet"
              description="Published challenges will appear here."
            />
          )}
        </div>
      </div>

      {/* RIGHT COLUMN */}

      <div className="space-y-6">

        {/* CERTIFICATES */}

        <div className="bg-gradient-to-br from-[#122c4d] to-[#1b4b7d] rounded-2xl p-6 text-white shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center mb-5">
            <Award size={25} />
          </div>

          <p className="text-sm text-blue-100">
            Official certificates
          </p>

          <h3 className="text-4xl font-extrabold mt-2">
            {certificates.length}
          </h3>

          <p className="text-sm text-blue-100/80 mt-3 leading-6">
            Certificates issued to you by the Scholiqen Admin will be available here for viewing and downloading.
          </p>

          <button
            type="button"
            onClick={onCertificates}
            className="w-full mt-6 bg-white text-[#15365f] rounded-xl py-3 font-bold text-sm hover:bg-blue-50 transition flex items-center justify-center gap-2"
          >
            View my certificates
            <ArrowUpRight size={16} />
          </button>
        </div>

        {/* RECENT CERTIFICATES */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-extrabold text-[#17365d]">
              Recent certificates
            </h3>

            <button
              type="button"
              onClick={onCertificates}
              className="text-xs font-bold text-blue-700"
            >
              View all
            </button>
          </div>

          {certificates.length > 0 ? (
            <div className="space-y-3">
              {certificates.slice(0, 3).map((certificate) => (
                <div
                  key={certificate.id}
                  className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <FileBadge size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-800 truncate">
                      {certificate.title}
                    </p>

                    <p className="text-xs text-slate-400 mt-1">
                      {formatDate(certificate.issuedAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDownload(certificate)}
                    disabled={downloadingId === certificate.id}
                    title="Download certificate"
                    className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-blue-700 flex items-center justify-center hover:bg-blue-50 disabled:opacity-50"
                  >
                    {downloadingId === certificate.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Download size={16} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FileBadge}
              title="No certificates issued"
              description="Your certificates will appear here after the Admin issues them."
            />
          )}
        </div>

        {/* CERTIFICATE PROCESS */}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h3 className="font-extrabold text-[#17365d] mb-4">
            How certificates work
          </h3>

          <div className="space-y-4">
            <ProcessStep
              number="01"
              title="Participate"
              description="Complete the required learning activities and challenges."
            />

            <ProcessStep
              number="02"
              title="Meet the requirements"
              description="Meet the criteria set for the relevant achievement."
            />

            <ProcessStep
              number="03"
              title="Admin issues your certificate"
              description="The Admin reviews and issues your official certificate."
            />

            <ProcessStep
              number="04"
              title="Download your certificate"
              description="View and download your issued certificate from your account."
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   SUMMARY NUMBER
========================================================= */

function SummaryNumber({ label, value, color }) {
  const colors = {
    blue: "text-blue-700",
    violet: "text-violet-700",
    green: "text-emerald-700",
  };

  return (
    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
      <div className={`text-xl font-extrabold ${colors[color] || colors.blue}`}>
        {value}
      </div>

      <div className="text-xs text-slate-500 mt-1">
        {label}
      </div>
    </div>
  );
}

/* =========================================================
   RECORD ROW
========================================================= */

function RecordRow({ item, type, onClick }) {
  const completed =
    type === "task"
      ? item.completed
      : item.submitted;

  const Icon = type === "task" ? ListChecks : FileText;

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
    >
      <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
        <Icon size={20} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm text-slate-800 truncate">
          {item.title}
        </p>

        <p className="text-xs text-slate-500 mt-1">
          {item.subject}
          {item.dueDate
            ? ` · Due ${formatDate(item.dueDate)}`
            : ""}
        </p>
      </div>

      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
        completed
          ? "bg-emerald-50 text-emerald-700"
          : "bg-amber-50 text-amber-700"
      }`}>
        {completed
          ? type === "task" ? "Completed" : "Submitted"
          : "Pending"}
      </span>

      <ChevronRight size={17} className="text-slate-400 shrink-0" />
    </button>
  );
}

/* =========================================================
   JOURNEY STAT
========================================================= */

function JourneyStat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
      <div className="w-9 h-9 rounded-lg bg-white text-blue-700 flex items-center justify-center mb-3">
        <Icon size={18} />
      </div>

      <p className="text-lg font-extrabold text-[#17365d]">
        {value}
      </p>

      <p className="text-xs text-slate-500 mt-1">
        {label}
      </p>
    </div>
  );
}

/* =========================================================
   PROCESS STEP
========================================================= */

function ProcessStep({ number, title, description }) {
  return (
    <div className="flex gap-3">
      <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center text-xs font-extrabold shrink-0">
        {number}
      </div>

      <div>
        <h4 className="text-sm font-bold text-slate-800">
          {title}
        </h4>

        <p className="text-xs text-slate-500 leading-5 mt-1">
          {description}
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   CBT SECTION
========================================================= */

function CBTSection({
  attempts,
  averageScore,
  bestScore,
  onPractice,
}) {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-blue-700 text-xs font-extrabold uppercase tracking-wider mb-2">
              <Target size={16} />
              Practice performance
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#17365d]">
              Your CBT results
            </h2>

            <p className="text-sm text-slate-500 mt-2">
              Your personal milestones are calculated from your completed CBT practice scores.
            </p>
          </div>

          <button
            type="button"
            onClick={onPractice}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#15365f] text-white font-bold text-sm hover:bg-[#1d4779]"
          >
            <ClipboardCheck size={17} />
            Start practicing
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-6">
          <SummaryNumber
            label="Practices"
            value={attempts.length}
            color="blue"
          />

          <SummaryNumber
            label="Average"
            value={`${averageScore}%`}
            color="violet"
          />

          <SummaryNumber
            label="Best score"
            value={`${bestScore}%`}
            color="green"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <h3 className="text-lg font-extrabold text-[#17365d] mb-5">
          Practice history
        </h3>

        {attempts.length > 0 ? (
          <div className="space-y-3">
            {attempts.map((attempt) => (
              <CBTAttemptRow
                key={attempt.id || `${attempt.title}-${attempt.completedAt}`}
                attempt={attempt}
                expanded
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardCheck}
            title="No completed practices yet"
            description="After completing CBT practices, your results and milestones will be displayed here."
          />
        )}
      </div>
    </div>
  );
}

/* =========================================================
   CBT ATTEMPT ROW
========================================================= */

function CBTAttemptRow({ attempt, expanded = false }) {
  const passed = attempt.percentage >= 50;

  return (
    <div className="p-4 rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center gap-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
          passed
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}>
          <ClipboardCheck size={20} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm text-slate-800 truncate">
            {attempt.title}
          </p>

          <p className="text-xs text-slate-500 mt-1">
            {attempt.subject}
            {attempt.completedAt
              ? ` · ${formatDate(attempt.completedAt)}`
              : ""}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className={`text-lg font-extrabold ${
            passed ? "text-emerald-700" : "text-amber-700"
          }`}>
            {attempt.percentage}%
          </p>

          <p className="text-[10px] text-slate-400">
            {passed ? "Passed" : "Keep practicing"}
          </p>
        </div>
      </div>

      {expanded && (
        <div className="mt-4">
          <div className="flex justify-between text-xs mb-2">
            <span className="text-slate-500">
              Score
            </span>

            <span className="font-bold text-slate-700">
              {attempt.percentage}%
            </span>
          </div>

          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                passed ? "bg-emerald-500" : "bg-amber-500"
              }`}
              style={{
                width: `${Math.min(100, attempt.percentage)}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   TASKS AND ASSIGNMENTS SECTION
========================================================= */

function RecordsSection({
  title,
  description,
  icon: Icon,
  records,
  total,
  search,
  setSearch,
  filter,
  setFilter,
  type,
  onOpen,
  emptyTitle,
  emptyDescription,
}) {
  const isTask = type === "task";

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-blue-700 text-xs font-extrabold uppercase tracking-wider mb-2">
              <Icon size={16} />
              Student workspace
            </div>

            <h2 className="text-xl font-extrabold text-[#17365d]">
              {title}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              {description}
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <ClipboardList size={17} className="text-blue-600" />
            {total} {isTask ? "tasks" : "assignments"}
          </div>
        </div>

        <div className="grid md:grid-cols-[1fr_auto] gap-3 mt-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${isTask ? "tasks" : "assignments"}...`}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="completed">
              {isTask ? "Completed" : "Submitted"}
            </option>
          </select>
        </div>
      </div>

      {records.length > 0 ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {records.map((item) => (
            <RecordCard
              key={item.id}
              item={item}
              type={type}
              onOpen={() => onOpen(item)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm">
          <EmptyState
            icon={Icon}
            title={
              total === 0
                ? emptyTitle
                : "No matching records"
            }
            description={
              total === 0
                ? emptyDescription
                : "Try another search term or change the selected filter."
            }
          />
        </div>
      )}
    </div>
  );
}

/* =========================================================
   RECORD CARD
========================================================= */

function RecordCard({ item, type, onOpen }) {
  const isTask = type === "task";

  const completed = isTask
    ? item.completed
    : item.submitted;

  const Icon = isTask ? ListChecks : FileText;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition"
    >
      <div className="h-1.5 bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-500" />

      <div className="p-5">
        <div className="flex justify-between items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
            <Icon size={23} />
          </div>

          <span className={`text-[10px] font-extrabold uppercase tracking-wide rounded-full px-3 py-1.5 ${
            completed
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}>
            {completed
              ? isTask ? "Completed" : "Submitted"
              : "Pending"}
          </span>
        </div>

        <h3 className="text-lg font-extrabold text-[#17365d] mt-5">
          {item.title}
        </h3>

        <p className="text-xs text-slate-500 mt-2 leading-6 line-clamp-3">
          {item.description}
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          <span className="rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1.5 text-xs font-semibold">
            {item.subject}
          </span>
        </div>

        {item.dueDate && (
          <div className="flex items-center gap-2 text-xs text-slate-500 mt-4">
            <CalendarDays size={14} />
            Due: {formatDate(item.dueDate)}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onOpen}
            className="w-full rounded-xl py-3 bg-[#15365f] text-white font-bold text-sm hover:bg-[#1d4779] transition flex items-center justify-center gap-2"
          >
            {completed
              ? "View details"
              : isTask
                ? "Open task"
                : "Open assignment"}

            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   CHALLENGES SECTION
========================================================= */

function ChallengesSection({
  challenges,
  total,
  search,
  setSearch,
  challengeFilter,
  setChallengeFilter,
  onOpen,
}) {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#17365d]">
              Available challenges
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Take part in challenges published for students.
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <Target size={17} className="text-blue-600" />
            {total} challenge{total === 1 ? "" : "s"} published
          </div>
        </div>

        <div className="grid md:grid-cols-[1fr_auto] gap-3 mt-5">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by challenge, subject or topic..."
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
            />
          </div>

          <select
            value={challengeFilter}
            onChange={(event) =>
              setChallengeFilter(event.target.value)
            }
            className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="all">All challenges</option>
            <option value="available">Available</option>
            <option value="joined">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {challenges.length > 0 ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {challenges.map((challenge) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              onOpen={() => onOpen(challenge)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 shadow-sm">
          <EmptyState
            icon={Trophy}
            title={
              total === 0
                ? "No challenges published yet"
                : "No matching challenges"
            }
            description={
              total === 0
                ? "Published challenges will appear here."
                : "Try another search term or change the selected filter."
            }
          />
        </div>
      )}

      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 flex items-start gap-3">
        <ShieldCheck size={21} className="text-blue-700 shrink-0 mt-0.5" />

        <div>
          <h3 className="font-bold text-sm text-blue-900">
            Admin-managed certificates
          </h3>

          <p className="text-xs text-blue-800/80 leading-6 mt-1">
            Completing a challenge does not automatically create an official certificate. The Admin reviews and issues certificates, which then become available in My Certificates.
          </p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   CHALLENGE CARD
========================================================= */

function ChallengeCard({ challenge, onOpen }) {
  const Icon = challenge.completed
    ? CheckCircle2
    : challenge.joined
      ? Zap
      : Trophy;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition"
    >
      <div className="h-1.5 bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-500" />

      <div className="p-5">
        <div className="flex justify-between items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
            <Icon size={23} />
          </div>

          <span className={`text-[10px] font-extrabold uppercase tracking-wide rounded-full px-3 py-1.5 ${
            challenge.completed
              ? "bg-emerald-50 text-emerald-700"
              : challenge.joined
                ? "bg-violet-50 text-violet-700"
                : "bg-blue-50 text-blue-700"
          }`}>
            {challenge.completed
              ? "Completed"
              : challenge.joined
                ? "In progress"
                : "Available"}
          </span>
        </div>

        <h3 className="text-lg font-extrabold text-[#17365d] mt-5">
          {challenge.title}
        </h3>

        <p className="text-xs text-slate-500 mt-2 leading-6 line-clamp-3">
          {challenge.description}
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          <span className="rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1.5 text-xs font-semibold">
            {challenge.subject}
          </span>

          {challenge.topic && (
            <span className="rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1.5 text-xs font-semibold">
              {challenge.topic}
            </span>
          )}
        </div>

        {challenge.deadline && (
          <div className="flex items-center gap-2 text-xs text-slate-500 mt-4">
            <CalendarDays size={14} />
            Deadline: {formatDate(challenge.deadline)}
          </div>
        )}

        {challenge.joined && !challenge.completed && (
          <div className="mt-4">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-500 font-semibold">
                Your progress
              </span>

              <span className="font-extrabold text-blue-700">
                {Math.min(100, challenge.progress)}%
              </span>
            </div>

            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{
                  width: `${Math.min(100, challenge.progress)}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onOpen}
            className="w-full rounded-xl py-3 bg-[#15365f] text-white font-bold text-sm hover:bg-[#1d4779] transition flex items-center justify-center gap-2"
          >
            {challenge.completed
              ? "View challenge"
              : challenge.joined
                ? "Continue challenge"
                : "Open challenge"}

            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   CHALLENGE ROW
========================================================= */

function ChallengeRow({ challenge, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition"
    >
      <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
        <Trophy size={20} />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm text-slate-800 truncate">
          {challenge.title}
        </p>

        <p className="text-xs text-slate-500 mt-1">
          {challenge.subject}
          {challenge.topic ? ` · ${challenge.topic}` : ""}
        </p>
      </div>

      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
        challenge.completed
          ? "bg-emerald-50 text-emerald-700"
          : challenge.joined
            ? "bg-violet-50 text-violet-700"
            : "bg-blue-50 text-blue-700"
      }`}>
        {challenge.completed
          ? "Completed"
          : challenge.joined
            ? "In progress"
            : "Available"}
      </span>

      <ChevronRight size={17} className="text-slate-400 shrink-0" />
    </button>
  );
}

/* =========================================================
   CERTIFICATES SECTION
========================================================= */

function CertificatesSection({
  certificates,
  onPreview,
  onDownload,
  downloadingId,
}) {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-600 text-xs font-extrabold uppercase tracking-wider mb-2">
              <Award size={16} />
              Official recognition
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#17365d]">
              My Certificates
            </h2>

            <p className="text-sm text-slate-500 mt-2 max-w-2xl">
              Your official certificates issued by the Scholiqen Admin are stored here. You can preview and download each certificate.
            </p>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-100 px-5 py-4 min-w-[130px]">
            <div className="text-3xl font-extrabold text-amber-700">
              {certificates.length}
            </div>

            <div className="text-xs font-semibold text-amber-700 mt-1">
              Certificates issued
            </div>
          </div>
        </div>
      </div>

      {certificates.length > 0 ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {certificates.map((certificate) => (
            <CertificateCard
              key={certificate.id}
              certificate={certificate}
              onPreview={() => onPreview(certificate)}
              onDownload={() => onDownload(certificate)}
              downloading={downloadingId === certificate.id}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 shadow-sm">
          <div className="max-w-md mx-auto text-center">
            <div className="w-20 h-20 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-5">
              <FileBadge size={38} />
            </div>

            <h3 className="text-xl font-extrabold text-[#17365d]">
              Your certificates will appear here
            </h3>

            <p className="text-sm text-slate-500 leading-7 mt-3">
              Once the Admin issues a certificate to you, it will be added to this section.
            </p>

            <div className="inline-flex items-center gap-2 rounded-xl bg-blue-50 text-blue-800 px-4 py-3 text-xs font-bold mt-6">
              <Lock size={15} />
              Certificates are issued by the Admin
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   CERTIFICATE CARD
========================================================= */

function CertificateCard({
  certificate,
  onPreview,
  onDownload,
  downloading,
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-lg transition"
    >
      <div className="relative p-5 bg-gradient-to-br from-[#fdf9ed] via-[#fffdf7] to-[#f2e8c8] border-b border-amber-100">
        <div className="absolute inset-3 border border-amber-400/30 rounded-xl pointer-events-none" />

        <div className="relative text-center py-4">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-3">
            <Award size={25} />
          </div>

          <p className="text-[9px] font-extrabold uppercase tracking-[0.25em] text-amber-800">
            Scholiqen Academy
          </p>

          <h3 className="font-serif text-xl font-bold text-[#76551b] mt-3">
            Certificate
          </h3>

          <p className="text-[10px] text-amber-800/70 mt-1">
            OF ACHIEVEMENT
          </p>

          <div className="w-16 h-px bg-amber-500/50 mx-auto my-4" />

          <p className="text-xs text-amber-900/70">
            Awarded to
          </p>

          <p className="font-serif font-bold text-lg text-[#654b1b] mt-1">
            {certificate.recipient}
          </p>

          <p className="text-[10px] text-amber-800/70 mt-3">
            {certificate.title}
          </p>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold mb-4">
          <ShieldCheck size={16} />
          Officially issued
        </div>

        <h4 className="font-extrabold text-[#17365d]">
          {certificate.title}
        </h4>

        {certificate.challengeTitle && (
          <p className="text-xs text-slate-500 mt-1">
            {certificate.challengeTitle}
          </p>
        )}

        <div className="flex items-center justify-between gap-3 mt-4 text-xs text-slate-500">
          <span>Issue date</span>

          <span className="font-semibold text-slate-700">
            {formatDate(certificate.issuedAt)}
          </span>
        </div>

        {certificate.certificateNumber && (
          <div className="flex items-center justify-between gap-3 mt-2 text-xs text-slate-500">
            <span>Certificate No.</span>

            <span className="font-semibold text-slate-700 truncate">
              {certificate.certificateNumber}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 mt-5">
          <button
            type="button"
            onClick={onPreview}
            className="rounded-xl py-3 bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition flex items-center justify-center gap-2"
          >
            <Eye size={15} />
            Preview
          </button>

          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="rounded-xl py-3 bg-[#15365f] text-white font-bold text-xs hover:bg-[#1d4779] transition flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Download size={15} />
            )}

            {downloading ? "Preparing" : "Download"}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   CERTIFICATE PREVIEW MODAL
========================================================= */

function CertificatePreview({
  certificate,
  onClose,
  onDownload,
  downloading,
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-[#08172b]/70 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 p-5 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-[#17365d]">
              Certificate preview
            </h3>

            <p className="text-xs text-slate-500 mt-1">
              Official certificate details
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center"
          >
            <X size={19} />
          </button>
        </div>

        <div className="p-5 sm:p-8 bg-slate-50">
          <div className="relative bg-[#fffdf7] border-[8px] border-double border-[#c4a35a] p-7 sm:p-12 text-center shadow-sm">
            <div className="absolute inset-3 border border-[#c4a35a]/40 pointer-events-none" />

            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-[#f4e8c7] text-[#9b742c] flex items-center justify-center mx-auto">
                <Award size={34} />
              </div>

              <p className="text-xs font-extrabold tracking-[0.3em] text-[#8a692b] mt-6 uppercase">
                Scholiqen Academy
              </p>

              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#76551b] mt-5">
                Certificate
              </h2>

              <p className="text-xs tracking-[0.25em] text-[#9b7b3d] mt-2">
                OF ACHIEVEMENT
              </p>

              <p className="text-sm text-slate-500 mt-8">
                This certificate is proudly presented to
              </p>

              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#17365d] mt-3">
                {certificate.recipient}
              </h3>

              <div className="w-32 h-px bg-[#c4a35a] mx-auto mt-4" />

              <p className="text-sm text-slate-600 mt-7">
                In recognition of achievement in
              </p>

              <h4 className="text-lg font-bold text-[#76551b] mt-2">
                {certificate.title}
              </h4>

              {certificate.challengeTitle && (
                <p className="text-sm text-slate-500 mt-2">
                  {certificate.challengeTitle}
                </p>
              )}

              <div className="grid sm:grid-cols-2 gap-6 mt-12 text-sm">
                <div>
                  <div className="w-full border-t border-[#c4a35a] mb-2" />
                  <p className="font-bold text-[#76551b]">
                    {certificate.issuer}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Issued by
                  </p>
                </div>

                <div>
                  <div className="w-full border-t border-[#c4a35a] mb-2" />
                  <p className="font-bold text-[#76551b]">
                    {formatDate(certificate.issuedAt)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Date issued
                  </p>
                </div>
              </div>

              {certificate.certificateNumber && (
                <p className="text-[10px] text-slate-400 mt-8">
                  Certificate No: {certificate.certificateNumber}
                </p>
              )}

              {certificate.verificationCode && (
                <p className="text-[10px] text-slate-400 mt-1">
                  Verification: {certificate.verificationCode}
                </p>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 text-center mt-4">
            This is a preview of your certificate record. Download the official PDF for the issued certificate document.
          </p>
        </div>

        <div className="p-5 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200"
          >
            Close
          </button>

          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className="px-5 py-3 rounded-xl bg-[#15365f] text-white font-bold text-sm hover:bg-[#1d4779] flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Download size={17} />
            )}

            Download official certificate
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* =========================================================
   MILESTONES SECTION
========================================================= */

function MilestonesSection({ milestones }) {
  const earned = milestones.filter(
    (milestone) => milestone.earned
  ).length;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[#17365d]">
              CBT achievement milestones
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Milestones are earned through your actual CBT practice results.
            </p>
          </div>

          <div className="rounded-xl bg-violet-50 px-5 py-3">
            <p className="text-2xl font-extrabold text-violet-700">
              {earned}/{milestones.length}
            </p>

            <p className="text-xs font-semibold text-violet-600">
              Milestones achieved
            </p>
          </div>
        </div>

        <div className="mt-5 h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
            style={{
              width: `${
                milestones.length
                  ? (earned / milestones.length) * 100
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {milestones.map((milestone) => (
          <MilestoneCard
            key={milestone.id}
            milestone={milestone}
          />
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5 flex items-start gap-3">
        <ShieldCheck
          size={20}
          className="text-blue-700 shrink-0 mt-0.5"
        />

        <div>
          <h3 className="text-sm font-bold text-blue-900">
            How your milestones are earned
          </h3>

          <p className="text-xs text-blue-800/80 leading-6 mt-1">
            Your milestones are calculated from completed CBT practices and their recorded scores. They are personal achievements, not official certificates. Official certificates are separately issued by the Admin.
          </p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   MILESTONE CARD
========================================================= */

function MilestoneCard({ milestone }) {
  const Icon = milestone.icon;

  return (
    <div className={`bg-white border rounded-2xl p-5 shadow-sm transition ${
      milestone.earned
        ? "border-emerald-200"
        : "border-slate-200"
    }`}>
      <div className="flex items-start justify-between gap-3">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
          milestone.earned
            ? "bg-emerald-50 text-emerald-700"
            : "bg-slate-100 text-slate-500"
        }`}>
          <Icon size={22} />
        </div>

        {milestone.earned ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-1 text-[10px] font-extrabold">
            <CheckCircle2 size={12} />
            Achieved
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-500 px-2.5 py-1 text-[10px] font-extrabold">
            <Lock size={11} />
            In progress
          </span>
        )}
      </div>

      <h3 className="font-extrabold text-[#17365d] mt-5">
        {milestone.title}
      </h3>

      <p className="text-xs text-slate-500 mt-2 leading-5">
        {milestone.description}
      </p>

      <div className="mt-5">
        <div className="flex justify-between text-xs mb-2">
          <span className="text-slate-500">
            Progress
          </span>

          <span className="font-extrabold text-slate-700">
            {Math.min(
              milestone.progress,
              milestone.target
            )} / {milestone.target}
          </span>
        </div>

        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              milestone.earned
                ? "bg-emerald-500"
                : "bg-blue-600"
            }`}
            style={{
              width: `${milestone.percentage}%`,
            }}
          />
        </div>
      </div>

      <p className="text-[10px] text-slate-400 mt-3">
        Target: {milestone.requirement}
      </p>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({
  icon: Icon = ClipboardCheck,
  title,
  description,
}) {
  return (
    <div className="text-center py-7">
      <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <Icon size={25} />
      </div>

      <h3 className="font-bold text-slate-700 text-sm">
        {title}
      </h3>

      <p className="text-xs text-slate-400 leading-6 max-w-sm mx-auto mt-2">
        {description}
      </p>
    </div>
  );
}