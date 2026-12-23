
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  FileDown,
  FileText,
  FolderOpen,
  Menu,
  NotebookPen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

/* ============================================================
   SCHOLIQEN STUDY NOTES
============================================================ */

const SUBJECTS = [
  "General",
  "Mathematics",
  "English Language",
  "Physics",
  "Chemistry",
  "Biology",
  "Economics",
  "Government",
  "Literature",
  "Agricultural Science",
  "Computer Studies",
];

const COLORS = ["blue", "purple", "green", "orange", "pink"];

const COLOR_STYLES = {
  blue: {
    dot: "bg-sky-500",
    active: "border-sky-200 bg-sky-50/70",
    badge: "bg-sky-100 text-sky-700",
  },
  purple: {
    dot: "bg-purple-500",
    active: "border-purple-200 bg-purple-50/70",
    badge: "bg-purple-100 text-purple-700",
  },
  green: {
    dot: "bg-emerald-500",
    active: "border-emerald-200 bg-emerald-50/70",
    badge: "bg-emerald-100 text-emerald-700",
  },
  orange: {
    dot: "bg-orange-500",
    active: "border-orange-200 bg-orange-50/70",
    badge: "bg-orange-100 text-orange-700",
  },
  pink: {
    dot: "bg-pink-500",
    active: "border-pink-200 bg-pink-50/70",
    badge: "bg-pink-100 text-pink-700",
  },
};

const STORAGE_KEY = "scholiqen_student_study_notes_v1";

const PAGE_BG = "#f4f3ef";
const CARD_BG = "#fbfaf7";
const ACCENT = "#159b91";

/* ============================================================
   HELPERS
============================================================ */

function makeId() {
  return (
    globalThis.crypto?.randomUUID?.() ||
    `note-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

function getStudentStorageKey() {
  try {
    const user =
      JSON.parse(localStorage.getItem("scholiqen_academy_user") || "null") ||
      JSON.parse(localStorage.getItem("scholiqen_current_user") || "null");

    const studentId =
      user?.studentReference ||
      user?.studentId ||
      user?.enrollmentId ||
      user?.id;

    return studentId ? `${STORAGE_KEY}_${studentId}` : STORAGE_KEY;
  } catch {
    return STORAGE_KEY;
  }
}

function getPreview(content = "") {
  return content.replace(/\s+/g, " ").trim().slice(0, 115);
}

function getWordCount(content = "") {
  return content.trim() ? content.trim().split(/\s+/).length : 0;
}

function formatDate(date) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Just now";

  return parsed.toLocaleString([], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeNote(note) {
  return {
    id: String(note.id || makeId()),
    title: String(note.title || "Untitled note"),
    subject: SUBJECTS.includes(note.subject) ? note.subject : "General",
    topic: String(note.topic || ""),
    content: String(note.content || ""),
    color: COLORS.includes(note.color) ? note.color : "blue",
    createdAt: note.createdAt || new Date().toISOString(),
    updatedAt: note.updatedAt || new Date().toISOString(),
  };
}

function downloadFile(
  filename,
  content,
  type = "text/plain;charset=utf-8"
) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilename(value) {
  return (
    (value || "study-note")
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
      .replace(/\s+/g, "-")
      .slice(0, 70) || "study-note"
  );
}

/* ============================================================
   REUSABLE SMALL COMPONENTS
============================================================ */

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <div className="rounded-2xl border border-[#e9e7e0] bg-[#fbfaf7] p-4 shadow-[0_4px_16px_rgba(40,40,30,0.025)]">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f3ef] text-[#168f83]">
        <Icon size={19} />
      </div>

      <p className="text-sm font-extrabold text-[#343a38]">
        {title}
      </p>

      <p className="mt-1 text-xs leading-5 text-[#858982]">
        {description}
      </p>
    </div>
  );
}

/* ============================================================
   MAIN COMPONENT
============================================================ */

export default function StudentStudyNotes() {
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const saveTimer = useRef(null);

  const storageKey = useMemo(() => getStudentStorageKey(), []);

  const [showWelcome, setShowWelcome] = useState(true);

  const [notes, setNotes] = useState([]);
  const [activeNoteId, setActiveNoteId] = useState(null);

  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saveMessage, setSaveMessage] = useState("All changes saved");

  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [notification, setNotification] = useState("");

  const [draft, setDraft] = useState({
    title: "",
    subject: "General",
    topic: "",
    content: "",
    color: "blue",
  });

  const activeNote = useMemo(
    () => notes.find((note) => note.id === activeNoteId) || null,
    [notes, activeNoteId]
  );

  const filteredNotes = useMemo(() => {
    const term = search.toLowerCase().trim();

    return notes
      .filter((note) => {
        const matchesSubject =
          subjectFilter === "All" || note.subject === subjectFilter;

        const matchesSearch =
          !term ||
          note.title.toLowerCase().includes(term) ||
          note.content.toLowerCase().includes(term) ||
          note.topic.toLowerCase().includes(term);

        return matchesSubject && matchesSearch;
      })
      .sort(
        (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
      );
  }, [notes, search, subjectFilter]);

  const totalWords = getWordCount(draft.content);

  const totalSubjects = useMemo(
    () => new Set(notes.map((note) => note.subject)).size,
    [notes]
  );

  const notify = useCallback((message) => {
    setNotification(message);
    window.setTimeout(() => setNotification(""), 2800);
  }, []);

  const persistNotes = useCallback(
    (updatedNotes) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(updatedNotes));
        setSaveMessage("All changes saved");
        return true;
      } catch (error) {
        console.error("Study notes storage error:", error);
        setSaveMessage("Storage is full");
        notify("Could not save. Export your notes to create a backup.");
        return false;
      }
    },
    [storageKey, notify]
  );

  /* ==========================================================
     LOAD NOTES
  ========================================================== */

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      const parsed = stored ? JSON.parse(stored) : [];

      const loaded = Array.isArray(parsed)
        ? parsed.map(normalizeNote)
        : [];

      setNotes(loaded);

      if (loaded.length) {
        const sorted = [...loaded].sort(
          (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
        );

        setActiveNoteId(sorted[0].id);
      }
    } catch (error) {
      console.error("Could not load study notes:", error);
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [storageKey]);

  /* ==========================================================
     LOAD ACTIVE NOTE INTO EDITOR
  ========================================================== */

  useEffect(() => {
    if (!activeNote) {
      setDraft({
        title: "",
        subject: "General",
        topic: "",
        content: "",
        color: "blue",
      });

      return;
    }

    setDraft({
      title: activeNote.title,
      subject: activeNote.subject,
      topic: activeNote.topic,
      content: activeNote.content,
      color: activeNote.color,
    });
  }, [activeNoteId]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  /* ==========================================================
     SAVE SYSTEM
  ========================================================== */

  const saveDraftImmediately = useCallback(
    (noteId, values) => {
      if (!noteId) return;

      const updatedAt = new Date().toISOString();

      setNotes((previous) => {
        const updated = previous.map((note) =>
          note.id === noteId
            ? { ...note, ...values, updatedAt }
            : note
        );

        persistNotes(updated);
        return updated;
      });
    },
    [persistNotes]
  );

  const scheduleSave = useCallback(
    (noteId, values) => {
      if (!noteId) return;

      setSaveMessage("Unsaved changes");

      if (saveTimer.current) clearTimeout(saveTimer.current);

      saveTimer.current = setTimeout(() => {
        saveDraftImmediately(noteId, values);
        saveTimer.current = null;
      }, 450);
    },
    [saveDraftImmediately]
  );

  const flushPendingSave = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }

    if (activeNoteId) {
      saveDraftImmediately(activeNoteId, draft);
    }
  }, [activeNoteId, draft, saveDraftImmediately]);

  const handleDraftChange = (field, value) => {
    const nextDraft = { ...draft, [field]: value };

    setDraft(nextDraft);

    if (activeNoteId) {
      scheduleSave(activeNoteId, nextDraft);
    }
  };

  /* ==========================================================
     CREATE NOTE
  ========================================================== */

  const createNote = () => {
    flushPendingSave();

    const now = new Date().toISOString();

    const newNote = {
      id: makeId(),
      title: "Untitled note",
      subject: subjectFilter === "All" ? "General" : subjectFilter,
      topic: "",
      content: "",
      color: "blue",
      createdAt: now,
      updatedAt: now,
    };

    setNotes((previous) => {
      const updated = [newNote, ...previous];
      persistNotes(updated);
      return updated;
    });

    setActiveNoteId(newNote.id);
    setMobileSidebar(false);
    setSaveMessage("All changes saved");
  };

  const selectNote = (note) => {
    flushPendingSave();
    setActiveNoteId(note.id);
    setMobileSidebar(false);
  };

  /* ==========================================================
     DELETE NOTE
  ========================================================== */

  const deleteNote = () => {
    if (!activeNoteId) return;

    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }

    const remaining = notes.filter(
      (note) => note.id !== activeNoteId
    );

    setNotes(remaining);
    persistNotes(remaining);

    setActiveNoteId(remaining[0]?.id || null);
    setShowDelete(false);

    notify("Note deleted");
  };

  /* ==========================================================
     DOWNLOAD NOTE
  ========================================================== */

  const downloadNote = (note = activeNote) => {
    if (!note) return;

    const content = [
      note.title,
      "=".repeat(Math.max(note.title.length, 12)),
      "",
      `Subject: ${note.subject}`,
      note.topic ? `Topic: ${note.topic}` : "",
      `Last updated: ${formatDate(note.updatedAt)}`,
      "",
      note.content,
      "",
      "Created with Scholiqen Academy Study Notes",
    ]
      .filter((line) => line !== undefined)
      .join("\n");

    downloadFile(`${safeFilename(note.title)}.txt`, content);

    notify("Note downloaded");
  };

  /* ==========================================================
     EXPORT BACKUP
  ========================================================== */

  const exportBackup = () => {
    flushPendingSave();

    const backup = {
      app: "Scholiqen Academy Study Notes",
      version: 1,
      exportedAt: new Date().toISOString(),
      notes,
    };

    downloadFile(
      `scholiqen-study-notes-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`,
      JSON.stringify(backup, null, 2),
      "application/json;charset=utf-8"
    );

    setShowExportMenu(false);
    notify("Backup downloaded");
  };

  /* ==========================================================
     IMPORT BACKUP
  ========================================================== */

  const importBackup = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      const imported = Array.isArray(data) ? data : data.notes;

      if (!Array.isArray(imported)) {
        throw new Error(
          "This file does not contain a valid notes backup."
        );
      }

      const normalized = imported.map((note) => ({
        ...normalizeNote(note),
        id: makeId(),
      }));

      const merged = [...normalized, ...notes];

      if (persistNotes(merged)) {
        setNotes(merged);

        if (normalized.length) {
          setActiveNoteId(normalized[0].id);
        }

        notify(`${normalized.length} notes imported`);
      }
    } catch (error) {
      notify(error.message || "Could not import this backup");
    } finally {
      event.target.value = "";
    }
  };

  /* ==========================================================
     WELCOME SCREEN
  ========================================================== */

  if (showWelcome) {
    return (
      <div
        className="relative min-h-screen overflow-hidden text-[#343936]"
        style={{ background: PAGE_BG }}
      >
        <div className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#dceee8]/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-[480px] w-[480px] rounded-full bg-[#e9e5dc]/70 blur-3xl" />

        <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-6 md:px-10">
          {/* HEADER */}

          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#e4e2db] bg-[#fbfaf7] text-[#168f83] shadow-sm">
                <NotebookPen size={22} />
              </div>

              <div>
                <p className="text-lg font-black tracking-tight text-[#303633]">
                  SCHOLIQEN
                </p>

                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#87908a]">
                  Academy
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 rounded-xl border border-[#e5e3dc] bg-[#fbfaf7] px-4 py-2.5 text-sm font-semibold text-[#656c66] shadow-sm transition hover:bg-white"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          </header>

          {/* HERO */}

          <div className="grid flex-1 items-center gap-12 py-14 lg:grid-cols-2 lg:py-10">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d7e9e2] bg-[#eaf4ef] px-4 py-2 text-xs font-bold text-[#34877c]">
                <Sparkles size={15} />
                YOUR PERSONAL LEARNING SPACE
              </div>

              <h1 className="max-w-2xl text-4xl font-black leading-[1.12] tracking-tight text-[#303633] md:text-6xl">
                Turn what you learn into

                <span className="block text-[#168f83]">
                  knowledge that lasts.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-[#777e77] md:text-lg">
                Welcome to your personal study notebook. Capture
                important lessons, organise your thoughts, save key
                formulas and build revision notes you can return to
                whenever you need them.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => setShowWelcome(false)}
                  className="group flex items-center gap-3 rounded-2xl bg-[#303936] px-7 py-4 text-sm font-black text-white shadow-lg shadow-[#303936]/10 transition hover:-translate-y-1 hover:bg-[#202a26]"
                >
                  <BookOpen size={19} />
                  Open My Notebook
                  <ArrowLeft
                    size={17}
                    className="rotate-180 transition group-hover:translate-x-1"
                  />
                </button>

                <div className="text-sm text-[#858b84]">
                  <span className="block font-bold text-[#343936]">
                    {notes.length} saved{" "}
                    {notes.length === 1 ? "note" : "notes"}
                  </span>

                  Ready whenever you are.
                </div>
              </div>

              {/* FEATURES */}

              <div className="mt-12 grid max-w-xl grid-cols-3 gap-3">
                <FeatureCard
                  icon={NotebookPen}
                  title="Write"
                  description="Capture your ideas"
                />

                <FeatureCard
                  icon={FolderOpen}
                  title="Organise"
                  description="Arrange by subject"
                />

                <FeatureCard
                  icon={Download}
                  title="Keep"
                  description="Save your notes"
                />
              </div>
            </motion.div>

            {/* NOTEBOOK PREVIEW */}

            <motion.div
              initial={{ opacity: 0, scale: 0.94, x: 25 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="relative mx-auto w-full max-w-lg"
            >
              <div className="absolute -inset-5 rounded-[36px] bg-[#dce9e2]/70 blur-3xl" />

              <div className="relative overflow-hidden rounded-[30px] border border-[#e5e3dc] bg-[#fbfaf7] p-5 shadow-[0_25px_70px_rgba(50,55,45,0.10)] md:p-7">
                <div className="flex items-center justify-between border-b border-[#ebe9e2] pb-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#168f83]">
                      Study workspace
                    </p>

                    <h2 className="mt-1 text-xl font-black text-[#343936]">
                      My Notebook
                    </h2>
                  </div>

                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e8f2ed] text-[#168f83]">
                    <BookOpen size={24} />
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-[#ebe9e2] bg-[#f5f4ef] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#7d8780]">
                      YOUR LEARNING COLLECTION
                    </span>

                    <Sparkles size={16} className="text-[#168f83]" />
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        name: "Mathematics",
                        color: "bg-sky-500",
                        count: "01",
                      },
                      {
                        name: "Physics",
                        color: "bg-purple-500",
                        count: "02",
                      },
                      {
                        name: "English Language",
                        color: "bg-emerald-500",
                        count: "03",
                      },
                    ].map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center gap-3 rounded-xl border border-[#eae8e1] bg-[#fbfaf7] p-3"
                      >
                        <div
                          className={`h-9 w-1 rounded-full ${item.color}`}
                        />

                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#414741]">
                            {item.name}
                          </p>

                          <p className="text-[10px] text-[#92978f]">
                            Personal study notes
                          </p>
                        </div>

                        <span className="text-xs font-bold text-[#9a9d96]">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-[#dcebe3] bg-[#eaf3ed] p-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d9ebe1] text-[#168f83]">
                      <Sparkles size={21} />
                    </div>

                    <div>
                      <p className="text-sm font-black text-[#3e6256]">
                        Your ideas matter.
                      </p>

                      <p className="mt-1 text-xs text-[#71867b]">
                        Every great understanding starts with a note.
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a1a49d]">
                  Think • Write • Remember
                </p>
              </div>
            </motion.div>
          </div>

          <footer className="border-t border-[#e6e4dd] py-5 text-center text-xs text-[#999c94]">
            Scholiqen Academy · Your learning journey, organised.
          </footer>
        </div>
      </div>
    );
  }

  /* ============================================================
     NOTEBOOK EDITOR
  ============================================================ */

  return (
    <div
      className="min-h-screen text-[#414741]"
      style={{ background: PAGE_BG }}
    >
      <div className="flex min-h-screen flex-col">
        {/* HEADER */}

        <header className="sticky top-0 z-30 border-b border-[#e7e5de] bg-[#f9f8f4]/95 backdrop-blur-xl">
          <div className="flex h-[70px] items-center justify-between px-4 md:px-7">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="rounded-xl p-2 text-[#777e77] transition hover:bg-[#eeede7]"
                title="Go back"
              >
                <ArrowLeft size={20} />
              </button>

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f0e9] text-[#168f83]">
                <NotebookPen size={21} />
              </div>

              <div>
                <h1 className="text-base font-black tracking-tight text-[#343936] md:text-lg">
                  My Study Notes
                </h1>

                <p className="hidden text-xs text-[#92978f] sm:block">
                  Your personal learning notebook
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-[#e7e5de] bg-[#f1f0ea] px-3 py-2 text-xs text-[#777e77] sm:flex">
                <CheckCircle2 size={14} className="text-[#269b78]" />
                {saveMessage}
              </div>

              <div className="relative">
                <button
                  onClick={() =>
                    setShowExportMenu((value) => !value)
                  }
                  className="flex items-center gap-2 rounded-xl border border-[#e5e3dc] bg-[#fbfaf7] px-3 py-2.5 text-sm font-bold text-[#666d66] transition hover:bg-white"
                >
                  <Download size={16} />
                  <span className="hidden sm:inline">Backup</span>
                </button>

                <AnimatePresence>
                  {showExportMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-[#e7e5de] bg-[#fbfaf7] p-2 shadow-xl"
                    >
                      <button
                        onClick={exportBackup}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#555d56] hover:bg-[#edf3ed]"
                      >
                        <FileDown
                          size={17}
                          className="text-[#168f83]"
                        />
                        Export all notes
                      </button>

                      <button
                        onClick={() => {
                          setShowExportMenu(false);
                          fileInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#555d56] hover:bg-[#edf3ed]"
                      >
                        <Upload
                          size={17}
                          className="text-[#168f83]"
                        />
                        Import backup
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                onClick={createNote}
                className="flex items-center gap-2 rounded-xl bg-[#303936] px-3.5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#202a26]"
              >
                <Plus size={17} />
                <span className="hidden sm:inline">New note</span>
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={importBackup}
            className="hidden"
          />
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* MOBILE BACKDROP */}

          <AnimatePresence>
            {mobileSidebar && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileSidebar(false)}
                className="fixed inset-0 z-40 bg-[#303936]/30 backdrop-blur-sm lg:hidden"
              />
            )}
          </AnimatePresence>

          {/* SIDEBAR */}

          <aside
            className={`fixed inset-y-0 left-0 z-50 flex w-[290px] flex-col border-r border-[#e7e5de] bg-[#f9f8f4] transition-transform lg:static lg:z-0 lg:translate-x-0 ${
              mobileSidebar
                ? "translate-x-0"
                : "-translate-x-full"
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#ebe9e2] p-5 lg:hidden">
              <span className="font-bold text-[#414741]">
                My notebook
              </span>

              <button
                onClick={() => setMobileSidebar(false)}
                className="rounded-lg p-2 hover:bg-[#eeede7]"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-5 flex items-center justify-between">
                <p className="text-xs font-black uppercase tracking-[0.15em] text-[#969a92]">
                  Notebook
                </p>

                <span className="rounded-full bg-[#e7f0e9] px-2.5 py-1 text-xs font-bold text-[#438275]">
                  {notes.length} notes
                </span>
              </div>

              <button
                onClick={createNote}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#a8cfc0] bg-[#edf4ee] px-4 py-3 text-sm font-bold text-[#398476] transition hover:bg-[#e4efe6]"
              >
                <Plus size={17} />
                Create a new note
              </button>
            </div>

            <div className="px-5 pb-4">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a1a49d]"
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder="Search your notes..."
                  className="w-full rounded-xl border border-[#e6e4dd] bg-[#f1f0eb] py-2.5 pl-10 pr-3 text-sm text-[#414741] outline-none transition placeholder:text-[#a1a49d] focus:border-[#a8cfc0] focus:bg-[#fbfaf7]"
                />
              </div>
            </div>

            <div className="px-5 pb-3">
              <p className="mb-2 text-xs font-bold text-[#969a92]">
                FILTER BY SUBJECT
              </p>

              <select
                value={subjectFilter}
                onChange={(event) =>
                  setSubjectFilter(event.target.value)
                }
                className="w-full rounded-xl border border-[#e6e4dd] bg-[#fbfaf7] px-3 py-2.5 text-sm font-medium text-[#626960] outline-none focus:border-[#a8cfc0]"
              >
                <option value="All">All subjects</option>

                {SUBJECTS.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-5">
              <div className="mb-3 flex items-center gap-2 px-2">
                <FolderOpen
                  size={15}
                  className="text-[#969a92]"
                />

                <span className="text-xs font-bold uppercase tracking-wider text-[#969a92]">
                  Your notes
                </span>
              </div>

              {loading ? (
                <div className="space-y-3 px-2 py-3">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-[75px] animate-pulse rounded-xl bg-[#eeede7]"
                    />
                  ))}
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eeede7] text-[#969a92]">
                    <FileText size={22} />
                  </div>

                  <p className="text-sm font-bold text-[#626960]">
                    No notes found
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#969a92]">
                    Create a note to start writing your study materials.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredNotes.map((note) => {
                    const active = note.id === activeNoteId;

                    const style =
                      COLOR_STYLES[note.color] ||
                      COLOR_STYLES.blue;

                    return (
                      <button
                        key={note.id}
                        onClick={() => selectNote(note)}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? style.active
                            : "border-transparent hover:bg-[#efeee8]"
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`}
                            />

                            <span className="truncate text-sm font-bold text-[#414741]">
                              {note.title}
                            </span>
                          </div>

                          {active && (
                            <Check
                              size={14}
                              className="shrink-0 text-[#168f83]"
                            />
                          )}
                        </div>

                        <p className="mb-2 line-clamp-2 pl-4 text-xs leading-5 text-[#858b83]">
                          {getPreview(note.content) ||
                            "Start writing your note..."}
                        </p>

                        <div className="flex items-center justify-between pl-4">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${style.badge}`}
                          >
                            {note.subject}
                          </span>

                          <span className="text-[10px] text-[#a0a39b]">
                            {formatDate(note.updatedAt)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-[#e9e7e0] p-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#e7e8df] bg-[#efefe8] p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#fbfaf7] text-[#168f83] shadow-sm">
                  <Sparkles size={18} />
                </div>

                <div>
                  <p className="text-xs font-bold text-[#555d56]">
                    Your learning space
                  </p>

                  <p className="text-[10px] text-[#969a92]">
                    Think. Write. Remember.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* EDITOR */}

          <main className="min-w-0 flex-1 p-3 md:p-6 lg:p-8">
            <div className="mx-auto flex h-full max-w-[1100px] flex-col">
              <div className="mb-4 flex items-center justify-between gap-3">
                <button
                  onClick={() => setMobileSidebar(true)}
                  className="flex items-center gap-2 rounded-xl border border-[#e5e3dc] bg-[#fbfaf7] px-3 py-2 text-sm font-semibold text-[#666d66] shadow-sm lg:hidden"
                >
                  <Menu size={17} />
                  Notes
                </button>

                <div className="hidden items-center gap-2 text-xs text-[#969a92] lg:flex">
                  <BookOpen size={15} />

                  <span>Personal notebook</span>

                  <span>/</span>

                  <span className="font-semibold text-[#626960]">
                    {activeNote?.subject || "New note"}
                  </span>
                </div>

                {activeNote && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => downloadNote()}
                      className="flex items-center gap-2 rounded-xl border border-[#e5e3dc] bg-[#fbfaf7] px-3 py-2 text-xs font-bold text-[#666d66] transition hover:bg-[#edf3ed] hover:text-[#398476]"
                    >
                      <Download size={15} />
                      Download
                    </button>

                    <button
                      onClick={() => setShowDelete(true)}
                      className="flex items-center gap-2 rounded-xl border border-[#eadbd7] bg-[#fbfaf7] px-3 py-2 text-xs font-bold text-[#b66c60] transition hover:bg-[#f8eeeb]"
                    >
                      <Trash2 size={15} />

                      <span className="hidden sm:inline">
                        Delete
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex min-h-[650px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#e6e4dd] bg-[#fbfaf7] shadow-[0_12px_45px_rgba(55,55,40,0.055)]">
                {!activeNoteId ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                    <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-[28px] border border-[#dce9e0] bg-[#eaf2eb] text-[#168f83]">
                      <NotebookPen size={42} />
                    </div>

                    <h2 className="text-2xl font-black text-[#343936]">
                      Your personal study notebook
                    </h2>

                    <p className="mt-3 max-w-md text-sm leading-7 text-[#858b83]">
                      Write down important lessons, formulas,
                      explanations, revision points, and anything
                      you want to remember.
                    </p>

                    <button
                      onClick={createNote}
                      className="mt-7 flex items-center gap-2 rounded-xl bg-[#303936] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#202a26]"
                    >
                      <Plus size={18} />
                      Start writing
                    </button>

                    <div className="mt-12 grid w-full max-w-lg grid-cols-3 gap-3">
                      {[
                        ["01", "Write ideas"],
                        ["02", "Organise notes"],
                        ["03", "Save your work"],
                      ].map(([number, label]) => (
                        <div
                          key={number}
                          className="rounded-xl border border-[#e9e7e0] bg-[#f4f3ee] p-4"
                        >
                          <p className="text-lg font-black text-[#168f83]">
                            {number}
                          </p>

                          <p className="mt-1 text-xs font-semibold text-[#858b83]">
                            {label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {/* EDITOR HEADER */}

                    <div className="border-b border-[#ebe9e2] bg-[#f7f6f1] px-4 py-4 md:px-8">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs font-bold uppercase tracking-widest text-[#969a92]">
                          Note editor
                        </span>

                        <div className="flex items-center gap-2 text-xs text-[#969a92]">
                          <CheckCircle2
                            size={14}
                            className="text-[#269b78]"
                          />

                          {saveMessage}
                        </div>
                      </div>

                      <input
                        value={draft.title}
                        onChange={(event) =>
                          handleDraftChange(
                            "title",
                            event.target.value
                          )
                        }
                        placeholder="Give your note a title..."
                        className="w-full border-none bg-transparent text-2xl font-black tracking-tight text-[#343936] outline-none placeholder:text-[#c2c3bb] md:text-3xl"
                      />

                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <select
                            value={draft.subject}
                            onChange={(event) =>
                              handleDraftChange(
                                "subject",
                                event.target.value
                              )
                            }
                            className="appearance-none rounded-lg border border-[#e5e3dc] bg-[#fbfaf7] py-2 pl-3 pr-8 text-xs font-bold text-[#626960] outline-none focus:border-[#a8cfc0]"
                          >
                            {SUBJECTS.map((subject) => (
                              <option
                                key={subject}
                                value={subject}
                              >
                                {subject}
                              </option>
                            ))}
                          </select>

                          <ChevronDown
                            size={13}
                            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#969a92]"
                          />
                        </div>

                        <input
                          value={draft.topic}
                          onChange={(event) =>
                            handleDraftChange(
                              "topic",
                              event.target.value
                            )
                          }
                          placeholder="Topic (optional)"
                          className="w-[145px] rounded-lg border border-[#e5e3dc] bg-[#fbfaf7] px-3 py-2 text-xs text-[#626960] outline-none placeholder:text-[#a6a89f] focus:border-[#a8cfc0]"
                        />

                        <div className="flex items-center gap-2 rounded-lg border border-[#e5e3dc] bg-[#fbfaf7] px-3 py-2">
                          <span className="text-[10px] font-bold text-[#969a92]">
                            COLOUR
                          </span>

                          {COLORS.map((color) => (
                            <button
                              key={color}
                              onClick={() =>
                                handleDraftChange("color", color)
                              }
                              title={color}
                              className={`h-4 w-4 rounded-full ${
                                COLOR_STYLES[color].dot
                              } ${
                                draft.color === color
                                  ? "ring-2 ring-[#777e77] ring-offset-2"
                                  : ""
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* NOTE CONTENT */}

                    <div className="flex flex-1 flex-col bg-[#fbfaf7] px-5 py-6 md:px-10 md:py-8">
                      <div className="mb-4 flex items-center justify-between">
                        <p className="text-xs font-semibold text-[#a0a39b]">
                          Start writing your thoughts...
                        </p>

                        <span className="text-xs text-[#a0a39b]">
                          {totalWords} words
                        </span>
                      </div>

                      <textarea
                        value={draft.content}
                        onChange={(event) =>
                          handleDraftChange(
                            "content",
                            event.target.value
                          )
                        }
                        placeholder={`Start writing your study notes here...

You can use this space to:

• Write important definitions
• Record formulas and calculations
• Summarise what you learned in class
• Write explanations in your own words
• Prepare revision materials

Your notebook is your personal learning space.`}
                        spellCheck
                        className="min-h-[480px] w-full flex-1 resize-none border-none bg-transparent text-[15px] leading-[2.1] text-[#555d56] outline-none placeholder:text-[#c0c1b9] md:text-base"
                      />
                    </div>

                    {/* EDITOR FOOTER */}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ebe9e2] bg-[#f7f6f1] px-5 py-4 md:px-8">
                      <div className="flex items-center gap-2 text-xs text-[#969a92]">
                        <FileText size={15} />

                        {totalWords} words

                        <span className="text-[#c5c5bc]">•</span>

                        {draft.subject}
                      </div>

                      <button
                        onClick={flushPendingSave}
                        className="flex items-center gap-2 rounded-xl bg-[#303936] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#202a26]"
                      >
                        <Check size={15} />
                        Save note
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* DELETE CONFIRMATION */}

      <AnimatePresence>
        {showDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#303936]/40 p-4 backdrop-blur-sm"
            onClick={() => setShowDelete(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.97 }}
              onClick={(event) => event.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-[#e7e5de] bg-[#fbfaf7] p-6 shadow-2xl"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f8eae6] text-[#b66c60]">
                <Trash2 size={22} />
              </div>

              <h3 className="text-lg font-black text-[#343936]">
                Delete this note?
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#858b83]">
                This note will be permanently deleted from this
                device. Download a copy first if you want to keep it.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setShowDelete(false)}
                  className="flex-1 rounded-xl border border-[#e5e3dc] bg-[#f5f4ef] px-4 py-3 text-sm font-bold text-[#626960] hover:bg-[#eeede7]"
                >
                  Cancel
                </button>

                <button
                  onClick={deleteNote}
                  className="flex-1 rounded-xl bg-[#b85f52] px-4 py-3 text-sm font-bold text-white hover:bg-[#a94e42]"
                >
                  Delete note
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NOTIFICATION */}

      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2 rounded-xl bg-[#303936] px-5 py-3 text-sm font-semibold text-white shadow-xl"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
