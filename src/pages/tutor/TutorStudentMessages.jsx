import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion } from "framer-motion";

import {
  ArrowLeft,
  Check,
  CheckCheck,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Users,
  UserRound,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const GROUP_CHAT_ENDPOINT =
  "/api/academy/tutor/class-group/messages";

const POLLING_INTERVAL = 4000;

/* ============================================================
   TUTOR INFORMATION
============================================================ */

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
        // Ignore non-JSON storage values.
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

  // Search individual localStorage entries for reference.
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
            parsed?.user?.reference ||
            "";

          if (reference) break;
        } catch {
          // Ignore invalid data.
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

/* ============================================================
   AUTH TOKEN
============================================================ */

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

/* ============================================================
   API HELPER
============================================================ */

async function apiFetch(path, options = {}) {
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
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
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
    const text = await response.text();

    data = {
      message: text,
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

/* ============================================================
   NORMALIZE GROUP
============================================================ */

function normalizeGroup(item) {
  if (!item) return null;

  return {
    id:
      item.id ||
      item.groupId ||
      item.group_id ||
      item.classGroupId ||
      item.class_group_id ||
      "class-group",

    name:
      item.name ||
      item.groupName ||
      item.group_name ||
      item.className ||
      item.class_name ||
      "Class Group",

    className:
      item.className ||
      item.class_name ||
      item.grade ||
      "",

    description:
      item.description ||
      item.groupDescription ||
      item.group_description ||
      "Class group discussion",

    tutorName:
      item.tutorName ||
      item.tutor_name ||
      "",

    tutorReference:
      item.tutorReference ||
      item.tutor_reference ||
      "",

    avatar:
      item.avatar ||
      item.groupAvatar ||
      item.group_avatar ||
      "",
  };
}

/* ============================================================
   NORMALIZE MEMBER
============================================================ */

function normalizeMember(item) {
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
      `${item.name || item.fullName || "member"}`,

    name:
      item.name ||
      item.fullName ||
      item.full_name ||
      item.studentName ||
      item.student_name ||
      item.tutorName ||
      item.tutor_name ||
      "Member",

    role:
      String(
        item.role ||
          item.senderRole ||
          item.sender_role ||
          item.userType ||
          item.user_type ||
          "student"
      ).toLowerCase(),

    avatar:
      item.avatar ||
      item.profileImage ||
      item.profile_image ||
      item.photo ||
      "",

    reference:
      item.reference ||
      item.studentReference ||
      item.student_reference ||
      item.tutorReference ||
      item.tutor_reference ||
      "",
  };
}

/* ============================================================
   NORMALIZE MESSAGE
============================================================ */

function normalizeMessage(item) {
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
      item.userId ||
      item.user_id ||
      "",

    senderName:
      item.senderName ||
      item.sender_name ||
      item.name ||
      "Member",

    senderRole:
      String(
        item.senderRole ||
          item.sender_role ||
          item.senderType ||
          item.sender_type ||
          item.role ||
          "student"
      ).toLowerCase(),

    message:
      item.message ||
      item.content ||
      item.body ||
      item.text ||
      "",

    createdAt:
      item.createdAt ||
      item.created_at ||
      item.timestamp ||
      item.sentAt ||
      item.sent_at ||
      null,

    status:
      item.status ||
      "sent",

    replyTo:
      item.replyTo ||
      item.reply_to ||
      null,
  };
}

/* ============================================================
   DATE / TIME
============================================================ */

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

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function getDateKey(value) {
  if (!value) {
    return "unknown";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "unknown";
  }

  return date.toDateString();
}

/* ============================================================
   ROLE HELPERS
============================================================ */

function isTutorRole(role) {
  const value = String(role || "").toLowerCase();

  return (
    value === "tutor" ||
    value === "teacher" ||
    value === "admin_tutor" ||
    value === "instructor"
  );
}

function isSystemMessage(message) {
  const role = String(
    message?.senderRole || ""
  ).toLowerCase();

  return (
    role === "system" ||
    role === "announcement"
  );
}

/* ============================================================
   AVATAR
============================================================ */

function Avatar({
  name,
  image,
  size = "h-10 w-10",
  role,
}) {
  const tutor = isTutorRole(role);

  if (image) {
    return (
      <img
        src={image}
        alt={name || "Member"}
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-full ${
        tutor
          ? "bg-cyan-500/10 text-cyan-400"
          : "bg-slate-800 text-slate-400"
      }`}
    >
      {tutor ? (
        <ShieldCheck className="h-5 w-5" />
      ) : (
        <UserRound className="h-5 w-5" />
      )}
    </div>
  );
}

/* ============================================================
   MAIN COMPONENT
============================================================ */

export default function TutorStudentMessages() {
  const tutor = useMemo(
    () => getTutorInfo(),
    []
  );

  const [group, setGroup] = useState(null);

  const [members, setMembers] = useState([]);

  const [messages, setMessages] = useState([]);

  const [messageText, setMessageText] = useState("");

  const [memberSearch, setMemberSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [loadingMessages, setLoadingMessages] =
    useState(false);

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  const [showMembers, setShowMembers] =
    useState(false);

  const [mobileChatOpen, setMobileChatOpen] =
    useState(true);

  const [lastUpdated, setLastUpdated] =
    useState(null);

  const messagesEndRef = useRef(null);

  const messageInputRef = useRef(null);

  const initialLoadRef = useRef(true);

  const sendingRef = useRef(false);

  /* ==========================================================
     LOAD GROUP DATA
  ========================================================== */

  const loadGroupData = useCallback(
    async ({
      silent = false,
    } = {}) => {
      if (!silent) {
        setLoading(true);
      }

      try {
        const response = await apiFetch(
          GROUP_CHAT_ENDPOINT
        );

        const groupData =
          response?.group ||
          response?.classGroup ||
          response?.class_group ||
          response?.data?.group ||
          response?.data?.classGroup ||
          null;

        const memberData =
          response?.members ||
          response?.participants ||
          response?.students ||
          response?.data?.members ||
          response?.data?.participants ||
          [];

        const messageData =
          response?.messages ||
          response?.data?.messages ||
          response?.data ||
          [];

        const normalizedGroup =
          normalizeGroup(groupData);

        const normalizedMembers =
          Array.isArray(memberData)
            ? memberData.map(normalizeMember)
            : [];

        const normalizedMessages =
          Array.isArray(messageData)
            ? messageData.map(normalizeMessage)
            : [];

        setGroup(normalizedGroup);

        setMembers(normalizedMembers);

        setMessages((previous) => {
          /*
           * During polling, preserve any temporary
           * optimistic messages that haven't been
           * confirmed by the server yet.
           */

          const serverIds = new Set(
            normalizedMessages.map((message) =>
              String(message.id)
            )
          );

          const pendingMessages =
            previous.filter(
              (message) =>
                String(message.id).startsWith(
                  "temp-"
                ) &&
                !message.failed
            );

          const combined = [
            ...normalizedMessages,
            ...pendingMessages.filter(
              (message) =>
                !serverIds.has(
                  String(message.id)
                )
            ),
          ];

          const unique = new Map();

          combined.forEach((message) => {
            unique.set(
              String(message.id),
              message
            );
          });

          return Array.from(unique.values()).sort(
            (a, b) => {
              const first = new Date(
                a.createdAt || 0
              ).getTime();

              const second = new Date(
                b.createdAt || 0
              ).getTime();

              return first - second;
            }
          );
        });

        setLastUpdated(new Date());

        setError("");
      } catch (err) {
        console.error(
          "Tutor class group chat:",
          err
        );

        if (!silent) {
          setError(
            err?.message ||
              "Unable to load class group messages."
          );
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /* ==========================================================
     INITIAL LOAD
  ========================================================== */

  useEffect(() => {
    loadGroupData();

    initialLoadRef.current = false;
  }, [loadGroupData]);

  /* ==========================================================
     POLLING
  ========================================================== */

  useEffect(() => {
    const interval = setInterval(() => {
      loadGroupData({
        silent: true,
      });
    }, POLLING_INTERVAL);

    return () => clearInterval(interval);
  }, [loadGroupData]);

  /* ==========================================================
     AUTO SCROLL
  ========================================================== */

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages]);

  /* ==========================================================
     FILTER MEMBERS
  ========================================================== */

  const filteredMembers = useMemo(() => {
    const query = memberSearch
      .trim()
      .toLowerCase();

    if (!query) {
      return members;
    }

    return members.filter((member) => {
      return (
        member.name
          .toLowerCase()
          .includes(query) ||
        member.role
          .toLowerCase()
          .includes(query) ||
        String(member.reference)
          .toLowerCase()
          .includes(query)
      );
    });
  }, [members, memberSearch]);

  /* ==========================================================
     MESSAGE DATE GROUPING
  ========================================================== */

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
          label: formatDate(
            message.createdAt
          ),
        });
      }

      groups.push({
        type: "message",
        message,
      });
    });

    return groups;
  }, [messages]);

  /* ==========================================================
     SEND MESSAGE
  ========================================================== */

  const sendMessage = async () => {
    const text = messageText.trim();

    if (!text || sendingRef.current) {
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setError("");

    const temporaryId =
      `temp-${Date.now()}-${Math.random()}`;

    const optimisticMessage = {
      id: temporaryId,
      senderId: tutor.reference,
      senderName: tutor.name,
      senderRole: "tutor",
      message: text,
      createdAt: new Date().toISOString(),
      status: "sending",
    };

    setMessages((previous) => [
      ...previous,
      optimisticMessage,
    ]);

    setMessageText("");

    try {
      const response = await apiFetch(
        GROUP_CHAT_ENDPOINT,
        {
          method: "POST",
          body: JSON.stringify({
            tutorReference: tutor.reference,
            tutorName: tutor.name,
            groupId: group?.id,
            groupName: group?.name,
            message: text,
          }),
        }
      );

      const returnedMessage =
        response?.message ||
        response?.data?.message ||
        response?.data ||
        null;

      if (returnedMessage) {
        const normalized =
          normalizeMessage(returnedMessage);

        setMessages((previous) => {
          const withoutTemporary =
            previous.filter(
              (message) =>
                message.id !== temporaryId
            );

          const alreadyExists =
            withoutTemporary.some(
              (message) =>
                String(message.id) ===
                String(normalized.id)
            );

          if (alreadyExists) {
            return withoutTemporary;
          }

          return [
            ...withoutTemporary,
            normalized,
          ];
        });
      } else {
        setMessages((previous) =>
          previous.map((message) =>
            message.id === temporaryId
              ? {
                  ...message,
                  status: "sent",
                }
              : message
          )
        );
      }
    } catch (err) {
      console.error(
        "Tutor send group message:",
        err
      );

      setMessages((previous) =>
        previous.map((message) =>
          message.id === temporaryId
            ? {
                  ...message,
                  status: "failed",
                  failed: true,
                }
            : message
        )
      );

      setMessageText(text);

      setError(
        err?.message ||
          "Message could not be sent. Please try again."
      );
    } finally {
      sendingRef.current = false;
      setSending(false);

      messageInputRef.current?.focus();
    }
  };

  /* ==========================================================
     RETRY FAILED MESSAGE
  ========================================================== */

  const retryMessage = async (message) => {
    if (!message?.message) return;

    setMessages((previous) =>
      previous.filter(
        (item) => item.id !== message.id
      )
    );

    setMessageText(message.message);

    setTimeout(() => {
      messageInputRef.current?.focus();
    }, 50);
  };

  /* ==========================================================
     ENTER TO SEND
  ========================================================== */

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();

      sendMessage();
    }
  };

  /* ==========================================================
     MEMBER ROLE
  ========================================================== */

  const getRoleLabel = (member) => {
    if (isTutorRole(member.role)) {
      return "Tutor";
    }

    return "Student";
  };

  /* ==========================================================
     RENDER
  ========================================================== */

  return (
    <div className="min-h-screen bg-[#020617] p-3 text-white sm:p-4 md:p-6">
      <div className="mx-auto max-w-[1500px]">

        {/* PAGE HEADER */}

        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/10 bg-cyan-500/10">
              <MessageCircle className="h-5 w-5 text-cyan-400" />
            </div>

            <div>
              <h1 className="text-xl font-bold sm:text-2xl">
                Class Group Chat
              </h1>

              <p className="text-xs text-slate-500 sm:text-sm">
                Communicate with your students
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadGroupData()}
            disabled={loading}
            title="Refresh messages"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading
                  ? "animate-spin"
                  : ""
              }`}
            />
          </button>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            <span className="flex-1">
              {error}
            </span>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-400 hover:text-white"
            >
              ×
            </button>
          </div>
        )}

        {/* MAIN CHAT */}

        <div className="flex h-[calc(100vh-180px)] min-h-[550px] overflow-hidden rounded-2xl border border-slate-800 bg-[#0b1120]">

          {/* MEMBERS SIDEBAR */}

          <aside
            className={`${
              mobileChatOpen
                ? "hidden"
                : "flex"
            } w-full flex-col border-r border-slate-800 md:flex md:w-[280px] lg:w-[310px]`}
          >

            {/* GROUP INFO */}

            <div className="border-b border-slate-800 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10">
                  <Users className="h-6 w-6 text-cyan-400" />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold">
                    {group?.name ||
                      "Class Group"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {members.length} members
                  </p>
                </div>
              </div>

              {group?.description && (
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  {group.description}
                </p>
              )}
            </div>

            {/* MEMBERS SEARCH */}

            <div className="border-b border-slate-800 p-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                <input
                  type="text"
                  value={memberSearch}
                  onChange={(event) =>
                    setMemberSearch(
                      event.target.value
                    )
                  }
                  placeholder="Search group members..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-500/40"
                />
              </div>
            </div>

            {/* MEMBER LIST */}

            <div className="flex-1 overflow-y-auto">

              <div className="px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Group members
                </p>
              </div>

              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
                </div>
              ) : filteredMembers.length ===
                0 ? (
                <div className="px-5 py-10 text-center">
                  <Users className="mx-auto mb-3 h-6 w-6 text-slate-700" />

                  <p className="text-xs text-slate-500">
                    No members found
                  </p>
                </div>
              ) : (
                filteredMembers.map(
                  (member, index) => {
                    const tutorMember =
                      isTutorRole(member.role);

                    return (
                      <div
                        key={`${member.id}-${index}`}
                        className="flex items-center gap-3 px-4 py-3 transition hover:bg-slate-900/60"
                      >
                        <Avatar
                          name={member.name}
                          image={member.avatar}
                          role={member.role}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-200">
                            {member.name}
                          </p>

                          <p
                            className={`mt-0.5 text-[10px] ${
                              tutorMember
                                ? "text-cyan-400"
                                : "text-slate-500"
                            }`}
                          >
                            {getRoleLabel(member)}
                          </p>
                        </div>

                        {tutorMember && (
                          <ShieldCheck className="h-4 w-4 text-cyan-500" />
                        )}
                      </div>
                    );
                  }
                )
              )}
            </div>

            {/* TUTOR PROFILE */}

            <div className="border-t border-slate-800 p-3">
              <div className="flex items-center gap-3 rounded-xl bg-slate-900/60 p-3">
                <Avatar
                  name={tutor.name}
                  image={tutor.avatar}
                  role="tutor"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {tutor.name}
                  </p>

                  <p className="text-[10px] text-cyan-400">
                    You · Tutor
                  </p>
                </div>

                <ShieldCheck className="h-4 w-4 text-cyan-400" />
              </div>
            </div>
          </aside>

          {/* CHAT PANEL */}

          <main
            className={`${
              mobileChatOpen
                ? "flex"
                : "hidden"
            } min-w-0 flex-1 flex-col md:flex`}
          >

            {/* CHAT HEADER */}

            <header className="flex items-center justify-between gap-3 border-b border-slate-800 px-3 py-3 sm:px-4">

              <div className="flex min-w-0 items-center gap-3">

                {/* MOBILE BACK */}

                <button
                  type="button"
                  onClick={() =>
                    setMobileChatOpen(false)
                  }
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 md:hidden"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10">
                  <Users className="h-5 w-5 text-cyan-400" />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-white">
                    {group?.name ||
                      "Class Group"}
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-500">
                    {members.length} members
                    {" · "}
                    <span className="text-emerald-400">
                      Group conversation
                    </span>
                  </p>
                </div>
              </div>

              {/* MEMBER TOGGLE */}

              <button
                type="button"
                onClick={() =>
                  setShowMembers(
                    (previous) => !previous
                  )
                }
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                  showMembers
                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-400"
                    : "border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <Users className="h-4 w-4" />

                <span className="hidden sm:inline">
                  Members
                </span>

                <span>
                  {members.length}
                </span>
              </button>
            </header>

            {/* MESSAGE AREA + OPTIONAL MEMBER PANEL */}

            <div className="flex min-h-0 flex-1">

              {/* MESSAGES */}

              <div className="flex min-w-0 flex-1 flex-col">

                <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5">

                  {loading &&
                  messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/10">
                        <MessageCircle className="h-8 w-8 text-cyan-400" />
                      </div>

                      <h3 className="text-sm font-semibold text-slate-300">
                        No messages yet
                      </h3>

                      <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                        Start the conversation with your students. Messages sent here are visible to everyone in this group.
                      </p>
                    </div>
                  ) : (
                    groupedMessages.map(
                      (item, index) => {
                        if (
                          item.type === "date"
                        ) {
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

                        const message =
                          item.message;

                        const tutorMessage =
                          isTutorRole(
                            message.senderRole
                          );

                        const systemMessage =
                          isSystemMessage(
                            message
                          );

                        const failed =
                          message.status ===
                            "failed" ||
                          message.failed;

                        const pending =
                          message.status ===
                          "sending";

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
                            className={`flex ${
                              tutorMessage
                                ? "justify-end"
                                : "justify-start"
                            }`}
                          >
                            {systemMessage ? (
                              <div className="mx-auto max-w-[90%] rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2 text-center text-xs text-slate-500">
                                {message.message}
                              </div>
                            ) : (
                              <div
                                className={`flex max-w-[90%] gap-2 sm:max-w-[78%] ${
                                  tutorMessage
                                    ? "flex-row-reverse"
                                    : "flex-row"
                                }`}
                              >
                                {!tutorMessage && (
                                  <Avatar
                                    name={
                                      message.senderName
                                    }
                                    role={
                                      message.senderRole
                                    }
                                    size="h-8 w-8"
                                  />
                                )}

                                <div className="min-w-0">
                                  {/* SENDER NAME */}

                                  <div
                                    className={`mb-1 flex items-center gap-2 ${
                                      tutorMessage
                                        ? "justify-end"
                                        : "justify-start"
                                    }`}
                                  >
                                    <span
                                      className={`text-[10px] font-semibold ${
                                        tutorMessage
                                          ? "text-cyan-400"
                                          : "text-slate-400"
                                      }`}
                                    >
                                      {tutorMessage
                                        ? "You"
                                        : message.senderName}
                                    </span>

                                    {tutorMessage && (
                                      <span className="rounded-full border border-cyan-500/20 bg-cyan-500/10 px-1.5 py-0.5 text-[9px] text-cyan-400">
                                        TUTOR
                                      </span>
                                    )}
                                  </div>

                                  {/* MESSAGE BUBBLE */}

                                  <div
                                    className={`rounded-2xl px-3.5 py-2.5 ${
                                      tutorMessage
                                        ? "rounded-br-md border border-cyan-500/10 bg-cyan-600 text-white"
                                        : "rounded-bl-md border border-slate-800 bg-slate-800/90 text-slate-200"
                                    }`}
                                  >
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                      {message.message}
                                    </p>

                                    {/* MESSAGE FOOTER */}

                                    <div
                                      className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] ${
                                        tutorMessage
                                          ? "text-cyan-100/70"
                                          : "text-slate-500"
                                      }`}
                                    >
                                      <span>
                                        {formatTime(
                                          message.createdAt
                                        )}
                                      </span>

                                      {tutorMessage &&
                                        !failed &&
                                        !pending && (
                                          <CheckCheck className="h-3 w-3" />
                                        )}

                                      {pending && (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      )}
                                    </div>
                                  </div>

                                  {/* FAILED MESSAGE */}

                                  {failed && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        retryMessage(
                                          message
                                        )
                                      }
                                      className={`mt-1 text-[10px] text-red-400 hover:text-red-300 ${
                                        tutorMessage
                                          ? "text-right"
                                          : "text-left"
                                      }`}
                                    >
                                      Failed to send · Tap to retry
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        );
                      }
                    )
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* COMPOSER */}

                <div className="border-t border-slate-800 p-3 sm:p-4">

                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2 transition focus-within:border-cyan-500/30">

                    <textarea
                      ref={messageInputRef}
                      value={messageText}
                      onChange={(event) =>
                        setMessageText(
                          event.target.value
                        )
                      }
                      onKeyDown={handleKeyDown}
                      rows={1}
                      disabled={sending}
                      placeholder="Message everyone in the group..."
                      className="max-h-32 min-h-[42px] w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 text-white outline-none placeholder:text-slate-600 disabled:opacity-50"
                    />

                    <div className="flex items-center justify-between gap-2 px-1">

                      <p className="text-[10px] text-slate-600">
                        Enter to send · Shift + Enter for new line
                      </p>

                      <button
                        type="button"
                        onClick={sendMessage}
                        disabled={
                          sending ||
                          !messageText.trim()
                        }
                        className="flex h-9 items-center gap-2 rounded-xl bg-cyan-600 px-3 text-xs font-medium text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {sending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}

                        <span>Send</span>
                      </button>
                    </div>
                  </div>

                  <p className="mt-2 text-center text-[10px] text-slate-600">
                    Messages are visible to all group members.
                  </p>
                </div>
              </div>

              {/* INLINE MEMBER PANEL */}

              {showMembers && (
                <aside className="hidden w-[230px] shrink-0 flex-col border-l border-slate-800 bg-[#080e1b] lg:flex">

                  <div className="border-b border-slate-800 p-3">
                    <h3 className="text-xs font-semibold">
                      Group Members
                    </h3>

                    <p className="mt-1 text-[10px] text-slate-500">
                      {members.length} people
                    </p>
                  </div>

                  <div className="flex-1 overflow-y-auto p-2">

                    {members.map(
                      (member, index) => (
                        <div
                          key={`${member.id}-${index}`}
                          className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-slate-900"
                        >
                          <Avatar
                            name={member.name}
                            image={member.avatar}
                            role={member.role}
                            size="h-8 w-8"
                          />

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-slate-300">
                              {member.name}
                            </p>

                            <p
                              className={`text-[9px] ${
                                isTutorRole(
                                  member.role
                                )
                                  ? "text-cyan-400"
                                  : "text-slate-600"
                              }`}
                            >
                              {getRoleLabel(
                                member
                              )}
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </aside>
              )}
            </div>
          </main>
        </div>

        {/* LAST UPDATED */}

        <div className="mt-3 flex justify-end">
          <p className="text-[10px] text-slate-700">
            {lastUpdated
              ? `Last synced ${formatTime(
                  lastUpdated
                )}`
              : ""}
          </p>
        </div>
      </div>
    </div>
  );
}