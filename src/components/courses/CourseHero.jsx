
import React from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Layers3,
  PlayCircle,
  GraduationCap,
  Sparkles,
  ArrowDown,
} from "lucide-react";

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 22,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const statItems = [
  {
    label: "Courses",
    icon: BookOpen,
    color: "text-cyan-700",
    background: "bg-cyan-100",
  },
  {
    label: "Categories",
    icon: Layers3,
    color: "text-violet-700",
    background: "bg-violet-100",
  },
  {
    label: "Lessons",
    icon: PlayCircle,
    color: "text-blue-700",
    background: "bg-blue-100",
  },
  {
    label: "Subjects",
    icon: GraduationCap,
    color: "text-emerald-700",
    background: "bg-emerald-100",
  },
];

const CourseHero = ({ onBrowseCourses }) => {
  return (
    <section className="relative isolate overflow-hidden border-b border-white/70 bg-[#dce8fb] text-[#183653]">

      {/* =====================================================
          NEW BACKGROUND
      ===================================================== */}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">

        {/* Main gradient */}
        <div className="absolute inset-0 bg-[linear-gradient(120deg,#c9ddf8_0%,#dce4fa_35%,#e5ddf8_68%,#c9eff3_100%)]" />

        {/* Strong blue glow */}
        <div className="absolute -left-40 -top-40 h-[650px] w-[650px] rounded-full bg-blue-500/30 blur-[130px]" />

        {/* Cyan glow */}
        <div className="absolute -right-48 top-[-80px] h-[650px] w-[650px] rounded-full bg-cyan-400/35 blur-[140px]" />

        {/* Lavender glow */}
        <div className="absolute bottom-[-320px] left-[25%] h-[700px] w-[700px] rounded-full bg-violet-400/35 blur-[150px]" />

        {/* Secondary blue glow */}
        <div className="absolute right-[25%] top-[40%] h-[350px] w-[350px] rounded-full bg-sky-300/35 blur-[110px]" />

        {/* Decorative grid */}
        <div
          className="absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(38,78,135,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(38,78,135,0.3) 1px, transparent 1px)",
            backgroundSize: "46px 46px",
          }}
        />

        {/* Soft highlight */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-white/20" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 py-16 sm:py-20 lg:px-8 lg:py-24">

        {/* =====================================================
            HERO TEXT
        ===================================================== */}

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-4xl text-center"
        >
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/65 px-5 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-blue-800 shadow-lg shadow-blue-900/5 backdrop-blur-xl">
            <Sparkles size={15} className="text-cyan-600" />
            Scholiqen Courses
          </div>

          <h1 className="text-4xl font-black leading-[1.12] tracking-tight text-[#153453] sm:text-5xl md:text-6xl lg:text-7xl">
            Learn.
            <span className="bg-gradient-to-r from-cyan-600 via-blue-700 to-violet-700 bg-clip-text text-transparent">
              {" "}Grow.
            </span>
            <span className="block sm:inline"> Achieve.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base font-medium leading-8 text-slate-600 sm:text-lg">
            Explore courses, subjects, and learning resources designed
            to help you build knowledge, strengthen your abilities,
            and develop useful skills for the future.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onBrowseCourses}
              className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-500 px-7 py-4 text-sm font-black text-white shadow-xl shadow-blue-500/25 transition duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-cyan-500/30"
            >
              Explore Learning
              <ArrowDown
                size={17}
                className="transition-transform duration-300 group-hover:translate-y-1"
              />
            </button>
          </div>
        </motion.div>

        {/* =====================================================
            CATEGORY CARDS
        ===================================================== */}

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.15 }}
          className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-4"
        >
          {statItems.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.2 + index * 0.08,
                }}
                whileHover={{ y: -5 }}
                className="group rounded-3xl border border-white/90 bg-white/80 px-5 py-7 text-center shadow-[0_14px_40px_rgba(38,75,130,0.10)] backdrop-blur-xl transition duration-300 hover:bg-white hover:shadow-xl"
              >
                <div
                  className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${item.background} transition duration-300 group-hover:scale-110`}
                >
                  <Icon size={24} className={item.color} />
                </div>

                <p className="mt-4 text-sm font-black tracking-wide text-[#183653]">
                  {item.label}
                </p>

                <div className="mx-auto mt-4 h-1 w-10 rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 opacity-70 transition-all duration-300 group-hover:w-16 group-hover:opacity-100" />
              </motion.div>
            );
          })}
        </motion.div>

        {/* =====================================================
            BOTTOM MESSAGE
        ===================================================== */}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.65, duration: 0.6 }}
          className="mt-10 text-center"
        >
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
            Learn at your pace · Build your future
          </p>
        </motion.div>
      </div>

      <div className="h-1 bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-500" />
    </section>
  );
};

export default CourseHero;
