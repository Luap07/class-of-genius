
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
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Users,
  UserRound,
  GraduationCap,
} from "lucide-react";

import { motion } from "framer-motion";
import { useOutletContext } from "react-router-dom";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const MESSAGES_ENDPOINT =
  `${API_URL}/api/academy/tutor/class-group/messages`;

const POLL_INTERVAL = 4000;

/* --------------------------------------------------
   STORAGE AND AUTHENTICATION
-------------------------------------------------- */

const getAcademyToken = () => {
  if (typeof window === "undefined") return "";

  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "tutor_token",
    "student_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value && value.trim()) return value.trim();
    } catch {
      // Ignore storage errors.
    }
  }

  return "";
};

const readStoredUser = () => {
  if (typeof window === "undefined") return {};

  const keys = [
    "scholiqen_academy_user",
    "academy_user",
    "student_user",
    "tutor",
    "academyTutor",
    "currentTutor",
    "tutorUser",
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
        return parsed.student || parsed.tutor || parsed.user || parsed.data || parsed;
      }
    } catch {
      // Ignore malformed storage.
    }
  }

  return {};
};

const getUserFromToken = (token) => {
  if (!token) return {};

  try {
    const payload = token.split(".")[1];
    if (!payload) return {};

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded =
      normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const decoded = atob(padded);
    const json = decodeURIComponent(
      Array.from(decoded)
        .map((char) =>
          `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`
        )
        .join("")
    );

    const data = JSON.parse(json);
    return data.student || data.tutor || data.user || data;
  } catch {
    return {};
  }
};

const getUserRole = (user = {}) => {
  const role = String(
    user.userType ||
      user.user_type ||
      user.accountType ||
      user.account_type ||
      user.role ||
      user.type ||
      ""
  ).toLowerCase();

  if (
    role.includes("tutor") ||
    role.includes("teacher") ||
    role.includes("lecturer") ||
    role.includes("instructor") ||
    role.includes("lecturer") ||
    role.includes("admin")
  ) {
    return "tutor";
  }

  if (
    user.tutorReference ||
    user.tutor_reference ||
    user.tutorName ||
    user.tutor_name
  ) {
    return "tutor";
  }

  return "student";
};

const getStudentName = (student) => {
  if (!student) return "Student";

  return (
    student.fullName ||
    student.full_name ||
    student.name ||
    student.tutorName ||
    student.tutor_name ||
    student.lecturerName ||
    student.lecturer_name ||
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

/* --------------------------------------------------
   MESSAGE HELPERS
-------------------------------------------------- */

const normalizeMessage = (item, index = 0) => {
  const senderReference =
    item?.senderReference ||
    item?.sender_reference ||
    item?.senderId ||
    item?.sender_id ||
    item?.studentId ||
    item?.student_id ||
    item?.tutorReference ||
    item?.tutor_reference ||
    "";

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
      "Group Member",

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

    createdAt:
      item?.createdAt ||
      item?.created_at ||
      item?.timestamp ||
      new Date().toISOString(),

    type: item?.type || "text",

    pending: Boolean(item?.pending),
    failed: Boolean(item?.failed),
  };
};

const mergeMessages = (serverMessages, currentMessages) => {
  const server = Array.isArray(serverMessages)
    ? serverMessages.map(normalizeMessage)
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

const getInitials = (name = "") => {
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};

const isTutor = (role = "") => {
  const value = String(role).toLowerCase();

  return (
    value.includes("tutor") ||
    value.includes("teacher") ||
    value.includes("lecturer") ||
    value.includes("instructor") ||
    value.includes("admin")
  );
};

/* --------------------------------------------------
   MAIN COMPONENT
-------------------------------------------------- */

export default function ClassGroupMessages() {
  const outletContext = useOutletContext() || {};

  const contextUser =
    outletContext.student ||
    outletContext.currentStudent ||
    outletContext.tutor ||
    outletContext.currentTutor ||
    outletContext.user ||
    outletContext.studentData ||
    outletContext.tutorData ||
    {};

  const academyToken = getAcademyToken();
  const storedUser = readStoredUser();
  const tokenUser = getUserFromToken(academyToken);

  const currentProfile =
    contextUser && Object.keys(contextUser).length
      ? contextUser
      : Object.keys(storedUser).length
        ? storedUser
        : tokenUser;

  const fallbackStudentName = getStudentName(currentProfile);
  const fallbackStudentClass = getStudentClass(currentProfile);
  const fallbackRole = getUserRole(currentProfile);

  const [group, setGroup] = useState(null);

  const [currentUser, setCurrentUser] = useState(null);

  const [messages, setMessages] = useState([]);

  const [members, setMembers] = useState([]);

  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");

  const [mobileChatOpen, setMobileChatOpen] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState(null);

  const bottomRef = useRef(null);

  const inputRef = useRef(null);

  const sendingRef = useRef(false);

  const loadingRef = useRef(false);

  const loadedRef = useRef(false);

  const mountedRef = useRef(true);

  const messageSequenceRef = useRef(0);

  /* --------------------------------------------------
     AUTH HEADERS

     Do not send student ID, class or name as
     authentication information. The server resolves
     the authenticated student from the JWT.
  -------------------------------------------------- */

  const getHeaders = useCallback(() => {
    const headers = {
      "Content-Type": "application/json",
    };

    if (academyToken) {
      headers.Authorization = `Bearer ${academyToken}`;
    }

    const tutorReference =
      currentProfile.tutorReference ||
      currentProfile.tutor_reference ||
      currentProfile.reference ||
      "";

    if (fallbackRole === "tutor" && tutorReference) {
      headers["x-tutor-reference"] = String(tutorReference);
      headers["x-tutor-ref"] = String(tutorReference);
    }

    return headers;
  }, [academyToken, currentProfile, fallbackRole]);

  /* --------------------------------------------------
     RESPONSE HANDLER
  -------------------------------------------------- */

  const readResponse = async (response) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      if (response.status === 401) {
        throw new Error(
          "Your session has expired or your academy login token is invalid. Please sign in again."
        );
      }

      if (response.status === 403) {
        throw new Error(
          data.message ||
          "You do not have permission to access this class group."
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

  /* --------------------------------------------------
     LOAD CLASS GROUP AND MESSAGES
  -------------------------------------------------- */

  const loadGroupMessages = useCallback(
    async (showLoading = false) => {
      if (loadingRef.current) return;

      if (!academyToken) {
        setLoading(false);

        setError(
          "Your academy login token could not be found. Please sign in again."
        );

        return;
      }

      loadingRef.current = true;

      if (showLoading && mountedRef.current) {
        setLoading(true);
      }

      try {
        const response = await fetch(
          MESSAGES_ENDPOINT,
          {
            method: "GET",
            credentials: "include",
            headers: getHeaders(),
          }
        );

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
            serverUser.tutorReference ||
            serverUser.tutor_reference ||
            serverUser.lecturerReference ||
            serverUser.lecturer_reference ||
            serverUser.studentReference ||
            serverUser.student_reference ||
            serverUser.senderReference ||
            serverUser.sender_reference ||
            ""
          ),

          name:
            serverUser.name ||
            serverUser.fullName ||
            fallbackStudentName,

          role:
            serverUser.role ||
            serverUser.userType ||
            serverUser.user_type ||
            fallbackRole,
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
            "Communicate, collaborate and learn together.",

          tutorName:
            groupData.tutorName ||
            groupData.tutor_name ||
            groupData.teacherName ||
            groupData.teacher_name ||
            "",
        });

        setMessages((current) =>
          mergeMessages(rawMessages, current)
        );

        setMembers(
          Array.isArray(rawMembers)
            ? rawMembers
            : []
        );

        setLastUpdated(new Date().toISOString());

        setError("");

        loadedRef.current = true;
      } catch (err) {
        console.error("CLASS GROUP ERROR:", err);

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
      academyToken,
      getHeaders,
      fallbackStudentName,
      fallbackStudentClass,
      fallbackRole,
    ]
  );

  /* --------------------------------------------------
     INITIAL LOAD AND POLLING
  -------------------------------------------------- */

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

  /* --------------------------------------------------
     AUTO SCROLL
  -------------------------------------------------- */

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages.length, mobileChatOpen]);

  /* --------------------------------------------------
     CURRENT USER ID

     The backend reference is authoritative.
  -------------------------------------------------- */

  const currentUserReference = String(
    currentUser?.reference ||
    currentUser?.tutorReference ||
    currentUser?.tutor_reference ||
    currentUser?.studentReference ||
    currentUser?.student_reference ||
    ""
  );

  const currentUserName =
    currentUser?.name || fallbackStudentName;

  /* --------------------------------------------------
     SEARCH MEMBERS
  -------------------------------------------------- */

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return members;

    return members.filter((member) => {
      const name =
        member.name ||
        member.fullName ||
        member.full_name ||
        member.studentName ||
        member.student_name ||
        member.tutorName ||
        member.tutor_name ||
        member.lecturerName ||
        member.lecturer_name ||
        "";

      const role =
        member.role ||
        member.senderRole ||
        member.sender_role ||
        "Student";

      return (
        String(name).toLowerCase().includes(query) ||
        String(role).toLowerCase().includes(query)
      );
    });
  }, [members, search]);

  /* --------------------------------------------------
     SEND MESSAGE
  -------------------------------------------------- */

  const sendMessage = async () => {
    const trimmed = message.trim();

    if (!trimmed || sendingRef.current || !group) {
      return;
    }

    if (!academyToken) {
      setError(
        "Your login session is missing. Please sign in again."
      );
      return;
    }

    if (trimmed.length > 5000) {
      setError(
        "Your message is too long. Maximum is 5,000 characters."
      );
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
      senderRole: currentUser?.role || fallbackRole,
      message: trimmed,
      createdAt: new Date().toISOString(),
      type: "text",
      pending: true,
      failed: false,
    };

    setMessages((current) => [
      ...current,
      optimisticMessage,
    ]);

    setMessage("");

    try {
      const response = await fetch(
        MESSAGES_ENDPOINT,
        {
          method: "POST",
          credentials: "include",
          headers: getHeaders(),
          body: JSON.stringify({
            message: trimmed,
          }),
        }
      );

      const data = await readResponse(response);

      const savedMessage = normalizeMessage(
        data.message ||
        data.data ||
        data,
        0
      );

      setMessages((current) => {
        const withoutTemporary = current.filter(
          (item) => item.id !== tempId
        );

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

      setError("");

      // Refresh messages from the server.
      loadGroupMessages(false);
    } catch (err) {
      console.error("SEND GROUP MESSAGE ERROR:", err);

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

      setError(err.message);

      // Restore the text so the student can retry.
      setMessage(trimmed);
    } finally {
      sendingRef.current = false;
      setSending(false);

      inputRef.current?.focus();
    }
  };

  /* --------------------------------------------------
     RETRY MESSAGE
  -------------------------------------------------- */

  const retryMessage = (item) => {
    if (!item?.message || sendingRef.current) return;

    setMessage(item.message);

    setMessages((current) =>
      current.filter(
        (messageItem) =>
          messageItem.id !== item.id
      )
    );

    inputRef.current?.focus();
  };

  /* --------------------------------------------------
     KEYBOARD
  -------------------------------------------------- */

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  };

  /* --------------------------------------------------
     MESSAGE DATE DIVIDER
  -------------------------------------------------- */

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

  /* --------------------------------------------------
     UI
  -------------------------------------------------- */

  return (
    <div className="min-h-full bg-[#020617] text-white">
      <div className="mx-auto flex h-[calc(100vh-80px)] max-w-7xl flex-col p-3 sm:p-5 lg:p-6">

        {/* PAGE HEADER */}

        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10">
              <Users
                size={22}
                className="text-cyan-300"
              />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl font-bold sm:text-2xl">
                Class Group
              </h1>

              <p className="text-xs text-slate-400 sm:text-sm">
                A shared space for students and lecturers to communicate.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* MOBILE CHAT NAVIGATION */}

            <button
              type="button"
              onClick={() =>
                setMobileChatOpen((value) => !value)
              }
              className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-300 md:hidden"
            >
              {mobileChatOpen ? (
                <>
                  <Users size={15} />
                  Members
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
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-400 transition hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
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
          <div className="mb-3 flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-200">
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

        {/* MAIN GROUP CHAT */}

        <div className="flex min-h-0 flex-1 overflow-hidden rounded-3xl border border-white/10 bg-[#071426]">

          {/* MEMBERS SIDEBAR */}

          <aside
            className={`w-full shrink-0 border-r border-white/10 md:flex md:w-[300px] ${
              mobileChatOpen ? "hidden" : "flex"
            } flex-col`}
          >
            {/* GROUP HEADER */}

            <div className="border-b border-white/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-blue-500/10 text-cyan-300">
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
                  "A space for your class to communicate, ask questions and work together."}
              </p>
            </div>

            {/* SEARCH MEMBERS */}

            <div className="border-b border-white/10 p-3">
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
                  placeholder="Find group members..."
                  className="w-full rounded-xl border border-white/10 bg-[#020617] py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-cyan-400/40"
                />
              </div>
            </div>

            {/* GROUP MEMBERS */}

            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between px-4 py-3">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Group Members
                </h3>

                <span className="rounded-full bg-white/5 px-2 py-1 text-[10px] text-slate-500">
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
                    ? "No group members were returned by the server."
                    : "No members found."}
                </div>
              ) : (
                filteredMembers.map((member, index) => {
                  const name =
                    member.name ||
                    member.fullName ||
                    member.full_name ||
                    member.studentName ||
                    member.student_name ||
                    "Group Member";

                  const role =
                    member.role ||
                    member.senderRole ||
                    member.sender_role ||
                    "Student";

                  const memberId = String(
                    member.reference ||
                    member.senderReference ||
                    member.sender_reference ||
                    member.id ||
                    member.studentId ||
                    member.student_id ||
                    member.lecturerReference ||
                    member.lecturer_reference ||
                    member.tutorReference ||
                    member.tutor_reference ||
                    index
                  );

                  const tutor = isTutor(role);

                  const isMe =
                    currentUserReference &&
                    memberId === currentUserReference;

                  return (
                    <div
                      key={`${role}-${memberId}`}
                      className="flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.03]"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          tutor
                            ? "bg-violet-400/10 text-violet-300"
                            : "bg-cyan-400/10 text-cyan-300"
                        }`}
                      >
                        {getInitials(name) || (
                          <UserRound size={16} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-200">
                          {name}

                          {isMe && (
                            <span className="ml-1 text-slate-500">
                              (You)
                            </span>
                          )}
                        </p>

                        <p
                          className={`mt-0.5 text-[10px] ${
                            tutor
                              ? "text-violet-300"
                              : "text-slate-500"
                          }`}
                        >
                          {tutor ? "Tutor" : "Student"}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* SIDEBAR FOOTER */}

            <div className="border-t border-white/10 p-3">
              <div className="flex items-center gap-2 rounded-xl bg-cyan-400/[0.05] p-3">
                <Users
                  size={16}
                  className="shrink-0 text-cyan-300"
                />

                <p className="text-[10px] leading-4 text-slate-500">
                  Students and their assigned lecturer can participate in this class group.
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
                <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-400/10 text-cyan-300">
                  <Users size={30} />
                </div>

                <h2 className="mt-5 text-lg font-semibold">
                  Class group unavailable
                </h2>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Your class group could not be loaded. Please check your academy login and class enrollment.
                </p>

                <button
                  type="button"
                  onClick={() => loadGroupMessages(true)}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
                >
                  <RefreshCw size={15} />
                  Try Again
                </button>
              </div>
            ) : (
              <>
                {/* CHAT TOP BAR */}

                <div className="flex items-center gap-3 border-b border-white/10 p-3 sm:p-4">
                  <button
                    type="button"
                    onClick={() => setMobileChatOpen(false)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-white/10 md:hidden"
                  >
                    <ArrowLeft size={18} />
                  </button>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                    <Users size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-bold">
                      {group?.name || "Class Group"}
                    </h2>

                    <div className="mt-1 flex items-center gap-2">
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Group conversation
                      </span>

                      <span className="text-slate-700">
                        •
                      </span>

                      <span className="text-[10px] text-slate-500">
                        {members.length} members
                      </span>
                    </div>
                  </div>
                </div>

                {/* MESSAGES */}

                <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
                  {loading && messages.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-slate-500">
                      <Loader2
                        size={20}
                        className="mr-2 animate-spin"
                      />
                      Loading group chat...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-cyan-400/10 text-cyan-300">
                        <MessageCircle size={30} />
                      </div>

                      <h3 className="mt-5 text-base font-semibold">
                        Start your class discussion
                      </h3>

                      <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                        Send the first message. Discuss lessons, ask questions and help your classmates.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((item, index) => {
                        const mine =
                          Boolean(currentUserReference) &&
                          String(item.senderId) ===
                            currentUserReference;

                        const tutor = isTutor(item.senderRole);

                        const previous = messages[index - 1];

                        return (
                          <React.Fragment key={item.id}>
                            {/* DATE DIVIDER */}

                            {shouldShowDate(item, previous) && (
                              <div className="flex justify-center py-2">
                                <span className="rounded-full border border-white/5 bg-white/[0.03] px-3 py-1 text-[10px] text-slate-500">
                                  {formatDate(item.createdAt)}
                                </span>
                              </div>
                            )}

                            {/* MESSAGE */}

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
                                  <div
                                    className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                      tutor
                                        ? "bg-violet-400/10 text-violet-300"
                                        : "bg-cyan-400/10 text-cyan-300"
                                    }`}
                                  >
                                    {getInitials(item.senderName)}
                                  </div>
                                )}

                                <div className="min-w-0">
                                  {/* SENDER */}

                                  {!mine && (
                                    <div className="mb-1 flex items-center gap-2">
                                      <span className="text-[11px] font-semibold text-slate-400">
                                        {item.senderName}
                                      </span>

                                      {tutor && (
                                        <span className="rounded-md bg-violet-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-violet-300">
                                          TUTOR
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {/* MESSAGE BUBBLE */}

                                  <div
                                    className={`rounded-2xl px-3.5 py-2.5 ${
                                      mine
                                        ? "rounded-br-md bg-cyan-400 text-slate-950"
                                        : tutor
                                          ? "rounded-bl-md border border-violet-400/10 bg-violet-400/[0.06] text-slate-200"
                                          : "rounded-bl-md bg-[#020617] text-slate-200"
                                    }`}
                                  >
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                                      {item.message}
                                    </p>

                                    {/* TIME + STATUS */}

                                    <div
                                      className={`mt-1 flex items-center justify-end gap-2 text-[9px] ${
                                        mine
                                          ? "text-slate-700"
                                          : "text-slate-600"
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
                                          className="font-semibold text-red-400 underline"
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

                {/* MESSAGE INPUT */}

                <div className="border-t border-white/10 p-3 sm:p-4">
                  <div className="rounded-2xl border border-white/10 bg-[#020617] p-2">
                    <div className="flex items-end gap-2">
                      <textarea
                        ref={inputRef}
                        value={message}
                        onChange={(event) =>
                          setMessage(event.target.value)
                        }
                        onKeyDown={handleKeyDown}
                        rows={1}
                        maxLength={5000}
                        placeholder="Message your class group..."
                        className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-slate-600"
                      />

                      <button
                        type="button"
                        onClick={sendMessage}
                        disabled={
                          !message.trim() ||
                          sending ||
                          !group
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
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
                    <p className="text-[10px] text-slate-600">
                      Enter to send · Shift + Enter for a new line
                    </p>

                    {lastUpdated && (
                      <span className="hidden text-[10px] text-slate-700 sm:block">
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
