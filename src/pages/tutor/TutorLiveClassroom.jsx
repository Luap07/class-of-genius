
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Video,
  Users,
  Clock,
  CalendarDays,
  BookOpen,
  ExternalLink,
  Copy,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Play,
  Square,
  UserRound,
  Link2,
  GraduationCap,
  Radio,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const getStoredTutor = () => {
  const keys = [
    "tutor",
    "academyTutor",
    "scholiqen_user",
    "scholiqen_academy_user",
  ];

  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value) {
        const parsed = JSON.parse(value);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {
      // Ignore invalid stored data.
    }
  }

  return {};
};

const getToken = () => {
  const keys = [
    "scholiqen_academy_token",
    "scholiqen_token",
    "academy_token",
    "admin_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  return "";
};

const getTutorReference = () => {
  const tutor = getStoredTutor();

  return (
    tutor.tutorReference ||
    tutor.tutor_reference ||
    tutor.reference ||
    tutor.applicationReference ||
    tutor.application_reference ||
    localStorage.getItem("tutorReference") ||
    localStorage.getItem("tutor_reference") ||
    ""
  );
};

const getMeetUrl = (room) =>
  room?.google_meet_url ||
  room?.googleMeetUrl ||
  room?.meeting_url ||
  room?.meetingUrl ||
  room?.meet_url ||
  room?.meetUrl ||
  "";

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

const unwrapRoom = (data) =>
  data?.classroom ||
  data?.liveClass ||
  data?.live_class ||
  data?.data?.classroom ||
  data?.data?.liveClass ||
  data?.data ||
  data;

const unwrapAttendance = (data) => {
  const result =
    data?.attendance ||
    data?.participants ||
    data?.students ||
    data?.data?.attendance ||
    data?.data?.participants ||
    data?.data?.students ||
    data?.data;

  if (Array.isArray(result)) return result;

  if (Array.isArray(result?.rows)) return result.rows;
  if (Array.isArray(result?.records)) return result.records;
  if (Array.isArray(result?.students)) return result.students;

  return [];
};

const formatDate = (value) => {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not scheduled";

  return date.toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "Not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getStudentName = (student) =>
  student?.student_name ||
  student?.studentName ||
  student?.full_name ||
  student?.fullName ||
  student?.name ||
  "Unnamed student";

const getStudentReference = (student) =>
  student?.student_reference ||
  student?.studentReference ||
  student?.reference ||
  student?.enrollment_id ||
  "Reference unavailable";

const getJoinedTime = (student) =>
  student?.first_joined_at ||
  student?.joined_at ||
  student?.joinedAt ||
  student?.created_at ||
  student?.createdAt ||
  null;
  
const getStatus = (room) =>
  String(room?.status || room?.class_status || "scheduled").toLowerCase();

export default function TutorLiveClassroom() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [room, setRoom] = useState(null);
  const [attendance, setAttendance] = useState([]);

  const [loading, setLoading] = useState(true);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [attendanceError, setAttendanceError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const tutorReference = getTutorReference();

  const token = getToken();

  const headers = useMemo(
    () => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(tutorReference
        ? { "x-tutor-reference": tutorReference }
        : {}),
    }),
    [token, tutorReference]
  );

  const request = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API_BASE}${path}`, {
        credentials: "include",
        ...options,
        headers: {
          ...headers,
          ...(options.headers || {}),
        },
      });

      const text = await response.text();

      let data = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { message: text };
      }

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            `Request failed (${response.status})`
        );
      }

      return data;
    },
    [headers]
  );

  const loadClass = useCallback(
    async (showLoader = true) => {
      if (!id) {
        setError("The live-class ID is missing.");
        setLoading(false);
        return;
      }

      if (showLoader) setLoading(true);

      try {
        setError("");

       const data = await request(
  `/api/academy/live-classes/${encodeURIComponent(id)}/attendance`
);

        const result = unwrapRoom(data);

        if (!result || typeof result !== "object") {
          throw new Error("The live class could not be found.");
        }

        setRoom(result);
      } catch (err) {
        setError(err.message || "Unable to load this live class.");
      } finally {
        setLoading(false);
      }
    },
    [id, request]
  );

  const loadAttendance = useCallback(
    async (showLoader = false) => {
      if (!id) return;

      if (showLoader) setAttendanceLoading(true);

      try {
        setAttendanceError("");

        const data = await request(
          `/api/academy/tutor/live-classes/${encodeURIComponent(id)}/attendance`
        );

        setAttendance(unwrapAttendance(data));
      } catch (err) {
        setAttendanceError(
          err.message || "Unable to load attendance."
        );
      } finally {
        setAttendanceLoading(false);
      }
    },
    [id, request]
  );

  useEffect(() => {
    loadClass();
    loadAttendance(true);
  }, [loadClass, loadAttendance]);

  // Refresh attendance automatically.
  useEffect(() => {
    if (!id) return;

    const interval = window.setInterval(() => {
      loadAttendance(false);
    }, 10000);

    return () => window.clearInterval(interval);
  }, [id, loadAttendance]);

  const meetUrl = getMeetUrl(room);
  const validMeetUrl = isValidMeetUrl(meetUrl);

  const status = getStatus(room);

  const isLive = ["live", "active", "started"].includes(status);

  const isEnded = ["ended", "completed", "finished"].includes(status);

  const studentsCount = attendance.length;

  const handleJoinMeet = () => {
    if (!validMeetUrl) {
      setNotice("A valid Google Meet link has not been added to this class.");
      return;
    }

    window.open(meetUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = async () => {
    if (!validMeetUrl) return;

    try {
      await navigator.clipboard.writeText(meetUrl);
      setCopied(true);
      setNotice("Google Meet link copied.");

      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setNotice("Unable to copy the link. Please copy it manually.");
    }
  };

  const handleStartClass = async () => {
    if (!validMeetUrl) {
      setNotice(
        "Add a valid Google Meet link before starting this class."
      );
      return;
    }

    const confirmed = window.confirm(
      "Start this class now? Students will be able to join through the Google Meet link."
    );

    if (!confirmed) return;

    setActionLoading(true);
    setNotice("");

    try {
      await request(
        `/api/academy/tutor/live-classes/${encodeURIComponent(id)}/start`,
        { method: "POST" }
      );

      setNotice("Class started successfully.");

      await loadClass(false);
      await loadAttendance(false);
    } catch (err) {
      setNotice(err.message || "Unable to start the class.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndClass = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to end this class?"
    );

    if (!confirmed) return;

    setActionLoading(true);
    setNotice("");

    try {
      await request(
        `/api/academy/tutor/live-classes/${encodeURIComponent(id)}/end`,
        { method: "POST" }
      );

      setNotice("Class ended successfully.");

      await loadClass(false);
      await loadAttendance(false);
    } catch (err) {
      setNotice(err.message || "Unable to end the class.");
    } finally {
      setActionLoading(false);
    }
  };

  const classTitle =
    room?.title ||
    room?.class_title ||
    room?.className ||
    room?.topic ||
    "Live Classroom";

  const subject =
    room?.subject ||
    room?.subject_name ||
    "Subject not specified";

  const className =
    room?.class_name ||
    room?.className ||
    room?.grade ||
    "Class not specified";

  const scheduledDate =
    room?.scheduled_at ||
    room?.scheduledAt ||
    room?.scheduled_date ||
    room?.scheduledDate ||
    room?.start_time ||
    room?.startTime;

  const tutorName =
    room?.tutor_name ||
    room?.tutorName ||
    getStoredTutor()?.name ||
    getStoredTutor()?.fullName ||
    "Tutor";

  const statusLabel = isLive
    ? "Live now"
    : isEnded
      ? "Ended"
      : status === "cancelled"
        ? "Cancelled"
        : "Scheduled";

  if (loading) {
    return (
      <div className="tlc-loading">
        <Loader2 className="tlc-spinner" size={34} />
        <p>Loading your classroom...</p>

        <style>{styles}</style>
      </div>
    );
  }

  if (error && !room) {
    return (
      <div className="tlc-page">
        <div className="tlc-error-screen">
          <AlertCircle size={38} />
          <h2>Unable to open classroom</h2>
          <p>{error}</p>

          <button onClick={() => navigate(-1)} className="tlc-secondary">
            <ArrowLeft size={17} />
            Go back
          </button>
        </div>

        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tlc-page">
      <header className="tlc-header">
        <button
          className="tlc-back"
          onClick={() => navigate(-1)}
          aria-label="Go back"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="tlc-brand">
          <div className="tlc-brand-icon">
            <GraduationCap size={21} />
          </div>

          <div>
            <strong>Scholiqen Academy</strong>
            <span>Teaching Studio / Live Classes</span>
          </div>
        </div>

        <div className="tlc-header-status">
          <span className={`tlc-status-dot ${isLive ? "live" : ""}`} />
          {statusLabel}
        </div>
      </header>

      <main className="tlc-main">
        <div className="tlc-heading">
          <div>
            <div className="tlc-eyebrow">
              <Video size={15} />
              GOOGLE MEET CLASSROOM
            </div>

            <h1>{classTitle}</h1>

            <p>
              Manage your live class and monitor students who click
              the meeting link.
            </p>
          </div>

          <button
            className="tlc-refresh"
            onClick={() => {
              loadClass();
              loadAttendance(true);
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {notice && (
          <div className="tlc-notice">
            <CheckCircle2 size={17} />
            {notice}
          </div>
        )}

        {error && (
          <div className="tlc-warning">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        <section className="tlc-hero">
          <div className="tlc-hero-content">
            <div className="tlc-hero-label">
              <span className="tlc-google-dot" />
              GOOGLE MEET
            </div>

            <h2>Your classroom is ready.</h2>

            <p>
              Open your Google Meet session directly. Students can
              join using the meeting link provided on their dashboard.
            </p>

            {!validMeetUrl && (
              <div className="tlc-meet-warning">
                <AlertCircle size={18} />
                <span>
                  Google Meet link has not been added to this class.
                  Return to the live-class schedule and add a valid
                  Google Meet link.
                </span>
              </div>
            )}

            <div className="tlc-hero-actions">
              <button
                className="tlc-primary"
                onClick={handleJoinMeet}
                disabled={!validMeetUrl}
              >
                <Video size={18} />
                Open Google Meet
                <ExternalLink size={15} />
              </button>

              <button
                className="tlc-copy"
                onClick={handleCopyLink}
                disabled={!validMeetUrl}
              >
                {copied ? <CheckCircle2 size={17} /> : <Copy size={17} />}
                {copied ? "Copied" : "Copy Meet Link"}
              </button>
            </div>

            {validMeetUrl && (
              <div className="tlc-link-preview">
                <Link2 size={15} />
                <span>{meetUrl}</span>
              </div>
            )}
          </div>

          <div className="tlc-hero-visual">
            <div className="tlc-visual-circle">
              <Video size={56} />
            </div>
            <div className="tlc-visual-caption">
              <span className="tlc-status-dot live" />
              Direct Google Meet connection
            </div>
          </div>
        </section>

        <section className="tlc-stats">
          <div className="tlc-stat-card">
            <div className="tlc-stat-icon blue">
              <Users size={21} />
            </div>
            <div>
              <span>Students who clicked</span>
              <strong>{studentsCount}</strong>
              <small>Recorded link clicks</small>
            </div>
          </div>

          <div className="tlc-stat-card">
            <div className="tlc-stat-icon green">
              <Radio size={21} />
            </div>
            <div>
              <span>Class status</span>
              <strong className="tlc-stat-status">{statusLabel}</strong>
              <small>Current classroom status</small>
            </div>
          </div>

          <div className="tlc-stat-card">
            <div className="tlc-stat-icon purple">
              <CalendarDays size={21} />
            </div>
            <div>
              <span>Scheduled date</span>
              <strong className="tlc-stat-date">
                {scheduledDate ? formatDate(scheduledDate) : "Not set"}
              </strong>
              <small>
                {scheduledDate ? formatTime(scheduledDate) : "No time set"}
              </small>
            </div>
          </div>
        </section>

        <section className="tlc-details-grid">
          <div className="tlc-panel">
            <div className="tlc-panel-heading">
              <div>
                <h3>Class information</h3>
                <p>Details about this scheduled lesson.</p>
              </div>
              <BookOpen size={21} />
            </div>

            <div className="tlc-detail-row">
              <span>Subject</span>
              <strong>{subject}</strong>
            </div>

            <div className="tlc-detail-row">
              <span>Class</span>
              <strong>{className}</strong>
            </div>

            <div className="tlc-detail-row">
              <span>Tutor</span>
              <strong>{tutorName}</strong>
            </div>

            <div className="tlc-detail-row">
              <span>Scheduled date</span>
              <strong>{formatDate(scheduledDate)}</strong>
            </div>

            <div className="tlc-detail-row">
              <span>Scheduled time</span>
              <strong>{formatTime(scheduledDate)}</strong>
            </div>
          </div>

          <div className="tlc-panel tlc-control-panel">
            <div className="tlc-panel-heading">
              <div>
                <h3>Class controls</h3>
                <p>Manage your classroom session.</p>
              </div>
              <Video size={21} />
            </div>

            {!isLive && !isEnded && (
              <button
                className="tlc-start-button"
                onClick={handleStartClass}
                disabled={actionLoading || !validMeetUrl}
              >
                {actionLoading ? (
                  <Loader2 className="tlc-spinner-small" size={18} />
                ) : (
                  <Play size={18} />
                )}
                Start Class
              </button>
            )}

            {isLive && (
              <button
                className="tlc-end-button"
                onClick={handleEndClass}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <Loader2 className="tlc-spinner-small" size={18} />
                ) : (
                  <Square size={17} />
                )}
                End Class
              </button>
            )}

            {isEnded && (
              <div className="tlc-ended-message">
                <CheckCircle2 size={19} />
                This class has ended.
              </div>
            )}

            <div className="tlc-control-note">
              <AlertCircle size={16} />
              Starting or ending the class updates its Scholiqen
              classroom status. Google Meet itself opens separately.
            </div>
          </div>
        </section>

        <section className="tlc-panel tlc-attendance-panel">
          <div className="tlc-attendance-heading">
            <div className="tlc-attendance-title">
              <div className="tlc-attendance-icon">
                <Users size={22} />
              </div>

              <div>
                <h3>Students who joined</h3>
                <p>
                  Students recorded after clicking the Google Meet
                  link from Scholiqen.
                </p>
              </div>
            </div>

            <div className="tlc-attendance-actions">
              <span className="tlc-count">
                {studentsCount} {studentsCount === 1 ? "student" : "students"}
              </span>

              <button
                className="tlc-refresh-icon"
                onClick={() => loadAttendance(true)}
                disabled={attendanceLoading}
                title="Refresh attendance"
              >
                <RefreshCw
                  size={17}
                  className={attendanceLoading ? "tlc-spinning" : ""}
                />
              </button>
            </div>
          </div>

          {attendanceError && (
            <div className="tlc-attendance-error">
              <AlertCircle size={16} />
              {attendanceError}
            </div>
          )}

          {attendanceLoading && attendance.length === 0 ? (
            <div className="tlc-empty">
              <Loader2 className="tlc-spinner" size={26} />
              <p>Loading attendance...</p>
            </div>
          ) : attendance.length === 0 ? (
            <div className="tlc-empty">
              <div className="tlc-empty-icon">
                <UserRound size={29} />
              </div>

              <h4>No students have joined yet</h4>

              <p>
                When a student clicks the Google Meet link from their
                Scholiqen dashboard, their attendance record will
                appear here.
              </p>
            </div>
          ) : (
            <div className="tlc-table-wrap">
              <table className="tlc-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Student reference</th>
                    <th>Link clicked</th>
                    <th>Record</th>
                  </tr>
                </thead>

                <tbody>
                  {attendance.map((student, index) => {
                    const joinedTime = getJoinedTime(student);

                    return (
                      <tr
                        key={
                          student.id ||
                          student.student_id ||
                          student.student_reference ||
                          index
                        }
                      >
                        <td>
                          <div className="tlc-student-cell">
                            <div className="tlc-student-avatar">
                              {getStudentName(student)
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <strong>{getStudentName(student)}</strong>
                          </div>
                        </td>

                        <td>{getStudentReference(student)}</td>

                        <td>
                          {joinedTime
                            ? `${formatDate(joinedTime)} · ${formatTime(joinedTime)}`
                            : "Time unavailable"}
                        </td>

                        <td>
                          <span className="tlc-recorded">
                            <CheckCircle2 size={14} />
                            Recorded
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="tlc-attendance-footnote">
            <Clock size={14} />
            Attendance refreshes automatically every 10 seconds.
          </div>
        </section>
      </main>

      <style>{styles}</style>
    </div>
  );
}

const styles = `
* {
  box-sizing: border-box;
}

.tlc-page {
  min-height: 100vh;
  background: #f1f5fa;
  color: #14243a;
  font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.tlc-loading,
.tlc-error-screen {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: #f1f5fa;
  color: #24364d;
  text-align: center;
  padding: 24px;
}

.tlc-spinner {
  animation: tlc-spin 1s linear infinite;
  color: #2877df;
}

.tlc-spinner-small {
  animation: tlc-spin 1s linear infinite;
}

@keyframes tlc-spin {
  to { transform: rotate(360deg); }
}

.tlc-header {
  min-height: 76px;
  background: #fff;
  border-bottom: 1px solid #e4eaf2;
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 0 5%;
}

.tlc-back,
.tlc-refresh,
.tlc-refresh-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: 1px solid #e0e7f0;
  background: #fff;
  color: #33465e;
  border-radius: 11px;
}

.tlc-back {
  width: 40px;
  height: 40px;
}

.tlc-back:hover,
.tlc-refresh:hover,
.tlc-refresh-icon:hover {
  background: #f0f6ff;
  border-color: #b9d4f7;
}

.tlc-brand {
  display: flex;
  align-items: center;
  gap: 11px;
}

.tlc-brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(135deg, #1765c5, #3397ef);
}

.tlc-brand strong,
.tlc-brand span {
  display: block;
}

.tlc-brand strong {
  font-size: 14px;
  color: #172a43;
}

.tlc-brand span {
  margin-top: 3px;
  color: #8997aa;
  font-size: 11px;
}

.tlc-header-status {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  color: #52647a;
  background: #f3f6fa;
  padding: 9px 13px;
  border-radius: 30px;
}

.tlc-status-dot {
  width: 8px;
  height: 8px;
  display: inline-block;
  border-radius: 50%;
  background: #94a3b8;
}

.tlc-status-dot.live {
  background: #12b981;
  box-shadow: 0 0 0 4px #d9f8ed;
}

.tlc-main {
  max-width: 1320px;
  margin: 0 auto;
  padding: 36px 28px 70px;
}

.tlc-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  margin-bottom: 25px;
}

.tlc-eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #2475d5;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.3px;
  margin-bottom: 10px;
}

.tlc-heading h1 {
  margin: 0;
  font-size: clamp(25px, 3vw, 34px);
  color: #152943;
  letter-spacing: -1px;
}

.tlc-heading p {
  margin: 9px 0 0;
  font-size: 13px;
  color: #7c8ba0;
}

.tlc-refresh {
  padding: 11px 15px;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
}

.tlc-notice,
.tlc-warning,
.tlc-attendance-error {
  display: flex;
  align-items: center;
  gap: 10px;
  border-radius: 12px;
  padding: 13px 16px;
  margin-bottom: 18px;
  font-size: 13px;
}

.tlc-notice {
  background: #e5f8ef;
  color: #137a4d;
}

.tlc-warning,
.tlc-attendance-error {
  background: #fff3e6;
  color: #a65b14;
}

.tlc-hero {
  min-height: 310px;
  display: grid;
  grid-template-columns: 1.5fr 0.8fr;
  overflow: hidden;
  position: relative;
  border-radius: 22px;
  background: linear-gradient(120deg, #102c50, #164c82 68%, #1766a7);
  color: #fff;
  box-shadow: 0 15px 35px rgba(20, 56, 96, .12);
}

.tlc-hero-content {
  padding: 36px 38px;
  position: relative;
  z-index: 1;
}

.tlc-hero-label {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: #a9d6ff;
  font-size: 10px;
  letter-spacing: 1.5px;
  font-weight: 800;
}

.tlc-google-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #36d59b;
  box-shadow: 0 0 0 4px rgba(54,213,155,.14);
}

.tlc-hero h2 {
  margin: 20px 0 10px;
  font-size: clamp(25px, 3vw, 35px);
  letter-spacing: -.9px;
}

.tlc-hero-content > p {
  max-width: 570px;
  color: #c1d6ed;
  line-height: 1.7;
  font-size: 13px;
}

.tlc-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 11px;
  margin-top: 23px;
}

.tlc-primary,
.tlc-copy {
  min-height: 45px;
  padding: 0 17px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  transition: .2s;
}

.tlc-primary {
  border: 0;
  color: #14365c;
  background: #fff;
}

.tlc-primary:hover:not(:disabled) {
  background: #dceeff;
  transform: translateY(-1px);
}

.tlc-copy {
  border: 1px solid rgba(255,255,255,.25);
  background: rgba(255,255,255,.08);
  color: #fff;
}

.tlc-copy:hover:not(:disabled) {
  background: rgba(255,255,255,.16);
}

.tlc-primary:disabled,
.tlc-copy:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.tlc-link-preview {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #c5d9ed;
  font-size: 11px;
  margin-top: 17px;
  overflow-wrap: anywhere;
}

.tlc-hero-visual {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  background: radial-gradient(circle, rgba(89,174,245,.22), transparent 67%);
}

.tlc-visual-circle {
  width: 155px;
  height: 155px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #bce1ff;
  border: 1px solid rgba(181,221,255,.25);
  background: rgba(255,255,255,.07);
  box-shadow: 0 0 0 19px rgba(255,255,255,.025),
              0 0 0 40px rgba(255,255,255,.018);
}

.tlc-visual-caption {
  display: flex;
  align-items: center;
  gap: 9px;
  color: #c2d8ee;
  font-size: 11px;
}

.tlc-meet-warning {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  color: #ffdfaa;
  font-size: 12px;
  line-height: 1.6;
  max-width: 580px;
  margin-top: 18px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(255, 179, 71, .12);
  border: 1px solid rgba(255, 179, 71, .25);
}

.tlc-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin: 20px 0;
}

.tlc-stat-card {
  background: #fff;
  border: 1px solid #e7edf4;
  border-radius: 16px;
  padding: 19px;
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.tlc-stat-icon {
  width: 45px;
  height: 45px;
  border-radius: 13px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
}

.tlc-stat-icon.blue {
  color: #2678d7;
  background: #e8f2ff;
}

.tlc-stat-icon.green {
  color: #169b6b;
  background: #e5f8ef;
}

.tlc-stat-icon.purple {
  color: #8156d9;
  background: #f0eaff;
}

.tlc-stat-card span,
.tlc-stat-card strong,
.tlc-stat-card small {
  display: block;
}

.tlc-stat-card span {
  font-size: 11px;
  color: #8492a5;
  margin-bottom: 5px;
}

.tlc-stat-card strong {
  font-size: 22px;
  color: #1a2c45;
}

.tlc-stat-card .tlc-stat-status,
.tlc-stat-card .tlc-stat-date {
  font-size: 14px;
}

.tlc-stat-card small {
  margin-top: 5px;
  font-size: 10px;
  color: #a1adbb;
}

.tlc-details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 17px;
  margin-bottom: 20px;
}

.tlc-panel {
  background: #fff;
  border: 1px solid #e6edf4;
  border-radius: 17px;
  padding: 23px;
}

.tlc-panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  color: #347fc9;
  margin-bottom: 19px;
}

.tlc-panel-heading h3,
.tlc-attendance-title h3 {
  color: #1c304a;
  font-size: 15px;
  margin: 0;
}

.tlc-panel-heading p,
.tlc-attendance-title p {
  color: #8b98a9;
  font-size: 11px;
  margin: 6px 0 0;
  line-height: 1.5;
}

.tlc-detail-row {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 13px 0;
  border-bottom: 1px solid #f0f3f7;
  font-size: 12px;
}

.tlc-detail-row:last-child {
  border-bottom: 0;
}

.tlc-detail-row span {
  color: #8a98a9;
}

.tlc-detail-row strong {
  color: #263a54;
  text-align: right;
  overflow-wrap: anywhere;
}

.tlc-start-button,
.tlc-end-button {
  width: 100%;
  min-height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  border: 0;
  border-radius: 10px;
  font-weight: 800;
  font-size: 12px;
  cursor: pointer;
}

.tlc-start-button {
  background: #137bdb;
  color: #fff;
}

.tlc-start-button:hover:not(:disabled) {
  background: #0868c1;
}

.tlc-end-button {
  background: #fff0f0;
  color: #d13e4b;
  border: 1px solid #ffd6d9;
}

.tlc-end-button:hover:not(:disabled) {
  background: #ffe3e5;
}

.tlc-start-button:disabled,
.tlc-end-button:disabled {
  opacity: .6;
  cursor: not-allowed;
}

.tlc-control-note {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  color: #8b98a8;
  background: #f5f8fc;
  border-radius: 10px;
  padding: 12px;
  font-size: 10px;
  line-height: 1.6;
  margin-top: 15px;
}

.tlc-ended-message {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 14px;
  border-radius: 10px;
  background: #e9f8f0;
  color: #168153;
  font-size: 12px;
  font-weight: 700;
}

.tlc-attendance-panel {
  padding: 24px;
}

.tlc-attendance-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 23px;
}

.tlc-attendance-title {
  display: flex;
  align-items: center;
  gap: 13px;
}

.tlc-attendance-icon {
  width: 43px;
  height: 43px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: #eaf3ff;
  color: #2878d2;
}

.tlc-attendance-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.tlc-count {
  font-size: 11px;
  font-weight: 800;
  color: #2475ce;
  background: #eaf3ff;
  padding: 8px 12px;
  border-radius: 20px;
  white-space: nowrap;
}

.tlc-refresh-icon {
  width: 36px;
  height: 36px;
}

.tlc-spinning {
  animation: tlc-spin 1s linear infinite;
}

.tlc-empty {
  min-height: 210px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 25px;
  color: #8190a4;
}

.tlc-empty-icon {
  width: 58px;
  height: 58px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #7b9dc3;
  background: #eff5fc;
  margin-bottom: 14px;
}

.tlc-empty h4 {
  margin: 0;
  color: #30445d;
  font-size: 14px;
}

.tlc-empty p {
  max-width: 430px;
  font-size: 11px;
  line-height: 1.7;
  margin: 8px 0 0;
  color: #93a0b0;
}

.tlc-table-wrap {
  overflow-x: auto;
}

.tlc-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  min-width: 650px;
}

.tlc-table th {
  background: #f6f8fb;
  color: #8291a4;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: .6px;
  padding: 14px;
  font-weight: 800;
}

.tlc-table th:first-child {
  border-radius: 9px 0 0 9px;
}

.tlc-table th:last-child {
  border-radius: 0 9px 9px 0;
}

.tlc-table td {
  border-bottom: 1px solid #edf1f6;
  padding: 14px;
  color: #64758b;
  font-size: 11px;
}

.tlc-student-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.tlc-student-cell strong {
  color: #293e58;
  font-size: 12px;
}

.tlc-student-avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #eaf3ff;
  color: #2877d3;
  font-weight: 800;
  font-size: 12px;
}

.tlc-recorded {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #168458;
  background: #e7f8ef;
  padding: 6px 9px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 800;
}

.tlc-attendance-footnote {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 17px;
  color: #98a4b3;
  font-size: 10px;
}

.tlc-secondary {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #dce5ef;
  border-radius: 9px;
  padding: 11px 16px;
  background: #fff;
  color: #30445d;
  cursor: pointer;
}

@media (max-width: 850px) {
  .tlc-hero {
    grid-template-columns: 1fr;
  }

  .tlc-hero-visual {
    display: none;
  }

  .tlc-stats {
    grid-template-columns: 1fr;
  }

  .tlc-details-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .tlc-header {
    padding: 12px 16px;
    gap: 10px;
  }

  .tlc-brand span {
    display: none;
  }

  .tlc-header-status {
    font-size: 10px;
    padding: 8px 10px;
  }

  .tlc-main {
    padding: 25px 15px 45px;
  }

  .tlc-heading {
    align-items: flex-start;
  }

  .tlc-heading h1 {
    font-size: 25px;
  }

  .tlc-refresh {
    padding: 10px;
    font-size: 0;
  }

  .tlc-hero {
    border-radius: 16px;
  }

  .tlc-hero-content {
    padding: 25px 20px;
  }

  .tlc-hero h2 {
    font-size: 27px;
  }

  .tlc-hero-actions {
    flex-direction: column;
  }

  .tlc-primary,
  .tlc-copy {
    width: 100%;
  }

  .tlc-panel {
    padding: 18px;
  }

  .tlc-attendance-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .tlc-attendance-actions {
    width: 100%;
    justify-content: space-between;
  }
}
`;
