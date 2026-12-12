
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
  ArrowUpRight,
  LockKeyhole,
} from "lucide-react";

const Academy = () => {
  const navigate = useNavigate();

  /* =========================================================
     NAVIGATION
  ========================================================= */

  const goToStudentEnrollment = () => {
    navigate("/academy/student-enrollment");
  };

  const goToTutorEnrollment = () => {
    navigate("/academy/tutor-enrollment");
  };

  const goToStudentLogin = () => {
    navigate("/academy/student-enrollment-login");
  };

  const goToTutorLogin = () => {
    navigate("/academy/login");
  };

  /* =========================================================
     FEATURES
  ========================================================= */

  const features = [
    {
      icon: BookOpen,
      number: "01",
      title: "Structured Learning",
      text: "Explore organized lessons, learning materials, assessments and school-focused programmes.",
      accent: "blue",
    },
    {
      icon: Users,
      number: "02",
      title: "Students & Tutors",
      text: "A connected academic environment where students learn and qualified tutors guide their progress.",
      accent: "violet",
    },
    {
      icon: PlayCircle,
      number: "03",
      title: "Learn Online",
      text: "Access your academic resources, lessons and learning experience from wherever you are.",
      accent: "cyan",
    },
  ];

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

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#edf3fc] text-slate-800">

      {/* =====================================================
          PREMIUM BACKGROUND
      ===================================================== */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">

        <div className="absolute inset-0 bg-[linear-gradient(135deg,#e8f0ff_0%,#f4f3ff_35%,#edf5ff_68%,#e9f1fc_100%)]" />

        {/* Ambient lighting */}

        <div className="absolute -left-[20%] -top-[25%] h-[850px] w-[850px] rounded-full bg-blue-400/25 blur-[150px]" />

        <div className="absolute -right-[15%] top-[5%] h-[750px] w-[750px] rounded-full bg-violet-400/25 blur-[160px]" />

        <div className="absolute -bottom-[35%] left-[20%] h-[900px] w-[900px] rounded-full bg-indigo-400/20 blur-[170px]" />

        <div className="absolute right-[15%] top-[45%] h-[600px] w-[600px] rounded-full bg-cyan-300/20 blur-[150px]" />

        <div className="absolute left-[35%] top-[15%] h-[550px] w-[550px] rounded-full bg-white/65 blur-[140px]" />

        {/* Soft light streaks */}

        <div className="absolute left-[-10%] top-[28%] h-[2px] w-[85%] rotate-[18deg] bg-gradient-to-r from-transparent via-blue-400/30 to-transparent blur-sm" />

        <div className="absolute right-[-10%] top-[70%] h-[2px] w-[80%] -rotate-[18deg] bg-gradient-to-r from-transparent via-violet-400/30 to-transparent blur-sm" />

        {/* Grid texture */}

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(71,85,105,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(71,85,105,0.8) 1px, transparent 1px)",
            backgroundSize: "85px 85px",
          }}
        />

        {/* Dot texture */}

        <div
          className="absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #64748b 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Decorative orbit rings */}

        <div className="absolute -left-[220px] top-[18%] h-[600px] w-[600px] rounded-full border border-blue-400/15" />

        <div className="absolute -left-[150px] top-[23%] h-[460px] w-[460px] rounded-full border border-blue-400/15" />

        <div className="absolute -right-[250px] top-[38%] h-[700px] w-[700px] rounded-full border border-violet-400/15" />

        <div className="absolute -right-[160px] top-[45%] h-[520px] w-[520px] rounded-full border border-violet-400/15" />

        {/* Floating light points */}

        <div className="absolute left-[12%] top-[48%] h-2 w-2 rounded-full bg-blue-500/60 shadow-[0_0_35px_12px_rgba(59,130,246,0.2)]" />

        <div className="absolute right-[17%] top-[22%] h-2 w-2 rounded-full bg-violet-500/60 shadow-[0_0_35px_12px_rgba(139,92,246,0.2)]" />

        <div className="absolute bottom-[20%] right-[35%] h-2 w-2 rounded-full bg-cyan-500/60 shadow-[0_0_30px_10px_rgba(6,182,212,0.2)]" />

        {/* Bottom fade */}

        <div className="absolute inset-x-0 bottom-0 h-[350px] bg-gradient-to-t from-white/40 to-transparent" />

      </div>

      <div className="relative z-10">

        {/* =====================================================
            NAVBAR
        ===================================================== */}

        <header className="sticky top-0 z-50 border-b border-white/70 bg-white/75 shadow-[0_8px_40px_rgba(30,41,59,0.06)] backdrop-blur-2xl">

          <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">

            <button
              type="button"
              onClick={() => navigate("/academy")}
              className="group flex items-center gap-3"
            >
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-100 shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:shadow-md">
                <GraduationCap className="h-6 w-6 text-blue-700" />
                <span className="absolute inset-0 rounded-2xl border border-blue-400/0 transition-all group-hover:border-blue-400/30" />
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

            <div className="flex items-center gap-2 sm:gap-3">

              <button
                type="button"
                onClick={goToStudentLogin}
                className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white/90 px-3 py-2.5 text-sm font-bold text-blue-700 shadow-sm transition-all hover:border-blue-300 hover:bg-blue-50 sm:px-4"
              >
                <LogIn className="h-4 w-4" />
                <span className="hidden sm:inline">Student Login</span>
                <span className="sm:hidden">Student</span>
              </button>

              <button
                type="button"
                onClick={goToTutorLogin}
                className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white/90 px-3 py-2.5 text-sm font-bold text-violet-700 shadow-sm transition-all hover:border-violet-300 hover:bg-violet-50 sm:px-4"
              >
                <LockKeyhole className="h-4 w-4" />
                <span className="hidden sm:inline">Tutor Login</span>
                <span className="sm:hidden">Tutor</span>
              </button>

              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:bg-slate-50 md:inline-flex"
              >
                <ChevronLeft className="h-4 w-4" />
                Dashboard
              </button>

            </div>
          </div>
        </header>

        <main>

          {/* =====================================================
              HERO
          ===================================================== */}

          <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:px-10 lg:pb-28">

            <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">

              {/* LEFT CONTENT */}

              <motion.div
                initial={{ opacity: 0, x: -35 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7 }}
              >

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.5 }}
                  className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/80 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em] text-blue-700 shadow-[0_5px_20px_rgba(37,99,235,0.06)] backdrop-blur-xl"
                >
                  <Sparkles className="h-4 w-4" />
                  Scholiqen Academy
                  <span className="ml-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </motion.div>

                <h1 className="max-w-3xl text-4xl font-black leading-[1.04] tracking-tight text-slate-950 sm:text-5xl lg:text-7xl">
                  Learn.
                  <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                    {" "}Teach.
                  </span>
                  <br />
                  Grow.
                </h1>

                <p className="mt-7 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                  Welcome to Scholiqen Academy — a modern school learning
                  environment built for primary and secondary students,
                  qualified tutors and academic growth.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  {[
                    "Primary & Secondary",
                    "Qualified Tutors",
                    "Online Learning",
                  ].map((item) => (
                    <div
                      key={item}
                      className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur-xl"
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
                    educators.
                  </span>
                </div>

                <div className="mt-9 flex flex-col gap-3 sm:flex-row">

                  <button
                    type="button"
                    onClick={goToStudentEnrollment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(37,99,235,0.22)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(37,99,235,0.28)]"
                  >
                    <GraduationCap className="h-4 w-4" />
                    Enroll as Student
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={goToTutorEnrollment}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white/85 px-6 py-3.5 text-sm font-extrabold text-violet-700 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-violet-300 hover:bg-violet-50 hover:shadow-lg"
                  >
                    <BriefcaseBusiness className="h-4 w-4" />
                    Apply as Tutor
                    <ArrowUpRight className="h-4 w-4" />
                  </button>

                </div>

                <button
                  type="button"
                  onClick={goToTutorLogin}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-violet-700 transition-colors hover:text-indigo-700"
                >
                  <LockKeyhole className="h-4 w-4" />
                  Already a tutor? Sign in to your dashboard
                  <ArrowRight className="h-4 w-4" />
                </button>

              </motion.div>

              {/* RIGHT CONTENT */}

              <motion.div
                initial={{ opacity: 0, x: 35 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.15 }}
                className="relative"
              >

                <div className="absolute inset-8 rounded-[40px] bg-gradient-to-br from-blue-300/40 via-indigo-300/30 to-violet-300/40 blur-[85px]" />

                <div className="relative space-y-5">

                  {/* STUDENT CARD */}

                  <motion.button
                    type="button"
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={goToStudentEnrollment}
                    className="group relative w-full overflow-hidden rounded-[28px] border border-white/90 bg-white/85 p-6 text-left shadow-[0_20px_60px_rgba(30,64,175,0.09)] backdrop-blur-2xl transition-all duration-300 hover:border-blue-200 hover:bg-white"
                  >
                    <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-blue-200/70 blur-[70px] transition-all group-hover:bg-blue-300/70" />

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

                          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 transition-all group-hover:border-blue-200 group-hover:bg-blue-50 sm:flex">
                            <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-blue-600" />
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
                              className="rounded-lg border border-blue-100 bg-blue-50/80 px-2.5 py-1.5 text-[11px] font-medium text-blue-700"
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
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={goToTutorEnrollment}
                    className="group relative w-full overflow-hidden rounded-[28px] border border-white/90 bg-white/85 p-6 text-left shadow-[0_20px_60px_rgba(109,40,217,0.08)] backdrop-blur-2xl transition-all duration-300 hover:border-violet-200 hover:bg-white"
                  >
                    <div className="absolute -bottom-20 -right-12 h-52 w-52 rounded-full bg-violet-200/70 blur-[75px] transition-all group-hover:bg-violet-300/70" />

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

                          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 transition-all group-hover:border-violet-200 group-hover:bg-violet-50 sm:flex">
                            <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1 group-hover:text-violet-600" />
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
                              className="rounded-lg border border-violet-100 bg-violet-50/80 px-2.5 py-1.5 text-[11px] font-medium text-violet-700"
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

                  <div className="relative rounded-2xl border border-white/90 bg-white/75 px-5 py-4 text-center shadow-[0_10px_35px_rgba(15,23,42,0.04)] backdrop-blur-xl">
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

                  {/* EXISTING TUTOR */}

                  <div className="relative rounded-2xl border border-violet-100 bg-gradient-to-r from-white/90 via-violet-50/80 to-indigo-50/80 px-5 py-4 text-center shadow-[0_10px_35px_rgba(109,40,217,0.05)] backdrop-blur-xl">
                    <p className="text-sm text-slate-500">
                      Already a verified Scholiqen tutor?
                    </p>

                    <button
                      type="button"
                      onClick={goToTutorLogin}
                      className="mt-2 inline-flex items-center gap-2 font-extrabold text-violet-700 transition-colors hover:text-indigo-700"
                    >
                      <LockKeyhole className="h-4 w-4" />
                      Enter Tutor Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                </div>
              </motion.div>
            </div>
          </section>

          {/* =====================================================
              FEATURES
          ===================================================== */}

          <section className="relative border-y border-white/80 bg-white/35 backdrop-blur-xl">

            <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10">

              <div className="mb-10 max-w-2xl">
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-600">
                  The Academy Experience
                </p>

                <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                  A digital school built around students.
                </h2>

                <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
                  Scholiqen Academy brings enrollment, learning, assessment
                  and student progress together in one focused environment.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {features.map((feature, index) => {
                  const Icon = feature.icon;

                  const accentStyles = {
                    blue: {
                      icon: "border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-700",
                      number: "text-blue-600",
                    },
                    violet: {
                      icon: "border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 text-violet-700",
                      number: "text-violet-600",
                    },
                    cyan: {
                      icon: "border-cyan-100 bg-gradient-to-br from-cyan-50 to-blue-50 text-cyan-700",
                      number: "text-cyan-600",
                    },
                  };

                  return (
                    <motion.div
                      key={feature.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.5, delay: index * 0.08 }}
                      whileHover={{ y: -5 }}
                      className="group relative overflow-hidden rounded-3xl border border-white/90 bg-white/75 p-7 shadow-[0_12px_40px_rgba(15,23,42,0.045)] backdrop-blur-xl transition-all duration-300 hover:border-blue-200 hover:bg-white hover:shadow-[0_20px_50px_rgba(37,99,235,0.09)]"
                    >
                      <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-blue-100/50 blur-[55px] transition-all group-hover:bg-blue-200/60" />

                      <div className="relative flex items-center justify-between">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${accentStyles[feature.accent].icon}`}>
                          <Icon className="h-5 w-5" />
                        </div>

                        <span className={`text-xs font-black tracking-[0.2em] ${accentStyles[feature.accent].number}`}>
                          {feature.number}
                        </span>
                      </div>

                      <h3 className="relative mt-6 text-lg font-extrabold text-slate-900">
                        {feature.title}
                      </h3>

                      <p className="relative mt-2 text-sm leading-7 text-slate-500">
                        {feature.text}
                      </p>

                      <div className="relative mt-6 h-1 w-12 rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300 group-hover:w-20" />
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* =====================================================
              STUDENT AND TUTOR SECTIONS
          ===================================================== */}

          <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">

            <div className="grid gap-6 lg:grid-cols-2">

              {/* STUDENT */}

              <motion.div
                initial={{ opacity: 0, x: -25 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                className="group relative overflow-hidden rounded-[32px] border border-white/90 bg-gradient-to-br from-white/95 via-blue-50/90 to-indigo-100/80 p-7 shadow-[0_18px_55px_rgba(37,99,235,0.08)] sm:p-9"
              >
                <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-blue-300/30 blur-[85px]" />

                <div className="absolute bottom-0 left-0 h-1 w-0 bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500 group-hover:w-full" />

                <div className="relative">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-white shadow-sm">
                      <UserRound className="h-5 w-5 text-blue-700" />
                    </div>

                    <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-700">
                      Students
                    </span>
                  </div>

                  <h3 className="mt-6 text-2xl font-black text-slate-950 sm:text-3xl">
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

                  <button
                    type="button"
                    onClick={goToStudentLogin}
                    className="ml-4 mt-8 inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition-colors hover:text-indigo-700"
                  >
                    Student Login
                    <LogIn className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>

              {/* TUTOR */}

              <motion.div
                initial={{ opacity: 0, x: 25 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                className="group relative overflow-hidden rounded-[32px] border border-white/90 bg-gradient-to-br from-white/95 via-violet-50/90 to-indigo-100/80 p-7 shadow-[0_18px_55px_rgba(109,40,217,0.07)] sm:p-9"
              >
                <div className="absolute -bottom-20 -right-20 h-56 w-56 rounded-full bg-violet-300/35 blur-[85px]" />

                <div className="absolute bottom-0 left-0 h-1 w-0 bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500 group-hover:w-full" />

                <div className="relative">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-100 bg-white shadow-sm">
                      <BriefcaseBusiness className="h-5 w-5 text-violet-700" />
                    </div>

                    <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-violet-700">
                      Tutors
                    </span>
                  </div>

                  <h3 className="mt-6 text-2xl font-black text-slate-950 sm:text-3xl">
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

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={goToTutorEnrollment}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-violet-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                    >
                      Apply as Tutor
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={goToTutorLogin}
                      className="inline-flex items-center gap-2 text-sm font-bold text-violet-700 transition-colors hover:text-indigo-700"
                    >
                      Tutor Login
                      <LogIn className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>

            </div>
          </section>

          {/* =====================================================
              FINAL CTA
          ===================================================== */}

          <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:px-10 lg:pb-28">

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              className="relative overflow-hidden rounded-[36px] border border-white/90 bg-gradient-to-r from-blue-50/95 via-white/90 to-violet-50/95 p-8 text-center shadow-[0_25px_75px_rgba(37,99,235,0.09)] backdrop-blur-2xl sm:p-12"
            >
              <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-200/40 blur-[110px]" />

              <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-blue-300/30" />

              <div className="absolute -left-20 -bottom-24 h-64 w-64 rounded-full border border-violet-300/30" />

              <div className="relative">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-white shadow-md shadow-blue-900/5">
                  <Sparkles className="h-7 w-7 text-blue-600" />
                </div>

                <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-black text-slate-950 sm:text-4xl">
                  Ready to join Scholiqen Academy?
                </h2>

                <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500">
                  Students can enroll directly. Tutors can submit an
                  application for review. Existing students and verified
                  tutors can access their respective portals.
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
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-violet-900/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    <BriefcaseBusiness className="h-4 w-4" />
                    Apply as Tutor
                  </button>
                </div>

                <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={goToStudentLogin}
                    className="inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition-colors hover:text-indigo-700"
                  >
                    <LogIn className="h-4 w-4" />
                    Student Portal
                  </button>

                  <span className="hidden h-4 w-px bg-slate-300 sm:block" />

                  <button
                    type="button"
                    onClick={goToTutorLogin}
                    className="inline-flex items-center gap-2 text-sm font-bold text-violet-700 transition-colors hover:text-indigo-700"
                  >
                    <LockKeyhole className="h-4 w-4" />
                    Tutor Login
                  </button>
                </div>
              </div>
            </motion.div>
          </section>
        </main>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <footer className="border-t border-white/80 bg-white/65 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">

            <div>
              <p className="text-sm font-black tracking-wide text-slate-900">
                SCHOLIQEN ACADEMY
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Learn. Teach. Grow.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={goToStudentLogin}
                className="text-xs font-bold text-slate-500 transition-colors hover:text-blue-700"
              >
                Student Login
              </button>

              <button
                type="button"
                onClick={goToTutorLogin}
                className="text-xs font-bold text-slate-500 transition-colors hover:text-violet-700"
              >
                Tutor Login
              </button>

              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Digital School Platform
              </div>
            </div>

          </div>
        </footer>

      </div>
    </div>
  );
};

export default Academy;
