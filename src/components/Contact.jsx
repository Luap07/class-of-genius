
import React, { useState } from "react";
import {
  MessageCircle,
  Send,
  Mail,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  MapPin,
  Phone,
  Clock3,
  Headphones,
  ShieldCheck,
  GraduationCap,
  Trophy,
  Search,
  MessageSquare,
  LockKeyhole,
  RefreshCw,
  BookOpen,
  Copy,
  Eye,
  EyeOff,
  Sparkles,
  Layers3,
  Brain,
  PencilLine,
} from "lucide-react";

import cogLogo from "../assets/cog.png";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const CONTACT_ENDPOINT = `${API_BASE}/api/admin/contact-messages/submit`;
const THREAD_ENDPOINT = `${API_BASE}/api/admin/contact-messages/thread`;

const WHATSAPP_NUMBER = "2348030877969";

const inputClass =
  "w-full rounded-xl border border-[#d5e2f4] bg-[#f8fbff] py-4 pl-12 pr-4 text-sm font-medium text-[#172b4d] outline-none transition duration-300 placeholder:text-[#91a2ba] focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass = "mb-2 block text-sm font-bold text-[#172b4d]";

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [submittedToken, setSubmittedToken] = useState("");

  const [lookup, setLookup] = useState({
    email: "",
    token: "",
  });

  const [conversation, setConversation] = useState(null);
  const [conversationLoading, setConversationLoading] = useState(false);
  const [conversationError, setConversationError] = useState("");
  const [visitorReply, setVisitorReply] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [conversationSuccess, setConversationSuccess] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [copied, setCopied] = useState(false);

  const features = [
    {
      icon: Headphones,
      title: "Quick Support",
      description: "We're here to help",
    },
    {
      icon: ShieldCheck,
      title: "Trusted Platform",
      description: "Safe and secure",
    },
    {
      icon: GraduationCap,
      title: "Quality Education",
      description: "Learn without limits",
    },
    {
      icon: Trophy,
      title: "Student Success",
      description: "Our priority",
    },
  ];

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  // =========================================================
  // SUBMIT A NEW CONTACT MESSAGE
  // =========================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setSuccess("");
    setError("");
    setSubmittedToken("");
    setConversation(null);

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const message = form.message.trim();

    if (!name || !email || !message) {
      setError("Please fill in all fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          message,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send your message. Please try again."
        );
      }

      const token =
        data.conversationToken ||
        data.data?.conversationToken ||
        data.data?.conversation_token ||
        "";

      setSuccess(
        data.message ||
          "Your message has been sent successfully. Our team will get back to you."
      );

      setForm({
        name: "",
        email: "",
        message: "",
      });

      if (token) {
        setSubmittedToken(token);

        setLookup({
          email,
          token,
        });

        setConversationSuccess(
          "Your conversation access code is ready. Save it somewhere safe."
        );
      } else {
        setConversationError(
          "Your message was submitted, but no access code was returned. Please contact support."
        );
      }
    } catch (err) {
      console.error("CONTACT FORM ERROR:", err);
      setError(
        err.message || "Unable to send your message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // CONVERSATION LOOKUP
  // =========================================================

  const handleLookupChange = (event) => {
    const { name, value } = event.target;

    setLookup((previous) => ({
      ...previous,
      [name]: value,
    }));

    setConversationError("");
    setConversationSuccess("");
  };

  const loadConversation = async () => {
    const email = lookup.email.trim().toLowerCase();
    const token = lookup.token.trim().toUpperCase();

    if (!email || !token) {
      setConversationError(
        "Enter your email address and conversation access code."
      );
      return;
    }

    setConversationLoading(true);
    setConversationError("");
    setConversationSuccess("");

    try {
      const response = await fetch(`${THREAD_ENDPOINT}/lookup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          token,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to find your conversation."
        );
      }

      const thread =
        data.conversation ||
        data.data ||
        data.thread ||
        null;

      if (!thread) {
        throw new Error("No conversation details were returned.");
      }

      setConversation(thread);
      setLookup({ email, token });
      setConversationSuccess("Your conversation has been loaded.");
    } catch (err) {
      console.error("CONTACT LOOKUP ERROR:", err);
      setConversation(null);
      setConversationError(
        err.message || "Unable to load your conversation."
      );
    } finally {
      setConversationLoading(false);
    }
  };

  const handleLookup = async (event) => {
    event?.preventDefault();
    await loadConversation();
  };

  // =========================================================
  // VISITOR REPLY
  // =========================================================

  const handleVisitorReply = async (event) => {
    event.preventDefault();

    const reply = visitorReply.trim();

    if (!reply) {
      setConversationError("Please enter your reply.");
      return;
    }

    if (!conversation) {
      setConversationError("Please open a conversation first.");
      return;
    }

    setReplyLoading(true);
    setConversationError("");
    setConversationSuccess("");

    try {
      const response = await fetch(`${THREAD_ENDPOINT}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: lookup.email.trim().toLowerCase(),
          token: lookup.token.trim().toUpperCase(),
          reply,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to send your reply.");
      }

      setVisitorReply("");
      setConversationSuccess(
        data.message || "Your reply has been sent successfully."
      );

      await loadConversation();
    } catch (err) {
      console.error("VISITOR REPLY ERROR:", err);
      setConversationError(
        err.message || "Unable to send your reply."
      );
    } finally {
      setReplyLoading(false);
    }
  };

  // =========================================================
  // HELPERS
  // =========================================================

  const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("en-NG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const replies = conversation?.replies || [];

  const originalMessage =
    conversation?.message?.message ||
    conversation?.original_message ||
    conversation?.message_text ||
    "";

  const copyAccessCode = async () => {
    try {
      await navigator.clipboard.writeText(submittedToken);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setConversationError(
        "Unable to copy automatically. Please select and copy the code."
      );
    }
  };

  // =========================================================
  // PAGE
  // =========================================================

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#eaf3ff] text-[#10264b]">
      {/* BACKGROUND */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-blue-300/30 blur-[130px]" />
        <div className="absolute -right-40 top-40 h-[500px] w-[500px] rounded-full bg-cyan-300/20 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[400px] w-[400px] rounded-full bg-indigo-300/20 blur-[130px]" />
        <div className="absolute right-0 top-0 h-[600px] w-[40%] -skew-x-12 bg-gradient-to-b from-blue-200/40 to-transparent" />
      </div>

      <div className="relative z-10">
        {/* =====================================================
            MAIN CONTACT SECTION
        ===================================================== */}

        <section className="mx-auto max-w-[1500px] px-4 pb-8 pt-10 sm:px-7 sm:pt-14 lg:px-10 lg:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
            {/* LEFT SIDE */}

            <div className="relative">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/70 px-4 py-2 text-xs font-black uppercase tracking-wider text-blue-700 shadow-sm backdrop-blur-xl">
                <Send size={14} />
                Get in Touch
              </div>

              <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-[#10264b] sm:text-6xl lg:text-7xl">
                Contact{" "}
                <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
                  Us
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-8 text-[#526783] sm:text-lg">
                We'd love to hear from you! Whether you have a question,
                suggestion, or need support, our team is here to help.
              </p>

              {/* UNIQUE SCHOLIQEN LEARNING VISUAL + WHATSAPP */}

              <div className="relative mt-9 grid items-center gap-5 sm:grid-cols-[0.95fr_1.05fr]">
                {/* CUSTOM LEARNING VISUAL */}

                <div className="group relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-br from-[#0a2855] via-[#123e79] to-[#087fba] p-6 shadow-[0_18px_50px_rgba(22,64,120,0.19)]">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border-[30px] border-white/5" />
                  <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl" />

                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 p-2 backdrop-blur">
                        <img
                          src={cogLogo}
                          alt="Scholiqen"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div>
                        <p className="text-sm font-black text-white">
                          Scholiqen
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-blue-200">
                          Learning Hub
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full border border-cyan-200/30 bg-cyan-300/10 px-3 py-1 text-[9px] font-black uppercase tracking-wider text-cyan-100">
                      Explore
                    </span>
                  </div>

                  <div className="relative z-10 my-7">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-200">
                      Knowledge in motion
                    </p>
                    <h2 className="mt-2 max-w-xs text-3xl font-black leading-tight text-white sm:text-4xl">
                      Learn.
                      <br />
                      Practice.
                      <br />
                      <span className="text-cyan-300">Excel.</span>
                    </h2>
                    <p className="mt-3 max-w-[240px] text-xs leading-6 text-blue-100/80">
                      A connected space for ideas, discovery and better
                      learning.
                    </p>
                  </div>

                  <div className="relative z-10 grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition duration-300 group-hover:-translate-y-1">
                      <BookOpen size={19} className="text-cyan-200" />
                      <p className="mt-3 text-[10px] font-bold text-white">
                        Resources
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition delay-75 duration-300 group-hover:-translate-y-1">
                      <Brain size={19} className="text-cyan-200" />
                      <p className="mt-3 text-[10px] font-bold text-white">
                        Ideas
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition delay-150 duration-300 group-hover:-translate-y-1">
                      <GraduationCap size={19} className="text-cyan-200" />
                      <p className="mt-3 text-[10px] font-bold text-white">
                        Growth
                      </p>
                    </div>
                  </div>

                  <div className="pointer-events-none absolute right-7 top-[115px] h-14 w-14 rounded-2xl border border-white/15 bg-white/10 p-3 text-cyan-100 shadow-xl backdrop-blur-md">
                    <Layers3 size={30} />
                  </div>

                  <div className="pointer-events-none absolute right-16 top-[190px] h-10 w-10 rounded-xl border border-white/15 bg-cyan-300/10 p-2 text-cyan-100">
                    <PencilLine size={22} />
                  </div>
                </div>

                {/* WHATSAPP */}

                <div className="flex flex-col items-center justify-center rounded-[28px] border border-white/80 bg-white/65 px-5 py-7 text-center shadow-[0_15px_45px_rgba(22,64,120,0.08)] backdrop-blur-xl sm:px-6">
                  <div className="relative flex h-32 w-32 items-center justify-center rounded-full border-[7px] border-emerald-100 bg-gradient-to-br from-[#25D366] to-[#0da94b] shadow-[0_12px_35px_rgba(37,211,102,0.32)] sm:h-36 sm:w-36">
                    <div className="absolute inset-2 rounded-full border border-white/30" />

                    <MessageCircle
                      size={82}
                      strokeWidth={2.3}
                      className="relative text-white"
                      fill="rgba(255,255,255,0.08)"
                    />

                    <div className="absolute bottom-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#25D366] text-white">
                      <Phone size={17} fill="currentColor" />
                    </div>
                  </div>

                  <p className="mt-5 text-lg font-black text-[#10264b]">
                    Chat with us on
                  </p>

                  <h2 className="mt-1 text-3xl font-black tracking-tight text-[#12a951] sm:text-4xl">
                    WhatsApp
                  </h2>

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Need a quick response? Talk directly with our team.
                  </p>

                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex w-full items-center justify-center gap-3 rounded-xl bg-[#092657] px-5 py-4 text-sm font-black text-white shadow-lg shadow-blue-900/15 transition duration-300 hover:-translate-y-1 hover:bg-[#123d79]"
                  >
                    <MessageCircle size={20} />
                    Click to Chat
                    <ArrowUpRight size={17} />
                  </a>
                </div>
              </div>

              {/* CONTACT DETAILS */}

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Mail size={19} />
                  </div>
                  <p className="text-xs font-bold text-slate-500">
                    Email Us
                  </p>
                  <a
                    href="mailto:scholiqen@gmail.com"
                    className="mt-1 block break-all text-sm font-black text-blue-700 hover:underline"
                  >
                    scholiqen@gmail.com
                  </a>
                </div>

                <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
                    <Phone size={19} />
                  </div>
                  <p className="text-xs font-bold text-slate-500">
                    Call Us
                  </p>
                  <a
                    href="tel:+2348153274924"
                    className="mt-1 block text-sm font-black text-blue-700 hover:underline"
                  >
                    +234 815 327 4924
                  </a>
                </div>

                <div className="rounded-2xl border border-white/80 bg-white/70 p-4 shadow-sm backdrop-blur-xl">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <MapPin size={19} />
                  </div>
                  <p className="text-xs font-bold text-slate-500">
                    Our Location
                  </p>
                  <p className="mt-1 text-sm font-black text-blue-700">
                    Lagos, Nigeria
                  </p>
                </div>
              </div>

              {/* BUSINESS HOURS */}

              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/80 bg-white/60 p-4 backdrop-blur-xl">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <Clock3 size={19} />
                </div>
                <div>
                  <p className="text-sm font-black text-[#10264b]">
                    Business Hours
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Monday – Friday · 8AM – 6PM (WAT)
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE - CONTACT FORM */}

            <div className="relative">
              <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-cyan-300/30 blur-[70px]" />

              <div className="relative overflow-hidden rounded-[30px] border border-white/90 bg-white/85 shadow-[0_25px_80px_rgba(20,58,110,0.13)] backdrop-blur-2xl">
                <div className="border-b border-blue-100 bg-gradient-to-r from-blue-50/90 via-white to-cyan-50/80 px-6 py-7 sm:px-9">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#092657] text-white shadow-lg shadow-blue-900/15">
                      <MessageCircle size={23} />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black tracking-tight text-[#10264b]">
                        Send Us a Message
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        We'd love to hear from you.
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 text-sm leading-6 text-[#64748b]">
                    Fill in the form below and our team will get back to
                    you as soon as possible.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6 p-6 sm:p-9">
                  <div>
                    <label htmlFor="name" className={labelClass}>
                      Your Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400"
                      />
                      <input
                        id="name"
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="Enter your name"
                        disabled={loading}
                        autoComplete="name"
                        maxLength={150}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="email" className={labelClass}>
                      Your Email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail
                        size={19}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400"
                      />
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="Enter your email address"
                        disabled={loading}
                        autoComplete="email"
                        maxLength={255}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="message" className={labelClass}>
                      Your Message <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <MessageCircle
                        size={19}
                        className="absolute left-4 top-5 text-blue-400"
                      />
                      <textarea
                        id="message"
                        name="message"
                        value={form.message}
                        onChange={handleChange}
                        placeholder="Type your message here..."
                        rows={7}
                        maxLength={10000}
                        disabled={loading}
                        required
                        className="w-full resize-none rounded-xl border border-[#d5e2f4] bg-[#f8fbff] py-4 pl-12 pr-4 text-sm font-medium leading-6 text-[#172b4d] outline-none transition duration-300 placeholder:text-[#91a2ba] focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>
                    <p className="mt-2 text-right text-[11px] text-slate-400">
                      {form.message.length}/10,000 characters
                    </p>
                  </div>

                  {success && (
                    <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                      <CheckCircle2 size={20} className="mt-0.5 shrink-0" />
                      <span>{success}</span>
                    </div>
                  )}

                  {error && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      <AlertCircle size={20} className="mt-0.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-500 px-6 py-5 text-base font-black text-white shadow-[0_10px_25px_rgba(37,99,235,0.23)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_15px_35px_rgba(37,99,235,0.3)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                  >
                    <Send
                      size={20}
                      className={loading ? "animate-pulse" : ""}
                    />
                    {loading ? "Sending Message..." : "Send Message"}
                    {!loading && (
                      <ArrowUpRight
                        size={19}
                        className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
                      />
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-2 border-t border-blue-100 pt-5 text-center">
                    <ShieldCheck size={16} className="shrink-0 text-blue-500" />
                    <p className="text-xs leading-5 text-slate-400">
                      Your message is securely submitted to the Scholiqen
                      administration system.
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            VISITOR CONVERSATION CENTRE
        ===================================================== */}

        <section
          id="my-messages"
          className="mx-auto max-w-[1500px] px-4 pb-12 pt-5 sm:px-7 lg:px-10"
        >
          <div className="relative overflow-hidden rounded-[32px] border border-white/90 bg-white/75 shadow-[0_25px_80px_rgba(20,58,110,0.10)] backdrop-blur-2xl">
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-cyan-200/40 blur-[90px]" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full bg-blue-200/40 blur-[90px]" />

            {/* HEADER */}

            <div className="relative border-b border-blue-100 bg-gradient-to-r from-[#f0f6ff] via-white to-[#eefaff] px-6 py-8 sm:px-9 sm:py-10">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-[66px] w-[66px] shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-white p-2 shadow-[0_8px_25px_rgba(30,64,175,0.10)]">
                    <img
                      src={cogLogo}
                      alt="Scholiqen"
                      className="h-full w-full object-contain"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-blue-700">
                        Support Centre
                      </span>
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-[#10264b] sm:text-3xl">
                      My Conversations
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Follow up on your messages and hear back from our team.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700 sm:self-center">
                  <ShieldCheck size={17} />
                  Private Conversation
                </div>
              </div>
            </div>

            <div className="relative grid gap-8 p-6 sm:p-9 lg:grid-cols-[0.8fr_1.2fr]">
              {/* LOOKUP PANEL */}

              <div>
                <div className="mb-5">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                    <Search size={21} />
                  </div>
                  <h3 className="text-xl font-black text-[#10264b]">
                    Find Your Messages
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Enter the email address you used when contacting us and
                    your private conversation access code.
                  </p>
                </div>

                <form onSubmit={handleLookup} className="space-y-5">
                  <div>
                    <label htmlFor="lookup-email" className={labelClass}>
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400"
                      />
                      <input
                        id="lookup-email"
                        type="email"
                        name="email"
                        value={lookup.email}
                        onChange={handleLookupChange}
                        placeholder="Enter your email"
                        required
                        disabled={conversationLoading}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="lookup-token" className={labelClass}>
                      Conversation Access Code
                    </label>
                    <div className="relative">
                      <LockKeyhole
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400"
                      />
                      <input
                        id="lookup-token"
                        type={showToken ? "text" : "password"}
                        name="token"
                        value={lookup.token}
                        onChange={handleLookupChange}
                        placeholder="SQA-CONTACT-..."
                        required
                        disabled={conversationLoading}
                        autoComplete="off"
                        className={`${inputClass} pr-16`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken((previous) => !previous)}
                        aria-label={showToken ? "Hide access code" : "Show access code"}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-600"
                      >
                        {showToken ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {conversationError && (
                    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                      <AlertCircle size={19} className="mt-0.5 shrink-0" />
                      <span>{conversationError}</span>
                    </div>
                  )}

                  {conversationSuccess && (
                    <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                      <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                      <span>{conversationSuccess}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={conversationLoading}
                    className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#092657] px-5 py-4 text-sm font-black text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-[#123d79] disabled:opacity-60"
                  >
                    {conversationLoading ? (
                      <>
                        <RefreshCw size={18} className="animate-spin" />
                        Finding Conversation...
                      </>
                    ) : (
                      <>
                        <Search size={18} />
                        View My Conversations
                        <ArrowUpRight size={17} />
                      </>
                    )}
                  </button>
                </form>

                {/* ACCESS CODE */}

                {submittedToken && (
                  <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                    <div className="flex items-center gap-2 text-sm font-black text-emerald-800">
                      <CheckCircle2 size={19} />
                      Save Your Access Code
                    </div>
                    <p className="mt-2 text-xs leading-5 text-emerald-700">
                      This private code is the key to your conversation.
                      Save it somewhere safe. You will need it to return.
                    </p>
                    <div className="mt-3 break-all rounded-xl border border-emerald-200 bg-white p-3 font-mono text-sm font-bold text-[#10264b]">
                      {submittedToken}
                    </div>
                    <button
                      type="button"
                      onClick={copyAccessCode}
                      className="mt-3 inline-flex items-center gap-2 text-xs font-black text-emerald-800 underline"
                    >
                      <Copy size={14} />
                      {copied ? "Copied!" : "Copy Access Code"}
                    </button>
                  </div>
                )}

                <div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <LockKeyhole
                    size={18}
                    className="mt-0.5 shrink-0 text-blue-600"
                  />
                  <p className="text-xs leading-5 text-slate-600">
                    Your conversations are private. Only someone with the
                    correct email address and access code can retrieve them.
                    Do not share your access code with anyone.
                  </p>
                </div>
              </div>

              {/* CONVERSATION DISPLAY */}

              <div className="min-w-0">
                {!conversation ? (
                  <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[26px] border border-dashed border-blue-200 bg-gradient-to-br from-[#f5f9ff] to-[#f0faff] px-6 py-12 text-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-[25px] border border-blue-100 bg-white shadow-[0_10px_35px_rgba(30,64,175,0.10)]">
                      <img
                        src={cogLogo}
                        alt="Scholiqen"
                        className="h-14 w-14 object-contain"
                      />
                    </div>
                    <h3 className="mt-6 text-xl font-black text-[#10264b]">
                      Your Conversation Awaits
                    </h3>
                    <p className="mt-2 max-w-sm text-sm leading-7 text-slate-500">
                      Enter your email and private access code to view your
                      original message, our replies and continue the
                      conversation.
                    </p>
                    <div className="mt-6 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-blue-600 shadow-sm">
                      <MessageSquare size={15} />
                      Your support history in one place
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-[26px] border border-blue-100 bg-white shadow-sm">
                    {/* CONVERSATION HEADER */}

                    <div className="flex flex-col gap-3 border-b border-blue-100 bg-gradient-to-r from-[#f0f6ff] to-[#f3fbff] p-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
                          <img
                            src={cogLogo}
                            alt="Scholiqen"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div>
                          <h3 className="font-black text-[#10264b]">
                            Support Conversation
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            {conversation.name || "Your conversation"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleLookup}
                        disabled={conversationLoading}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
                      >
                        <RefreshCw
                          size={14}
                          className={conversationLoading ? "animate-spin" : ""}
                        />
                        Refresh
                      </button>
                    </div>

                    {/* ORIGINAL MESSAGE */}

                    <div className="border-b border-blue-50 p-5">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <span className="rounded-full bg-blue-100 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-blue-700">
                          Original Message
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatDate(conversation.created_at)}
                        </span>
                      </div>
                      <div className="rounded-2xl rounded-tl-sm bg-[#f1f6ff] p-4">
                        <p className="whitespace-pre-wrap text-sm leading-7 text-[#334b68]">
                          {originalMessage}
                        </p>
                      </div>
                    </div>

                    {/* REPLY HISTORY */}

                    <div className="p-5">
                      <div className="mb-5 flex items-center justify-between">
                        <h4 className="flex items-center gap-2 text-sm font-black text-[#10264b]">
                          <MessageSquare size={17} className="text-blue-600" />
                          Conversation History
                        </h4>
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold text-blue-700">
                          {replies.length}{" "}
                          {replies.length === 1 ? "Reply" : "Replies"}
                        </span>
                      </div>

                      <div className="max-h-[430px] space-y-4 overflow-y-auto pr-1">
                        {replies.length === 0 && (
                          <div className="rounded-2xl border border-dashed border-blue-200 bg-[#f8fbff] px-5 py-8 text-center">
                            <MessageCircle
                              size={28}
                              className="mx-auto text-blue-300"
                            />
                            <p className="mt-3 text-sm font-bold text-[#10264b]">
                              No replies yet
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              Our team will respond here once your message
                              has been reviewed.
                            </p>
                          </div>
                        )}

                        {replies.map((item, index) => {
                          const isAdmin =
                            item.sender === "admin" ||
                            item.sender_type === "admin" ||
                            item.role === "admin" ||
                            item.is_admin === true;

                          return (
                            <div
                              key={item.id || index}
                              className={`flex ${
                                isAdmin ? "justify-start" : "justify-end"
                              }`}
                            >
                              <div
                                className={`max-w-[90%] rounded-2xl p-4 ${
                                  isAdmin
                                    ? "rounded-tl-sm border border-blue-100 bg-[#f0f6ff]"
                                    : "rounded-tr-sm bg-[#092657] text-white"
                                }`}
                              >
                                <div className="mb-2 flex items-center justify-between gap-5">
                                  <span
                                    className={`text-[10px] font-black uppercase tracking-wider ${
                                      isAdmin
                                        ? "text-blue-700"
                                        : "text-cyan-200"
                                    }`}
                                  >
                                    {isAdmin ? "Scholiqen Support" : "You"}
                                  </span>
                                  <span
                                    className={`text-[10px] ${
                                      isAdmin
                                        ? "text-slate-400"
                                        : "text-blue-200"
                                    }`}
                                  >
                                    {formatDate(item.created_at)}
                                  </span>
                                </div>
                                <p
                                  className={`whitespace-pre-wrap text-sm leading-7 ${
                                    isAdmin ? "text-[#334b68]" : "text-white"
                                  }`}
                                >
                                  {item.reply}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* VISITOR REPLY FORM */}

                      <form
                        onSubmit={handleVisitorReply}
                        className="mt-6 border-t border-blue-100 pt-5"
                      >
                        <label
                          htmlFor="visitor-reply"
                          className="mb-2 block text-sm font-black text-[#10264b]"
                        >
                          Reply to Scholiqen
                        </label>

                        <textarea
                          id="visitor-reply"
                          value={visitorReply}
                          onChange={(event) => {
                            setVisitorReply(event.target.value);
                            setConversationError("");
                          }}
                          placeholder="Write your follow-up message..."
                          rows={4}
                          maxLength={10000}
                          disabled={replyLoading}
                          className="w-full resize-none rounded-xl border border-[#d5e2f4] bg-[#f8fbff] p-4 text-sm leading-6 text-[#172b4d] outline-none transition placeholder:text-[#91a2ba] focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60"
                        />

                        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                          <span>{visitorReply.length}/10,000 characters</span>
                          <span>Private conversation</span>
                        </div>

                        {conversationError && (
                          <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            <AlertCircle
                              size={18}
                              className="mt-0.5 shrink-0"
                            />
                            <span>{conversationError}</span>
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={replyLoading || !visitorReply.trim()}
                          className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-500 px-5 py-4 text-sm font-black text-white shadow-lg shadow-blue-900/10 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                        >
                          {replyLoading ? (
                            <>
                              <RefreshCw size={18} className="animate-spin" />
                              Sending Reply...
                            </>
                          ) : (
                            <>
                              <Send size={18} />
                              Send Reply
                              <ArrowUpRight size={17} />
                            </>
                          )}
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            FEATURES STRIP
        ===================================================== */}

        <section className="mx-auto max-w-[1500px] px-4 pb-8 sm:px-7 lg:px-10">
          <div className="grid grid-cols-2 gap-4 rounded-[25px] border border-white/90 bg-white/75 p-5 shadow-[0_15px_45px_rgba(22,64,120,0.08)] backdrop-blur-xl lg:grid-cols-4 lg:px-8 lg:py-7">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className={`flex items-center gap-3 px-2 py-2 ${
                    index !== 0
                      ? "lg:border-l lg:border-blue-200 lg:pl-7"
                      : ""
                  }`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#123e80]">
                    <Icon size={24} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-[#10264b] sm:text-base">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <footer className="relative overflow-hidden rounded-t-[25px] bg-[#061d43] px-5 py-8 text-white sm:px-8 lg:px-12">
          <div className="pointer-events-none absolute -right-20 -top-32 h-64 w-64 rounded-full bg-blue-500/20 blur-[90px]" />

          <div className="relative mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 p-2">
                <img
                  src={cogLogo}
                  alt="Scholiqen"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="font-black">Scholiqen Academy</p>
                <p className="mt-1 text-xs text-blue-200">
                  Learn • Practice • Excel
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-emerald-500"
              >
                <MessageCircle size={19} />
              </a>
              <a
                href="mailto:scholiqen@gmail.com"
                aria-label="Email"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-blue-500"
              >
                <Mail size={19} />
              </a>
            </div>

            <div className="text-center sm:text-right">
              <p className="text-sm font-bold text-blue-100">
                Building a Smarter Generation
              </p>
              <div className="mx-auto mt-2 h-1 w-20 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 sm:ml-auto" />
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
};

export default Contact;
