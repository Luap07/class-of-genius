
import React, { useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Sparkles,
  BookOpen,
  GraduationCap,
} from "lucide-react";

import { cbtSubjects } from "../../data/cbtSubjects";
import Cog from "../../assets/cog.png";

const SubjectSelect = () => {
  const { exam } = useParams();
  const navigate = useNavigate();

  /* ============================================================
     EXAM
  ============================================================ */

  const examName = String(exam ?? "").trim();

  const normalizedExam = examName.toLowerCase().trim();

  /* ============================================================
     AVAILABLE SUBJECTS
  ============================================================ */

  const subjects = useMemo(() => {
    const available = cbtSubjects?.[normalizedExam];

    if (!Array.isArray(available)) return [];

    const seen = new Set();

    return available.filter((subject) => {
      const clean = String(subject ?? "").trim();

      if (!clean) return false;

      const key = clean.toLowerCase();

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });
  }, [normalizedExam]);

  /* ============================================================
     SELECTED SUBJECTS
  ============================================================ */

  const [selected, setSelected] = useState([]);

  /* ============================================================
     TOGGLE SUBJECT
  ============================================================ */

  const toggleSubject = (subject) => {
    const cleanSubject = String(subject ?? "").trim();

    if (!cleanSubject) return;

    const key = cleanSubject.toLowerCase();

    setSelected((previous) => {
      const exists = previous.some(
        (item) => String(item).trim().toLowerCase() === key
      );

      if (exists) {
        return previous.filter(
          (item) => String(item).trim().toLowerCase() !== key
        );
      }

      if (previous.length >= 4) return previous;

      return [...previous, cleanSubject];
    });
  };

  /* ============================================================
     START EXAM
  ============================================================ */

  const startExam = () => {
    if (selected.length !== 4) return;

    const uniqueSubjects = [];

    selected.forEach((subject) => {
      const clean = String(subject ?? "").trim();

      if (!clean) return;

      const alreadyExists = uniqueSubjects.some(
        (item) => item.toLowerCase() === clean.toLowerCase()
      );

      if (!alreadyExists) uniqueSubjects.push(clean);
    });

    if (uniqueSubjects.length !== 4) return;

    localStorage.setItem("cbt_exam", examName);

    localStorage.setItem(
      "cbt_subjects",
      JSON.stringify(uniqueSubjects)
    );

    const sessionData = {
      exam: examName,
      normalizedExam,
      subjects: uniqueSubjects,
      questionCountPerSubject: 40,
      totalQuestions: uniqueSubjects.length * 40,
      createdAt: Date.now(),
    };

    localStorage.setItem(
      "cbt_selected_subjects",
      JSON.stringify(sessionData)
    );

    localStorage.setItem(
      "cbt_current_session",
      JSON.stringify(sessionData)
    );

    console.log("CBT SUBJECTS SELECTED:", uniqueSubjects);
    console.log("CBT TOTAL QUESTIONS:", uniqueSubjects.length * 40);

    navigate("/cbt/instruction", {
      state: {
        exam: examName,
        subjects: [...uniqueSubjects],
      },
    });
  };

  /* ============================================================
     BACK
  ============================================================ */

  const goBack = () => {
    navigate(-1);
  };

  /* ============================================================
     PROGRESS
  ============================================================ */

  const progress = (selected.length / 4) * 100;
  const remaining = 4 - selected.length;

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#e5e7eb] text-[#142d50]">

      {/* ==========================================================
          PREMIUM LIGHT BACKGROUND
      ========================================================== */}

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_0%,rgba(59,130,246,0.13),transparent_32%),radial-gradient(circle_at_90%_10%,rgba(99,102,241,0.10),transparent_30%),radial-gradient(circle_at_50%_100%,rgba(14,165,233,0.08),transparent_35%)]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(30,64,175,0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(30,64,175,0.3) 1px, transparent 1px)
            `,
            backgroundSize: "45px 45px",
          }}
        />

        <motion.div
          animate={{
            x: [0, 35, 0],
            opacity: [0.2, 0.35, 0.2],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full bg-blue-400/15 blur-[120px]"
        />

        <motion.div
          animate={{
            y: [0, -30, 0],
            opacity: [0.15, 0.3, 0.15],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-[25%] -left-40 w-[480px] h-[480px] rounded-full bg-indigo-400/10 blur-[120px]"
        />

        <motion.div
          animate={{
            y: [0, 30, 0],
            opacity: [0.15, 0.25, 0.15],
          }}
          transition={{
            duration: 11,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -bottom-48 right-[15%] w-[520px] h-[520px] rounded-full bg-cyan-400/10 blur-[130px]"
        />
      </div>

      {/* ==========================================================
          HEADER
      ========================================================== */}

      <header className="relative z-20 border-b border-white/80 bg-white/80 backdrop-blur-2xl shadow-sm">
        <div className="max-w-[1450px] mx-auto px-5 md:px-8">
          <div className="h-[76px] flex items-center justify-between">

            {/* LEFT */}

            <div className="flex items-center gap-3">
              <button
                onClick={goBack}
                type="button"
                aria-label="Go back"
                className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 flex items-center justify-center text-slate-500 hover:text-blue-700 transition"
              >
                <ChevronLeft size={19} />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-center overflow-hidden">
                  <img
                    src={Cog}
                    alt="Scholiqen"
                    className="w-8 h-8 object-contain"
                  />
                </div>

                <div className="hidden sm:block">
                  <p className="font-bold text-[#142d50]">
                    Scholiqen
                  </p>

                  <p className="text-[9px] uppercase tracking-[0.2em] text-slate-400">
                    Learning Platform
                  </p>
                </div>
              </div>
            </div>

            {/* CENTER */}

            <div className="absolute left-1/2 -translate-x-1/2 text-center">
              <p className="text-xs md:text-sm font-bold text-[#142d50]">
                {examName.toUpperCase()}
              </p>

              <p className="text-[9px] uppercase tracking-[0.2em] text-slate-400 mt-1">
                CBT Examination
              </p>
            </div>

            {/* RIGHT */}

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                  Subjects
                </p>

                <p className="text-sm font-bold text-blue-600">
                  {selected.length} / 4
                </p>
              </div>

              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                  selected.length === 4
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-blue-50 border-blue-100"
                }`}
              >
                {selected.length === 4 ? (
                  <Check size={19} className="text-emerald-600" />
                ) : (
                  <Sparkles size={18} className="text-blue-600" />
                )}
              </div>
            </div>

          </div>
        </div>
      </header>

      {/* ==========================================================
          MAIN
      ========================================================== */}

      <main className="relative z-10 max-w-[1200px] mx-auto px-5 md:px-8 py-12 pb-40">

        {/* PAGE TITLE */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-[10px] uppercase tracking-[0.18em] font-bold">
            <GraduationCap size={14} />
            Examination Setup
          </div>

          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-[#142d50] mt-5">
            {examName.toUpperCase()}{" "}
            <span className="text-blue-600">Subject Selection</span>
          </h1>

          <p className="text-slate-500 mt-3 text-sm md:text-base">
            Select exactly 4 subjects to start your CBT examination.
          </p>

          <p className="text-blue-600 text-xs mt-3 font-semibold">
            Selected: {selected.length} / 4
          </p>
        </motion.div>

        {/* ========================================================
            PROGRESS
        ======================================================== */}

        <div className="max-w-2xl mx-auto mt-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
              Selection progress
            </span>

            <span className="text-xs font-bold text-[#142d50]">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="h-2 rounded-full bg-white/80 border border-slate-200 overflow-hidden shadow-inner">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              className={`h-full rounded-full ${
                selected.length === 4
                  ? "bg-gradient-to-r from-emerald-500 to-green-500"
                  : "bg-gradient-to-r from-blue-500 to-indigo-500"
              }`}
            />
          </div>
        </div>

        {/* ========================================================
            SUBJECT GRID
        ======================================================== */}

        <div className="relative z-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-10">
          {subjects.length > 0 ? (
            subjects.map((subject, index) => {
              const isSelected = selected.some(
                (item) => item.toLowerCase() === subject.toLowerCase()
              );

              const disabled = !isSelected && selected.length >= 4;

              return (
                <motion.button
                  key={`${subject}-${index}`}
                  type="button"
                  disabled={disabled}
                  whileHover={disabled ? {} : { y: -4 }}
                  whileTap={disabled ? {} : { scale: 0.98 }}
                  onClick={() => toggleSubject(subject)}
                  className={`
                    relative cursor-pointer text-left
                    rounded-2xl p-5
                    border transition-all duration-300
                    shadow-sm
                    ${
                      isSelected
                        ? "bg-blue-50 border-blue-300 shadow-blue-100"
                        : disabled
                        ? "bg-white/50 border-slate-200 opacity-45 cursor-not-allowed"
                        : "bg-white/85 border-white hover:bg-blue-50/60 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5"
                    }
                  `}
                >
                  {/* CHECK */}

                  <div
                    className={`
                      absolute top-4 right-4
                      w-6 h-6 rounded-full
                      flex items-center justify-center
                      border transition-all
                      ${
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "border-slate-200 bg-slate-50 text-transparent"
                      }
                    `}
                  >
                    <Check size={14} strokeWidth={3} />
                  </div>

                  {/* SUBJECT */}

                  <div className="pr-8">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        isSelected
                          ? "bg-blue-100 border-blue-200"
                          : "bg-slate-50 border-slate-100"
                      }`}
                    >
                      <BookOpen
                        size={18}
                        className={
                          isSelected ? "text-blue-700" : "text-slate-400"
                        }
                      />
                    </div>

                    <h2
                      className={`text-sm font-bold mt-4 ${
                        isSelected ? "text-blue-800" : "text-[#142d50]"
                      }`}
                    >
                      {subject}
                    </h2>

                    <p
                      className={`text-[10px] mt-2 ${
                        isSelected ? "text-blue-600" : "text-slate-400"
                      }`}
                    >
                      {isSelected
                        ? "Selected ✓"
                        : disabled
                        ? "Maximum reached"
                        : "Tap to select"}
                    </p>
                  </div>

                  {/* NUMBER */}

                  <div className="mt-5 pt-3 border-t border-slate-100">
                    <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold">
                      Subject {index + 1}
                    </span>
                  </div>
                </motion.button>
              );
            })
          ) : (
            <div className="col-span-full text-center mt-10 rounded-3xl border border-white bg-white/80 shadow-sm p-10">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
                <BookOpen size={24} className="text-blue-500" />
              </div>

              <p className="text-lg font-bold text-[#142d50] mt-4">
                No subjects found
              </p>

              <p className="text-sm text-slate-500 mt-2">
                No subjects are configured for this examination.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* ==========================================================
          FIXED START BAR
      ========================================================== */}

      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-32px)] max-w-2xl">
        <div className="rounded-2xl border border-white bg-white/90 backdrop-blur-2xl shadow-[0_15px_50px_rgba(15,23,42,0.15)] p-3">
          <div className="flex items-center gap-3">

            <div className="hidden sm:flex w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 items-center justify-center shrink-0">
              <span className="text-xs font-bold text-blue-700">
                {selected.length}/4
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-[#142d50]">
                {selected.length === 4
                  ? "Your subjects are ready"
                  : `Select ${remaining} more ${
                      remaining === 1 ? "subject" : "subjects"
                    }`}
              </p>

              <p className="text-[10px] text-slate-400 mt-1 truncate">
                {selected.length > 0
                  ? selected.join(" • ")
                  : "Choose your subjects for this examination"}
              </p>
            </div>

            <button
              onClick={startExam}
              disabled={selected.length !== 4}
              type="button"
              className={`
                flex items-center gap-2
                px-5 py-3 rounded-xl
                text-sm font-bold
                transition-all
                ${
                  selected.length === 4
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-600/20"
                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                }
              `}
            >
              <span className="hidden sm:inline">
                Continue to Instructions
              </span>

              <span className="sm:hidden">
                Continue
              </span>

              <ArrowRight size={17} />
            </button>

          </div>
        </div>
      </div>

    </div>
  );
};

export default SubjectSelect;
