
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
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  History,
  Loader2,
  LockKeyhole,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Target,
  Trophy,
  X,
  AlertCircle,
  CircleHelp,
} from "lucide-react";

/* =========================================================
   CONFIGURATION
========================================================= */

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000";

const API_ROOT = `${API_BASE.replace(/\/$/, "")}/api/academy`;

const getStoredValue = (keys) => {
  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value) return value;
    } catch {
      // Ignore unavailable localStorage.
    }
  }

  return "";
};

const getAuthToken = () => {
  const directToken = getStoredValue([
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
    "scholiqen_auth_token",
  ]);

  if (directToken) return directToken;

  const user = getStoredUser();

  return (
    user?.token ||
    user?.accessToken ||
    user?.access_token ||
    ""
  );
};

const getStoredUser = () => {
  const raw = getStoredValue([
    "scholiqen_academy_user",
    "scholiqen_user",
    "academy_student",
    "student",
    "user",
  ]);

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const getAuthHeaders = () => {
  const token = getAuthToken();

  return {
    "Content-Type": "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
          "x-student-token": token,
          "x-academy-token": token,
        }
      : {}),
  };
};

const readResponse = async (response) => {
  const contentType = response.headers.get("content-type") || "";

  let data;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();

    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok || data?.success === false) {
    const error = new Error(
      data?.message ||
        data?.error ||
        `Request failed (${response.status}).`
    );

    error.status = response.status;
    error.code = data?.code;

    throw error;
  }

  return data;
};

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  return readResponse(response);
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (seconds) => {
  const safeSeconds = Math.max(0, Number(seconds) || 0);

  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(
      minutes
    ).padStart(2, "0")}:${String(remainingSeconds).padStart(
      2,
      "0"
    )}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
};

const normalizeText = (value) =>
  String(value ?? "").trim().toLowerCase();

const getQuestionType = (question) => {
  const type = normalizeText(
    question?.type || question?.questionType || "objective"
  );

  if (
    ["mcq", "multiple_choice", "multiple-choice"].includes(type)
  ) {
    return "objective";
  }

  if (["truefalse", "true-false"].includes(type)) {
    return "true_false";
  }

  return type;
};

const getOptions = (question) => {
  const options = question?.options;

  if (!Array.isArray(options)) return [];

  return options.map((option, index) => {
    if (typeof option === "string") {
      return {
        value: String.fromCharCode(65 + index),
        label: option,
      };
    }

    return {
      value: String(
        option?.value ??
          option?.key ??
          String.fromCharCode(65 + index)
      ),
      label: String(
        option?.label ??
          option?.text ??
          option?.value ??
          ""
      ),
    };
  });
};

const getQuestionId = (question, index) =>
  String(question?.id ?? question?._id ?? index);

const getAttemptAnswers = (attempt) => {
  const answers = attempt?.answers;

  if (!answers || typeof answers !== "object") return {};

  return answers;
};

const getErrorMessage = (error) => {
  if (error?.code === "CHALLENGE_ALREADY_COMPLETED") {
    return "You have already completed this challenge. Check your results or challenge history.";
  }

  if (error?.code === "CHALLENGE_EXPIRED") {
    return "This challenge has expired. Your attempt can no longer be continued.";
  }

  if (error?.status === 401 || error?.status === 403) {
    return (
      error?.message ||
      "Your student session could not be verified. Please sign in again."
    );
  }

  return error?.message || "Something went wrong. Please try again.";
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentChallenges() {
  const [challenges, setChallenges] = useState([]);
  const [student, setStudent] = useState(null);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [activeView, setActiveView] = useState("challenges");
  const [selectedChallenge, setSelectedChallenge] = useState(null);

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [activeChallenge, setActiveChallenge] = useState(null);

  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);

  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  const [result, setResult] = useState(null);
  const [resultDetails, setResultDetails] = useState(null);

  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const saveTimerRef = useRef(null);
  const submitLockRef = useRef(false);
  const latestAnswersRef = useRef({});
  const activeAttemptRef = useRef(null);
  const expiryHandledRef = useRef(false);

  const questions = useMemo(
    () =>
      Array.isArray(activeChallenge?.questions)
        ? activeChallenge.questions
        : [],
    [activeChallenge]
  );

  const answeredCount = useMemo(() => {
    return questions.filter((question, index) => {
      const id = getQuestionId(question, index);
      const answer = answers[id];

      if (answer === undefined || answer === null) return false;

      if (typeof answer === "string") {
        return answer.trim().length > 0;
      }

      if (Array.isArray(answer)) return answer.length > 0;

      if (typeof answer === "object") {
        return Object.values(answer).some(
          (value) => String(value ?? "").trim() !== ""
        );
      }

      return true;
    }).length;
  }, [questions, answers]);

  const unansweredCount = Math.max(
    0,
    questions.length - answeredCount
  );

  const progress = questions.length
    ? Math.round((answeredCount / questions.length) * 100)
    : 0;

  /* =========================================================
     LOAD CHALLENGES
  ========================================================= */

  const loadChallenges = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/student/challenges");

      setChallenges(
        Array.isArray(data?.challenges) ? data.challenges : []
      );

      setStudent(data?.student || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const data = await apiRequest(
        "/student/challenge-results"
      );

      setHistory(
        Array.isArray(data?.results) ? data.results : []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  useEffect(() => {
    if (activeView === "history") {
      loadHistory();
    }
  }, [activeView, loadHistory]);

  /* =========================================================
     LOAD CHALLENGE DETAILS
  ========================================================= */

  const openChallenge = async (challenge) => {
    setError("");
    setNotice("");
    setActionLoading(true);

    try {
      const data = await apiRequest(
        `/student/challenges/${encodeURIComponent(challenge.id)}`
      );

      setSelectedChallenge(data?.challenge || challenge);
      setActiveView("details");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  /* =========================================================
     SAVE ANSWERS
  ========================================================= */

  const saveAnswers = useCallback(
    async (attemptId, answerData, silent = false) => {
      if (!attemptId) return;

      if (!silent) setSaving(true);

      try {
        await apiRequest(
          `/student/challenge-attempts/${encodeURIComponent(
            attemptId
          )}/answers`,
          {
            method: "PUT",
            body: JSON.stringify({
              answers: answerData,
            }),
          }
        );

        setLastSaved(new Date());

        if (!silent) {
          setNotice("Your answers have been saved.");
        }
      } catch (err) {
        if (!silent) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!silent) setSaving(false);
      }
    },
    []
  );

  /* =========================================================
     START OR RESUME CHALLENGE
  ========================================================= */

  const startChallenge = async () => {
    if (!selectedChallenge?.id) return;

    setActionLoading(true);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest(
        `/student/challenges/${encodeURIComponent(
          selectedChallenge.id
        )}/start`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );

      const challenge = data?.challenge;
      const attempt = data?.attempt;

      if (!challenge || !attempt?.id) {
        throw new Error(
          "The server did not return a valid challenge attempt."
        );
      }

      const restoredAnswers = getAttemptAnswers(attempt);

      setActiveChallenge(challenge);
      setActiveAttempt(attempt);
      activeAttemptRef.current = attempt;

      setAnswers(restoredAnswers);
      latestAnswersRef.current = restoredAnswers;

      setCurrentQuestion(0);
      setResult(null);
      setResultDetails(null);

      expiryHandledRef.current = false;

      const expiresAt = new Date(attempt.expiresAt).getTime();

      const seconds = Number.isNaN(expiresAt)
        ? Number(challenge.durationMinutes || 0) * 60
        : Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));

      setRemainingSeconds(seconds);
      setActiveView("attempt");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  /* =========================================================
     UPDATE ANSWER
  ========================================================= */

  const updateAnswer = (questionId, value) => {
    setAnswers((previous) => {
      const updated = {
        ...previous,
        [questionId]: value,
      };

      latestAnswersRef.current = updated;

      return updated;
    });
  };

  /* =========================================================
     AUTO-SAVE
  ========================================================= */

  useEffect(() => {
    if (
      activeView !== "attempt" ||
      !activeAttempt?.id
    ) {
      return undefined;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      saveAnswers(
        activeAttempt.id,
        latestAnswersRef.current,
        true
      );
    }, 800);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [answers, activeAttempt, activeView, saveAnswers]);

  /* =========================================================
     COUNTDOWN TIMER
  ========================================================= */

  useEffect(() => {
    if (
      activeView !== "attempt" ||
      !activeAttempt?.expiresAt
    ) {
      return undefined;
    }

    const updateTimer = () => {
      const expiry = new Date(
        activeAttempt.expiresAt
      ).getTime();

      const seconds = Math.max(
        0,
        Math.floor((expiry - Date.now()) / 1000)
      );

      setRemainingSeconds(seconds);
    };

    updateTimer();

    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [activeView, activeAttempt]);

  /* =========================================================
     SUBMIT CHALLENGE
  ========================================================= */

  const submitChallenge = useCallback(
    async (automatic = false) => {
      const attemptId = activeAttemptRef.current?.id;

      if (!attemptId || submitLockRef.current) return;

      submitLockRef.current = true;
      setActionLoading(true);
      setError("");
      setNotice("");

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      try {
        const data = await apiRequest(
          `/student/challenge-attempts/${encodeURIComponent(
            attemptId
          )}/submit`,
          {
            method: "POST",
            body: JSON.stringify({
              answers: latestAnswersRef.current,
            }),
          }
        );

        const submittedResult = data?.result;

        setResult(submittedResult || null);
        setActiveView("result");
        setShowSubmitConfirm(false);

        if (submittedResult?.attemptId) {
          try {
            const detailData = await apiRequest(
              `/student/challenge-attempts/${encodeURIComponent(
                submittedResult.attemptId
              )}/result`
            );

            setResultDetails(detailData?.result || null);
          } catch {
            // Summary result is still available.
          }
        }

        if (automatic) {
          setNotice(
            "Your challenge time has ended. Your answers have been submitted."
          );
        }

        await loadChallenges();
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setActionLoading(false);
        submitLockRef.current = false;
      }
    },
    [loadChallenges]
  );

  /* =========================================================
     AUTOMATIC SUBMISSION WHEN TIME EXPIRES
  ========================================================= */

  useEffect(() => {
    if (
      activeView !== "attempt" ||
      remainingSeconds > 0 ||
      !activeAttempt?.id ||
      expiryHandledRef.current
    ) {
      return;
    }

    expiryHandledRef.current = true;
    submitChallenge(true);
  }, [
    activeView,
    remainingSeconds,
    activeAttempt,
    submitChallenge,
  ]);

  /* =========================================================
     OPEN PREVIOUS RESULT
  ========================================================= */

  const openPreviousResult = async (attemptId) => {
    setActionLoading(true);
    setError("");

    try {
      const data = await apiRequest(
        `/student/challenge-attempts/${encodeURIComponent(
          attemptId
        )}/result`
      );

      setResultDetails(data?.result || null);
      setResult(data?.result || null);
      setActiveView("result");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  /* =========================================================
     EXIT ATTEMPT
  ========================================================= */

  const returnToChallenges = async () => {
    if (activeAttempt?.id && activeView === "attempt") {
      await saveAnswers(
        activeAttempt.id,
        latestAnswersRef.current,
        true
      );
    }

    setActiveAttempt(null);
    activeAttemptRef.current = null;
    setActiveChallenge(null);
    setSelectedChallenge(null);
    setAnswers({});
    setResult(null);
    setResultDetails(null);
    setActiveView("challenges");

    await loadChallenges();
  };

  /* =========================================================
     RESULT DATA
  ========================================================= */

  const displayedResult = resultDetails || result;

  const percentage = Number(
    displayedResult?.percentage ??
      displayedResult?.score ??
      0
  );

  const scorePercentage = Math.max(
    0,
    Math.min(100, percentage)
  );

  const isPassed = scorePercentage >= 50;

  /* =========================================================
     QUESTION RENDERER
  ========================================================= */

  const renderQuestion = (question, index) => {
    const questionId = getQuestionId(question, index);
    const type = getQuestionType(question);
    const currentAnswer = answers[questionId] ?? "";

    const options = getOptions(question);

    const questionText =
      question?.question ||
      question?.text ||
      question?.title ||
      "Question";

    const isObjective = [
      "objective",
      "multiple_choice",
      "mcq",
    ].includes(type);

    const isTrueFalse = type === "true_false";

    const isTextAnswer = [
      "fill_blank",
      "short_answer",
      "essay",
    ].includes(type);

    const isMatching = type === "matching";

    return (
      <motion.div
        key={questionId}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="sc-question-card"
      >
        <div className="sc-question-top">
          <span className="sc-question-number">
            QUESTION {index + 1}
          </span>

          <span className="sc-question-marks">
            {question?.marks ?? 1}{" "}
            {Number(question?.marks ?? 1) === 1
              ? "mark"
              : "marks"}
          </span>
        </div>

        <h2 className="sc-question-text">
          {questionText}
        </h2>

        {question?.image && (
          <div className="sc-question-image">
            <img
              src={question.image}
              alt="Question illustration"
            />
          </div>
        )}

        {isObjective && (
          <div className="sc-options">
            {options.map((option, optionIndex) => {
              const selected =
                String(currentAnswer) === String(option.value);

              return (
                <button
                  type="button"
                  key={`${questionId}-${optionIndex}`}
                  className={`sc-option ${
                    selected ? "selected" : ""
                  }`}
                  onClick={() =>
                    updateAnswer(questionId, option.value)
                  }
                >
                  <span className="sc-option-letter">
                    {String.fromCharCode(65 + optionIndex)}
                  </span>

                  <span className="sc-option-label">
                    {option.label}
                  </span>

                  {selected && (
                    <CheckCircle2 size={19} />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {isTrueFalse && (
          <div className="sc-options sc-true-false">
            {["True", "False"].map((option) => {
              const selected =
                normalizeText(currentAnswer) ===
                normalizeText(option);

              return (
                <button
                  type="button"
                  key={option}
                  className={`sc-option ${
                    selected ? "selected" : ""
                  }`}
                  onClick={() =>
                    updateAnswer(questionId, option)
                  }
                >
                  <span className="sc-option-label">
                    {option}
                  </span>

                  {selected && <CheckCircle2 size={19} />}
                </button>
              );
            })}
          </div>
        )}

        {isTextAnswer && (
          <textarea
            className="sc-answer-textarea"
            value={String(currentAnswer)}
            onChange={(event) =>
              updateAnswer(questionId, event.target.value)
            }
            placeholder={
              type === "essay"
                ? "Write your answer here..."
                : "Type your answer here..."
            }
            rows={type === "essay" ? 7 : 3}
          />
        )}

        {isMatching && (
          <div className="sc-matching">
            {(question?.matching_items || []).map(
              (item, itemIndex) => {
                const itemId = String(
                  item?.id ?? item?.value ?? itemIndex
                );

                const matchingChoices =
                  question?.matching_choices || [];

                return (
                  <div
                    className="sc-match-row"
                    key={itemId}
                  >
                    <span>
                      {item?.label ??
                        item?.text ??
                        item?.value ??
                        `Item ${itemIndex + 1}`}
                    </span>

                    <select
                      value={
                        typeof currentAnswer === "object"
                          ? currentAnswer?.[itemId] ?? ""
                          : ""
                      }
                      onChange={(event) => {
                        const next = {
                          ...(typeof currentAnswer === "object"
                            ? currentAnswer
                            : {}),
                          [itemId]: event.target.value,
                        };

                        updateAnswer(questionId, next);
                      }}
                    >
                      <option value="">Select a match</option>

                      {matchingChoices.map(
                        (choice, choiceIndex) => (
                          <option
                            key={choiceIndex}
                            value={String(
                              choice?.value ??
                                choice?.id ??
                                choiceIndex
                            )}
                          >
                            {choice?.label ??
                              choice?.text ??
                              choice?.value ??
                              `Choice ${choiceIndex + 1}`}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                );
              }
            )}
          </div>
        )}

        {!isObjective &&
          !isTrueFalse &&
          !isTextAnswer &&
          !isMatching && (
            <textarea
              className="sc-answer-textarea"
              value={String(currentAnswer)}
              onChange={(event) =>
                updateAnswer(questionId, event.target.value)
              }
              placeholder="Write your answer here..."
              rows={5}
            />
          )}
      </motion.div>
    );
  };

  /* =========================================================
     LOADING SCREEN
  ========================================================= */

  if (loading) {
    return (
      <div className="sc-page">
        <div className="sc-loading">
          <Loader2 className="sc-spin" size={34} />
          <p>Loading your challenges...</p>
        </div>

        <ChallengeStyles />
      </div>
    );
  }

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <div className="sc-page">
      <div className="sc-container">
        {/* HEADER */}

        <header className="sc-header">
          <div>
            <div className="sc-eyebrow">
              SCHOLIQEN ACADEMY
            </div>

            <h1>
              {activeView === "attempt"
                ? activeChallenge?.title || "Challenge"
                : activeView === "result"
                ? "Challenge Result"
                : activeView === "details"
                ? "Challenge Details"
                : activeView === "history"
                ? "Challenge History"
                : "Challenges"}
            </h1>

            <p>
              {activeView === "attempt"
                ? "Answer each question carefully before your time runs out."
                : activeView === "result"
                ? "Review your performance and challenge score."
                : activeView === "history"
                ? "Review your previous challenge attempts."
                : "Test your knowledge and track your progress."}
            </p>
          </div>

          {activeView !== "attempt" && (
            <div className="sc-header-icon">
              <Trophy size={27} />
            </div>
          )}
        </header>

        {/* NOTIFICATIONS */}

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="sc-alert sc-alert-error"
            >
              <AlertCircle size={19} />
              <span>{error}</span>

              <button
                type="button"
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                <X size={17} />
              </button>
            </motion.div>
          )}

          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="sc-alert sc-alert-success"
            >
              <CheckCircle2 size={19} />
              <span>{notice}</span>

              <button
                type="button"
                onClick={() => setNotice("")}
                aria-label="Dismiss notice"
              >
                <X size={17} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* NAVIGATION */}

        {[
          "challenges",
          "history",
        ].includes(activeView) && (
          <div className="sc-tabs">
            <button
              type="button"
              className={
                activeView === "challenges" ? "active" : ""
              }
              onClick={() => {
                setActiveView("challenges");
                setError("");
              }}
            >
              <Target size={17} />
              Available Challenges
            </button>

            <button
              type="button"
              className={
                activeView === "history" ? "active" : ""
              }
              onClick={() => {
                setActiveView("history");
                setError("");
              }}
            >
              <History size={17} />
              My Results
            </button>
          </div>
        )}

        {/* =====================================================
            AVAILABLE CHALLENGES
        ===================================================== */}

        {activeView === "challenges" && (
          <>
            <section className="sc-welcome">
              <div>
                <span className="sc-welcome-label">
                  YOUR LEARNING JOURNEY
                </span>

                <h2>
                  Ready for a challenge
                  {student?.name
                    ? `, ${String(student.name).split(" ")[0]}`
                    : ""}
                  ?
                </h2>

                <p>
                  Explore challenges assigned to your class and
                  registered subjects.
                </p>
              </div>

              <div className="sc-welcome-icon">
                <Award size={40} />
              </div>
            </section>

            <div className="sc-section-heading">
              <div>
                <h2>Available Challenges</h2>
                <p>
                  {challenges.length}{" "}
                  {challenges.length === 1
                    ? "challenge"
                    : "challenges"}{" "}
                  available
                </p>
              </div>

              <button
                type="button"
                className="sc-refresh-button"
                onClick={loadChallenges}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {challenges.length === 0 ? (
              <div className="sc-empty">
                <div className="sc-empty-icon">
                  <BookOpen size={34} />
                </div>

                <h3>No challenges available yet</h3>

                <p>
                  Published challenges for your registered class
                  and subjects will appear here.
                </p>
              </div>
            ) : (
              <div className="sc-challenge-grid">
                {challenges.map((challenge) => {
                  const completed =
                    challenge?.latestAttempt?.status ===
                    "submitted";

                  const inProgress =
                    challenge?.latestAttempt?.status ===
                    "in_progress";

                  return (
                    <motion.article
                      key={challenge.id}
                      whileHover={{ y: -4 }}
                      className="sc-challenge-card"
                    >
                      <div className="sc-card-top">
                        <div className="sc-card-icon">
                          <FileText size={23} />
                        </div>

                        <span
                          className={`sc-difficulty ${normalizeText(
                            challenge.difficulty
                          )}`}
                        >
                          {challenge.difficulty || "Standard"}
                        </span>
                      </div>

                      <div className="sc-card-content">
                        <span className="sc-subject">
                          {challenge.subject || "General"}
                        </span>

                        <h3>{challenge.title}</h3>

                        <p>
                          {challenge.description ||
                            challenge.instructions ||
                            "Complete this challenge to test your knowledge."}
                        </p>

                        <div className="sc-card-meta">
                          <span>
                            <Clock3 size={15} />
                            {challenge.durationMinutes || 0} min
                          </span>

                          <span>
                            <CircleHelp size={15} />
                            {challenge.totalQuestions || 0} questions
                          </span>

                          <span>
                            <Award size={15} />
                            {challenge.totalMarks || 0} marks
                          </span>
                        </div>
                      </div>

                      <div className="sc-card-footer">
                        <span
                          className={`sc-attempt-status ${
                            completed
                              ? "completed"
                              : inProgress
                              ? "progress"
                              : ""
                          }`}
                        >
                          {completed
                            ? "Completed"
                            : inProgress
                            ? "In progress"
                            : "Not started"}
                        </span>

                        <button
                          type="button"
                          onClick={() => openChallenge(challenge)}
                          disabled={actionLoading}
                        >
                          {inProgress
                            ? "Continue"
                            : completed
                            ? "View"
                            : "Open Challenge"}

                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* =====================================================
            CHALLENGE DETAILS
        ===================================================== */}

        {activeView === "details" && selectedChallenge && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="sc-details"
          >
            <button
              type="button"
              className="sc-back-button"
              onClick={() => setActiveView("challenges")}
            >
              <ArrowLeft size={17} />
              Back to challenges
            </button>

            <div className="sc-details-card">
              <div className="sc-details-icon">
                <Target size={34} />
              </div>

              <span className="sc-subject">
                {selectedChallenge.subject || "General"}
              </span>

              <h2>{selectedChallenge.title}</h2>

              <p className="sc-details-description">
                {selectedChallenge.description ||
                  "Complete this challenge to test your understanding."}
              </p>

              {selectedChallenge.instructions && (
                <div className="sc-instructions">
                  <h3>
                    <FileText size={18} />
                    Instructions
                  </h3>

                  <p>{selectedChallenge.instructions}</p>
                </div>
              )}

              <div className="sc-details-stats">
                <div>
                  <Clock3 size={22} />
                  <strong>
                    {selectedChallenge.durationMinutes || 0}
                  </strong>
                  <span>Minutes</span>
                </div>

                <div>
                  <CircleHelp size={22} />
                  <strong>
                    {selectedChallenge.totalQuestions || 0}
                  </strong>
                  <span>Questions</span>
                </div>

                <div>
                  <Award size={22} />
                  <strong>
                    {selectedChallenge.totalMarks || 0}
                  </strong>
                  <span>Total marks</span>
                </div>
              </div>

              <div className="sc-rules">
                <h3>Before you begin</h3>

                <ul>
                  <li>
                    Your timer starts when you begin the challenge.
                  </li>

                  <li>
                    Your answers are automatically saved as you work.
                  </li>

                  <li>
                    You can leave and resume an unfinished attempt.
                  </li>

                  <li>
                    Your answers will be submitted automatically
                    when the timer reaches zero.
                  </li>

                  <li>
                    Make sure you submit before leaving the challenge.
                  </li>
                </ul>
              </div>

              <button
                type="button"
                className="sc-primary-button sc-start-button"
                onClick={startChallenge}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <Loader2 className="sc-spin" size={19} />
                ) : (
                  <Play size={19} />
                )}

                {selectedChallenge?.latestAttempt?.status ===
                "in_progress"
                  ? "Resume Challenge"
                  : selectedChallenge?.latestAttempt?.status ===
                    "submitted"
                  ? "Start Again"
                  : "Start Challenge"}
              </button>

              {selectedChallenge?.latestAttempt?.status ===
                "submitted" &&
                selectedChallenge?.allowRetake === false && (
                  <p className="sc-retake-note">
                    This challenge does not allow another attempt.
                    You can view your previous result in My Results.
                  </p>
                )}
            </div>
          </motion.section>
        )}

        {/* =====================================================
            ACTIVE CHALLENGE
        ===================================================== */}

        {activeView === "attempt" && activeChallenge && (
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="sc-attempt"
          >
            <div className="sc-attempt-toolbar">
              <div>
                <span className="sc-attempt-subject">
                  {activeChallenge.subject}
                </span>

                <h2>{activeChallenge.title}</h2>
              </div>

              <div
                className={`sc-timer ${
                  remainingSeconds <= 60 ? "danger" : ""
                }`}
              >
                <Clock3 size={20} />

                <div>
                  <small>TIME REMAINING</small>
                  <strong>
                    {formatTime(remainingSeconds)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="sc-progress-panel">
              <div className="sc-progress-info">
                <span>
                  Question {Math.min(
                    currentQuestion + 1,
                    questions.length
                  )}{" "}
                  of {questions.length}
                </span>

                <span>
                  {answeredCount} answered · {unansweredCount} remaining
                </span>
              </div>

              <div className="sc-progress-track">
                <div
                  className="sc-progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {questions.length === 0 ? (
              <div className="sc-empty">
                <AlertCircle size={32} />

                <h3>No questions were returned</h3>

                <p>
                  The challenge could not be started because the
                  server did not return any questions.
                </p>

                <button
                  type="button"
                  className="sc-primary-button"
                  onClick={returnToChallenges}
                >
                  Return to challenges
                </button>
              </div>
            ) : (
              <>
                {renderQuestion(
                  questions[currentQuestion],
                  currentQuestion
                )}

                <div className="sc-question-navigation">
                  <button
                    type="button"
                    className="sc-secondary-button"
                    disabled={currentQuestion === 0}
                    onClick={() =>
                      setCurrentQuestion((value) =>
                        Math.max(0, value - 1)
                      )
                    }
                  >
                    <ChevronLeft size={18} />
                    Previous
                  </button>

                  {currentQuestion < questions.length - 1 ? (
                    <button
                      type="button"
                      className="sc-primary-button"
                      onClick={() =>
                        setCurrentQuestion((value) =>
                          Math.min(
                            questions.length - 1,
                            value + 1
                          )
                        )
                      }
                    >
                      Next Question
                      <ChevronRight size={18} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sc-primary-button"
                      onClick={() =>
                        setShowSubmitConfirm(true)
                      }
                    >
                      Review and Submit
                      <Send size={17} />
                    </button>
                  )}
                </div>

                <div className="sc-question-palette">
                  <div className="sc-palette-heading">
                    <strong>Question Navigator</strong>

                    <span>
                      {saving
                        ? "Saving..."
                        : lastSaved
                        ? "Answers saved"
                        : "Auto-save enabled"}
                    </span>
                  </div>

                  <div className="sc-palette-grid">
                    {questions.map((question, index) => {
                      const id = getQuestionId(question, index);
                      const answer = answers[id];

                      const hasAnswer =
                        answer !== undefined &&
                        answer !== null &&
                        (typeof answer !== "string" ||
                          answer.trim() !== "");

                      return (
                        <button
                          type="button"
                          key={id}
                          className={[
                            index === currentQuestion
                              ? "current"
                              : "",
                            hasAnswer ? "answered" : "",
                          ].join(" ")}
                          onClick={() =>
                            setCurrentQuestion(index)
                          }
                        >
                          {index + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sc-submit-bottom">
                  <div>
                    <ShieldCheck size={19} />

                    <span>
                      Your progress is saved automatically.
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowSubmitConfirm(true)
                    }
                  >
                    Submit Challenge
                    <Send size={16} />
                  </button>
                </div>
              </>
            )}
          </motion.section>
        )}

        {/* =====================================================
            SUBMISSION CONFIRMATION
        ===================================================== */}

        <AnimatePresence>
          {showSubmitConfirm && (
            <div className="sc-modal-overlay">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="sc-confirm-modal"
              >
                <button
                  type="button"
                  className="sc-modal-close"
                  onClick={() =>
                    setShowSubmitConfirm(false)
                  }
                >
                  <X size={20} />
                </button>

                <div className="sc-modal-icon">
                  <Send size={25} />
                </div>

                <h2>Submit your challenge?</h2>

                <p>
                  You have answered {answeredCount} out of{" "}
                  {questions.length} questions.
                </p>

                {unansweredCount > 0 && (
                  <div className="sc-unanswered-warning">
                    <AlertCircle size={18} />

                    {unansweredCount} question
                    {unansweredCount === 1 ? "" : "s"} still
                    unanswered.
                  </div>
                )}

                <p className="sc-confirm-note">
                  Once submitted, you cannot change your answers
                  for this attempt.
                </p>

                <div className="sc-modal-actions">
                  <button
                    type="button"
                    className="sc-secondary-button"
                    onClick={() =>
                      setShowSubmitConfirm(false)
                    }
                    disabled={actionLoading}
                  >
                    Continue answering
                  </button>

                  <button
                    type="button"
                    className="sc-primary-button"
                    onClick={() => submitChallenge(false)}
                    disabled={actionLoading}
                  >
                    {actionLoading ? (
                      <Loader2
                        size={18}
                        className="sc-spin"
                      />
                    ) : (
                      <Send size={17} />
                    )}

                    Confirm Submit
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* =====================================================
            RESULT VIEW
        ===================================================== */}

        {activeView === "result" && displayedResult && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="sc-result"
          >
            <div className="sc-result-hero">
              <div className="sc-result-icon">
                {isPassed ? (
                  <Trophy size={38} />
                ) : (
                  <Target size={38} />
                )}
              </div>

              <span className="sc-result-label">
                CHALLENGE COMPLETED
              </span>

              <h2>
                {isPassed
                  ? "Well done!"
                  : "Challenge submitted"}
              </h2>

              <p>
                Your answers have been submitted and your result
                is ready.
              </p>

              <div className="sc-score">
                <strong>
                  {scorePercentage.toFixed(1)}%
                </strong>

                <span>Overall Score</span>
              </div>
            </div>

            <div className="sc-result-stats">
              <div>
                <CheckCircle2 size={22} />
                <strong>
                  {displayedResult.correctAnswers ?? 0}
                </strong>
                <span>Correct</span>
              </div>

              <div>
                <X size={22} />
                <strong>
                  {displayedResult.incorrectAnswers ?? 0}
                </strong>
                <span>Incorrect</span>
              </div>

              <div>
                <CircleHelp size={22} />
                <strong>
                  {displayedResult.unanswered ?? 0}
                </strong>
                <span>Unanswered</span>
              </div>

              <div>
                <Award size={22} />
                <strong>
                  {displayedResult.obtainedMarks ?? 0}/
                  {displayedResult.totalMarks ?? 0}
                </strong>
                <span>Marks</span>
              </div>
            </div>

            {Number(displayedResult.manualReview || 0) > 0 && (
              <div className="sc-review-notice">
                <AlertCircle size={19} />

                <span>
                  Some written answers require manual review.
                  Your result may be updated after your tutor
                  reviews them.
                </span>
              </div>
            )}

            {Array.isArray(resultDetails?.questions) &&
              resultDetails.questions.length > 0 && (
                <div className="sc-result-review">
                  <h3>Answer Review</h3>

                  {resultDetails.questions.map(
                    (question, index) => (
                      <div
                        className="sc-review-question"
                        key={question.id || index}
                      >
                        <div className="sc-review-question-heading">
                          <strong>
                            Question {index + 1}
                          </strong>

                          <span
                            className={
                              question.correct
                                ? "correct"
                                : question.manualReview
                                ? "pending"
                                : "incorrect"
                            }
                          >
                            {question.manualReview
                              ? "Awaiting review"
                              : question.correct
                              ? "Correct"
                              : "Incorrect"}
                          </span>
                        </div>

                        <p>
                          {question.question ||
                            question.text}
                        </p>

                        <div className="sc-review-answer">
                          <span>Your answer</span>
                          <strong>
                            {typeof question.submittedAnswer ===
                            "object"
                              ? JSON.stringify(
                                  question.submittedAnswer
                                )
                              : question.submittedAnswer ||
                                "No answer"}
                          </strong>
                        </div>

                        {question.correctAnswer !== undefined &&
                          question.correctAnswer !== null && (
                            <div className="sc-review-answer">
                              <span>Correct answer</span>
                              <strong>
                                {String(question.correctAnswer)}
                              </strong>
                            </div>
                          )}

                        {question.explanation && (
                          <div className="sc-explanation">
                            <strong>Explanation</strong>
                            <p>{question.explanation}</p>
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              )}

            <div className="sc-result-actions">
              <button
                type="button"
                className="sc-secondary-button"
                onClick={() => {
                  setActiveView("history");
                  setResult(null);
                  setResultDetails(null);
                }}
              >
                <History size={17} />
                View History
              </button>

              <button
                type="button"
                className="sc-primary-button"
                onClick={returnToChallenges}
              >
                Back to Challenges
                <ArrowRight size={17} />
              </button>
            </div>
          </motion.section>
        )}

        {/* =====================================================
            HISTORY
        ===================================================== */}

        {activeView === "history" && (
          <section className="sc-history">
            <div className="sc-section-heading">
              <div>
                <h2>Previous Attempts</h2>
                <p>
                  Your submitted challenge results.
                </p>
              </div>

              <button
                type="button"
                className="sc-refresh-button"
                onClick={loadHistory}
              >
                <RefreshCw size={16} />
                Refresh
              </button>
            </div>

            {historyLoading ? (
              <div className="sc-loading">
                <Loader2 className="sc-spin" size={30} />
                <p>Loading your results...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="sc-empty">
                <div className="sc-empty-icon">
                  <History size={34} />
                </div>

                <h3>No previous results</h3>

                <p>
                  Your completed challenge attempts will appear
                  here.
                </p>

                <button
                  type="button"
                  className="sc-primary-button"
                  onClick={() => setActiveView("challenges")}
                >
                  Explore Challenges
                </button>
              </div>
            ) : (
              <div className="sc-history-list">
                {history.map((item) => {
                  const score = Number(
                    item.percentage ?? item.score ?? 0
                  );

                  return (
                    <article
                      className="sc-history-card"
                      key={item.attemptId}
                    >
                      <div className="sc-history-icon">
                        <Award size={22} />
                      </div>

                      <div className="sc-history-main">
                        <h3>{item.title}</h3>

                        <p>
                          {item.subject || "General"} ·{" "}
                          {formatDate(
                            item.submittedAt || item.startedAt
                          )}
                        </p>

                        <div className="sc-history-meta">
                          <span>
                            {item.correctAnswers ?? 0} correct
                          </span>

                          <span>
                            {item.totalQuestions ?? 0} questions
                          </span>

                          <span>
                            {item.obtainedMarks ?? 0}/
                            {item.totalMarks ?? 0} marks
                          </span>
                        </div>
                      </div>

                      <div className="sc-history-score">
                        <strong>
                          {score.toFixed(1)}%
                        </strong>

                        <span>
                          {item.status || "Submitted"}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="sc-history-view"
                        onClick={() =>
                          openPreviousResult(item.attemptId)
                        }
                        disabled={actionLoading}
                        aria-label="View challenge result"
                      >
                        <ArrowRight size={19} />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      <ChallengeStyles />
    </div>
  );
}

/* =========================================================
   PAGE STYLES
========================================================= */

function ChallengeStyles() {
  return (
    <style>{`
      .sc-page {
        min-height: 100%;
        width: 100%;
        padding: 28px;
        background: #edf3f9;
        color: #172b45;
        font-family: inherit;
        box-sizing: border-box;
      }

      .sc-page *,
      .sc-page *::before,
      .sc-page *::after {
        box-sizing: border-box;
      }

      .sc-container {
        width: 100%;
        max-width: 1250px;
        margin: 0 auto;
      }

      .sc-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 26px;
      }

      .sc-eyebrow {
        color: #2874b9;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 1.8px;
        margin-bottom: 9px;
      }

      .sc-header h1 {
        margin: 0;
        color: #102d4d;
        font-size: clamp(25px, 3vw, 34px);
        font-weight: 850;
        letter-spacing: -1px;
      }

      .sc-header p {
        color: #718198;
        font-size: 14px;
        margin: 9px 0 0;
      }

      .sc-header-icon {
        width: 58px;
        height: 58px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        border-radius: 18px;
        color: #2679bd;
        background: #dcecfb;
      }

      .sc-tabs {
        display: flex;
        gap: 8px;
        padding: 6px;
        width: fit-content;
        max-width: 100%;
        overflow-x: auto;
        border: 1px solid #dce6f0;
        background: #f8fbfe;
        border-radius: 13px;
        margin-bottom: 24px;
      }

      .sc-tabs button {
        display: flex;
        align-items: center;
        gap: 8px;
        border: 0;
        border-radius: 9px;
        background: transparent;
        color: #687b91;
        padding: 11px 16px;
        font-size: 13px;
        font-weight: 750;
        white-space: nowrap;
        cursor: pointer;
      }

      .sc-tabs button.active {
        color: white;
        background: #174c7c;
        box-shadow: 0 4px 10px rgba(23, 76, 124, .16);
      }

      .sc-welcome {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        padding: 28px 30px;
        border-radius: 19px;
        background: linear-gradient(120deg, #123b63, #1b659b);
        color: white;
        margin-bottom: 30px;
        overflow: hidden;
      }

      .sc-welcome-label {
        font-size: 10px;
        font-weight: 850;
        letter-spacing: 1.5px;
        color: #a9d9ff;
      }

      .sc-welcome h2 {
        font-size: clamp(21px, 3vw, 27px);
        margin: 9px 0;
        letter-spacing: -.5px;
      }

      .sc-welcome p {
        color: #d0e5f6;
        font-size: 13px;
        margin: 0;
        line-height: 1.6;
      }

      .sc-welcome-icon {
        width: 70px;
        height: 70px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        border-radius: 20px;
        background: rgba(255,255,255,.12);
        color: #d5edff;
      }

      .sc-section-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 15px;
        margin-bottom: 17px;
      }

      .sc-section-heading h2 {
        color: #173b5e;
        font-size: 19px;
        margin: 0;
        font-weight: 850;
      }

      .sc-section-heading p {
        margin: 5px 0 0;
        font-size: 12px;
        color: #8291a3;
      }

      .sc-refresh-button {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 9px 12px;
        color: #28689c;
        background: #f8fbff;
        border: 1px solid #d6e3ef;
        border-radius: 9px;
        font-weight: 750;
        font-size: 12px;
        cursor: pointer;
      }

      .sc-challenge-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 17px;
      }

      .sc-challenge-card {
        min-width: 0;
        display: flex;
        flex-direction: column;
        padding: 19px;
        background: #fff;
        border: 1px solid #e0e8f0;
        border-radius: 15px;
        box-shadow: 0 5px 20px rgba(25, 57, 89, .035);
        transition: box-shadow .2s ease, border-color .2s ease;
      }

      .sc-challenge-card:hover {
        border-color: #b9d4eb;
        box-shadow: 0 12px 27px rgba(25, 57, 89, .08);
      }

      .sc-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 17px;
      }

      .sc-card-icon {
        width: 43px;
        height: 43px;
        display: grid;
        place-items: center;
        border-radius: 12px;
        color: #2878b5;
        background: #eaf4fc;
      }

      .sc-difficulty {
        padding: 6px 9px;
        border-radius: 20px;
        font-size: 10px;
        font-weight: 800;
        text-transform: capitalize;
        color: #52708a;
        background: #edf3f8;
      }

      .sc-difficulty.easy {
        color: #24784f;
        background: #e5f6ec;
      }

      .sc-difficulty.medium {
        color: #9a6819;
        background: #fff3db;
      }

      .sc-difficulty.hard {
        color: #a13d46;
        background: #fcebed;
      }

      .sc-card-content {
        flex: 1;
      }

      .sc-subject {
        display: inline-block;
        color: #2777b4;
        font-size: 11px;
        font-weight: 850;
        margin-bottom: 7px;
      }

      .sc-card-content h3 {
        margin: 0;
        color: #193b5c;
        font-size: 17px;
        line-height: 1.35;
        font-weight: 850;
      }

      .sc-card-content > p {
        min-height: 40px;
        margin: 9px 0 17px;
        color: #78899b;
        font-size: 12px;
        line-height: 1.65;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .sc-card-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 10px 13px;
        padding-bottom: 16px;
      }

      .sc-card-meta span {
        display: flex;
        align-items: center;
        gap: 5px;
        color: #74869a;
        font-size: 10px;
        font-weight: 700;
      }

      .sc-card-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-top: 13px;
        border-top: 1px solid #edf1f5;
      }

      .sc-attempt-status {
        font-size: 10px;
        color: #8493a3;
        font-weight: 800;
      }

      .sc-attempt-status.completed {
        color: #258153;
      }

      .sc-attempt-status.progress {
        color: #b47b20;
      }

      .sc-card-footer button {
        display: flex;
        align-items: center;
        gap: 6px;
        border: 0;
        color: #2475b3;
        background: transparent;
        font-size: 11px;
        font-weight: 850;
        cursor: pointer;
        white-space: nowrap;
      }

      .sc-empty {
        padding: 55px 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        background: #fff;
        border: 1px solid #e1e9f1;
        border-radius: 16px;
      }

      .sc-empty-icon {
        width: 64px;
        height: 64px;
        display: grid;
        place-items: center;
        border-radius: 18px;
        background: #eaf4fc;
        color: #347fb9;
        margin-bottom: 15px;
      }

      .sc-empty h3 {
        color: #1a3b5c;
        margin: 0 0 8px;
        font-size: 17px;
      }

      .sc-empty p {
        max-width: 390px;
        color: #7b8b9d;
        font-size: 13px;
        line-height: 1.7;
        margin: 0 0 18px;
      }

      .sc-details {
        max-width: 850px;
        margin: 0 auto;
      }

      .sc-back-button {
        display: flex;
        align-items: center;
        gap: 8px;
        border: 0;
        background: transparent;
        color: #52738e;
        font-weight: 750;
        font-size: 13px;
        padding: 8px 0;
        margin-bottom: 15px;
        cursor: pointer;
      }

      .sc-details-card {
        background: white;
        border: 1px solid #e0e8f0;
        border-radius: 18px;
        padding: clamp(22px, 4vw, 36px);
        box-shadow: 0 8px 25px rgba(25, 57, 89, .04);
      }

      .sc-details-icon {
        width: 58px;
        height: 58px;
        display: grid;
        place-items: center;
        color: #287bb9;
        background: #eaf4fc;
        border-radius: 16px;
        margin-bottom: 19px;
      }

      .sc-details-card h2 {
        margin: 0;
        color: #153a5d;
        font-size: clamp(23px, 4vw, 30px);
        font-weight: 850;
      }

      .sc-details-description {
        color: #74869a;
        font-size: 14px;
        line-height: 1.7;
        margin: 12px 0 23px;
      }

      .sc-instructions {
        padding: 17px;
        border-radius: 12px;
        background: #f3f7fb;
        margin-bottom: 22px;
      }

      .sc-instructions h3,
      .sc-rules h3 {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #244e72;
        font-size: 14px;
        margin: 0 0 9px;
      }

      .sc-instructions p {
        color: #687f95;
        font-size: 13px;
        line-height: 1.7;
        margin: 0;
        white-space: pre-wrap;
      }

      .sc-details-stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
        padding: 19px 0;
        border-top: 1px solid #eaf0f5;
        border-bottom: 1px solid #eaf0f5;
      }

      .sc-details-stats > div {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        color: #3d80b5;
      }

      .sc-details-stats strong {
        color: #183d60;
        font-size: 21px;
        font-weight: 850;
      }

      .sc-details-stats span {
        color: #8492a1;
        font-size: 11px;
        font-weight: 700;
      }

      .sc-rules {
        margin: 23px 0;
      }

      .sc-rules ul {
        padding-left: 20px;
        margin: 10px 0 0;
        color: #718398;
        font-size: 12px;
        line-height: 2;
      }

      .sc-primary-button,
      .sc-secondary-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 43px;
        border-radius: 10px;
        padding: 11px 17px;
        font-size: 12px;
        font-weight: 850;
        cursor: pointer;
        transition: .2s ease;
      }

      .sc-primary-button {
        color: #fff;
        background: #17649d;
        border: 1px solid #17649d;
      }

      .sc-primary-button:hover {
        background: #104e7e;
        border-color: #104e7e;
      }

      .sc-secondary-button {
        color: #315d7f;
        background: #fff;
        border: 1px solid #d7e2ec;
      }

      .sc-secondary-button:hover {
        background: #f2f7fb;
      }

      .sc-primary-button:disabled,
      .sc-secondary-button:disabled {
        opacity: .55;
        cursor: not-allowed;
      }

      .sc-start-button {
        width: 100%;
        min-height: 49px;
        font-size: 13px;
      }

      .sc-retake-note {
        color: #a06b26;
        font-size: 12px;
        line-height: 1.6;
        text-align: center;
      }

      .sc-attempt {
        max-width: 950px;
        margin: 0 auto;
      }

      .sc-attempt-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 18px;
        padding: 19px 21px;
        background: white;
        border: 1px solid #dfe8f0;
        border-radius: 14px;
        margin-bottom: 15px;
      }

      .sc-attempt-subject {
        color: #2678b5;
        font-size: 10px;
        font-weight: 850;
        text-transform: uppercase;
      }

      .sc-attempt-toolbar h2 {
        color: #183c5d;
        font-size: 18px;
        margin: 5px 0 0;
      }

      .sc-timer {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
        color: #2477b4;
        background: #edf6fd;
        border-radius: 11px;
      }

      .sc-timer div {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .sc-timer small {
        font-size: 8px;
        font-weight: 850;
        letter-spacing: .7px;
      }

      .sc-timer strong {
        font-size: 19px;
        font-variant-numeric: tabular-nums;
      }

      .sc-timer.danger {
        color: #b33d49;
        background: #fff0f1;
        animation: sc-pulse 1s infinite alternate;
      }

      .sc-progress-panel {
        padding: 15px 18px;
        border-radius: 12px;
        background: white;
        border: 1px solid #e0e8f0;
        margin-bottom: 16px;
      }

      .sc-progress-info {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        color: #6d8297;
        font-size: 11px;
        font-weight: 750;
        margin-bottom: 10px;
      }

      .sc-progress-track {
        width: 100%;
        height: 7px;
        overflow: hidden;
        background: #e9f0f6;
        border-radius: 10px;
      }

      .sc-progress-fill {
        height: 100%;
        background: #2680bc;
        border-radius: inherit;
        transition: width .2s ease;
      }

      .sc-question-card {
        padding: clamp(20px, 4vw, 30px);
        background: white;
        border: 1px solid #dfe8f0;
        border-radius: 15px;
      }

      .sc-question-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 18px;
      }

      .sc-question-number {
        color: #277ab6;
        font-size: 10px;
        font-weight: 900;
        letter-spacing: 1px;
      }

      .sc-question-marks {
        color: #8191a1;
        font-size: 11px;
        font-weight: 750;
      }

      .sc-question-text {
        color: #183b5d;
        font-size: clamp(17px, 2.5vw, 21px);
        line-height: 1.55;
        margin: 0 0 23px;
        font-weight: 800;
        white-space: pre-wrap;
      }

      .sc-question-image {
        margin-bottom: 20px;
      }

      .sc-question-image img {
        display: block;
        max-width: 100%;
        max-height: 330px;
        object-fit: contain;
        border-radius: 10px;
      }

      .sc-options {
        display: grid;
        gap: 10px;
      }

      .sc-option {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        min-height: 53px;
        padding: 12px 14px;
        text-align: left;
        color: #425d76;
        background: #f8fafc;
        border: 1px solid #e2eaf1;
        border-radius: 10px;
        cursor: pointer;
        transition: .15s ease;
      }

      .sc-option:hover {
        border-color: #9fc6e3;
        background: #f0f7fc;
      }

      .sc-option.selected {
        color: #155e96;
        border-color: #4c99cd;
        background: #edf7ff;
      }

      .sc-option-letter {
        width: 29px;
        height: 29px;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        border-radius: 8px;
        color: #58738a;
        background: #eaf0f5;
        font-size: 11px;
        font-weight: 850;
      }

      .sc-option.selected .sc-option-letter {
        color: white;
        background: #267bb7;
      }

      .sc-option-label {
        flex: 1;
        font-size: 13px;
        line-height: 1.5;
        font-weight: 650;
      }

      .sc-true-false {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .sc-answer-textarea {
        width: 100%;
        resize: vertical;
        min-height: 90px;
        padding: 14px;
        color: #25445f;
        background: #fbfcfe;
        border: 1px solid #dce6ef;
        border-radius: 10px;
        outline: none;
        font: inherit;
        font-size: 13px;
        line-height: 1.6;
      }

      .sc-answer-textarea:focus,
      .sc-match-row select:focus {
        border-color: #4d9bd0;
        box-shadow: 0 0 0 3px rgba(77,155,208,.1);
      }

      .sc-matching {
        display: grid;
        gap: 12px;
      }

      .sc-match-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(150px, .8fr);
        align-items: center;
        gap: 15px;
        padding: 12px;
        background: #f8fafc;
        border: 1px solid #e3ebf2;
        border-radius: 10px;
        color: #385773;
        font-size: 12px;
        font-weight: 700;
      }

      .sc-match-row select {
        width: 100%;
        min-width: 0;
        padding: 10px;
        color: #31536e;
        background: white;
        border: 1px solid #dce5ed;
        border-radius: 8px;
        outline: none;
      }

      .sc-question-navigation {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        margin: 15px 0;
      }

      .sc-question-palette {
        padding: 17px;
        background: white;
        border: 1px solid #dfe8f0;
        border-radius: 13px;
      }

      .sc-palette-heading {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 13px;
      }

      .sc-palette-heading strong {
        color: #345671;
        font-size: 12px;
      }

      .sc-palette-heading span {
        color: #7e90a2;
        font-size: 10px;
        font-weight: 700;
      }

      .sc-palette-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .sc-palette-grid button {
        width: 35px;
        height: 35px;
        border: 1px solid #dce5ed;
        border-radius: 8px;
        background: #f8fafc;
        color: #75899b;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
      }

      .sc-palette-grid button.answered {
        color: #24764f;
        border-color: #a7d7bc;
        background: #e9f7ef;
      }

      .sc-palette-grid button.current {
        color: white;
        border-color: #17699f;
        background: #17699f;
      }

      .sc-submit-bottom {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 15px;
        padding: 16px 0 0;
      }

      .sc-submit-bottom > div {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #71869a;
        font-size: 11px;
      }

      .sc-submit-bottom > div svg {
        color: #3281b5;
      }

      .sc-submit-bottom > button {
        display: flex;
        align-items: center;
        gap: 8px;
        border: 0;
        border-radius: 9px;
        background: #17649d;
        color: white;
        padding: 12px 15px;
        font-size: 11px;
        font-weight: 850;
        cursor: pointer;
      }

      .sc-modal-overlay {
        position: fixed;
        z-index: 1000;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(10, 27, 44, .58);
        backdrop-filter: blur(4px);
      }

      .sc-confirm-modal {
        position: relative;
        width: 100%;
        max-width: 460px;
        padding: 30px;
        border-radius: 17px;
        background: white;
        box-shadow: 0 20px 60px rgba(0,0,0,.2);
      }

      .sc-modal-close {
        position: absolute;
        top: 14px;
        right: 14px;
        width: 34px;
        height: 34px;
        display: grid;
        place-items: center;
        border: 0;
        border-radius: 8px;
        background: #f0f4f7;
        color: #61778a;
        cursor: pointer;
      }

      .sc-modal-icon {
        width: 48px;
        height: 48px;
        display: grid;
        place-items: center;
        color: #287bb6;
        background: #eaf4fc;
        border-radius: 13px;
        margin-bottom: 16px;
      }

      .sc-confirm-modal h2 {
        color: #183c5d;
        font-size: 21px;
        margin: 0 0 9px;
      }

      .sc-confirm-modal p {
        color: #72869a;
        font-size: 13px;
        line-height: 1.6;
      }

      .sc-unanswered-warning {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 11px;
        color: #98641e;
        background: #fff6e6;
        border-radius: 9px;
        font-size: 11px;
        font-weight: 750;
      }

      .sc-confirm-note {
        font-size: 11px !important;
      }

      .sc-modal-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 9px;
        margin-top: 22px;
      }

      .sc-result {
        max-width: 900px;
        margin: 0 auto;
      }

      .sc-result-hero {
        padding: 31px 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        border-radius: 17px;
        background: linear-gradient(135deg, #123e66, #1c6598);
        color: white;
      }

      .sc-result-icon {
        width: 68px;
        height: 68px;
        display: grid;
        place-items: center;
        border-radius: 20px;
        color: #d5edff;
        background: rgba(255,255,255,.13);
        margin-bottom: 14px;
      }

      .sc-result-label {
        color: #b8def8;
        font-size: 10px;
        font-weight: 900;
        letter-spacing: 1.5px;
      }

      .sc-result-hero h2 {
        font-size: 25px;
        margin: 8px 0;
      }

      .sc-result-hero > p {
        color: #d0e5f6;
        font-size: 12px;
        margin: 0;
      }

      .sc-score {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        margin-top: 22px;
      }

      .sc-score strong {
        font-size: 46px;
        font-weight: 900;
        letter-spacing: -2px;
      }

      .sc-score span {
        color: #c4e0f5;
        font-size: 11px;
        font-weight: 750;
      }

      .sc-result-stats {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 12px;
        margin: 16px 0;
      }

      .sc-result-stats > div {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 7px;
        padding: 18px 8px;
        border: 1px solid #e0e8f0;
        background: white;
        border-radius: 12px;
        color: #2c7eb6;
      }

      .sc-result-stats strong {
        color: #1b405f;
        font-size: 20px;
      }

      .sc-result-stats span {
        color: #8392a2;
        font-size: 10px;
        font-weight: 750;
      }

      .sc-review-notice {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 14px;
        color: #90631e;
        background: #fff6e7;
        border: 1px solid #f2e3c6;
        border-radius: 10px;
        font-size: 12px;
        line-height: 1.6;
        margin-bottom: 15px;
      }

      .sc-review-question {
        padding: 17px;
        background: white;
        border: 1px solid #e0e8f0;
        border-radius: 11px;
        margin-top: 10px;
      }

      .sc-result-review h3 {
        color: #1b405f;
        font-size: 17px;
      }

      .sc-review-question-heading {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        color: #355c7b;
        font-size: 11px;
      }

      .sc-review-question-heading span.correct {
        color: #268052;
      }

      .sc-review-question-heading span.incorrect {
        color: #b4474d;
      }

      .sc-review-question-heading span.pending {
        color: #a47728;
      }

      .sc-review-question > p {
        color: #244966;
        font-size: 13px;
        line-height: 1.6;
      }

      .sc-review-answer {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        padding: 9px 0;
        border-top: 1px solid #edf1f5;
        font-size: 11px;
      }

      .sc-review-answer span {
        color: #8291a0;
      }

      .sc-review-answer strong {
        color: #365772;
        text-align: right;
        overflow-wrap: anywhere;
      }

      .sc-explanation {
        padding: 12px;
        background: #f1f7fb;
        border-radius: 8px;
        color: #4e718e;
        font-size: 11px;
        line-height: 1.6;
      }

      .sc-explanation p {
        margin: 5px 0 0;
      }

      .sc-result-actions {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 20px;
      }

      .sc-history-list {
        display: grid;
        gap: 10px;
      }

      .sc-history-card {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 16px;
        background: white;
        border: 1px solid #e0e8f0;
        border-radius: 12px;
      }

      .sc-history-icon {
        width: 43px;
        height: 43px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        color: #287bb6;
        background: #eaf4fc;
        border-radius: 11px;
      }

      .sc-history-main {
        flex: 1;
        min-width: 0;
      }

      .sc-history-main h3 {
        color: #214665;
        font-size: 14px;
        margin: 0 0 5px;
      }

      .sc-history-main p {
        color: #8594a3;
        font-size: 11px;
        margin: 0 0 8px;
      }

      .sc-history-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 13px;
      }

      .sc-history-meta span {
        color: #71879a;
        font-size: 10px;
        font-weight: 700;
      }

      .sc-history-score {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
        flex-shrink: 0;
      }

      .sc-history-score strong {
        color: #2075ad;
        font-size: 19px;
      }

      .sc-history-score span {
        color: #8795a3;
        font-size: 9px;
        text-transform: capitalize;
      }

      .sc-history-view {
        width: 35px;
        height: 35px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        border: 0;
        border-radius: 9px;
        color: #347cad;
        background: #edf5fb;
        cursor: pointer;
      }

      .sc-alert {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        margin-bottom: 15px;
        font-size: 12px;
        line-height: 1.5;
      }

      .sc-alert span {
        flex: 1;
      }

      .sc-alert button {
        display: grid;
        place-items: center;
        border: 0;
        background: transparent;
        cursor: pointer;
      }

      .sc-alert-error {
        color: #a13f48;
        background: #fff0f1;
        border: 1px solid #f4d8db;
      }

      .sc-alert-success {
        color: #26764f;
        background: #eaf8ef;
        border: 1px solid #d4eddd;
      }

      .sc-loading {
        display: flex;
        min-height: 220px;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        color: #63819b;
        font-size: 13px;
      }

      .sc-spin {
        animation: sc-spin 1s linear infinite;
      }

      @keyframes sc-spin {
        to { transform: rotate(360deg); }
      }

      @keyframes sc-pulse {
        from { opacity: 1; }
        to { opacity: .65; }
      }

      @media (max-width: 1000px) {
        .sc-challenge-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (max-width: 650px) {
        .sc-page {
          padding: 16px 12px;
        }

        .sc-header {
          margin-bottom: 20px;
        }

        .sc-welcome {
          padding: 22px 18px;
        }

        .sc-welcome-icon {
          width: 50px;
          height: 50px;
        }

        .sc-challenge-grid {
          grid-template-columns: 1fr;
        }

        .sc-details-stats {
          gap: 5px;
        }

        .sc-attempt-toolbar {
          align-items: flex-start;
          flex-direction: column;
        }

        .sc-timer {
          width: 100%;
        }

        .sc-progress-info {
          align-items: flex-start;
          flex-direction: column;
        }

        .sc-question-navigation {
          flex-wrap: wrap;
        }

        .sc-question-navigation button {
          flex: 1;
        }

        .sc-submit-bottom {
          align-items: stretch;
          flex-direction: column;
        }

        .sc-submit-bottom > button {
          justify-content: center;
        }

        .sc-result-stats {
          grid-template-columns: repeat(2, 1fr);
        }

        .sc-history-card {
          flex-wrap: wrap;
        }

        .sc-history-main {
          flex-basis: calc(100% - 60px);
        }

        .sc-history-score {
          margin-left: 55px;
          align-items: flex-start;
        }

        .sc-match-row {
          grid-template-columns: 1fr;
          gap: 9px;
        }

        .sc-modal-actions {
          flex-direction: column-reverse;
        }

        .sc-modal-actions button {
          width: 100%;
        }

        .sc-result-actions button {
          flex: 1;
        }
      }
    `}</style>
  );
}
