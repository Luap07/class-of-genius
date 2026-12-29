
import React from "react";
import { motion } from "framer-motion";
import {
  Atom,
  FlaskConical,
  Dna,
  Calculator,
  ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const subjects = [
  {
    title: "Physics",
    icon: Atom,
    color: "from-cyan-500 to-blue-600",
    description:
      "Explore motion, force, electricity, waves and energy through simulations.",
    experiments: 24,
    path: "/lab/physics",
  },
  {
    title: "Chemistry",
    icon: FlaskConical,
    color: "from-green-500 to-emerald-600",
    description:
      "Perform reactions, study molecules and investigate chemical properties.",
    experiments: 18,
    path: "/lab/chemistry",
  },
  {
    title: "Biology",
    icon: Dna,
    color: "from-pink-500 to-purple-600",
    description:
      "Discover cells, genetics, ecosystems and human body systems.",
    experiments: 20,
    path: "/lab/biology",
  },
  {
    title: "Mathematics",
    icon: Calculator,
    color: "from-orange-500 to-red-600",
    description:
      "Visualize graphs, geometry, statistics and mathematical models.",
    experiments: 16,
    path: "/lab/mathematics",
  },
];

const SubjectSection = () => {
  const navigate = useNavigate();

  const handleExplore = (subject) => {
    navigate(subject.path);
  };

  return (
    <section className="relative overflow-hidden bg-[#e5e7eb] px-6 py-28 text-[#172b4d]">

      {/* BACKGROUND ATMOSPHERE */}

      <div className="pointer-events-none absolute -left-20 top-0 h-96 w-96 rounded-full bg-cyan-400/[0.12] blur-[140px]" />

      <div className="pointer-events-none absolute -bottom-20 right-0 h-96 w-96 rounded-full bg-purple-400/[0.10] blur-[140px]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-300/[0.08] blur-[140px]" />

      <div className="relative z-10 mx-auto max-w-7xl">

        {/* HEADER */}

        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{
            once: true,
          }}
          transition={{
            duration: 0.6,
          }}
          className="mb-16 text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-600/20 bg-white/75 px-4 py-2 text-xs font-black uppercase tracking-widest text-cyan-800 shadow-sm backdrop-blur-xl">
            <Atom size={14} />
            Virtual Laboratory
          </div>

          <h2 className="mt-5 text-4xl font-black tracking-tight text-[#142d50] md:text-6xl">
            Choose Your
            <span className="text-cyan-600">
              {" "}Laboratory
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-slate-600">
            Explore interactive laboratories, simulations and
            practical learning tools designed to make complex
            concepts easier to understand.
          </p>
        </motion.div>

        {/* SUBJECT CARDS */}

        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">

          {subjects.map((subject, index) => {
            const Icon = subject.icon;

            return (
              <motion.div
                key={subject.title}
                initial={{
                  opacity: 0,
                  y: 40,
                }}
                whileInView={{
                  opacity: 1,
                  y: 0,
                }}
                viewport={{
                  once: true,
                }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.1,
                }}
                whileHover={{
                  y: -10,
                  scale: 1.02,
                }}
                className="group relative"
              >

                {/* CARD GLOW */}

                <div
                  className={`
                    pointer-events-none
                    absolute inset-0
                    rounded-3xl
                    bg-gradient-to-br
                    ${subject.color}
                    opacity-[0.07]
                    blur-xl
                    transition duration-500
                    group-hover:opacity-20
                  `}
                />

                {/* CARD */}

                <div
                  className="
                    relative h-full overflow-hidden
                    rounded-3xl
                    border border-white/90
                    bg-white/80
                    p-8
                    shadow-[0_12px_40px_rgba(15,35,65,0.07)]
                    backdrop-blur-xl
                    transition-all duration-300
                    group-hover:border-white
                    group-hover:bg-white
                    group-hover:shadow-[0_20px_50px_rgba(15,35,65,0.12)]
                  "
                >

                  {/* TOP ACCENT */}

                  <div
                    className={`
                      absolute left-0 top-0
                      h-1 w-full
                      bg-gradient-to-r
                      ${subject.color}
                    `}
                  />

                  {/* ICON */}

                  <div
                    className={`
                      flex h-16 w-16
                      items-center justify-center
                      rounded-2xl
                      bg-gradient-to-br
                      ${subject.color}
                      shadow-lg
                      transition-transform duration-300
                      group-hover:scale-110
                    `}
                  >
                    <Icon
                      size={30}
                      className="text-white"
                    />
                  </div>

                  {/* TITLE */}

                  <h3 className="mt-6 text-2xl font-black text-[#142d50]">
                    {subject.title}
                  </h3>

                  {/* DESCRIPTION */}

                  <p className="mt-4 min-h-[84px] leading-relaxed text-slate-600">
                    {subject.description}
                  </p>

                  {/* EXPERIMENTS */}

                  <div className="mt-6 flex items-center justify-between gap-2">

                    <span className="text-sm font-bold text-cyan-700">
                      {subject.experiments} Experiments
                    </span>

                    <span className="rounded-full border border-emerald-600/10 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      Available
                    </span>

                  </div>

                  {/* DIVIDER */}

                  <div className="my-6 h-px bg-slate-200" />

                  {/* ACCESS */}

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Laboratory
                    </p>

                    <p className="mt-1 text-sm font-bold text-slate-700">
                      Interactive Virtual Lab
                    </p>
                  </div>

                  {/* EXPLORE BUTTON */}

                  <button
                    type="button"
                    onClick={() => handleExplore(subject)}
                    className="
                      mt-6 flex w-full items-center
                      justify-center gap-2
                      rounded-2xl
                      bg-gradient-to-r
                      from-cyan-500
                      via-blue-600
                      to-indigo-600
                      px-5 py-3.5
                      text-sm font-black text-white
                      shadow-lg shadow-blue-600/15
                      transition-all duration-300
                      hover:-translate-y-1
                      hover:shadow-xl
                      hover:shadow-blue-600/25
                      active:scale-[0.98]
                    "
                  >
                    Explore {subject.title}

                    <ArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-1"
                    />
                  </button>

                  {/* BOTTOM GLOW */}

                  <div
                    className={`
                      pointer-events-none
                      absolute -bottom-10 -right-10
                      h-32 w-32
                      rounded-full
                      bg-gradient-to-br
                      ${subject.color}
                      opacity-[0.08]
                      blur-3xl
                      transition duration-500
                      group-hover:opacity-20
                    `}
                  />

                </div>
              </motion.div>
            );
          })}

        </div>
      </div>
    </section>
  );
};

export default SubjectSection;
