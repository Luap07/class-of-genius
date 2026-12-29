
import React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  FlaskConical,
  Atom,
  Microscope,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const LabCTASection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative overflow-hidden bg-[#f3f6fb] px-6 py-24 text-[#172b4d] md:py-32">

      {/* BACKGROUND ATMOSPHERE */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[10%] top-0 h-96 w-96 rounded-full bg-blue-400/[0.13] blur-[140px]" />
        <div className="absolute right-[10%] bottom-0 h-96 w-96 rounded-full bg-cyan-300/[0.16] blur-[140px]" />
        <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-300/[0.08] blur-[140px]" />
      </div>

      {/* SUBTLE GRID */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(59,130,246,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,.055) 1px, transparent 1px)",
          backgroundSize: "55px 55px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl">

        {/* MAIN CTA */}
        <motion.div
          initial={{ opacity: 0, y: 45 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="
            relative overflow-hidden
            rounded-[36px]
            border border-white/90
            bg-white/80
            px-7 py-16
            text-center
            shadow-[0_25px_90px_rgba(37,99,235,0.09)]
            backdrop-blur-2xl
            md:px-14 md:py-20
          "
        >

          {/* INNER LIGHT */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />

          <div className="pointer-events-none absolute -left-32 -top-32 h-72 w-72 rounded-full bg-blue-400/[0.12] blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-32 -right-32 h-72 w-72 rounded-full bg-cyan-400/[0.13] blur-[100px]" />

          {/* FLOATING SCIENCE ICONS */}
          <motion.div
            animate={{ y: [0, -8, 0], rotate: [0, 3, 0] }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="
              pointer-events-none absolute left-[8%] top-[18%]
              hidden h-14 w-14 items-center justify-center
              rounded-2xl border border-blue-100
              bg-blue-50 text-blue-400/70
              shadow-sm md:flex
            "
          >
            <Atom size={25} />
          </motion.div>

          <motion.div
            animate={{ y: [0, 10, 0], rotate: [0, -4, 0] }}
            transition={{
              duration: 5.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="
              pointer-events-none absolute bottom-[18%] right-[8%]
              hidden h-14 w-14 items-center justify-center
              rounded-2xl border border-cyan-100
              bg-cyan-50 text-cyan-500/70
              shadow-sm md:flex
            "
          >
            <Microscope size={25} />
          </motion.div>

          {/* CONTENT */}
          <div className="relative z-10 mx-auto max-w-4xl">

            {/* LABEL */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="
                mx-auto inline-flex items-center gap-2.5
                rounded-full border border-cyan-200
                bg-cyan-50 px-4 py-2
                text-xs font-black uppercase
                tracking-[0.18em] text-cyan-700
              "
            >
              <Sparkles size={14} />
              Your Laboratory Awaits
            </motion.div>

            {/* HEADING */}
            <h2
              className="
                mt-7 text-4xl font-black
                leading-[1.02] tracking-[-0.035em]
                text-[#172b4d]
                sm:text-5xl md:text-6xl lg:text-7xl
              "
            >
              Don't Just Learn Science.

              <span
                className="
                  mt-2 block
                  bg-gradient-to-r
                  from-blue-600 via-cyan-600 to-teal-500
                  bg-clip-text text-transparent
                "
              >
                Experience It.
              </span>
            </h2>

            {/* DESCRIPTION */}
            <p className="
              mx-auto mt-7 max-w-2xl
              text-base leading-8 text-slate-600
              md:text-lg
            ">
              Perform experiments, explore scientific concepts,
              investigate real-world phenomena and build practical
              understanding through interactive simulations.
            </p>

            {/* CTA BUTTONS */}
            <div className="mt-10 flex flex-wrap justify-center gap-4">

              <motion.button
                type="button"
                onClick={() => {
                  document.getElementById("lab-subjects")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="
                  group inline-flex items-center gap-3
                  rounded-2xl
                  bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-500
                  px-7 py-4 text-sm font-black text-white
                  shadow-[0_15px_40px_rgba(6,182,212,0.22)]
                  transition-all duration-300
                  hover:shadow-[0_20px_55px_rgba(6,182,212,0.32)]
                "
              >
                Enter Virtual Laboratory

                <ArrowRight
                  size={19}
                  className="transition-transform duration-300 group-hover:translate-x-1.5"
                />
              </motion.button>

              <motion.button
                type="button"
                onClick={() => navigate("/ai-tutor")}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="
                  inline-flex items-center gap-3
                  rounded-2xl border border-blue-100
                  bg-white/80 px-7 py-4
                  text-sm font-bold text-[#23436b]
                  shadow-sm backdrop-blur-md
                  transition-all duration-300
                  hover:border-cyan-200 hover:bg-cyan-50
                  hover:shadow-md
                "
              >
                Ask AI Assistant

                <FlaskConical size={18} className="text-cyan-600" />
              </motion.button>

            </div>

            {/* SUBJECT STRIP */}
            <div className="
              mx-auto mt-14 flex max-w-2xl flex-wrap
              justify-center gap-x-7 gap-y-4
              border-t border-slate-200/80 pt-8
              text-sm font-medium text-slate-600
            ">

              <div className="flex items-center gap-2">
                <Atom size={17} className="text-blue-600" />
                Physics
              </div>

              <div className="hidden h-5 w-px bg-slate-200 sm:block" />

              <div className="flex items-center gap-2">
                <FlaskConical size={17} className="text-cyan-600" />
                Chemistry
              </div>

              <div className="hidden h-5 w-px bg-slate-200 sm:block" />

              <div className="flex items-center gap-2">
                <Microscope size={17} className="text-teal-600" />
                Biology
              </div>

              <div className="hidden h-5 w-px bg-slate-200 sm:block" />

              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-indigo-600">
                  ∑
                </span>
                Mathematics
              </div>

            </div>

          </div>
        </motion.div>

        {/* BOTTOM STATISTICS */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3"
        >

          {/* EXPERIMENTS */}
          <div className="
            rounded-2xl border border-blue-100/80
            bg-white/75 px-6 py-5 text-center
            shadow-[0_8px_30px_rgba(37,99,235,0.045)]
            backdrop-blur-md transition-all duration-300
            hover:-translate-y-1 hover:border-cyan-200 hover:shadow-lg
          ">
            <div className="text-2xl font-black text-cyan-600">
              50+
            </div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Interactive Experiments
            </div>
          </div>

          {/* SUBJECTS */}
          <div className="
            rounded-2xl border border-blue-100/80
            bg-white/75 px-6 py-5 text-center
            shadow-[0_8px_30px_rgba(37,99,235,0.045)]
            backdrop-blur-md transition-all duration-300
            hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg
          ">
            <div className="text-2xl font-black text-blue-600">
              4
            </div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Science Subjects
            </div>
          </div>

          {/* LEARNING */}
          <div className="
            rounded-2xl border border-teal-100/80
            bg-white/75 px-6 py-5 text-center
            shadow-[0_8px_30px_rgba(37,99,235,0.045)]
            backdrop-blur-md transition-all duration-300
            hover:-translate-y-1 hover:border-teal-200 hover:shadow-lg
          ">
            <div className="text-2xl font-black text-teal-600">
              AI
            </div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Learning Assistant
            </div>
          </div>

        </motion.div>
      </div>
    </section>
  );
};

export default LabCTASection;