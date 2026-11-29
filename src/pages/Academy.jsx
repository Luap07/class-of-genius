
import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Users,
  Sparkles,
  ShieldCheck,
  PlayCircle,
  CheckCircle2,
  UserRound,
  BriefcaseBusiness,
  ChevronLeft,
  LogIn,
} from "lucide-react";

/* =========================================================
   ACADEMY PAGE
========================================================= */

const Academy = () => {
  const navigate = useNavigate();

  /* =========================================================
     FEATURES
  ========================================================= */

  const features = [
    {
      icon: BookOpen,
      title: "Structured Learning",
      text: "Learn through organized lessons, learning materials, assessments and school-focused programmes.",
    },
    {
      icon: Users,
      title: "Students & Tutors",
      text: "Students learn while qualified tutors help guide them through their academic journey.",
    },
    {
      icon: PlayCircle,
      title: "Learn Online",
      text: "Access your learning experience wherever you are, whenever you are ready.",
    },
  ];

  /* =========================================================
     BENEFITS
  ========================================================= */

  const studentBenefits = [
    "Enroll into Scholiqen Academy",
    "Get your own student portal",
    "Access class-specific subjects",
    "Track your academic progress",
  ];

  const tutorBenefits = [
    "Create a teaching profile",
    "Teach subjects you specialize in",
    "Create courses and learning materials",
    "Connect with students through Scholiqen",
  ];

  /* =========================================================
     NAVIGATION
  ========================================================= */

  const goToStudentEnrollment = () => {
    navigate("/academy/student-enrollment");
  };

  const goToTutorEnrollment = () => {
    navigate("/academy/tutor-register");
  };

  const goToStudentLogin = () => {
    navigate("/academy/student-enrollment-login");
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#EAF0FA] text-slate-800">

      {/* =====================================================
          PREMIUM ATMOSPHERIC BACKGROUND
      ===================================================== */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">

        {/* BASE BACKGROUND */}

        <div className="absolute inset-0 bg-gradient-to-br from-[#E8F0FF] via-[#F4F1FF] to-[#EAF4FF]" />

        {/* LARGE AMBIENT LIGHT SOURCES */}

        <div className="absolute -left-[250px] -top-[200px] h-[750px] w-[750px] rounded-full bg-blue-400/25 blur-[150px]" />

        <div className="absolute -right-[220px] top-[5%] h-[700px] w-[700px] rounded-full bg-violet-400/25 blur-[160px]" />

        <div className="absolute -bottom-[300px] left-[15%] h-[850px] w-[850px] rounded-full bg-indigo-400/20 blur-[170px]" />

        <div className="absolute right-[20%] top-[45%] h-[500px] w-[500px] rounded-full bg-sky-300/20 blur-[140px]" />

        <div className="absolute bottom-[10%] left-[40%] h-[450px] w-[450px] rounded-full bg-purple-300/15 blur-[150px]" />

        {/* CENTRAL SOFT LIGHT */}

        <div className="absolute left-1/2 top-[25%] h-[700px] w-[1100px] -translate-x-1/2 rounded-full bg-white/65 blur-[150px]" />

        {/* DIAGONAL LIGHT STREAKS */}

        <div className="absolute -left-[10%] top-[20%] h-[2px] w-[75%] rotate-[25deg] bg-gradient-to-r from-transparent via-blue-300/40 to-transparent blur-sm" />

        <div className="absolute -right-[10%] top-[60%] h-[2px] w-[75%] -rotate-[25deg] bg-gradient-to-r from-transparent via-violet-300/40 to-transparent blur-sm" />

        <div className="absolute left-[15%] top-[75%] h-[1px] w-[65%] rotate-[-12deg] bg-gradient-to-r from-transparent via-indigo-300/30 to-transparent" />

        {/* DOT TEXTURE */}

        <div
          className="absolute inset-0 opacity-[0.075]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #64748b 1px, transparent 1px)",
            backgroundSize: "25px 25px",
          }}
        />

        {/* FINE GRID */}

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(#64748b 1px, transparent 1px), linear-gradient(90deg, #64748b 1px, transparent 1px)",
            backgroundSize: "100px 100px",
          }}
        />

        {/* DECORATIVE ORBIT RINGS */}

        <div className="absolute -left-[180px] top-[20%] h-[500px] w-[500px] rounded-full border border-blue-400/20" />

        <div className="absolute -left-[120px] top-[24%] h-[380px] w-[380px] rounded-full border border-blue-400/15" />

        <div className="absolute -left-[65px] top-[28%] h-[270px] w-[270px] rounded-full border border-indigo-400/10" />

        <div className="absolute -right-[200px] top-[40%] h-[600px] w-[600px] rounded-full border border-violet-400/20" />

        <div className="absolute -right-[130px] top-[45%] h-[450px] w-[450px] rounded-full border border-violet-400/15" />

        <div className="absolute -right-[70px] top-[50%] h-[300px] w-[300px] rounded-full border border-indigo-400/10" />

        {/* FLOATING LIGHT ACCENTS */}

        <div className="absolute left-[12%] top-[55%] h-3 w-3 rounded-full bg-blue-400/50 shadow-[0_0_35px_12px_rgba(59,130,246,0.18)]" />

        <div className="absolute right-[18%] top-[25%] h-2 w-2 rounded-full bg-violet-400/60 shadow-[0_0_35px_12px_rgba(139,92,246,0.2)]" />

        <div className="absolute bottom-[18%] right-[35%] h-2 w-2 rounded-full bg-sky-400/60 shadow-[0_0_30px_10px_rgba(56,189,248,0.2)]" />

        <div className="absolute left-[48%] top-[12%] h-1.5 w-1.5 rounded-full bg-indigo-400/60 shadow-[0_0_25px_8px_rgba(99,102,241,0.2)]" />

        {/* BOTTOM ATMOSPHERIC FADE */}

        <div className="absolute inset-x-0 bottom-0 h-[300px] bg-gradient-to-t from-white/30 to-transparent" />

        {/* EDGE LIGHT */}

        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-white/35 to-transparent" />

      </div>

      {/* =====================================================
          PAGE CONTENT
      ===================================================== */}

      <div className="relative z-10">

        {/* ===================================================
            NAVBAR
        =================================================== */}

        <header className="sticky top-0 z-50 border-b border-white/70 bg-white/80 shadow-[0_8px_35px_rgba(30,41,59,0.06)] backdrop-blur-2xl">

          <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">

            {/* BRAND */}

            <button
              type="button"
              onClick={() => navigate("/")}
              className="group flex items-center gap-3"
            >

              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-100 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:shadow-md">

                <GraduationCap className="h-6 w-6 text-blue-700 transition-transform duration-300 group-hover:scale-110" />

                <span className="absolute inset-0 rounded-2xl border border-blue-400/0 transition-all duration-300 group-hover:border-blue-400/30" />

              </div>

              <div className="text-left">

                <p className="text-[15px] font-black tracking-wide text-slate-900">
                  SCHOLIQEN
                </p>

                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-blue-600">
                  Academy
                </p>

              </div>

            </button>

            {/* NAV ACTIONS */}

            <div className="flex items-center gap-2 sm:gap-3">

              <button
                type="button"
                onClick={goToStudentLogin}
                className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all duration-300 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:px-4"
              >

                <LogIn className="h-4 w-4 text-blue-600" />

                <span className="hidden sm:inline">
                  Student Login
                </span>

                <span className="sm:hidden">
                  Login
                </span>

              </button>

              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all duration-300 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 sm:px-4"
              >

                <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />

                <span className="hidden sm:inline">
                  Dashboard
                </span>

                <span className="sm:hidden">
                  Back
                </span>

              </button>

            </div>

          </div>

        </header>

        {/* ===================================================
            HERO
        =================================================== */}

        <main>

          <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:px-10 lg:pb-28">

            <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">

              {/* LEFT SIDE */}

              <motion.div
                initial={{
                  opacity: 0,
                  x: -35,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  duration: 0.7,
                }}
              >

                <motion.div
                  initial={{
                    opacity: 0,
                    y: 10,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    delay: 0.1,
                    duration: 0.5,
                  }}
                  className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/85 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700 shadow-sm backdrop-blur-xl"
                >

                  <Sparkles className="h-4 w-4" />

                  Scholiqen Academy

                </motion.div>

                <h1 className="max-w-3xl text-4xl font-black leading-[1.04] tracking-tight text-slate-900 sm:text-5xl lg:text-7xl">

                  Learn.

                  <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                    {" "}
                    Teach.
                  </span>

                  <br />

                  Grow.

                </h1>

                <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                  Welcome to Scholiqen Academy — a modern school learning
                  environment built for primary and secondary students,
                  qualified tutors and academic growth.
                </p>

                {/* QUICK POINTS */}

                <div className="mt-8 flex flex-wrap gap-3">

                  {[
                    "Primary & Secondary",
                    "Qualified Tutors",
                    "Online Learning",
                  ].map((item) => (

                    <div
                      key={item}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/85 px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur-xl"
                    >

                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />

                      {item}

                    </div>

                  ))}

                </div>

                <div className="mt-8 flex items-start gap-3 text-sm leading-6 text-slate-500">

                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />

                  <span>
                    A dedicated digital school environment for learners and
                    educators
                  </span>

                </div>

                {/* HERO BUTTONS */}

                <div className="mt-9 flex flex-col gap-3 sm:flex-row">

                  <button
                    type="button"
                    onClick={goToStudentEnrollment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-900/15"
                  >

                    <GraduationCap className="h-4 w-4" />

                    Enroll as Student

                    <ArrowRight className="h-4 w-4" />

                  </button>

                  <button
                    type="button"
                    onClick={goToTutorEnrollment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-6 py-3.5 text-sm font-extrabold text-violet-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:shadow-md"
                  >

                    <BriefcaseBusiness className="h-4 w-4" />

                    Apply as Tutor

                  </button>

                </div>

              </motion.div>

              {/* RIGHT SIDE */}

              <motion.div
                initial={{
                  opacity: 0,
                  x: 35,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  duration: 0.7,
                  delay: 0.15,
                }}
                className="relative"
              >

                <div className="absolute inset-8 rounded-[40px] bg-blue-300/30 blur-[80px]" />

                <div className="relative space-y-5">

                  {/* STUDENT CARD */}

                  <motion.button
                    type="button"
                    whileHover={{
                      y: -5,
                    }}
                    whileTap={{
                      scale: 0.99,
                    }}
                    onClick={goToStudentEnrollment}
                    className="group relative w-full overflow-hidden rounded-[28px] border border-blue-100 bg-white/95 p-6 text-left shadow-[0_18px_50px_rgba(30,64,175,0.07)] backdrop-blur-2xl transition-all duration-300 hover:border-blue-300 hover:shadow-[0_25px_60px_rgba(30,64,175,0.12)]"
                  >

                    <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-100/80 blur-[70px] transition-all duration-500 group-hover:bg-blue-200/80" />

                    <div className="relative flex items-start gap-5">

                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-100">
                        <GraduationCap className="h-7 w-7 text-blue-700" />
                      </div>

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-4">

                          <div>

                            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-600">
                              For Students
                            </p>

                            <h2 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">
                              Enroll as a Student
                            </h2>

                          </div>

                          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 transition-all duration-300 group-hover:border-blue-200 group-hover:bg-blue-50 sm:flex">

                            <ArrowRight className="h-4 w-4 text-slate-500 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-blue-600" />

                          </div>

                        </div>

                        <p className="mt-3 text-sm leading-6 text-slate-500">
                          Complete your Academy enrollment and receive your
                          student credentials for your personal school portal.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">

                          {studentBenefits.slice(0, 2).map((benefit) => (

                            <span
                              key={benefit}
                              className="rounded-lg border border-blue-100 bg-blue-50/70 px-2.5 py-1.5 text-[11px] font-medium text-blue-700"
                            >
                              {benefit}
                            </span>

                          ))}

                        </div>

                      </div>

                    </div>

                    <div className="relative mt-5 flex items-center justify-between border-t border-slate-100 pt-4">

                      <span className="text-xs font-extrabold text-blue-700">
                        Start enrollment
                      </span>

                      <ArrowRight className="h-4 w-4 text-blue-600 transition-transform group-hover:translate-x-1" />

                    </div>

                  </motion.button>

                  {/* TUTOR CARD */}

                  <motion.button
                    type="button"
                    whileHover={{
                      y: -5,
                    }}
                    whileTap={{
                      scale: 0.99,
                    }}
                    onClick={goToTutorEnrollment}
                    className="group relative w-full overflow-hidden rounded-[28px] border border-violet-100 bg-white/95 p-6 text-left shadow-[0_18px_50px_rgba(109,40,217,0.06)] backdrop-blur-2xl transition-all duration-300 hover:border-violet-300 hover:shadow-[0_25px_60px_rgba(109,40,217,0.10)]"
                  >

                    <div className="absolute -bottom-20 -right-12 h-52 w-52 rounded-full bg-violet-100/80 blur-[75px] transition-all duration-500 group-hover:bg-violet-200/80" />

                    <div className="relative flex items-start gap-5">

                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-100">
                        <BriefcaseBusiness className="h-7 w-7 text-violet-700" />
                      </div>

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-4">

                          <div>

                            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-violet-600">
                              For Educators
                            </p>

                            <h2 className="mt-1 text-xl font-black text-slate-900 sm:text-2xl">
                              Apply as a Tutor
                            </h2>

                          </div>

                          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 transition-all duration-300 group-hover:border-violet-200 group-hover:bg-violet-50 sm:flex">

                            <ArrowRight className="h-4 w-4 text-slate-500 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-violet-600" />

                          </div>

                        </div>

                        <p className="mt-3 text-sm leading-6 text-slate-500">
                          Submit your teaching application and become part of
                          the Scholiqen Academy tutor community.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">

                          {tutorBenefits.slice(0, 2).map((benefit) => (

                            <span
                              key={benefit}
                              className="rounded-lg border border-violet-100 bg-violet-50/70 px-2.5 py-1.5 text-[11px] font-medium text-violet-700"
                            >
                              {benefit}
                            </span>

                          ))}

                        </div>

                      </div>

                    </div>

                    <div className="relative mt-5 flex items-center justify-between border-t border-slate-100 pt-4">

                      <span className="text-xs font-extrabold text-violet-700">
                        Start tutor application
                      </span>

                      <ArrowRight className="h-4 w-4 text-violet-600 transition-transform group-hover:translate-x-1" />

                    </div>

                  </motion.button>

                  {/* EXISTING STUDENT */}

                  <div className="relative rounded-2xl border border-slate-200 bg-white/85 px-5 py-4 text-center shadow-sm backdrop-blur-xl">

                    <p className="text-sm text-slate-500">
                      Already enrolled as a student?
                    </p>

                    <button
                      type="button"
                      onClick={goToStudentLogin}
                      className="mt-2 inline-flex items-center gap-2 font-extrabold text-blue-700 transition-colors hover:text-indigo-700"
                    >

                      <LogIn className="h-4 w-4" />

                      Enter Student Portal

                    </button>

                  </div>

                </div>

              </motion.div>

            </div>

          </section>

          {/* ===================================================
              FEATURES
          =================================================== */}

          <section className="border-y border-white/70 bg-white/45 backdrop-blur-xl">

            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10">

              <div className="mb-10 max-w-2xl">

                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-600">
                  The Academy Experience
                </p>

                <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                  A digital school built around students.
                </h2>

                <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base">
                  Scholiqen Academy brings enrollment, learning, assessment
                  and student progress together in one focused environment.
                </p>

              </div>

              <div className="grid gap-5 md:grid-cols-3">

                {features.map((feature, index) => {
                  const Icon = feature.icon;

                  return (
                    <motion.div
                      key={feature.title}
                      initial={{
                        opacity: 0,
                        y: 20,
                      }}
                      whileInView={{
                        opacity: 1,
                        y: 0,
                      }}
                      viewport={{
                        once: true,
                        amount: 0.2,
                      }}
                      transition={{
                        duration: 0.5,
                        delay: index * 0.08,
                      }}
                      whileHover={{
                        y: -4,
                      }}
                      className="group rounded-3xl border border-white/80 bg-white/80 p-6 shadow-[0_10px_35px_rgba(15,23,42,0.035)] backdrop-blur-xl transition-all duration-300 hover:border-blue-200 hover:shadow-[0_18px_45px_rgba(37,99,235,0.08)]"
                    >

                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50">

                        <Icon className="h-5 w-5 text-blue-700 transition-transform duration-300 group-hover:scale-110" />

                      </div>

                      <h3 className="mt-5 text-lg font-extrabold text-slate-900">
                        {feature.title}
                      </h3>

                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        {feature.text}
                      </p>

                    </motion.div>
                  );
                })}

              </div>

            </div>

          </section>

          {/* ===================================================
              STUDENT AND TUTOR SECTIONS
          =================================================== */}

          <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">

            <div className="grid gap-6 lg:grid-cols-2">

              {/* STUDENT */}

              <motion.div
                initial={{
                  opacity: 0,
                  x: -25,
                }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                }}
                viewport={{
                  once: true,
                  amount: 0.2,
                }}
                className="relative overflow-hidden rounded-[32px] border border-blue-100 bg-gradient-to-br from-white via-blue-50/80 to-indigo-50/80 p-7 shadow-[0_15px_50px_rgba(37,99,235,0.06)] sm:p-9"
              >

                <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-blue-200/50 blur-[80px]" />

                <div className="relative">

                  <div className="flex items-center gap-3">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-white shadow-sm">
                      <UserRound className="h-5 w-5 text-blue-700" />
                    </div>

                    <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-700">
                      Students
                    </span>

                  </div>

                  <h3 className="mt-6 text-2xl font-black text-slate-900 sm:text-3xl">
                    Your school journey starts here.
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    Enroll into Scholiqen Academy, receive your student
                    credentials and access a dedicated portal designed around
                    your class and academic journey.
                  </p>

                  <div className="mt-6 space-y-3">

                    {studentBenefits.map((item) => (

                      <div
                        key={item}
                        className="flex items-center gap-3 text-sm font-medium text-slate-600"
                      >

                        <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />

                        {item}

                      </div>

                    ))}

                  </div>

                  <button
                    type="button"
                    onClick={goToStudentEnrollment}
                    className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                  >

                    Start Student Enrollment

                    <ArrowRight className="h-4 w-4" />

                  </button>

                </div>

              </motion.div>

              {/* TUTOR */}

              <motion.div
                initial={{
                  opacity: 0,
                  x: 25,
                }}
                whileInView={{
                  opacity: 1,
                  x: 0,
                }}
                viewport={{
                  once: true,
                  amount: 0.2,
                }}
                className="relative overflow-hidden rounded-[32px] border border-violet-100 bg-gradient-to-br from-white via-violet-50/80 to-indigo-50/80 p-7 shadow-[0_15px_50px_rgba(109,40,217,0.05)] sm:p-9"
              >

                <div className="absolute -bottom-20 -right-20 h-52 w-52 rounded-full bg-violet-200/50 blur-[85px]" />

                <div className="relative">

                  <div className="flex items-center gap-3">

                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-100 bg-white shadow-sm">
                      <BriefcaseBusiness className="h-5 w-5 text-violet-700" />
                    </div>

                    <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-violet-700">
                      Tutors
                    </span>

                  </div>

                  <h3 className="mt-6 text-2xl font-black text-slate-900 sm:text-3xl">
                    Share your knowledge.
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-slate-600">
                    Apply to become part of the Scholiqen teaching community
                    and help primary and secondary students learn through
                    quality digital education.
                  </p>

                  <div className="mt-6 space-y-3">

                    {tutorBenefits.map((item) => (

                      <div
                        key={item}
                        className="flex items-center gap-3 text-sm font-medium text-slate-600"
                      >

                        <CheckCircle2 className="h-4 w-4 shrink-0 text-violet-600" />

                        {item}

                      </div>

                    ))}

                  </div>

                  <button
                    type="button"
                    onClick={goToTutorEnrollment}
                    className="mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                  >

                    Apply as Tutor

                    <ArrowRight className="h-4 w-4" />

                  </button>

                </div>

              </motion.div>

            </div>

          </section>

          {/* ===================================================
              FINAL CTA
          =================================================== */}

          <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:px-10 lg:pb-28">

            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              whileInView={{
                opacity: 1,
                y: 0,
              }}
              viewport={{
                once: true,
                amount: 0.25,
              }}
              className="relative overflow-hidden rounded-[36px] border border-white/80 bg-gradient-to-r from-blue-50/90 via-white/90 to-violet-50/90 p-8 text-center shadow-[0_20px_65px_rgba(37,99,235,0.07)] backdrop-blur-xl sm:p-12"
            >

              {/* DECORATION */}

              <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-200/40 blur-[100px]" />

              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-blue-200/40" />

              <div className="absolute -left-20 -bottom-24 h-64 w-64 rounded-full border border-violet-200/40" />

              <div className="relative">

                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white shadow-md shadow-blue-900/5">

                  <Sparkles className="h-7 w-7 text-blue-600" />

                </div>

                <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black text-slate-900 sm:text-4xl">
                  Ready to join Scholiqen Academy?
                </h2>

                <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500">
                  Students can enroll directly. Tutors can submit an
                  application for review. No existing Scholiqen account is
                  required to begin.
                </p>

                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

                  <button
                    type="button"
                    onClick={goToStudentEnrollment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                  >

                    <GraduationCap className="h-4 w-4" />

                    Enroll as Student

                  </button>

                  <button
                    type="button"
                    onClick={goToTutorEnrollment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-6 py-3.5 text-sm font-extrabold text-violet-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50"
                  >

                    <BriefcaseBusiness className="h-4 w-4" />

                    Apply as Tutor

                  </button>

                </div>

                <button
                  type="button"
                  onClick={goToStudentLogin}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition-colors hover:text-blue-700"
                >

                  <LogIn className="h-4 w-4" />

                  Already enrolled? Enter your Student Portal

                </button>

              </div>

            </motion.div>

          </section>

        </main>

        {/* ===================================================
            FOOTER
        =================================================== */}

        <footer className="border-t border-white/70 bg-white/75 backdrop-blur-xl">

          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">

            <div>

              <p className="text-sm font-black tracking-wide text-slate-900">
                SCHOLIQEN ACADEMY
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Learn. Teach. Grow.
              </p>

            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">

              <ShieldCheck className="h-4 w-4 text-blue-600" />

              Digital School Platform

            </div>

          </div>

        </footer>

      </div>

    </div>
  );
};

export default Academy;
