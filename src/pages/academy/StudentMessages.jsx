import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  ArrowLeft,
  FileText,
  Loader2,
  MessageCircle,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Users,
  UserRound,
  GraduationCap,
  X,
  Download,
} from "lucide-react";

import { motion } from "framer-motion";
import { useOutletContext } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const MESSAGES_ENDPOINT =
  `${API_URL}/api/academy/tutor/class-group/messages`;

const POLL_INTERVAL = 4000;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_PDF_SIZE = 20 * 1024 * 1024;

/* ==================================================
   STUDENT AUTHENTICATION
================================================== */

const getStudentToken = () => {
  if (typeof window === "undefined") return "";

  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "student_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);

      if (value && value.trim()) {
        return value.trim();
      }
    } catch {
      // Ignore storage errors.
    }
  }

  return "";
};

const readStoredStudent = () => {
  if (typeof window === "undefined") return {};

  const keys = [
    "scholiqen_academy_user",
    "academy_user",
    "student_user",
    "scholiqen_student",
    "student",
    "user",
  ];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      const parsed = JSON.parse(raw);

      if (parsed && typeof parsed === "object") {
        return (
          parsed.student ||
          parsed.user ||
          parsed.data ||
          parsed
        );
      }
    } catch {
      // Ignore malformed storage.
    }
  }

  return {};
};

const getStudentFromToken = (token) => {
  if (!token) return {};

  try {
    const payload = token.split(".")[1];

    if (!payload) return {};

    const normalized = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded =
      normalized +
      "=".repeat((4 - (normalized.length % 4)) % 4);

    const decoded = atob(padded);

    const json = decodeURIComponent(
      Array.from(decoded)
        .map((char) =>
          `%${char.charCodeAt(0)
            .toString(16)
            .padStart(2, "0")}`
        )
        .join("")
    );

    const data = JSON.parse(json);

    return data.student || data.user || data;
  } catch {
    return {};
  }
};

const getStudentName = (student) => {
  if (!student) return "Student";

  return (
    student.fullName ||
    student.full_name ||
    student.name ||
    `${student.firstName || ""} ${
      student.lastName || ""
    }`.trim() ||
    "Student"
  );
};

const getStudentClass = (student) => {
  if (!student) return "";

  return (
    student.studentClass ||
    student.student_class ||
    student.className ||
    student.class_name ||
    student.class ||
    student.grade ||
    student.level ||
    ""
  );
};

/* ==================================================
   ROLE HELPERS
================================================== */

const getRole = (value = "") =>
  String(value).trim().toLowerCase();

const isTutorRole = (role = "") => {
  const value = getRole(role);

  return (
    value.includes("tutor") ||
    value.includes("teacher") ||
    value.includes("admin") ||
    value.includes("instructor")
  );
};

const isStudentRole = (role = "") => {
  const value = getRole(role);

  return (
    !isTutorRole(value) &&
    (
      value === "" ||
      value.includes("student") ||
      value.includes("learner") ||
      value.includes("pupil")
    )
  );
};

/* ==================================================
   MESSAGE HELPERS
================================================== */

const normalizeMessage = (item, index = 0) => {
  const senderReference =
    item?.senderReference ||
    item?.sender_reference ||
    item?.senderId ||
    item?.sender_id ||
    item?.studentId ||
    item?.student_id ||
    "";

  const rawAttachment =
    item?.attachment ||
    item?.file ||
    item?.document ||
    null;

  const attachment =
    typeof rawAttachment === "string"
      ? {
          url: rawAttachment,
          name:
            rawAttachment.split("/").pop() ||
            "PDF document",
        }
      : rawAttachment
        ? {
            url:
              rawAttachment.url ||
              rawAttachment.fileUrl ||
              rawAttachment.file_url ||
              rawAttachment.path ||
              "",
            name:
              rawAttachment.name ||
              rawAttachment.originalName ||
              rawAttachment.original_name ||
              rawAttachment.filename ||
              "PDF document",
            mimeType:
              rawAttachment.mimeType ||
              rawAttachment.mime_type ||
              "application/pdf",
            size:
              rawAttachment.size ||
              rawAttachment.fileSize ||
              rawAttachment.file_size ||
              0,
          }
        : null;

  return {
    id: String(
      item?.id ||
      item?.messageId ||
      item?.message_id ||
      `message-${index}`
    ),

    senderId: String(senderReference),
    senderReference: String(senderReference),

    senderName:
      item?.senderName ||
      item?.sender_name ||
      item?.name ||
      item?.fullName ||
      item?.full_name ||
      "Classmate",

    senderRole:
      item?.senderRole ||
      item?.sender_role ||
      item?.role ||
      item?.senderType ||
      item?.sender_type ||
      "student",

    message:
      item?.message ||
      item?.content ||
      item?.body ||
      "",

    attachment,

    createdAt:
      item?.createdAt ||
      item?.created_at ||
      item?.timestamp ||
      new Date().toISOString(),

    type: item?.type || (attachment ? "file" : "text"),
    pending: Boolean(item?.pending),
    failed: Boolean(item?.failed),
  };
};

const mergeMessages = (serverMessages, currentMessages) => {
  const server = Array.isArray(serverMessages)
    ? serverMessages
        .map(normalizeMessage)
        .filter((item) => isStudentRole(item.senderRole))
    : [];

  const pending = currentMessages.filter(
    (item) => item.pending || item.failed
  );

  const serverIds = new Set(
    server.map((item) => String(item.id))
  );

  const retainedPending = pending.filter(
    (item) => !serverIds.has(String(item.id))
  );

  return [...server, ...retainedPending].sort(
    (a, b) =>
      new Date(a.createdAt).getTime() -
      new Date(b.createdAt).getTime()
  );
};

const formatTime = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

const formatFileSize = (bytes = 0) => {
  const size = Number(bytes);

  if (!size || Number.isNaN(size)) return "PDF";

  if (size < 1024) return `${size} B`;

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const getInitials = (name = "") => {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};/* ==================================================
   MAIN COMPONENT
================================================== */

export default function StudentMessages() {
  const outletContext = useOutletContext() || {};

  const contextStudent =
    outletContext.student ||
    outletContext.currentStudent ||
    outletContext.user ||
    outletContext.studentData ||
    {};

  const studentToken = getStudentToken();
  const storedStudent = readStoredStudent();
  const tokenStudent = getStudentFromToken(studentToken);

  const student =
    contextStudent && Object.keys(contextStudent).length
      ? contextStudent
      : Object.keys(storedStudent).length
        ? storedStudent
        : tokenStudent;

  const fallbackStudentName = getStudentName(student);
  const fallbackStudentClass = getStudentClass(student);

  const [group, setGroup] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [members, setMembers] = useState([]);

  const [message, setMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);

  const sendingRef = useRef(false);
  const loadingRef = useRef(false);
  const loadedRef = useRef(false);
  const mountedRef = useRef(true);
  const messageSequenceRef = useRef(0);

  /* ==================================================
     AUTH HEADERS
  ================================================== */

  const getHeaders = useCallback(
    (isMultipart = false) => {
      const headers = {};

      if (!isMultipart) {
        headers["Content-Type"] = "application/json";
      }

      if (studentToken) {
        headers.Authorization = `Bearer ${studentToken}`;
      }

      return headers;
    },
    [studentToken]
  );

  /* ==================================================
     RESPONSE HANDLER
  ================================================== */

  const readResponse = async (response) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      if (response.status === 401) {
        throw new Error(
          "Your student session has expired. Please sign in again."
        );
      }

      if (response.status === 403) {
        throw new Error(
          data.message ||
          "You are not enrolled in this class group."
        );
      }

      if (
        response.status === 413 ||
        response.status === 422
      ) {
        throw new Error(
          data.message ||
          "The PDF could not be uploaded. Check that it is a valid PDF under 20 MB."
        );
      }

      throw new Error(
        data.message ||
        data.error ||
        `Request failed (${response.status}).`
      );
    }

    return data;
  };

  /* ==================================================
     LOAD STUDENT CLASS GROUP
  ================================================== */

  const loadGroupMessages = useCallback(
    async (showLoading = false) => {
      if (loadingRef.current) return;

      if (!studentToken) {
        setLoading(false);
        setError(
          "Your student login token could not be found. Please sign in again."
        );
        return;
      }

      loadingRef.current = true;

      if (showLoading && mountedRef.current) {
        setLoading(true);
      }

      try {
        const response = await fetch(MESSAGES_ENDPOINT, {
          method: "GET",
          credentials: "include",
          headers: getHeaders(),
        });

        const data = await readResponse(response);

        if (!mountedRef.current) return;

        const groupData =
          data.group ||
          data.classGroup ||
          data.class_group ||
          {};

        const rawMessages =
          data.messages ||
          data.data ||
          [];

        const rawMembers =
          data.members ||
          data.participants ||
          groupData.members ||
          [];

        const serverUser =
          data.currentUser ||
          data.current_user ||
          {};

        setCurrentUser({
          reference: String(
            serverUser.reference ||
            serverUser.senderReference ||
            serverUser.sender_reference ||
            ""
          ),

          name:
            serverUser.name ||
            serverUser.fullName ||
            serverUser.full_name ||
            fallbackStudentName,

          role: "student",
        });

        setGroup({
          id:
            groupData.id ||
            groupData.groupId ||
            groupData.group_id ||
            groupData.classGroupId ||
            groupData.class_group_id ||
            "class-group",

          name:
            groupData.name ||
            groupData.groupName ||
            groupData.group_name ||
            groupData.className ||
            groupData.class_name ||
            fallbackStudentClass ||
            "My Class Group",

          className:
            groupData.className ||
            groupData.class_name ||
            fallbackStudentClass ||
            "",

          description:
            groupData.description ||
            "A space for students in your class to communicate and learn together.",
        });

        setMessages((current) =>
          mergeMessages(rawMessages, current)
        );

        const studentMembers = Array.isArray(rawMembers)
          ? rawMembers.filter((member) => {
              const role =
                member.role ||
                member.senderRole ||
                member.sender_role ||
                member.userType ||
                member.user_type ||
                "student";

              return isStudentRole(role);
            })
          : [];

        setMembers(studentMembers);

        setLastUpdated(new Date().toISOString());
        setError("");
        loadedRef.current = true;
      } catch (err) {
        console.error("STUDENT CLASS GROUP ERROR:", err);

        if (mountedRef.current) {
          setError(err.message);

          if (!loadedRef.current) {
            setGroup(null);
            setMessages([]);
          }
        }
      } finally {
        loadingRef.current = false;

        if (mountedRef.current) {
          setLoading(false);
        }
      }
    },
    [
      studentToken,
      getHeaders,
      fallbackStudentName,
      fallbackStudentClass,
    ]
  );

  /* ==================================================
     INITIAL LOAD AND POLLING
  ================================================== */

  useEffect(() => {
    mountedRef.current = true;

    loadGroupMessages(true);

    const interval = setInterval(() => {
      loadGroupMessages(false);
    }, POLL_INTERVAL);

    return () => {
      mountedRef.current = false;
      clearInterval(interval);
    };
  }, [loadGroupMessages]);

  /* ==================================================
     AUTO SCROLL
  ================================================== */

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages.length, mobileChatOpen]);

  /* ==================================================
     CURRENT STUDENT
  ================================================== */

  const currentUserReference = String(
    currentUser?.reference || ""
  );

  const currentUserName =
    currentUser?.name || fallbackStudentName;

  /* ==================================================
     FILTER CLASSMATES
  ================================================== */

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    const classmates = members.filter((member) => {
      const role =
        member.role ||
        member.senderRole ||
        member.sender_role ||
        "student";

      return isStudentRole(role);
    });

    if (!query) return classmates;

    return classmates.filter((member) => {
      const name =
        member.name ||
        member.fullName ||
        member.full_name ||
        member.studentName ||
        member.student_name ||
        "";

      return String(name).toLowerCase().includes(query);
    });
  }, [members, search]);

  /* ==================================================
     SELECT PDF
  ================================================== */

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Only PDF documents are allowed.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_PDF_SIZE) {
      setError("The PDF must not exceed 20 MB.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };
    /* ==================================================
     SEND MESSAGE
  ================================================== */

  const sendMessage = async () => {
    const trimmed = String(message || "").trim();
    const fileToSend = selectedFile;

    if (sendingRef.current) return;

    if (!group) {
      setError("Your class group is not available yet.");
      return;
    }

    if (!trimmed && !fileToSend) {
      setError("Type a message or attach a PDF before sending.");
      return;
    }

    if (!studentToken) {
      setError("Your login session is missing. Please sign in again.");
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError("Your message is too long. Maximum is 5,000 characters.");
      return;
    }

    if (fileToSend) {
      const isPdf =
        fileToSend.type === "application/pdf" ||
        fileToSend.name.toLowerCase().endsWith(".pdf");

      if (!isPdf) {
        setError("Only PDF documents are allowed.");
        return;
      }

      if (fileToSend.size > MAX_PDF_SIZE) {
        setError("The PDF must not exceed 20 MB.");
        return;
      }
    }

    const messageToSend =
      trimmed ||
      (fileToSend
        ? `Shared a PDF document: ${fileToSend.name}`
        : "");

    if (!messageToSend) {
      setError("Type a message or attach a PDF before sending.");
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setError("");

    const tempId =
      `local-${Date.now()}-${++messageSequenceRef.current}`;

    const optimisticMessage = {
      id: tempId,
      senderId: currentUserReference,
      senderReference: currentUserReference,
      senderName: currentUserName,
      senderRole: "student",
      message: messageToSend,
      attachment: fileToSend
        ? {
            name: fileToSend.name,
            size: fileToSend.size,
            mimeType: "application/pdf",
            url: "",
          }
        : null,
      createdAt: new Date().toISOString(),
      type: fileToSend ? "file" : "text",
      pending: true,
      failed: false,
    };

    setMessages((current) => [...current, optimisticMessage]);
    setMessage("");

    try {
      // Always send FormData, including text-only messages.
      const formData = new FormData();

      formData.append("message", messageToSend);

      if (fileToSend) {
        formData.append(
          "attachment",
          fileToSend,
          fileToSend.name
        );
      }

      console.log("CLASS GROUP CHAT REQUEST:", {
        endpoint: MESSAGES_ENDPOINT,
        message: formData.get("message"),
        attachment: formData.get("attachment"),
        hasFile: formData.get("attachment") instanceof File,
        fileName: fileToSend?.name || null,
        fileSize: fileToSend?.size || null,
      });

      // Do not manually set multipart Content-Type.
      const headers = {};

      if (studentToken) {
        headers.Authorization = `Bearer ${studentToken}`;
      }

      const response = await fetch(MESSAGES_ENDPOINT, {
        method: "POST",
        credentials: "include",
        headers,
        body: formData,
      });

      const data = await readResponse(response);

      const savedMessage = normalizeMessage(
        data.message || data.data || data,
        0
      );

      setMessages((current) => {
        const withoutTemporary = current.filter(
          (item) => item.id !== tempId
        );

        if (!isStudentRole(savedMessage.senderRole)) {
          return withoutTemporary;
        }

        const alreadyExists = withoutTemporary.some(
          (item) =>
            String(item.id) === String(savedMessage.id)
        );

        if (alreadyExists) return withoutTemporary;

        return [
          ...withoutTemporary,
          {
            ...savedMessage,
            pending: false,
            failed: false,
          },
        ];
      });

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setError("");

      await loadGroupMessages(false);
    } catch (err) {
      console.error("SEND CLASS GROUP MESSAGE ERROR:", err);

      setMessages((current) =>
        current.map((item) =>
          item.id === tempId
            ? {
                ...item,
                failed: true,
                pending: false,
              }
            : item
        )
      );

      setError(err.message || "Unable to send message.");

      setMessage(trimmed);

      if (fileToSend) {
        setSelectedFile(fileToSend);
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
      inputRef.current?.focus();
    }
  };

  /* ==================================================
     RETRY MESSAGE
  ================================================== */

  const retryMessage = (item) => {
    if (!item || sendingRef.current) return;

    setMessage(item.message || "");

    if (item.attachment && !item.attachment.url) {
      setError(
        "Please select the PDF again before retrying the upload."
      );
    }

    setMessages((current) =>
      current.filter(
        (messageItem) => messageItem.id !== item.id
      )
    );

    inputRef.current?.focus();
  };

  /* ==================================================
     KEYBOARD
  ================================================== */

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  };

  /* ==================================================
     DATE DIVIDER
  ================================================== */

  const shouldShowDate = (current, previous) => {
    if (!previous) return true;

    const currentDate = new Date(
      current.createdAt
    ).toDateString();

    const previousDate = new Date(
      previous.createdAt
    ).toDateString();

    return currentDate !== previousDate;
  };

  /* ==================================================
     MESSAGE ATTACHMENT
  ================================================== */

  const renderAttachment = (attachment) => {
    if (!attachment) return null;

    const fileName =
      attachment.name || "PDF document";

    const fileUrl = attachment.url || "";

    return (
      <div className="mt-2 flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <FileText size={20} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold">
            {fileName}
          </p>

          <p className="mt-1 text-[10px] text-current opacity-60">
            PDF · {formatFileSize(attachment.size)}
          </p>
        </div>

        {fileUrl ? (
          <a
            href={
              fileUrl.startsWith("http")
                ? fileUrl
                : `${API_URL}${fileUrl.startsWith("/") ? "" : "/"}${fileUrl}`
            }
            target="_blank"
            rel="noopener noreferrer"
            download
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 transition hover:bg-slate-200"
            title="Open or download PDF"
          >
            <Download size={16} />
          </a>
        ) : (
          <span className="text-[10px] opacity-60">
            Uploading...
          </span>
        )}
      </div>
    );
  };

  /* ==================================================
     UI
  ================================================== */

  return (
    <div className="min-h-full bg-slate-50 text-slate-800">
      <div className="mx-auto flex h-[calc(100vh-80px)] max-w-7xl flex-col p-3 sm:p-5 lg:p-6">

        {/* PAGE HEADER */}

        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
              <Users size={22} className="text-blue-700" />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl font-bold sm:text-2xl">
                Class Group
              </h1>

              <p className="text-xs text-slate-500 sm:text-sm">
                Chat and share learning materials with your classmates.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setMobileChatOpen((value) => !value)
              }
              className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700 md:hidden"
            >
              {mobileChatOpen ? (
                <>
                  <Users size={15} />
                  Classmates
                </>
              ) : (
                <>
                  <MessageCircle size={15} />
                  Chat
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => loadGroupMessages(true)}
              disabled={loading}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />

              <span className="hidden sm:inline">
                Refresh
              </span>
            </button>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-3 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertCircle
              size={16}
              className="mt-0.5 shrink-0"
            />

            <span className="flex-1">
              {error}
            </span>

            <button
              type="button"
              onClick={() => loadGroupMessages(true)}
              className="shrink-0 underline"
            >
              Retry
            </button>
          </div>
        )}
                {/* MAIN CHAT */}

        <div className="flex min-h-0 flex-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">

          {/* CLASSMATES SIDEBAR */}

          <aside
            className={`w-full shrink-0 border-r border-slate-200 md:flex md:w-[300px] ${
              mobileChatOpen ? "hidden" : "flex"
            } flex-col`}
          >
            <div className="border-b border-slate-200 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-slate-100 text-blue-700">
                  <GraduationCap size={23} />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold">
                    {group?.name ||
                      fallbackStudentClass ||
                      "Class Group"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {group?.className ||
                      fallbackStudentClass ||
                      "Your classroom"}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                {group?.description ||
                  "A space for students in your class to communicate, ask questions and share documents."}
              </p>
            </div>

            {/* SEARCH CLASSMATES */}

            <div className="border-b border-slate-200 p-3">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Find a classmate..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-blue-300"
                />
              </div>
            </div>

            {/* STUDENT MEMBERS ONLY */}

            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between px-4 py-3">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Classmates
                </h3>

                <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-500">
                  {members.length}
                </span>
              </div>

              {loading ? (
                <div className="flex justify-center p-8 text-slate-500">
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                </div>
              ) : filteredMembers.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-500">
                  {members.length === 0
                    ? "No classmates were returned by the server."
                    : "No classmates found."}
                </div>
              ) : (
                filteredMembers.map((member, index) => {
                  const name =
                    member.name ||
                    member.fullName ||
                    member.full_name ||
                    member.studentName ||
                    member.student_name ||
                    "Classmate";

                  const memberId = String(
                    member.reference ||
                    member.senderReference ||
                    member.sender_reference ||
                    member.studentReference ||
                    member.student_reference ||
                    member.id ||
                    member.studentId ||
                    member.student_id ||
                    index
                  );

                  const isMe =
                    currentUserReference &&
                    memberId === currentUserReference;

                  return (
                    <div
                      key={`student-${memberId}`}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">
                        {getInitials(name) || (
                          <UserRound size={16} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {name}

                          {isMe && (
                            <span className="ml-1 text-slate-500">
                              (You)
                            </span>
                          )}
                        </p>

                        <p className="mt-0.5 text-[10px] text-slate-500">
                          Student
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* SIDEBAR FOOTER */}

            <div className="border-t border-slate-200 p-3">
              <div className="flex items-center gap-2 rounded-xl bg-blue-50 p-3">
                <Users
                  size={16}
                  className="shrink-0 text-blue-700"
                />

                <p className="text-[10px] leading-4 text-slate-500">
                  This conversation is for students enrolled in this class.
                </p>
              </div>
            </div>
          </aside>

          {/* CHAT AREA */}

          <section
            className={`min-w-0 flex-1 flex-col ${
              mobileChatOpen ? "flex" : "hidden"
            } md:flex`}
          >
            {!group && !loading ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-50 text-blue-700">
                  <Users size={30} />
                </div>

                <h2 className="mt-5 text-lg font-semibold">
                  Class group unavailable
                </h2>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Your class group could not be loaded. Please check your student login and class enrollment.
                </p>

                <button
                  type="button"
                  onClick={() => loadGroupMessages(true)}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw size={15} />
                  Try Again
                </button>
              </div>
            ) : (
              <>
                {/* CHAT TOP BAR */}

                <div className="flex items-center gap-3 border-b border-slate-200 p-3 sm:p-4">
                  <button
                    type="button"
                    onClick={() => setMobileChatOpen(false)}
                    className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 md:hidden"
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Users size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-bold">
                      {group?.name || "Class Group"}
                    </h2>

                    <div className="mt-1 flex items-center gap-2">
                      <span className="flex items-center gap-1 text-[10px] text-emerald-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Student discussion
                      </span>

                      <span className="text-slate-300">•</span>

                      <span className="text-[10px] text-slate-500">
                        {members.length} classmates
                      </span>
                    </div>
                  </div>
                </div>

                {/* MESSAGES */}

                <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/70 p-3 sm:p-5">
                  {loading && messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-slate-500">
                      <Loader2
                        size={20}
                        className="mr-2 animate-spin"
                      />
                      Loading class discussion...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-50 text-blue-700">
                        <MessageCircle size={30} />
                      </div>

                      <h3 className="mt-5 text-base font-semibold text-slate-800">
                        Start your class discussion
                      </h3>

                      <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                        Send a message, ask a question or share a PDF with your classmates.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((item, index) => {
                        const mine =
                          Boolean(currentUserReference) &&
                          String(item.senderId) ===
                            currentUserReference;

                        const previous = messages[index - 1];

                        return (
                          <React.Fragment key={item.id}>
                            {shouldShowDate(item, previous) && (
                              <div className="flex justify-center py-2">
                                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[10px] text-slate-500 shadow-sm">
                                  {formatDate(item.createdAt)}
                                </span>
                              </div>
                            )}

                            <motion.div
                              initial={{
                                opacity: 0,
                                y: 6,
                              }}
                              animate={{
                                opacity: 1,
                                y: 0,
                              }}
                              className={`flex ${
                                mine
                                  ? "justify-end"
                                  : "justify-start"
                              }`}
                            >
                              <div
                                className={`flex max-w-[90%] gap-2 sm:max-w-[75%] ${
                                  mine
                                    ? "flex-row-reverse"
                                    : "flex-row"
                                }`}
                              >
                                {!mine && (
                                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700">
                                    {getInitials(item.senderName)}
                                  </div>
                                )}

                                <div className="min-w-0">
                                  {!mine && (
                                    <div className="mb-1">
                                      <span className="text-[11px] font-semibold text-slate-500">
                                        {item.senderName}
                                      </span>
                                    </div>
                                  )}

                                  <div
                                    className={`rounded-2xl px-3.5 py-2.5 shadow-sm ${
                                      mine
                                        ? "rounded-br-md bg-blue-600 text-white"
                                        : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                                    }`}
                                  >
                                    {item.message && (
                                      <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                        {item.message}
                                      </p>
                                    )}

                                    {renderAttachment(item.attachment)}

                                    <div
                                      className={`mt-1 flex items-center justify-end gap-2 text-[9px] ${
                                        mine
                                          ? "text-blue-100"
                                          : "text-slate-400"
                                      }`}
                                    >
                                      {formatTime(item.createdAt)}

                                      {item.pending && (
                                        <span>Sending...</span>
                                      )}

                                      {item.failed && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            retryMessage(item)
                                          }
                                          className="font-semibold text-red-600 underline"
                                        >
                                          Failed · Retry
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  )}

                  <div ref={bottomRef} />
                </div>
                                {/* MESSAGE COMPOSER */}

                <div className="border-t border-slate-200 bg-white p-3 sm:p-4">
                  {selectedFile && (
                    <div className="mb-3 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                        <FileText size={18} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {selectedFile.name}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-500">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={removeSelectedFile}
                        disabled={sending}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
                        title="Remove PDF"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-blue-300 focus-within:ring-4 focus-within:ring-blue-50">
                    <div className="flex items-end gap-2">
                      {/* PDF ATTACHMENT */}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={handleFileSelect}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          fileInputRef.current?.click()
                        }
                        disabled={sending}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-white hover:text-blue-700 disabled:opacity-40"
                        title="Attach PDF"
                      >
                        <Paperclip size={19} />
                      </button>

                      {/* TEXT MESSAGE */}

                      <textarea
                        ref={inputRef}
                        value={message}
                        onChange={(event) =>
                          setMessage(event.target.value)
                        }
                        onKeyDown={handleKeyDown}
                        rows={1}
                        maxLength={MAX_MESSAGE_LENGTH}
                        placeholder="Message your classmates..."
                        className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                      />

                      {/* SEND */}

                      <button
                        type="button"
                        onClick={sendMessage}
                        disabled={
                          (!message.trim() && !selectedFile) ||
                          sending ||
                          !group
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        title="Send message"
                      >
                        {sending ? (
                          <Loader2
                            size={17}
                            className="animate-spin"
                          />
                        ) : (
                          <Send size={17} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between px-2">
                    <p className="text-[10px] text-slate-500">
                      Enter to send · Shift + Enter for a new line · PDF up to 20 MB
                    </p>

                    {lastUpdated && (
                      <span className="hidden text-[10px] text-slate-400 sm:block">
                        Auto-refresh enabled
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}