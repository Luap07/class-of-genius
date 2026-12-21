
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Shield,
  ShieldCheck,
  Swords,
  Trophy,
  Zap,
  Volume2,
  VolumeX,
  RotateCcw,
  XCircle,
  Flame,
  Clock3,
  Star,
  Sparkles,
  AlertCircle,
  Target,
  User,
  Play,
  Crown,
  Heart,
  Crosshair,
  Settings,
  BookOpen,
  Timer,
  Wind,
  Sword,
  Lock,
  Gamepad2,
} from "lucide-react";

import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

/* ============================================================
   API CONFIGURATION
============================================================ */

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const API_ROOT = `${API_BASE}/api/academy`;

const MAX_HEALTH = 100;
const MAX_ENERGY = 100;

/* ============================================================
   STUDENT SESSION
============================================================ */

const getToken = () => {
  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
    "scholiqen_auth_token",
  ];

  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  return "";
};

const getStudent = () => {
  const keys = [
    "scholiqen_academy_user",
    "scholiqen_current_user",
    "scholiqen_user",
    "student",
  ];

  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value) return JSON.parse(value);
    } catch {
      // Ignore invalid stored values.
    }
  }

  return {};
};

/* ============================================================
   API REQUEST
============================================================ */

async function apiRequest(path, options = {}) {
  const token = getToken();
  const student = getStudent();

  const studentReference =
    student?.studentReference ||
    student?.student_reference ||
    student?.reference ||
    student?.studentId ||
    student?.student_id ||
    "";

  const headers = {
    Accept: "application/json",

    ...(options.body
      ? { "Content-Type": "application/json" }
      : {}),

    ...(token
      ? {
          Authorization: `Bearer ${token}`,
          "x-academy-token": token,
          "x-student-token": token,
        }
      : {}),

    ...(studentReference
      ? {
          "x-student-reference": String(studentReference),
        }
      : {}),

    ...options.headers,
  };

  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.message ||
      data?.error ||
      `Request failed (${response.status})`
    );
  }

  return data;
}

/* ============================================================
   QUESTION HELPERS
============================================================ */

const getQuestionArray = (data) => {
  const possible = [
    data?.questions,
    data?.game?.questions,
    data?.questionSet?.questions,
    data?.question_set?.questions,
    data?.data?.questions,
    data?.data?.game?.questions,
    data?.data?.questionSet?.questions,
    data?.data?.question_set?.questions,
  ];

  return possible.find(Array.isArray) || [];
};

const getQuestionSets = (data) => {
  const possible = [
    data?.competitions,
    data?.questionSets,
    data?.question_sets,
    data?.games,
    data?.data?.competitions,
    data?.data?.questionSets,
    data?.data?.question_sets,
    data?.data?.games,
  ];

  return possible.find(Array.isArray) || [];
};

const getQuestionText = (question) =>
  question?.question ||
  question?.question_text ||
  question?.text ||
  question?.prompt ||
  "Question unavailable";

const getOptions = (question) => {
  if (Array.isArray(question?.options)) {
    return question.options.map((option, index) => {
      if (typeof option === "string") {
        return {
          label: ["A", "B", "C", "D"][index] || String(index + 1),
          value: option,
        };
      }

      return {
        label:
          option?.label ||
          option?.key ||
          ["A", "B", "C", "D"][index] ||
          String(index + 1),

        value:
          option?.value ??
          option?.text ??
          option?.option ??
          "",
      };
    });
  }

  return ["A", "B", "C", "D"]
    .map((key) => ({
      label: key,
      value:
        question?.[`option${key}`] ??
        question?.[`option_${key.toLowerCase()}`] ??
        "",
    }))
    .filter((option) => option.value !== "");
};

const getErrorMessage = (error) =>
  error?.message || "Something went wrong. Please try again.";

const normalizeText = (value) =>
  String(value || "").trim().toLowerCase();

const getSetGame = (item) =>
  String(
    item?.gameKey ||
    item?.game_key ||
    item?.gameType ||
    item?.game_type ||
    item?.gameMode ||
    item?.game_mode ||
    item?.game ||
    ""
  )
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");

const getQuestionSetId = (item) =>
  item?.id ||
  item?.gameId ||
  item?.game_id ||
  item?.questionSetId ||
  item?.question_set_id ||
  null;

/* ============================================================
   FIND MATCHING QUESTION SET
============================================================ */

const findMatchingQuestionSet = (
  questionSets,
  subject,
  topic,
  gameId
) => {
  const subjectMatch = normalizeText(subject);
  const topicMatch = normalizeText(topic);

  const matching = questionSets.filter((item) => {
    const itemSubject = normalizeText(item.subject);
    const itemTopic = normalizeText(item.topic);

    if (
      subjectMatch &&
      itemSubject &&
      itemSubject !== subjectMatch
    ) {
      return false;
    }

    if (
      topicMatch &&
      itemTopic &&
      itemTopic !== topicMatch
    ) {
      return false;
    }

    return Boolean(getQuestionSetId(item));
  });

  if (!matching.length) return null;

  const gameMatching = matching.find((item) => {
    const itemGame = getSetGame(item);
    return itemGame && itemGame === gameId;
  });

  return gameMatching || matching[0];
};

/* ============================================================
   GAME SETTINGS
============================================================ */

const DIFFICULTY_SETTINGS = {
  easy: {
    label: "Easy",
    enemyDamage: 10,
    playerDamage: 35,
    description: "A relaxed battle for learning and practice.",
  },

  normal: {
    label: "Normal",
    enemyDamage: 18,
    playerDamage: 25,
    description: "A balanced combat challenge.",
  },

  hard: {
    label: "Hard",
    enemyDamage: 25,
    playerDamage: 20,
    description: "A tougher battle requiring concentration.",
  },

  expert: {
    label: "Expert",
    enemyDamage: 32,
    playerDamage: 17,
    description: "A serious challenge for experienced fighters.",
  },
};

const MATCH_DURATIONS = [
  { label: "2 minutes", value: 120 },
  { label: "3 minutes", value: 180 },
  { label: "5 minutes", value: 300 },
  { label: "10 minutes", value: 600 },
];

const CHARACTERS = [
  {
    id: "vanguard",
    name: "Vanguard",
    title: "The Warrior",
    symbol: "⚔",
    color: "#3478f6",
    glow: "rgba(52,120,246,.35)",
    description: "A balanced fighter with powerful strikes.",
    bonus: "Balanced combat",
  },
  {
    id: "shadow",
    name: "Shadow",
    title: "The Assassin",
    symbol: "☠",
    color: "#a855f7",
    glow: "rgba(168,85,247,.35)",
    description: "A fast fighter built around quick attacks.",
    bonus: "Fast strikes",
  },
  {
    id: "storm",
    name: "Storm",
    title: "The Elemental",
    symbol: "⚡",
    color: "#06b6d4",
    glow: "rgba(6,182,212,.35)",
    description: "A powerful fighter with energy-based attacks.",
    bonus: "Energy power",
  },
  {
    id: "guardian",
    name: "Guardian",
    title: "The Defender",
    symbol: "🛡",
    color: "#e5a52c",
    glow: "rgba(229,165,44,.35)",
    description: "A defensive fighter built to survive longer.",
    bonus: "Defensive strength",
  },
];

const formatTime = (seconds) => {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remaining
  ).padStart(2, "0")}`;
};

/* ============================================================
   MAIN BATTLE ARENA
============================================================ */

export default function BattleArena() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const gameMode = searchParams.get("mode") || "solo";
  const gameId = searchParams.get("game") || "battle-arena";
  const subject = searchParams.get("subject") || "";
  const topic = searchParams.get("topic") || "";

  const urlDifficulty = (
    searchParams.get("difficulty") || "normal"
  ).toLowerCase();

  /* ==========================================================
     PLAYER SETUP
  ========================================================== */

  const student = useMemo(() => getStudent(), []);

  const [playerName, setPlayerName] = useState(
    student?.fullName ||
    student?.full_name ||
    student?.name ||
    student?.username ||
    ""
  );

  const [selectedCharacter, setSelectedCharacter] =
    useState("vanguard");

  const [selectedDifficulty, setSelectedDifficulty] =
    useState(
      DIFFICULTY_SETTINGS[urlDifficulty]
        ? urlDifficulty
        : "normal"
    );

  const [matchDuration, setMatchDuration] = useState(180);

  const [soundEnabled, setSoundEnabled] = useState(true);

  const [gamePhase, setGamePhase] = useState("intro");

  /* ==========================================================
     GAME STATE
  ========================================================== */

  const [questions, setQuestions] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);

  const [resolvedQuestionSetId, setResolvedQuestionSetId] =
    useState("");

  const [playerHealth, setPlayerHealth] =
    useState(MAX_HEALTH);

  const [enemyHealth, setEnemyHealth] =
    useState(MAX_HEALTH);

  const [playerEnergy, setPlayerEnergy] =
    useState(35);

  const [enemyEnergy, setEnemyEnergy] =
    useState(35);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const [timeRemaining, setTimeRemaining] =
    useState(180);

  const [selectedAnswer, setSelectedAnswer] =
    useState(null);

  const [answerResult, setAnswerResult] =
    useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [battleStatus, setBattleStatus] =
    useState("ready");

  const [attackAnimation, setAttackAnimation] =
    useState("");

  const [combatMessage, setCombatMessage] =
    useState("The battle is about to begin.");

  const [showInstructions, setShowInstructions] =
    useState(false);

  const [abilityMessage, setAbilityMessage] =
    useState("");

  const difficultySettings =
    DIFFICULTY_SETTINGS[selectedDifficulty];

  const selectedFighter =
    CHARACTERS.find(
      (character) => character.id === selectedCharacter
    ) || CHARACTERS[0];

  const currentQuestion = questions[questionIndex];

  const currentOptions = useMemo(
    () => currentQuestion ? getOptions(currentQuestion) : [],
    [currentQuestion]
  );

  const isVictory = battleStatus === "victory";
  const isDefeat = battleStatus === "defeat";
  const isFinished = isVictory || isDefeat;

  /* ==========================================================
     LOAD QUESTIONS
  ========================================================== */

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      let questionSetId = id;

      if (!questionSetId || questionSetId === "solo") {
        if (!subject && !topic) {
          throw new Error(
            "A subject or topic is required to start Solo Practice."
          );
        }

        const params = new URLSearchParams();

        if (subject) params.set("subject", subject);
        if (topic) params.set("topic", topic);

        const setsResult = await apiRequest(
          `/student/games/competitions?${params.toString()}`
        );

        const questionSets = getQuestionSets(setsResult);

        const selectedSet = findMatchingQuestionSet(
          questionSets,
          subject,
          topic,
          gameId
        );

        if (!selectedSet) {
          throw new Error(
            `No published questions are available for ${
              subject || "this subject"
            }${topic ? ` - ${topic}` : ""}.`
          );
        }

        questionSetId = getQuestionSetId(selectedSet);
      }

      if (!questionSetId) {
        throw new Error("No question set could be found.");
      }

      const result = await apiRequest(
        `/student/games/${encodeURIComponent(questionSetId)}`
      );

      const loadedQuestions = getQuestionArray(result);

      if (!loadedQuestions.length) {
        throw new Error(
          "This question set has no available questions."
        );
      }

      setQuestions(loadedQuestions);
      setQuestionIndex(0);
      setResolvedQuestionSetId(String(questionSetId));

      setPlayerHealth(MAX_HEALTH);
      setEnemyHealth(MAX_HEALTH);

      setPlayerEnergy(35);
      setEnemyEnergy(35);

      setScore(0);
      setStreak(0);

      setSelectedAnswer(null);
      setAnswerResult(null);

      setBattleStatus("ready");
      setAttackAnimation("");

      setCombatMessage("The battle is about to begin.");
      setAbilityMessage("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, subject, topic, gameId]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  /* ==========================================================
     START BATTLE
  ========================================================== */

  const startBattle = () => {
    if (!playerName.trim()) {
      setError("Enter your player name before starting.");
      return;
    }

    setError("");
    setTimeRemaining(matchDuration);

    setPlayerHealth(MAX_HEALTH);
    setEnemyHealth(MAX_HEALTH);

    setPlayerEnergy(35);
    setEnemyEnergy(35);

    setScore(0);
    setStreak(0);

    setQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswerResult(null);

    setBattleStatus("playing");
    setCombatMessage("FIGHT!");
    setGamePhase("battle");
  };

  /* ==========================================================
     COMBAT ANIMATION
  ========================================================== */

  const playAttack = useCallback((type) => {
    setAttackAnimation(type);

    window.setTimeout(() => {
      setAttackAnimation("");
    }, 850);
  }, []);

  /* ==========================================================
     MATCH TIMER
  ========================================================== */

  useEffect(() => {
    if (battleStatus !== "playing") return;

    const timer = window.setInterval(() => {
      setTimeRemaining((previous) => {
        if (previous <= 1) {
          window.clearInterval(timer);

          if (playerHealth > enemyHealth) {
            setBattleStatus("victory");
          } else if (enemyHealth > playerHealth) {
            setBattleStatus("defeat");
          } else {
            setBattleStatus("completed");
          }

          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [battleStatus, playerHealth, enemyHealth]);

  /* ==========================================================
     NEXT QUESTION
     Questions cycle until the match ends.
  ========================================================== */

  const advanceQuestion = () => {
    if (!questions.length) return;

    setQuestionIndex((previous) =>
      previous + 1 >= questions.length ? 0 : previous + 1
    );

    setSelectedAnswer(null);
    setAnswerResult(null);
  };

  /* ==========================================================
     SUBMIT ANSWER / COMBAT
  ========================================================== */

  const submitAnswer = async (option) => {
    if (
      submitting ||
      answerResult ||
      battleStatus !== "playing" ||
      !currentQuestion
    ) {
      return;
    }

    setSelectedAnswer(option.value);
    setSubmitting(true);
    setError("");

    try {
      const questionId =
        currentQuestion?.id ||
        currentQuestion?.questionId ||
        currentQuestion?.question_id ||
        null;

      const activeQuestionSetId = resolvedQuestionSetId || id;

      if (!activeQuestionSetId) {
        throw new Error(
          "The question set could not be identified."
        );
      }

      const result = await apiRequest(
        `/student/games/${encodeURIComponent(
          activeQuestionSetId
        )}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            questionId,
            answer: option.value,
            selectedAnswer: option.value,
            questionIndex,
            difficulty: selectedDifficulty,
            game: gameId,
          }),
        }
      );

      const responseData = result?.data || result;

      const correct =
        responseData?.correct ??
        responseData?.isCorrect ??
        responseData?.is_correct;

      if (typeof correct !== "boolean") {
        throw new Error(
          "The server did not return the answer result."
        );
      }

      const explanation =
        responseData?.explanation ||
        responseData?.reason ||
        currentQuestion?.reason ||
        currentQuestion?.explanation ||
        "";

      setAnswerResult({ correct, explanation });

      if (correct) {
        const nextStreak = streak + 1;

        const damage =
          difficultySettings.playerDamage +
          Math.min(nextStreak * 2, 12);

        setStreak(nextStreak);

        setScore((previous) => previous + 100 + streak * 10);

        setPlayerEnergy((previous) =>
          Math.min(MAX_ENERGY, previous + 25)
        );

        setEnemyHealth((previous) =>
          Math.max(0, previous - damage)
        );

        setCombatMessage(
          nextStreak >= 3
            ? "COMBO ATTACK!"
            : "DIRECT HIT!"
        );

        playAttack("player");

        if (enemyHealth <= damage) {
          setBattleStatus("victory");
        }
      } else {
        setStreak(0);

        const damage = difficultySettings.enemyDamage;

        setPlayerHealth((previous) =>
          Math.max(0, previous - damage)
        );

        setEnemyEnergy((previous) =>
          Math.min(MAX_ENERGY, previous + 20)
        );

        setCombatMessage("ENEMY COUNTERATTACK!");

        playAttack("enemy");

        if (playerHealth <= damage) {
          setBattleStatus("defeat");
        }
      }
    } catch (err) {
      setSelectedAnswer(null);
      setAnswerResult(null);
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  /* ==========================================================
     COMBAT ABILITIES
  ========================================================== */

  const useAbility = (ability) => {
    if (
      battleStatus !== "playing" ||
      submitting ||
      !answerResult
    ) {
      return;
    }

    if (ability === "special") {
      if (playerEnergy < 60) {
        setAbilityMessage("You need 60 energy for a special attack.");
        return;
      }

      setPlayerEnergy((previous) => previous - 60);

      setEnemyHealth((previous) =>
        Math.max(0, previous - 15)
      );

      playAttack("player");

      setCombatMessage("SPECIAL ATTACK!");

      setAbilityMessage("Special attack activated!");

      if (enemyHealth <= 15) {
        setBattleStatus("victory");
      }
    }

    if (ability === "defend") {
      setPlayerHealth((previous) =>
        Math.min(MAX_HEALTH, previous + 8)
      );

      setAbilityMessage("Defence restored a little health.");
      setCombatMessage("DEFENCE!");
    }

    if (ability === "dodge") {
      setPlayerEnergy((previous) =>
        Math.min(MAX_ENERGY, previous + 10)
      );

      setAbilityMessage("You recovered energy.");
      setCombatMessage("DODGE!");
    }

    window.setTimeout(() => {
      setAbilityMessage("");
    }, 2200);
  };

  /* ==========================================================
     RESTART
  ========================================================== */

  const restartBattle = () => {
    setGamePhase("setup");
    setBattleStatus("ready");
    setTimeRemaining(matchDuration);
    setPlayerHealth(MAX_HEALTH);
    setEnemyHealth(MAX_HEALTH);
    setPlayerEnergy(35);
    setEnemyEnergy(35);
    setScore(0);
    setStreak(0);
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setAnswerResult(null);
    setAttackAnimation("");
    setCombatMessage("The battle is about to begin.");
    setAbilityMessage("");
  };

  /* ==========================================================
     EXIT
  ========================================================== */

  const backToGames = () => {
    const params = new URLSearchParams();

    if (subject) params.set("subject", subject);
    if (topic) params.set("topic", topic);

    navigate(
      `/academy/student/games${
        params.toString() ? `?${params.toString()}` : ""
      }`
    );
  };

  /* ==========================================================
     LOADING SCREEN
  ========================================================== */

  if (loading) {
    return (
      <GameShell>
        <div className="flex min-h-screen flex-col items-center justify-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{
              repeat: Infinity,
              duration: 1.3,
              ease: "linear",
            }}
            className="mb-6 h-16 w-16 rounded-full border-4 border-white/10 border-t-cyan-400"
          />

          <h2 className="text-2xl font-black text-white">
            Preparing the Arena
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Loading combat challenges...
          </p>
        </div>
      </GameShell>
    );
  }

  /* ==========================================================
     ERROR SCREEN
  ========================================================== */

  if (error && !questions.length) {
    return (
      <GameShell>
        <div className="flex min-h-screen items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-[#101b2b] p-8 text-center">
            <AlertCircle
              size={48}
              className="mx-auto mb-5 text-red-400"
            />

            <h2 className="text-2xl font-black text-white">
              Unable to prepare battle
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              {error}
            </p>

            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <button
                onClick={loadQuestions}
                className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white"
              >
                Try again
              </button>

              <button
                onClick={backToGames}
                className="rounded-xl border border-white/10 px-5 py-3 font-bold text-white"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      </GameShell>
    );
  }

  /* ==========================================================
     INTRO SCREEN
  ========================================================== */

  if (gamePhase === "intro") {
    return (
      <GameShell>
        <GameExitButton onClick={backToGames} />

        <div className="flex min-h-screen items-center justify-center px-5 py-16">
          <div className="w-full max-w-5xl">
            <div className="mb-10 text-center">
              <div className="mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-red-400/30 bg-red-500/10">
                <Swords size={34} className="text-red-400" />
              </div>

              <p className="text-xs font-black uppercase tracking-[.35em] text-cyan-400">
                Scholiqen Gaming
              </p>

              <h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-6xl">
                BATTLE ARENA
              </h1>

              <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">
                Enter the arena, choose your fighter and face your opponent.
                Your knowledge gives you the power to win.
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
                {subject && <span>{subject}</span>}
                {topic && <span>· {topic}</span>}
                <span>· Solo Combat</span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <InstructionCard
                icon={<Swords size={23} />}
                number="01"
                title="Choose your fighter"
                description="Select a character and enter the arena with your player name."
              />

              <InstructionCard
                icon={<Target size={23} />}
                number="02"
                title="Answer to attack"
                description="Correct answers power your attacks. Wrong answers give your opponent an opening."
              />

              <InstructionCard
                icon={<ShieldCheck size={23} />}
                number="03"
                title="Survive and win"
                description="Protect your health, build energy and defeat your opponent before time runs out."
              />
            </div>

            <div className="mt-8 flex flex-col items-center gap-4">
              <button
                onClick={() => setGamePhase("setup")}
                className="flex min-w-[240px] items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 px-8 py-4 text-base font-black text-white shadow-xl shadow-red-950/40 transition hover:scale-[1.02]"
              >
                ENTER THE ARENA
                <ArrowRight size={20} />
              </button>

              <button
                onClick={() => setShowInstructions(true)}
                className="text-sm font-semibold text-slate-400 transition hover:text-white"
              >
                Read full instructions
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showInstructions && (
            <Modal onClose={() => setShowInstructions(false)}>
              <div className="max-h-[75vh] overflow-y-auto p-6 sm:p-8">
                <BookOpen className="mb-4 text-cyan-400" size={30} />

                <h2 className="text-2xl font-black text-white">
                  How to play
                </h2>

                <div className="mt-6 space-y-5 text-sm leading-7 text-slate-300">
                  <div>
                    <h3 className="font-black text-white">
                      1. Start the match
                    </h3>
                    Enter your player name, select a fighter, choose your
                    difficulty and set the match duration.
                  </div>

                  <div>
                    <h3 className="font-black text-white">
                      2. Answer battle challenges
                    </h3>
                    A question appears during combat. Choose the correct
                    answer to make your fighter attack.
                  </div>

                  <div>
                    <h3 className="font-black text-white">
                      3. Build your energy
                    </h3>
                    Correct answers increase your energy. Use your special
                    attack when you have enough energy.
                  </div>

                  <div>
                    <h3 className="font-black text-white">
                      4. Protect your health
                    </h3>
                    Wrong answers allow the opponent to counterattack.
                    Defend and dodge to manage your fighter.
                  </div>

                  <div>
                    <h3 className="font-black text-white">
                      5. Win the battle
                    </h3>
                    Reduce the opponent's health to zero, or have more health
                    remaining when the match timer ends.
                  </div>
                </div>

                <button
                  onClick={() => setShowInstructions(false)}
                  className="mt-7 w-full rounded-xl bg-cyan-600 px-5 py-3 font-black text-white"
                >
                  I UNDERSTAND
                </button>
              </div>
            </Modal>
          )}
        </AnimatePresence>
      </GameShell>
    );
  }

  /* ==========================================================
     PLAYER SETUP
  ========================================================== */

  if (gamePhase === "setup") {
    return (
      <GameShell>
        <GameExitButton onClick={backToGames} />

        <div className="mx-auto min-h-screen w-full max-w-6xl px-5 pb-16 pt-20">
          <div className="mb-8">
            <p className="text-xs font-black uppercase tracking-[.3em] text-cyan-400">
              Battle configuration
            </p>

            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">
              Prepare your fighter
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Set up your player before entering combat.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-black text-white">
                  Choose your character
                </h2>

                <span className="text-xs text-slate-500">
                  Select one fighter
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {CHARACTERS.map((character) => {
                  const active =
                    selectedCharacter === character.id;

                  return (
                    <button
                      key={character.id}
                      onClick={() =>
                        setSelectedCharacter(character.id)
                      }
                      className={`relative overflow-hidden rounded-2xl border p-4 text-left transition ${
                        active
                          ? "border-cyan-400 bg-cyan-500/10"
                          : "border-white/10 bg-[#101b2b] hover:border-white/30"
                      }`}
                    >
                      {active && (
                        <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-cyan-500 text-white">
                          <Check size={14} />
                        </span>
                      )}

                      <div
                        className="mb-4 flex h-20 items-center justify-center rounded-xl text-5xl"
                        style={{
                          background: `radial-gradient(circle, ${character.glow}, transparent 75%)`,
                          color: character.color,
                        }}
                      >
                        {character.symbol}
                      </div>

                      <h3 className="font-black text-white">
                        {character.name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        {character.title}
                      </p>

                      <p className="mt-3 text-xs leading-5 text-slate-500">
                        {character.description}
                      </p>

                      <span
                        className="mt-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-black"
                        style={{
                          color: character.color,
                          background: `${character.color}18`,
                        }}
                      >
                        {character.bonus}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-5">
              <div className="rounded-2xl border border-white/10 bg-[#101b2b] p-5">
                <div className="mb-4 flex items-center gap-2">
                  <User size={18} className="text-cyan-400" />
                  <h2 className="font-black text-white">
                    Player identity
                  </h2>
                </div>

                <label className="mb-2 block text-xs font-bold text-slate-400">
                  PLAYER USERNAME
                </label>

                <input
                  value={playerName}
                  onChange={(event) =>
                    setPlayerName(event.target.value)
                  }
                  maxLength={24}
                  placeholder="Enter your fighter name"
                  className="w-full rounded-xl border border-white/10 bg-[#07111f] px-4 py-3 text-sm font-semibold text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-400"
                />
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#101b2b] p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Settings size={18} className="text-cyan-400" />
                  <h2 className="font-black text-white">
                    Match settings
                  </h2>
                </div>

                <label className="mb-2 block text-xs font-bold text-slate-400">
                  DIFFICULTY
                </label>

                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(DIFFICULTY_SETTINGS).map(
                    ([key, value]) => (
                      <button
                        key={key}
                        onClick={() => setSelectedDifficulty(key)}
                        className={`rounded-xl border px-3 py-3 text-sm font-bold transition ${
                          selectedDifficulty === key
                            ? "border-cyan-400 bg-cyan-500/10 text-cyan-300"
                            : "border-white/10 bg-[#07111f] text-slate-400 hover:text-white"
                        }`}
                      >
                        {value.label}
                      </button>
                    )
                  )}
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-500">
                  {difficultySettings.description}
                </p>

                <div className="mb-2 mt-6 flex items-center gap-2">
                  <Timer size={16} className="text-cyan-400" />
                  <label className="text-xs font-bold text-slate-400">
                    MATCH DURATION
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {MATCH_DURATIONS.map((duration) => (
                    <button
                      key={duration.value}
                      onClick={() =>
                        setMatchDuration(duration.value)
                      }
                      className={`rounded-xl border px-3 py-3 text-sm font-bold transition ${
                        matchDuration === duration.value
                          ? "border-cyan-400 bg-cyan-500/10 text-cyan-300"
                          : "border-white/10 bg-[#07111f] text-slate-400 hover:text-white"
                      }`}
                    >
                      {duration.label}
                    </button>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">
                      Battle sound
                    </p>
                    <p className="text-xs text-slate-500">
                      Sound effects setting
                    </p>
                  </div>

                  <button
                    onClick={() =>
                      setSoundEnabled((previous) => !previous)
                    }
                    className="rounded-xl border border-white/10 bg-[#07111f] p-3 text-white"
                  >
                    {soundEnabled ? (
                      <Volume2 size={18} />
                    ) : (
                      <VolumeX size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-500/[.06] p-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-3xl"
                    style={{
                      background: `${selectedFighter.color}20`,
                      color: selectedFighter.color,
                    }}
                  >
                    {selectedFighter.symbol}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-500">
                      SELECTED FIGHTER
                    </p>
                    <p className="font-black text-white">
                      {selectedFighter.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {selectedFighter.bonus}
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <p className="text-sm text-red-400">{error}</p>
              )}

              <button
                onClick={startBattle}
                disabled={!playerName.trim()}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-red-600 to-orange-500 px-6 py-4 font-black text-white shadow-xl shadow-red-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Swords size={20} />
                START BATTLE
              </button>

              <button
                onClick={() => setGamePhase("intro")}
                className="w-full py-2 text-sm font-semibold text-slate-500 hover:text-white"
              >
                Back to introduction
              </button>
            </section>
          </div>
        </div>
      </GameShell>
    );
  }

  /* ==========================================================
     MATCH COMPLETED BY TIMER
  ========================================================== */

  if (battleStatus === "completed") {
    return (
      <GameShell>
        <ResultScreen
          title="DRAW!"
          description="Time is up. Both fighters finished with equal health."
          score={score}
          playerHealth={playerHealth}
          enemyHealth={enemyHealth}
          onRestart={restartBattle}
          onExit={backToGames}
        />
      </GameShell>
    );
  }

  /* ==========================================================
     VICTORY / DEFEAT
  ========================================================== */

  if (isFinished) {
    return (
      <GameShell>
        <ResultScreen
          title={isVictory ? "VICTORY!" : "DEFEATED"}
          description={
            isVictory
              ? "You defeated your opponent. You are the champion of this arena."
              : "Your opponent won this match. Train your skills and fight again."
          }
          score={score}
          playerHealth={playerHealth}
          enemyHealth={enemyHealth}
          onRestart={restartBattle}
          onExit={backToGames}
          victory={isVictory}
        />
      </GameShell>
    );
  }

  /* ==========================================================
     MAIN COMBAT SCREEN
  ========================================================== */

  return (
    <GameShell>
      <div className="relative flex min-h-screen flex-col overflow-hidden">
        {/* TOP HUD */}

        <header className="relative z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#070d18]/90 px-4 py-3 backdrop-blur-xl sm:px-7">
          <button
            onClick={backToGames}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-black text-white transition hover:bg-white/10"
          >
            <ArrowLeft size={16} />
            EXIT BATTLE
          </button>

          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
              <Swords size={19} className="text-red-400" />
              <span className="text-xs font-black tracking-[.25em] text-white sm:text-sm">
                SCHOLIQEN
              </span>
            </div>
            <p className="mt-1 text-[9px] font-bold tracking-[.25em] text-slate-500">
              BATTLE ARENA
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                setSoundEnabled((previous) => !previous)
              }
              className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-white"
            >
              {soundEnabled ? (
                <Volume2 size={17} />
              ) : (
                <VolumeX size={17} />
              )}
            </button>

            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                timeRemaining <= 30
                  ? "border-red-400/40 bg-red-500/10 text-red-300"
                  : "border-white/10 bg-white/5 text-white"
              }`}
            >
              <Clock3 size={16} />
              <span className="font-mono text-sm font-black tabular-nums">
                {formatTime(timeRemaining)}
              </span>
            </div>
          </div>
        </header>

        {/* FIGHTER STATUS */}

        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-white/5 bg-[#0a1422] px-4 py-4 sm:px-8">
          <FighterStatus
            name={playerName}
            character={selectedFighter}
            health={playerHealth}
            energy={playerEnergy}
            side="left"
          />

          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black tracking-[.25em] text-red-400">
              VS
            </span>
            <span className="mt-1 text-[9px] text-slate-600">
              {difficultySettings.label.toUpperCase()}
            </span>
          </div>

          <FighterStatus
            name="Arena Opponent"
            character={{
              name: "Rival",
              symbol: "☠",
              color: "#ef4444",
            }}
            health={enemyHealth}
            energy={enemyEnergy}
            side="right"
          />
        </div>

        {/* BATTLEFIELD */}

        <main className="relative flex min-h-[440px] flex-1 flex-col overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(36,70,105,.45),transparent_55%),linear-gradient(180deg,#101e30_0%,#111827_48%,#080d17_100%)]" />

          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,.6))]" />

          <div className="absolute left-1/2 top-0 h-full w-px bg-gradient-to-b from-transparent via-white/10 to-transparent" />

          <div className="absolute left-[12%] top-[15%] h-40 w-40 rounded-full bg-blue-500/10 blur-[80px]" />
          <div className="absolute right-[12%] top-[15%] h-40 w-40 rounded-full bg-red-500/10 blur-[80px]" />

          <div className="relative z-10 flex items-center justify-center pt-5">
            <motion.div
              key={combatMessage}
              initial={{ opacity: 0, scale: 1.4, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="rounded-full border border-white/10 bg-black/30 px-5 py-2 text-[10px] font-black tracking-[.3em] text-yellow-300 backdrop-blur-md sm:text-xs"
            >
              {combatMessage}
            </motion.div>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-end justify-between px-5 pb-8 pt-8 sm:px-14 sm:pb-12">
            <CombatCharacter
              name={playerName}
              character={selectedFighter}
              side="left"
              attacking={attackAnimation === "player"}
              damaged={attackAnimation === "enemy"}
              health={playerHealth}
            />

            <div className="absolute left-1/2 top-[54%] z-10 -translate-x-1/2 -translate-y-1/2">
              <motion.div
                animate={{
                  scale: attackAnimation ? [1, 1.35, 1] : 1,
                  opacity: attackAnimation ? [0.5, 1, 0.5] : 0.65,
                }}
                transition={{ duration: 0.6 }}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-red-400/30 bg-black/50 text-sm font-black italic text-red-400 sm:h-16 sm:w-16 sm:text-xl"
              >
                VS
              </motion.div>
            </div>

            <CombatCharacter
              name="COMPUTER"
              character={{
                id: "rival",
                name: "Rival",
                symbol: "☠",
                color: "#ef4444",
                glow: "rgba(239,68,68,.35)",
              }}
              side="right"
              attacking={attackAnimation === "enemy"}
              damaged={attackAnimation === "player"}
              health={enemyHealth}
            />
          </div>

          {/* ATTACK IMPACT */}

          <AnimatePresence>
            {attackAnimation && (
              <motion.div
                initial={{ opacity: 0, scale: 0.3 }}
                animate={{ opacity: [0, 1, 0], scale: [0.3, 1.4, 2] }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
              >
                <Sparkles
                  size={70}
                  className={
                    attackAnimation === "player"
                      ? "text-cyan-300"
                      : "text-red-400"
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* QUESTION AND COMBAT CONTROLS */}

        <section className="relative z-20 border-t border-white/10 bg-[#080e19]/95 px-4 pb-5 pt-4 backdrop-blur-xl sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Target size={16} className="text-cyan-400" />
                <span className="text-[10px] font-black tracking-[.2em] text-cyan-300">
                  BATTLE CHALLENGE
                </span>
              </div>

              <span className="text-[10px] font-bold text-slate-500">
                {subject || "GENERAL PRACTICE"}
                {topic ? ` · ${topic}` : ""}
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_210px]">
              <div>
                <h2 className="mb-4 text-base font-black leading-relaxed text-white sm:text-lg">
                  {getQuestionText(currentQuestion)}
                </h2>

                <div className="grid gap-2 sm:grid-cols-2">
                  {currentOptions.map((option, index) => {
                    const selected =
                      selectedAnswer === option.value;

                    return (
                      <button
                        key={`${option.label}-${index}`}
                        disabled={submitting || !!answerResult}
                        onClick={() => submitAnswer(option)}
                        className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${
                          selected
                            ? answerResult?.correct
                              ? "border-green-400 bg-green-500/10 text-green-200"
                              : "border-red-400 bg-red-500/10 text-red-200"
                            : "border-white/10 bg-white/[.035] text-slate-300 hover:border-cyan-400/50 hover:bg-cyan-500/10"
                        } disabled:cursor-not-allowed`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[10px] font-black text-cyan-300">
                          {option.label}
                        </span>

                        <span className="flex-1">
                          {option.value}
                        </span>

                        {selected && answerResult?.correct && (
                          <CheckCircle2
                            size={17}
                            className="text-green-400"
                          />
                        )}

                        {selected &&
                          answerResult &&
                          !answerResult.correct && (
                            <XCircle
                              size={17}
                              className="text-red-400"
                            />
                          )}
                      </button>
                    );
                  })}
                </div>

                {answerResult && (
                  <div
                    className={`mt-3 rounded-xl border p-3 ${
                      answerResult.correct
                        ? "border-green-400/20 bg-green-500/10"
                        : "border-red-400/20 bg-red-500/10"
                    }`}
                  >
                    <p
                      className={`text-xs font-black ${
                        answerResult.correct
                          ? "text-green-300"
                          : "text-red-300"
                      }`}
                    >
                      {answerResult.correct
                        ? "CORRECT — YOUR ATTACK LANDED!"
                        : "WRONG — YOUR OPPONENT COUNTERATTACKED!"}
                    </p>

                    {answerResult.explanation && (
                      <p className="mt-2 text-xs leading-5 text-slate-300">
                        {answerResult.explanation}
                      </p>
                    )}

                    {abilityMessage && (
                      <p className="mt-2 text-xs font-bold text-cyan-300">
                        {abilityMessage}
                      </p>
                    )}

                    {!isFinished && (
                      <button
                        onClick={advanceQuestion}
                        className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-black text-white hover:bg-cyan-500"
                      >
                        CONTINUE FIGHTING
                        <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                )}

                {submitting && (
                  <p className="mt-3 text-xs font-bold text-cyan-300">
                    Processing combat move...
                  </p>
                )}

                {error && (
                  <p className="mt-3 flex items-center gap-2 text-xs text-red-400">
                    <AlertCircle size={14} />
                    {error}
                  </p>
                )}
              </div>

              {/* COMBAT ABILITIES */}

              <div className="rounded-2xl border border-white/10 bg-white/[.03] p-3">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[10px] font-black tracking-widest text-slate-400">
                    COMBAT MOVES
                  </span>
                  <Zap size={15} className="text-yellow-400" />
                </div>

                <div className="space-y-2">
                  <AbilityButton
                    icon={<Zap size={16} />}
                    title="Special"
                    detail="60 energy"
                    color="purple"
                    disabled={
                      playerEnergy < 60 ||
                      !answerResult ||
                      submitting
                    }
                    onClick={() => useAbility("special")}
                  />

                  <AbilityButton
                    icon={<ShieldCheck size={16} />}
                    title="Defend"
                    detail="Restore health"
                    color="blue"
                    disabled={
                      !answerResult ||
                      submitting ||
                      playerHealth >= MAX_HEALTH
                    }
                    onClick={() => useAbility("defend")}
                  />

                  <AbilityButton
                    icon={<Wind size={16} />}
                    title="Dodge"
                    detail="Recover energy"
                    color="green"
                    disabled={!answerResult || submitting}
                    onClick={() => useAbility("dodge")}
                  />
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between text-[10px] font-bold">
                    <span className="text-slate-500">YOUR ENERGY</span>
                    <span className="text-cyan-300">
                      {playerEnergy}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-black/50">
                    <motion.div
                      animate={{ width: `${playerEnergy}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-300"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </GameShell>
  );
}

/* ============================================================
   FULLSCREEN GAME SHELL
============================================================ */

function GameShell({ children }) {
  return (
    <div
      className="fixed inset-0 z-[99999] h-[100dvh] w-screen overflow-y-auto overflow-x-hidden bg-[#070d18] text-white"
      style={{
        isolation: "isolate",
        overscrollBehavior: "none",
      }}
    >
      {children}
    </div>
  );
}

/* ============================================================
   EXIT BUTTON
============================================================ */

function GameExitButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="absolute left-4 top-4 z-50 flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-xs font-black text-white backdrop-blur-md transition hover:bg-white/10 sm:left-7 sm:top-6"
    >
      <ArrowLeft size={16} />
      EXIT BATTLE
    </button>
  );
}

/* ============================================================
   INTRO INSTRUCTION CARD
============================================================ */

function InstructionCard({
  icon,
  number,
  title,
  description,
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#101b2b] p-5">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
          {icon}
        </div>

        <span className="text-xs font-black tracking-widest text-slate-600">
          {number}
        </span>
      </div>

      <h3 className="font-black text-white">{title}</h3>

      <p className="mt-2 text-sm leading-6 text-slate-400">
        {description}
      </p>
    </div>
  );
}

/* ============================================================
   MODAL
============================================================ */

function Modal({ children, onClose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 15 }}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#101b2b] shadow-2xl"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ============================================================
   FIGHTER STATUS HUD
============================================================ */

function FighterStatus({
  name,
  character,
  health,
  energy,
  side,
}) {
  const percentage = Math.max(
    0,
    Math.min(100, health)
  );

  const right = side === "right";

  return (
    <div className={right ? "text-right" : "text-left"}>
      <div
        className={`mb-2 flex items-center gap-2 ${
          right ? "justify-end" : "justify-start"
        }`}
      >
        {!right && (
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-xl"
            style={{
              color: character.color,
              background: `${character.color}20`,
            }}
          >
            {character.symbol}
          </div>
        )}

        <div className="min-w-0">
          <p className="max-w-[150px] truncate text-xs font-black text-white sm:text-sm">
            {name}
          </p>
          <p className="text-[9px] font-bold tracking-widest text-slate-500">
            {character.name.toUpperCase()}
          </p>
        </div>

        {right && (
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-xl"
            style={{
              color: character.color,
              background: `${character.color}20`,
            }}
          >
            {character.symbol}
          </div>
        )}
      </div>

      <div className="mb-1 flex items-center justify-between text-[9px] font-black">
        <span className="text-slate-500">HEALTH</span>
        <span className="text-white">{health}%</span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-black/60">
        <motion.div
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5 }}
          className={`h-full rounded-full ${
            right
              ? "bg-gradient-to-r from-orange-500 to-red-600"
              : "bg-gradient-to-r from-cyan-400 to-blue-600"
          }`}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-[9px] font-bold text-slate-500">
        <span>ENERGY</span>
        <span>{energy}%</span>
      </div>

      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/60">
        <motion.div
          animate={{ width: `${energy}%` }}
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
        />
      </div>
    </div>
  );
}

/* ============================================================
   COMBAT CHARACTER
============================================================ */

function CombatCharacter({
  name,
  character,
  side,
  attacking,
  damaged,
  health,
}) {
  const left = side === "left";

  return (
    <div className={`relative w-[42%] max-w-[260px] text-center ${
      left ? "mr-auto" : "ml-auto"
    }`}>
      <motion.div
        animate={
          attacking
            ? {
                x: left ? [0, 100, 0] : [0, -100, 0],
                rotate: left ? [0, -8, 0] : [0, 8, 0],
                scale: [1, 1.08, 1],
              }
            : damaged
            ? {
                x: [0, left ? -15 : 15, left ? 10 : -10, 0],
                opacity: [1, 0.55, 1],
              }
            : {
                y: [0, -7, 0],
                rotate: left ? [-1, 1, -1] : [1, -1, 1],
              }
        }
        transition={{
          duration: attacking || damaged ? 0.65 : 2.4,
          repeat: attacking || damaged ? 0 : Infinity,
          ease: "easeInOut",
        }}
        className="relative mx-auto flex aspect-[.8] w-full max-w-[180px] items-center justify-center"
      >
        <div
          className="absolute inset-[8%] rounded-full blur-3xl"
          style={{
            background: character.glow || `${character.color}55`,
          }}
        />

        <div
          className="relative flex h-[85%] w-[75%] flex-col items-center justify-center rounded-[45%_45%_25%_25%] border-2 shadow-2xl"
          style={{
            borderColor: `${character.color}90`,
            background: `linear-gradient(155deg, ${character.color}55, #0a1220 75%)`,
            boxShadow: `0 0 50px ${character.glow || `${character.color}30`}`,
          }}
        >
          <div
            className="absolute left-1/2 top-[12%] h-[29%] w-[52%] -translate-x-1/2 rounded-[45%] border border-white/20"
            style={{
              background: `linear-gradient(145deg, ${character.color}, #111827)`,
            }}
          />

          <div className="absolute left-1/2 top-[24%] z-10 flex -translate-x-1/2 gap-3">
            <span className="h-1.5 w-2 rounded-full bg-cyan-200 shadow-[0_0_9px_#67e8f9]" />
            <span className="h-1.5 w-2 rounded-full bg-cyan-200 shadow-[0_0_9px_#67e8f9]" />
          </div>

          <div
            className="absolute bottom-[12%] left-[12%] right-[12%] flex h-[43%] items-center justify-center rounded-t-[40%] border border-white/10"
            style={{
              background: `linear-gradient(180deg, ${character.color}80, #0b1422)`,
            }}
          >
            <span
              className="text-4xl drop-shadow-2xl sm:text-6xl"
              style={{
                filter: `drop-shadow(0 0 12px ${character.glow})`,
              }}
            >
              {character.symbol}
            </span>
          </div>

          <div
            className="absolute -bottom-[2%] left-[16%] h-[18%] w-[22%] rounded-full"
            style={{ background: character.color }}
          />

          <div
            className="absolute -bottom-[2%] right-[16%] h-[18%] w-[22%] rounded-full"
            style={{ background: character.color }}
          />
        </div>

        {attacking && (
          <motion.div
            initial={{ opacity: 0, scale: 0.4, rotate: -40 }}
            animate={{ opacity: [0, 1, 0], scale: [0.4, 1.5, 1.8] }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <Zap size={75} className="text-yellow-300" />
          </motion.div>
        )}

        {damaged && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.8, 0] }}
            className="absolute inset-0 rounded-3xl bg-red-500/40"
          />
        )}
      </motion.div>

      <p className="mt-1 truncate text-[10px] font-black tracking-widest text-white sm:text-xs">
        {name}
      </p>

      <p className="mt-1 text-[9px] font-bold text-slate-500">
        {health}% HEALTH
      </p>
    </div>
  );
}

/* ============================================================
   ABILITY BUTTON
============================================================ */

function AbilityButton({
  icon,
  title,
  detail,
  color,
  disabled,
  onClick,
}) {
  const colors = {
    purple: "border-purple-400/20 bg-purple-500/10 text-purple-300",
    blue: "border-blue-400/20 bg-blue-500/10 text-blue-300",
    green: "border-green-400/20 bg-green-500/10 text-green-300",
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-2 rounded-xl border p-2.5 text-left transition hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-30 ${colors[color]}`}
    >
      {icon}

      <span className="min-w-0 flex-1">
        <span className="block text-xs font-black">{title}</span>
        <span className="mt-0.5 block text-[9px] opacity-60">
          {detail}
        </span>
      </span>
    </button>
  );
}

/* ============================================================
   RESULT SCREEN
============================================================ */

function ResultScreen({
  title,
  description,
  score,
  playerHealth,
  enemyHealth,
  onRestart,
  onExit,
  victory,
}) {
  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-16">
      <motion.div
        initial={{ opacity: 0, scale: 0.88, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#101b2b] p-7 text-center shadow-2xl sm:p-10"
      >
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-yellow-400/20 bg-yellow-500/10">
          {victory ? (
            <Trophy size={42} className="text-yellow-400" />
          ) : (
            <Swords size={42} className="text-red-400" />
          )}
        </div>

        <p className="text-xs font-black tracking-[.3em] text-cyan-400">
          SCHOLIQEN BATTLE ARENA
        </p>

        <h1 className="mt-3 text-4xl font-black text-white sm:text-5xl">
          {title}
        </h1>

        <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-slate-400">
          {description}
        </p>

        <div className="my-8 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/5 p-4">
            <Trophy className="mx-auto mb-2 text-yellow-400" size={19} />
            <p className="text-xl font-black text-white">{score}</p>
            <p className="mt-1 text-[9px] font-bold text-slate-500">
              SCORE
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 p-4">
            <Heart className="mx-auto mb-2 text-cyan-400" size={19} />
            <p className="text-xl font-black text-white">
              {playerHealth}%
            </p>
            <p className="mt-1 text-[9px] font-bold text-slate-500">
              YOUR HEALTH
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 p-4">
            <Shield className="mx-auto mb-2 text-red-400" size={19} />
            <p className="text-xl font-black text-white">
              {enemyHealth}%
            </p>
            <p className="mt-1 text-[9px] font-bold text-slate-500">
              ENEMY HEALTH
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            onClick={onRestart}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 px-5 py-3.5 font-black text-white"
          >
            <RotateCcw size={17} />
            REMATCH
          </button>

          <button
            onClick={onExit}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3.5 font-black text-white"
          >
            EXIT ARENA
          </button>
        </div>
      </motion.div>
    </div>
  );
}
