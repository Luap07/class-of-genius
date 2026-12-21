
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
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

/* =========================================================
   QUESTION DEFAULTS
========================================================= */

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

/* =========================================================
   SAFE DATA CONVERSION
========================================================= */

const getOptionText = (option) => {
  if (option === null || option === undefined) return "";

  if (
    typeof option === "string" ||
    typeof option === "number" ||
    typeof option === "boolean"
  ) {
    return String(option);
  }

  if (typeof option === "object") {
    const possibleValues = [
      option.text,
      option.option_text,
      option.optionText,
      option.label,
      option.value,
      option.answer,
      option.content,
      option.name,
    ];

    const value = possibleValues.find(
      (item) => item !== undefined && item !== null
    );

    return value === undefined ? "" : getOptionText(value);
  }

  return "";
};

const getArrayValues = (value) => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      if (Array.isArray(parsed)) return parsed;

      if (parsed && typeof parsed === "object") {
        return Object.values(parsed);
      }
    } catch {
      return [];
    }
  }

  if (value && typeof value === "object") {
    return Object.values(value);
  }

  return [];
};
const getAnswerText = (answer, options = []) => {
  if (answer === null || answer === undefined) return "";

  if (typeof answer === "object") {
    return getOptionText(answer);
  }

  const answerText = String(answer).trim();

  // Support answers saved as A, B, C, D, etc.
  if (/^[A-F]$/i.test(answerText)) {
    const index =
      answerText.toUpperCase().charCodeAt(0) - 65;

    if (options[index]) {
      return getOptionText(options[index]);
    }
  }

  return answerText;
};

const normalizeQuestion = (question = {}) => {
  const source =
    question && typeof question === "object"
      ? question
      : {};

  const rawOptions = getArrayValues(source.options);

  const options = rawOptions.length
    ? rawOptions.map(getOptionText)
    : ["", "", "", ""];

  const rawAnswer =
    source.correct_answer ??
    source.correctAnswer ??
    source.answer ??
    "";

  const rawAcceptedAnswers = getArrayValues(
    source.accepted_answers ??
    source.acceptedAnswers ??
    []
  );

  const rawPairs = getArrayValues(source.pairs);

  return {
    ...EMPTY_QUESTION,
    ...source,

    question_text: getOptionText(
      source.question_text ??
      source.questionText ??
      ""
    ),

    question_type:
      source.question_type ??
      source.questionType ??
      "multiple_choice",

    difficulty: source.difficulty || "medium",

    options,

    correct_answer: getAnswerText(rawAnswer, options),

    accepted_answers: rawAcceptedAnswers
      .map(getOptionText)
      .filter(Boolean),

    explanation: getOptionText(source.explanation),

    image_url: getOptionText(
      source.image_url ?? source.imageUrl
    ),

    audio_url: getOptionText(
      source.audio_url ?? source.audioUrl
    ),

    marks: Number(source.marks ?? 1) || 1,

    pairs: rawPairs.length
      ? rawPairs.map((pair) => ({
          left: getOptionText(
            pair?.left ??
            pair?.left_text ??
            pair?.leftText
          ),

          right: getOptionText(
            pair?.right ??
            pair?.right_text ??
            pair?.rightText
          ),
        }))
      : [
          { left: "", right: "" },
          { left: "", right: "" },
        ],
  };
};

/* =========================================================
   AUTHENTICATION
========================================================= */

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

    ...(token
      ? { Authorization: `Bearer ${token}` }
      : {}),

    ...(tutorReference
      ? { "x-tutor-reference": tutorReference }
      : {}),
  };
};

/* =========================================================
   API REQUEST
========================================================= */

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,

    headers: {
      ...makeHeaders(),
      ...(options.headers || {}),
    },
  });

  const responseText = await response.text();

  let data = {};

  try {
    data = responseText
      ? JSON.parse(responseText)
      : {};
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

/* =========================================================
   FORM DEFAULTS
========================================================= */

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

const getChallengeId = (challenge) =>
  challenge?.id ?? challenge?.challenge_id;

const getQuestionLabel = (type) =>
  QUESTION_TYPES.find((item) => item.value === type)?.label ||
  "Multiple Choice";

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function TutorChallenges() {
  const [challenges, setChallenges] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImages, setUploadingImages] = useState({});

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showEditor, setShowEditor] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState(0);

  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardChallenge, setLeaderboardChallenge] =
    useState(null);
  const [leaderboardLoading, setLeaderboardLoading] =
    useState(false);

  /* =======================================================
     CALCULATIONS
  ======================================================= */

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
      const title = getOptionText(challenge.title);
      const subject = getOptionText(challenge.subject);

      const matchesSearch =
        `${title} ${subject}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const status = challenge.status || "draft";

      const matchesStatus =
        statusFilter === "all" ||
        status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [challenges, search, statusFilter]);

  /* =======================================================
     LOAD CHALLENGES
  ======================================================= */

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

      setChallenges(
        Array.isArray(items) ? items : []
      );
    } catch (err) {
      setError(
        err.message || "Unable to load challenges."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  /* =======================================================
     NOTIFICATIONS
  ======================================================= */

  const notify = (message) => {
    setSuccess(message);

    setTimeout(() => {
      setSuccess("");
    }, 3500);
  };

  /* =======================================================
     FORM UPDATES
  ======================================================= */

  const updateForm = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updateQuestion = (index, key, value) => {
    setForm((previous) => ({
      ...previous,

      questions: previous.questions.map(
        (question, questionIndex) =>
          questionIndex === index
            ? {
                ...question,
                [key]: value,
              }
            : question
      ),
    }));
  };
/* =======================================================
   UPLOAD QUESTION IMAGE
======================================================= */

const uploadQuestionImage = async (questionIndex, file) => {
  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  if (!allowedTypes.includes(file.type)) {
    setError("Please select a JPG, PNG, WEBP or GIF image.");
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    setError("Image must not exceed 200 MB.");
    return;
  }

  setError("");

  setUploadingImages((previous) => ({
    ...previous,
    [questionIndex]: true,
  }));

  try {
    const formData = new FormData();
    formData.append("image", file);

    const { token, tutorReference } = getAuth();

    // Do not set Content-Type here.
    // The browser must generate the multipart boundary.
    const headers = {
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...(tutorReference
        ? { "x-tutor-reference": tutorReference }
        : {}),
    };

    const response = await fetch(
      `${API_BASE}/api/academy/tutor/challenges/upload-image`,
      {
        method: "POST",
        headers,
        body: formData,
      }
    );

    const responseText = await response.text();

    let data = {};

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      throw new Error("The server returned an invalid upload response.");
    }

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to upload question image."
      );
    }

    const imageUrl = data.imageUrl || data.image_url;

    if (!imageUrl) {
      throw new Error("The server did not return the uploaded image URL.");
    }

    updateQuestion(questionIndex, "image_url", imageUrl);

    notify("Question image uploaded successfully.");
  } catch (err) {
    setError(err.message || "Image upload failed.");
  } finally {
    setUploadingImages((previous) => ({
      ...previous,
      [questionIndex]: false,
    }));
  }
};

/* =======================================================
   QUESTION IMAGE URL
======================================================= */

const getImageSource = (imageUrl) => {
  const url = getOptionText(imageUrl).trim();

  if (!url) return "";

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${API_BASE.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
};
  const addQuestion = () => {
    setForm((previous) => {
      const nextQuestions = [
        ...previous.questions,
        normalizeQuestion(EMPTY_QUESTION),
      ];

      setExpandedQuestion(nextQuestions.length - 1);

      return {
        ...previous,
        questions: nextQuestions,
      };
    });
  };

  const removeQuestion = (index) => {
    setForm((previous) => ({
      ...previous,

      questions: previous.questions.filter(
        (_, questionIndex) =>
          questionIndex !== index
      ),
    }));

    setExpandedQuestion(null);
  };

  const duplicateQuestion = (index) => {
    setForm((previous) => {
      const original = previous.questions[index];

      if (!original) return previous;

      const duplicate = normalizeQuestion({
        ...original,

        question_text: original.question_text
          ? `${original.question_text} (Copy)`
          : "",
      });

      return {
        ...previous,
        questions: [
          ...previous.questions,
          duplicate,
        ],
      };
    });
  };

  /* =======================================================
     OPTIONS
  ======================================================= */
const updateOption = (questionIndex, optionIndex, value) => {
  setForm((previous) => ({
    ...previous,

    questions: previous.questions.map((question, index) => {
      if (index !== questionIndex) return question;

      const options = question.options.map(getOptionText);

      const oldOption = options[optionIndex];

      // Resolve A/B/C/D answers into their actual option text.
      const currentCorrectAnswer = getAnswerText(
        question.correct_answer,
        options
      );

      options[optionIndex] = value;

      return {
        ...question,
        options,

        // Keep the correct answer connected to the edited option.
        correct_answer:
          currentCorrectAnswer === oldOption
            ? value
            : currentCorrectAnswer,
      };
    }),
  }));
};

  const addOption = (questionIndex) => {
    setForm((previous) => ({
      ...previous,

      questions: previous.questions.map(
        (question, index) =>
          index === questionIndex &&
          question.options.length < 6
            ? {
                ...question,
                options: [
                  ...question.options.map(getOptionText),
                  "",
                ],
              }
            : question
      ),
    }));
  };

  const removeOption = (questionIndex, optionIndex) => {
  setForm((previous) => ({
    ...previous,

    questions: previous.questions.map((question, index) => {
      if (index !== questionIndex) return question;

      const currentOptions = question.options.map(getOptionText);

      const removedOption = currentOptions[optionIndex];

      const currentCorrectAnswer = getAnswerText(
        question.correct_answer,
        currentOptions
      );

      const options = currentOptions.filter(
        (_, itemIndex) => itemIndex !== optionIndex
      );

      return {
        ...question,
        options,

        correct_answer:
          currentCorrectAnswer === removedOption
            ? ""
            : currentCorrectAnswer,
      };
    }),
  }));
};

  /* =======================================================
     MATCHING PAIRS
  ======================================================= */

  const updatePair = (
    questionIndex,
    pairIndex,
    key,
    value
  ) => {
    setForm((previous) => ({
      ...previous,

      questions: previous.questions.map(
        (question, index) => {
          if (index !== questionIndex) return question;

          const pairs = question.pairs.map((pair) => ({
            left: getOptionText(pair.left),
            right: getOptionText(pair.right),
          }));

          pairs[pairIndex] = {
            ...pairs[pairIndex],
            [key]: value,
          };

          return {
            ...question,
            pairs,
          };
        }
      ),
    }));
  };

  const addPair = (questionIndex) => {
    setForm((previous) => ({
      ...previous,

      questions: previous.questions.map(
        (question, index) =>
          index === questionIndex
            ? {
                ...question,
                pairs: [
                  ...question.pairs,
                  { left: "", right: "" },
                ],
              }
            : question
      ),
    }));
  };

  const removePair = (
    questionIndex,
    pairIndex
  ) => {
    setForm((previous) => ({
      ...previous,

      questions: previous.questions.map(
        (question, index) =>
          index === questionIndex
            ? {
                ...question,
                pairs: question.pairs.filter(
                  (_, pairIndexValue) =>
                    pairIndexValue !== pairIndex
                ),
              }
            : question
      ),
    }));
  };

  /* =======================================================
     OPEN NEW CHALLENGE
  ======================================================= */

  const openNewChallenge = () => {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setShowEditor(true);
    setShowSettings(false);
    setExpandedQuestion(null);
  };

  /* =======================================================
     EDIT CHALLENGE
  ======================================================= */

  const editChallenge = async (challenge) => {
    const id = getChallengeId(challenge);

    if (!id) {
      setError("This challenge does not have a valid ID.");
      return;
    }

    setError("");

    try {
      const data = await apiRequest(
        `/api/academy/tutor/challenges/${id}`
      );

      const item =
        data.challenge || data.data || data;

      const questions = getArrayValues(
        item.questions
      ).map(normalizeQuestion);

      setEditingId(id);

      setForm({
        ...emptyForm(),
        ...item,

        title: getOptionText(item.title),
        description: getOptionText(item.description),
        subject: getOptionText(item.subject),
        grade: getOptionText(item.grade),
        topic: getOptionText(item.topic),

        difficulty: item.difficulty || "medium",

        duration_minutes:
          Number(item.duration_minutes) || 15,

        total_marks:
          Number(item.total_marks) || 0,

        shuffle_questions:
          item.shuffle_questions !== false,

        shuffle_options:
          item.shuffle_options !== false,

        allow_retake:
          item.allow_retake !== false,

        questions,
      });

      setShowEditor(true);
      setShowSettings(false);
      setExpandedQuestion(
        questions.length ? 0 : null
      );
    } catch (err) {
      setError(
        err.message || "Unable to open challenge."
      );
    }
  };

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateChallenge = () => {
    if (!getOptionText(form.title).trim()) {
      return "Enter a challenge title.";
    }

    if (!getOptionText(form.subject).trim()) {
      return "Enter the subject.";
    }

    if (!getOptionText(form.grade).trim()) {
      return "Enter the class or grade.";
    }

    if (!form.questions.length) {
      return "Add at least one question.";
    }

    for (
      let index = 0;
      index < form.questions.length;
      index++
    ) {
      const question = normalizeQuestion(
        form.questions[index]
      );

      const questionNumber = index + 1;

      if (!question.question_text.trim()) {
        return `Enter the text for question ${questionNumber}.`;
      }

      if (
        question.question_type === "multiple_choice"
      ) {
        const options = question.options.filter(
          (item) => item.trim()
        );

        if (options.length < 2) {
          return `Question ${questionNumber} needs at least two options.`;
        }

        if (!question.correct_answer.trim()) {
          return `Select the correct answer for question ${questionNumber}.`;
        }
      }

      if (
        question.question_type === "true_false" &&
        !question.correct_answer.trim()
      ) {
        return `Select True or False for question ${questionNumber}.`;
      }

      if (
        question.question_type === "matching" &&
        question.pairs.filter(
          (pair) =>
            pair.left.trim() &&
            pair.right.trim()
        ).length < 2
      ) {
        return `Question ${questionNumber} needs at least two complete matching pairs.`;
      }

      if (
        question.question_type === "fill_blank" &&
        !question.correct_answer.trim()
      ) {
        return `Enter the accepted answer for question ${questionNumber}.`;
      }
    }

    return "";
  };

  /* =======================================================
     SAVE CHALLENGE
  ======================================================= */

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

      title: getOptionText(form.title),
      description: getOptionText(form.description),
      subject: getOptionText(form.subject),
      grade: getOptionText(form.grade),
      topic: getOptionText(form.topic),

      status,

      duration_minutes:
        Number(form.duration_minutes) || 15,

      total_marks: questionMarks,

      questions: form.questions.map((rawQuestion) => {
        const question = normalizeQuestion(rawQuestion);

        const options = question.options
          .map(getOptionText)
          .filter((item) => item.trim() !== "");

        return {
          ...question,

          question_text: getOptionText(
            question.question_text
          ),

          question_type: question.question_type,

          difficulty: question.difficulty,

          marks: Number(question.marks) || 1,

          options,

          correct_answer: getAnswerText(
            question.correct_answer,
            options
          ),

          accepted_answers:
            question.accepted_answers
              .map(getOptionText)
              .filter((item) => item.trim() !== ""),

          pairs: question.pairs
            .map((pair) => ({
              left: getOptionText(pair.left),
              right: getOptionText(pair.right),
            }))
            .filter(
              (pair) =>
                pair.left.trim() &&
                pair.right.trim()
            ),

          explanation: getOptionText(
            question.explanation
          ),

          image_url: getOptionText(
            question.image_url
          ),

          audio_url: getOptionText(
            question.audio_url
          ),
        };
      }),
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
      setError(
        err.message || "Unable to save challenge."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     CHANGE STATUS
  ======================================================= */

  const changeStatus = async (
    challenge,
    status
  ) => {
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
      setError(
        err.message || "Unable to update challenge status."
      );
    }
  };

  /* =======================================================
     DELETE CHALLENGE
  ======================================================= */

  const deleteChallenge = async (challenge) => {
    const id = getChallengeId(challenge);

    if (!id) {
      setError("This challenge does not have a valid ID.");
      return;
    }

    if (
      !window.confirm(
        `Delete "${getOptionText(challenge.title)}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await apiRequest(
        `/api/academy/tutor/challenges/${id}`,
        {
          method: "DELETE",
        }
      );

      notify("Challenge deleted.");

      await loadChallenges();
    } catch (err) {
      setError(
        err.message || "Unable to delete challenge."
      );
    }
  };

  /* =======================================================
     LEADERBOARD
  ======================================================= */

  const openLeaderboard = async (challenge) => {
    const id = getChallengeId(challenge);

    setLeaderboardChallenge(challenge);
    setLeaderboard([]);
    setLeaderboardLoading(true);

    try {
      const data = await apiRequest(
        `/api/academy/tutor/challenges/${id}/leaderboard`
      );

      const results = Array.isArray(data)
        ? data
        : data.leaderboard || data.results || [];

      setLeaderboard(
        Array.isArray(results) ? results : []
      );
    } catch (err) {
      setError(
        err.message || "Unable to load leaderboard."
      );

      setLeaderboardChallenge(null);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  /* =======================================================
     CLOSE EDITOR
  ======================================================= */

  const closeEditor = () => {
    if (saving) return;

    setShowEditor(false);
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setShowSettings(false);
  };

  const statusClass = (status) => {
    if (status === "published") return "published";
    if (status === "archived") return "archived";
    return "draft";
  };

  /* =======================================================
     USER INTERFACE
  ======================================================= */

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

        .tc-primary,
        .tc-secondary,
        .tc-danger {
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

        .tc-primary:hover {
          background: #0d5088;
          transform: translateY(-1px);
        }

        .tc-primary:disabled,
        .tc-secondary:disabled {
          opacity: .55;
          cursor: not-allowed;
          transform: none;
        }

        .tc-secondary {
          color: #31516f;
          background: #eaf1f8;
          border: 1px solid #d8e3ee;
        }

        .tc-secondary:hover {
          background: #dce9f5;
        }

        .tc-danger {
          color: #b42332;
          background: #fff0f1;
        }

        .tc-danger:hover {
          background: #ffe0e3;
        }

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

        .tc-search input,
        .tc-select,
        .tc-input,
        .tc-textarea {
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

        .tc-search input {
          padding-left: 41px;
        }

        .tc-input:focus,
        .tc-textarea:focus,
        .tc-select:focus,
        .tc-search input:focus {
          border-color: #398ac2;
          box-shadow: 0 0 0 3px #398ac21a;
        }

        .tc-select {
          width: auto;
          min-width: 150px;
        }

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

        .tc-status.published {
          background: #e6f7ef;
          color: #168253;
        }

        .tc-status.draft {
          background: #fff5df;
          color: #a76a0b;
        }

        .tc-status.archived {
          background: #edf0f4;
          color: #66758a;
        }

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

        .tc-icon-btn:hover {
          background: #dcecf8;
          color: #1265a7;
        }

        .tc-empty {
          grid-column: 1/-1;
          padding: 60px 20px;
          text-align: center;
          background: white;
          border: 1px dashed #cbd9e7;
          border-radius: 17px;
          color: #8091a5;
        }

        .tc-empty svg {
          color: #7ca5c5;
          margin-bottom: 12px;
        }

        .tc-alert {
          padding: 12px 15px;
          border-radius: 11px;
          margin-bottom: 17px;
          font-size: 13px;
          display: flex;
          gap: 9px;
          align-items: center;
        }

        .tc-alert.error {
          color: #a52c3a;
          background: #fff0f1;
          border: 1px solid #f5d2d6;
        }

        .tc-alert.success {
          color: #16734d;
          background: #eaf8f1;
          border: 1px solid #ccebdc;
        }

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

        .tc-editor-header h2 {
          margin: 0;
          color: #163a5e;
          font-size: 20px;
        }

        .tc-editor-header p {
          margin: 5px 0 0;
          color: #8190a3;
          font-size: 12px;
        }

        .tc-editor-body {
          padding: 23px;
        }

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

        .tc-field {
          min-width: 0;
        }

        .tc-field.full {
          grid-column: 1/-1;
        }

        .tc-field label {
          display: block;
          font-size: 11px;
          font-weight: 800;
          color: #61768c;
          margin-bottom: 7px;
        }

        .tc-textarea {
          resize: vertical;
          min-height: 85px;
        }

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

        .tc-question-head strong {
          font-size: 13px;
          color: #254b6e;
        }

        .tc-question-head small {
          color: #8393a6;
          font-size: 11px;
        }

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
          flex-shrink: 0;
        }

        .tc-option-row .tc-input {
          flex: 1;
          min-width: 0;
        }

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

        .tc-footer-actions {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
        }

        .tc-leaderboard {
          width: min(650px,100%);
          margin: auto;
          background: white;
          border-radius: 18px;
          padding: 24px;
          box-shadow: 0 25px 80px #071a2d45;
        }

        .tc-leaderboard table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 15px;
        }

        .tc-leaderboard th,
        .tc-leaderboard td {
          text-align: left;
          padding: 12px 9px;
          border-bottom: 1px solid #edf1f5;
          font-size: 12px;
        }

        .tc-leaderboard th {
          color: #8190a3;
          font-size: 10px;
          text-transform: uppercase;
        }

        @media(max-width:1050px) {
          .tc-grid {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }

          .tc-stats {
            grid-template-columns: repeat(2,minmax(0,1fr));
          }
        }

        @media(max-width:650px) {
          .tc-page {
            padding: 17px 12px;
          }

          .tc-grid {
            grid-template-columns: 1fr;
          }

          .tc-stats {
            gap: 9px;
          }

          .tc-stat {
            padding: 13px;
          }

          .tc-stat strong {
            font-size: 19px;
          }

          .tc-heading h1 {
            font-size: 21px;
          }

          .tc-overlay {
            padding: 8px;
          }

          .tc-editor-body {
            padding: 12px;
          }

          .tc-section {
            padding: 14px;
          }

          .tc-form-grid {
            grid-template-columns: 1fr;
          }

          .tc-field.full {
            grid-column: auto;
          }

          .tc-pair-row {
            grid-template-columns: 1fr;
          }

          .tc-editor-header {
            padding: 16px;
          }

          .tc-footer {
            padding: 13px;
          }
        }
      `}</style>

      <div className="tc-container">
        {/* HEADER */}

        <div className="tc-top">
          <div className="tc-heading">
            <div className="tc-heading-icon">
              <Trophy size={25} />
            </div>

            <div>
              <h1>Challenge Games</h1>
              <p>
                Create interactive academic challenges for your students.
              </p>
            </div>
          </div>

          <button
            className="tc-primary"
            onClick={openNewChallenge}
          >
            <Plus size={17} />
            Create Challenge
          </button>
        </div>

        {/* NOTIFICATIONS */}

        {error && !showEditor && (
          <div className="tc-alert error">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        {success && (
          <div className="tc-alert success">
            <CheckCircle2 size={17} />
            {success}
          </div>
        )}

        {/* STATISTICS */}

        <div className="tc-stats">
          <div className="tc-stat">
            <div className="tc-stat-icon">
              <Layers3 size={20} />
            </div>

            <div>
              <strong>{challenges.length}</strong>
              <span>Total challenges</span>
            </div>
          </div>

          <div className="tc-stat">
            <div className="tc-stat-icon">
              <Send size={20} />
            </div>

            <div>
              <strong>
                {
                  challenges.filter(
                    (challenge) =>
                      challenge.status === "published"
                  ).length
                }
              </strong>
              <span>Published</span>
            </div>
          </div>

          <div className="tc-stat">
            <div className="tc-stat-icon">
              <Edit3 size={20} />
            </div>

            <div>
              <strong>
                {
                  challenges.filter(
                    (challenge) =>
                      challenge.status === "draft"
                  ).length
                }
              </strong>
              <span>Drafts</span>
            </div>
          </div>

          <div className="tc-stat">
            <div className="tc-stat-icon">
              <FileQuestion size={20} />
            </div>

            <div>
              <strong>
                {challenges.reduce(
                  (total, challenge) =>
                    total +
                    Number(
                      challenge.question_count ||
                      challenge.questions?.length ||
                      0
                    ),
                  0
                )}
              </strong>
              <span>Questions created</span>
            </div>
          </div>
        </div>

        {/* SEARCH AND FILTER */}

        <div className="tc-toolbar">
          <div className="tc-search">
            <Search size={17} />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search challenges or subjects..."
            />
          </div>

          <select
            className="tc-select"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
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
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {/* CHALLENGE LIST */}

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
                <p>
                  Create your first academic challenge game.
                </p>

                <button
                  className="tc-primary"
                  style={{ marginTop: 15 }}
                  onClick={openNewChallenge}
                >
                  <Plus size={16} />
                  Create Challenge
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
                      <h3>
                        {getOptionText(challenge.title)}
                      </h3>

                      <p>
                        {getOptionText(challenge.subject) ||
                          "No subject"}

                        {challenge.grade
                          ? ` • ${getOptionText(challenge.grade)}`
                          : ""}
                      </p>
                    </div>

                    <span
                      className={`tc-status ${statusClass(
                        challenge.status
                      )}`}
                    >
                      {challenge.status || "draft"}
                    </span>
                  </div>

                  {challenge.description && (
                    <p
                      style={{
                        marginTop: 13,
                        lineHeight: 1.6,
                      }}
                    >
                      {getOptionText(
                        challenge.description
                      )}
                    </p>
                  )}

                  <div className="tc-card-meta">
                    <span>
                      <FileQuestion size={14} />

                      {challenge.question_count ||
                        challenge.questions?.length ||
                        0}{" "}
                      questions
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
                      onClick={() =>
                        editChallenge(challenge)
                      }
                    >
                      <Edit3 size={16} />
                    </button>

                    <button
                      className="tc-icon-btn"
                      title="Leaderboard"
                      onClick={() =>
                        openLeaderboard(challenge)
                      }
                    >
                      <Trophy size={16} />
                    </button>

                    {challenge.status === "published" ? (
                      <button
                        className="tc-icon-btn"
                        title="Move to draft"
                        onClick={() =>
                          changeStatus(challenge, "draft")
                        }
                      >
                        <Eye size={16} />
                      </button>
                    ) : (
                      <button
                        className="tc-icon-btn"
                        title="Publish challenge"
                        onClick={() =>
                          changeStatus(
                            challenge,
                            "published"
                          )
                        }
                      >
                        <Send size={16} />
                      </button>
                    )}

                    <button
                      className="tc-icon-btn"
                      title="Delete challenge"
                      onClick={() =>
                        deleteChallenge(challenge)
                      }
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

      {/* =====================================================
          CHALLENGE EDITOR
      ===================================================== */}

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
              initial={{
                opacity: 0,
                y: 20,
                scale: 0.98,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: 15,
              }}
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              {/* EDITOR HEADER */}

              <div className="tc-editor-header">
                <div>
                  <h2>
                    {editingId
                      ? "Edit Challenge"
                      : "Create Challenge"}
                  </h2>

                  <p>
                    Build an interactive assessment for your students.
                  </p>
                </div>

                <button
                  className="tc-icon-btn"
                  onClick={closeEditor}
                >
                  <X size={19} />
                </button>
              </div>

              <div className="tc-editor-body">
                {error && (
                  <div className="tc-alert error">
                    <AlertCircle size={17} />
                    {error}
                  </div>
                )}

                {/* CHALLENGE INFORMATION */}

                <section className="tc-section">
                  <h3>
                    <BookOpen
                      size={17}
                      style={{
                        verticalAlign: "middle",
                      }}
                    />{" "}
                    Challenge information
                  </h3>

                  <div className="tc-form-grid">
                    <div className="tc-field full">
                      <label>Challenge title *</label>

                      <input
                        className="tc-input"
                        value={getOptionText(form.title)}
                        onChange={(event) =>
                          updateForm(
                            "title",
                            event.target.value
                          )
                        }
                        placeholder="e.g. Physics Heat Energy Challenge"
                      />
                    </div>

                    <div className="tc-field full">
                      <label>Description</label>

                      <textarea
                        className="tc-textarea"
                        value={getOptionText(
                          form.description
                        )}
                        onChange={(event) =>
                          updateForm(
                            "description",
                            event.target.value
                          )
                        }
                        placeholder="Describe what students will practise..."
                      />
                    </div>

                    <div className="tc-field">
                      <label>Subject *</label>

                      <input
                        className="tc-input"
                        value={getOptionText(form.subject)}
                        onChange={(event) =>
                          updateForm(
                            "subject",
                            event.target.value
                          )
                        }
                        placeholder="e.g. Mathematics"
                      />
                    </div>

                    <div className="tc-field">
                      <label>Class / Grade *</label>

                      <input
                        className="tc-input"
                        value={getOptionText(form.grade)}
                        onChange={(event) =>
                          updateForm(
                            "grade",
                            event.target.value
                          )
                        }
                        placeholder="e.g. SS2"
                      />
                    </div>

                    <div className="tc-field">
                      <label>Topic</label>

                      <input
                        className="tc-input"
                        value={getOptionText(form.topic)}
                        onChange={(event) =>
                          updateForm(
                            "topic",
                            event.target.value
                          )
                        }
                        placeholder="e.g. Thermal Expansion"
                      />
                    </div>

                    <div className="tc-field">
                      <label>Difficulty</label>

                      <select
                        className="tc-select"
                        style={{ width: "100%" }}
                        value={form.difficulty || "medium"}
                        onChange={(event) =>
                          updateForm(
                            "difficulty",
                            event.target.value
                          )
                        }
                      >
                        {DIFFICULTIES.map(
                          (difficulty) => (
                            <option
                              key={difficulty}
                              value={difficulty}
                            >
                              {difficulty
                                .charAt(0)
                                .toUpperCase() +
                                difficulty.slice(1)}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>
                </section>

                {/* QUESTIONS */}

                <section className="tc-section">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                    }}
                  >
                    <h3 style={{ margin: 0 }}>
                      Challenge questions
                    </h3>

                    <button
                      className="tc-primary"
                      onClick={addQuestion}
                    >
                      <Plus size={15} />
                      Add question
                    </button>
                  </div>

                  <div style={{ marginTop: 17 }}>
                    {form.questions.length === 0 ? (
                      <div
                        className="tc-empty"
                        style={{ padding: 30 }}
                      >
                        <FileQuestion size={30} />

                        <p>No questions added yet.</p>

                        <button
                          className="tc-secondary"
                          onClick={addQuestion}
                        >
                          <Plus size={15} />
                          Add your first question
                        </button>
                      </div>
                    ) : (
                      form.questions.map(
                        (rawQuestion, index) => {
                          const question =
                            normalizeQuestion(rawQuestion);

                          const expanded =
                            expandedQuestion === index;

                          return (
                            <div
                              className="tc-question"
                              key={index}
                            >
                              <div
                                className="tc-question-head"
                                onClick={() =>
                                  setExpandedQuestion(
                                    expanded ? null : index
                                  )
                                }
                              >
                                <div>
                                  <strong>
                                    Question {index + 1}
                                  </strong>

                                  <small
                                    style={{
                                      display: "block",
                                      marginTop: 4,
                                    }}
                                  >
                                    {getQuestionLabel(
                                      question.question_type
                                    )}{" "}
                                    • {question.marks || 0} marks
                                  </small>
                                </div>

                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 7,
                                  }}
                                >
                                  <button
                                    className="tc-icon-btn"
                                    title="Duplicate question"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      duplicateQuestion(index);
                                    }}
                                  >
                                    <Copy size={14} />
                                  </button>

                                  <button
                                    className="tc-icon-btn"
                                    title="Remove question"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      removeQuestion(index);
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </button>

                                  {expanded ? (
                                    <ChevronUp size={17} />
                                  ) : (
                                    <ChevronDown size={17} />
                                  )}
                                </div>
                              </div>

                              {expanded && (
                                <div className="tc-question-body">
                                  <div className="tc-form-grid">
                                    {/* QUESTION TYPE */}

                                    <div className="tc-field full">
                                      <label>
                                        Question type
                                      </label>

                                      <select
                                        className="tc-select"
                                        style={{ width: "100%" }}
                                        value={
                                          question.question_type
                                        }
                                        onChange={(event) => {
                                          updateQuestion(
                                            index,
                                            "question_type",
                                            event.target.value
                                          );

                                          updateQuestion(
                                            index,
                                            "correct_answer",
                                            ""
                                          );
                                        }}
                                      >
                                        {QUESTION_TYPES.map(
                                          (type) => (
                                            <option
                                              key={type.value}
                                              value={type.value}
                                            >
                                              {type.label}
                                            </option>
                                          )
                                        )}
                                      </select>
                                    </div>

                                    {/* QUESTION TEXT */}

                                    <div className="tc-field full">
                                      <label>
                                        Question text *
                                      </label>

                                      <textarea
                                        className="tc-textarea"
                                        value={getOptionText(
                                          question.question_text
                                        )}
                                        onChange={(event) =>
                                          updateQuestion(
                                            index,
                                            "question_text",
                                            event.target.value
                                          )
                                        }
                                        placeholder="Type your question here..."
                                      />
                                    </div>

                                    {/* DIFFICULTY */}

                                    <div className="tc-field">
                                      <label>
                                        Difficulty
                                      </label>

                                      <select
                                        className="tc-select"
                                        style={{ width: "100%" }}
                                        value={
                                          question.difficulty ||
                                          "medium"
                                        }
                                        onChange={(event) =>
                                          updateQuestion(
                                            index,
                                            "difficulty",
                                            event.target.value
                                          )
                                        }
                                      >
                                        {DIFFICULTIES.map(
                                          (difficulty) => (
                                            <option
                                              key={difficulty}
                                              value={difficulty}
                                            >
                                              {difficulty}
                                            </option>
                                          )
                                        )}
                                      </select>
                                    </div>

                                    {/* MARKS */}

                                    <div className="tc-field">
                                      <label>Marks</label>

                                      <input
                                        className="tc-input"
                                        type="number"
                                        min="0"
                                        value={
                                          Number(
                                            question.marks
                                          ) || 0
                                        }
                                        onChange={(event) =>
                                          updateQuestion(
                                            index,
                                            "marks",
                                            event.target.value
                                          )
                                        }
                                      />
                                    </div>

                                    {/* MULTIPLE CHOICE */}

                                    {question.question_type ===
                                      "multiple_choice" && (
                                      <div className="tc-field full">
                                        <label>
                                          Answer options — select the correct answer
                                        </label>

                                        {question.options.map(
                                          (
                                            rawOption,
                                            optionIndex
                                          ) => {
                                            const option =
                                              getOptionText(
                                                rawOption
                                              );

                                            const correctAnswer =
                                              getAnswerText(
                                                question.correct_answer,
                                                question.options
                                              );

                                            return (
                                              <div
                                                className="tc-option-row"
                                                key={optionIndex}
                                              >
                                                <input
                                                  type="radio"
                                                  name={`correct-${index}`}
                                                  checked={
                                                    correctAnswer ===
                                                      option &&
                                                    !!option
                                                  }
                                                  onChange={() =>
                                                    updateQuestion(
                                                      index,
                                                      "correct_answer",
                                                      option
                                                    )
                                                  }
                                                />

                                                <input
                                                  className="tc-input"
                                                  value={option}
                                                  placeholder={`Option ${String.fromCharCode(
                                                    65 + optionIndex
                                                  )}`}
                                                  onChange={(
                                                    event
                                                  ) =>
                                                    updateOption(
                                                      index,
                                                      optionIndex,
                                                      event.target.value
                                                    )
                                                  }
                                                />

                                                {question.options
                                                  .length > 2 && (
                                                  <button
                                                    className="tc-icon-btn"
                                                    type="button"
                                                    title="Remove option"
                                                    onClick={() =>
                                                      removeOption(
                                                        index,
                                                        optionIndex
                                                      )
                                                    }
                                                  >
                                                    <X size={14} />
                                                  </button>
                                                )}
                                              </div>
                                            );
                                          }
                                        )}

                                        {question.options.length <
                                          6 && (
                                          <button
                                            className="tc-secondary"
                                            onClick={() =>
                                              addOption(index)
                                            }
                                          >
                                            <Plus size={14} />
                                            Add option
                                          </button>
                                        )}
                                      </div>
                                    )}

                                    {/* TRUE / FALSE */}

                                    {question.question_type ===
                                      "true_false" && (
                                      <div className="tc-field full">
                                        <label>
                                          Correct answer
                                        </label>

                                        <select
                                          className="tc-select"
                                          style={{ width: "100%" }}
                                          value={getOptionText(
                                            question.correct_answer
                                          )}
                                          onChange={(event) =>
                                            updateQuestion(
                                              index,
                                              "correct_answer",
                                              event.target.value
                                            )
                                          }
                                        >
                                          <option value="">
                                            Choose answer
                                          </option>

                                          <option value="True">
                                            True
                                          </option>

                                          <option value="False">
                                            False
                                          </option>
                                        </select>
                                      </div>
                                    )}

                                    {/* FILL IN THE BLANK */}

                                    {question.question_type ===
                                      "fill_blank" && (
                                      <div className="tc-field full">
                                        <label>
                                          Accepted answer
                                        </label>

                                        <input
                                          className="tc-input"
                                          value={getOptionText(
                                            question.correct_answer
                                          )}
                                          onChange={(event) =>
                                            updateQuestion(
                                              index,
                                              "correct_answer",
                                              event.target.value
                                            )
                                          }
                                          placeholder="Enter the correct answer"
                                        />
                                      </div>
                                    )}

                                    {/* MATCHING */}

                                    {question.question_type ===
                                      "matching" && (
                                      <div className="tc-field full">
                                        <label>
                                          Matching pairs
                                        </label>

                                        {question.pairs.map(
                                          (
                                            rawPair,
                                            pairIndex
                                          ) => {
                                            const pair = {
                                              left: getOptionText(
                                                rawPair?.left
                                              ),
                                              right: getOptionText(
                                                rawPair?.right
                                              ),
                                            };

                                            return (
                                              <div
                                                className="tc-pair-row"
                                                key={pairIndex}
                                              >
                                                <input
                                                  className="tc-input"
                                                  value={pair.left}
                                                  placeholder="Left item"
                                                  onChange={(
                                                    event
                                                  ) =>
                                                    updatePair(
                                                      index,
                                                      pairIndex,
                                                      "left",
                                                      event.target.value
                                                    )
                                                  }
                                                />

                                                <input
                                                  className="tc-input"
                                                  value={pair.right}
                                                  placeholder="Matching item"
                                                  onChange={(
                                                    event
                                                  ) =>
                                                    updatePair(
                                                      index,
                                                      pairIndex,
                                                      "right",
                                                      event.target.value
                                                    )
                                                  }
                                                />

                                                {question.pairs
                                                  .length > 2 && (
                                                  <button
                                                    className="tc-icon-btn"
                                                    onClick={() =>
                                                      removePair(
                                                        index,
                                                        pairIndex
                                                      )
                                                    }
                                                  >
                                                    <Trash2 size={14} />
                                                  </button>
                                                )}
                                              </div>
                                            );
                                          }
                                        )}

                                        <button
                                          className="tc-secondary"
                                          onClick={() =>
                                            addPair(index)
                                          }
                                        >
                                          <Plus size={14} />
                                          Add pair
                                        </button>
                                      </div>
                                    )}

                                    {/* SHORT ANSWER AND ESSAY */}

                                    {(question.question_type ===
                                      "short_answer" ||
                                      question.question_type ===
                                        "essay") && (
                                      <div className="tc-field full">
                                        <label>
                                          {question.question_type ===
                                          "essay"
                                            ? "Suggested answer / marking guide"
                                            : "Accepted answer"}
                                        </label>

                                        <textarea
                                          className="tc-textarea"
                                          value={getOptionText(
                                            question.correct_answer
                                          )}
                                          onChange={(event) =>
                                            updateQuestion(
                                              index,
                                              "correct_answer",
                                              event.target.value
                                            )
                                          }
                                          placeholder={
                                            question.question_type ===
                                            "essay"
                                              ? "Enter the marking guide for the essay..."
                                              : "Enter the expected answer..."
                                          }
                                        />

                                        {question.question_type ===
                                          "essay" && (
                                          <small
                                            style={{
                                              color: "#8795a5",
                                            }}
                                          >
                                            Essay responses should be reviewed and graded by the tutor.
                                          </small>
                                        )}
                                      </div>
                                    )}

                                  {/* QUESTION IMAGE UPLOAD */}

<div className="tc-field full">
  <label>
    <ImageIcon
      size={13}
      style={{ verticalAlign: "middle" }}
    />{" "}
    Question image
  </label>

  <div
    style={{
      border: "1px dashed #b9ccdf",
      borderRadius: 13,
      padding: 15,
      background: "#f7faff",
    }}
  >
    {question.image_url ? (
      <div>
        <img
          src={getImageSource(question.image_url)}
          alt={`Question ${index + 1}`}
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          style={{
            display: "block",
            width: "100%",
            maxWidth: 380,
            maxHeight: 230,
            objectFit: "contain",
            borderRadius: 10,
            background: "#fff",
            border: "1px solid #e0e8f0",
            marginBottom: 12,
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9,
            flexWrap: "wrap",
          }}
        >
          <label
            className="tc-secondary"
            style={{
              cursor: uploadingImages[index] ? "not-allowed" : "pointer",
              opacity: uploadingImages[index] ? 0.6 : 1,
            }}
          >
            <RefreshCw size={14} />
            {uploadingImages[index] ? "Uploading..." : "Replace image"}

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={!!uploadingImages[index]}
              style={{ display: "none" }}
              onChange={(event) => {
                const file = event.target.files?.[0];

                if (file) {
                  uploadQuestionImage(index, file);
                }

                event.target.value = "";
              }}
            />
          </label>

          <button
            type="button"
            className="tc-danger"
            disabled={!!uploadingImages[index]}
            onClick={() =>
              updateQuestion(index, "image_url", "")
            }
          >
            <Trash2 size={14} />
            Remove image
          </button>
        </div>
      </div>
    ) : (
      <label
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          minHeight: 130,
          cursor: uploadingImages[index] ? "not-allowed" : "pointer",
          textAlign: "center",
          color: "#54718e",
        }}
      >
        {uploadingImages[index] ? (
          <LoaderCircle
            size={28}
            className="tc-image-spinner"
          />
        ) : (
          <ImageIcon size={30} color="#398ac2" />
        )}

        <strong style={{ fontSize: 13 }}>
          {uploadingImages[index]
            ? "Uploading your image..."
            : "Click to select an image"}
        </strong>

        <span style={{ fontSize: 11, color: "#8999aa" }}>
          JPG, PNG, WEBP or GIF · Maximum 8 MB
        </span>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          disabled={!!uploadingImages[index]}
          style={{ display: "none" }}
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) {
              uploadQuestionImage(index, file);
            }

            event.target.value = "";
          }}
        />
      </label>
    )}
  </div>
</div>
                                    {/* AUDIO URL */}

                                    <div className="tc-field">
                                      <label>
                                        <Music
                                          size={13}
                                          style={{
                                            verticalAlign: "middle",
                                          }}
                                        />{" "}
                                        Audio URL
                                      </label>

                                      <input
                                        className="tc-input"
                                        value={getOptionText(
                                          question.audio_url
                                        )}
                                        onChange={(event) =>
                                          updateQuestion(
                                            index,
                                            "audio_url",
                                            event.target.value
                                          )
                                        }
                                        placeholder="https://..."
                                      />
                                    </div>

                                    {/* EXPLANATION */}

                                    <div className="tc-field full">
                                      <label>
                                        Explanation / correction
                                      </label>

                                      <textarea
                                        className="tc-textarea"
                                        value={getOptionText(
                                          question.explanation
                                        )}
                                        onChange={(event) =>
                                          updateQuestion(
                                            index,
                                            "explanation",
                                            event.target.value
                                          )
                                        }
                                        placeholder="Explain why the answer is correct..."
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        }
                      )
                    )}
                  </div>
                </section>

                {/* CHALLENGE SETTINGS */}

                <section className="tc-section">
                  <button
                    className="tc-secondary"
                    style={{
                      width: "100%",
                      justifyContent: "space-between",
                    }}
                    onClick={() =>
                      setShowSettings(!showSettings)
                    }
                  >
                    <span>
                      <Settings2
                        size={16}
                        style={{
                          verticalAlign: "middle",
                        }}
                      />{" "}
                      Challenge settings
                    </span>

                    {showSettings ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </button>

                  {showSettings && (
                    <div
                      className="tc-form-grid"
                      style={{ marginTop: 17 }}
                    >
                      <div className="tc-field">
                        <label>
                          Time limit (minutes)
                        </label>

                        <input
                          className="tc-input"
                          type="number"
                          min="1"
                          value={
                            Number(form.duration_minutes) || 15
                          }
                          onChange={(event) =>
                            updateForm(
                              "duration_minutes",
                              event.target.value
                            )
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
                            checked={
                              !!form.shuffle_questions
                            }
                            onChange={(event) =>
                              updateForm(
                                "shuffle_questions",
                                event.target.checked
                              )
                            }
                          />{" "}
                          Shuffle questions
                        </label>

                        <label style={{ marginTop: 12 }}>
                          <input
                            type="checkbox"
                            checked={
                              !!form.shuffle_options
                            }
                            onChange={(event) =>
                              updateForm(
                                "shuffle_options",
                                event.target.checked
                              )
                            }
                          />{" "}
                          Shuffle answer options
                        </label>

                        <label style={{ marginTop: 12 }}>
                          <input
                            type="checkbox"
                            checked={!!form.allow_retake}
                            onChange={(event) =>
                              updateForm(
                                "allow_retake",
                                event.target.checked
                              )
                            }
                          />{" "}
                          Allow students to retake the challenge
                        </label>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              {/* EDITOR FOOTER */}

              <div className="tc-footer">
                <div
                  style={{
                    color: "#71859a",
                    fontSize: 12,
                  }}
                >
                  {form.questions.length} questions •{" "}
                  {questionMarks} marks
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
                    {saving ? (
                      <LoaderCircle size={15} />
                    ) : (
                      <Save size={15} />
                    )}

                    Save Draft
                  </button>

                  <button
                    className="tc-primary"
                    onClick={() =>
                      saveChallenge("published")
                    }
                    disabled={saving}
                  >
                    {saving ? (
                      <LoaderCircle size={15} />
                    ) : (
                      <Send size={15} />
                    )}

                    Publish
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================
          LEADERBOARD
      ===================================================== */}

      <AnimatePresence>
        {leaderboardChallenge && (
          <motion.div
            className="tc-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() =>
              setLeaderboardChallenge(null)
            }
          >
            <motion.div
              className="tc-leaderboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              onClick={(event) =>
                event.stopPropagation()
              }
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div>
                  <h2
                    style={{
                      margin: 0,
                      color: "#173b60",
                      fontSize: 19,
                    }}
                  >
                    <Trophy
                      size={19}
                      style={{
                        verticalAlign: "middle",
                      }}
                    />{" "}
                    Leaderboard
                  </h2>

                  <p
                    style={{
                      margin: "5px 0 0",
                      color: "#8291a3",
                      fontSize: 12,
                    }}
                  >
                    {getOptionText(
                      leaderboardChallenge.title
                    )}
                  </p>
                </div>

                <button
                  className="tc-icon-btn"
                  onClick={() =>
                    setLeaderboardChallenge(null)
                  }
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
                <div
                  className="tc-empty"
                  style={{ marginTop: 18 }}
                >
                  <BarChart3 size={28} />
                  <p>
                    No student attempts are available yet.
                  </p>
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
                    {leaderboard.map(
                      (student, index) => (
                        <tr
                          key={
                            student.id ||
                            student.attempt_id ||
                            index
                          }
                        >
                          <td>{index + 1}</td>

                          <td>
                            {getOptionText(
                              student.student_name ||
                              student.full_name ||
                              student.name
                            ) || "Student"}
                          </td>

                          <td>
                            {student.score ??
                              student.marks_obtained ??
                              0}

                            {student.total_marks
                              ? ` / ${student.total_marks}`
                              : ""}
                          </td>

                          <td>
                            {getOptionText(
                              student.status
                            ) || "Submitted"}
                          </td>
                        </tr>
                      )
                    )}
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
