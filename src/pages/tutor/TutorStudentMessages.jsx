
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion, AnimatePresence } from "framer-motion";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  UserRound,
  X,
  AlertCircle,
  Clock,
  GraduationCap,
  ExternalLink,
  Menu,
} from "lucide-react";

// ============================================================
// CONFIGURATION
// ============================================================

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const GROUP_CHAT_ENDPOINT =
  "/api/academy/tutor/class-group/messages";

const CLASSES_ENDPOINT =
  "/api/academy/tutor/class-group/classes";

const POLLING_INTERVAL = 4000;

// ============================================================
// TUTOR INFORMATION
// ============================================================

function getTutorInfo() {
  const storageKeys = [
    "scholiqen_academy_user",
    "scholiqen_tutor_user",
    "academy_tutor_user",
    "tutor_user",
    "scholiqen_user",
    "academy_user",
    "tutor",
  ];

  let tutor = {};

  for (const key of storageKeys) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      try {
        const parsed = JSON.parse(raw);

        if (parsed && typeof parsed === "object") {
          tutor = {
            ...tutor,
            ...parsed,
            ...(parsed.tutor || {}),
            ...(parsed.user || {}),
          };
        }
      } catch {
        // Ignore invalid JSON.
      }
    } catch {
      // Ignore storage errors.
    }
  }

  const referenceKeys = [
    "tutorReference",
    "tutor_reference",
    "reference",
    "applicationReference",
    "application_reference",
  ];

  let reference = "";

  for (const key of referenceKeys) {
    if (tutor[key]) {
      reference = String(tutor[key]);
      break;
    }
  }

  if (!reference) {
    for (const key of storageKeys) {
      try {
        const raw = localStorage.getItem(key);

        if (!raw) continue;

        try {
          const parsed = JSON.parse(raw);

          reference =
            parsed?.tutorReference ||
            parsed?.tutor_reference ||
            parsed?.reference ||
            parsed?.applicationReference ||
            parsed?.application_reference ||
            parsed?.tutor?.reference ||
            parsed?.tutor?.tutorReference ||
            parsed?.user?.reference ||
            parsed?.user?.tutorReference ||
            "";

          if (reference) break;
        } catch {
          // Ignore invalid JSON.
        }
      } catch {
        // Ignore storage errors.
      }
    }
  }

  const name =
    tutor.fullName ||
    tutor.full_name ||
    tutor.name ||
    tutor.tutorName ||
    tutor.tutor_name ||
    [tutor.firstName, tutor.lastName]
      .filter(Boolean)
      .join(" ") ||
    [tutor.first_name, tutor.last_name]
      .filter(Boolean)
      .join(" ") ||
    "Tutor";

  return {
    reference: String(reference || ""),
    name: String(name),
    avatar:
      tutor.avatar ||
      tutor.profileImage ||
      tutor.profile_image ||
      tutor.photo ||
      "",
  };
}

// ============================================================
// TOKEN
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
// API HELPER
// ============================================================

async function apiFetch(endpoint, options = {}) {
  const tutor = getTutorInfo();
  const token = getAcademyToken();

  const headers = {
    Accept: "application/json",
    ...(options.body
      ? {
          "Content-Type": "application/json",
        }
      : {}),
    ...(options.headers || {}),
  };

  if (tutor.reference) {
    headers["x-tutor-reference"] = tutor.reference;
    headers["x-tutor-ref"] = tutor.reference;
    headers["x-academy-tutor-reference"] = tutor.reference;
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
      credentials: "include",
    }
  );

  const contentType =
    response.headers.get("content-type") || "";

  let data;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const responseText = await response.text();

    data = {
      message: responseText,
    };
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        `Request failed (${response.status})`
    );
  }

  return data;
}

// ============================================================
// NORMALIZE CLASS
// ============================================================

function normalizeClass(item) {
  if (!item) return null;

  const name =
    item.name ||
    item.className ||
    item.class_name ||
    item.grade ||
    "";

  if (!name) return null;

  return {
    id:
      item.id ||
      item.classId ||
      item.class_id ||
      String(name).toLowerCase(),

    name: String(name),

    className: String(
      item.className ||
      item.class_name ||
      item.name ||
      name
    ),
  };
}

// ============================================================
// NORMALIZE MEMBER
// ============================================================

function normalizeMember(item) {
  const role = String(
    item.role ||
      item.senderRole ||
      item.sender_role ||
      item.userType ||
      item.user_type ||
      "student"
  ).toLowerCase();

  return {
    id:
      item.id ||
      item.userId ||
      item.user_id ||
      item.studentId ||
      item.student_id ||
      item.reference ||
      item.studentReference ||
      item.student_reference ||
      item.name ||
      item.fullName ||
      `member-${Math.random()}`,

    name:
      item.name ||
      item.fullName ||
      item.full_name ||
      item.studentName ||
      item.student_name ||
      "Student",

    role,

    reference:
      item.reference ||
      item.studentReference ||
      item.student_reference ||
      item.senderReference ||
      item.sender_reference ||
      "",

    avatar:
      item.avatar ||
      item.profileImage ||
      item.profile_image ||
      item.photo ||
      "",
  };
}

// ============================================================
// NORMALIZE MESSAGE
// ============================================================

function normalizeMessage(item) {
  const attachment =
    item.attachment ||
    (item.attachment_url
      ? {
          name:
            item.attachment_name ||
            "Document.pdf",
          url: item.attachment_url,
          mimeType:
            item.attachment_mime ||
            "application/pdf",
          size: Number(
            item.attachment_size || 0
          ),
        }
      : null);

  return {
    id:
      item.id ||
      item.messageId ||
      item.message_id ||
      item.uuid ||
      `${Date.now()}-${Math.random()}`,

    senderId:
      item.senderId ||
      item.sender_id ||
      item.senderReference ||
      item.sender_reference ||
      "",

    senderName:
      item.senderName ||
      item.sender_name ||
      item.name ||
      "Student",

    senderRole: String(
      item.senderRole ||
        item.sender_role ||
        item.role ||
        "student"
    ).toLowerCase(),

    message:
      item.message ||
      item.content ||
      item.body ||
      item.text ||
      "",

    attachment,

    createdAt:
      item.createdAt ||
      item.created_at ||
      item.timestamp ||
      item.sentAt ||
      item.sent_at ||
      null,
  };
}

// ============================================================
// DATE HELPERS
// ============================================================

function formatTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(value) {
  if (!value) return "Today";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Today";
  }

  const now = new Date();

  if (date.toDateString() === now.toDateString()) {
    return "Today";
  }

  const yesterday = new Date(now);

  yesterday.setDate(now.getDate() - 1);

  if (
    date.toDateString() ===
    yesterday.toDateString()
  ) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function getDateKey(value) {
  if (!value) return "unknown";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "unknown";
  }

  return date.toDateString();
}

// ============================================================
// FILE HELPERS
// ============================================================

function getAttachmentUrl(url) {
  if (!url) return "";

  if (
    url.startsWith("http://") ||
    url.startsWith("https://")
  ) {
    return url;
  }

  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function formatFileSize(bytes) {
  const size = Number(bytes || 0);

  if (!size) return "";

  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

// ============================================================
// AVATAR
// ============================================================

function Avatar({
  name,
  image,
  size = "h-10 w-10",
}) {
  if (image) {
    return (
      <img
        src={image}
        alt={name || "Student"}
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-400`}
    >
      <UserRound className="h-5 w-5" />
    </div>
  );
}

// ============================================================
// PDF ATTACHMENT
// ============================================================

function AttachmentCard({ attachment }) {
  if (!attachment?.url) return null;

  const url = getAttachmentUrl(attachment.url);

  return (
    <div className="mt-3 min-w-0 rounded-xl border border-slate-700/80 bg-slate-950/70 p-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
          <FileText className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-slate-200">
            {attachment.name || "Document.pdf"}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            PDF document
            {attachment.size
              ? ` · ${formatFileSize(attachment.size)}`
              : ""}
          </p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] font-medium text-slate-300 transition hover:border-cyan-500/30 hover:bg-slate-700 hover:text-white"
        >
          <Eye className="h-3.5 w-3.5" />
          View PDF
          <ExternalLink className="h-3 w-3" />
        </a>

        <a
          href={url}
          download={attachment.name || "Document.pdf"}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-[11px] font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </a>
      </div>
    </div>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export default function TutorStudentMessages() {
  const tutor = useMemo(
    () => getTutorInfo(),
    []
  );

  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [classes, setClasses] = useState([]);

  const [selectedClass, setSelectedClass] =
    useState(null);

  const [members, setMembers] = useState([]);

  const [messages, setMessages] = useState([]);

  const [classSearch, setClassSearch] = useState("");

  const [memberSearch, setMemberSearch] = useState("");

  const [loadingClasses, setLoadingClasses] =
    useState(true);

  const [loadingMessages, setLoadingMessages] =
    useState(false);

  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] =
    useState(null);

  const [showMembers, setShowMembers] =
    useState(false);

  const [mobileView, setMobileView] =
    useState("classes");

  const [refreshing, setRefreshing] =
    useState(false);

  const messagesEndRef = useRef(null);

  const selectedClassRef = useRef(null);

  const requestIdRef = useRef(0);

  // ----------------------------------------------------------
  // LOAD REGISTERED CLASSES
  // ----------------------------------------------------------

  const loadClasses = useCallback(
    async () => {
      setLoadingClasses(true);
      setError("");

      try {
        if (!tutor.reference) {
          throw new Error(
            "Tutor reference was not found. Please sign in again."
          );
        }

        const response = await apiFetch(
          CLASSES_ENDPOINT
        );

        const classData =
          response?.classes ||
          response?.data?.classes ||
          [];

        const normalized = Array.isArray(classData)
          ? classData
              .map(normalizeClass)
              .filter(Boolean)
          : [];

        // Remove duplicate classes.
        const unique = new Map();

        normalized.forEach((item) => {
          unique.set(
            item.name.trim().toLowerCase(),
            item
          );
        });

        const result = Array.from(
          unique.values()
        );

        setClasses(result);

        setSelectedClass((previous) => {
          if (!result.length) return null;

          if (previous) {
            const existing = result.find(
              (item) =>
                item.name.toLowerCase() ===
                previous.name.toLowerCase()
            );

            if (existing) return existing;
          }

          return result[0];
        });
      } catch (err) {
        console.error(
          "Tutor registered classes error:",
          err
        );

        setError(
          err?.message ||
            "Unable to load your registered classes."
        );

        setClasses([]);
        setSelectedClass(null);
      } finally {
        setLoadingClasses(false);
      }
    },
    [tutor.reference]
  );

  // ----------------------------------------------------------
  // INITIAL CLASS LOAD
  // ----------------------------------------------------------

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  // Keep selected class ref updated.
  useEffect(() => {
    selectedClassRef.current = selectedClass;
  }, [selectedClass]);

  // ----------------------------------------------------------
  // LOAD SELECTED CLASS MESSAGES
  // ----------------------------------------------------------

  const loadGroupData = useCallback(
    async ({
      silent = false,
      classOverride = null,
    } = {}) => {
      const currentClass =
        classOverride || selectedClassRef.current;

      if (!currentClass?.name) {
        setMembers([]);
        setMessages([]);
        return;
      }

      const requestId = ++requestIdRef.current;

      if (!silent) {
        setLoadingMessages(true);
      }

      try {
        const endpoint =
          `${GROUP_CHAT_ENDPOINT}?className=${encodeURIComponent(
            currentClass.name
          )}`;

        const response = await apiFetch(endpoint);

        // Ignore stale responses from another class.
        if (requestId !== requestIdRef.current) {
          return;
        }

        const groupData =
          response?.group ||
          response?.classGroup ||
          response?.class_group ||
          response?.data?.group ||
          null;

        const memberData =
          response?.members ||
          response?.participants ||
          response?.students ||
          response?.data?.members ||
          [];

        const messageData =
          response?.messages ||
          response?.data?.messages ||
          [];

        const normalizedMembers = Array.isArray(
          memberData
        )
          ? memberData
              .map(normalizeMember)
              .filter(
                (member) =>
                  ![
                    "tutor",
                    "teacher",
                    "admin",
                    "admin_tutor",
                    "instructor",
                  ].includes(member.role)
              )
          : [];

        const normalizedMessages = Array.isArray(
          messageData
        )
          ? messageData
              .map(normalizeMessage)
              .filter(
                (message) =>
                  ![
                    "tutor",
                    "teacher",
                    "admin",
                    "admin_tutor",
                    "instructor",
                  ].includes(message.senderRole)
              )
          : [];

        setMembers(normalizedMembers);

        setMessages(normalizedMessages);

        setLastUpdated(new Date());

        setError("");
      } catch (err) {
        console.error(
          "Tutor class group monitoring error:",
          err
        );

        if (
          !silent &&
          requestId === requestIdRef.current
        ) {
          setError(
            err?.message ||
              "Unable to load this class discussion."
          );
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoadingMessages(false);
        }
      }
    },
    []
  );

  // ----------------------------------------------------------
  // SELECT CLASS
  // ----------------------------------------------------------

  const handleSelectClass = useCallback(
    (classItem) => {
      if (!classItem) return;

      requestIdRef.current += 1;

      selectedClassRef.current = classItem;

      setSelectedClass(classItem);

      setMembers([]);
      setMessages([]);

      setError("");

      setMobileView("chat");

      loadGroupData({
        classOverride: classItem,
      });
    },
    [loadGroupData]
  );

  // ----------------------------------------------------------
  // LOAD WHEN SELECTED CLASS CHANGES
  // ----------------------------------------------------------

  useEffect(() => {
    if (!selectedClass?.name) return;

    loadGroupData({
      classOverride: selectedClass,
    });
  }, [selectedClass, loadGroupData]);

  // ----------------------------------------------------------
  // AUTO REFRESH
  // ----------------------------------------------------------

  useEffect(() => {
    if (!selectedClass?.name) return;

    const interval = setInterval(() => {
      loadGroupData({
        silent: true,
        classOverride: selectedClass,
      });
    }, POLLING_INTERVAL);

    return () => clearInterval(interval);
  }, [selectedClass, loadGroupData]);

  // ----------------------------------------------------------
  // AUTO SCROLL
  // ----------------------------------------------------------

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  // ----------------------------------------------------------
  // MANUAL REFRESH
  // ----------------------------------------------------------

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      if (selectedClass) {
        await loadGroupData({
          classOverride: selectedClass,
        });
      } else {
        await loadClasses();
      }
    } finally {
      setRefreshing(false);
    }
  };

  // ----------------------------------------------------------
  // FILTER CLASSES
  // ----------------------------------------------------------

  const filteredClasses = useMemo(() => {
    const query = classSearch.trim().toLowerCase();

    if (!query) return classes;

    return classes.filter((item) =>
      item.name.toLowerCase().includes(query)
    );
  }, [classes, classSearch]);

  // ----------------------------------------------------------
  // FILTER MEMBERS
  // ----------------------------------------------------------

  const filteredMembers = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();

    if (!query) return members;

    return members.filter((member) => {
      return (
        member.name.toLowerCase().includes(query) ||
        String(member.reference)
          .toLowerCase()
          .includes(query)
      );
    });
  }, [members, memberSearch]);

  // ----------------------------------------------------------
  // GROUP MESSAGES BY DATE
  // ----------------------------------------------------------

  const groupedMessages = useMemo(() => {
    const groups = [];

    let currentDate = null;

    messages.forEach((message) => {
      const dateKey = getDateKey(
        message.createdAt
      );

      if (dateKey !== currentDate) {
        currentDate = dateKey;

        groups.push({
          type: "date",
          key: dateKey,
          label: formatDate(message.createdAt),
        });
      }

      groups.push({
        type: "message",
        message,
      });
    });

    return groups;
  }, [messages]);

  // ----------------------------------------------------------
  // CLASS MESSAGE COUNTS
  // ----------------------------------------------------------

  const messageCount = messages.length;

  const studentCount = members.length;

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <div className="min-h-screen bg-[#020617] p-3 text-white sm:p-4 md:p-6">
      <div className="mx-auto max-w-[1600px]">

        {/* ==================================================
            PAGE HEADER
        ================================================== */}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/10">
              <MessageCircle className="h-6 w-6 text-cyan-400" />
            </div>

            <div>
              <h1 className="text-xl font-bold sm:text-2xl">
                Class Group Monitoring
              </h1>

              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Monitor discussions across your registered classes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />

              <span className="text-[11px] font-medium text-emerald-400">
                Monitoring mode
              </span>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || loadingClasses}
              title="Refresh"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  refreshing
                    ? "animate-spin"
                    : ""
                }`}
              />
            </button>
          </div>
        </div>

        {/* ==================================================
            ERROR
        ================================================== */}

        {error && (
          <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

            <span className="flex-1">
              {error}
            </span>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ==================================================
            MAIN LAYOUT
        ================================================== */}

        <div className="grid min-h-[650px] grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">

          {/* ================================================
              REGISTERED CLASSES SIDEBAR
          ================================================ */}

          <aside
            className={`${
              mobileView === "chat"
                ? "hidden lg:flex"
                : "flex"
            } flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1120]`}
          >
            {/* SIDEBAR HEADER */}

            <div className="border-b border-slate-800 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-cyan-400" />

                  <h2 className="text-sm font-semibold">
                    My Classes
                  </h2>
                </div>

                <span className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-400">
                  {classes.length}
                </span>
              </div>

              <p className="mt-2 text-[11px] leading-5 text-slate-500">
                Select a registered class to monitor its student discussion.
              </p>
            </div>

            {/* CLASS SEARCH */}

            <div className="border-b border-slate-800 p-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                <input
                  type="text"
                  value={classSearch}
                  onChange={(event) =>
                    setClassSearch(event.target.value)
                  }
                  placeholder="Search your classes..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-3 text-xs text-white outline-none placeholder:text-slate-600 focus:border-cyan-500/40"
                />
              </div>
            </div>

            {/* CLASS LIST */}

            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {loadingClasses ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />

                  <p className="mt-3 text-xs text-slate-500">
                    Loading registered classes...
                  </p>
                </div>
              ) : filteredClasses.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <GraduationCap className="mx-auto h-8 w-8 text-slate-700" />

                  <p className="mt-3 text-xs font-medium text-slate-400">
                    {classes.length === 0
                      ? "No registered classes found"
                      : "No matching classes"}
                  </p>

                  <p className="mt-2 text-[10px] leading-5 text-slate-600">
                    Your registered teaching assignments will appear here.
                  </p>
                </div>
              ) : (
                filteredClasses.map((item) => {
                  const active =
                    selectedClass?.name === item.name;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        handleSelectClass(item)
                      }
                      className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-cyan-500/30 bg-cyan-500/10"
                          : "border-transparent bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          active
                            ? "bg-cyan-500/15 text-cyan-400"
                            : "bg-slate-800 text-slate-500"
                        }`}
                      >
                        <GraduationCap className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-xs font-semibold ${
                            active
                              ? "text-cyan-300"
                              : "text-slate-300"
                          }`}
                        >
                          {item.name}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-500">
                          Class group discussion
                        </p>
                      </div>

                      <ChevronRight
                        className={`h-4 w-4 shrink-0 transition ${
                          active
                            ? "text-cyan-400"
                            : "text-slate-600 group-hover:text-slate-300"
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* TUTOR PROFILE */}

            <div className="border-t border-slate-800 p-3">
              <div className="flex items-center gap-3 rounded-xl bg-slate-900/70 p-3">
                <Avatar
                  name={tutor.name}
                  image={tutor.avatar}
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">
                    {tutor.name}
                  </p>

                  <p className="mt-1 flex items-center gap-1 text-[10px] text-cyan-400">
                    <ShieldCheck className="h-3 w-3" />
                    Tutor · Monitor
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* ================================================
              CHAT MONITORING PANEL
          ================================================ */}

          <main
            className={`${
              mobileView === "classes"
                ? "hidden lg:flex"
                : "flex"
            } min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1120]`}
          >
            {/* CHAT HEADER */}

            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-3 py-4 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setMobileView("classes")
                  }
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10">
                  <Users className="h-5 w-5 text-cyan-400" />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-white sm:text-base">
                    {selectedClass?.name ||
                      "Select a class"}
                  </h2>

                  <p className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                    <span>
                      {studentCount} students
                    </span>

                    <span>·</span>

                    <span>
                      {messageCount} messages
                    </span>

                    <span>·</span>

                    <span className="text-emerald-400">
                      Live monitoring
                    </span>
                  </p>
                </div>
              </div>

              {selectedClass && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setShowMembers((previous) => !previous)
                    }
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] transition ${
                      showMembers
                        ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                        : "border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                    }`}
                  >
                    <Users className="h-4 w-4" />

                    <span className="hidden sm:inline">
                      Students
                    </span>

                    <span>{studentCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing || loadingMessages}
                    title="Refresh discussion"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        refreshing || loadingMessages
                          ? "animate-spin"
                          : ""
                      }`}
                    />
                  </button>
                </div>
              )}
            </header>

            {/* MONITORING NOTICE */}

            {selectedClass && (
              <div className="flex items-center gap-2 border-b border-emerald-500/10 bg-emerald-500/[0.04] px-4 py-2.5 sm:px-5">
                <Eye className="h-3.5 w-3.5 shrink-0 text-emerald-400" />

                <p className="text-[10px] leading-5 text-slate-400">
                  You are viewing the student discussion for{" "}
                  <span className="font-semibold text-emerald-400">
                    {selectedClass.name}
                  </span>
                  . This is a read-only monitoring view.
                </p>

                <CheckCircle2 className="ml-auto h-3.5 w-3.5 shrink-0 text-emerald-500" />
              </div>
            )}

            {/* MAIN CONTENT */}

            <div className="flex min-h-0 flex-1">
              {/* MESSAGES */}

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5">

                  {!selectedClass ? (
                    <div className="flex h-full min-h-[400px] flex-col items-center justify-center px-5 text-center">
                      <div className="flex h-20 w-20 items-center justify-center rounded-3xl border border-cyan-500/10 bg-cyan-500/10">
                        <BookOpen className="h-9 w-9 text-cyan-400" />
                      </div>

                      <h3 className="mt-5 text-base font-semibold text-slate-200">
                        Select a registered class
                      </h3>

                      <p className="mt-2 max-w-xs text-xs leading-6 text-slate-500">
                        Choose one of your registered classes from the sidebar to monitor its student group discussion.
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          setMobileView("classes")
                        }
                        className="mt-5 flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-500 lg:hidden"
                      >
                        <BookOpen className="h-4 w-4" />
                        View my classes
                      </button>
                    </div>
                  ) : loadingMessages &&
                    messages.length === 0 ? (
                    <div className="flex h-full min-h-[350px] flex-col items-center justify-center">
                      <Loader2 className="h-7 w-7 animate-spin text-cyan-400" />

                      <p className="mt-3 text-xs text-slate-500">
                        Loading {selectedClass.name} discussion...
                      </p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full min-h-[350px] flex-col items-center justify-center px-5 text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
                        <MessageCircle className="h-8 w-8 text-slate-600" />
                      </div>

                      <h3 className="mt-4 text-sm font-semibold text-slate-300">
                        No student messages yet
                      </h3>

                      <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                        Messages sent by students in this class will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    groupedMessages.map((item, index) => {
                      if (item.type === "date") {
                        return (
                          <div
                            key={`date-${item.key}-${index}`}
                            className="flex justify-center py-2"
                          >
                            <span className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-[10px] text-slate-500">
                              {item.label}
                            </span>
                          </div>
                        );
                      }

                      const message = item.message;

                      return (
                        <motion.div
                          key={message.id}
                          initial={{
                            opacity: 0,
                            y: 5,
                          }}
                          animate={{
                            opacity: 1,
                            y: 0,
                          }}
                          className="flex justify-start"
                        >
                          <div className="flex max-w-[95%] gap-2 sm:max-w-[85%]">
                            <Avatar
                              name={message.senderName}
                              size="h-8 w-8"
                            />

                            <div className="min-w-0">
                              {/* SENDER */}

                              <div className="mb-1 flex items-center gap-2">
                                <span className="text-[10px] font-semibold text-slate-300">
                                  {message.senderName}
                                </span>

                                <span className="rounded-full border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[8px] text-slate-500">
                                  STUDENT
                                </span>
                              </div>

                              {/* MESSAGE */}

                              <div className="rounded-2xl rounded-bl-md border border-slate-800 bg-slate-800/90 px-3.5 py-3 text-slate-200">
                                {message.message && (
                                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                    {message.message}
                                  </p>
                                )}

                                {message.attachment && (
                                  <AttachmentCard
                                    attachment={message.attachment}
                                  />
                                )}

                                <div className="mt-2 flex items-center justify-end gap-1.5 text-[10px] text-slate-500">
                                  <Clock className="h-3 w-3" />

                                  <span>
                                    {formatTime(
                                      message.createdAt
                                    )}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* READ-ONLY FOOTER */}

                <div className="border-t border-slate-800 p-3 sm:p-4">
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/10 bg-emerald-500/[0.04] px-3 py-3">
                    <Eye className="h-4 w-4 text-emerald-400" />

                    <p className="text-[10px] text-slate-400">
                      You are monitoring this conversation as a tutor.
                    </p>
                  </div>
                </div>
              </div>

              {/* ============================================
                  STUDENT MEMBERS PANEL
              ============================================ */}

              <AnimatePresence>
                {showMembers && (
                  <motion.aside
                    initial={{
                      width: 0,
                      opacity: 0,
                    }}
                    animate={{
                      width: 250,
                      opacity: 1,
                    }}
                    exit={{
                      width: 0,
                      opacity: 0,
                    }}
                    className="hidden shrink-0 flex-col overflow-hidden border-l border-slate-800 bg-[#080e1b] lg:flex"
                  >
                    <div className="border-b border-slate-800 p-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-semibold">
                          Class Students
                        </h3>

                        <button
                          type="button"
                          onClick={() =>
                            setShowMembers(false)
                          }
                          className="rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {studentCount} students in this discussion
                      </p>
                    </div>

                    {/* SEARCH */}

                    <div className="p-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />

                        <input
                          type="text"
                          value={memberSearch}
                          onChange={(event) =>
                            setMemberSearch(
                              event.target.value
                            )
                          }
                          placeholder="Search students..."
                          className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-8 pr-2 text-[10px] text-white outline-none placeholder:text-slate-600 focus:border-cyan-500/40"
                        />
                      </div>
                    </div>

                    {/* STUDENT LIST */}

                    <div className="flex-1 space-y-1 overflow-y-auto p-2">
                      {filteredMembers.length === 0 ? (
                        <div className="px-3 py-10 text-center">
                          <Users className="mx-auto h-6 w-6 text-slate-700" />

                          <p className="mt-3 text-[10px] text-slate-500">
                            No students found
                          </p>
                        </div>
                      ) : (
                        filteredMembers.map(
                          (member, index) => (
                            <div
                              key={`${member.id}-${index}`}
                              className="flex items-center gap-2 rounded-lg px-2 py-2 transition hover:bg-slate-900"
                            >
                              <Avatar
                                name={member.name}
                                image={member.avatar}
                                size="h-8 w-8"
                              />

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[11px] font-medium text-slate-300">
                                  {member.name}
                                </p>

                                <p className="mt-0.5 text-[9px] text-slate-600">
                                  Student
                                </p>
                              </div>
                            </div>
                          )
                        )
                      )}
                    </div>

                    <div className="border-t border-slate-800 p-3">
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <ShieldCheck className="h-3.5 w-3.5 text-cyan-500" />

                        Student-only member list
                      </div>
                    </div>
                  </motion.aside>
                )}
              </AnimatePresence>
            </div>
          </main>
        </div>

        {/* ==================================================
            FOOTER STATUS
        ================================================== */}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

            <p className="text-[10px] text-slate-600">
              Automatic synchronization every 4 seconds
            </p>
          </div>

          <p className="text-[10px] text-slate-600">
            {lastUpdated
              ? `Last synced ${formatTime(lastUpdated)}`
              : "Waiting for synchronization"}
          </p>
        </div>
      </div>
    </div>
  );
}
