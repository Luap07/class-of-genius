
import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Shield,
  Sword,
  Zap,
  Target,
  Flame,
  Trophy,
  Bot,
  Swords,
  CheckCircle2,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

const DIFFICULTIES = [
  {
    id: "easy",
    name: "Easy",
    subtitle: "Learn the battlefield",
    description:
      "A forgiving opponent with slower attacks and more time to think.",
    icon: Shield,
    color: "emerald",
    damage: "Low",
    time: "45 seconds",
    enemy: "Beginner Warrior",
  },
  {
    id: "normal",
    name: "Normal",
    subtitle: "A balanced challenge",
    description:
      "A balanced opponent that tests your knowledge and reaction.",
    icon: Sword,
    color: "blue",
    damage: "Balanced",
    time: "30 seconds",
    enemy: "Arena Warrior",
  },
  {
    id: "hard",
    name: "Hard",
    subtitle: "Prepare for combat",
    description:
      "A stronger opponent with faster attacks and tougher challenges.",
    icon: Flame,
    color: "orange",
    damage: "High",
    time: "20 seconds",
    enemy: "Elite Warrior",
  },
  {
    id: "expert",
    name: "Expert",
    subtitle: "Only the strongest survive",
    description:
      "The toughest opponent. Fast battles and very little room for mistakes.",
    icon: Trophy,
    color: "purple",
    damage: "Very high",
    time: "15 seconds",
    enemy: "Legendary Champion",
  },
];

const COLOR_STYLES = {
  emerald: {
    border: "border-emerald-400/30",
    selected: "border-emerald-400 bg-emerald-500/10",
    icon: "bg-emerald-500/15 text-emerald-300",
    text: "text-emerald-300",
    glow: "shadow-emerald-950/30",
  },
  blue: {
    border: "border-blue-400/30",
    selected: "border-blue-400 bg-blue-500/10",
    icon: "bg-blue-500/15 text-blue-300",
    text: "text-blue-300",
    glow: "shadow-blue-950/30",
  },
  orange: {
    border: "border-orange-400/30",
    selected: "border-orange-400 bg-orange-500/10",
    icon: "bg-orange-500/15 text-orange-300",
    text: "text-orange-300",
    glow: "shadow-orange-950/30",
  },
  purple: {
    border: "border-purple-400/30",
    selected: "border-purple-400 bg-purple-500/10",
    icon: "bg-purple-500/15 text-purple-300",
    text: "text-purple-300",
    glow: "shadow-purple-950/30",
  },
};

export default function SoloBattleSetup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [difficulty, setDifficulty] = useState("normal");

  const questionSetId =
    searchParams.get("id") ||
    searchParams.get("questionSetId") ||
    "";

  const game = searchParams.get("game") || "battle-arena";
  const subject = searchParams.get("subject") || "";
  const topic = searchParams.get("topic") || "";

  const selected = DIFFICULTIES.find(
    (item) => item.id === difficulty
  );

  const startBattle = () => {
    if (!questionSetId) {
      alert("Please select a published question set before starting.");
      return;
    }

    const params = new URLSearchParams({
      game,
      mode: "solo",
      opponent: "computer",
      difficulty,
      subject,
      topic,
    });

    navigate(
      `/academy/student/games/${encodeURIComponent(
        questionSetId
      )}?${params.toString()}`
    );
  };

  const goBack = () => {
    navigate(
      `/academy/student/games?subject=${encodeURIComponent(
        subject
      )}&topic=${encodeURIComponent(topic)}`
    );
  };

  return (
    <div className="min-h-screen overflow-hidden bg-[#07111f] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-purple-600/10 blur-[120px]" />
      </div>

      <main className="relative mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:px-8">
        <button
          onClick={goBack}
          className="mb-8 flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-slate-300 transition hover:bg-white/10"
        >
          <ArrowLeft size={17} />
          Back to games
        </button>

        <div className="mb-9 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/10"
          >
            <Swords size={32} className="text-blue-300" />
          </motion.div>

          <p className="text-xs font-black uppercase tracking-[0.3em] text-blue-400">
            Battle Arena · Solo Practice
          </p>

          <h1 className="mt-3 text-3xl font-black sm:text-5xl">
            Choose Your Difficulty
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Choose how challenging your computer opponent should be.
            Every correct answer powers your attacks.
          </p>

          {(subject || topic) && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {subject && (
                <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-bold text-blue-300">
                  {subject}
                </span>
              )}
              {topic && (
                <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300">
                  {topic}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {DIFFICULTIES.map((item, index) => {
            const Icon = item.icon;
            const style = COLOR_STYLES[item.color];
            const active = difficulty === item.id;

            return (
              <motion.button
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                onClick={() => setDifficulty(item.id)}
                className={`relative rounded-3xl border p-5 text-left transition duration-200 sm:p-6 ${
                  active
                    ? `${style.selected} shadow-xl ${style.glow}`
                    : `border-white/10 bg-[#111e30] hover:border-white/25`
                }`}
              >
                {active && (
                  <div className="absolute right-5 top-5">
                    <CheckCircle2
                      className={style.text}
                      size={22}
                    />
                  </div>
                )}

                <div
                  className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl ${style.icon}`}
                >
                  <Icon size={25} />
                </div>

                <h2 className="text-2xl font-black">
                  {item.name}
                </h2>

                <p className={`mt-1 text-sm font-bold ${style.text}`}>
                  {item.subtitle}
                </p>

                <p className="mt-4 min-h-[48px] text-sm leading-relaxed text-slate-400">
                  {item.description}
                </p>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Enemy
                    </p>
                    <p className="mt-1 text-xs font-bold text-slate-200">
                      {item.enemy}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Question timer
                    </p>
                    <p className="mt-1 text-xs font-bold text-slate-200">
                      {item.time}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Enemy damage
                    </p>
                    <p className="mt-1 text-xs font-bold text-slate-200">
                      {item.damage}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Opponent
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-xs font-bold text-slate-200">
                      <Bot size={13} />
                      Computer AI
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <motion.section
          key={selected.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-7 rounded-3xl border border-blue-400/20 bg-gradient-to-r from-[#14243b] to-[#111b2d] p-5 sm:p-7"
        >
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-blue-300">
                Your selected challenge
              </p>

              <h3 className="mt-2 text-2xl font-black">
                {selected.name} Mode
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Your opponent: {selected.enemy}
              </p>
            </div>

            <button
              onClick={startBattle}
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-blue-600 px-7 py-4 font-black shadow-lg shadow-blue-950/40 transition hover:bg-blue-500 sm:w-auto"
            >
              <Sword size={20} />
              Start Battle
              <ArrowRight size={19} />
            </button>
          </div>
        </motion.section>

        <p className="mt-6 text-center text-xs text-slate-500">
          Your battle uses published questions from your tutor.
        </p>
      </main>
    </div>
  );
}
