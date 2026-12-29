
// src/components/courses/CategoriesStats.jsx

import React from "react";
import { motion } from "framer-motion";

import {
  Sparkles,
  Brain,
  Rocket,
  Trophy,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  BookMarked,
  FlaskConical,
  FileText,
  Globe2,
  BookOpen,
} from "lucide-react";

const highlights = [
  {
    icon: Sparkles,
    title: "Learn Faster",
    description:
      "Interactive lessons, smart notes, downloadable resources and engaging quizzes designed for better retention.",
    iconColor: "text-cyan-700",
    iconBg: "bg-cyan-100",
    gradient:
      "from-cyan-200/90 via-sky-100/70 to-white/20",
    border: "border-cyan-200/80",
  },
  {
    icon: Brain,
    title: "AI Learning",
    description:
      "Discover personalized recommendations, adaptive learning paths and intelligent study assistance.",
    iconColor: "text-violet-700",
    iconBg: "bg-violet-100",
    gradient:
      "from-violet-200/90 via-fuchsia-100/70 to-white/20",
    border: "border-violet-200/80",
  },
  {
    icon: Trophy,
    title: "Track Progress",
    description:
      "Complete courses, unlock achievements and monitor your academic journey with beautiful analytics.",
    iconColor: "text-amber-700",
    iconBg: "bg-amber-100",
    gradient:
      "from-amber-200/90 via-yellow-100/70 to-white/20",
    border: "border-amber-200/80",
  },
  {
    icon: Rocket,
    title: "Career Ready",
    description:
      "Build practical skills through projects, assessments and industry-focused learning experiences.",
    iconColor: "text-emerald-700",
    iconBg: "bg-emerald-100",
    gradient:
      "from-emerald-200/90 via-teal-100/70 to-white/20",
    border: "border-emerald-200/80",
  },
];

const quickFeatures = [
  {
    icon: GraduationCap,
    title: "Expert Courses",
    description: "Structured learning",
    color: "text-blue-700",
    background: "bg-blue-100",
  },
  {
    icon: BookMarked,
    title: "Study Notes",
    description: "Helpful resources",
    color: "text-violet-700",
    background: "bg-violet-100",
  },
  {
    icon: FlaskConical,
    title: "Virtual Labs",
    description: "Practical exploration",
    color: "text-cyan-700",
    background: "bg-cyan-100",
  },
  {
    icon: FileText,
    title: "Practice CBT",
    description: "Test your knowledge",
    color: "text-emerald-700",
    background: "bg-emerald-100",
  },
];

const bottomFeatures = [
  {
    icon: GraduationCap,
    title: "Learn Anywhere",
    description:
      "Access lessons, resources and learning materials from anywhere with a seamless experience.",
    color: "text-blue-700",
    background: "bg-blue-100",
    border: "border-blue-200/80",
  },
  {
    icon: Brain,
    title: "Study Smarter",
    description:
      "Improve understanding through interactive content, practice and personalized learning.",
    color: "text-violet-700",
    background: "bg-violet-100",
    border: "border-violet-200/80",
  },
];

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 30,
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

export default function CategoriesStats() {
  return (
    <section className="relative mt-24 overflow-hidden rounded-[36px]">
      {/* BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#d3e7ff] via-[#e8e7fc] to-[#d4f1f3]" />

        <motion.div
          animate={{
            x: [0, 100, 0],
            y: [0, -60, 0],
            scale: [1, 1.15, 1],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-cyan-400/35 blur-[110px]"
        />

        <motion.div
          animate={{
            x: [0, -100, 0],
            y: [0, 70, 0],
            scale: [1.1, 0.9, 1.1],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute -right-40 top-20 h-[420px] w-[420px] rounded-full bg-violet-400/35 blur-[110px]"
        />

        <div className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(#52749f_1px,transparent_1px)] [background-size:30px_30px]" />
      </div>

      <div className="relative z-10 px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        {/* SECTION HEADER */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/80 bg-white/65 px-5 py-2 text-xs font-black uppercase tracking-[0.2em] text-cyan-800 shadow-sm backdrop-blur-xl">
            <Sparkles size={15} />
            Why Choose Scholiqen
          </span>

          <h2 className="mt-7 text-3xl font-black leading-tight tracking-tight text-[#102442] sm:text-4xl lg:text-5xl">
            A smarter way to learn,
            <span className="block bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-700 bg-clip-text text-transparent">
              grow and succeed
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            Everything students need to learn, practice and improve in one
            powerful learning ecosystem.
          </p>
        </motion.div>

        {/* FEATURE CARDS */}
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {highlights.map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -8, scale: 1.01 }}
                className={`group relative overflow-hidden rounded-[28px] border ${item.border} bg-white/65 p-7 shadow-[0_14px_40px_rgba(30,64,175,0.07)] backdrop-blur-xl transition-shadow duration-500 hover:shadow-[0_20px_50px_rgba(30,64,175,0.14)] sm:p-9`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-70 transition-opacity duration-500 group-hover:opacity-100`}
                />

                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/40 blur-3xl transition-transform duration-700 group-hover:scale-150" />

                <div className="relative z-10">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl border border-white/80 ${item.iconBg} shadow-sm transition duration-500 group-hover:rotate-6 group-hover:scale-110`}
                  >
                    <Icon size={30} className={item.iconColor} />
                  </div>

                  <h3 className="mt-7 text-2xl font-black text-[#102442]">
                    {item.title}
                  </h3>

                  <p className="mt-4 max-w-lg text-sm leading-8 text-slate-600 sm:text-base">
                    {item.description}
                  </p>

                  <div className="mt-7 inline-flex items-center gap-2 font-bold text-blue-700 transition-all duration-300 group-hover:gap-4">
                    <span>Learn More</span>
                    <ArrowRight size={18} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* QUICK FEATURES */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-16 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {quickFeatures.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.div
                key={feature.title}
                whileHover={{ y: -6 }}
                transition={{ duration: 0.25 }}
                className="flex items-center gap-4 rounded-[22px] border border-white/90 bg-white/65 p-5 shadow-[0_10px_30px_rgba(30,64,175,0.07)] backdrop-blur-xl"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${feature.background}`}
                >
                  <Icon size={23} className={feature.color} />
                </div>

                <div className="min-w-0">
                  <h4 className="font-black text-[#102442]">
                    {feature.title}
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    {feature.description}
                  </p>

                  <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 size={13} />
                    Available
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* MAIN CTA */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="relative mt-20 overflow-hidden rounded-[32px] border border-blue-200/80 bg-gradient-to-br from-[#c9ddfa] via-[#dcdcf8] to-[#c9eef1] p-8 shadow-[0_20px_60px_rgba(37,99,235,0.12)] sm:p-12 lg:p-16"
        >
          <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/40 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-violet-400/40 blur-[100px]" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/65 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-blue-800">
              <BookOpen size={15} />
              Explore Learning Categories
            </span>

            <h2 className="mt-7 max-w-4xl text-3xl font-black leading-tight tracking-tight text-[#102442] sm:text-4xl lg:text-5xl">
              Discover courses designed for every learning journey.
            </h2>

            <p className="mt-6 max-w-3xl text-base leading-8 text-slate-700 sm:text-lg">
              Explore different learning fields, discover new skills, access
              quality resources and find the right courses to help you grow
              academically and professionally.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3 text-sm font-bold text-blue-800">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/70 shadow-sm">
                <Globe2 size={20} />
              </span>
              Explore knowledge. Build skills. Create opportunities.
            </div>
          </div>
        </motion.div>

        {/* BOTTOM SHOWCASE */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mt-16 grid gap-6 lg:grid-cols-3"
        >
          {bottomFeatures.map((feature) => {
            const Icon = feature.icon;

            return (
              <motion.div
                key={feature.title}
                whileHover={{ y: -7 }}
                className={`rounded-[28px] border ${feature.border} bg-white/65 p-8 shadow-[0_12px_35px_rgba(30,64,175,0.07)] backdrop-blur-xl sm:p-9`}
              >
                <div
                  className={`flex h-16 w-16 items-center justify-center rounded-2xl ${feature.background}`}
                >
                  <Icon size={32} className={feature.color} />
                </div>

                <h3 className="mt-7 text-2xl font-black text-[#102442]">
                  {feature.title}
                </h3>

                <p className="mt-4 text-sm leading-8 text-slate-600">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}

          {/* FINAL CARD */}
          <motion.div
            whileHover={{ y: -7 }}
            className="relative overflow-hidden rounded-[28px] border border-cyan-200/80 bg-gradient-to-br from-[#bde8f5] via-[#b9dcfa] to-[#c8d3fb] p-8 shadow-[0_15px_40px_rgba(37,99,235,0.12)] sm:p-9"
          >
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/35 blur-3xl" />

            <div className="relative z-10">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/70 bg-white/55 text-blue-800">
                <Rocket size={34} />
              </div>

              <h3 className="mt-7 text-2xl font-black text-[#102442]">
                Ready To Begin?
              </h3>

              <p className="mt-4 text-sm leading-8 text-slate-700">
                Start exploring courses, virtual labs, CBT practice and study
                materials today.
              </p>

              <div className="mt-8 inline-flex items-center gap-2 rounded-xl border border-white/70 bg-white/55 px-4 py-3 text-sm font-black text-blue-800">
                Go to Categories to Explore
                <ArrowRight size={17} />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
