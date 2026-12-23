
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  GraduationCap,
  Link2,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Users,
  Video,
  X,
  Play,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

/* =======================================================
   HELPERS
======================================================= */

const STANDARD_CLASSES = [
  "JSS 1",
  "JSS 2",
  "JSS 3",
  "SS 1",
  "SS 2",
  "SS 3",
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
];

const normalizeClassKey = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const getTutorReference = () => {
  const keys = [
    "tutorReference",
    "tutor",
    "academyTutor",
    "scholiqen_user",
  ];

  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (!value) continue;

      if (key === "tutorReference") return value;

      const parsed = JSON.parse(value);

      const reference =
        parsed?.tutorReference ||
        parsed?.reference ||
        parsed?.tutor_reference ||
        parsed?.applicationReference ||
        parsed?.application_reference;

      if (reference) return reference;
    } catch {
      continue;
    }
  }

  return localStorage.getItem("tutor_reference") || "";
};

const getMeetUrl = (session) =>
  session?.google_meet_url ||
  session?.googleMeetUrl ||
  session?.google_meet_link ||
  session?.googleMeetLink ||
  "";

const validMeetUrl = (value) => {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      (
        url.hostname === "meet.google.com" ||
        url.hostname.endsWith(".meet.google.com")
      )
    );
  } catch {
    return false;
  }
};

const getSessionDate = (session) =>
  session?.scheduled_at ||
  session?.scheduled_start ||
  session?.scheduledAt ||
  session?.start_time ||
  "";

const getStatus = (status) => {
  const value = String(status || "scheduled").toLowerCase();

  if (["live", "active"].includes(value)) return "live";
  if (["ended", "completed"].includes(value)) return "completed";
  if (["cancelled", "canceled"].includes(value)) return "cancelled";

  return "upcoming";
};

const statusLabel = (status) => {
  const value = getStatus(status);

  if (value === "live") return "LIVE NOW";
  if (value === "completed") return "COMPLETED";
  if (value === "cancelled") return "CANCELLED";

  return "UPCOMING";
};

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not scheduled";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getClassName = (item, index = 0) =>
  item?.class_name ||
  item?.className ||
  item?.name ||
  item?.grade ||
  `Class ${index + 1}`;

const getClassId = (item) =>
  item?.id ||
  item?.class_id ||
  item?.classId ||
  normalizeClassKey(getClassName(item)).replace(/\s+/g, "-");

/*
 * Return a real database ID only when the API supplied one.
 * Standard classes added locally have no database ID.
 */
const getDatabaseClassId = (item) =>
  item?.id ||
  item?.class_id ||
  item?.classId ||
  null;

const getSubjects = (item) => {
  const raw =
    item?.subjects ||
    item?.subject ||
    item?.assigned_subjects ||
    [];

  let subjects = [];

  if (Array.isArray(raw)) {
    subjects = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      subjects = Array.isArray(parsed) ? parsed : raw.split(",");
    } catch {
      subjects = raw.split(",");
    }
  }

  return [
    ...new Set(
      subjects
        .map((subject) =>
          typeof subject === "object"
            ? subject?.name ||
              subject?.subject ||
              subject?.subject_name
            : subject
        )
        .map((subject) => String(subject || "").trim())
        .filter(Boolean)
    ),
  ];
};

/*
 * Merge duplicate class rows and always include the
 * standard Scholiqen class levels.
 */
const buildClassList = (rows = []) => {
  const grouped = new Map();

  rows.forEach((item, index) => {
    if (!item || typeof item !== "object") return;

    const name = String(getClassName(item, index)).trim();
    const key = normalizeClassKey(name);

    if (!key) return;

    const existing = grouped.get(key);
    const subjects = getSubjects(item);

    if (existing) {
      existing.subjects = [
        ...new Map(
          [...existing.subjects, ...subjects]
            .map((subject) => [
              normalizeClassKey(subject),
              subject.trim(),
            ])
        ).values(),
      ];
    } else {
      grouped.set(key, {
        ...item,
        id: getClassId(item),
        class_name: name,
        subjects,
      });
    }
  });

  STANDARD_CLASSES.forEach((name) => {
    const key = normalizeClassKey(name);

    if (!grouped.has(key)) {
      grouped.set(key, {
        id: name.toLowerCase().replace(/\s+/g, "-"),
        class_name: name,
        subjects: [],
        _localStandardClass: true,
      });
    }
  });

  return STANDARD_CLASSES.map((name) =>
    grouped.get(normalizeClassKey(name))
  );
};

const initialSchedule = {
  title: "",
  description: "",
  classId: "",
  className: "",
  subject: "",
  scheduledAt: "",
};

/* =======================================================
   COMPONENT
======================================================= */

export default function TutorLiveClasses() {
  const tutorReference = getTutorReference();

  const [sessions, setSessions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [activity, setActivity] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showSchedule, setShowSchedule] = useState(false);
  const [schedule, setSchedule] = useState(initialSchedule);

  const [meetUrl, setMeetUrl] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");

  /* =====================================================
     API REQUEST
  ===================================================== */

  const request = useCallback(
    async (endpoint, options = {}) => {
      const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          credentials: "include",
          ...options,
          headers: {
            "Content-Type": "application/json",
            "x-tutor-reference": tutorReference,
            ...(options.headers || {}),
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || `Request failed (${response.status})`
        );
      }

      return data;
    },
    [tutorReference]
  );

  /* =====================================================
     LOAD SESSIONS
  ===================================================== */

  const loadSessions = useCallback(async () => {
    const data = await request(
      "/api/academy/tutor/live-classes"
    );

    const rows = data.sessions || data.data || [];
    const list = Array.isArray(rows) ? rows : [];

    setSessions(list);

    setSelectedSession((current) => {
      if (!current) {
        return (
          list.find(
            (item) => getStatus(item.status) === "live"
          ) ||
          list.find(
            (item) => getStatus(item.status) === "upcoming"
          ) ||
          list[0] ||
          null
        );
      }

      return (
        list.find(
          (item) => String(item.id) === String(current.id)
        ) || null
      );
    });

    return list;
  }, [request]);

  /* =====================================================
     LOAD CLASSES
  ===================================================== */

  const loadClasses = useCallback(async () => {
    try {
      const data = await request(
        "/api/academy/tutor/classes"
      );

      const rows =
        data.classes ||
        data.data ||
        data.items ||
        [];

      setClasses(
        buildClassList(
          Array.isArray(rows) ? rows : []
        )
      );
    } catch (err) {
      console.warn(
        "Could not load tutor classes:",
        err.message
      );

      // The standard class list still appears if the
      // classes endpoint is unavailable.
      setClasses(buildClassList([]));
    }
  }, [request]);

  /* =====================================================
     LOAD SESSION DETAILS AND STUDENT ACTIVITY
  ===================================================== */

  const loadSessionDetails = useCallback(
    async (session, showErrors = true) => {
      if (!session) return;

      setSelectedSession(session);
      setMeetUrl(getMeetUrl(session));
      setMessage(session.meet_message || "");
      setActivity([]);

      try {
        const [detailsResult, activityResult] =
          await Promise.allSettled([
            request(
              `/api/academy/tutor/live-classes/${session.id}`
            ),
            request(
              `/api/academy/tutor/live-classes/${session.id}/activity`
            ),
          ]);

        if (detailsResult.status === "fulfilled") {
          const data = detailsResult.value;
          const current = data.session || data.data || session;

          setSelectedSession(current);
          setMeetUrl(getMeetUrl(current));
          setMessage(current.meet_message || "");
        }

        if (activityResult.status === "fulfilled") {
          const data = activityResult.value;

          const rows =
            data.activity ||
            data.clicks ||
            data.data ||
            [];

          setActivity(Array.isArray(rows) ? rows : []);
        }

        if (
          showErrors &&
          (
            detailsResult.status === "rejected" ||
            activityResult.status === "rejected"
          )
        ) {
          setError(
            "The session opened, but some information could not be loaded."
          );
        }
      } catch (err) {
        if (showErrors) setError(err.message);
      }
    },
    [request]
  );

  /* =====================================================
     INITIAL LOAD AND REFRESH
  ===================================================== */

  const refresh = useCallback(
    async (initial = false) => {
      if (initial) setLoading(true);
      else setRefreshing(true);

      setError("");

      try {
        await Promise.all([
          loadSessions(),
          loadClasses(),
        ]);
      } catch (err) {
        setError(err.message || "Unable to load live classes.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [loadSessions, loadClasses]
  );

  useEffect(() => {
    if (!tutorReference) {
      setError(
        "Your tutor reference could not be found. Please sign in again."
      );
      setLoading(false);
      return;
    }

    refresh(true);
  }, [tutorReference, refresh]);

  /* =====================================================
     CREATE SESSION
  ===================================================== */

  const createSession = async (event) => {
    event.preventDefault();

    if (!schedule.title.trim()) {
      setError("Enter a session title.");
      return;
    }

    if (!schedule.className.trim()) {
      setError("Select a class.");
      return;
    }

    if (!schedule.subject.trim()) {
      setError("Type the subject for this class.");
      return;
    }

    if (!schedule.scheduledAt) {
      setError("Choose a date and time.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const selectedClass = classes.find(
        (item) =>
          String(getClassId(item)) === String(schedule.classId)
      );

      const data = await request(
        "/api/academy/tutor/live-classes",
        {
          method: "POST",
          body: JSON.stringify({
            title: schedule.title.trim(),
            description: schedule.description.trim(),

            // Local standard classes do not have database IDs.
            // Send null for those and use the class name.
            classId: getDatabaseClassId(selectedClass),

            className: schedule.className,
            grade: schedule.className,
            subject: schedule.subject.trim(),

            scheduledAt: new Date(
              schedule.scheduledAt
            ).toISOString(),
          }),
        }
      );

      const created = data.session || data.data;

      setShowSchedule(false);
      setSchedule(initialSchedule);

      setSuccess("Your live class has been scheduled.");

      const updatedSessions = await loadSessions();

      if (created) {
        const matchingSession =
          updatedSessions.find(
            (item) => String(item.id) === String(created.id)
          ) || created;

        await loadSessionDetails(matchingSession, false);
      }
    } catch (err) {
      setError(err.message || "Could not schedule this session.");
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     PUBLISH GOOGLE MEET LINK
  ===================================================== */

  const publishMeetLink = async (event) => {
    event.preventDefault();

    if (!selectedSession) return;

    if (!validMeetUrl(meetUrl.trim())) {
      setError(
        "Enter a valid Google Meet link beginning with https://meet.google.com/"
      );
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await request(
        `/api/academy/tutor/live-classes/${selectedSession.id}/meet-link`,
        {
          method: "PATCH",
          body: JSON.stringify({
            googleMeetUrl: meetUrl.trim(),
            message: message.trim(),
          }),
        }
      );

      const updated =
        data.session ||
        data.data ||
        {
          ...selectedSession,
          google_meet_url: meetUrl.trim(),
          meet_message: message.trim(),
        };

      setSelectedSession(updated);
      setMeetUrl(getMeetUrl(updated));
      setMessage(updated.meet_message || message.trim());

      setSuccess("Google Meet link published successfully.");

      await loadSessions();
    } catch (err) {
      setError(err.message || "Could not publish the Meet link.");
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     START SESSION
  ===================================================== */

  const startSession = async () => {
    if (!selectedSession) return;

    if (!validMeetUrl(getMeetUrl(selectedSession))) {
      setError("Publish the Google Meet link before starting.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await request(
        `/api/academy/tutor/live-classes/${selectedSession.id}/start`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      const updated = data.session || data.data;

      if (updated) setSelectedSession(updated);

      setSuccess("Session marked as live.");

      await loadSessions();
    } catch (err) {
      setError(err.message || "Could not start this session.");
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     END SESSION
  ===================================================== */

  const endSession = async () => {
    if (!selectedSession) return;

    if (!window.confirm("Are you sure you want to end this session?")) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await request(
        `/api/academy/tutor/live-classes/${selectedSession.id}/end`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      const updated = data.session || data.data;

      if (updated) setSelectedSession(updated);

      setSuccess("Session ended successfully.");

      await loadSessions();
    } catch (err) {
      setError(err.message || "Could not end this session.");
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     DELETE SESSION
  ===================================================== */

  const deleteSession = async () => {
    if (!selectedSession) return;

    if (
      !window.confirm(
        "Delete this live class permanently? This action cannot be undone."
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      await request(
        `/api/academy/tutor/live-classes/${selectedSession.id}`,
        { method: "DELETE" }
      );

      setSelectedSession(null);
      setActivity([]);
      setMeetUrl("");
      setMessage("");

      setSuccess("Live class deleted.");

      await loadSessions();
    } catch (err) {
      setError(err.message || "Could not delete this session.");
    } finally {
      setSaving(false);
    }
  };

  /* =====================================================
     GOOGLE MEET ACTIONS
  ===================================================== */

  const copyMeetLink = async () => {
    if (!meetUrl) return;

    try {
      await navigator.clipboard.writeText(meetUrl);
      setSuccess("Google Meet link copied.");
    } catch {
      setError("Could not copy the link. Please copy it manually.");
    }
  };

  const openMeet = () => {
    const publishedUrl = getMeetUrl(selectedSession);

    if (validMeetUrl(publishedUrl)) {
      window.open(
        publishedUrl,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };

  /* =====================================================
     FILTERS AND COUNTS
  ===================================================== */

  const filteredSessions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sessions
      .filter((session) => {
        const text = [
          session.title,
          session.subject,
          session.class_name,
          session.grade,
          session.status,
        ]
          .join(" ")
          .toLowerCase();

        return text.includes(query);
      })
      .sort((a, b) => {
        if (getStatus(a.status) === "live") return -1;
        if (getStatus(b.status) === "live") return 1;

        return (
          new Date(getSessionDate(a) || 0).getTime() -
          new Date(getSessionDate(b) || 0).getTime()
        );
      });
  }, [sessions, search]);

  const stats = useMemo(
    () => ({
      total: sessions.length,
      upcoming: sessions.filter(
        (item) => getStatus(item.status) === "upcoming"
      ).length,
      live: sessions.filter(
        (item) => getStatus(item.status) === "live"
      ).length,
      completed: sessions.filter(
        (item) => getStatus(item.status) === "completed"
      ).length,
    }),
    [sessions]
  );

  const activityStats = useMemo(() => {
    const uniqueStudents = new Set(
      activity
        .map((item) =>
          item.student_id ||
          item.student_reference ||
          item.enrollment_id ||
          item.enrollmentId ||
          item.student_name
        )
        .filter(Boolean)
    );

    return {
      uniqueClicks: uniqueStudents.size,
      totalClicks: activity.length,
      totalStudents:
        selectedSession?.student_count ??
        selectedSession?.students_count ??
        selectedSession?.enrolled_students ??
        0,
    };
  }, [activity, selectedSession]);

  /* =====================================================
     STYLES
  ===================================================== */

  const styles = {
    page: {
      minHeight: "100vh",
      background: "#eef3ff",
      padding: "25px 24px 35px",
      color: "#101f3d",
      fontFamily: "Inter, system-ui, -apple-system, sans-serif",
    },
    container: {
      maxWidth: 1600,
      margin: "0 auto",
    },
    card: {
      background: "#fff",
      border: "1px solid #e0e7f2",
      borderRadius: 17,
      boxShadow: "0 3px 15px rgba(24, 49, 90, .045)",
    },
    primary: {
      border: 0,
      borderRadius: 11,
      padding: "12px 17px",
      background: "#0756df",
      color: "#fff",
      fontWeight: 750,
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      fontSize: 13,
    },
    secondary: {
      border: "1px solid #dce5f1",
      borderRadius: 10,
      padding: "10px 14px",
      background: "#fff",
      color: "#254366",
      fontWeight: 700,
      cursor: "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      fontSize: 12,
    },
  };

  const field = (label, control) => (
    <div style={{ marginBottom: 16 }}>
      <label className="lc-label">{label}</label>
      {control}
    </div>
  );

  const showMessage = (value, type = "error") => {
    if (!value) return null;

    return (
      <div
        className={`lc-alert ${type}`}
        style={{
          padding: "12px 15px",
          borderRadius: 10,
          marginBottom: 14,
          fontSize: 12,
          fontWeight: 650,
          background: type === "error" ? "#fff0ef" : "#e9f8ef",
          color: type === "error" ? "#b13c37" : "#17794a",
          border: `1px solid ${
            type === "error" ? "#f5d8d5" : "#d3efdf"
          }`,
        }}
      >
        {value}
      </div>
    );
  };

  /* =====================================================
     LOADING SCREEN
  ===================================================== */

  if (loading) {
    return (
      <div className="lc-loading">
        <div>
          <Loader2 size={32} className="lc-spin" />
          <p>Loading your live classes...</p>
        </div>
      </div>
    );
  }

  /* =====================================================
     MAIN PAGE
  ===================================================== */

  return (
    <div style={styles.page} className="lc-page">
      <style>{`
        .lc-page * { box-sizing: border-box; }

        .lc-page button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .lc-page button,
        .lc-page input,
        .lc-page textarea,
        .lc-page select {
          font-family: inherit;
        }

        .lc-spin {
          animation: lcspin 1s linear infinite;
        }

        @keyframes lcspin {
          to { transform: rotate(360deg); }
        }

        .lc-loading {
          min-height: 70vh;
          display: grid;
          place-items: center;
          background: #eef3ff;
          color: #49627f;
          text-align: center;
        }

        .lc-main-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 22px;
        }

        .lc-heading-title {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .lc-heading-icon {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          color: #0759df;
          background: #dceaff;
          border: 1px solid #c6dbff;
        }

        .lc-workspace {
          display: grid;
          grid-template-columns: 335px minmax(0, 1fr);
          gap: 19px;
          align-items: start;
        }

        .lc-left-column,
        .lc-right-column {
          display: grid;
          gap: 14px;
          min-width: 0;
        }

        .lc-create-button {
          width: 100%;
          min-height: 51px;
          font-size: 15px !important;
        }

        .lc-session-card {
          width: 100%;
          text-align: left;
          border: 1px solid #e0e7f2;
          background: #fff;
          border-radius: 15px;
          padding: 15px;
          cursor: pointer;
          color: #14243f;
          transition: .18s ease;
        }

        .lc-session-card:hover {
          border-color: #9bbcf5;
          transform: translateY(-2px);
          box-shadow: 0 8px 22px rgba(30, 72, 140, .07);
        }

        .lc-session-card.selected {
          border: 2px solid #1764e8;
          background: #f3f7ff;
          padding: 14px;
        }

        .lc-session-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          margin-bottom: 12px;
        }

        .lc-status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          border-radius: 30px;
          padding: 6px 10px;
          font-size: 10px;
          font-weight: 850;
        }

        .lc-status.live {
          background: #e2f8ed;
          color: #13844f;
        }

        .lc-status.upcoming {
          background: #f0e8ff;
          color: #8250c6;
        }

        .lc-status.completed {
          background: #e9edf3;
          color: #53647c;
        }

        .lc-status.cancelled {
          background: #fff0ef;
          color: #b34b4b;
        }

        .lc-session-title-row {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .lc-session-video {
          flex-shrink: 0;
          width: 52px;
          height: 52px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          color: #075de1;
          background: #e3edff;
        }

        .lc-session-name {
          font-size: 14px;
          line-height: 1.35;
          font-weight: 800;
          margin: 0 0 5px;
        }

        .lc-session-sub {
          color: #697a94;
          font-size: 11px;
        }

        .lc-session-date {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 12px;
          color: #526984;
          font-size: 11px;
          font-weight: 650;
        }

        .lc-session-footer {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-top: 12px;
          padding-top: 10px;
          border-top: 1px solid #edf1f7;
          font-size: 11px;
          font-weight: 750;
        }

        .lc-session-banner {
          min-height: 170px;
          overflow: hidden;
          position: relative;
          border-radius: 17px;
          padding: 25px;
          color: #fff;
          display: flex;
          align-items: center;
          background:
            linear-gradient(
              90deg,
              rgba(4, 31, 76, .98) 0%,
              rgba(5, 43, 96, .92) 43%,
              rgba(6, 46, 94, .38) 100%
            ),
            url("https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1400&q=85")
            center 48% / cover;
        }

        .lc-banner-content {
          position: relative;
          z-index: 1;
          max-width: 620px;
        }

        .lc-banner-title {
          font-size: 29px;
          font-weight: 850;
          margin: 10px 0 8px;
          letter-spacing: -.7px;
        }

        .lc-banner-meta {
          display: flex;
          align-items: center;
          gap: 18px;
          flex-wrap: wrap;
          color: #e0eaff;
          font-size: 13px;
        }

        .lc-banner-meta span {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }

        .lc-panel {
          background: #fff;
          border: 1px solid #e0e7f2;
          border-radius: 16px;
          padding: 20px;
          min-width: 0;
          box-shadow: 0 3px 14px rgba(24, 49, 90, .035);
        }

        .lc-panel-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 18px;
        }

        .lc-panel-icon {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: #e9f1ff;
          color: #0756d9;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .lc-panel-heading h2 {
          font-size: 17px;
          margin: 0;
          font-weight: 850;
        }

        .lc-panel-heading p {
          color: #7889a0;
          font-size: 11px;
          margin: 4px 0 0;
          line-height: 1.5;
        }

        .lc-label {
          display: block;
          margin-bottom: 7px;
          font-size: 12px;
          font-weight: 800;
          color: #253954;
        }

        .lc-input {
          width: 100%;
          border: 1px solid #d5deed;
          border-radius: 10px;
          padding: 12px 13px;
          color: #172b45;
          outline: none;
          background: #fff;
          font-size: 13px;
        }

        .lc-input:focus {
          border-color: #4c8be8;
          box-shadow: 0 0 0 3px rgba(42, 111, 220, .09);
        }

        .lc-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.4fr) minmax(250px, .7fr);
          gap: 13px;
          align-items: start;
        }

        .lc-side-card {
          background: #fff;
          border: 1px solid #e0e7f2;
          border-radius: 16px;
          padding: 18px;
          box-shadow: 0 3px 14px rgba(24, 49, 90, .035);
        }

        .lc-side-card h3 {
          font-size: 16px;
          margin: 0 0 13px;
          font-weight: 850;
        }

        .lc-live-status {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 22px;
          font-weight: 850;
          color: #13844f;
          margin-bottom: 8px;
        }

        .lc-live-dot {
          width: 10px;
          height: 10px;
          background: #20a66b;
          border-radius: 50%;
          display: inline-block;
        }

        .lc-stat-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        .lc-stat {
          text-align: center;
          background: #f5f8fd;
          border-radius: 11px;
          padding: 13px 5px;
        }

        .lc-stat strong {
          display: block;
          font-size: 22px;
          color: #14243f;
          margin-top: 7px;
        }

        .lc-stat span {
          display: block;
          font-size: 10px;
          color: #73849b;
          margin-top: 3px;
        }

        .lc-table-wrap {
          overflow-x: auto;
          border: 1px solid #e6ebf3;
          border-radius: 12px;
        }

        .lc-table {
          width: 100%;
          min-width: 600px;
          border-collapse: collapse;
          text-align: left;
          font-size: 12px;
        }

        .lc-table th {
          background: #f1f4fb;
          color: #435773;
          padding: 13px;
          font-weight: 800;
        }

        .lc-table td {
          padding: 13px;
          border-top: 1px solid #edf0f5;
          color: #263b58;
        }

        .lc-joined {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 9px;
          border-radius: 20px;
          background: #e5f7ee;
          color: #14804e;
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        .lc-empty {
          padding: 35px 10px;
          text-align: center;
          color: #8a98aa;
          font-size: 12px;
        }

        .lc-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(9, 25, 52, .55);
          display: grid;
          place-items: center;
          padding: 16px;
        }

        .lc-modal {
          width: 100%;
          max-width: 540px;
          max-height: 90vh;
          overflow-y: auto;
          background: #fff;
          border-radius: 19px;
          padding: 25px;
          box-shadow: 0 25px 80px rgba(0,0,0,.18);
        }

        @media(max-width: 1150px) {
          .lc-workspace {
            grid-template-columns: 290px minmax(0, 1fr);
          }

          .lc-content-grid {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 850px) {
          .lc-workspace {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 600px) {
          .lc-page {
            padding: 15px 12px 25px !important;
          }

          .lc-main-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .lc-heading-title {
            align-items: flex-start;
          }

          .lc-heading-icon {
            width: 48px;
            height: 48px;
          }

          .lc-heading-text h1 {
            font-size: 23px !important;
          }

          .lc-session-banner {
            min-height: 155px;
            padding: 18px;
          }

          .lc-banner-title {
            font-size: 22px;
          }

          .lc-panel,
          .lc-side-card {
            padding: 15px;
          }
        }
      `}</style>

      <div style={styles.container}>
        {/* PAGE HEADER */}

        <div className="lc-main-heading">
          <div className="lc-heading-title">
            <div className="lc-heading-icon">
              <Video size={29} />
            </div>

            <div className="lc-heading-text">
              <h1
                style={{
                  fontSize: 31,
                  fontWeight: 850,
                  letterSpacing: "-1px",
                  margin: "0 0 5px",
                  color: "#101f3d",
                }}
              >
                Tutor Live Classes
              </h1>

              <p style={{ margin: 0, color: "#657793", fontSize: 13 }}>
                Schedule classes, share your Google Meet link and monitor student activity.
              </p>
            </div>
          </div>

          <button
            style={styles.secondary}
            onClick={() => refresh(false)}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {showMessage(error, "error")}
        {showMessage(success, "success")}

        {/* MAIN WORKSPACE */}

        <div className="lc-workspace">
          {/* LEFT SESSION LIST */}

          <aside className="lc-left-column">
            <button
              className="lc-create-button"
              style={styles.primary}
              onClick={() => {
                setError("");
                setSuccess("");
                setShowSchedule(true);
              }}
            >
              <Plus size={19} />
              Schedule a Live Class
            </button>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <strong style={{ fontSize: 13, color: "#253a57" }}>
                Your Sessions
              </strong>

              <span style={{ color: "#8090a7", fontSize: 11 }}>
                {filteredSessions.length} sessions
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "0 11px",
                border: "1px solid #dfe7f2",
                borderRadius: 10,
                background: "#fff",
              }}
            >
              <Search size={15} color="#91a0b4" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search sessions..."
                style={{
                  border: 0,
                  outline: 0,
                  padding: "11px 0",
                  width: "100%",
                  background: "transparent",
                  fontSize: 12,
                  color: "#203651",
                }}
              />
            </div>

            {filteredSessions.length === 0 ? (
              <div
                style={{
                  ...styles.card,
                  padding: "30px 15px",
                  textAlign: "center",
                }}
              >
                <Video size={29} color="#8da9d0" />

                <h3 style={{ fontSize: 14, margin: "12px 0 6px" }}>
                  No sessions found
                </h3>

                <p style={{ color: "#8795a8", fontSize: 11, lineHeight: 1.6 }}>
                  Schedule your first live class to get started.
                </p>
              </div>
            ) : (
              filteredSessions.map((session) => {
                const selected =
                  String(selectedSession?.id) === String(session.id);

                const status = getStatus(session.status);

                return (
                  <motion.button
                    key={session.id}
                    whileHover={{ y: -2 }}
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      loadSessionDetails(session);
                    }}
                    className={`lc-session-card ${selected ? "selected" : ""}`}
                  >
                    <div className="lc-session-top">
                      <span className={`lc-status ${status}`}>
                        {status === "live" && (
                          <span className="lc-live-dot" />
                        )}
                        {statusLabel(session.status)}
                      </span>

                      <ArrowRight size={17} color="#4380ce" />
                    </div>

                    <div className="lc-session-title-row">
                      <div className="lc-session-video">
                        <Video size={23} />
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <h3 className="lc-session-name">
                          {session.title || "Live Class"}
                        </h3>

                        <div className="lc-session-sub">
                          {session.class_name || session.grade || "Class"}
                          {" · "}
                          {session.subject || "Subject"}
                        </div>
                      </div>
                    </div>

                    <div className="lc-session-date">
                      <Clock3 size={14} />
                      {formatDate(getSessionDate(session))}
                      {" · "}
                      {formatTime(getSessionDate(session))}
                    </div>

                    <div
                      className="lc-session-footer"
                      style={{
                        color: getMeetUrl(session) ? "#168252" : "#a8792d",
                      }}
                    >
                      <Link2 size={13} />
                      {getMeetUrl(session)
                        ? "Meet link published"
                        : "Meet link not added"}
                    </div>
                  </motion.button>
                );
              })
            )}

            {/* SESSION COUNTS */}

            <div
              style={{
                ...styles.card,
                padding: 16,
                display: "grid",
                gridTemplateColumns: "repeat(2, 1fr)",
                gap: 12,
              }}
            >
              <div>
                <strong style={{ fontSize: 23 }}>{stats.total}</strong>
                <div style={{ fontSize: 10, color: "#77869e" }}>
                  Total sessions
                </div>
              </div>

              <div>
                <strong style={{ fontSize: 23 }}>{stats.upcoming}</strong>
                <div style={{ fontSize: 10, color: "#77869e" }}>
                  Upcoming
                </div>
              </div>

              <div>
                <strong style={{ fontSize: 23, color: "#15945c" }}>
                  {stats.live}
                </strong>
                <div style={{ fontSize: 10, color: "#77869e" }}>
                  Live now
                </div>
              </div>

              <div>
                <strong style={{ fontSize: 23 }}>{stats.completed}</strong>
                <div style={{ fontSize: 10, color: "#77869e" }}>
                  Completed
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT SESSION WORKSPACE */}

          <main className="lc-right-column">
            {!selectedSession ? (
              <div
                className="lc-panel"
                style={{ padding: 55, textAlign: "center" }}
              >
                <Video size={42} color="#8aa9d4" />

                <h2 style={{ fontSize: 19, margin: "14px 0 7px" }}>
                  Welcome to Live Classes
                </h2>

                <p style={{ color: "#8190a5", fontSize: 13, lineHeight: 1.7 }}>
                  Select a scheduled class or create a new session to manage your Google Meet lessons.
                </p>

                <button
                  style={styles.primary}
                  onClick={() => setShowSchedule(true)}
                >
                  <Plus size={16} />
                  Schedule a Class
                </button>
              </div>
            ) : (
              <>
                {/* SESSION BANNER */}

                <section className="lc-session-banner">
                  <div className="lc-banner-content">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13,
                        fontWeight: 850,
                        color:
                          getStatus(selectedSession.status) === "live"
                            ? "#63e8a9"
                            : "#dceaff",
                      }}
                    >
                      {getStatus(selectedSession.status) === "live" ? (
                        <span className="lc-live-dot" />
                      ) : (
                        <CalendarDays size={17} />
                      )}

                      {statusLabel(selectedSession.status)}
                    </div>

                    <h2 className="lc-banner-title">
                      {selectedSession.title || "Live Class"}
                    </h2>

                    <div className="lc-banner-meta">
                      <span>
                        <GraduationCap size={18} />
                        {selectedSession.class_name ||
                          selectedSession.grade ||
                          "Class"}
                      </span>

                      <span>{selectedSession.subject || "Subject"}</span>

                      <span>
                        <CalendarDays size={17} />
                        {formatDate(getSessionDate(selectedSession))}
                        {" · "}
                        {formatTime(getSessionDate(selectedSession))}
                      </span>
                    </div>
                  </div>
                </section>

                {/* GOOGLE MEET AND SESSION STATUS */}

                <div className="lc-content-grid">
                  <section className="lc-panel">
                    <div className="lc-panel-heading">
                      <div className="lc-panel-icon">
                        <Link2 size={22} />
                      </div>

                      <div>
                        <h2>Google Meet Link</h2>
                        <p>
                          Paste the meeting link you created in Google Meet.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={publishMeetLink}>
                      {field(
                        "Google Meet URL *",
                        <input
                          className="lc-input"
                          type="url"
                          placeholder="https://meet.google.com/xxx-xxxx-xxx"
                          value={meetUrl}
                          onChange={(event) => setMeetUrl(event.target.value)}
                        />
                      )}

                      {meetUrl && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            color: validMeetUrl(meetUrl) ? "#13844f" : "#b34b4b",
                            fontSize: 11,
                            fontWeight: 750,
                            marginTop: -7,
                            marginBottom: 15,
                          }}
                        >
                          <CheckCircle2 size={14} />
                          {validMeetUrl(meetUrl)
                            ? "Valid Google Meet link"
                            : "Please enter a valid Google Meet link"}
                        </div>
                      )}

                      {field(
                        "Message to Students (Optional)",
                        <textarea
                          className="lc-input"
                          style={{ minHeight: 95, resize: "vertical" }}
                          placeholder="Enter instructions for your students..."
                          value={message}
                          onChange={(event) => setMessage(event.target.value)}
                        />
                      )}

                      <div
                        style={{
                          display: "flex",
                          gap: 9,
                          flexWrap: "wrap",
                          marginTop: 5,
                        }}
                      >
                        <button
                          type="submit"
                          style={styles.primary}
                          disabled={saving}
                        >
                          {saving ? (
                            <Loader2 size={16} className="lc-spin" />
                          ) : (
                            <Send size={16} />
                          )}

                          {saving ? "Publishing..." : "Publish Meet Link"}
                        </button>

                        <button
                          type="button"
                          style={styles.secondary}
                          onClick={copyMeetLink}
                          disabled={!meetUrl}
                        >
                          <Copy size={15} />
                          Copy Link
                        </button>
                      </div>
                    </form>

                    <div
                      style={{
                        marginTop: 18,
                        padding: 13,
                        borderRadius: 10,
                        background: "#edf4ff",
                        color: "#315b94",
                        fontSize: 11,
                        lineHeight: 1.7,
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <MessageSquare size={16} />
                      Once published, your students can see the link in their dashboard and click to open Google Meet directly.
                    </div>

                    {getMeetUrl(selectedSession) && (
                      <button
                        type="button"
                        style={{
                          ...styles.primary,
                          width: "100%",
                          marginTop: 14,
                          background: "#168252",
                        }}
                        onClick={openMeet}
                      >
                        <ExternalLink size={16} />
                        Open Google Meet
                      </button>
                    )}
                  </section>

                  {/* SESSION STATUS */}

                  <div style={{ display: "grid", gap: 13 }}>
                    <section className="lc-side-card">
                      <h3>Session Status</h3>

                      <div className="lc-live-status">
                        <span className="lc-live-dot" />

                        {getStatus(selectedSession.status) === "live"
                          ? "Live Now"
                          : getStatus(selectedSession.status) === "completed"
                            ? "Completed"
                            : "Upcoming"}
                      </div>

                      <p
                        style={{
                          fontSize: 11,
                          color: "#687b95",
                          margin: "0 0 15px",
                        }}
                      >
                        {formatDate(getSessionDate(selectedSession))}
                        {" · "}
                        {formatTime(getSessionDate(selectedSession))}
                      </p>

                      {getStatus(selectedSession.status) === "live" ? (
                        <button
                          style={{
                            ...styles.primary,
                            width: "100%",
                            background: "#ed3038",
                          }}
                          onClick={endSession}
                          disabled={saving}
                        >
                          <X size={16} />
                          End Session
                        </button>
                      ) : getStatus(selectedSession.status) === "upcoming" ? (
                        <button
                          style={{
                            ...styles.primary,
                            width: "100%",
                          }}
                          onClick={startSession}
                          disabled={saving}
                        >
                          <Play size={16} />
                          Start Session
                        </button>
                      ) : (
                        <div
                          style={{
                            padding: 10,
                            background: "#edf1f6",
                            borderRadius: 9,
                            textAlign: "center",
                            color: "#637187",
                            fontSize: 11,
                            fontWeight: 750,
                          }}
                        >
                          This session has ended.
                        </div>
                      )}
                    </section>

                    <section className="lc-side-card">
                      <h3>Student Activity</h3>

                      <div className="lc-stat-grid">
                        <div className="lc-stat">
                          <Users size={19} color="#1764d9" />
                          <strong>
                            {activityStats.totalStudents || "—"}
                          </strong>
                          <span>Students</span>
                        </div>

                        <div className="lc-stat">
                          <CheckCircle2 size={19} color="#15945c" />
                          <strong>{activityStats.uniqueClicks}</strong>
                          <span>Unique clicks</span>
                        </div>

                        <div className="lc-stat">
                          <Activity size={19} color="#8050cb" />
                          <strong>{activityStats.totalClicks}</strong>
                          <span>Total clicks</span>
                        </div>
                      </div>

                      <button
                        style={{
                          ...styles.secondary,
                          width: "100%",
                          marginTop: 13,
                        }}
                        onClick={() =>
                          loadSessionDetails(selectedSession)
                        }
                      >
                        <RefreshCw size={14} />
                        Refresh Student Activity
                      </button>
                    </section>
                  </div>
                </div>

                {/* SESSION INFORMATION */}

                <section className="lc-panel">
                  <div className="lc-panel-heading">
                    <div className="lc-panel-icon">
                      <GraduationCap size={21} />
                    </div>

                    <div>
                      <h2>Session Information</h2>
                      <p>Details about this scheduled class.</p>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 17,
                    }}
                  >
                    <div>
                      <small style={{ color: "#8a98aa" }}>CLASS</small>
                      <div style={{ fontWeight: 750, marginTop: 5 }}>
                        {selectedSession.class_name ||
                          selectedSession.grade ||
                          "—"}
                      </div>
                    </div>

                    <div>
                      <small style={{ color: "#8a98aa" }}>SUBJECT</small>
                      <div style={{ fontWeight: 750, marginTop: 5 }}>
                        {selectedSession.subject || "—"}
                      </div>
                    </div>

                    <div>
                      <small style={{ color: "#8a98aa" }}>DATE</small>
                      <div style={{ fontWeight: 750, marginTop: 5 }}>
                        {formatDate(getSessionDate(selectedSession))}
                      </div>
                    </div>

                    <div>
                      <small style={{ color: "#8a98aa" }}>TIME</small>
                      <div style={{ fontWeight: 750, marginTop: 5 }}>
                        {formatTime(getSessionDate(selectedSession)) || "—"}
                      </div>
                    </div>
                  </div>

                  {selectedSession.description && (
                    <p
                      style={{
                        borderTop: "1px solid #edf1f5",
                        marginTop: 17,
                        paddingTop: 15,
                        color: "#61748d",
                        fontSize: 12,
                        lineHeight: 1.7,
                      }}
                    >
                      {selectedSession.description}
                    </p>
                  )}
                </section>

                {/* STUDENT LINK-CLICK RECORDS */}

                <section className="lc-panel">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                      marginBottom: 16,
                    }}
                  >
                    <div className="lc-panel-heading" style={{ margin: 0 }}>
                      <div className="lc-panel-icon">
                        <Users size={21} />
                      </div>

                      <div>
                        <h2>Student Activity Records</h2>
                        <p>
                          Students who clicked the Google Meet link.
                        </p>
                      </div>
                    </div>

                    <button
                      style={styles.secondary}
                      onClick={() =>
                        loadSessionDetails(selectedSession)
                      }
                    >
                      <RefreshCw size={14} />
                      Refresh
                    </button>
                  </div>

                  <div
                    style={{
                      background: "#fff8e9",
                      border: "1px solid #f2e5c5",
                      padding: 13,
                      borderRadius: 10,
                      color: "#85652a",
                      fontSize: 11,
                      lineHeight: 1.6,
                      marginBottom: 17,
                    }}
                  >
                    <strong>Important:</strong> These records show students who clicked the Meet link. They do not confirm that a student entered or remained in the Google Meet.
                  </div>

                  <div className="lc-table-wrap">
                    <table className="lc-table">
                      <thead>
                        <tr>
                          <th>S/N</th>
                          <th>Student Name</th>
                          <th>Student Reference</th>
                          <th>Click Time</th>
                          <th>Activity</th>
                        </tr>
                      </thead>

                      <tbody>
                        {activity.length === 0 ? (
                          <tr>
                            <td colSpan="5">
                              <div className="lc-empty">
                                <Users size={27} />
                                <p>
                                  No student link-click activity has been recorded yet.
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          activity.map((item, index) => {
                            const clickedAt =
                              item.clicked_at || item.created_at;

                            return (
                              <tr key={item.id || index}>
                                <td>{index + 1}</td>

                                <td style={{ fontWeight: 750 }}>
                                  {item.student_name ||
                                    item.studentName ||
                                    "Student"}
                                </td>

                                <td>
                                  {item.student_reference ||
                                    item.studentReference ||
                                    item.enrollment_id ||
                                    item.enrollmentId ||
                                    "—"}
                                </td>

                                <td>
                                  {formatTime(clickedAt)}
                                  {", "}
                                  {formatDate(clickedAt)}
                                </td>

                                <td>
                                  <span className="lc-joined">
                                    <CheckCircle2 size={12} />
                                    Link clicked
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* DELETE SESSION */}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    style={{
                      ...styles.secondary,
                      color: "#b64c4c",
                      borderColor: "#f0dada",
                    }}
                    onClick={deleteSession}
                    disabled={saving}
                  >
                    <Trash2 size={14} />
                    Delete Session
                  </button>
                </div>
              </>
            )}
          </main>
        </div>
      </div>

      {/* =================================================
          CREATE SESSION MODAL
      ================================================= */}

      <AnimatePresence>
        {showSchedule && (
          <motion.div
            className="lc-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setShowSchedule(false);
              }
            }}
          >
            <motion.div
              className="lc-modal"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 21,
                }}
              >
                <div>
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 21,
                      color: "#14243f",
                    }}
                  >
                    Schedule a Live Class
                  </h2>

                  <p
                    style={{
                      margin: "5px 0 0",
                      color: "#8492a5",
                      fontSize: 12,
                    }}
                  >
                    Create a session for your students.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSchedule(false)}
                  style={{
                    border: 0,
                    background: "#f1f5f9",
                    borderRadius: 9,
                    width: 35,
                    height: 35,
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <X size={17} />
                </button>
              </div>

              <form onSubmit={createSession}>
                {field(
                  "Session Title *",
                  <input
                    className="lc-input"
                    placeholder="e.g. Mathematics – Algebra"
                    value={schedule.title}
                    onChange={(event) =>
                      setSchedule((previous) => ({
                        ...previous,
                        title: event.target.value,
                      }))
                    }
                  />
                )}

                {field(
                  "Session Description",
                  <textarea
                    className="lc-input"
                    style={{ minHeight: 75, resize: "vertical" }}
                    placeholder="What will students learn in this session?"
                    value={schedule.description}
                    onChange={(event) =>
                      setSchedule((previous) => ({
                        ...previous,
                        description: event.target.value,
                      }))
                    }
                  />
                )}

                {field(
                  "Class *",
                  <select
                    className="lc-input"
                    value={schedule.classId}
                    onChange={(event) => {
                      const selected = classes.find(
                        (item) =>
                          String(getClassId(item)) === event.target.value
                      );

                      setSchedule((previous) => ({
                        ...previous,
                        classId: event.target.value,
                        className: selected
                          ? getClassName(selected)
                          : "",
                        subject: "",
                      }));
                    }}
                  >
                    <option value="">Select class</option>

                    {classes.map((item, index) => {
                      const id = getClassId(item);

                      return (
                        <option key={id || index} value={id}>
                          {getClassName(item, index)}
                        </option>
                      );
                    })}
                  </select>
                )}

                {/* SUBJECT IS NOW A TEXT INPUT */}

                {field(
                  "Subject *",
                  <input
                    className="lc-input"
                    type="text"
                    value={schedule.subject}
                    placeholder="Type subject, e.g. Mathematics"
                    autoComplete="off"
                    onChange={(event) =>
                      setSchedule((previous) => ({
                        ...previous,
                        subject: event.target.value,
                      }))
                    }
                  />
                )}

                {field(
                  "Date and Time *",
                  <input
                    className="lc-input"
                    type="datetime-local"
                    value={schedule.scheduledAt}
                    min={new Date().toISOString().slice(0, 16)}
                    onChange={(event) =>
                      setSchedule((previous) => ({
                        ...previous,
                        scheduledAt: event.target.value,
                      }))
                    }
                  />
                )}

                <div
                  style={{
                    background: "#edf4ff",
                    padding: 12,
                    borderRadius: 10,
                    color: "#42648e",
                    fontSize: 11,
                    lineHeight: 1.6,
                    marginTop: 5,
                  }}
                >
                  After scheduling, select the session and paste your Google Meet link. Students will be able to open the published link directly.
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: 9,
                    marginTop: 22,
                  }}
                >
                  <button
                    type="button"
                    style={styles.secondary}
                    onClick={() => setShowSchedule(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    style={styles.primary}
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 size={16} className="lc-spin" />
                    ) : (
                      <CalendarDays size={16} />
                    )}

                    {saving ? "Creating..." : "Create Session"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
