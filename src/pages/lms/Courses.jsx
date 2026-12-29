
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  FileText,
  Layers3,
  GraduationCap,
  Sparkles,
  ChevronRight,
  Target,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

import CourseHero from "../../components/courses/CourseHero";

const API_BASE =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000/api";

/* =========================================================
   STAT COLORS
========================================================= */

const statThemes = {
  cyan: {
    border: "border-cyan-200",
    icon: "bg-cyan-100 text-cyan-700",
    number: "text-cyan-800",
    glow: "hover:shadow-cyan-200/60",
  },
  violet: {
    border: "border-violet-200",
    icon: "bg-violet-100 text-violet-700",
    number: "text-violet-800",
    glow: "hover:shadow-violet-200/60",
  },
  blue: {
    border: "border-blue-200",
    icon: "bg-blue-100 text-blue-700",
    number: "text-blue-800",
    glow: "hover:shadow-blue-200/60",
  },
};

/* =========================================================
   PAGE
========================================================= */

export default function Courses() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    publishedCourses: null,
    courseCategories: null,
    learningMaterials: null,
  });

  const [loading, setLoading] = useState(true);

  /* =========================================================
     LOAD LIVE BACKEND STATS
  ========================================================= */

  useEffect(() => {
    let cancelled = false;

    const loadStats = async () => {
      try {
        setLoading(true);

        const response = await fetch(`${API_BASE}/courses/stats`);

        if (!response.ok) {
          throw new Error(
            `Failed to fetch course statistics: ${response.status}`
          );
        }

        const data = await response.json();

        if (cancelled) return;

        const backendStats = data?.stats || {};

        setStats({
          publishedCourses:
            backendStats.publishedCourses ??
            backendStats.published_courses ??
            backendStats.courses ??
            null,

          courseCategories:
            backendStats.courseCategories ??
            backendStats.course_categories ??
            backendStats.categories ??
            null,

          learningMaterials:
            backendStats.learningMaterials ??
            backendStats.learning_materials ??
            backendStats.materials ??
            null,
        });
      } catch (error) {
        console.error("Courses statistics error:", error);

        if (!cancelled) {
          setStats({
            publishedCourses: null,
            courseCategories: null,
            learningMaterials: null,
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStats();

    return () => {
      cancelled = true;
    };
  }, []);

  /* =========================================================
     NAVIGATION
  ========================================================= */

  const handleBrowseCourses = () => {
    document.getElementById("learning-content")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleSubjects = () => {
    navigate("/subjects");
  };

  /* =========================================================
     LIVE BACKEND STATS
  ========================================================= */

  const statItems = [
    {
      label: "Published Courses",
      value: stats.publishedCourses,
      icon: BookOpen,
      theme: "cyan",
      description: "Courses available to explore",
    },
    {
      label: "Course Categories",
      value: stats.courseCategories,
      icon: Layers3,
      theme: "violet",
      description: "Organized learning areas",
    },
    {
      label: "Learning Materials",
      value: stats.learningMaterials,
      icon: FileText,
      theme: "blue",
      description: "Resources available for study",
    },
  ];

  const learningFeatures = [
    {
      title: "Courses",
      description:
        "Explore published courses and organized educational content.",
      icon: BookOpen,
      color: "cyan",
      number: "01",
    },
    {
      title: "Subjects",
      description:
        "Find the subject you want to study and continue learning.",
      icon: Target,
      color: "violet",
      number: "02",
    },
    {
      title: "Study",
      description:
        "Stay focused and work through your available learning content.",
      icon: GraduationCap,
      color: "emerald",
      number: "03",
    },
    {
      title: "Documents",
      description:
        "Access uploaded PDF files and other learning materials.",
      icon: FileText,
      color: "orange",
      number: "04",
    },
  ];

  const featureColors = {
    cyan: {
      icon: "bg-cyan-100 text-cyan-700",
      number: "text-cyan-700",
      border: "border-cyan-200",
      glow: "hover:shadow-cyan-100",
    },
    violet: {
      icon: "bg-violet-100 text-violet-700",
      number: "text-violet-700",
      border: "border-violet-200",
      glow: "hover:shadow-violet-100",
    },
    emerald: {
      icon: "bg-emerald-100 text-emerald-700",
      number: "text-emerald-700",
      border: "border-emerald-200",
      glow: "hover:shadow-emerald-100",
    },
    orange: {
      icon: "bg-orange-100 text-orange-700",
      number: "text-orange-700",
      border: "border-orange-200",
      glow: "hover:shadow-orange-100",
    },
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#e1ebf8] text-[#183653]">

      {/* =====================================================
          BACKGROUND
      ===================================================== */}

      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#dceafa_0%,#e6eafb_42%,#e2f5f8_100%)]" />

        <div className="absolute -left-40 top-10 h-[560px] w-[560px] rounded-full bg-blue-400/30 blur-[120px]" />

        <div className="absolute -right-40 top-[22%] h-[600px] w-[600px] rounded-full bg-cyan-400/30 blur-[140px]" />

        <div className="absolute bottom-[-180px] left-[28%] h-[600px] w-[600px] rounded-full bg-violet-400/25 blur-[150px]" />

        <div className="absolute right-[20%] top-[65%] h-[350px] w-[350px] rounded-full bg-sky-300/30 blur-[110px]" />

        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(45,95,150,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(45,95,150,0.25) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
      </div>

      <div className="relative z-10">

        {/* =====================================================
            HERO
        ===================================================== */}

        <CourseHero onBrowseCourses={handleBrowseCourses} />

        {/* =====================================================
            LIVE BACKEND STATS
        ===================================================== */}

        <section className="border-y border-white/70 bg-white/45 backdrop-blur-xl">
          <div className="mx-auto max-w-7xl px-6 py-9 lg:px-8">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-700">
                  Learning at a glance
                </p>
                <h2 className="mt-1 text-xl font-black text-[#183653]">
                  Explore our learning resources
                </h2>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live platform statistics
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {statItems.map((item, index) => {
                const Icon = item.icon;
                const theme = statThemes[item.theme];

                return (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      delay: index * 0.08,
                      duration: 0.45,
                    }}
                    className={`group rounded-3xl border ${theme.border} bg-white/85 p-6 shadow-[0_12px_35px_rgba(40,80,130,0.07)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:shadow-xl ${theme.glow}`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-black uppercase tracking-[0.15em] text-slate-500">
                          {item.label}
                        </p>

                        <p className={`mt-3 text-4xl font-black ${theme.number}`}>
                          {loading ? "—" : item.value ?? "—"}
                        </p>

                        <p className="mt-2 text-sm text-slate-500">
                          {item.description}
                        </p>
                      </div>

                      <div
                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${theme.icon}`}
                      >
                        <Icon size={25} />
                      </div>
                    </div>

                    <div className="mt-5 h-1 overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: "100%" }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, delay: 0.2 + index * 0.1 }}
                        className={`h-full rounded-full ${
                          item.theme === "cyan"
                            ? "bg-gradient-to-r from-cyan-400 to-sky-500"
                            : item.theme === "violet"
                              ? "bg-gradient-to-r from-violet-400 to-purple-500"
                              : "bg-gradient-to-r from-blue-400 to-indigo-500"
                        }`}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =====================================================
            YOUR LEARNING SPACE
        ===================================================== */}

        <section
          id="learning-content"
          className="scroll-mt-24 border-b border-white/70 bg-gradient-to-br from-[#e5edfb]/85 via-[#eaf4fc]/90 to-[#e1f5f7]/85"
        >
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
            <div className="grid gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">

              {/* LEFT */}

              <motion.div
                initial={{ opacity: 0, x: -25 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55 }}
              >
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-white/75 px-4 py-2 text-xs font-black uppercase tracking-[0.17em] text-cyan-800 shadow-sm">
                  <Sparkles size={14} />
                  Your learning space
                </div>

                <h2 className="max-w-2xl text-3xl font-black leading-tight tracking-tight text-[#153453] md:text-5xl">
                  Learning that is organized around what you want to master.
                </h2>

                <div className="mt-6 max-w-2xl space-y-4 text-base leading-8 text-slate-600">
                  <p>
                    Explore published courses and learning materials designed
                    to help you study with structure and confidence.
                  </p>

                  <p>
                    Find the subjects you want to learn and access the available
                    educational content from one learning space.
                  </p>

                  <p>
                    New courses and learning materials added through the
                    backend can automatically become available to students.
                  </p>
                </div>

                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleBrowseCourses}
                    className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-blue-300/40 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-300/40"
                  >
                    Browse Courses
                    <ArrowRight
                      size={17}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handleSubjects}
                    className="group inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-white/75 px-5 py-3.5 text-sm font-bold text-violet-800 shadow-sm transition hover:-translate-y-1 hover:bg-white hover:shadow-md"
                  >
                    View Subjects
                    <ChevronRight
                      size={17}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </button>
                </div>

                <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    Organized learning
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-600" />
                    Accessible resources
                  </span>
                </div>
              </motion.div>

              {/* RIGHT */}

              <motion.div
                initial={{ opacity: 0, x: 25 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55 }}
                className="relative"
              >
                <div className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-blue-300/35 via-cyan-200/30 to-violet-300/35 blur-2xl" />

                <div className="relative grid grid-cols-2 gap-4">
                  {learningFeatures.map((feature, index) => {
                    const Icon = feature.icon;
                    const colors = featureColors[feature.color];

                    return (
                      <motion.div
                        key={feature.title}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.08 }}
                        className={`rounded-3xl border ${colors.border} bg-white/85 p-5 shadow-[0_14px_35px_rgba(40,80,130,0.08)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:shadow-xl ${colors.glow}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${colors.icon}`}>
                            <Icon size={23} />
                          </div>

                          <span className={`text-xs font-black ${colors.number}`}>
                            {feature.number}
                          </span>
                        </div>

                        <h3 className="mt-6 text-lg font-black text-[#183653]">
                          {feature.title}
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                          {feature.description}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* =====================================================
            HOW LEARNING WORKS
        ===================================================== */}

        <section className="border-y border-white/70 bg-white/40 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">

            <div className="max-w-2xl">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-800">
                Simple learning flow
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-tight text-[#153453] md:text-4xl">
                How learning works
              </h2>

              <p className="mt-4 leading-7 text-slate-600">
                Explore your available courses, open the learning content,
                and use the uploaded materials to study.
              </p>
            </div>

            <div className="mt-11 grid gap-5 md:grid-cols-3">

              {/* STEP 01 */}

              <motion.div
                whileHover={{ y: -5 }}
                className="rounded-3xl border border-cyan-200 bg-gradient-to-br from-white to-cyan-50/80 p-7 shadow-[0_12px_35px_rgba(40,80,130,0.07)] transition-shadow hover:shadow-xl hover:shadow-cyan-100"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-cyan-700">01</span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-700">
                    <BookOpen size={22} />
                  </div>
                </div>

                <h3 className="mt-8 text-xl font-black text-[#183653]">
                  Explore Courses
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Choose a published course that matches what you want to
                  learn.
                </p>

                <div className="mt-7 h-1.5 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-transparent" />
              </motion.div>

              {/* STEP 02 */}

              <motion.div
                whileHover={{ y: -5 }}
                className="rounded-3xl border border-violet-200 bg-gradient-to-br from-white to-violet-50/80 p-7 shadow-[0_12px_35px_rgba(40,80,130,0.07)] transition-shadow hover:shadow-xl hover:shadow-violet-100"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-violet-700">02</span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                    <GraduationCap size={22} />
                  </div>
                </div>

                <h3 className="mt-8 text-xl font-black text-[#183653]">
                  Learn and Practise
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Open the course and work through the educational content
                  available to you.
                </p>

                <div className="mt-7 h-1.5 rounded-full bg-gradient-to-r from-violet-400 via-purple-400 to-transparent" />
              </motion.div>

              {/* STEP 03 */}

              <motion.div
                whileHover={{ y: -5 }}
                className="rounded-3xl border border-orange-200 bg-gradient-to-br from-white to-orange-50/80 p-7 shadow-[0_12px_35px_rgba(40,80,130,0.07)] transition-shadow hover:shadow-xl hover:shadow-orange-100"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-orange-700">03</span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                    <FileText size={22} />
                  </div>
                </div>

                <h3 className="mt-8 text-xl font-black text-[#183653]">
                  Use Learning Materials
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Open or download uploaded documents and learning materials
                  for study.
                </p>

                <div className="mt-7 h-1.5 rounded-full bg-gradient-to-r from-orange-400 via-amber-400 to-transparent" />
              </motion.div>
            </div>
          </div>
        </section>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        <footer className="border-t border-white/70 bg-gradient-to-r from-[#dceafa] via-[#e8edfb] to-[#def3f6]">
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-6 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8">
            <div>
              <p className="text-xl font-black tracking-tight text-[#153453]">
                Scholiqen
              </p>

              <p className="mt-1 text-sm font-medium text-slate-600">
                Learn. Practise. Grow.
              </p>
            </div>

            <p className="text-sm font-medium text-slate-500">
              © {new Date().getFullYear()} Scholiqen. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </main>
  );
}
