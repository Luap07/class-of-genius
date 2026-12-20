
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  Save,
  Send,
  Eye,
  Clock,
  Trophy,
  BookOpen,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Music,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  Layers3,
  Target,
  BarChart3,
  FileQuestion,
  Settings2,
  LoaderCircle,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";

const EMPTY_QUESTION = {
  question_text: "",
  question_type: "multiple_choice",
  difficulty: "medium",
  options: ["", "", "", ""],
  correct_answer: "",
  accepted_answers: [],
  explanation: "",
  marks: 1,
  image_url: "",
  audio_url: "",
  pairs: [
    { left: "", right: "" },
    { left: "", right: "" },
  ],
};

const QUESTION_TYPES = [
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "true_false", label: "True / False" },
  { value: "fill_blank", label: "Fill in the Gap" },
  { value: "matching", label: "Matching" },
  { value: "short_answer", label: "Short Answer" },
  { value: "essay", label: "Essay" },
];

const DIFFICULTIES = ["easy", "medium", "hard"];

const getAuth = () => {
  const token =
    localStorage.getItem("scholiqen_academy_token") ||
    localStorage.getItem("academy_token") ||
    localStorage.getItem("scholiqen_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token");

  const user = [
    "scholiqen_academy_user",
    "academyTutor",
    "tutor",
    "scholiqen_user",
  ]
    .map((key) => {
      try {
        return JSON.parse(localStorage.getItem(key) || "null");
      } catch {
        return null;
      }
    })
    .find(Boolean);

  const tutorReference =
    user?.tutorReference ||
    user?.tutor_reference ||
    user?.reference ||
    localStorage.getItem("tutorReference") ||
    localStorage.getItem("tutor_reference");

  return { token, tutorReference };
};

const makeHeaders = () => {
  const { token, tutorReference } = getAuth();

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(tutorReference
      ? { "x-tutor-reference": tutorReference }
      : {}),
  };
};

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...makeHeaders(),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `The server returned an invalid response (${response.status}).`
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
        data.error ||
        `Request failed (${response.status}).`
    );
  }

  return data;
}

const emptyForm = () => ({
  title: "",
  description: "",
  subject: "",
  grade: "",
  topic: "",
  difficulty: "medium",
  duration_minutes: 15,
  total_marks: 0,
  shuffle_questions: true,
  shuffle_options: true,
  allow_retake: true,
  questions: [],
});

const normalizeQuestion = (question) => ({
  ...EMPTY_QUESTION,
  ...question,
  options: Array.isArray(question.options)
    ? [...question.options]
    : ["", "", "", ""],
  accepted_answers: Array.isArray(question.accepted_answers)
    ? [...question.accepted_answers]
    : [],
  pairs: Array.isArray(question.pairs)
    ? [...question.pairs]
    : [
        { left: "", right: "" },
        { left: "", right: "" },
      ],
});

const getChallengeId = (challenge) =>
  challenge.id || challenge.challenge_id;

const getQuestionLabel = (type) =>
  QUESTION_TYPES.find((item) => item.value === type)?.label ||
  "Multiple Choice";

export default function TutorChallenges() {
  const [challenges, setChallenges] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showEditor, setShowEditor] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState(0);

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardChallenge, setLeaderboardChallenge] = useState(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  const questionMarks = useMemo(
    () =>
      form.questions.reduce(
        (total, question) =>
          total + Math.max(0, Number(question.marks) || 0),
        0
      ),
    [form.questions]
  );

  const filteredChallenges = useMemo(() => {
    return challenges.filter((challenge) => {
      const title = challenge.title || "";
      const subject = challenge.subject || "";
      const matchesSearch =
        `${title} ${subject}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const status = challenge.status || "draft";
      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [challenges, search, statusFilter]);

  const loadChallenges = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(
        "/api/academy/tutor/challenges"
      );

      const items = Array.isArray(data)
        ? data
        : data.challenges || data.data || [];

      setChallenges(items);
    } catch (err) {
      setError(err.message || "Unable to load challenges.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  const notify = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(""), 3500);
  };

  const updateForm = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updateQuestion = (index, key, value) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.map((question, i) =>
        i === index
          ? { ...question, [key]: value }
          : question
      ),
    }));
  };

  const addQuestion = () => {
    setForm((previous) => ({
      ...previous,
      questions: [
        ...previous.questions,
        normalizeQuestion({
          ...EMPTY_QUESTION,
          question_text: "",
        }),
      ],
    }));

    setExpandedQuestion(form.questions.length);
  };

  const removeQuestion = (index) => {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.filter(
        (_, i) => i !== index
      ),
    }));

    setExpandedQuestion(null);
  };

  const duplicateQuestion = (index) => {
    const question = form.questions[index];

    setForm((previous) => ({
      ...previous,
      questions: [
        ...previous.questions,
        normalizeQuestion({
          ...question,
          question_text: question.question_text
            ? `${question.question_text} (Copy)`
            : "",
        }),
      ],
    }));
  };

  const updateOption = (questionIndex, optionIndex, value) => {
    const question = form.questions[questionIndex];
    const options = [...question.options];
    options[optionIndex] = value;

    updateQuestion(questionIndex, "options", options);
  };

  const addOption = (questionIndex) => {
    const question = form.questions[questionIndex];

    if (question.options.length >= 6) return;

    updateQuestion(questionIndex, "options", [
      ...question.options,
      "",
    ]);
  };

  const removeOption = (questionIndex, optionIndex) => {
    const question = form.questions[questionIndex];

    const options = question.options.filter(
      (_, index) => index !== optionIndex
    );

    let answer = question.correct_answer;

    if (answer === question.options[optionIndex]) {
      answer = "";
    }

    updateQuestion(questionIndex, "options", options);
    updateQuestion(questionIndex, "correct_answer", answer);
  };

  const updatePair = (questionIndex, pairIndex, key, value) => {
    const question = form.questions[questionIndex];
    const pairs = [...question.pairs];

    pairs[pairIndex] = {
      ...pairs[pairIndex],
      [key]: value,
    };

    updateQuestion(questionIndex, "pairs", pairs);
  };

  const addPair = (questionIndex) => {
    const question = form.questions[questionIndex];

    updateQuestion(questionIndex, "pairs", [
      ...question.pairs,
      { left: "", right: "" },
    ]);
  };

  const removePair = (questionIndex, pairIndex) => {
    const question = form.questions[questionIndex];

    updateQuestion(
      questionIndex,
      "pairs",
      question.pairs.filter((_, i) => i !== pairIndex)
    );
  };

  const openNewChallenge = () => {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setShowEditor(true);
    setShowSettings(false);
    setExpandedQuestion(0);
  };

  const editChallenge = async (challenge) => {
    const id = getChallengeId(challenge);

    setError("");

    try {
      const data = await apiRequest(
        `/api/academy/tutor/challenges/${id}`
      );

      const item = data.challenge || data.data || data;

      setEditingId(id);
      setForm({
        ...emptyForm(),
        ...item,
        duration_minutes:
          item.duration_minutes || 15,
        questions: (item.questions || []).map(
          normalizeQuestion
        ),
      });

      setShowEditor(true);
      setShowSettings(false);
      setExpandedQuestion(0);
    } catch (err) {
      setError(err.message || "Unable to open challenge.");
    }
  };

  const validateChallenge = () => {
    if (!form.title.trim()) return "Enter a challenge title.";
    if (!form.subject.trim()) return "Enter the subject.";
    if (!form.grade.trim()) return "Enter the class or grade.";
    if (!form.questions.length)
      return "Add at least one question.";

    for (let i = 0; i < form.questions.length; i++) {
      const question = form.questions[i];

      if (!question.question_text.trim()) {
        return `Enter the text for question ${i + 1}.`;
      }

      if (
        question.question_type === "multiple_choice"
      ) {
        const options = question.options.filter((item) =>
          item.trim()
        );

        if (options.length < 2) {
          return `Question ${i + 1} needs at least two options.`;
        }

        if (!question.correct_answer) {
          return `Select the correct answer for question ${i + 1}.`;
        }
      }

      if (
        question.question_type === "true_false" &&
        !question.correct_answer
      ) {
        return `Select True or False for question ${i + 1}.`;
      }

      if (
        question.question_type === "matching" &&
        question.pairs.filter(
          (pair) => pair.left.trim() && pair.right.trim()
        ).length < 2
      ) {
        return `Question ${i + 1} needs at least two complete matching pairs.`;
      }

      if (
        question.question_type === "fill_blank" &&
        !question.correct_answer.trim()
      ) {
        return `Enter the accepted answer for question ${i + 1}.`;
      }
    }

    return "";
  };

  const saveChallenge = async (status = "draft") => {
    const validationError = validateChallenge();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      ...form,
      status,
      duration_minutes: Number(form.duration_minutes) || 15,
      total_marks: questionMarks,
      questions: form.questions.map((question) => ({
        ...question,
        marks: Number(question.marks) || 1,
        options: question.options.filter((item) =>
          item.trim()
        ),
        pairs: question.pairs.filter(
          (pair) => pair.left.trim() && pair.right.trim()
        ),
      })),
    };

    try {
      if (editingId) {
        await apiRequest(
          `/api/academy/tutor/challenges/${editingId}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
      } else {
        await apiRequest(
          "/api/academy/tutor/challenges",
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );
      }

      notify(
        status === "published"
          ? "Challenge published successfully."
          : "Challenge saved successfully."
      );

      setShowEditor(false);
      setEditingId(null);
      setForm(emptyForm());

      await loadChallenges();
    } catch (err) {
      setError(err.message || "Unable to save challenge.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (challenge, status) => {
    const id = getChallengeId(challenge);

    try {
      await apiRequest(
        `/api/academy/tutor/challenges/${id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      notify(
        status === "published"
          ? "Challenge published."
          : "Challenge moved to draft."
      );

      await loadChallenges();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteChallenge = async (challenge) => {
    const id = getChallengeId(challenge);

    if (
      !window.confirm(
        `Delete "${challenge.title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await apiRequest(
        `/api/academy/tutor/challenges/${id}`,
        { method: "DELETE" }
      );

      notify("Challenge deleted.");
      await loadChallenges();
    } catch (err) {
      setError(err.message);
    }
  };

  const openLeaderboard = async (challenge) => {
    const id = getChallengeId(challenge);

    setLeaderboardChallenge(challenge);
    setLeaderboard([]);
    setLeaderboardLoading(true);

    try {
      const data = await apiRequest(
        `/api/academy/tutor/challenges/${id}/leaderboard`
      );

      setLeaderboard(
        Array.isArray(data)
          ? data
          : data.leaderboard || data.results || []
      );
    } catch (err) {
      setError(err.message);
      setLeaderboardChallenge(null);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  const closeEditor = () => {
    if (saving) return;
    setShowEditor(false);
    setEditingId(null);
    setForm(emptyForm());
    setError("");
  };

  const statusClass = (status) => {
    if (status === "published") return "published";
    if (status === "archived") return "archived";
    return "draft";
  };

  return (
    <div className="tc-page">
      <style>{`
        .tc-page {
          min-height: 100vh;
          padding: 30px;
          background: #edf3f9;
          color: #172b46;
          font-family: Inter, system-ui, sans-serif;
        }

        .tc-container {
          max-width: 1450px;
          margin: 0 auto;
        }

        .tc-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 28px;
          flex-wrap: wrap;
        }

        .tc-heading {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .tc-heading-icon {
          width: 54px;
          height: 54px;
          display: grid;
          place-items: center;
          color: white;
          background: linear-gradient(135deg,#164b85,#087fbd);
          border-radius: 17px;
          box-shadow: 0 8px 20px #164b852c;
        }

        .tc-heading h1 {
          margin: 0;
          font-size: 27px;
          font-weight: 850;
          letter-spacing: -.8px;
          color: #122d50;
        }

        .tc-heading p {
          margin: 5px 0 0;
          color: #71839b;
          font-size: 13px;
        }

        .tc-primary, .tc-secondary, .tc-danger {
          border: 0;
          border-radius: 11px;
          padding: 12px 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          font-weight: 750;
          font-size: 13px;
          cursor: pointer;
          transition: .2s;
        }

        .tc-primary {
          color: white;
          background: #1265a7;
          box-shadow: 0 6px 15px #1265a72b;
        }

        .tc-primary:hover { background: #0d5088; transform: translateY(-1px); }

        .tc-secondary {
          color: #31516f;
          background: #eaf1f8;
          border: 1px solid #d8e3ee;
        }

        .tc-secondary:hover { background: #dce9f5; }

        .tc-danger {
          color: #b42332;
          background: #fff0f1;
        }

        .tc-danger:hover { background: #ffe0e3; }

        .tc-stats {
          display: grid;
          grid-template-columns: repeat(4,minmax(0,1fr));
          gap: 16px;
          margin-bottom: 25px;
        }

        .tc-stat {
          padding: 19px;
          background: #fff;
          border: 1px solid #e0e9f1;
          border-radius: 16px;
          display: flex;
          align-items: center;
          gap: 14px;
          box-shadow: 0 5px 20px #173a5a08;
        }

        .tc-stat-icon {
          width: 43px;
          height: 43px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          color: #1265a7;
          background: #e8f3fc;
        }

        .tc-stat strong {
          display: block;
          font-size: 23px;
          color: #153b60;
        }

        .tc-stat span {
          font-size: 12px;
          color: #7b8ca1;
        }

        .tc-toolbar {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }

        .tc-search {
          flex: 1;
          min-width: 220px;
          position: relative;
        }

        .tc-search svg {
          position: absolute;
          top: 13px;
          left: 14px;
          color: #8293a8;
        }

        .tc-search input, .tc-select, .tc-input, .tc-textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #d9e4ee;
          border-radius: 10px;
          background: white;
          color: #213b56;
          outline: none;
          font: inherit;
          font-size: 13px;
          padding: 12px 13px;
        }

        .tc-search input { padding-left: 41px; }

        .tc-input:focus, .tc-textarea:focus, .tc-select:focus,
        .tc-search input:focus {
          border-color: #398ac2;
          box-shadow: 0 0 0 3px #398ac21a;
        }

        .tc-select { width: auto; min-width: 150px; }

        .tc-grid {
          display: grid;
          grid-template-columns: repeat(3,minmax(0,1fr));
          gap: 17px;
        }

        .tc-card {
          background: white;
          border: 1px solid #e0e9f1;
          border-radius: 17px;
          padding: 19px;
          box-shadow: 0 5px 20px #173a5a08;
          min-width: 0;
        }

        .tc-card-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: flex-start;
        }

        .tc-card h3 {
          font-size: 16px;
          color: #173b60;
          margin: 0 0 7px;
          overflow-wrap: anywhere;
        }

        .tc-card p {
          margin: 0;
          color: #8190a3;
          font-size: 12px;
        }

        .tc-status {
          text-transform: capitalize;
          border-radius: 30px;
          padding: 5px 10px;
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        .tc-status.published { background: #e6f7ef; color: #168253; }
        .tc-status.draft { background: #fff5df; color: #a76a0b; }
        .tc-status.archived { background: #edf0f4; color: #66758a; }

        .tc-card-meta {
          display: flex;
          gap: 13px;
          flex-wrap: wrap;
          margin: 18px 0;
          color: #74869b;
          font-size: 11px;
        }

        .tc-card-meta span {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .tc-card-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          padding-top: 13px;
          border-top: 1px solid #edf1f5;
        }

        .tc-icon-btn {
          border: 0;
          border-radius: 9px;
          padding: 9px;
          background: #eff5fa;
          color: #42627f;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        .tc-icon-btn:hover { background: #dcecf8; color: #1265a7; }

        .tc-empty {
          grid-column: 1/-1;
          padding: 60px 20px;
          text-align: center;
          background: white;
          border: 1px dashed #cbd9e7;
          border-radius: 17px;
          color: #8091a5;
        }

        .tc-empty svg { color: #7ca5c5; margin-bottom: 12px; }

        .tc-alert {
          padding: 12px 15px;
          border-radius: 11px;
          margin-bottom: 17px;
          font-size: 13px;
          display: flex;
          gap: 9px;
          align-items: center;
        }

        .tc-alert.error { color: #a52c3a; background: #fff0f1; border: 1px solid #f5d2d6; }
        .tc-alert.success { color: #16734d; background: #eaf8f1; border: 1px solid #ccebdc; }

        .tc-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: #10253b99;
          backdrop-filter: blur(5px);
          display: flex;
          justify-content: center;
          align-items: flex-start;
          padding: 25px;
          overflow-y: auto;
        }

        .tc-editor {
          width: min(1050px,100%);
          background: #f5f8fb;
          border-radius: 19px;
          overflow: hidden;
          box-shadow: 0 25px 80px #071a2d45;
          margin: auto;
        }

        .tc-editor-header {
          padding: 20px 25px;
          background: white;
          border-bottom: 1px solid #e2eaf1;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .tc-editor-header h2 { margin: 0; color: #163a5e; font-size: 20px; }
        .tc-editor-header p { margin: 5px 0 0; color: #8190a3; font-size: 12px; }

        .tc-editor-body { padding: 23px; }

        .tc-section {
          background: white;
          border: 1px solid #e0e8f0;
          border-radius: 15px;
          padding: 20px;
          margin-bottom: 17px;
        }

        .tc-section h3 {
          margin: 0 0 16px;
          font-size: 15px;
          color: #1c456b;
        }

        .tc-form-grid {
          display: grid;
          grid-template-columns: repeat(2,minmax(0,1fr));
          gap: 14px;
        }

        .tc-field { min-width: 0; }
        .tc-field.full { grid-column: 1/-1; }

        .tc-field label {
          display: block;
          font-size: 11px;
          font-weight: 800;
          color: #61768c;
          margin-bottom: 7px;
        }

        .tc-textarea { resize: vertical; min-height: 85px; }

        .tc-question {
          background: white;
          border: 1px solid #dfe8f0;
          border-radius: 13px;
          margin-bottom: 12px;
          overflow: hidden;
        }

        .tc-question-head {
          padding: 13px 15px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          cursor: pointer;
        }

        .tc-question-head strong { font-size: 13px; color: #254b6e; }
        .tc-question-head small { color: #8393a6; font-size: 11px; }

        .tc-question-body {
          padding: 17px;
          border-top: 1px solid #edf1f5;
        }

        .tc-option-row {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 9px;
        }

        .tc-option-row input[type="radio"] {
          accent-color: #1473b6;
          width: 16px;
          height: 16px;
        }

        .tc-option-row .tc-input { flex: 1; }

        .tc-pair-row {
          display: grid;
          grid-template-columns: 1fr 1fr auto;
          gap: 9px;
          margin-bottom: 9px;
        }

        .tc-footer {
          background: white;
          border-top: 1px solid #e2eaf1;
          padding: 16px 23px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .tc-footer-actions { display: flex; gap: 9px; flex-wrap: wrap; }

        .tc-leaderboard {
          width: min(650px,100%);
          margin: auto;
          background: white;
          border-radius: 18px;
          padding: 24px;
          box-shadow: 0 25px 80px #071a2d45;
        }

        .tc-leaderboard table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        .tc-leaderboard th, .tc-leaderboard td {
          text-align: left;
          padding: 12px 9px;
          border-bottom: 1px solid #edf1f5;
          font-size: 12px;
        }
        .tc-leaderboard th { color: #8190a3; font-size: 10px; text-transform: uppercase; }

        @media(max-width:1050px) {
          .tc-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
          .tc-stats { grid-template-columns: repeat(2,minmax(0,1fr)); }
        }

        @media(max-width:650px) {
          .tc-page { padding: 17px 12px; }
          .tc-grid { grid-template-columns: 1fr; }
          .tc-stats { gap: 9px; }
          .tc-stat { padding: 13px; }
          .tc-stat strong { font-size: 19px; }
          .tc-heading h1 { font-size: 21px; }
          .tc-overlay { padding: 8px; }
          .tc-editor-body { padding: 12px; }
          .tc-section { padding: 14px; }
          .tc-form-grid { grid-template-columns: 1fr; }
          .tc-field.full { grid-column: auto; }
          .tc-pair-row { grid-template-columns: 1fr; }
          .tc-editor-header { padding: 16px; }
          .tc-footer { padding: 13px; }
        }
      `}</style>

      <div className="tc-container">
        <div className="tc-top">
          <div className="tc-heading">
            <div className="tc-heading-icon">
              <Trophy size={25} />
            </div>
            <div>
              <h1>Challenge Games</h1>
              <p>Create interactive academic challenges for your students.</p>
            </div>
          </div>

          <button className="tc-primary" onClick={openNewChallenge}>
            <Plus size={17} /> Create Challenge
          </button>
        </div>

        {error && !showEditor && (
          <div className="tc-alert error">
            <AlertCircle size={17} /> {error}
          </div>
        )}

        {success && (
          <div className="tc-alert success">
            <CheckCircle2 size={17} /> {success}
          </div>
        )}

        <div className="tc-stats">
          <div className="tc-stat">
            <div className="tc-stat-icon"><Layers3 size={20} /></div>
            <div>
              <strong>{challenges.length}</strong>
              <span>Total challenges</span>
            </div>
          </div>

          <div className="tc-stat">
            <div className="tc-stat-icon"><Send size={20} /></div>
            <div>
              <strong>
                {challenges.filter((c) => c.status === "published").length}
              </strong>
              <span>Published</span>
            </div>
          </div>

          <div className="tc-stat">
            <div className="tc-stat-icon"><Edit3 size={20} /></div>
            <div>
              <strong>
                {challenges.filter((c) => c.status === "draft").length}
              </strong>
              <span>Drafts</span>
            </div>
          </div>

          <div className="tc-stat">
            <div className="tc-stat-icon"><FileQuestion size={20} /></div>
            <div>
              <strong>
                {challenges.reduce(
                  (total, c) =>
                    total + Number(c.question_count || c.questions?.length || 0),
                  0
                )}
              </strong>
              <span>Questions created</span>
            </div>
          </div>
        </div>

        <div className="tc-toolbar">
          <div className="tc-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search challenges or subjects..."
            />
          </div>

          <select
            className="tc-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All challenges</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
            <option value="archived">Archived</option>
          </select>

          <button
            className="tc-secondary"
            onClick={loadChallenges}
            disabled={loading}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="tc-empty">
            <LoaderCircle size={30} />
            <p>Loading your challenges...</p>
          </div>
        ) : (
          <div className="tc-grid">
            {filteredChallenges.length === 0 ? (
              <div className="tc-empty">
                <Trophy size={36} />
                <h3>No challenges found</h3>
                <p>Create your first academic challenge game.</p>
                <button
                  className="tc-primary"
                  style={{ marginTop: 15 }}
                  onClick={openNewChallenge}
                >
                  <Plus size={16} /> Create Challenge
                </button>
              </div>
            ) : (
              filteredChallenges.map((challenge) => (
                <motion.div
                  layout
                  key={getChallengeId(challenge)}
                  className="tc-card"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="tc-card-top">
                    <div>
                      <h3>{challenge.title}</h3>
                      <p>
                        {challenge.subject || "No subject"}{" "}
                        {challenge.grade ? `• ${challenge.grade}` : ""}
                      </p>
                    </div>

                    <span className={`tc-status ${statusClass(challenge.status)}`}>
                      {challenge.status || "draft"}
                    </span>
                  </div>

                  {challenge.description && (
                    <p style={{ marginTop: 13, lineHeight: 1.6 }}>
                      {challenge.description}
                    </p>
                  )}

                  <div className="tc-card-meta">
                    <span>
                      <FileQuestion size={14} />
                      {challenge.question_count ||
                        challenge.questions?.length ||
                        0} questions
                    </span>
                    <span>
                      <Clock size={14} />
                      {challenge.duration_minutes || 15} mins
                    </span>
                    <span>
                      <Target size={14} />
                      {challenge.total_marks || 0} marks
                    </span>
                  </div>

                  <div className="tc-card-actions">
                    <button
                      className="tc-icon-btn"
                      title="Edit challenge"
                      onClick={() => editChallenge(challenge)}
                    >
                      <Edit3 size={16} />
                    </button>

                    <button
                      className="tc-icon-btn"
                      title="Leaderboard"
                      onClick={() => openLeaderboard(challenge)}
                    >
                      <Trophy size={16} />
                    </button>

                    {challenge.status === "published" ? (
                      <button
                        className="tc-icon-btn"
                        title="Move to draft"
                        onClick={() => changeStatus(challenge, "draft")}
                      >
                        <Eye size={16} />
                      </button>
                    ) : (
                      <button
                        className="tc-icon-btn"
                        title="Publish challenge"
                        onClick={() => changeStatus(challenge, "published")}
                      >
                        <Send size={16} />
                      </button>
                    )}

                    <button
                      className="tc-icon-btn"
                      title="Delete challenge"
                      onClick={() => deleteChallenge(challenge)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showEditor && (
          <motion.div
            className="tc-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="tc-editor"
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="tc-editor-header">
                <div>
                  <h2>{editingId ? "Edit Challenge" : "Create Challenge"}</h2>
                  <p>Build an interactive assessment for your students.</p>
                </div>
                <button className="tc-icon-btn" onClick={closeEditor}>
                  <X size={19} />
                </button>
              </div>

              <div className="tc-editor-body">
                {error && (
                  <div className="tc-alert error">
                    <AlertCircle size={17} /> {error}
                  </div>
                )}

                <section className="tc-section">
                  <h3><BookOpen size={17} style={{ verticalAlign: "middle" }} /> Challenge information</h3>

                  <div className="tc-form-grid">
                    <div className="tc-field full">
                      <label>Challenge title *</label>
                      <input
                        className="tc-input"
                        value={form.title}
                        onChange={(e) => updateForm("title", e.target.value)}
                        placeholder="e.g. Physics Heat Energy Challenge"
                      />
                    </div>

                    <div className="tc-field full">
                      <label>Description</label>
                      <textarea
                        className="tc-textarea"
                        value={form.description}
                        onChange={(e) => updateForm("description", e.target.value)}
                        placeholder="Describe what students will practise..."
                      />
                    </div>

                    <div className="tc-field">
                      <label>Subject *</label>
                      <input
                        className="tc-input"
                        value={form.subject}
                        onChange={(e) => updateForm("subject", e.target.value)}
                        placeholder="e.g. Mathematics"
                      />
                    </div>

                    <div className="tc-field">
                      <label>Class / Grade *</label>
                      <input
                        className="tc-input"
                        value={form.grade}
                        onChange={(e) => updateForm("grade", e.target.value)}
                        placeholder="e.g. SS2"
                      />
                    </div>

                    <div className="tc-field">
                      <label>Topic</label>
                      <input
                        className="tc-input"
                        value={form.topic}
                        onChange={(e) => updateForm("topic", e.target.value)}
                        placeholder="e.g. Thermal Expansion"
                      />
                    </div>

                    <div className="tc-field">
                      <label>Difficulty</label>
                      <select
                        className="tc-select"
                        style={{ width: "100%" }}
                        value={form.difficulty}
                        onChange={(e) => updateForm("difficulty", e.target.value)}
                      >
                        {DIFFICULTIES.map((difficulty) => (
                          <option key={difficulty} value={difficulty}>
                            {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                <section className="tc-section">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <h3 style={{ margin: 0 }}>Challenge questions</h3>
                    <button className="tc-primary" onClick={addQuestion}>
                      <Plus size={15} /> Add question
                    </button>
                  </div>

                  <div style={{ marginTop: 17 }}>
                    {form.questions.length === 0 ? (
                      <div className="tc-empty" style={{ padding: 30 }}>
                        <FileQuestion size={30} />
                        <p>No questions added yet.</p>
                        <button
                          className="tc-secondary"
                          onClick={addQuestion}
                        >
                          <Plus size={15} /> Add your first question
                        </button>
                      </div>
                    ) : (
                      form.questions.map((question, index) => {
                        const expanded = expandedQuestion === index;

                        return (
                          <div className="tc-question" key={index}>
                            <div
                              className="tc-question-head"
                              onClick={() =>
                                setExpandedQuestion(expanded ? null : index)
                              }
                            >
                              <div>
                                <strong>Question {index + 1}</strong>
                                <small style={{ display: "block", marginTop: 4 }}>
                                  {getQuestionLabel(question.question_type)} •{" "}
                                  {question.marks || 0} marks
                                </small>
                              </div>

                              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                <button
                                  className="tc-icon-btn"
                                  title="Duplicate question"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    duplicateQuestion(index);
                                  }}
                                >
                                  <Copy size={14} />
                                </button>

                                <button
                                  className="tc-icon-btn"
                                  title="Remove question"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeQuestion(index);
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>

                                {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                              </div>
                            </div>

                            {expanded && (
                              <div className="tc-question-body">
                                <div className="tc-form-grid">
                                  <div className="tc-field full">
                                    <label>Question type</label>
                                    <select
                                      className="tc-select"
                                      style={{ width: "100%" }}
                                      value={question.question_type}
                                      onChange={(e) => {
                                        const type = e.target.value;
                                        updateQuestion(index, "question_type", type);
                                        updateQuestion(index, "correct_answer", "");
                                      }}
                                    >
                                      {QUESTION_TYPES.map((type) => (
                                        <option key={type.value} value={type.value}>
                                          {type.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="tc-field full">
                                    <label>Question text *</label>
                                    <textarea
                                      className="tc-textarea"
                                      value={question.question_text}
                                      onChange={(e) =>
                                        updateQuestion(index, "question_text", e.target.value)
                                      }
                                      placeholder="Type your question here..."
                                    />
                                  </div>

                                  <div className="tc-field">
                                    <label>Difficulty</label>
                                    <select
                                      className="tc-select"
                                      style={{ width: "100%" }}
                                      value={question.difficulty}
                                      onChange={(e) =>
                                        updateQuestion(index, "difficulty", e.target.value)
                                      }
                                    >
                                      {DIFFICULTIES.map((difficulty) => (
                                        <option key={difficulty} value={difficulty}>
                                          {difficulty}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="tc-field">
                                    <label>Marks</label>
                                    <input
                                      className="tc-input"
                                      type="number"
                                      min="0"
                                      value={question.marks}
                                      onChange={(e) =>
                                        updateQuestion(index, "marks", e.target.value)
                                      }
                                    />
                                  </div>

                                  {(question.question_type === "multiple_choice") && (
                                    <div className="tc-field full">
                                      <label>Answer options — select the correct answer</label>

                                      {question.options.map((option, optionIndex) => (
                                        <div className="tc-option-row" key={optionIndex}>
                                          <input
                                            type="radio"
                                            name={`correct-${index}`}
                                            checked={question.correct_answer === option && !!option}
                                            onChange={() =>
                                              updateQuestion(index, "correct_answer", option)
                                            }
                                          />

                                          <input
                                            className="tc-input"
                                            value={option}
                                            placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`}
                                            onChange={(e) =>
                                              updateOption(index, optionIndex, e.target.value)
                                            }
                                          />

                                          {question.options.length > 2 && (
                                            <button
                                              className="tc-icon-btn"
                                              onClick={() =>
                                                removeOption(index, optionIndex)
                                              }
                                            >
                                              <X size={14} />
                                            </button>
                                          )}
                                        </div>
                                      ))}

                                      {question.options.length < 6 && (
                                        <button
                                          className="tc-secondary"
                                          onClick={() => addOption(index)}
                                        >
                                          <Plus size={14} /> Add option
                                        </button>
                                      )}
                                    </div>
                                  )}

                                  {question.question_type === "true_false" && (
                                    <div className="tc-field full">
                                      <label>Correct answer</label>
                                      <select
                                        className="tc-select"
                                        style={{ width: "100%" }}
                                        value={question.correct_answer}
                                        onChange={(e) =>
                                          updateQuestion(index, "correct_answer", e.target.value)
                                        }
                                      >
                                        <option value="">Choose answer</option>
                                        <option value="True">True</option>
                                        <option value="False">False</option>
                                      </select>
                                    </div>
                                  )}

                                  {question.question_type === "fill_blank" && (
                                    <div className="tc-field full">
                                      <label>Accepted answer</label>
                                      <input
                                        className="tc-input"
                                        value={question.correct_answer}
                                        onChange={(e) =>
                                          updateQuestion(index, "correct_answer", e.target.value)
                                        }
                                        placeholder="Enter the correct answer"
                                      />
                                    </div>
                                  )}

                                  {question.question_type === "matching" && (
                                    <div className="tc-field full">
                                      <label>Matching pairs</label>

                                      {question.pairs.map((pair, pairIndex) => (
                                        <div className="tc-pair-row" key={pairIndex}>
                                          <input
                                            className="tc-input"
                                            value={pair.left}
                                            placeholder="Left item"
                                            onChange={(e) =>
                                              updatePair(index, pairIndex, "left", e.target.value)
                                            }
                                          />

                                          <input
                                            className="tc-input"
                                            value={pair.right}
                                            placeholder="Matching item"
                                            onChange={(e) =>
                                              updatePair(index, pairIndex, "right", e.target.value)
                                            }
                                          />

                                          {question.pairs.length > 2 && (
                                            <button
                                              className="tc-icon-btn"
                                              onClick={() => removePair(index, pairIndex)}
                                            >
                                              <Trash2 size={14} />
                                            </button>
                                          )}
                                        </div>
                                      ))}

                                      <button
                                        className="tc-secondary"
                                        onClick={() => addPair(index)}
                                      >
                                        <Plus size={14} /> Add pair
                                      </button>
                                    </div>
                                  )}

                                  {(question.question_type === "short_answer" ||
                                    question.question_type === "essay") && (
                                    <div className="tc-field full">
                                      <label>
                                        {question.question_type === "essay"
                                          ? "Suggested answer / marking guide"
                                          : "Accepted answer"}
                                      </label>
                                      <textarea
                                        className="tc-textarea"
                                        value={question.correct_answer}
                                        onChange={(e) =>
                                          updateQuestion(index, "correct_answer", e.target.value)
                                        }
                                        placeholder={
                                          question.question_type === "essay"
                                            ? "Enter the marking guide for the essay..."
                                            : "Enter the expected answer..."
                                        }
                                      />
                                      {question.question_type === "essay" && (
                                        <small style={{ color: "#8795a5" }}>
                                          Essay responses should be reviewed and graded by the tutor.
                                        </small>
                                      )}
                                    </div>
                                  )}

                                  <div className="tc-field">
                                    <label>
                                      <ImageIcon size={13} style={{ verticalAlign: "middle" }} /> Image URL
                                    </label>
                                    <input
                                      className="tc-input"
                                      value={question.image_url}
                                      onChange={(e) =>
                                        updateQuestion(index, "image_url", e.target.value)
                                      }
                                      placeholder="https://..."
                                    />
                                  </div>

                                  <div className="tc-field">
                                    <label>
                                      <Music size={13} style={{ verticalAlign: "middle" }} /> Audio URL
                                    </label>
                                    <input
                                      className="tc-input"
                                      value={question.audio_url}
                                      onChange={(e) =>
                                        updateQuestion(index, "audio_url", e.target.value)
                                      }
                                      placeholder="https://..."
                                    />
                                  </div>

                                  <div className="tc-field full">
                                    <label>Explanation / correction</label>
                                    <textarea
                                      className="tc-textarea"
                                      value={question.explanation}
                                      onChange={(e) =>
                                        updateQuestion(index, "explanation", e.target.value)
                                      }
                                      placeholder="Explain why the answer is correct..."
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>

                <section className="tc-section">
                  <button
                    className="tc-secondary"
                    style={{ width: "100%", justifyContent: "space-between" }}
                    onClick={() => setShowSettings(!showSettings)}
                  >
                    <span><Settings2 size={16} style={{ verticalAlign: "middle" }} /> Challenge settings</span>
                    {showSettings ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  {showSettings && (
                    <div className="tc-form-grid" style={{ marginTop: 17 }}>
                      <div className="tc-field">
                        <label>Time limit (minutes)</label>
                        <input
                          className="tc-input"
                          type="number"
                          min="1"
                          value={form.duration_minutes}
                          onChange={(e) =>
                            updateForm("duration_minutes", e.target.value)
                          }
                        />
                      </div>

                      <div className="tc-field">
                        <label>Total marks</label>
                        <input
                          className="tc-input"
                          value={questionMarks}
                          readOnly
                        />
                      </div>

                      <div className="tc-field full">
                        <label>
                          <input
                            type="checkbox"
                            checked={!!form.shuffle_questions}
                            onChange={(e) =>
                              updateForm("shuffle_questions", e.target.checked)
                            }
                          />{" "}
                          Shuffle questions
                        </label>

                        <label style={{ marginTop: 12 }}>
                          <input
                            type="checkbox"
                            checked={!!form.shuffle_options}
                            onChange={(e) =>
                              updateForm("shuffle_options", e.target.checked)
                            }
                          />{" "}
                          Shuffle answer options
                        </label>

                        <label style={{ marginTop: 12 }}>
                          <input
                            type="checkbox"
                            checked={!!form.allow_retake}
                            onChange={(e) =>
                              updateForm("allow_retake", e.target.checked)
                            }
                          />{" "}
                          Allow students to retake the challenge
                        </label>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              <div className="tc-footer">
                <div style={{ color: "#71859a", fontSize: 12 }}>
                  {form.questions.length} questions • {questionMarks} marks
                </div>

                <div className="tc-footer-actions">
                  <button
                    className="tc-secondary"
                    onClick={closeEditor}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    className="tc-secondary"
                    onClick={() => saveChallenge("draft")}
                    disabled={saving}
                  >
                    {saving ? <LoaderCircle size={15} /> : <Save size={15} />}
                    Save Draft
                  </button>

                  <button
                    className="tc-primary"
                    onClick={() => saveChallenge("published")}
                    disabled={saving}
                  >
                    {saving ? <LoaderCircle size={15} /> : <Send size={15} />}
                    Publish
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {leaderboardChallenge && (
          <motion.div
            className="tc-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLeaderboardChallenge(null)}
          >
            <motion.div
              className="tc-leaderboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div>
                  <h2 style={{ margin: 0, color: "#173b60", fontSize: 19 }}>
                    <Trophy size={19} style={{ verticalAlign: "middle" }} /> Leaderboard
                  </h2>
                  <p style={{ margin: "5px 0 0", color: "#8291a3", fontSize: 12 }}>
                    {leaderboardChallenge.title}
                  </p>
                </div>

                <button
                  className="tc-icon-btn"
                  onClick={() => setLeaderboardChallenge(null)}
                >
                  <X size={18} />
                </button>
              </div>

              {leaderboardLoading ? (
                <div className="tc-empty">
                  <LoaderCircle size={25} />
                  <p>Loading leaderboard...</p>
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="tc-empty" style={{ marginTop: 18 }}>
                  <BarChart3 size={28} />
                  <p>No student attempts are available yet.</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Student</th>
                      <th>Score</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((student, index) => (
                      <tr key={student.id || student.attempt_id || index}>
                        <td>{index + 1}</td>
                        <td>
                          {student.student_name ||
                            student.full_name ||
                            student.name ||
                            "Student"}
                        </td>
                        <td>
                          {student.score ?? student.marks_obtained ?? 0}
                          {student.total_marks
                            ? ` / ${student.total_marks}`
                            : ""}
                        </td>
                        <td>{student.status || "Submitted"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
