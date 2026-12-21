
import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CarFront,
  Castle,
  CheckCircle2,
  Gamepad2,
  Globe2,
  Loader2,
  LockKeyhole,
  Rocket,
  Swords,
  Users,
  X,
  Sparkles,
  Shield,
  Zap,
  Crosshair,
  Puzzle,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

/* ============================================================
   API CONFIGURATION
============================================================ */

const API_BASE = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const API_ROOT = `${API_BASE}/api/academy`;

/* ============================================================
   STUDENT SESSION
============================================================ */

const getStudentSession = () => {
  const tokenKeys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
    "scholiqen_auth_token",
  ];

  const userKeys = [
    "scholiqen_academy_user",
    "scholiqen_current_user",
    "scholiqen_user",
    "student",
  ];

  let token = "";
  let student = null;

  for (const key of tokenKeys) {
    const value = localStorage.getItem(key);

    if (value) {
      token = value;
      break;
    }
  }

  for (const key of userKeys) {
    try {
      const value = localStorage.getItem(key);

      if (value) {
        student = JSON.parse(value);
        break;
      }
    } catch {
      // Ignore invalid stored values.
    }
  }

  return { token, student };
};

/* ============================================================
   API REQUEST
============================================================ */

const apiRequest = async (path, options = {}) => {
  const { token, student } = getStudentSession();

  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  if (
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["x-academy-token"] = token;
    headers["x-student-token"] = token;
  }

  const reference =
    student?.studentReference ||
    student?.student_reference ||
    student?.studentId ||
    student?.student_id ||
    student?.reference ||
    "";

  if (reference) {
    headers["x-student-reference"] = reference;
  }

  const response = await fetch(`${API_ROOT}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message ||
      data.error ||
      `Request failed (${response.status}).`
    );
  }

  return data;
};

/* ============================================================
   GAME WORLDS
============================================================ */

const GAME_WORLDS = [
  {
    id: "battle-arena",
    title: "Battle Arena",
    category: "COMBAT",
    description:
      "Enter the arena, answer correctly and defeat your opponent.",
    image:
      "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200",
    icon: Swords,
    tag: "ACTION",
  },
  {
    id: "turbo-race",
    title: "Turbo Race",
    category: "RACING",
    description:
      "Race through challenges and use your knowledge to reach the finish.",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1200",
    icon: CarFront,
    tag: "SPEED",
  },
  {
    id: "fortress-guardians",
    title: "Fortress Guardians",
    category: "STRATEGY",
    description:
      "Protect your fortress by solving questions and making smart moves.",
    image:
      "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200",
    icon: Castle,
    tag: "STRATEGY",
  },
  {
    id: "space-mission",
    title: "Space Mission",
    category: "EXPLORATION",
    description:
      "Explore the universe and complete knowledge missions.",
    image:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200",
    icon: Rocket,
    tag: "MISSION",
  },
  {
    id: "escape-protocol",
    title: "Escape Protocol",
    category: "PUZZLE",
    description:
      "Solve challenging questions, unlock clues and escape.",
    image:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200",
    icon: Puzzle,
    tag: "PUZZLE",
  },
  {
    id: "boss-rush",
    title: "Boss Rush",
    category: "BOSS BATTLES",
    description:
      "Face powerful opponents and prove your mastery.",
    image:
      "https://images.unsplash.com/photo-1547394765-185e1e68f34e?w=1200",
    icon: Crosshair,
    tag: "BOSS FIGHT",
  },
];

/* ============================================================
   URL HELPER
============================================================ */

const buildGameQuery = ({
  game,
  mode,
  subject,
  topic,
  difficulty,
}) => {
  const params = new URLSearchParams();

  if (game) params.set("game", game);
  if (mode) params.set("mode", mode);
  if (subject) params.set("subject", subject);
  if (topic) params.set("topic", topic);
  if (difficulty) params.set("difficulty", difficulty);

  return params.toString();
};

/* ============================================================
   GAME WORLD CARD
============================================================ */

function GameWorldCard({ game, onClick, index }) {
  const Icon = game.icon;

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      className="group relative min-h-[270px] overflow-hidden rounded-[26px] border border-white/10 bg-slate-950 text-left shadow-xl"
    >
      <img
        src={game.image}
        alt={game.title}
        className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-[#020817] via-[#071426]/55 to-transparent" />

      <div className="absolute left-5 top-5">
        <span className="rounded-full border border-white/20 bg-black/30 px-3 py-1.5 text-[9px] font-black tracking-[0.16em] text-white backdrop-blur">
          {game.tag}
        </span>
      </div>

      <div className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-white/10 text-white backdrop-blur">
        <Icon size={21} />
      </div>

      <div className="absolute inset-x-0 bottom-0 p-5">
        <div className="text-[10px] font-black tracking-[0.2em] text-blue-300">
          {game.category}
        </div>

        <h3 className="mt-2 text-2xl font-black text-white">
          {game.title}
        </h3>

        <p className="mt-2 max-w-sm text-xs leading-5 text-white/70">
          {game.description}
        </p>

        <div className="mt-5 flex items-center justify-between">
          <span className="text-xs font-extrabold text-white">
            Choose game
          </span>

          <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-950 transition group-hover:bg-blue-500 group-hover:text-white">
            <ArrowRight size={17} />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

/* ============================================================
   MODE CARD
============================================================ */

function ModeCard({
  icon: Icon,
  title,
  description,
  eyebrow,
  action,
  tone,
  onClick,
}) {
  const tones = {
    blue: "from-blue-700 to-indigo-950",
    violet: "from-violet-700 to-purple-950",
    dark: "from-slate-800 to-slate-950",
  };

  return (
    <motion.button
      type="button"
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.985 }}
      onClick={onClick}
      className={`group relative flex min-h-[230px] flex-col overflow-hidden rounded-[26px] bg-gradient-to-br ${tones[tone]} p-6 text-left text-white shadow-xl`}
    >
      <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full border border-white/10 bg-white/[0.04] transition duration-500 group-hover:scale-125" />

      <div className="relative flex items-center justify-between">
        <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10">
          <Icon size={25} />
        </span>

        <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[9px] font-black tracking-[0.15em] text-white/80">
          {eyebrow}
        </span>
      </div>

      <div className="relative mt-7">
        <h3 className="text-2xl font-black">{title}</h3>

        <p className="mt-2 max-w-xs text-xs leading-5 text-white/70">
          {description}
        </p>
      </div>

      <div className="relative mt-auto flex items-center justify-between pt-6">
        <span className="text-xs font-extrabold">{action}</span>

        <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-slate-950 transition group-hover:bg-blue-400 group-hover:text-white">
          <ArrowRight size={17} />
        </span>
      </div>
    </motion.button>
  );
}

/* ============================================================
   PRIVATE ROOM MODAL
============================================================ */

function JoinRoomModal({
  open,
  onClose,
  onJoin,
  joining,
  error,
}) {
  const [code, setCode] = useState("");

  useEffect(() => {
    if (open) {
      setCode("");
    }
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.97 }}
            className="w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10px] font-black tracking-[0.2em] text-violet-700">
                  PRIVATE MULTIPLAYER
                </div>

                <h2 className="mt-2 text-2xl font-black text-slate-950">
                  Join a room
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Enter the room code shared by your host.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={20} />
              </button>
            </div>

            <form
              className="mt-7"
              onSubmit={(event) => {
                event.preventDefault();
                onJoin(code.trim().toUpperCase());
              }}
            >
              <label className="mb-2 block text-xs font-black text-slate-700">
                ROOM CODE
              </label>

              <input
                autoFocus
                value={code}
                onChange={(event) => {
                  setCode(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9-]/g, "")
                      .slice(0, 12)
                  );
                }}
                placeholder="ENTER ROOM CODE"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-5 text-center text-xl font-black tracking-[0.2em] text-slate-950 outline-none transition focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100"
              />

              {error && (
                <p className="mt-3 text-xs font-semibold text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={code.trim().length < 4 || joining}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-700 px-4 py-4 text-sm font-black text-white shadow-lg shadow-violet-200 transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {joining ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <LockKeyhole size={18} />
                )}

                {joining ? "Joining room..." : "Join private game"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================
   PUBLIC MULTIPLAYER PANEL
============================================================ */

function PublicMultiplayerPanel({ onBack }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[28px] border border-blue-100 bg-white p-7 shadow-sm sm:p-10"
    >
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-blue-50 text-blue-700">
        <Globe2 size={30} />
      </div>

      <div className="mt-5 text-center">
        <div className="text-[10px] font-black tracking-[0.2em] text-blue-700">
          PUBLIC MULTIPLAYER
        </div>

        <h2 className="mt-2 text-2xl font-black text-slate-950">
          Play against other students
        </h2>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
          Public matchmaking lets students find opponents and play
          together. The old published-competitions list is not
          displayed here.
        </p>

        <div className="mx-auto mt-6 flex max-w-md items-center justify-center gap-3 rounded-2xl bg-blue-50 p-4 text-left">
          <Users className="shrink-0 text-blue-700" size={22} />

          <div>
            <div className="text-sm font-black text-slate-900">
              Multiplayer matchmaking
            </div>

            <div className="mt-1 text-xs leading-5 text-slate-500">
              Connect this mode to the existing public matchmaking
              service to find and join opponents.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-black text-white transition hover:bg-slate-700"
        >
          <ArrowLeft size={15} />
          Back to game modes
        </button>
      </div>
    </motion.div>
  );
}

/* ============================================================
   MAIN STUDENT GAME ARENA
============================================================ */

export default function StudentGameArena() {
  const navigate = useNavigate();
  const location = useLocation();

  const navigationState = location.state || {};
  const resource = navigationState.resource || {};

  const searchParams = new URLSearchParams(location.search);

  const subject =
    searchParams.get("subject") ||
    navigationState.subject?.name ||
    navigationState.subject ||
    resource.subject ||
    "";

  const topic =
    searchParams.get("topic") ||
    navigationState.topic?.name ||
    navigationState.topic ||
    resource.topic ||
    "";

  const [selectedGame, setSelectedGame] = useState(null);
  const [selectedMode, setSelectedMode] = useState("");
  const [joinOpen, setJoinOpen] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [publicPanelOpen, setPublicPanelOpen] = useState(false);

  /* ============================================================
     SOLO PRACTICE
     IMPORTANT:
     Do not pass the game object through navigate state.
     Lucide icon components cannot be cloned by pushState.
  ============================================================ */

  const startSoloPractice = (game) => {
    if (!game) return;

    const query = buildGameQuery({
      game: game.id,
      mode: "solo",
      subject,
      topic,
      difficulty: "normal",
    });

    navigate(`/academy/student/games/solo?${query}`);
  };

  /* ============================================================
     PUBLIC MULTIPLAYER
  ============================================================ */

  const openPublicMultiplayer = () => {
    setSelectedMode("public");
    setPublicPanelOpen(true);
  };

  /* ============================================================
     PRIVATE ROOM
  ============================================================ */

  const choosePrivateRoom = () => {
    setSelectedMode("private");
    setJoinError("");
    setJoinOpen(true);
  };

  const joinPrivateRoom = async (roomCode) => {
    setJoining(true);
    setJoinError("");

    try {
      const data = await apiRequest(
        "/student/games/rooms/join",
        {
          method: "POST",
          body: JSON.stringify({
            roomCode,
            game: selectedGame?.id || "",
            subject,
            topic,
          }),
        }
      );

      const room = data.room || data;

      const roomId =
        room.id ||
        room.roomId ||
        room.room_id;

      if (!roomId) {
        throw new Error(
          "The server did not return a valid room."
        );
      }

      setJoinOpen(false);

      const query = buildGameQuery({
        game: selectedGame?.id,
        mode: "private",
        subject,
        topic,
      });

      navigate(
        `/academy/student/games/room/${encodeURIComponent(roomId)}?${query}`
      );
    } catch (error) {
      setJoinError(
        error.message || "Could not join this room."
      );
    } finally {
      setJoining(false);
    }
  };

  /* ============================================================
     BACK / RESET HANDLERS
  ============================================================ */

  const backToGameWorlds = () => {
    setSelectedGame(null);
    setSelectedMode("");
    setPublicPanelOpen(false);
    setJoinOpen(false);
    setJoinError("");
  };

  const backToModes = () => {
    setSelectedMode("");
    setPublicPanelOpen(false);
    setJoinOpen(false);
    setJoinError("");
  };

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <div className="min-h-full bg-[#eef3f9] px-4 py-7 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-blue-700">
            <Gamepad2 size={16} />
            SCHOLIQEN GAMING EXPERIENCE
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                Game Arena
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Choose your game world, select how you want to play
                and turn your learning into an adventure.
              </p>

              {(subject || topic) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {subject && (
                    <span className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-[10px] font-bold text-blue-800">
                      Subject: {subject}
                    </span>
                  )}

                  {topic && (
                    <span className="rounded-full border border-violet-100 bg-white px-3 py-1.5 text-[10px] font-bold text-violet-800">
                      Topic: {topic}
                    </span>
                  )}
                </div>
              )}
            </div>

            {selectedGame && (
              <button
                type="button"
                onClick={backToGameWorlds}
                className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-black text-slate-700 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
              >
                <ArrowLeft size={15} />
                All game worlds
              </button>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">

          {/* ==================================================
              STEP 1: GAME WORLDS
          ================================================== */}

          {!selectedGame && (
            <motion.section
              key="worlds"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="mb-5 flex items-end justify-between gap-3">
                <div>
                  <div className="text-[10px] font-black tracking-[0.18em] text-blue-700">
                    STEP 01
                  </div>

                  <h2 className="mt-1 text-xl font-black text-slate-950">
                    Choose your game world
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Select the adventure you want to enter.
                  </p>
                </div>

                <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-500 sm:flex">
                  <Sparkles size={13} className="text-blue-600" />
                  {GAME_WORLDS.length} GAME WORLDS
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {GAME_WORLDS.map((game, index) => (
                  <GameWorldCard
                    key={game.id}
                    game={game}
                    index={index}
                    onClick={() => {
                      setSelectedGame(game);
                      setSelectedMode("");
                      setPublicPanelOpen(false);
                      setJoinError("");
                    }}
                  />
                ))}
              </div>
            </motion.section>
          )}

          {/* ==================================================
              STEP 2: GAME MODES
          ================================================== */}

          {selectedGame && !publicPanelOpen && (
            <motion.section
              key="modes"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="mb-6 rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <img
                    src={selectedGame.image}
                    alt={selectedGame.title}
                    className="h-28 w-full rounded-2xl object-cover sm:w-40"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-black tracking-[0.18em] text-blue-700">
                      SELECTED GAME
                    </div>

                    <h2 className="mt-1 text-2xl font-black text-slate-950">
                      {selectedGame.title}
                    </h2>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {selectedGame.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-[9px] font-black text-blue-700">
                        {selectedGame.category}
                      </span>

                      <span className="rounded-full bg-slate-100 px-3 py-1 text-[9px] font-black text-slate-600">
                        {selectedGame.tag}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={backToGameWorlds}
                    className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                  >
                    <ArrowLeft size={14} />
                    Change game
                  </button>
                </div>
              </div>

              <div className="mb-5">
                <div className="text-[10px] font-black tracking-[0.18em] text-blue-700">
                  STEP 02
                </div>

                <h2 className="mt-1 text-xl font-black text-slate-950">
                  How do you want to play?
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Choose your preferred game mode.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-3">

                <ModeCard
                  icon={Bot}
                  eyebrow="PLAY ALONE"
                  title="Solo Practice"
                  description="Play independently, answer questions and improve your skills at your own pace."
                  action="Start solo game"
                  tone="blue"
                  onClick={() => startSoloPractice(selectedGame)}
                />

                <ModeCard
                  icon={Globe2}
                  eyebrow="PLAY ONLINE"
                  title="Public Multiplayer"
                  description="Play against other students in public multiplayer matches."
                  action="Enter public mode"
                  tone="violet"
                  onClick={openPublicMultiplayer}
                />

                <ModeCard
                  icon={Users}
                  eyebrow="PLAY TOGETHER"
                  title="Private Room"
                  description="Join a private game hosted by your tutor, friend or another student using a room code."
                  action="Enter room code"
                  tone="dark"
                  onClick={choosePrivateRoom}
                />

              </div>

              <div className="mt-7 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                <Shield size={20} className="shrink-0 text-blue-700" />

                <p className="text-xs leading-5 text-blue-900">
                  Your selected game world stays active while you
                  choose your preferred mode.
                </p>
              </div>
            </motion.section>
          )}

          {/* ==================================================
              PUBLIC MULTIPLAYER
          ================================================== */}

          {selectedGame && publicPanelOpen && (
            <motion.section
              key="public"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="mb-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={backToModes}
                  className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
                >
                  <ArrowLeft size={17} />
                </button>

                <div>
                  <div className="text-[10px] font-black tracking-[0.18em] text-blue-700">
                    {selectedGame.title.toUpperCase()}
                  </div>

                  <h2 className="text-xl font-black text-slate-950">
                    Public Multiplayer
                  </h2>
                </div>
              </div>

              <PublicMultiplayerPanel onBack={backToModes} />
            </motion.section>
          )}

        </AnimatePresence>

        {/* FOOTER */}

        <div className="mt-9 flex flex-col justify-between gap-4 rounded-[24px] border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-700">
              <Zap size={20} />
            </div>

            <div>
              <h3 className="text-sm font-black text-slate-950">
                Learn. Play. Level up.
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Every challenge is another opportunity to improve.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <CheckCircle2 size={15} className="text-emerald-600" />
            Scholiqen Academy
          </div>
        </div>
      </div>

      {/* PRIVATE ROOM MODAL */}

      <JoinRoomModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        onJoin={joinPrivateRoom}
        joining={joining}
        error={joinError}
      />
    </div>
  );
}
