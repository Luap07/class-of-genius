
// src/components/courses/CategoryCard.jsx

import React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  FolderOpen,
  BookOpen,
  Sparkles,
} from "lucide-react";

export default function CategoryCard({ category, onClick }) {
  return (
    <motion.div
      whileHover={{
        y: -10,
        scale: 1.015,
      }}
      whileTap={{
        scale: 0.985,
      }}
      onClick={onClick}
      className="
        group relative cursor-pointer overflow-hidden
        rounded-[32px]
        border border-blue-200/80
        bg-gradient-to-br
        from-[#e0edff]
        via-[#e9eaff]
        to-[#ddf5f5]
        shadow-[0_12px_35px_rgba(59,130,246,0.09)]
        transition-all duration-500
        hover:border-blue-300
        hover:shadow-[0_22px_50px_rgba(59,130,246,0.18)]
      "
    >
      {/* Background decoration */}
      <div className="
        pointer-events-none absolute -right-20 -top-20
        h-64 w-64 rounded-full
        bg-blue-400/20 blur-[75px]
        transition duration-700
        group-hover:bg-blue-400/35
      " />

      <div className="
        pointer-events-none absolute -bottom-24 -left-16
        h-64 w-64 rounded-full
        bg-cyan-400/20 blur-[75px]
        transition duration-700
        group-hover:bg-cyan-400/35
      " />

      <div className="relative z-10 p-7 sm:p-8">
        {/* Top label */}
        <div className="flex items-center justify-between">
          <span className="
            inline-flex items-center gap-2
            rounded-full border border-white/90
            bg-white/65 px-3 py-2
            text-[11px] font-extrabold uppercase
            tracking-[0.13em] text-blue-700
            shadow-sm backdrop-blur-md
          ">
            <Sparkles size={13} />
            Learning Category
          </span>

          <div className="
            flex h-10 w-10 items-center justify-center
            rounded-xl border border-white/80
            bg-white/60 text-blue-600
            shadow-sm transition duration-300
            group-hover:rotate-12 group-hover:scale-110
          ">
            <BookOpen size={19} />
          </div>
        </div>

        {/* Category icon */}
        <div className="
          mt-8 flex h-[76px] w-[76px]
          items-center justify-center
          rounded-[25px]
          border border-white/40
          bg-gradient-to-br
          from-blue-600 via-indigo-600 to-cyan-500
          shadow-[0_12px_25px_rgba(59,130,246,0.25)]
          transition duration-500
          group-hover:-rotate-3 group-hover:scale-105
        ">
          <FolderOpen size={36} className="text-white" />
        </div>

        {/* Category name */}
        <h2 className="
          mt-7 text-2xl font-black
          leading-tight tracking-tight
          text-[#142b50]
          transition-colors duration-300
          group-hover:text-blue-700
          sm:text-3xl
        ">
          {category.name}
        </h2>

        <p className="
          mt-3 max-w-sm
          text-sm font-medium leading-7
          text-slate-600
        ">
          Explore courses in {category.name} and discover
          learning resources designed to help you grow.
        </p>

        {/* Course count panel */}
        <div className="
          mt-7 flex items-center justify-between
          rounded-[22px]
          border border-white/90
          bg-white/60
          p-5
          shadow-[0_5px_18px_rgba(59,130,246,0.06)]
          backdrop-blur-xl
          transition duration-300
          group-hover:bg-white/80
        ">
          <div>
            <p className="
              text-xs font-bold uppercase
              tracking-[0.12em] text-slate-500
            ">
              Available Courses
            </p>

            <h3 className="
              mt-2 text-3xl font-black
              tracking-tight text-blue-700
              tabular-nums
            ">
              {category.count || 0}
            </h3>
          </div>

          <div className="
            flex h-12 w-12 items-center justify-center
            rounded-2xl
            bg-gradient-to-br from-blue-100 to-cyan-100
            text-blue-700
          ">
            <BookOpen size={23} />
          </div>
        </div>

        {/* Browse button */}
        <motion.button
          type="button"
          whileHover={{ x: 4 }}
          onClick={(event) => {
            event.stopPropagation();
            onClick?.();
          }}
          className="
            mt-6 flex w-full items-center
            justify-between gap-3
            rounded-2xl
            border border-blue-200/70
            bg-gradient-to-r
            from-blue-700 via-blue-600 to-cyan-600
            px-6 py-4
            font-bold text-white
            shadow-[0_8px_20px_rgba(37,99,235,0.18)]
            transition duration-300
            hover:shadow-[0_12px_28px_rgba(37,99,235,0.3)]
          "
        >
          <span>Browse Courses</span>

          <span className="
            flex h-8 w-8 items-center justify-center
            rounded-xl bg-white/15
          ">
            <ArrowRight size={19} />
          </span>
        </motion.button>
      </div>
    </motion.div>
  );
}
