import React from "react";
import { motion } from "framer-motion";
import {
  FlaskConical,
  Atom,
  Brain,
  ArrowRight,
  Microscope,
  Sparkles,
  BookOpen,
  Play,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import labhero from "../assets/labhero.jpg";

const subjects = [
  { name: "Physics", icon: Atom, color: "text-blue-700" },
  { name: "Chemistry", icon: FlaskConical, color: "text-teal-700" },
  { name: "Biology", icon: Brain, color: "text-cyan-700" },
  { name: "Mathematics", icon: null, color: "text-indigo-700" },
];

const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative isolate flex min-h-screen w-full items-center overflow-hidden bg-[#d5deea] text-[#102747]">

      {/* Background Image */}
      <div className="absolute inset-0 -z-20">
        <motion.img
          src={labhero}
          alt="Students exploring science in a modern laboratory"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{
            duration: 2.5,
            ease: "easeOut",
          }}
          className="h-full w-full object-cover object-[65%_center]"
        />
      </div>

      {/* Main Image Overlay */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#d5deea]/95 via-[#d5deea]/85 via-40% to-[#64748b]/20" />

      {/* Soft Atmospheric Tint */}
      <div className="absolute inset-0 -z-10 bg-slate-900/10" />

      {/* Bottom Fade */}
      <div className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-t from-[#d5deea] via-[#d5deea]/40 to-transparent" />

      {/* Subtle Background Atmosphere */}
      <div className="pointer-events-none absolute -left-40 top-20 -z-10 h-[450px] w-[450px] rounded-full bg-blue-400/10 blur-[140px]" />

      <div className="pointer-events-none absolute bottom-10 right-10 -z-10 h-[350px] w-[350px] rounded-full bg-cyan-400/10 blur-[130px]" />

      {/* Main Content */}
      <div className="mx-auto w-full max-w-7xl px-6 py-32 sm:px-10 lg:px-12">

        <motion.div
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.9,
            ease: "easeOut",
          }}
          className="max-w-3xl"
        >

          {/* Platform Badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.2,
              duration: 0.6,
            }}
            className="
              inline-flex items-center gap-3
              rounded-full
              border border-slate-300/80
              bg-white/80
              px-4 py-2.5
              shadow-lg shadow-slate-900/5
              backdrop-blur-xl
            "
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute h-full w-full animate-ping rounded-full bg-teal-500 opacity-60" />
              <span className="relative h-2.5 w-2.5 rounded-full bg-teal-600" />
            </span>

            <span className="text-xs font-extrabold uppercase tracking-[0.13em] text-blue-900 sm:text-sm">
              Scholiqen Interactive Laboratory
            </span>

            <Sparkles size={15} className="text-cyan-700" />
          </motion.div>

          {/* Main Heading */}
          <h1 className="
            mt-9
            text-5xl sm:text-6xl md:text-7xl lg:text-[82px]
            font-black
            leading-[1.02]
            tracking-[-0.055em]
            text-[#102747]
          ">
            Science Is Better

            <span className="
              mt-2 block pb-2
              bg-gradient-to-r
              from-blue-800 via-cyan-700 to-teal-700
              bg-clip-text
              text-transparent
            ">
              When You Explore.
            </span>
          </h1>

          {/* Description */}
          <p className="
            mt-7 max-w-2xl
            text-base sm:text-lg md:text-xl
            font-medium
            leading-8
            text-slate-700
          ">
            Discover the science behind the world around you. Explore
            interactive experiments, virtual simulations and practical
            learning experiences designed to turn curiosity into knowledge.
          </p>

          {/* Subject Categories */}
          <div className="mt-9 flex flex-wrap gap-3">

            {subjects.map((subject, index) => {
              const Icon = subject.icon;

              return (
                <motion.div
                  key={subject.name}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.35 + index * 0.1,
                  }}
                  className="
                    flex items-center gap-2.5
                    rounded-xl
                    border border-slate-200/80
                    bg-white/80
                    px-4 py-3
                    shadow-sm
                    backdrop-blur-md
                    transition-all duration-300
                    hover:-translate-y-1
                    hover:border-blue-300
                    hover:shadow-md
                  "
                >
                  {Icon ? (
                    <Icon size={19} className={subject.color} />
                  ) : (
                    <span className={`text-xl font-black ${subject.color}`}>
                      ∑
                    </span>
                  )}

                  <span className="text-sm font-bold text-slate-700">
                    {subject.name}
                  </span>
                </motion.div>
              );
            })}

          </div>

          {/* Action Buttons */}
          <div className="mt-11 flex flex-col gap-4 sm:flex-row">

            <motion.button
              type="button"
              onClick={() => navigate("/lab")}
              whileHover={{ y: -4, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="
                group inline-flex items-center justify-center gap-3
                rounded-2xl
                bg-gradient-to-r
                from-blue-800 via-blue-700 to-cyan-700
                px-8 py-4
                text-sm font-extrabold text-white
                shadow-xl shadow-blue-900/15
                transition-all duration-300
                hover:shadow-2xl hover:shadow-cyan-700/20
              "
            >
              <Microscope size={20} />

              Explore Laboratory

              <ArrowRight
                size={19}
                className="transition-transform duration-300 group-hover:translate-x-1.5"
              />
            </motion.button>

            <motion.button
              type="button"
              onClick={() => navigate("/lab")}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              className="
                inline-flex items-center justify-center gap-3
                rounded-2xl
                border border-slate-300/90
                bg-white/80
                px-8 py-4
                text-sm font-extrabold text-blue-900
                shadow-lg shadow-slate-900/5
                backdrop-blur-xl
                transition-all duration-300
                hover:border-blue-400
                hover:bg-white
              "
            >
              <Play size={18} className="fill-blue-700 text-blue-700" />

              Start Exploring
            </motion.button>

          </div>

          {/* Bottom Message */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              delay: 0.9,
              duration: 0.8,
            }}
            className="mt-12 flex items-center gap-4"
          >
            <div className="h-px w-12 bg-gradient-to-r from-blue-700/70 to-transparent" />

            <p className="
              text-xs font-extrabold uppercase
              tracking-[0.2em]
              text-slate-600
            ">
              Learn • Experiment • Discover • Innovate
            </p>
          </motion.div>

        </motion.div>
      </div>

      {/* Floating Laboratory Information */}
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{
          delay: 1,
          duration: 0.8,
        }}
        className="
          absolute bottom-10 right-10
          hidden lg:flex
          items-center gap-4
          rounded-2xl
          border border-white/70
          bg-white/80
          p-4
          shadow-xl shadow-slate-900/10
          backdrop-blur-xl
        "
      >
        <div className="
          flex h-12 w-12 items-center justify-center
          rounded-xl
          bg-blue-100
          text-blue-800
        ">
          <BookOpen size={24} />
        </div>

        <div>
          <p className="text-sm font-extrabold text-[#102747]">
            Learn Through Discovery
          </p>

          <p className="mt-1 text-xs font-medium text-slate-600">
            Making science practical and engaging
          </p>
        </div>
      </motion.div>

    </section>
  );
};

export default Hero;
