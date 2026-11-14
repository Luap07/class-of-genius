
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Send,
  MessageCircle,
  Loader2,
  AlertCircle,
  Wifi,
  WifiOff,
} from "lucide-react";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const TOKEN_KEYS = [
  "scholiqen_academy_token",
  "scholiqen_academy_student_token",
  "scholiqen_token",
  "academy_token",
  "student_token",
  "access_token",
  "auth_token",
  "token",
];

const USER_KEYS = [
  "scholiqen_academy_user",
  "scholiqen_user",
  "academy_user",
  "student_user",
  "tutor_user",
  "scholiqen_tutor_user",
  "user",
];

const clean = (value) => String(value ?? "").trim();

function parseStoredValue(value) {
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function getStoredToken() {
  for (const key of TOKEN_KEYS) {
    try {
      const parsed = parseStoredValue(
        localStorage.getItem(key)
      );

      if (!parsed) continue;

      if (typeof parsed === "string") {
        return parsed.trim();
      }

      const token =
        parsed.token ||
        parsed.access_token ||
        parsed.accessToken ||
        parsed.academyToken ||
        parsed.academy_token ||
        parsed.data?.token ||
        parsed.data?.access_token;

      if (token) return clean(token);
    } catch {
      // Continue checking other keys.
    }
  }

  return "";
}

function getStoredUsers() {
  const users = [];

  for (const key of USER_KEYS) {
    try {
      const parsed = parseStoredValue(
        localStorage.getItem(key)
      );

      if (parsed && typeof parsed === "object") {
        users.push(parsed);
      }
    } catch {
      // Continue checking.
    }
  }

  return users;
}

function getStoredUser() {
  const users = getStoredUsers();

  for (const user of users) {
    if (user.user && typeof user.user === "object") {
      return user.user;
    }

    if (user.student && typeof user.student === "object") {
      return user.student;
    }

    if (user.tutor && typeof user.tutor === "object") {
      return user.tutor;
    }
  }

  return users[0] || {};
}

function findTutorReference(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 5) {
    return "";
  }

  const referenceFields = [
    "tutorReference",
    "tutor_reference",
    "tutorRef",
    "tutor_ref",
    "reference",
    "application_reference",
    "applicationReference",
    "tutor_reference_code",
    "tutorReferenceCode",
  ];

  for (const field of referenceFields) {
    const reference = clean(value[field]);

    if (/^SQA-/i.test(reference)) {
      return reference;
    }
  }

  const nestedFields = [
    "user",
    "student",
    "tutor",
    "profile",
    "application",
    "data",
    "account",
    "details",
    "academyUser",
    "academy_user",
  ];

  for (const field of nestedFields) {
    const reference = findTutorReference(
      value[field],
      depth + 1
    );

    if (reference) return reference;
  }

  return "";
}

function getTutorReferenceFromStorage() {
  for (const user of getStoredUsers()) {
    const reference = findTutorReference(user);

    if (reference) return reference;
  }

  return "";
}

function isTutorObject(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 5) {
    return false;
  }

  const role = clean(
    value.userType ||
    value.user_type ||
    value.accountType ||
    value.account_type ||
    value.role ||
    value.type
  ).toLowerCase();

  if (
    role === "tutor" ||
    role === "teacher"
  ) {
    return true;
  }

  if (findTutorReference(value)) {
    return true;
  }

  const nestedFields = [
    "user",
    "tutor",
    "profile",
    "application",
    "data",
    "account",
    "details",
  ];

  return nestedFields.some((field) =>
    isTutorObject(value[field], depth + 1)
  );
}

function getMessageId(item, index = 0) {
  return (
    item?.id ||
    item?.message_id ||
    item?.messageId ||
    `${item?.created_at || item?.createdAt || "message"}-${index}`
  );
}

function getSenderName(item) {
  return (
    item?.sender_name ||
    item?.senderName ||
    item?.name ||
    "User"
  );
}

function getSenderRole(item) {
  return String(
    item?.sender_role ||
    item?.senderRole ||
    item?.role ||
    "student"
  ).toLowerCase();
}

function getMessageText(item) {
  return (
    item?.message ??
    item?.text ??
    item?.content ??
    ""
  );
}

function formatTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mergeMessages(previous, incoming) {
  const combined = [...previous];

  const knownIds = new Set(
    combined.map((item, index) =>
      String(getMessageId(item, index))
    )
  );

  incoming.forEach((item, index) => {
    if (!item) return;

    const id = String(getMessageId(item, index));

    if (!knownIds.has(id)) {
      knownIds.add(id);
      combined.push(item);
    }
  });

  return combined.sort((a, b) => {
    const timeA = new Date(
      a?.created_at || a?.createdAt || 0
    ).getTime();

    const timeB = new Date(
      b?.created_at || b?.createdAt || 0
    ).getTime();

    return timeA - timeB;
  });
}

async function readResponse(response) {
  const raw = await response.text();

  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    return {
      message: raw,
    };
  }
}

export default function LiveChat({
  liveClassId,
  tutorReference,
  tutorName = "Tutor",
  isTutor = false,
  socket,
  messages: initialMessages = [],
  onNewMessage,
}) {
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState(
    Array.isArray(initialMessages)
      ? initialMessages
      : []
  );

  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  const messagesContainerRef = useRef(null);
  const textareaRef = useRef(null);
  const mountedRef = useRef(true);
  const sendingRef = useRef(false);
  const knownMessagesRef = useRef(new Set());
  const onNewMessageRef = useRef(onNewMessage);

  const classId = clean(liveClassId);

  const storedUser = getStoredUser();

  const resolvedTutorReference =
    (
      /^SQA-/i.test(clean(tutorReference))
        ? clean(tutorReference)
        : ""
    ) ||
    findTutorReference(storedUser) ||
    getTutorReferenceFromStorage();

  const tutorMode =
    Boolean(isTutor) ||
    Boolean(resolvedTutorReference) ||
    getStoredUsers().some(isTutorObject);

  const endpoint = classId
    ? `${API_URL}/api/academy/tutor/live-classes/${encodeURIComponent(classId)}/chat`
    : "";

  useEffect(() => {
    onNewMessageRef.current = onNewMessage;
  }, [onNewMessage]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const getHeaders = useCallback(() => {
    const headers = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    if (tutorMode) {
      if (resolvedTutorReference) {
        headers["x-tutor-reference"] =
          resolvedTutorReference;

        headers["x-tutor-ref"] =
          resolvedTutorReference;

        headers["x-academy-tutor-reference"] =
          resolvedTutorReference;
      }

      return headers;
    }

    const token = getStoredToken();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers["x-academy-token"] = token;
      headers["x-student-token"] = token;
    }

    return headers;
  }, [tutorMode, resolvedTutorReference]);

  const addMessages = useCallback((incoming) => {
    if (!Array.isArray(incoming) || !incoming.length) {
      return;
    }

    const newMessages = [];

    incoming.forEach((item, index) => {
      if (!item) return;

      const id = String(getMessageId(item, index));

      if (!knownMessagesRef.current.has(id)) {
        knownMessagesRef.current.add(id);
        newMessages.push(item);
      }
    });

    if (!newMessages.length) return;

    setMessages((previous) =>
      mergeMessages(previous, newMessages)
    );

    newMessages.forEach((item) => {
      onNewMessageRef.current?.(item);
    });
  }, []);

  useEffect(() => {
    if (!Array.isArray(initialMessages)) return;

    addMessages(initialMessages);
  }, [initialMessages, addMessages]);

  const loadMessages = useCallback(
    async (showLoader = false) => {
      if (!endpoint) return;

      if (tutorMode && !resolvedTutorReference) {
        setConnected(false);
        setError(
          "Tutor reference is missing. Your saved tutor profile must contain your SQA reference. Please sign in again."
        );
        return;
      }

      if (!tutorMode && !getStoredToken()) {
        setConnected(false);
        setError(
          "Student authentication token is missing. Please sign in again."
        );
        return;
      }

      if (showLoader && mountedRef.current) {
        setLoading(true);
      }

      try {
        const response = await fetch(endpoint, {
          method: "GET",
          headers: getHeaders(),
          credentials: "include",
        });

        const data = await readResponse(response);

        if (!response.ok || data?.success === false) {
          throw new Error(
            data?.error ||
            data?.message ||
            `Unable to load messages (${response.status}).`
          );
        }

        if (!mountedRef.current) return;

        setConnected(true);
        setError("");

        const fetchedMessages = Array.isArray(data.messages)
          ? data.messages
          : Array.isArray(data.chat)
            ? data.chat
            : Array.isArray(data.data)
              ? data.data
              : [];

        fetchedMessages.forEach((item, index) => {
          knownMessagesRef.current.add(
            String(getMessageId(item, index))
          );
        });

        setMessages((previous) =>
          mergeMessages(previous, fetchedMessages)
        );
      } catch (err) {
        if (!mountedRef.current) return;

        setConnected(false);

        if (showLoader) {
          setError(
            err.message ||
            "Unable to connect to the classroom chat."
          );
        }
      } finally {
        if (mountedRef.current && showLoader) {
          setLoading(false);
        }
      }
    },
    [
      endpoint,
      getHeaders,
      tutorMode,
      resolvedTutorReference,
    ]
  );

  useEffect(() => {
    if (!endpoint) return;

    loadMessages(true);

    const interval = setInterval(() => {
      loadMessages(false);
    }, 2000);

    return () => {
      clearInterval(interval);
    };
  }, [endpoint, loadMessages]);

  useEffect(() => {
    if (!socket) return;

    const handleIncoming = (incoming) => {
      const incomingClassId =
        incoming?.live_class_id ??
        incoming?.liveClassId ??
        incoming?.class_id ??
        incoming?.classId;

      if (
        incomingClassId &&
        String(incomingClassId) !== String(classId)
      ) {
        return;
      }

      const item =
        incoming?.messageData ||
        incoming?.chatMessage ||
        incoming;

      if (item && typeof item === "object") {
        addMessages([item]);
      }
    };

    socket.on("live:chat-message", handleIncoming);

    return () => {
      socket.off("live:chat-message", handleIncoming);
    };
  }, [socket, classId, addMessages]);

  useEffect(() => {
    const container = messagesContainerRef.current;

    if (!container) return;

    container.scrollTop = container.scrollHeight;
  }, [messages]);

  const sendMessage = useCallback(
    async () => {
      const text = message.trim();

      if (!text || sendingRef.current) return;

      if (!classId || !endpoint) {
        setError("Live class ID is missing.");
        return;
      }

      if (tutorMode && !resolvedTutorReference) {
        setError(
          "Tutor reference is missing. Please sign in again."
        );
        return;
      }

      if (!tutorMode && !getStoredToken()) {
        setError(
          "Student login has expired. Please sign in again."
        );
        return;
      }

      sendingRef.current = true;
      setSending(true);
      setError("");

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: getHeaders(),
          credentials: "include",
          body: JSON.stringify({
            message: text,
            tutorReference: tutorMode
              ? resolvedTutorReference
              : undefined,
            tutor_reference: tutorMode
              ? resolvedTutorReference
              : undefined,
            senderName: tutorMode
              ? tutorName
              : undefined,
          }),
        });

        const data = await readResponse(response);

        if (!response.ok || data?.success === false) {
          throw new Error(
            data?.error ||
            data?.message ||
            `Message could not be sent (${response.status}).`
          );
        }

        if (!mountedRef.current) return;

        const savedMessage =
          data.chatMessage ||
          data.messageData ||
          data.chat ||
          data.data;

        if (
          savedMessage &&
          !Array.isArray(savedMessage) &&
          typeof savedMessage === "object"
        ) {
          addMessages([savedMessage]);
        } else if (Array.isArray(savedMessage)) {
          addMessages(savedMessage);
        } else {
          await loadMessages(false);
        }

        setMessage("");
        setConnected(true);

        requestAnimationFrame(() => {
          textareaRef.current?.focus();
        });
      } catch (err) {
        if (mountedRef.current) {
          setError(
            err.message ||
            "Unable to send your message."
          );
        }
      } finally {
        sendingRef.current = false;

        if (mountedRef.current) {
          setSending(false);
        }
      }
    },
    [
      message,
      classId,
      endpoint,
      tutorMode,
      resolvedTutorReference,
      tutorName,
      getHeaders,
      addMessages,
      loadMessages,
    ]
  );

  const handleKeyDown = (event) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent?.isComposing
    ) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#071426] text-white">

      {/* HEADER */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0B1930] px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
            <MessageCircle
              size={19}
              className="text-slate-200"
            />

            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0B1930] ${
                connected
                  ? "bg-emerald-400"
                  : "bg-red-400"
              }`}
            />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">
              Live Chat
            </h3>

            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {tutorMode
                ? "Chat with your students"
                : "Chat with your tutor"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.035] px-2.5 py-1.5">
            {connected ? (
              <Wifi
                size={12}
                className="text-emerald-400"
              />
            ) : (
              <WifiOff
                size={12}
                className="text-red-400"
              />
            )}

            <span className="text-[10px] font-medium text-slate-400">
              {connected ? "Connected" : "Connecting"}
            </span>
          </div>

          <div className="rounded-lg border border-white/[0.07] bg-white/[0.035] px-2.5 py-1.5">
            <span className="text-[10px] font-semibold tabular-nums text-slate-300">
              {messages.length}
            </span>
          </div>
        </div>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mx-3 mt-3 flex shrink-0 items-start gap-2 rounded-xl border border-red-400/15 bg-red-500/[0.08] px-3 py-2.5">
          <AlertCircle
            size={14}
            className="mt-0.5 shrink-0 text-red-400"
          />

          <p className="flex-1 text-xs leading-5 text-red-300">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setError("")}
            className="shrink-0 rounded-md px-1 text-red-400 hover:bg-red-500/10"
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {/* MESSAGES */}
      <div
        ref={messagesContainerRef}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-color:rgba(148,163,184,0.2)_transparent] [scrollbar-width:thin]"
      >
        {loading && messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2
              size={24}
              className="animate-spin"
            />

            <p className="text-xs">
              Connecting to classroom chat...
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/[0.07] bg-white/[0.035]">
              <MessageCircle
                size={26}
                className="text-slate-400"
              />
            </div>

            <p className="mt-4 text-sm font-semibold text-slate-200">
              No messages yet
            </p>

            <p className="mt-1.5 max-w-[220px] text-xs leading-5 text-slate-500">
              {tutorMode
                ? "Messages and questions from your students will appear here."
                : "Send your tutor a message whenever you need help."}
            </p>
          </div>
        ) : (
          messages.map((item, index) => {
            const senderRole = getSenderRole(item);

            const fromTutor =
              senderRole === "tutor" ||
              senderRole === "teacher";

            const ownMessage = tutorMode
              ? fromTutor
              : !fromTutor;

            const senderName = getSenderName(item);

            const displayName = fromTutor
              ? tutorName
              : senderName;

            return (
              <div
                key={getMessageId(item, index)}
                className={`flex w-full ${
                  ownMessage
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`flex max-w-[88%] flex-col ${
                    ownMessage
                      ? "items-end"
                      : "items-start"
                  }`}
                >
                  <div
                    className={`mb-1.5 flex items-center gap-2 ${
                      ownMessage
                        ? "flex-row-reverse"
                        : ""
                    }`}
                  >
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[9px] font-bold ${
                        fromTutor
                          ? "border-slate-400/15 bg-slate-400/10 text-slate-200"
                          : "border-white/[0.08] bg-white/[0.05] text-slate-400"
                      }`}
                    >
                      {String(displayName)
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    <span className="max-w-[130px] truncate text-[10px] font-semibold text-slate-400">
                      {ownMessage
                        ? "You"
                        : displayName}
                    </span>

                    {fromTutor && (
                      <span className="rounded-md border border-slate-400/10 bg-slate-400/[0.08] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-slate-300">
                        Tutor
                      </span>
                    )}
                  </div>

                  <div
                    className={`break-words whitespace-pre-wrap rounded-2xl border px-3.5 py-2.5 text-sm leading-5 ${
                      fromTutor
                        ? "rounded-br-md border-white/[0.09] bg-[#13243B] text-slate-100"
                        : "rounded-bl-md border-white/[0.07] bg-white/[0.055] text-slate-200"
                    }`}
                  >
                    {getMessageText(item)}
                  </div>

                  <span className="mt-1.5 text-[9px] text-slate-600">
                    {formatTime(
                      item?.created_at ||
                      item?.createdAt
                    )}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* INPUT */}
      <div className="shrink-0 border-t border-white/[0.07] bg-[#0B1930] p-3">
        <div className="flex items-end gap-2">
          <div className="relative min-w-0 flex-1">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);

                if (error) {
                  setError("");
                }
              }}
              onKeyDown={handleKeyDown}
              disabled={!classId || sending}
              rows={1}
              maxLength={5000}
              placeholder={
                !classId
                  ? "Classroom ID is missing..."
                  : tutorMode
                    ? "Reply to your students..."
                    : "Ask your tutor a question..."
              }
              className="block max-h-32 min-h-[44px] w-full resize-y rounded-xl border border-white/[0.08] bg-[#050D1A] px-3.5 py-3 text-sm leading-5 text-white outline-none transition placeholder:text-slate-600 focus:border-slate-400/30 focus:ring-2 focus:ring-white/[0.04] disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>

          <button
            type="button"
            onClick={sendMessage}
            disabled={
              sending ||
              !message.trim() ||
              !classId
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-[#172B43] text-white shadow-lg transition hover:bg-[#203A58] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
            title="Send message"
            aria-label="Send message"
          >
            {sending ? (
              <Loader2
                size={18}
                className="animate-spin"
              />
            ) : (
              <Send size={17} />
            )}
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 px-1">
          <p className="text-[9px] text-slate-600">
            Enter to send · Shift + Enter for new line
          </p>

          <span className="text-[9px] tabular-nums text-slate-600">
            {message.length}/5000
          </span>
        </div>
      </div>
    </div>
  );
}
