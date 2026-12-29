
import React from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  ArrowRight,
  GraduationCap,
  BrainCircuit,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function CategoryCTA({ scrollToCategories }) {
  const navigate = useNavigate();

  return (
    <motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7 }}
      className="mt-28"
    >
      <div
        className="
          relative isolate overflow-hidden
          rounded-[36px]
          border border-blue-200/80
          bg-gradient-to-br
          from-[#d7eaff]
          via-[#e4e5ff]
          to-[#d5f5f5]
          px-6 py-16
          shadow-[0_24px_80px_rgba(59,130,246,0.13)]
          sm:px-12 sm:py-20
        "
      >
        {/* Decorative background effects */}
        <div className="pointer-events-none absolute -left-28 -top-32 h-96 w-96 rounded-full bg-cyan-400/40 blur-[100px]" />
        <div className="pointer-events-none absolute -right-24 -top-16 h-96 w-96 rounded-full bg-violet-400/35 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-48 left-1/3 h-96 w-96 rounded-full bg-blue-400/30 blur-[110px]" />

        {/* Subtle decorative circles */}
        <div className="pointer-events-none absolute right-12 top-12 h-24 w-24 rounded-full border border-white/70" />
        <div className="pointer-events-none absolute right-24 top-24 h-12 w-12 rounded-full border border-blue-300/40" />

        <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          {/* Icon */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="
              flex h-20 w-20 items-center justify-center
              rounded-[26px]
              border border-white/90
              bg-gradient-to-br from-white/95 to-cyan-100/90
              shadow-[0_12px_35px_rgba(37,99,235,0.16)]
            "
          >
            <Sparkles size={38} className="text-blue-600" />
          </motion.div>

          {/* Heading */}
          <div className="mt-8">
            <span
              className="
                inline-flex items-center gap-2
                rounded-full border border-blue-200/80
                bg-white/65 px-4 py-2
                text-xs font-extrabold uppercase
                tracking-[0.2em] text-blue-700
              "
            >
              <GraduationCap size={15} />
              Your learning journey starts here
            </span>

            <h2
              className="
                mt-6 text-4xl font-black
                leading-tight tracking-tight
                text-[#10264a]
                sm:text-5xl lg:text-6xl
              "
            >
              Start Learning
              <span className="block bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-600 bg-clip-text text-transparent">
                Today
              </span>
            </h2>
          </div>

          <p
            className="
              mt-6 max-w-3xl
              text-base font-medium
              leading-8 text-slate-700
              sm:text-lg
            "
          >
            Discover professional courses, AI-powered tutoring,
            interactive virtual laboratories, quizzes, projects
            and certificates. Everything you need to learn,
            improve and achieve more.
          </p>

          {/* Feature highlights */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            {[
              "Expert Courses",
              "AI-Powered Learning",
              "Virtual Labs",
              "Certificates",
            ].map((item) => (
              <span
                key={item}
                className="
                  rounded-full border border-white/90
                  bg-white/65 px-4 py-2
                  text-xs font-bold text-slate-700
                  shadow-sm backdrop-blur-md
                  sm:text-sm
                "
              >
                {item}
              </span>
            ))}
          </div>

          {/* Actions */}
          <div className="mt-12 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
            <button
              onClick={scrollToCategories}
              className="
                group inline-flex items-center justify-center gap-3
                rounded-2xl
                bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600
                px-9 py-5
                font-extrabold text-white
                shadow-[0_12px_30px_rgba(37,99,235,0.28)]
                transition duration-300
                hover:-translate-y-1
                hover:shadow-[0_18px_38px_rgba(37,99,235,0.35)]
              "
            >
              Browse Courses
              <ArrowRight
                size={19}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </button>

            <button
              onClick={() => navigate("/ai-tutor")}
              className="
                group inline-flex items-center justify-center gap-3
                rounded-2xl
                border border-violet-200
                bg-white/75
                px-9 py-5
                font-extrabold text-[#263b67]
                shadow-[0_8px_24px_rgba(71,85,150,0.09)]
                backdrop-blur-xl
                transition duration-300
                hover:-translate-y-1
                hover:border-violet-400
                hover:bg-white
                hover:shadow-[0_14px_30px_rgba(99,102,241,0.16)]
              "
            >
              <BrainCircuit
                size={19}
                className="text-violet-600"
              />
              AI Tutor
              <ArrowRight
                size={17}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </button>
          </div>

          <p className="mt-8 text-sm font-semibold text-slate-500">
            Learn at your pace. Grow with confidence.
          </p>
        </div>
      </div>
    </motion.section>
  );
}
