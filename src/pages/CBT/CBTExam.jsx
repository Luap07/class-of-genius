
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  Flag,
  Maximize,
  Minimize,
  RotateCcw,
  Target,
  Trophy,
  X,
  XCircle,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";

/* ============================================================
   CONFIGURATION
============================================================ */

const QUESTIONS_PER_SUBJECT = 40;
const EXAM_DURATION_MINUTES = 120;

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

/* ============================================================
   HELPERS
============================================================ */

const normalize = (value) =>
  String(value ?? "")
    .replace(/\u00a0/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

const shuffleArray = (items) => {
  const array = [...items];

  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }

  return array;
};

const getQuestionText = (question) =>
  question?.question ??
  question?.question_text ??
  question?.text ??
  "";

const getCorrectAnswerValue = (question) =>
  String(
    question?.answer ??
      question?.correct_answer ??
      question?.correctAnswer ??
      ""
  ).trim();

const getComprehensionId = (question) =>
  String(
    question?.passage_id ??
      question?.comprehension_id ??
      question?.comprehensionId ??
      ""
  ).trim();

const getComprehensionName = (question) =>
  String(
    question?.passage_title ??
      question?.comprehension_title ??
      question?.comprehensionTitle ??
      ""
  ).trim();

const getPassageValue = (question) =>
  String(
    question?.passage ??
      question?.passage_text ??
      question?.comprehension ??
      ""
  ).trim();

const isComprehensionQuestion = (question) =>
  Boolean(
    getComprehensionId(question) ||
      getComprehensionName(question) ||
      getPassageValue(question)
  );

const getQuestionOptions = (question) => {
  if (!question) return [];

  let options = question.options;

  if (typeof options === "string") {
    try {
      options = JSON.parse(options);
    } catch {
      options = null;
    }
  }

  if (Array.isArray(options)) {
    return options
      .map((option, index) => ({
        key:
          option && typeof option === "object"
            ? option.key ??
              option.letter ??
              String.fromCharCode(65 + index)
            : String.fromCharCode(65 + index),
        text:
          option && typeof option === "object"
            ? option.text ??
              option.value ??
              option.option ??
              ""
            : String(option ?? ""),
      }))
      .filter((option) => String(option.text).trim());
  }

  if (options && typeof options === "object") {
    const keys = [
      "A", "B", "C", "D",
      "a", "b", "c", "d",
      "optionA", "optionB", "optionC", "optionD",
    ];

    const result = [];
    const seen = new Set();

    keys.forEach((key) => {
      const value = options[key];

      if (
        value !== undefined &&
        value !== null &&
        String(value).trim()
      ) {
        const normalized = normalize(value);

        if (!seen.has(normalized)) {
          seen.add(normalized);

          result.push({
            key: String.fromCharCode(65 + result.length),
            text: String(value),
          });
        }
      }
    });

    if (result.length) return result;
  }

  return ["A", "B", "C", "D"]
    .map((key) => ({
      key,
      text: question[`option${key}`],
    }))
    .filter(
      (option) =>
        option.text !== undefined &&
        option.text !== null &&
        String(option.text).trim()
    );
};

/* ============================================================
   QUESTION SELECTION
   PRESERVES COMPREHENSION GROUPS
============================================================ */

const selectQuestions = (questions, targetCount) => {
  if (!Array.isArray(questions)) return [];

  if (questions.length <= targetCount) {
    return shuffleArray(questions);
  }

  const groups = new Map();
  const standalone = [];

  questions.forEach((question) => {
    if (!isComprehensionQuestion(question)) {
      standalone.push(question);
      return;
    }

    const key =
      getComprehensionId(question) ||
      normalize(getComprehensionName(question)) ||
      normalize(getPassageValue(question));

    if (!groups.has(key)) groups.set(key, []);

    groups.get(key).push(question);
  });

  const selected = [];

  for (const group of shuffleArray([...groups.values()])) {
    if (selected.length + group.length <= targetCount) {
      selected.push(...shuffleArray(group));
    }
  }

  for (const question of shuffleArray(standalone)) {
    if (selected.length >= targetCount) break;
    selected.push(question);
  }

  if (selected.length < targetCount) {
    const selectedIds = new Set(
      selected.map((question) => String(question.id))
    );

    for (const question of shuffleArray(questions)) {
      if (selected.length >= targetCount) break;

      if (!selectedIds.has(String(question.id))) {
        selected.push(question);
        selectedIds.add(String(question.id));
      }
    }
  }

  return shuffleArray(selected.slice(0, targetCount));
};

/* ============================================================
   MATHEMATICAL RENDERING
============================================================ */

const SUPER_MAP = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³",
  "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷",
  "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻",
  "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", i: "ⁱ",
};

const SUB_MAP = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃",
  "4": "₄", "5": "₅", "6": "₆", "7": "₇",
  "8": "₈", "9": "₉", "+": "₊", "-": "₋",
  "=": "₌", "(": "₍", ")": "₎",
  a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ",
  k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ",
  p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ",
  v: "ᵥ", x: "ₓ",
};

const toSuperscript = (value) =>
  [...String(value ?? "")]
    .map((char) => SUPER_MAP[char] ?? char)
    .join("");

const toSubscript = (value) =>
  [...String(value ?? "")]
    .map((char) => SUB_MAP[char] ?? char)
    .join("");

const decodeHtmlEntities = (value) =>
  String(value ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#039;/gi, "'")
    .replace(/&times;/gi, "×")
    .replace(/&divide;/gi, "÷")
    .replace(/&minus;/gi, "−")
    .replace(/&plusmn;/gi, "±")
    .replace(/&le;/gi, "≤")
    .replace(/&ge;/gi, "≥")
    .replace(/&ne;/gi, "≠");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

const stripHtml = (value) =>
  String(value ?? "").replace(/<[^>]*>/g, "");

const normalizeMarkup = (value) =>
  decodeHtmlEntities(
    String(value ?? "")
      .replace(/\\</g, "<")
      .replace(/\\>/g, ">")
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'")
  );

const readBalancedGroup = (text, startIndex) => {
  if (text[startIndex] !== "{") return null;

  let depth = 0;

  for (let i = startIndex; i < text.length; i++) {
    if (text[i] === "{") depth++;

    if (text[i] === "}") {
      depth--;

      if (depth === 0) {
        return {
          content: text.slice(startIndex + 1, i),
          endIndex: i,
        };
      }
    }
  }

  return null;
};

const LATEX_SYMBOLS = {
  "\\times": "×",
  "\\cdot": "·",
  "\\div": "÷",
  "\\pm": "±",
  "\\mp": "∓",
  "\\leq": "≤",
  "\\le": "≤",
  "\\geq": "≥",
  "\\ge": "≥",
  "\\neq": "≠",
  "\\approx": "≈",
  "\\equiv": "≡",
  "\\infty": "∞",
  "\\pi": "π",
  "\\alpha": "α",
  "\\beta": "β",
  "\\gamma": "γ",
  "\\delta": "δ",
  "\\theta": "θ",
  "\\lambda": "λ",
  "\\mu": "μ",
  "\\sigma": "σ",
  "\\omega": "ω",
  "\\sum": "∑",
  "\\int": "∫",
  "\\rightarrow": "→",
  "\\to": "→",
  "\\angle": "∠",
  "\\degree": "°",
};

const convertHtmlMathTags = (value) =>
  normalizeMarkup(value)
    .replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/gi, (_, content) =>
      toSuperscript(stripHtml(content).trim())
    )
    .replace(/<sub\b[^>]*>([\s\S]*?)<\/sub>/gi, (_, content) =>
      toSubscript(stripHtml(content).trim())
    );

const convertMathFractions = (value) => {
  let text = normalizeMarkup(value).replace(/>\s+</g, "><");

  const fractionRegex =
    /<span\b[^>]*class\s*=\s*["'][^"']*math-fraction[^"']*["'][^>]*>\s*<span\b[^>]*>([\s\S]*?)<\/span>\s*<span\b[^>]*>([\s\S]*?)<\/span>\s*<\/span>/gi;

  text = text.replace(
    fractionRegex,
    (_, numerator, denominator) =>
      `[[MATH_FRACTION:${stripHtml(numerator).trim()}:${stripHtml(denominator).trim()}]]`
  );

  return text;
};

const renderLatexMath = (rawValue) => {
  let text = convertMathFractions(
    convertHtmlMathTags(rawValue)
  );

  text = text
    .replace(/≤ft/gi, "\\left")
    .replace(/≥ight/gi, "\\right")
    .replace(/\$\$(.*?)\$\$/gs, "$1")
    .replace(/\$(.*?)\$/gs, "$1")
    .replace(/\\\((.*?)\\\)/gs, "$1")
    .replace(/\\\[(.*?)\\\]/gs, "$1")
    .replace(/<[^>]*>/g, "");

  let output = "";
  let i = 0;

  while (i < text.length) {
    if (text.startsWith("[[MATH_FRACTION:", i)) {
      const end = text.indexOf("]]", i);

      if (end !== -1) {
        const content = text.slice(i + 16, end);
        const separator = content.indexOf(":");

        if (separator !== -1) {
          const numerator = content.slice(0, separator);
          const denominator = content.slice(separator + 1);

          output +=
            `<span class="math-frac">` +
            `<span class="math-num">${renderLatexMath(numerator)}</span>` +
            `<span class="math-den">${renderLatexMath(denominator)}</span>` +
            `</span>`;

          i = end + 2;
          continue;
        }
      }
    }

    if (text.startsWith("\\left", i)) {
      i += 5;
      continue;
    }

    if (text.startsWith("\\right", i)) {
      i += 6;
      continue;
    }

    if (text.startsWith("\\frac", i) || text.startsWith("\\sqrt", i)) {
      const isFraction = text.startsWith("\\frac", i);
      let cursor = i + 5;

      while (/\s/.test(text[cursor] || "")) cursor++;

      const first = readBalancedGroup(text, cursor);

      if (first) {
        if (isFraction) {
          cursor = first.endIndex + 1;

          while (/\s/.test(text[cursor] || "")) cursor++;

          const second = readBalancedGroup(text, cursor);

          if (second) {
            output +=
              `<span class="math-frac">` +
              `<span class="math-num">${renderLatexMath(first.content)}</span>` +
              `<span class="math-den">${renderLatexMath(second.content)}</span>` +
              `</span>`;

            i = second.endIndex + 1;
            continue;
          }
        } else {
          output +=
            `<span class="math-root">` +
            `<span class="math-root-symbol">√</span>` +
            `<span class="math-root-content">${renderLatexMath(first.content)}</span>` +
            `</span>`;

          i = first.endIndex + 1;
          continue;
        }
      }
    }

    if (text[i] === "^" || text[i] === "_") {
      const isSuper = text[i] === "^";
      const map = isSuper ? SUPER_MAP : SUB_MAP;

      if (text[i + 1] === "{") {
        const group = readBalancedGroup(text, i + 1);

        if (group) {
          const value = stripHtml(group.content);

          output += isSuper
            ? toSuperscript(value)
            : toSubscript(value);

          i = group.endIndex + 1;
          continue;
        }
      }

      const next = text[i + 1];

      if (
        next &&
        (isSuper ? /[A-Za-z0-9+\-=()]/ : /[A-Za-z0-9]/).test(next)
      ) {
        output += map[next] ?? next;
        i += 2;
        continue;
      }
    }

    let foundCommand = false;

    for (const [command, symbol] of Object.entries(LATEX_SYMBOLS)) {
      if (text.startsWith(command, i)) {
        output += symbol;
        i += command.length;
        foundCommand = true;
        break;
      }
    }

    if (foundCommand) continue;

    if (text[i] === "{" || text[i] === "}") {
      i++;
      continue;
    }

    output += escapeHtml(text[i]);
    i++;
  }

  return output;
};

const MathText = ({ children, className = "" }) => (
  <span
    className={className}
    dangerouslySetInnerHTML={{
      __html: renderLatexMath(children),
    }}
  />
);

/* ============================================================
   LIGHT THEME + MATHEMATICAL STYLES
============================================================ */

const MathStyles = () => (
  <style>{`
    .math-frac {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
      margin: 0 0.2em;
      min-width: 1.2em;
      line-height: 1;
    }

    .math-num {
      display: block;
      padding: 0 0.3em 0.14em;
      border-bottom: 1.5px solid currentColor;
      text-align: center;
      line-height: 1.1;
      white-space: nowrap;
    }

    .math-den {
      display: block;
      padding: 0.14em 0.3em 0;
      text-align: center;
      line-height: 1.1;
      white-space: nowrap;
    }

    .math-root {
      display: inline-flex;
      align-items: flex-start;
      vertical-align: middle;
      margin: 0 0.08em;
    }

    .math-root-symbol {
      font-size: 1.2em;
      line-height: 1;
    }

    .math-root-content {
      border-top: 1.5px solid currentColor;
      padding: 0 0.15em;
      line-height: 1.1;
    }

    /* Scholiqen light examination theme */

    .cbt-light {
      background: #edf3f9 !important;
      color: #172b46 !important;
    }

    .cbt-light [class*="bg-[#020617]"] {
      background-color: #edf3f9 !important;
    }

    .cbt-light [class*="bg-white/"] {
      background-color: rgba(255, 255, 255, 0.82) !important;
    }

    .cbt-light [class*="border-white/"] {
      border-color: #dce6f0 !important;
    }

    .cbt-light [class*="text-white"] {
      color: #172b46 !important;
    }

    .cbt-light [class*="text-slate-300"] {
      color: #435873 !important;
    }

    .cbt-light [class*="text-slate-400"] {
      color: #60738c !important;
    }

    .cbt-light [class*="text-slate-500"] {
      color: #71839a !important;
    }

    .cbt-light [class*="text-slate-600"] {
      color: #8494a8 !important;
    }

    .cbt-light [class*="bg-black/"] {
      background-color: #f3f7fb !important;
    }

    .cbt-light [class*="shadow-black"] {
      --tw-shadow-color: rgba(36, 67, 105, 0.08) !important;
    }

    .cbt-light input {
      color: #172b46 !important;
      background-color: #ffffff !important;
      border-color: #dce6f0 !important;
    }

    .cbt-light input::placeholder {
      color: #91a0b3 !important;
    }

    .cbt-light button:disabled {
      opacity: 0.4;
    }

    .cbt-light .cbt-question-content {
      max-width: 760px;
      margin-left: auto;
      margin-right: auto;
    }

    .cbt-light .cbt-option-list {
      width: 100%;
      max-width: 700px;
      margin-left: auto;
      margin-right: auto;
    }

    .cbt-light .cbt-question-text {
      max-width: 760px;
      margin-left: auto;
      margin-right: auto;
    }

    .cbt-light .cbt-passage {
      max-width: 850px;
      margin-left: auto;
      margin-right: auto;
    }
  `}</style>
);

/* ============================================================
   RESULT CARD
============================================================ */

const ResultCard = ({ title, value, icon: Icon }) => (
  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
    <div className="mb-3 flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-600">
        <Icon size={20} />
      </div>
      <span className="text-sm text-slate-500">{title}</span>
    </div>
    <div className="text-3xl font-black text-white">{value}</div>
  </div>
);

/* ============================================================
   MAIN CBT EXAM
============================================================ */

const CBTExam = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();

  const exam = location.state?.exam ?? params.exam ?? "";

  const suppliedSubjects = useMemo(
    () =>
      Array.isArray(location.state?.subjects)
        ? [
            ...new Set(
              location.state.subjects
                .map((subject) => String(subject ?? "").trim())
                .filter(Boolean)
            ),
          ]
        : [],
    [location.state?.subjects]
  );

  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState(
    "Loading examination..."
  );
  const [fetchError, setFetchError] = useState("");

  const [questionsBySubject, setQuestionsBySubject] = useState({});
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [activeSubject, setActiveSubject] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const [endTime, setEndTime] = useState(null);
  const [timeLeft, setTimeLeft] = useState(
    EXAM_DURATION_MINUTES * 60
  );

  const [showNavigator, setShowNavigator] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calculatorValue, setCalculatorValue] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const storageKey = useMemo(() => {
    const subjects = suppliedSubjects.length
      ? suppliedSubjects.map(normalize).sort().join("-")
      : "all";

    return `scholiqen-cbt-session-${normalize(exam)}-${subjects}`;
  }, [exam, suppliedSubjects]);

  /* ==========================================================
     LOAD OR RESTORE EXAM
  ========================================================== */

  useEffect(() => {
    let mounted = true;

    const loadQuestions = async () => {
      try {
        setLoading(true);
        setFetchError("");

        let savedSession = null;

        try {
          const saved = localStorage.getItem(storageKey);
          if (saved) savedSession = JSON.parse(saved);
        } catch {
          localStorage.removeItem(storageKey);
        }

        if (
          savedSession?.questionsBySubject &&
          savedSession?.endTime &&
          Number(savedSession.endTime) > Date.now()
        ) {
          const savedSubjects =
            savedSession.subjects ||
            Object.keys(savedSession.questionsBySubject);

          const savedQuestions = savedSession.questionsBySubject;

          const total = savedSubjects.reduce(
            (count, subject) =>
              count + (savedQuestions[subject] || []).length,
            0
          );

          if (total > 0) {
            if (!mounted) return;

            setQuestionsBySubject(savedQuestions);
            setSelectedSubjects(savedSubjects);
            setActiveSubject(
              savedSession.activeSubject || savedSubjects[0]
            );
            setCurrentIndex(savedSession.currentIndex || 0);
            setAnswers(savedSession.answers || {});
            setMarked(savedSession.marked || {});
            setSubmitted(Boolean(savedSession.submitted));
            setEndTime(Number(savedSession.endTime));
            setTimeLeft(
              Math.max(
                0,
                Math.floor(
                  (Number(savedSession.endTime) - Date.now()) / 1000
                )
              )
            );

            setLoading(false);
            return;
          }
        }

        localStorage.removeItem(storageKey);

        setLoadingMessage("Loading examination questions...");

        const query = new URLSearchParams({
          exam: String(exam).trim(),
        });

        if (suppliedSubjects.length) {
          query.set("subjects", suppliedSubjects.join(","));
        }

        const response = await fetch(
          `${API_BASE_URL}/api/cbt/questions?${query}`,
          {
            headers: { Accept: "application/json" },
            cache: "no-store",
          }
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            data?.error ||
              data?.message ||
              `Server error (${response.status})`
          );
        }

        const examQuestions = Array.isArray(data)
          ? data
          : data?.questions || data?.data || [];

        if (!examQuestions.length) {
          throw new Error(
            "No questions were found for this examination."
          );
        }

        const subjectsToLoad = suppliedSubjects.length
          ? suppliedSubjects
          : [
              ...new Set(
                examQuestions
                  .map((question) =>
                    String(question.subject ?? "").trim()
                  )
                  .filter(Boolean)
              ),
            ];

        const grouped = {};
        const finalSubjects = [];

        subjectsToLoad.forEach((subject) => {
          const matching = examQuestions.filter(
            (question) =>
              normalize(question.exam) === normalize(exam) &&
              normalize(question.subject) === normalize(subject)
          );

          if (!matching.length) return;

          const selected = selectQuestions(
            matching,
            QUESTIONS_PER_SUBJECT
          );

          if (selected.length) {
            grouped[subject] = selected;
            finalSubjects.push(subject);
          }
        });

        const total = finalSubjects.reduce(
          (count, subject) => count + grouped[subject].length,
          0
        );

        if (!total) {
          throw new Error(
            "No questions are available for the selected subjects."
          );
        }

        const newEndTime =
          Date.now() + EXAM_DURATION_MINUTES * 60 * 1000;

        const newSession = {
          exam,
          subjects: finalSubjects,
          questionsBySubject: grouped,
          activeSubject: finalSubjects[0],
          currentIndex: 0,
          answers: {},
          marked: {},
          endTime: newEndTime,
          submitted: false,
        };

        localStorage.setItem(
          storageKey,
          JSON.stringify(newSession)
        );

        if (!mounted) return;

        setQuestionsBySubject(grouped);
        setSelectedSubjects(finalSubjects);
        setActiveSubject(finalSubjects[0]);
        setCurrentIndex(0);
        setAnswers({});
        setMarked({});
        setSubmitted(false);
        setEndTime(newEndTime);
        setTimeLeft(EXAM_DURATION_MINUTES * 60);
      } catch (error) {
        if (mounted) {
          setFetchError(
            error.message ||
              "Unable to load examination questions."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadQuestions();

    return () => {
      mounted = false;
    };
  }, [exam, storageKey, suppliedSubjects]);

  /* ==========================================================
     SAVE EXAM SESSION
  ========================================================== */

  useEffect(() => {
    if (
      loading ||
      !endTime ||
      !Object.keys(questionsBySubject).length
    ) {
      return;
    }

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        exam,
        subjects: selectedSubjects,
        questionsBySubject,
        activeSubject,
        currentIndex,
        answers,
        marked,
        endTime,
        submitted,
      })
    );
  }, [
    loading,
    storageKey,
    exam,
    selectedSubjects,
    questionsBySubject,
    activeSubject,
    currentIndex,
    answers,
    marked,
    endTime,
    submitted,
  ]);

  /* ==========================================================
     TIMER
  ========================================================== */

  useEffect(() => {
    if (!endTime || submitted) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor((endTime - Date.now()) / 1000)
      );

      setTimeLeft(remaining);

      if (remaining <= 0) {
        setSubmitted(true);
      }
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [endTime, submitted]);

  const formattedTime = useMemo(() => {
    const hours = Math.floor(timeLeft / 3600);
    const minutes = Math.floor((timeLeft % 3600) / 60);
    const seconds = timeLeft % 60;

    return [hours, minutes, seconds]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }, [timeLeft]);

  /* ==========================================================
     CURRENT EXAM DATA
  ========================================================== */

  const currentQuestions =
    questionsBySubject[activeSubject] || [];

  const currentQuestion =
    currentQuestions[currentIndex] || null;

  const allQuestions = useMemo(
    () =>
      selectedSubjects.flatMap((subject) =>
        (questionsBySubject[subject] || []).map(
          (question, index) => ({
            question,
            subject,
            index,
          })
        )
      ),
    [selectedSubjects, questionsBySubject]
  );

  const totalQuestions = allQuestions.length;

  const getGlobalQuestionNumber = useCallback(
    (subject, index) => {
      let number = 0;

      for (const currentSubject of selectedSubjects) {
        if (
          normalize(currentSubject) === normalize(subject)
        ) {
          break;
        }

        number += (
          questionsBySubject[currentSubject] || []
        ).length;
      }

      return number + index + 1;
    },
    [selectedSubjects, questionsBySubject]
  );

  /* ==========================================================
     ANSWERS AND MARKING
  ========================================================== */

  const selectAnswer = (questionId, answer) => {
    if (submitted) return;

    setAnswers((previous) => ({
      ...previous,
      [questionId]: answer,
    }));
  };

  const toggleMark = (questionId) => {
    if (submitted) return;

    setMarked((previous) => ({
      ...previous,
      [questionId]: !previous[questionId],
    }));
  };

  const answeredCount = useMemo(
    () =>
      allQuestions.filter(({ question }) => {
        const answer = answers[String(question.id)];

        return (
          answer !== undefined &&
          answer !== null &&
          String(answer).trim() !== ""
        );
      }).length,
    [allQuestions, answers]
  );

  const unansweredCount = Math.max(
    0,
    totalQuestions - answeredCount
  );

  /* ==========================================================
     ANSWER VALIDATION
  ========================================================== */

  const isAnswerCorrect = useCallback(
    (question) => {
      if (!question) return false;

      const selected = normalize(
        answers[String(question.id)]
      );

      if (!selected) return false;

      const correct = normalize(
        getCorrectAnswerValue(question)
      );

      if (selected === correct) return true;

      const options = getQuestionOptions(question);

      const selectedOption = options.find(
        (option) => normalize(option.key) === selected
      );

      if (
        selectedOption &&
        normalize(selectedOption.text) === correct
      ) {
        return true;
      }

      const correctOption = options.find(
        (option) => normalize(option.key) === correct
      );

      return Boolean(
        correctOption &&
          normalize(correctOption.text) === selected
      );
    },
    [answers]
  );

  const score = useMemo(
    () =>
      allQuestions.filter(({ question }) =>
        isAnswerCorrect(question)
      ).length,
    [allQuestions, isAnswerCorrect]
  );

  const percentage = totalQuestions
    ? Math.round((score / totalQuestions) * 100)
    : 0;

  const subjectScores = useMemo(
    () =>
      selectedSubjects.map((subject) => {
        const questions = questionsBySubject[subject] || [];

        const correct = questions.filter(
          isAnswerCorrect
        ).length;

        return {
          subject,
          total: questions.length,
          correct,
          percentage: questions.length
            ? Math.round(
                (correct / questions.length) * 100
              )
            : 0,
        };
      }),
    [selectedSubjects, questionsBySubject, isAnswerCorrect]
  );

  /* ==========================================================
     NAVIGATION
  ========================================================== */

  const changeSubject = (subject) => {
    setActiveSubject(subject);
    setCurrentIndex(0);
  };

  const goNext = () => {
    if (currentIndex < currentQuestions.length - 1) {
      setCurrentIndex((value) => value + 1);
      return;
    }

    const subjectIndex = selectedSubjects.findIndex(
      (subject) =>
        normalize(subject) === normalize(activeSubject)
    );

    if (subjectIndex < selectedSubjects.length - 1) {
      setActiveSubject(selectedSubjects[subjectIndex + 1]);
      setCurrentIndex(0);
    }
  };

  const goPrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((value) => value - 1);
      return;
    }

    const subjectIndex = selectedSubjects.findIndex(
      (subject) =>
        normalize(subject) === normalize(activeSubject)
    );

    if (subjectIndex > 0) {
      const previousSubject =
        selectedSubjects[subjectIndex - 1];

      setActiveSubject(previousSubject);
      setCurrentIndex(
        Math.max(
          0,
          (questionsBySubject[previousSubject] || []).length - 1
        )
      );
    }
  };

  /* ==========================================================
     CALCULATOR
  ========================================================== */

  const calculateExpression = () => {
    const expression = calculatorValue.trim();

    if (!expression) return;

    if (!/^[0-9+\-*/().%\s]+$/.test(expression)) {
      setCalculatorValue("Invalid");
      return;
    }

    try {
      const tokens = expression.match(
        /\d*\.?\d+|[+\-*/()%]/g
      );

      if (
        !tokens ||
        tokens.join("") !== expression.replace(/\s/g, "")
      ) {
        throw new Error("Invalid expression");
      }

      const precedence = {
        "+": 1,
        "-": 1,
        "*": 2,
        "/": 2,
        "%": 2,
      };

      const output = [];
      const operators = [];

      tokens.forEach((token) => {
        if (/^\d/.test(token)) {
          output.push(Number(token));
        } else if (token === "(") {
          operators.push(token);
        } else if (token === ")") {
          while (
            operators.length &&
            operators[operators.length - 1] !== "("
          ) {
            output.push(operators.pop());
          }

          if (operators.pop() !== "(") {
            throw new Error("Invalid expression");
          }
        } else {
          while (
            operators.length &&
            operators[operators.length - 1] !== "(" &&
            precedence[
              operators[operators.length - 1]
            ] >= precedence[token]
          ) {
            output.push(operators.pop());
          }

          operators.push(token);
        }
      });

      while (operators.length) {
        const operator = operators.pop();

        if (operator === "(") {
          throw new Error("Invalid expression");
        }

        output.push(operator);
      }

      const stack = [];

      output.forEach((token) => {
        if (typeof token === "number") {
          stack.push(token);
          return;
        }

        const b = stack.pop();
        const a = stack.pop();

        if (a === undefined || b === undefined) {
          throw new Error("Invalid expression");
        }

        const result = {
          "+": () => a + b,
          "-": () => a - b,
          "*": () => a * b,
          "/": () => a / b,
          "%": () => a % b,
        }[token]();

        stack.push(result);
      });

      if (
        stack.length !== 1 ||
        !Number.isFinite(stack[0])
      ) {
        throw new Error("Invalid result");
      }

      setCalculatorValue(String(stack[0]));
    } catch {
      setCalculatorValue("Error");
    }
  };

  /* ==========================================================
     FULLSCREEN
  ========================================================== */

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be unavailable in some browsers.
    }
  };

  useEffect(() => {
    const handleFullscreen = () =>
      setIsFullscreen(Boolean(document.fullscreenElement));

    document.addEventListener(
      "fullscreenchange",
      handleFullscreen
    );

    return () =>
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreen
      );
  }, []);

  /* ============================================================
     SUBMIT
  ============================================================ */

  const submitExam = () => {
    if (
      !window.confirm(
        "Are you sure you want to submit your examination?"
      )
    ) {
      return;
    }

    setSubmitted(true);
  };

  /* ============================================================
     ROUTE GUARD
  ============================================================ */

  if (!exam) {
    return <Navigate to="/cbt" replace />;
  }

  /* ============================================================
     LOADING
  ============================================================ */

  if (loading) {
    return (
      <div className="cbt-light min-h-screen bg-[#edf3f9] text-slate-800">
        <MathStyles />

        <div className="flex min-h-screen items-center justify-center px-6">
          <div className="w-full max-w-lg rounded-3xl border border-white/70 bg-white/85 p-10 text-center shadow-xl shadow-blue-900/5">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600">
              <BookOpen size={30} />
            </div>

            <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className="h-full rounded-full bg-cyan-500"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  repeatType: "reverse",
                }}
              />
            </div>

            <h1 className="text-2xl font-black text-slate-800">
              Preparing Your Examination
            </h1>

            <p className="mt-3 text-sm text-slate-500">
              {loadingMessage}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     ERROR
  ============================================================ */

  if (fetchError || !totalQuestions) {
    return (
      <div className="cbt-light min-h-screen bg-[#edf3f9] px-6 py-12 text-slate-800">
        <MathStyles />

        <div className="mx-auto flex min-h-[80vh] max-w-2xl items-center justify-center">
          <div className="w-full rounded-3xl border border-red-100 bg-white p-8 text-center shadow-xl shadow-blue-900/5">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertTriangle size={30} />
            </div>

            <h1 className="text-2xl font-black text-slate-800">
              Unable to Start Examination
            </h1>

            <p className="mt-4 text-sm leading-7 text-slate-500">
              {fetchError || "No questions are available."}
            </p>

            <button
              onClick={() => navigate("/cbt")}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-bold text-white transition hover:bg-cyan-600"
            >
              <ArrowLeft size={18} />
              Back to CBT
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     RESULTS
  ============================================================ */

  if (submitted) {
    return (
      <div className="cbt-light min-h-screen bg-[#edf3f9] px-4 py-8 text-slate-800 sm:px-6">
        <MathStyles />

        <div className="mx-auto max-w-6xl">
          <div className="mb-8 rounded-3xl border border-white/70 bg-white/85 p-6 shadow-lg shadow-blue-900/5">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-600">
                  Examination Completed
                </p>

                <h1 className="mt-2 text-3xl font-black text-slate-800">
                  {exam}
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                  Your examination result is ready.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    localStorage.removeItem(storageKey);
                    window.location.reload();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  <RotateCcw size={17} />
                  Retake
                </button>

                <button
                  onClick={() => navigate("/cbt")}
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-cyan-600"
                >
                  <ArrowLeft size={17} />
                  Exit
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ResultCard
              title="Total Questions"
              value={totalQuestions}
              icon={FileText}
            />

            <ResultCard
              title="Score"
              value={`${score}/${totalQuestions}`}
              icon={Trophy}
            />

            <ResultCard
              title="Percentage"
              value={`${percentage}%`}
              icon={Target}
            />

            <ResultCard
              title="Answered"
              value={`${answeredCount}/${totalQuestions}`}
              icon={CheckCircle2}
            />
          </div>

          <div className="mt-8 rounded-3xl border border-white/70 bg-white/85 p-6 shadow-lg shadow-blue-900/5">
            <h2 className="text-xl font-black text-slate-800">
              Subject Performance
            </h2>

            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {subjectScores.map((item) => (
                <div
                  key={item.subject}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold text-slate-800">
                      {item.subject}
                    </h3>

                    <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-700">
                      {item.percentage}%
                    </span>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-cyan-500"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    {item.correct} correct out of {item.total}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-black text-slate-800">
              Question Review
            </h2>

            <div className="mt-5 space-y-5">
              {allQuestions.map(
                ({ question, subject, index }) => {
                  const questionId = String(question.id);
                  const selected = answers[questionId];
                  const correct = isAnswerCorrect(question);
                  const options = getQuestionOptions(question);
                  const correctAnswer =
                    getCorrectAnswerValue(question);

                  return (
                    <div
                      key={`${questionId}-${index}`}
                      className={`rounded-3xl border bg-white p-6 shadow-sm ${
                        correct
                          ? "border-emerald-200"
                          : "border-red-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-cyan-600">
                            {subject}
                          </span>

                          <h3 className="mt-1 font-bold text-slate-800">
                            Question{" "}
                            {getGlobalQuestionNumber(subject, index)}
                          </h3>
                        </div>

                        {correct ? (
                          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                            <CheckCircle2 size={15} />
                            Correct
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-2 text-xs font-bold text-red-600">
                            <XCircle size={15} />
                            Incorrect
                          </span>
                        )}
                      </div>

                      {getPassageValue(question) && (
                        <div className="cbt-passage mt-5 rounded-2xl border border-cyan-100 bg-cyan-50/60 p-5">
                          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-700">
                            {getComprehensionName(question) ||
                              "Passage"}
                          </p>

                          <div className="whitespace-pre-wrap text-sm leading-7 text-slate-700">
                            <MathText>
                              {getPassageValue(question)}
                            </MathText>
                          </div>
                        </div>
                      )}

                      <div className="cbt-question-text mt-5 text-base leading-8 text-slate-800">
                        <MathText>
                          {getQuestionText(question)}
                        </MathText>
                      </div>

                      <div className="cbt-option-list mt-6 space-y-3">
                        {options.map((option) => {
                          const isSelected =
                            normalize(selected) ===
                              normalize(option.key) ||
                            normalize(selected) ===
                              normalize(option.text);

                          const isCorrectOption =
                            normalize(option.key) ===
                              normalize(correctAnswer) ||
                            normalize(option.text) ===
                              normalize(correctAnswer);

                          return (
                            <div
                              key={option.key}
                              className={`rounded-2xl border p-4 ${
                                isCorrectOption
                                  ? "border-emerald-200 bg-emerald-50"
                                  : isSelected
                                  ? "border-red-200 bg-red-50"
                                  : "border-slate-200 bg-slate-50"
                              }`}
                            >
                              <div className="flex gap-3">
                                <span className="font-black text-cyan-700">
                                  {option.key}.
                                </span>

                                <MathText className="text-sm leading-7 text-slate-700">
                                  {option.text}
                                </MathText>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-5 grid gap-3 md:grid-cols-2">
                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Your Answer
                          </p>

                          <p className="mt-2 text-sm text-slate-700">
                            {selected || "Not answered"}
                          </p>
                        </div>

                        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            Correct Answer
                          </p>

                          <p className="mt-2 text-sm font-bold text-emerald-700">
                            {correctAnswer || "Not available"}
                          </p>
                        </div>
                      </div>

                      {question.reason && (
                        <div className="mt-5 rounded-2xl border border-cyan-100 bg-cyan-50/60 p-5">
                          <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
                            Explanation
                          </p>

                          <div className="mt-2 text-sm leading-7 text-slate-700">
                            <MathText>{question.reason}</MathText>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ============================================================
     EXAM INTERFACE
  ============================================================ */

  const subjectIndex = selectedSubjects.findIndex(
    (subject) =>
      normalize(subject) === normalize(activeSubject)
  );

  const isFirstQuestion =
    currentIndex === 0 && subjectIndex === 0;

  const isLastQuestion =
    currentIndex === currentQuestions.length - 1 &&
    subjectIndex === selectedSubjects.length - 1;

  return (
    <div className="cbt-light min-h-screen bg-[#edf3f9] text-slate-800">
      <MathStyles />

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-0 top-0 h-[450px] w-[450px] rounded-full bg-cyan-300/10 blur-[130px]" />
        <div className="absolute bottom-0 right-0 h-[450px] w-[450px] rounded-full bg-blue-300/10 blur-[130px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #64748b 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
      </div>

      {/* HEADER */}

      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-sm shadow-blue-900/[0.03] backdrop-blur-xl">
        <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => navigate("/cbt")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
              >
                <ArrowLeft size={19} />
              </button>

              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-cyan-700">
                  CBT Examination
                </p>

                <h1 className="truncate text-lg font-black text-slate-800 sm:text-xl">
                  {exam}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 sm:px-4 ${
                  timeLeft <= 300
                    ? "border-red-200 bg-red-50 text-red-600"
                    : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <Clock3 size={18} />

                <span className="font-mono text-sm font-bold sm:text-base">
                  {formattedTime}
                </span>
              </div>

              <button
                onClick={() =>
                  setShowNavigator((value) => !value)
                }
                className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-bold ${
                  showNavigator
                    ? "border-cyan-200 bg-cyan-50 text-cyan-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <FileText size={17} />
                <span className="hidden sm:inline">
                  Questions
                </span>
              </button>

              <button
                onClick={toggleFullscreen}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              >
                {isFullscreen ? (
                  <Minimize size={17} />
                ) : (
                  <Maximize size={17} />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* SUBJECT BAR */}

      <div className="relative z-40 border-b border-slate-200/80 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-6">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {selectedSubjects.map((subject) => {
              const questions =
                questionsBySubject[subject] || [];

              const answered = questions.filter((question) => {
                const answer = answers[String(question.id)];

                return (
                  answer !== undefined &&
                  answer !== null &&
                  String(answer).trim() !== ""
                );
              }).length;

              const active =
                normalize(subject) === normalize(activeSubject);

              return (
                <button
                  key={subject}
                  onClick={() => changeSubject(subject)}
                  className={`shrink-0 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                    active
                      ? "border-cyan-200 bg-cyan-50 text-cyan-800"
                      : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                  }`}
                >
                  {subject}

                  <span className="ml-2 text-xs opacity-60">
                    {answered}/{questions.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MAIN */}

      <main className="relative z-10 mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:py-8">
        <div
          className={`grid items-start gap-6 ${
            showNavigator
              ? "lg:grid-cols-[minmax(0,1fr)_330px]"
              : "lg:grid-cols-1"
          }`}
        >
          <section className="mx-auto w-full min-w-0 max-w-4xl">
            {/* STATS */}

            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm shadow-blue-900/[0.03]">
                <p className="text-xs text-slate-500">
                  Total Questions
                </p>
                <p className="mt-1 text-2xl font-black text-slate-800">
                  {totalQuestions}
                </p>
              </div>

              <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm shadow-blue-900/[0.03]">
                <p className="text-xs text-slate-500">
                  Answered
                </p>
                <p className="mt-1 text-2xl font-black text-cyan-700">
                  {answeredCount}
                </p>
              </div>

              <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm shadow-blue-900/[0.03]">
                <p className="text-xs text-slate-500">
                  Remaining
                </p>
                <p className="mt-1 text-2xl font-black text-slate-800">
                  {unansweredCount}
                </p>
              </div>
            </div>

            {/* CALCULATOR */}

            <AnimatePresence>
              {showCalculator && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mb-5 rounded-2xl border border-cyan-100 bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calculator
                        size={18}
                        className="text-cyan-700"
                      />
                      <span className="font-bold text-slate-800">
                        Calculator
                      </span>
                    </div>

                    <button
                      onClick={() => setShowCalculator(false)}
                      className="text-slate-400 transition hover:text-slate-800"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <input
                    value={calculatorValue}
                    onChange={(event) =>
                      setCalculatorValue(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        calculateExpression();
                      }
                    }}
                    placeholder="Example: 25 * 4 + 10"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-slate-800 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  />

                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={calculateExpression}
                      className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-cyan-600"
                    >
                      Calculate
                    </button>

                    <button
                      onClick={() => setCalculatorValue("")}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* QUESTION CARD */}

            {currentQuestion && (
              <motion.div
                key={`${activeSubject}-${currentQuestion.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-xl shadow-blue-900/[0.05] sm:p-7"
              >
                <div className="mb-6 flex flex-col gap-4 border-b border-slate-100 pb-5 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-black text-cyan-800">
                        {activeSubject}
                      </span>

                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600">
                        Question {currentIndex + 1} of{" "}
                        {currentQuestions.length}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      Overall question{" "}
                      {getGlobalQuestionNumber(
                        activeSubject,
                        currentIndex
                      )}{" "}
                      of {totalQuestions}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {normalize(activeSubject).includes(
                      "mathemat"
                    ) && (
                      <button
                        onClick={() =>
                          setShowCalculator((value) => !value)
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
                      >
                        <Calculator size={16} />
                        <span className="hidden sm:inline">
                          Calculator
                        </span>
                      </button>
                    )}

                    <button
                      onClick={() =>
                        toggleMark(String(currentQuestion.id))
                      }
                      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
                        marked[String(currentQuestion.id)]
                          ? "border-amber-200 bg-amber-50 text-amber-700"
                          : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      <Flag size={16} />
                      <span className="hidden sm:inline">
                        {marked[String(currentQuestion.id)]
                          ? "Marked"
                          : "Mark"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* PASSAGE */}

                {getPassageValue(currentQuestion) && (
                  <div className="cbt-passage mb-7 rounded-2xl border border-cyan-100 bg-cyan-50/60 p-5">
                    <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[0.15em] text-cyan-800">
                      <BookOpen size={15} />
                      {getComprehensionName(currentQuestion) ||
                        "Comprehension Passage"}
                    </div>

                    <div className="whitespace-pre-wrap text-sm leading-8 text-slate-700">
                      <MathText>
                        {getPassageValue(currentQuestion)}
                      </MathText>
                    </div>
                  </div>
                )}

                {/* QUESTION */}

                <div className="cbt-question-text text-lg font-semibold leading-9 text-slate-800 sm:text-xl">
                  <MathText>
                    {getQuestionText(currentQuestion)}
                  </MathText>
                </div>

                {/* IMAGE */}

                {currentQuestion.image && (
                  <div className="cbt-question-content mt-6">
                    <img
                      src={currentQuestion.image}
                      alt="Question illustration"
                      className="max-h-[500px] max-w-full rounded-2xl border border-slate-200 object-contain"
                    />
                  </div>
                )}

                {/* OPTIONS */}

                <div className="cbt-option-list mt-8 space-y-3">
                  {getQuestionOptions(currentQuestion).map(
                    (option) => {
                      const questionId = String(
                        currentQuestion.id
                      );

                      const selected = answers[questionId];

                      const active =
                        normalize(selected) ===
                          normalize(option.key) ||
                        normalize(selected) ===
                          normalize(option.text);

                      return (
                        <button
                          key={option.key}
                          onClick={() =>
                            selectAnswer(questionId, option.key)
                          }
                          className={`group flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition ${
                            active
                              ? "border-cyan-300 bg-cyan-50 shadow-sm shadow-cyan-900/5"
                              : "border-slate-200 bg-white hover:border-cyan-200 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-sm font-black ${
                              active
                                ? "border-cyan-200 bg-cyan-100 text-cyan-800"
                                : "border-slate-200 bg-slate-50 text-slate-500 group-hover:border-cyan-200 group-hover:text-cyan-700"
                            }`}
                          >
                            {option.key}
                          </span>

                          <MathText className="min-w-0 pt-1 text-sm leading-7 text-slate-700 sm:text-base">
                            {option.text}
                          </MathText>
                        </button>
                      );
                    }
                  )}
                </div>

                {/* NAVIGATION */}

                <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    onClick={goPrevious}
                    disabled={isFirstQuestion}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft size={18} />
                    Previous
                  </button>

                  <button
                    onClick={submitExam}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-black text-red-600 transition hover:bg-red-100"
                  >
                    <CheckCircle2 size={18} />
                    Submit Exam
                  </button>

                  <button
                    onClick={goNext}
                    disabled={isLastQuestion}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-black text-white transition hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    Next
                    <ChevronRight size={18} />
                  </button>
                </div>
              </motion.div>
            )}
          </section>

          {/* QUESTION NAVIGATOR */}

          {showNavigator && (
            <aside className="block w-full">
              <div className="sticky top-[130px] space-y-5">
                <div className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm shadow-blue-900/[0.04]">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Progress
                      </p>

                      <p className="mt-1 text-2xl font-black text-slate-800">
                        {Math.round(
                          (answeredCount / totalQuestions) * 100
                        )}
                        %
                      </p>
                    </div>

                    <Target
                      size={26}
                      className="text-cyan-600"
                    />
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-cyan-500 transition-all"
                      style={{
                        width: `${
                          (answeredCount / totalQuestions) * 100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm shadow-blue-900/[0.04]">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="font-black text-slate-800">
                        Question Navigator
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Select a question
                      </p>
                    </div>

                    <button
                      onClick={() => setShowNavigator(false)}
                      className="text-slate-400 transition hover:text-slate-800"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="max-h-[55vh] overflow-y-auto pr-1">
                    {selectedSubjects.map((subject) => {
                      const questions =
                        questionsBySubject[subject] || [];

                      return (
                        <div
                          key={subject}
                          className="mb-5 last:mb-0"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <span className="truncate text-xs font-bold text-slate-700">
                              {subject}
                            </span>

                            <span className="text-[10px] text-slate-400">
                              {questions.length}
                            </span>
                          </div>

                          <div className="grid grid-cols-5 gap-2">
                            {questions.map((question, index) => {
                              const id = String(question.id);

                              const answered = Boolean(
                                answers[id] !== undefined &&
                                  answers[id] !== null &&
                                  String(answers[id]).trim()
                              );

                              const current =
                                normalize(subject) ===
                                  normalize(activeSubject) &&
                                currentIndex === index;

                              return (
                                <button
                                  key={id}
                                  onClick={() => {
                                    setActiveSubject(subject);
                                    setCurrentIndex(index);

                                    if (
                                      window.innerWidth < 1024
                                    ) {
                                      setShowNavigator(false);
                                    }
                                  }}
                                  className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${
                                    current
                                      ? "border-cyan-500 bg-cyan-500 text-white"
                                      : answered
                                      ? "border-cyan-200 bg-cyan-50 text-cyan-800"
                                      : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                                  }`}
                                >
                                  {index + 1}

                                  {marked[id] && (
                                    <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-amber-400" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* SUBJECT SUMMARY */}

                <div className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm shadow-blue-900/[0.04]">
                  <h2 className="mb-4 font-black text-slate-800">
                    Subject Summary
                  </h2>

                  <div className="space-y-3">
                    {selectedSubjects.map((subject) => {
                      const questions =
                        questionsBySubject[subject] || [];

                      const answered = questions.filter(
                        (question) => {
                          const answer =
                            answers[String(question.id)];

                          return (
                            answer !== undefined &&
                            answer !== null &&
                            String(answer).trim() !== ""
                          );
                        }
                      ).length;

                      const active =
                        normalize(subject) ===
                        normalize(activeSubject);

                      return (
                        <button
                          key={subject}
                          onClick={() => changeSubject(subject)}
                          className={`w-full rounded-2xl border p-4 text-left transition ${
                            active
                              ? "border-cyan-200 bg-cyan-50"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="truncate text-sm font-bold text-slate-700">
                              {subject}
                            </span>

                            <ChevronRight
                              size={15}
                              className="shrink-0 text-slate-400"
                            />
                          </div>

                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-slate-500">
                              {answered} answered
                            </span>

                            <span className="text-slate-400">
                              {questions.length} questions
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  onClick={submitExam}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 py-4 font-black text-white transition hover:bg-red-600"
                >
                  <CheckCircle2 size={19} />
                  Submit Examination
                </button>
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
};

export default CBTExam;
