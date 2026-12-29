
import React, { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Clock3,
  FileQuestion,
  BookOpen,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Timer,
  Layers3,
  Award,
  ChevronRight,
} from "lucide-react";

import cogLogo from "../../assets/cog.png";

const CBTInstruction = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const exam = location.state?.exam;
  const subjects = location.state?.subjects || [];

  const QUESTIONS_PER_SUBJECT = 40;
  const DURATION_MINUTES = 120;

  const questionCount = useMemo(
    () => subjects.length * QUESTIONS_PER_SUBJECT,
    [subjects.length]
  );

  const handleStartExam = () => {
    navigate("/cbt/start", {
      state: {
        exam,
        subjects,
        startExam: true,
        durationMinutes: DURATION_MINUTES,
      },
    });
  };

  /* ============================================================
     INVALID EXAM DATA
  ============================================================ */

  if (!exam || subjects.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#e5e7eb] px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-md text-center rounded-3xl border border-white/80 bg-white/90 backdrop-blur-xl p-8 shadow-[0_20px_60px_rgba(15,23,42,0.10)]"
        >
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full bg-blue-400/20 blur-[70px] pointer-events-none" />

          <div className="relative">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
              <FileQuestion className="w-7 h-7 text-blue-600" />
            </div>

            <h1 className="text-2xl font-bold text-[#142d50] mt-6">
              Exam Information Unavailable
            </h1>

            <p className="text-slate-500 mt-3 leading-relaxed">
              Please return to subject selection and choose your subjects
              before continuing.
            </p>

            <button
              onClick={() => navigate("/cbt")}
              className="mt-7 w-full px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white transition-all font-semibold shadow-lg shadow-blue-600/20"
            >
              Return to CBT
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  /* ============================================================
     STAT CARD
  ============================================================ */

  const StatCard = ({
    icon: Icon,
    label,
    value,
    description,
    iconClass,
    borderClass,
  }) => (
    <motion.div
      whileHover={{ y: -3 }}
      className="relative overflow-hidden p-5 border-b sm:border-b-0 sm:border-r border-slate-100 last:border-0 group"
    >
      <div
        className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${borderClass}`}
      />

      <div className="relative flex items-center gap-4">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center border border-white ${iconClass}`}
        >
          <Icon className="w-5 h-5" />
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400 font-semibold">
            {label}
          </p>

          <p className="font-bold text-xl text-[#142d50] mt-0.5">
            {value}
          </p>

          {description && (
            <p className="text-[11px] text-slate-400 mt-1">
              {description}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );

  /* ============================================================
     PAGE
  ============================================================ */

  return (
    <div className="relative min-h-screen bg-[#e5e7eb] text-[#142d50] overflow-x-hidden">

      {/* =====================================================
          PREMIUM LIGHT BACKGROUND
      ===================================================== */}

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_0%,rgba(59,130,246,0.12),transparent_32%),radial-gradient(circle_at_90%_10%,rgba(99,102,241,0.10),transparent_30%),radial-gradient(circle_at_50%_100%,rgba(14,165,233,0.08),transparent_35%)]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(30,64,175,0.35) 1px, transparent 1px),
              linear-gradient(90deg, rgba(30,64,175,0.35) 1px, transparent 1px)
            `,
            backgroundSize: "50px 50px",
          }}
        />

        <motion.div
          animate={{
            x: [0, 50, 0],
            opacity: [0.25, 0.4, 0.25],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -top-48 left-1/2 -translate-x-1/2 w-[800px] h-[450px] rounded-full bg-blue-400/15 blur-[150px]"
        />

        <motion.div
          animate={{
            y: [0, -40, 0],
            opacity: [0.15, 0.3, 0.15],
          }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute top-[35%] -left-64 w-[500px] h-[500px] rounded-full bg-indigo-400/10 blur-[150px]"
        />

        <motion.div
          animate={{
            y: [0, 40, 0],
            opacity: [0.15, 0.25, 0.15],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute bottom-[-250px] -right-32 w-[550px] h-[550px] rounded-full bg-cyan-400/10 blur-[150px]"
        />
      </div>

      {/* =====================================================
          MAIN
      ===================================================== */}

      <div className="relative z-10 min-h-screen px-4 py-8 md:py-12">
        <div className="max-w-5xl mx-auto">

          {/* BRAND */}

          <motion.div
            initial={{ opacity: 0, y: -25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col items-center mb-8"
          >
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-blue-400/25 blur-3xl scale-125" />

              <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-3xl border border-white bg-white/90 backdrop-blur-xl flex items-center justify-center shadow-[0_15px_45px_rgba(30,64,175,0.12)]">
                <img
                  src={cogLogo}
                  alt="Class Of Genius"
                  className="w-20 h-20 md:w-24 md:h-24 object-contain"
                />
              </div>

              <div className="absolute -right-2 -top-2 w-7 h-7 rounded-full bg-blue-600 border-4 border-[#e5e7eb] flex items-center justify-center">
                <Sparkles className="w-3 h-3 text-white" />
              </div>
            </div>

            <h1 className="mt-5 text-xl md:text-2xl font-bold tracking-tight text-[#142d50]">
              Scholiqen CBT
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Premium Computer Based Examination System
            </p>
          </motion.div>

          {/* MAIN CARD */}

          <motion.div
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.6,
              delay: 0.1,
            }}
            className="relative overflow-hidden rounded-[2rem] border border-white/90 bg-white/90 backdrop-blur-2xl shadow-[0_25px_80px_rgba(15,23,42,0.10)]"
          >
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-blue-500 to-transparent" />

            {/* HEADER */}

            <div className="relative p-6 md:p-9 border-b border-slate-100">
              <div className="absolute right-0 top-0 w-72 h-72 bg-blue-400/10 blur-[100px] pointer-events-none" />

              <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-blue-100 bg-blue-50 text-blue-700 text-[10px] uppercase tracking-[0.18em] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                    Examination Instructions
                  </div>

                  <h2 className="text-2xl md:text-4xl font-black tracking-tight mt-4 text-[#142d50]">
                    {String(exam).toUpperCase()}{" "}
                    <span className="text-blue-600">
                      CBT Examination
                    </span>
                  </h2>

                  <p className="text-slate-500 mt-3 text-sm md:text-base max-w-2xl leading-relaxed">
                    Review your examination details and rules carefully
                    before starting your assessment.
                  </p>
                </div>

                <div className="shrink-0">
                  <div className="px-5 py-3 rounded-2xl border border-blue-100 bg-blue-50 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Layers3 className="w-4 h-4 text-blue-600" />

                      <span className="text-blue-800 text-sm font-bold">
                        {subjects.length}{" "}
                        {subjects.length === 1
                          ? "Subject"
                          : "Subjects"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* EXAM STATS */}

            <div className="grid grid-cols-1 sm:grid-cols-3 border-b border-slate-100">
              <StatCard
                icon={FileQuestion}
                label="Questions"
                value={questionCount}
                description="40 questions per subject"
                iconClass="bg-blue-50 text-blue-600"
                borderClass="bg-blue-50/70"
              />

              <StatCard
                icon={Timer}
                label="Duration"
                value="2 Hours"
                description="120 minutes total"
                iconClass="bg-purple-50 text-purple-600"
                borderClass="bg-purple-50/70"
              />

              <StatCard
                icon={BookOpen}
                label="Subjects"
                value={subjects.length}
                description="Selected for examination"
                iconClass="bg-cyan-50 text-cyan-600"
                borderClass="bg-cyan-50/70"
              />
            </div>

            {/* CONTENT */}

            <div className="p-6 md:p-9">

              {/* SELECTED SUBJECTS */}

              <div>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.2em] text-blue-600 font-bold">
                      Examination Structure
                    </p>

                    <h3 className="text-lg md:text-xl font-bold mt-1 text-[#142d50]">
                      Selected Subjects
                    </h3>
                  </div>

                  <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
                    <Award className="w-4 h-4 text-blue-500" />
                    {questionCount} total questions
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
                  {subjects.map((subject, index) => (
                    <motion.div
                      key={`${subject}-${index}`}
                      initial={{
                        opacity: 0,
                        y: 15,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      transition={{
                        delay: 0.15 + index * 0.07,
                      }}
                      whileHover={{
                        y: -4,
                        scale: 1.01,
                      }}
                      className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white hover:bg-blue-50/50 hover:border-blue-200 transition-all p-4 shadow-sm hover:shadow-md"
                    >
                      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                      <div className="flex items-center justify-between">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center">
                          <BookOpen className="w-4 h-4 text-blue-600" />
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition-colors" />
                      </div>

                      <p className="text-sm font-semibold text-[#142d50] mt-4 line-clamp-2">
                        {subject}
                      </p>

                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] text-blue-600 font-semibold">
                          40 Questions
                        </span>

                        <span className="w-1 h-1 rounded-full bg-slate-300" />

                        <span className="text-[10px] text-slate-400">
                          Included
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* TOTAL SUMMARY */}

              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="relative overflow-hidden mt-7 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white p-5 md:p-6"
              >
                <div className="absolute right-0 top-0 w-40 h-40 bg-blue-300/20 blur-[70px]" />

                <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-blue-600" />

                      <p className="text-[10px] uppercase tracking-[0.2em] text-blue-700 font-bold">
                        Total Examination
                      </p>
                    </div>

                    <p className="text-2xl md:text-3xl font-black mt-2 text-[#142d50]">
                      {questionCount} Questions
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      {subjects.length}{" "}
                      {subjects.length === 1
                        ? "subject"
                        : "subjects"}{" "}
                      × 40 questions
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-50 border border-purple-100">
                      <Clock3 className="w-4 h-4 text-purple-600" />

                      <span className="text-sm font-bold text-purple-800">
                        2 Hours
                      </span>
                    </div>

                    <p className="text-[10px] text-slate-400 mt-2">
                      120 minutes examination time
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* EXAMINATION RULES */}

              <div className="mt-9">
                <div className="mb-4">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-blue-600 font-bold">
                    Important
                  </p>

                  <h3 className="text-lg font-bold mt-1 text-[#142d50]">
                    Examination Rules
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    "Read each question carefully before selecting your answer.",
                    "Only one answer can be selected for each question.",
                    "Use the Next button to move to the following question.",
                    "You can move between questions using the question navigation panel.",
                    "Your selected answers are automatically saved while you progress.",
                    "The examination will automatically end when the 2-hour time limit expires.",
                    "Review your answers carefully before submitting the examination.",
                    "Ensure your device remains connected and has sufficient battery power.",
                  ].map((instruction, index) => (
                    <motion.div
                      key={index}
                      initial={{
                        opacity: 0,
                        x: index % 2 === 0 ? -10 : 10,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                      }}
                      transition={{
                        delay: 0.4 + index * 0.04,
                      }}
                      className="flex gap-3 items-start rounded-xl border border-slate-100 bg-slate-50/80 hover:bg-blue-50/60 p-4 transition-colors"
                    >
                      <div className="w-6 h-6 shrink-0 rounded-lg bg-blue-100 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed">
                        {instruction}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* IMPORTANT NOTICE */}

              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="relative overflow-hidden mt-8 rounded-2xl border border-amber-200 bg-amber-50/80 p-5"
              >
                <div className="absolute right-0 top-0 w-48 h-48 bg-amber-300/15 blur-[80px]" />

                <div className="relative flex gap-4">
                  <div className="w-11 h-11 shrink-0 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5 text-amber-600" />
                  </div>

                  <div>
                    <h4 className="font-bold text-amber-800">
                      Before You Begin 
                    </h4>

                    <p className="text-sm text-amber-900/70 mt-1.5 leading-relaxed">
                      Make sure you are fully ready before starting. Once
                      you click{" "}
                      <strong className="text-amber-900">
                        Start Examination
                      </strong>
                      , the 2-hour countdown will begin and your examination
                      session will be active.
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* START SECTION */}

              <div className="mt-9">
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => navigate(`/cbt/exam/${exam}`)}
                    className="px-6 py-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all font-semibold text-slate-600"
                  >
                    Back
                  </button>

                  <motion.button
                    whileHover={{
                      scale: 1.01,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    onClick={handleStartExam}
                    className="group relative overflow-hidden flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 transition-all font-bold text-white shadow-xl shadow-blue-600/20"
                  >
                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />

                    <span className="relative">
                      Start Examination
                    </span>

                    <ArrowRight className="relative w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </motion.button>
                </div>

                <div className="flex items-center justify-center gap-2 mt-4 text-[11px] text-slate-400">
                  <Clock3 className="w-3.5 h-3.5" />
                  <span>
                    2 hours • {questionCount} questions •{" "}
                    {subjects.length}{" "}
                    {subjects.length === 1
                      ? "subject"
                      : "subjects"}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* FOOTER */}

          <div className="text-center mt-7 pb-4">
            <div className="inline-flex items-center gap-2 text-[11px] text-slate-400">
              <Sparkles className="w-3 h-3 text-blue-500/60" />

              <span>
                Powered by Scholiqen CBT System ©{" "}
                {new Date().getFullYear()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CBTInstruction;
