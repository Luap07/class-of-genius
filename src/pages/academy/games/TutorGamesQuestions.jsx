
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Plus,
  Trash2,
  Edit3,
  Save,
  Send,
  Search,
  BookOpen,
  FileQuestion,
  CheckCircle2,
  AlertCircle,
  Upload,
  X,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Eye,
  EyeOff,
  Copy,
  Layers,
  Clock,
  Sparkles,
  FileText,
  Check,
  Download,
} from "lucide-react";

/* =========================================================
   CONFIGURATION
========================================================= */

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";

const API_ROOT = `${API_BASE}/api/academy`;

const createEmptyQuestion = () => ({
  id: crypto.randomUUID(),
  question: "",
  question_type: "multiple_choice",
  options: [
    { label: "A", value: "" },
    { label: "B", value: "" },
    { label: "C", value: "" },
    { label: "D", value: "" },
  ],
  correct_answer: "A",
  explanation: "",
  difficulty: "medium",
  marks: 1,
});

const createEmptySet = () => ({
  title: "",
  subject: "",
  className: "",
  topic: "",
  description: "",
  questions: [createEmptyQuestion()],
});

/* =========================================================
   HELPERS
========================================================= */

const readStorage = (keys) => {
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }
  return "";
};

const getToken = () =>
  readStorage([
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
  ]);

const getTutorReference = () => {
  const direct = readStorage([
    "tutorReference",
    "tutor_reference",
    "academy_tutor_reference",
  ]);

  if (direct) return direct;

  try {
    const user = JSON.parse(
      readStorage([
        "scholiqen_academy_user",
        "scholiqen_user",
        "academyTutor",
        "tutor",
        "user",
      ]) || "{}"
    );

    return (
      user.tutorReference ||
      user.tutor_reference ||
      user.reference ||
      ""
    );
  } catch {
    return "";
  }
};

const formatDate = (value) => {
  if (!value) return "Not published";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getErrorMessage = (data, fallback) =>
  data?.message || data?.error || fallback;

const normalizeQuestion = (question, index) => {
  const options = Array.isArray(question.options)
    ? question.options.map((option, optionIndex) => {
        if (typeof option === "string") {
          return {
            label: String.fromCharCode(65 + optionIndex),
            value: option,
          };
        }

        return {
          label:
            option.label ||
            String.fromCharCode(65 + optionIndex),
          value: option.value || "",
        };
      })
    : [];

  return {
    id: question.id || crypto.randomUUID(),
    question: question.question || question.text || "",
    question_type:
      question.question_type ||
      question.questionType ||
      "multiple_choice",
    options,
    correct_answer:
      question.correct_answer ??
      question.correctAnswer ??
      question.answer ??
      "",
    explanation: question.explanation || "",
    difficulty: question.difficulty || "medium",
    marks: Number(question.marks || 1),
    needs_review: Boolean(question.needs_review),
  };
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function TutorGamesQuestions() {
  const [questionSets, setQuestionSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [view, setView] = useState("library");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(createEmptySet());

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [notice, setNotice] = useState(null);
  const [error, setError] = useState("");

  const [expandedQuestions, setExpandedQuestions] = useState({});
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [previewSet, setPreviewSet] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [convertingPdf, setConvertingPdf] = useState(false);
  const [pdfConversionMessage, setPdfConversionMessage] = useState("");

  const tutorReference = getTutorReference();

  /* =======================================================
     API REQUEST
  ======================================================= */

  const apiRequest = useCallback(async (path, options = {}) => {
    const token = getToken();

    const response = await fetch(`${API_ROOT}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token
          ? {
              Authorization: `Bearer ${token}`,
              "x-academy-token": token,
            }
          : {}),
        ...(tutorReference
          ? { "x-tutor-reference": tutorReference }
          : {}),
        ...options.headers,
      },
    });

    let data = {};

    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        getErrorMessage(data, "Something went wrong.")
      );
    }

    return data;
  }, [tutorReference]);

  // Multipart requests must let the browser set the FormData boundary.
  const convertPdfToQuestions = async () => {
    if (!pdfFile) {
      showNotice("Choose a PDF file first.", "error");
      return;
    }

    if (pdfFile.type !== "application/pdf" && !pdfFile.name.toLowerCase().endsWith(".pdf")) {
      showNotice("Please choose a PDF file.", "error");
      return;
    }

    if (pdfFile.size > 12 * 1024 * 1024) {
      showNotice("PDF must not exceed 12 MB.", "error");
      return;
    }

    setConvertingPdf(true);
    setPdfConversionMessage("Extracting questions from your PDF...");

    try {
      const token = getToken();
      const body = new FormData();
      body.append("pdf", pdfFile);

      const response = await fetch(
        `${API_ROOT}/tutor/games/questions/convert-pdf`,
        {
          method: "POST",
          headers: {
            ...(token ? {
              Authorization: `Bearer ${token}`,
              "x-academy-token": token,
            } : {}),
            ...(tutorReference ? { "x-tutor-reference": tutorReference } : {}),
          },
          body,
        }
      );

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok || data.success === false) {
        throw new Error(getErrorMessage(data, "Could not convert this PDF."));
      }

      const generated = Array.isArray(data.questions) ? data.questions : [];
      if (!generated.length) {
        throw new Error("No usable multiple-choice questions were found in this PDF.");
      }

      const normalized = generated.map((question, index) => ({
        ...normalizeQuestion(question, index),
        // Preserve the backend's uncertainty flag until the tutor confirms it.
        needs_review: Boolean(question.needs_review) || !question.correct_answer,
      }));

      const existingQuestions = form.questions.filter((question) =>
        String(question.question || "").trim()
      );
      if (existingQuestions.length + normalized.length > 500) {
        throw new Error("A question set cannot contain more than 500 questions. Remove some questions and try again.");
      }

      setForm((previous) => ({
        ...previous,
        questions: [
          ...previous.questions.filter((question) => String(question.question || "").trim()),
          ...normalized,
        ],
      }));

      setExpandedQuestions((previous) => {
        const next = { ...previous };
        normalized.forEach((question, index) => {
          next[existingQuestions.length + index] = true;
        });
        return next;
      });

      const reviewCount = normalized.filter((question) => question.needs_review).length;
      const message = `${normalized.length} questions imported from ${pdfFile.name}. ${reviewCount ? `${reviewCount} need answer review.` : "Review the questions before saving."}`;
      setPdfConversionMessage(message);
      setPdfFile(null);
      showNotice(`${normalized.length} questions added to the editor. Review before saving.`);
    } catch (err) {
      setPdfConversionMessage(err.message || "PDF conversion failed.");
      showNotice(err.message || "PDF conversion failed.", "error");
    } finally {
      setConvertingPdf(false);
    }
  };

  /* =======================================================
     NOTIFICATIONS
  ======================================================= */

  const showNotice = (message, type = "success") => {
    setNotice({ message, type });

    window.setTimeout(() => {
      setNotice(null);
    }, 4000);
  };

  /* =======================================================
     LOAD QUESTION SETS
  ======================================================= */

  const loadQuestionSets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/tutor/games/questions");

      setQuestionSets(
        Array.isArray(data.questionSets)
          ? data.questionSets
          : []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    loadQuestionSets();
  }, [loadQuestionSets]);

  /* =======================================================
     FORM HELPERS
  ======================================================= */

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateQuestion = (questionIndex, field, value) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, index) =>
        index === questionIndex
          ? {
              ...question,
              [field]: value,
              ...(field === "correct_answer" ? { needs_review: false } : {}),
            }
          : question
      ),
    }));
  };

  const updateOption = (
    questionIndex,
    optionIndex,
    value
  ) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, index) => {
        if (index !== questionIndex) return question;

        return {
          ...question,
          options: question.options.map((option, current) =>
            current === optionIndex
              ? { ...option, value }
              : option
          ),
        };
      }),
    }));
  };

  const addQuestion = () => {
    setForm((previous) => ({
      ...previous,
      questions: [
        ...previous.questions,
        createEmptyQuestion(),
      ],
    }));
  };

  const removeQuestion = (index) => {
    if (form.questions.length <= 1) {
      showNotice(
        "A question set must contain at least one question.",
        "error"
      );
      return;
    }

    setForm((previous) => ({
      ...previous,
      questions: previous.questions.filter(
        (_, current) => current !== index
      ),
    }));
  };

  const addOption = (questionIndex) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, index) => {
        if (index !== questionIndex) return question;

        if (question.options.length >= 20) return question;

        const label = String.fromCharCode(
          65 + question.options.length
        );

        return {
          ...question,
          options: [
            ...question.options,
            { label, value: "" },
          ],
        };
      }),
    }));
  };

  const removeOption = (questionIndex, optionIndex) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, index) => {
        if (index !== questionIndex) return question;

        const removedLabel = question.options[optionIndex]?.label;

        const options = question.options
          .filter((_, current) => current !== optionIndex)
          .map((option, current) => ({
            ...option,
            label: String.fromCharCode(65 + current),
          }));

        const correctWasRemoved =
          question.correct_answer === removedLabel;

        return {
          ...question,
          options,
          correct_answer: correctWasRemoved
            ? options[0]?.label || ""
            : question.correct_answer,
        };
      }),
    }));
  };

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateForm = () => {
    if (
      !form.title.trim() ||
      !form.subject.trim() ||
      !form.className.trim() ||
      !form.topic.trim()
    ) {
      return "Please enter the title, subject, class and topic.";
    }

    if (!form.questions.length) {
      return "Add at least one question.";
    }

    for (let index = 0; index < form.questions.length; index++) {
      const question = form.questions[index];

      if (!question.question.trim()) {
        return `Question ${index + 1} has no question text.`;
      }

      if (question.options.length < 2) {
        return `Question ${index + 1} needs at least two options.`;
      }

      if (question.options.some((option) => !option.value.trim())) {
        return `Question ${index + 1} has an empty option.`;
      }

      if (
        !question.correct_answer ||
        !question.options.some(
          (option) => option.label === question.correct_answer
        )
      ) {
        return `Select the correct answer for question ${index + 1}.`;
      }

      if (question.needs_review) {
        return `Question ${index + 1} is flagged for review. Confirm its correct answer before saving.`;
      }
    }

    return "";
  };

  /* =======================================================
     SAVE QUESTION SET
  ======================================================= */

  const saveQuestionSet = async (status = "draft") => {
    const validation = validateForm();

    if (validation) {
      showNotice(validation, "error");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        questions: form.questions.map((question) => ({
          ...question,
          marks: Number(question.marks || 1),
          needs_review: false,
        })),
        status,
      };

      let data;

      if (editingId) {
        data = await apiRequest(
          `/tutor/games/questions/${encodeURIComponent(editingId)}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
      } else {
        data = await apiRequest("/tutor/games/questions", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      const savedId =
        data.questionSet?.id || editingId;

      if (status === "published" && savedId) {
        data = await apiRequest(
          `/tutor/games/questions/${encodeURIComponent(savedId)}/publish`,
          { method: "PATCH" }
        );
      }

      showNotice(
        status === "published"
          ? "Your game questions have been published."
          : "Your question set has been saved as a draft."
      );

      setForm(createEmptySet());
      setEditingId(null);
      setView("library");

      await loadQuestionSets();
    } catch (err) {
      showNotice(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     EDIT QUESTION SET
  ======================================================= */

  const editQuestionSet = (item) => {
    setForm({
      title: item.title || "",
      subject: item.subject || "",
      className: item.className || "",
      topic: item.topic || "",
      description: item.description || "",
      questions: (item.questions || []).map(normalizeQuestion),
    });

    setEditingId(item.id);
    setPdfFile(null);
    setPdfConversionMessage("");
    setView("editor");
    setExpandedQuestions({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startNewSet = () => {
    setForm(createEmptySet());
    setEditingId(null);
    setPdfFile(null);
    setPdfConversionMessage("");
    setExpandedQuestions({});
    setView("editor");
  };

  /* =======================================================
     PUBLISH / UNPUBLISH
  ======================================================= */

  const changePublishStatus = async (item) => {
    const isPublished = item.status === "published";

    const endpoint = isPublished
      ? "unpublish"
      : "publish";

    try {
      await apiRequest(
        `/tutor/games/questions/${encodeURIComponent(item.id)}/${endpoint}`,
        { method: "PATCH" }
      );

      showNotice(
        isPublished
          ? "Question set moved to drafts."
          : "Question set published successfully."
      );

      await loadQuestionSets();
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  /* =======================================================
     DELETE
  ======================================================= */

  const deleteQuestionSet = async (item) => {
    const confirmed = window.confirm(
      `Delete "${item.title}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/tutor/games/questions/${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );

      showNotice("Question set deleted.");
      await loadQuestionSets();
    } catch (err) {
      showNotice(err.message, "error");
    }
  };

  /* =======================================================
     DUPLICATE QUESTION SET
  ======================================================= */

  const duplicateQuestionSet = (item) => {
    setForm({
      title: `${item.title} (Copy)`,
      subject: item.subject || "",
      className: item.className || "",
      topic: item.topic || "",
      description: item.description || "",
      questions: (item.questions || []).map((question) => ({
        ...normalizeQuestion(question),
        id: crypto.randomUUID(),
      })),
    });

    setEditingId(null);
    setView("editor");

    showNotice("Copy created. Save it when ready.");
  };

  /* =======================================================
     BULK JSON IMPORT
  ======================================================= */

  const importBulkQuestions = () => {
    try {
      const parsed = JSON.parse(bulkText);

      const imported = Array.isArray(parsed)
        ? parsed
        : parsed.questions;

      if (!Array.isArray(imported) || !imported.length) {
        throw new Error(
          "The JSON must contain a questions array."
        );
      }

      const normalized = imported.map((question, index) => {
        const item = normalizeQuestion(question, index);

        if (
          item.question_type === "multiple_choice" &&
          item.options.length < 2
        ) {
          throw new Error(
            `Question ${index + 1} needs at least two options.`
          );
        }

        return item;
      });

      if (
        form.questions.length + normalized.length > 500
      ) {
        throw new Error(
          "A question set cannot contain more than 500 questions."
        );
      }

      setForm((previous) => ({
        ...previous,
        questions: [
          ...previous.questions.filter((question) =>
            question.question.trim()
          ),
          ...normalized,
        ],
      }));

      setBulkText("");
      setShowBulkImport(false);

      showNotice(
        `${normalized.length} questions imported successfully.`
      );
    } catch (err) {
      showNotice(
        err.message || "Invalid JSON file.",
        "error"
      );
    }
  };

  /* =======================================================
     FILTERS AND STATISTICS
  ======================================================= */

  const filteredSets = useMemo(() => {
    return questionSets.filter((item) => {
      const searchText = [
        item.title,
        item.subject,
        item.className,
        item.topic,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.toLowerCase()
      );

      const matchesStatus =
        statusFilter === "all" ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [questionSets, search, statusFilter]);

  const stats = useMemo(() => ({
    total: questionSets.length,
    published: questionSets.filter(
      (item) => item.status === "published"
    ).length,
    drafts: questionSets.filter(
      (item) => item.status === "draft"
    ).length,
    questions: questionSets.reduce(
      (total, item) => total + Number(item.questionCount || 0),
      0
    ),
  }), [questionSets]);

  /* =======================================================
     QUESTION CARD TOGGLE
  ======================================================= */

  const toggleQuestion = (index) => {
    setExpandedQuestions((previous) => ({
      ...previous,
      [index]: !previous[index],
    }));
  };

  /* =======================================================
     TEMPLATE DOWNLOAD
  ======================================================= */

  const downloadTemplate = () => {
    const template = [
      {
        question: "What is the SI unit of force?",
        question_type: "multiple_choice",
        options: [
          { label: "A", value: "Newton" },
          { label: "B", value: "Joule" },
          { label: "C", value: "Watt" },
          { label: "D", value: "Pascal" },
        ],
        correct_answer: "A",
        explanation: "Force is measured in Newtons.",
        difficulty: "easy",
        marks: 1,
      },
    ];

    const blob = new Blob(
      [JSON.stringify(template, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "scholiqen-games-question-template.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="tutor-games-page">

      <style>{`
        .tutor-games-page {
          min-height: 100%;
          background: #edf3fa;
          padding: 28px;
          color: #172b45;
          font-family: Inter, system-ui, sans-serif;
        }

        .tg-container {
          max-width: 1250px;
          margin: 0 auto;
        }

        .tg-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          margin-bottom: 26px;
          flex-wrap: wrap;
        }

        .tg-heading h1 {
          margin: 0;
          font-size: clamp(25px, 4vw, 34px);
          font-weight: 850;
          letter-spacing: -1px;
          color: #142c4b;
        }

        .tg-heading p {
          color: #73849a;
          margin: 8px 0 0;
          font-size: 14px;
        }

        .tg-btn {
          border: 0;
          border-radius: 12px;
          padding: 12px 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 750;
          transition: .2s;
        }

        .tg-btn:disabled {
          opacity: .55;
          cursor: not-allowed;
        }

        .tg-primary {
          background: #1769e8;
          color: white;
          box-shadow: 0 6px 16px #1769e82b;
        }

        .tg-primary:hover {
          background: #1057c6;
          transform: translateY(-1px);
        }

        .tg-secondary {
          background: white;
          color: #38516d;
          border: 1px solid #dce5ef;
        }

        .tg-danger {
          color: #c43c4d;
          background: #fff0f1;
        }

        .tg-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 15px;
          margin-bottom: 25px;
        }

        .tg-stat {
          background: white;
          border: 1px solid #e2eaf3;
          border-radius: 17px;
          padding: 20px;
          box-shadow: 0 5px 18px #203b5b08;
        }

        .tg-stat-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #edf4ff;
          color: #2472df;
          margin-bottom: 13px;
        }

        .tg-stat strong {
          display: block;
          font-size: 26px;
          color: #172f4e;
        }

        .tg-stat span {
          display: block;
          color: #8190a4;
          font-size: 12px;
          margin-top: 5px;
        }

        .tg-panel {
          background: white;
          border: 1px solid #e0e8f2;
          border-radius: 19px;
          padding: 22px;
          box-shadow: 0 6px 24px #233e5c08;
        }

        .tg-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .tg-search {
          flex: 1;
          min-width: 220px;
          max-width: 430px;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 13px;
          height: 45px;
          border: 1px solid #dce5ef;
          background: #f8fafd;
          border-radius: 12px;
          color: #8392a5;
        }

        .tg-search input {
          width: 100%;
          border: 0;
          outline: 0;
          background: transparent;
          color: #253c58;
          font-size: 13px;
        }

        .tg-select {
          height: 44px;
          border: 1px solid #dce5ef;
          background: #f8fafd;
          border-radius: 11px;
          padding: 0 12px;
          color: #52667e;
          outline: none;
          font-size: 13px;
        }

        .tg-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .tg-set-card {
          border: 1px solid #e3eaf2;
          border-radius: 16px;
          padding: 19px;
          background: linear-gradient(145deg, #fff, #fbfdff);
          transition: .2s;
          min-width: 0;
        }

        .tg-set-card:hover {
          border-color: #b8d0f3;
          box-shadow: 0 10px 25px #204a7910;
          transform: translateY(-2px);
        }

        .tg-card-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }

        .tg-card-icon {
          width: 44px;
          height: 44px;
          border-radius: 13px;
          background: #eaf2ff;
          color: #2874e5;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        .tg-card-title {
          font-size: 16px;
          font-weight: 800;
          color: #203955;
          margin: 13px 0 6px;
          overflow-wrap: anywhere;
        }

        .tg-card-meta {
          color: #8493a5;
          font-size: 12px;
          line-height: 1.8;
        }

        .tg-badge {
          border-radius: 30px;
          padding: 6px 10px;
          font-size: 10px;
          font-weight: 850;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .tg-published {
          color: #12835a;
          background: #e8f8f0;
        }

        .tg-draft {
          color: #9a6a12;
          background: #fff5df;
        }

        .tg-card-footer {
          border-top: 1px solid #edf1f6;
          margin-top: 16px;
          padding-top: 14px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }

        .tg-card-actions {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .tg-icon-btn {
          width: 35px;
          height: 35px;
          border: 1px solid #e5ebf2;
          background: #fff;
          color: #61758e;
          border-radius: 9px;
          display: grid;
          place-items: center;
          cursor: pointer;
        }

        .tg-icon-btn:hover {
          color: #1769e8;
          border-color: #bad2f5;
        }

        .tg-form-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 12px;
          margin-bottom: 22px;
        }

        .tg-form-title h2 {
          margin: 0;
          font-size: 22px;
          color: #1d3552;
        }

        .tg-form-title p {
          margin: 6px 0 0;
          color: #8796a8;
          font-size: 13px;
        }

        .tg-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }

        .tg-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-width: 0;
        }

        .tg-field label {
          font-size: 12px;
          font-weight: 750;
          color: #526880;
        }

        .tg-field input,
        .tg-field textarea,
        .tg-field select {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #dce5ef;
          background: #f9fbfe;
          border-radius: 11px;
          padding: 12px 13px;
          outline: none;
          color: #243b57;
          font: inherit;
          font-size: 13px;
          min-width: 0;
        }

        .tg-field input:focus,
        .tg-field textarea:focus,
        .tg-field select:focus {
          border-color: #5596ed;
          box-shadow: 0 0 0 3px #e8f1ff;
        }

        .tg-field textarea {
          min-height: 90px;
          resize: vertical;
        }

        .tg-full {
          grid-column: 1 / -1;
        }

        .tg-question {
          border: 1px solid #e1e9f2;
          border-radius: 15px;
          margin-top: 15px;
          overflow: hidden;
          background: white;
        }

        .tg-question-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: #f7faff;
          cursor: pointer;
        }

        .tg-question-head strong {
          color: #294360;
          font-size: 14px;
        }

        .tg-question-body {
          padding: 18px;
          display: grid;
          gap: 17px;
        }

        .tg-options {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 11px;
        }

        .tg-option {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          background: #f7f9fc;
          border: 1px solid #e4eaf2;
          border-radius: 10px;
          padding: 8px;
        }

        .tg-option.correct {
          border-color: #62c89a;
          background: #edfbf4;
        }

        .tg-option-label {
          width: 26px;
          height: 26px;
          flex-shrink: 0;
          border-radius: 7px;
          display: grid;
          place-items: center;
          background: white;
          color: #53708f;
          font-size: 11px;
          font-weight: 800;
        }

        .tg-option input[type="text"] {
          flex: 1;
          min-width: 0;
          border: 0;
          outline: 0;
          background: transparent;
          padding: 7px 2px;
          font-size: 12px;
          color: #29425e;
        }

        .tg-correct-select {
          display: flex;
          align-items: center;
          gap: 9px;
          flex-wrap: wrap;
          color: #59718b;
          font-size: 12px;
          font-weight: 700;
        }

        .tg-correct-select select {
          border: 1px solid #dce5ef;
          border-radius: 9px;
          padding: 9px 12px;
          background: #f8fbff;
          color: #2b4563;
        }

        .tg-actions {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-top: 22px;
          padding-top: 20px;
          border-top: 1px solid #edf1f5;
        }

        .tg-notice {
          position: fixed;
          z-index: 1000;
          top: 22px;
          right: 22px;
          max-width: 380px;
          padding: 14px 18px;
          background: white;
          border: 1px solid #dce7f2;
          box-shadow: 0 12px 35px #152f501c;
          border-radius: 13px;
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          font-weight: 700;
          color: #29415e;
        }

        .tg-notice.error {
          border-color: #f1c7cb;
          color: #bd3546;
        }

        .tg-empty {
          text-align: center;
          padding: 65px 20px;
          color: #8191a5;
        }

        .tg-empty-icon {
          margin: 0 auto 15px;
          width: 65px;
          height: 65px;
          display: grid;
          place-items: center;
          background: #eef4ff;
          color: #3c7fe0;
          border-radius: 20px;
        }

        .tg-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 100;
          background: #10243b91;
          display: grid;
          place-items: center;
          padding: 20px;
        }

        .tg-modal {
          width: 100%;
          max-width: 650px;
          max-height: 85vh;
          overflow-y: auto;
          background: white;
          border-radius: 19px;
          padding: 23px;
          box-shadow: 0 25px 70px #0003;
        }

        .tg-modal-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .tg-modal-head h3 {
          margin: 0;
          color: #233e5d;
        }

        .tg-modal textarea {
          width: 100%;
          min-height: 240px;
          box-sizing: border-box;
          padding: 13px;
          border: 1px solid #dce5ef;
          border-radius: 11px;
          outline: none;
          resize: vertical;
          font-family: monospace;
          font-size: 12px;
        }

        .tg-info {
          background: #f0f6ff;
          border: 1px solid #dceaff;
          color: #53708e;
          border-radius: 11px;
          padding: 13px;
          font-size: 12px;
          line-height: 1.7;
          margin-bottom: 15px;
        }

        .tg-loading {
          padding: 60px;
          text-align: center;
          color: #71849a;
        }

        @media(max-width: 850px) {
          .tg-stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .tg-grid {
            grid-template-columns: 1fr;
          }
        }

        @media(max-width: 600px) {
          .tutor-games-page {
            padding: 15px;
          }

          .tg-form-grid {
            grid-template-columns: 1fr;
          }

          .tg-options {
            grid-template-columns: 1fr;
          }

          .tg-panel {
            padding: 15px;
          }

          .tg-stats {
            gap: 9px;
          }

          .tg-stat {
            padding: 14px;
          }

          .tg-stat strong {
            font-size: 22px;
          }

          .tg-actions > div {
            width: 100%;
          }

          .tg-actions .tg-btn {
            flex: 1;
          }
        }
      `}</style>

      <div className="tg-container">

        {/* HEADER */}

        <div className="tg-topbar">
          <div className="tg-heading">
            <h1>Games Question Bank</h1>
            <p>
              Upload and manage the questions that power
              Scholiqen student games.
            </p>
          </div>

          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            {view === "editor" && (
              <button
                className="tg-btn tg-secondary"
                onClick={() => {
                  setView("library");
                  setEditingId(null);
                  setForm(createEmptySet());
                }}
              >
                <X size={16} />
                Cancel
              </button>
            )}

            {view === "library" && (
              <button
                className="tg-btn tg-secondary"
                onClick={loadQuestionSets}
                disabled={loading}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            )}

            {view === "library" && (
              <button
                className="tg-btn tg-primary"
                onClick={startNewSet}
              >
                <Plus size={17} />
                Create Question Set
              </button>
            )}
          </div>
        </div>

        {/* NOTIFICATION */}

        <AnimatePresence>
          {notice && (
            <motion.div
              className={`tg-notice ${notice.type === "error" ? "error" : ""}`}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              {notice.type === "error" ? (
                <AlertCircle size={18} />
              ) : (
                <CheckCircle2 size={18} />
              )}
              {notice.message}
            </motion.div>
          )}
        </AnimatePresence>

        {/* LIBRARY VIEW */}

        {view === "library" && (
          <>
            <div className="tg-stats">
              <div className="tg-stat">
                <div className="tg-stat-icon">
                  <Layers size={20} />
                </div>
                <strong>{stats.total}</strong>
                <span>Total question sets</span>
              </div>

              <div className="tg-stat">
                <div
                  className="tg-stat-icon"
                  style={{ background: "#e9f9f1", color: "#169b69" }}
                >
                  <Send size={20} />
                </div>
                <strong>{stats.published}</strong>
                <span>Published sets</span>
              </div>

              <div className="tg-stat">
                <div
                  className="tg-stat-icon"
                  style={{ background: "#fff6e5", color: "#bd8a25" }}
                >
                  <FileText size={20} />
                </div>
                <strong>{stats.drafts}</strong>
                <span>Drafts</span>
              </div>

              <div className="tg-stat">
                <div
                  className="tg-stat-icon"
                  style={{ background: "#f1edff", color: "#785bd4" }}
                >
                  <FileQuestion size={20} />
                </div>
                <strong>{stats.questions}</strong>
                <span>Total questions</span>
              </div>
            </div>

            <div className="tg-panel">
              <div className="tg-toolbar">
                <div className="tg-search">
                  <Search size={17} />
                  <input
                    placeholder="Search title, subject, class or topic..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </div>

                <select
                  className="tg-select"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Drafts</option>
                </select>
              </div>

              {loading ? (
                <div className="tg-loading">
                  <RefreshCw
                    size={25}
                    className="animate-spin"
                    style={{ marginBottom: 12 }}
                  />
                  <div>Loading question sets...</div>
                </div>
              ) : error ? (
                <div className="tg-empty">
                  <AlertCircle size={35} />
                  <h3>Unable to load questions</h3>
                  <p>{error}</p>
                  <button
                    className="tg-btn tg-primary"
                    onClick={loadQuestionSets}
                  >
                    Try again
                  </button>
                </div>
              ) : filteredSets.length === 0 ? (
                <div className="tg-empty">
                  <div className="tg-empty-icon">
                    <FileQuestion size={30} />
                  </div>
                  <h3>No question sets found</h3>
                  <p>
                    Create your first question set to start
                    powering student games.
                  </p>
                  <button
                    className="tg-btn tg-primary"
                    onClick={startNewSet}
                  >
                    <Plus size={16} />
                    Create Question Set
                  </button>
                </div>
              ) : (
                <div className="tg-grid">
                  {filteredSets.map((item) => (
                    <motion.div
                      layout
                      key={item.id}
                      className="tg-set-card"
                    >
                      <div className="tg-card-head">
                        <div className="tg-card-icon">
                          <BookOpen size={21} />
                        </div>

                        <span
                          className={`tg-badge ${
                            item.status === "published"
                              ? "tg-published"
                              : "tg-draft"
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <h3 className="tg-card-title">
                        {item.title}
                      </h3>

                      <div className="tg-card-meta">
                        <div>
                          <strong>Subject:</strong> {item.subject}
                        </div>
                        <div>
                          <strong>Class:</strong> {item.className}
                        </div>
                        <div>
                          <strong>Topic:</strong> {item.topic}
                        </div>
                        <div>
                          <strong>Questions:</strong>{" "}
                          {item.questionCount}
                        </div>
                        <div>
                          <strong>Updated:</strong>{" "}
                          {formatDate(item.updatedAt)}
                        </div>
                      </div>

                      <div className="tg-card-footer">
                        <span className="tg-card-meta">
                          {item.status === "published"
                            ? `Published ${formatDate(item.publishedAt)}`
                            : "Not visible to students"}
                        </span>

                        <div className="tg-card-actions">
                          <button
                            className="tg-icon-btn"
                            title="Edit"
                            onClick={() => editQuestionSet(item)}
                          >
                            <Edit3 size={15} />
                          </button>

                          <button
                            className="tg-icon-btn"
                            title="Duplicate"
                            onClick={() => duplicateQuestionSet(item)}
                          >
                            <Copy size={15} />
                          </button>

                          <button
                            className="tg-icon-btn"
                            title={
                              item.status === "published"
                                ? "Unpublish"
                                : "Publish"
                            }
                            onClick={() => changePublishStatus(item)}
                          >
                            {item.status === "published" ? (
                              <EyeOff size={15} />
                            ) : (
                              <Send size={15} />
                            )}
                          </button>

                          <button
                            className="tg-icon-btn"
                            title="Delete"
                            onClick={() => deleteQuestionSet(item)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* EDITOR VIEW */}

        {view === "editor" && (
          <div className="tg-panel">

            <div className="tg-form-title">
              <div>
                <h2>
                  {editingId ? "Edit Question Set" : "Create Question Set"}
                </h2>
                <p>
                  Your questions will be used across the six
                  Scholiqen game modes.
                </p>
              </div>

              <button
                className="tg-btn tg-secondary"
                onClick={downloadTemplate}
              >
                <Download size={16} />
                JSON Template
              </button>
            </div>

            {/* QUESTION SET DETAILS */}

            <div className="tg-form-grid">
              <div className="tg-field tg-full">
                <label>Question Set Title *</label>
                <input
                  placeholder="e.g. Physics - Heat Energy"
                  value={form.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                />
              </div>

              <div className="tg-field">
                <label>Subject *</label>
                <input
                  placeholder="e.g. Physics"
                  value={form.subject}
                  onChange={(event) =>
                    updateField("subject", event.target.value)
                  }
                />
              </div>

              <div className="tg-field">
                <label>Class *</label>
                <input
                  placeholder="e.g. SS2"
                  value={form.className}
                  onChange={(event) =>
                    updateField("className", event.target.value)
                  }
                />
              </div>

              <div className="tg-field tg-full">
                <label>Topic *</label>
                <input
                  placeholder="e.g. Heat Transfer"
                  value={form.topic}
                  onChange={(event) =>
                    updateField("topic", event.target.value)
                  }
                />
              </div>

              <div className="tg-field tg-full">
                <label>Description</label>
                <textarea
                  placeholder="Briefly describe this question set..."
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                />
              </div>
            </div>

            {/* PDF TO EDITABLE QUESTIONS */}
            <div
              style={{
                marginTop: 22,
                padding: 18,
                border: "1px solid #cfe0f7",
                borderRadius: 15,
                background: "linear-gradient(135deg, #f3f8ff, #fbfdff)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 8 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: "#e2edff", color: "#1769e8", display: "grid", placeItems: "center" }}>
                  <Sparkles size={20} />
                </div>
                <div>
                  <strong style={{ color: "#203b58", fontSize: 14 }}>Convert PDF into editable questions</strong>
                  <div style={{ color: "#7c8da2", fontSize: 12, marginTop: 3 }}>Upload a text-based PDF and let AI extract multiple-choice questions.</div>
                </div>
              </div>
              <div className="tg-info" style={{ marginTop: 12, marginBottom: 12 }}>
                Maximum file size: 12 MB. Scanned/image-only PDFs are not supported yet. Converted questions are added to this editor only; nothing is saved or published automatically. Check every question and confirm flagged answers before saving.
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={convertingPdf}
                  onChange={(event) => {
                    setPdfFile(event.target.files?.[0] || null);
                    setPdfConversionMessage("");
                  }}
                  style={{ flex: "1 1 260px", minWidth: 0, padding: 10, border: "1px solid #dce5ef", borderRadius: 10, background: "white", color: "#526880", fontSize: 12 }}
                />
                <button
                  type="button"
                  className="tg-btn tg-primary"
                  onClick={convertPdfToQuestions}
                  disabled={!pdfFile || convertingPdf}
                >
                  {convertingPdf ? <RefreshCw size={16} className="animate-spin" /> : <Upload size={16} />}
                  {convertingPdf ? "Converting PDF..." : "Convert PDF"}
                </button>
              </div>
              {pdfConversionMessage && (
                <p style={{ margin: "10px 0 0", color: pdfConversionMessage.toLowerCase().includes("failed") || pdfConversionMessage.toLowerCase().includes("could not") ? "#bd3546" : "#53708e", fontSize: 12, lineHeight: 1.6 }}>
                  {pdfConversionMessage}
                </p>
              )}
            </div>

            {/* QUESTIONS HEADER */}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                marginTop: 30,
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: "#203b58" }}>
                  Questions ({form.questions.length})
                </h3>
                <p style={{ margin: "5px 0 0", color: "#8a99aa", fontSize: 12 }}>
                  Add the questions students will answer in games.
                </p>
              </div>

              <button
                className="tg-btn tg-secondary"
                onClick={() => setShowBulkImport(true)}
              >
                <Upload size={16} />
                Bulk Import
              </button>
            </div>

            {/* QUESTION EDITORS */}

            {form.questions.map((question, index) => {
              const expanded =
                expandedQuestions[index] !== false;

              return (
                <div className="tg-question" key={question.id}>
                  <div
                    className="tg-question-head"
                    onClick={() => toggleQuestion(index)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                      <div
                        style={{
                          width: 31,
                          height: 31,
                          borderRadius: 9,
                          background: "#e6efff",
                          color: "#276bd0",
                          display: "grid",
                          placeItems: "center",
                          fontWeight: 850,
                          fontSize: 12,
                        }}
                      >
                        {index + 1}
                      </div>

                      <div>
                        <strong>Question {index + 1}</strong>
                        <div
                          style={{
                            fontSize: 11,
                            color: "#8a99aa",
                            marginTop: 4,
                          }}
                        >
                          {question.question || "New question"}
                        </div>
                        {question.needs_review && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 6, color: "#a36a12", background: "#fff5df", borderRadius: 20, padding: "4px 8px", fontSize: 10, fontWeight: 800 }}>
                            <AlertCircle size={12} /> ANSWER NEEDS REVIEW
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="tg-icon-btn"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeQuestion(index);
                        }}
                        title="Remove question"
                      >
                        <Trash2 size={15} />
                      </button>

                      {expanded ? (
                        <ChevronUp size={18} />
                      ) : (
                        <ChevronDown size={18} />
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="tg-question-body">

                      <div className="tg-field">
                        <label>Question text *</label>
                        <textarea
                          placeholder="Enter your question..."
                          value={question.question}
                          onChange={(event) =>
                            updateQuestion(
                              index,
                              "question",
                              event.target.value
                            )
                          }
                        />
                      </div>

                      <div className="tg-form-grid">
                        <div className="tg-field">
                          <label>Difficulty</label>
                          <select
                            value={question.difficulty}
                            onChange={(event) =>
                              updateQuestion(
                                index,
                                "difficulty",
                                event.target.value
                              )
                            }
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                            <option value="expert">Expert</option>
                          </select>
                        </div>

                        <div className="tg-field">
                          <label>Marks</label>
                          <input
                            type="number"
                            min="1"
                            max="1000"
                            value={question.marks}
                            onChange={(event) =>
                              updateQuestion(
                                index,
                                "marks",
                                event.target.value
                              )
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                            marginBottom: 12,
                            flexWrap: "wrap",
                          }}
                        >
                          <strong style={{ fontSize: 12, color: "#536a83" }}>
                            Answer options
                          </strong>

                          <button
                            className="tg-btn tg-secondary"
                            style={{ padding: "8px 11px" }}
                            onClick={() => addOption(index)}
                            disabled={question.options.length >= 20}
                          >
                            <Plus size={14} />
                            Add option
                          </button>
                        </div>

                        <div className="tg-options">
                          {question.options.map((option, optionIndex) => (
                            <div
                              className={`tg-option ${
                                question.correct_answer === option.label
                                  ? "correct"
                                  : ""
                              }`}
                              key={`${question.id}-${optionIndex}`}
                            >
                              <span className="tg-option-label">
                                {option.label}
                              </span>

                              <input
                                type="text"
                                placeholder={`Option ${option.label}`}
                                value={option.value}
                                onChange={(event) =>
                                  updateOption(
                                    index,
                                    optionIndex,
                                    event.target.value
                                  )
                                }
                              />

                              {question.options.length > 2 && (
                                <button
                                  className="tg-icon-btn"
                                  style={{ width: 27, height: 27 }}
                                  title="Remove option"
                                  onClick={() =>
                                    removeOption(index, optionIndex)
                                  }
                                >
                                  <X size={13} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="tg-correct-select">
                        <CheckCircle2 size={17} color="#16a16c" />
                        Correct answer:

                        <select
                          value={question.correct_answer || ""}
                          onChange={(event) =>
                            updateQuestion(
                              index,
                              "correct_answer",
                              event.target.value
                            )
                          }
                        >
                          <option value="">Select correct answer</option>
                          {question.options.map((option) => (
                            <option
                              value={option.label}
                              key={option.label}
                            >
                              {option.label} - {option.value || "Empty"}
                            </option>
                          ))}
                        </select>
                        {question.needs_review && (
                          <>
                            <span style={{ color: "#a36a12", fontSize: 11, fontWeight: 700 }}>
                              Verify the answer against the PDF before confirming.
                            </span>
                            <button
                              type="button"
                              className="tg-btn tg-secondary"
                              style={{ padding: "8px 10px" }}
                              disabled={!question.correct_answer || !question.options.some((option) => option.label === question.correct_answer)}
                              onClick={() => updateQuestion(index, "needs_review", false)}
                            >
                              <Check size={14} /> Confirm answer
                            </button>
                          </>
                        )}
                      </div>

                      <div className="tg-field">
                        <label>Explanation (optional)</label>
                        <textarea
                          placeholder="Explain why this answer is correct..."
                          value={question.explanation}
                          onChange={(event) =>
                            updateQuestion(
                              index,
                              "explanation",
                              event.target.value
                            )
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* ADD QUESTION */}

            <button
              className="tg-btn tg-secondary"
              style={{
                width: "100%",
                marginTop: 16,
                borderStyle: "dashed",
                minHeight: 48,
              }}
              onClick={addQuestion}
              disabled={form.questions.length >= 500}
            >
              <Plus size={17} />
              Add Another Question
            </button>

            {/* SAVE ACTIONS */}

            <div className="tg-actions">
              <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                <button
                  className="tg-btn tg-secondary"
                  onClick={() => saveQuestionSet("draft")}
                  disabled={saving}
                >
                  <Save size={16} />
                  Save Draft
                </button>

                <button
                  className="tg-btn tg-primary"
                  onClick={() => saveQuestionSet("published")}
                  disabled={saving}
                >
                  {saving ? (
                    <RefreshCw size={16} />
                  ) : (
                    <Send size={16} />
                  )}
                  {saving ? "Saving..." : "Publish Questions"}
                </button>
              </div>

              <span
                style={{
                  color: "#8998aa",
                  fontSize: 11,
                  alignSelf: "center",
                }}
              >
                {form.questions.length} questions · Maximum 500
              </span>
            </div>
          </div>
        )}
      </div>

      {/* BULK IMPORT MODAL */}

      <AnimatePresence>
        {showBulkImport && (
          <motion.div
            className="tg-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowBulkImport(false)}
          >
            <motion.div
              className="tg-modal"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="tg-modal-head">
                <h3>Bulk Import Questions</h3>
                <button
                  className="tg-icon-btn"
                  onClick={() => setShowBulkImport(false)}
                >
                  <X size={17} />
                </button>
              </div>

              <div className="tg-info">
                Paste a JSON array containing your questions.
                Each multiple-choice question needs options and
                a correct_answer containing the correct option label.
                Download the template if you need an example.
              </div>

              <textarea
                value={bulkText}
                onChange={(event) => setBulkText(event.target.value)}
                placeholder={`[
  {
    "question": "What is the SI unit of force?",
    "options": [
      {"label": "A", "value": "Newton"},
      {"label": "B", "value": "Joule"},
      {"label": "C", "value": "Watt"},
      {"label": "D", "value": "Pascal"}
    ],
    "correct_answer": "A",
    "explanation": "Force is measured in Newtons.",
    "difficulty": "easy",
    "marks": 1
  }
]`}
              />

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                  marginTop: 15,
                }}
              >
                <button
                  className="tg-btn tg-secondary"
                  onClick={downloadTemplate}
                >
                  <Download size={15} />
                  Download Template
                </button>

                <button
                  className="tg-btn tg-primary"
                  onClick={importBulkQuestions}
                >
                  <Upload size={15} />
                  Import Questions
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
