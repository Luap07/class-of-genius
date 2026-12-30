import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  RefreshCw,
  Mail,
  MailOpen,
  MessageSquare,
  Clock3,
  Trash2,
  X,
  Check,
  ChevronDown,
  Inbox,
  AlertCircle,
  CalendarDays,
  User,
  AtSign,
  Send,
} from "lucide-react";

const API_ROOT = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_URL = `${API_ROOT}/api/admin/contact-messages`;

const getToken = () => {
  const keys = [
    "scholiqen_auth_token",
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    const token = localStorage.getItem(key);
    if (token) return token;
  }

  return null;
};

const request = async (url, options = {}) => {
  const token = getToken();

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || data.error || "Request failed.");
  }

  return data;
};

const isUnread = (message) => message.is_read !== true;

const formatDate = (value) => {
  if (!value) return "Unknown date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const getReplyCount = (message) => Number(message.reply_count || 0);

const ContactMessagesAdmin = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [replies, setReplies] = useState([]);
  const [replyText, setReplyText] = useState("");
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);

  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchMessages = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await request(API_URL);

      setMessages(
        Array.isArray(data) ? data : data.messages || data.data || []
      );
    } catch (err) {
      setError(err.message || "Unable to load contact messages.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (!success) return;

    const timer = setTimeout(() => setSuccess(""), 3500);
    return () => clearTimeout(timer);
  }, [success]);

  const stats = useMemo(() => {
    const unread = messages.filter(isUnread).length;
    const today = new Date();

    const todayCount = messages.filter((message) => {
      if (!message.created_at) return false;

      const date = new Date(message.created_at);

      return (
        date.getDate() === today.getDate() &&
        date.getMonth() === today.getMonth() &&
        date.getFullYear() === today.getFullYear()
      );
    }).length;

    return {
      total: messages.length,
      unread,
      read: messages.length - unread,
      today: todayCount,
    };
  }, [messages]);

  const filteredMessages = useMemo(() => {
    const query = search.trim().toLowerCase();

    return messages.filter((message) => {
      const unread = isUnread(message);

      const matchesFilter =
        filter === "all" ||
        (filter === "unread" && unread) ||
        (filter === "read" && !unread);

      if (!matchesFilter) return false;
      if (!query) return true;

      return [message.name, message.email, message.message].some((value) =>
        String(value || "").toLowerCase().includes(query)
      );
    });
  }, [messages, search, filter]);

  const markAsRead = async (message) => {
    if (!message?.id || !isUnread(message)) return;

    try {
      await request(`${API_URL}/${message.id}/read`, {
        method: "PATCH",
      });

      setMessages((current) =>
        current.map((item) =>
          item.id === message.id ? { ...item, is_read: true } : item
        )
      );

      setSelectedMessage((current) =>
        current?.id === message.id
          ? { ...current, is_read: true }
          : current
      );
    } catch (err) {
      setError(err.message || "Unable to mark message as read.");
    }
  };

  const openMessage = (message) => {
    setSelectedMessage(message);
    setReplies([]);
    setReplyText("");
    setError("");

    markAsRead(message);
  };

  useEffect(() => {
    if (!selectedMessage?.id) return;

    let active = true;

    const loadReplies = async () => {
      try {
        setLoadingReplies(true);

        const data = await request(
          `${API_URL}/${selectedMessage.id}/replies`
        );

        if (active) {
          setReplies(Array.isArray(data.replies) ? data.replies : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load conversation.");
        }
      } finally {
        if (active) setLoadingReplies(false);
      }
    };

    loadReplies();

    return () => {
      active = false;
    };
  }, [selectedMessage?.id]);

  const handleSendReply = async (event) => {
    event.preventDefault();

    const reply = replyText.trim();

    if (!reply || !selectedMessage?.id || sendingReply) return;

    try {
      setSendingReply(true);
      setError("");

      const data = await request(
        `${API_URL}/${selectedMessage.id}/reply`,
        {
          method: "POST",
          body: JSON.stringify({ reply }),
        }
      );

      if (data.data) {
        setReplies((current) => [...current, data.data]);
      }

      setReplyText("");
      setSuccess("Reply saved successfully.");

      // Refresh reply counts on the message list.
      await fetchMessages(true);
    } catch (err) {
      setError(err.message || "Unable to save your reply.");
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      setDeleting(true);
      setError("");

      await request(`${API_URL}/${deleteId}`, {
        method: "DELETE",
      });

      setMessages((current) =>
        current.filter((message) => message.id !== deleteId)
      );

      if (selectedMessage?.id === deleteId) {
        setSelectedMessage(null);
      }

      setDeleteId(null);
      setSuccess("Message deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete message.");
    } finally {
      setDeleting(false);
    }
  };

  const StatCard = ({ icon: Icon, label, value, color, bg }) => (
    <div className="rounded-2xl border border-white/70 bg-white/70 p-5 shadow-sm backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-[#172b4d]">
            {value}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${bg}`}
        >
          <Icon size={20} className={color} />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f6fb] p-6">
        <div className="mx-auto max-w-7xl animate-pulse">
          <div className="h-10 w-64 rounded-xl bg-slate-200" />
          <div className="mt-3 h-5 w-80 rounded-lg bg-slate-200" />

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-28 rounded-2xl bg-white" />
            ))}
          </div>

          <div className="mt-6 h-96 rounded-2xl bg-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f3f6fb] px-4 py-6 text-[#172b4d] sm:px-6 lg:px-10">
      <div className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-blue-200/30 blur-[110px]" />
      <div className="pointer-events-none absolute -right-40 top-40 h-96 w-96 rounded-full bg-indigo-200/25 blur-[110px]" />

      <div className="relative mx-auto max-w-7xl">
        {/* HEADER */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-700">
              <Inbox size={15} />
              Contact Center
            </div>

            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">
              Contact Messages
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage messages submitted through the Scholiqen contact form.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchMessages(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-white px-5 py-3 text-sm font-bold text-[#24446e] shadow-sm transition hover:bg-blue-50 disabled:opacity-60"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* NOTIFICATIONS */}
        <AnimatePresence>
          {(error || success) && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`mt-5 flex items-center gap-3 rounded-xl border p-4 text-sm ${
                error
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {error ? <AlertCircle size={18} /> : <Check size={18} />}

              <span className="flex-1">{error || success}</span>

              <button
                type="button"
                onClick={() => {
                  setError("");
                  setSuccess("");
                }}
              >
                <X size={17} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* STATISTICS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={MessageSquare}
            label="Total Messages"
            value={stats.total}
            color="text-blue-600"
            bg="bg-blue-50"
          />

          <StatCard
            icon={Mail}
            label="Unread"
            value={stats.unread}
            color="text-amber-600"
            bg="bg-amber-50"
          />

          <StatCard
            icon={MailOpen}
            label="Read"
            value={stats.read}
            color="text-emerald-600"
            bg="bg-emerald-50"
          />

          <StatCard
            icon={Clock3}
            label="Today"
            value={stats.today}
            color="text-violet-600"
            bg="bg-violet-50"
          />
        </div>

        {/* SEARCH AND FILTER */}
        <div className="mt-7 flex flex-col gap-3 rounded-2xl border border-white/70 bg-white/65 p-4 shadow-sm backdrop-blur-xl sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or message..."
              className="w-full rounded-xl border border-[#dce6f2] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="relative">
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              className="w-full appearance-none rounded-xl border border-[#dce6f2] bg-white py-3 pl-4 pr-10 text-sm font-semibold text-slate-600 outline-none sm:w-44"
            >
              <option value="all">All Messages</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>

            <ChevronDown
              size={16}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {/* MESSAGE LIST */}
        <div className="mt-6 space-y-3">
          {filteredMessages.length === 0 ? (
            <div className="rounded-2xl border border-white/70 bg-white/65 px-6 py-16 text-center">
              <Inbox size={30} className="mx-auto text-blue-400" />

              <h3 className="mt-4 font-bold">No messages found</h3>

              <p className="mt-2 text-sm text-slate-500">
                {search
                  ? "Try changing your search."
                  : "Contact form submissions will appear here."}
              </p>
            </div>
          ) : (
            filteredMessages.map((message) => {
              const unread = isUnread(message);
              const replyCount = getReplyCount(message);

              return (
                <motion.div
                  key={message.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`group relative rounded-2xl border bg-white/70 shadow-sm transition hover:bg-white ${
                    unread ? "border-blue-200" : "border-white/80"
                  }`}
                >
                  {unread && (
                    <div className="absolute bottom-0 left-0 top-0 w-1 rounded-l-2xl bg-blue-500" />
                  )}

                  <button
                    type="button"
                    onClick={() => openMessage(message)}
                    className="w-full p-5 text-left sm:p-6"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <User size={20} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3 className="truncate text-sm font-bold">
                              {message.name || "Unknown sender"}
                            </h3>

                            {unread && (
                              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-blue-700">
                                New
                              </span>
                            )}
                          </div>

                          <span className="flex items-center gap-1.5 text-xs text-slate-400">
                            <Clock3 size={13} />
                            {formatDate(message.created_at)}
                          </span>
                        </div>

                        <p className="mt-1 flex items-center gap-2 truncate text-xs text-slate-400">
                          <AtSign size={13} />
                          {message.email || "No email provided"}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <p className="line-clamp-2 min-w-0 flex-1 text-sm leading-6 text-slate-500">
                            {message.message || "No message content."}
                          </p>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                              replyCount > 0
                                ? "border-indigo-100 bg-indigo-50 text-indigo-700"
                                : "border-slate-200 bg-slate-50 text-slate-500"
                            }`}
                          >
                            <MessageSquare size={13} />

                            {replyCount === 0
                              ? "No Replies"
                              : `${replyCount} ${
                                  replyCount === 1 ? "Reply" : "Replies"
                                }`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteId(message.id)}
                    title="Delete message"
                    className="absolute bottom-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-500 transition hover:bg-red-100 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </motion.div>
              );
            })
          )}
        </div>

        {messages.length > 0 && (
          <p className="mt-5 text-center text-xs text-slate-400">
            Showing {filteredMessages.length} of {messages.length} messages
          </p>
        )}
      </div>

      {/* MESSAGE DETAILS */}
      <AnimatePresence>
        {selectedMessage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                setSelectedMessage(null);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102440]/50 p-3 backdrop-blur-md sm:p-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 15 }}
              className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/80 bg-[#f8faff] shadow-2xl"
            >
              {/* MODAL HEADER */}
              <div className="flex shrink-0 items-center justify-between border-b border-blue-100 bg-white/80 px-5 py-4 sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <MessageSquare size={19} />
                  </div>

                  <div>
                    <h2 className="font-bold">Message Details</h2>
                    <p className="text-xs text-slate-400">
                      Contact submission
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedMessage(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-white text-slate-500 hover:bg-blue-50"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {/* SENDER */}
                <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <User size={19} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold">
                      {selectedMessage.name || "Unknown sender"}
                    </h3>

                    <p className="truncate text-xs text-slate-500">
                      {selectedMessage.email || "No email provided"}
                    </p>
                  </div>
                </div>

                {/* MESSAGE INFORMATION */}
                <div className="flex flex-wrap gap-3">
                  <div className="flex-1 rounded-xl border border-blue-100 bg-white p-3">
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase text-slate-400">
                      <CalendarDays size={13} />
                      Received
                    </p>

                    <p className="mt-2 text-xs text-slate-600">
                      {formatDate(selectedMessage.created_at)}
                    </p>
                  </div>

                  <div className="flex-1 rounded-xl border border-blue-100 bg-white p-3">
                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase text-slate-400">
                      {selectedMessage.is_read ? (
                        <MailOpen size={13} />
                      ) : (
                        <Mail size={13} />
                      )}
                      Status
                    </p>

                    <p className="mt-2 text-xs font-bold text-emerald-600">
                      {selectedMessage.is_read ? "Read" : "Unread"}
                    </p>
                  </div>
                </div>

                {/* ORIGINAL MESSAGE */}
                <section>
                  <h3 className="mb-2 text-sm font-bold">
                    Original Message
                  </h3>

                  <div className="whitespace-pre-wrap rounded-xl border border-blue-100 bg-white p-4 text-sm leading-6 text-slate-600">
                    {selectedMessage.message || "No message content."}
                  </div>
                </section>

                {/* CONVERSATION HISTORY */}
                <section className="rounded-xl border border-blue-100 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-bold">
                      <MessageSquare size={16} className="text-blue-600" />
                      Conversation
                    </h3>

                    <span className="text-[11px] font-semibold text-slate-400">
                      {replies.length}{" "}
                      {replies.length === 1 ? "Reply" : "Replies"}
                    </span>
                  </div>

                  <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                    {loadingReplies ? (
                      <p className="py-3 text-center text-xs text-slate-400">
                        Loading conversation...
                      </p>
                    ) : replies.length > 0 ? (
                      replies.map((item) => (
                        <div
                          key={item.id}
                          className="ml-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2.5"
                        >
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-indigo-700">
                              Scholiqen Admin
                            </span>

                            <span className="text-[10px] text-slate-400">
                              {formatDate(item.created_at)}
                            </span>
                          </div>

                          <p className="whitespace-pre-wrap text-xs leading-5 text-slate-600">
                            {item.reply}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="py-3 text-center text-xs text-slate-400">
                        No replies yet.
                      </p>
                    )}
                  </div>
                </section>

                {/* REPLY COMPOSER */}
                <form
                  onSubmit={handleSendReply}
                  className="rounded-xl border border-blue-100 bg-white p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-bold">Write a reply</h3>

                    <span className="truncate text-[11px] text-slate-400">
                      {selectedMessage.email}
                    </span>
                  </div>

                  <textarea
                    value={replyText}
                    onChange={(event) => setReplyText(event.target.value)}
                    rows={3}
                    maxLength={10000}
                    placeholder="Type your response..."
                    className="w-full resize-y rounded-xl border border-[#dce6f2] bg-[#f9fbff] px-3 py-2.5 text-sm leading-5 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="text-[10px] text-slate-400">
                      Saved to conversation
                    </span>

                    <button
                      type="submit"
                      disabled={!replyText.trim() || sendingReply}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#2457a7] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#194887] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send size={14} />
                      {sendingReply ? "Saving..." : "Save Reply"}
                    </button>
                  </div>
                </form>

                {/* ACTIONS */}
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setDeleteId(selectedMessage.id)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-100"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMessage(null)}
                    className="flex flex-1 items-center justify-center rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-blue-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DELETE CONFIRMATION */}
      <AnimatePresence>
        {deleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#102440]/50 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md rounded-3xl border border-white bg-[#f8faff] p-6 shadow-2xl"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500">
                <Trash2 size={20} />
              </div>

              <h2 className="mt-4 text-xl font-black">
                Delete this message?
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                This permanently removes the message and its conversation
                history. This action cannot be undone.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteId(null)}
                  disabled={deleting}
                  className="flex-1 rounded-xl border border-blue-100 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-blue-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-bold text-white hover:bg-red-600 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ContactMessagesAdmin;