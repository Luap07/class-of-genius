
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  FileText,
  FlaskConical,
  GraduationCap,
  Layers3,
  Laptop,
  Search,
  Sparkles,
  Target,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";

import cogLogo from "../../assets/cog.png";
import schoolImage from "../../assets/hero.jpeg";

const ACADEMY_ROUTES = {
  home: "/academy",
  academics: "/academy/academics",
  resources: "/academy/resources",
  community: "/academy/community",
  ourStory: "/our-story",
  studentLogin: "/academy/student-enrollment-login",
  aiTutor: "/ai-tutor",
  virtualLab: "/virtual-lab",
  cbt: "/cbt",
};

const Academics = () => {
  const [level, setLevel] = useState("secondary");
  const [search, setSearch] = useState("");

  const subjects = {
    primary: [
      {
        name: "English Language",
        code: "ENG",
        category: "Languages",
        description:
          "Build strong communication, reading, writing and comprehension skills.",
        icon: BookOpen,
        gradient: "from-cyan-400 to-blue-500",
      },
      {
        name: "Mathematics",
        code: "MAT",
        category: "Core",
        description:
          "Develop numerical reasoning, problem-solving and mathematical confidence.",
        icon: Target,
        gradient: "from-blue-400 to-indigo-500",
      },
      {
        name: "Basic Science",
        code: "SCI",
        category: "Science",
        description:
          "Discover the scientific world through concepts, observation and exploration.",
        icon: FlaskConical,
        gradient: "from-emerald-400 to-cyan-500",
      },
      {
        name: "Basic Technology",
        code: "TEC",
        category: "Technology",
        description:
          "Understand technology, tools, systems and how they shape everyday life.",
        icon: Laptop,
        gradient: "from-violet-400 to-purple-500",
      },
      {
        name: "Computer Studies",
        code: "ICT",
        category: "Technology",
        description:
          "Develop digital literacy and foundational computer skills.",
        icon: Laptop,
        gradient: "from-indigo-400 to-blue-500",
      },
      {
        name: "Civic Education",
        code: "CIV",
        category: "Humanities",
        description:
          "Learn about citizenship, responsibility, values and society.",
        icon: Users,
        gradient: "from-amber-400 to-orange-500",
      },
      {
        name: "Security Education",
        code: "SEC",
        category: "Life Skills",
        description:
          "Understand personal safety, security awareness and responsible behaviour.",
        icon: CheckCircle2,
        gradient: "from-rose-400 to-red-500",
      },
      {
        name: "Social Studies",
        code: "SOS",
        category: "Humanities",
        description:
          "Explore people, communities, culture and the world around us.",
        icon: Users,
        gradient: "from-fuchsia-400 to-pink-500",
      },
    ],

    secondary: [
      {
        name: "English Language",
        code: "ENG",
        category: "Languages",
        description:
          "Master comprehension, grammar, writing, oral English and communication.",
        icon: BookOpen,
        gradient: "from-cyan-400 to-blue-500",
      },
      {
        name: "Mathematics",
        code: "MAT",
        category: "Core",
        description:
          "Build strong mathematical reasoning and examination-ready problem-solving skills.",
        icon: Target,
        gradient: "from-blue-400 to-indigo-500",
      },
      {
        name: "Further Mathematics",
        code: "F-MAT",
        category: "Advanced",
        description:
          "Explore advanced mathematical concepts for ambitious learners.",
        icon: Brain,
        gradient: "from-indigo-400 to-violet-500",
      },
      {
        name: "Physics",
        code: "PHY",
        category: "Science",
        description:
          "Understand matter, motion, energy, forces and the physical universe.",
        icon: Zap,
        gradient: "from-cyan-400 to-teal-500",
      },
      {
        name: "Chemistry",
        code: "CHE",
        category: "Science",
        description:
          "Explore matter, reactions, elements and the principles of chemistry.",
        icon: FlaskConical,
        gradient: "from-emerald-400 to-cyan-500",
      },
      {
        name: "Biology",
        code: "BIO",
        category: "Science",
        description:
          "Study life, organisms, ecosystems, genetics and biological processes.",
        icon: Layers3,
        gradient: "from-green-400 to-emerald-500",
      },
      {
        name: "Economics",
        code: "ECO",
        category: "Commercial",
        description:
          "Understand markets, resources, production, consumption and economic systems.",
        icon: Trophy,
        gradient: "from-amber-400 to-orange-500",
      },
      {
        name: "Commerce",
        code: "COM",
        category: "Commercial",
        description:
          "Learn how businesses, trade and commercial activities operate.",
        icon: GraduationCap,
        gradient: "from-orange-400 to-red-500",
      },
      {
        name: "Accounting",
        code: "ACC",
        category: "Commercial",
        description:
          "Develop practical understanding of financial records and accounting principles.",
        icon: FileText,
        gradient: "from-violet-400 to-purple-500",
      },
      {
        name: "Government",
        code: "GOV",
        category: "Humanities",
        description:
          "Explore political systems, governance, institutions and civic structures.",
        icon: Users,
        gradient: "from-blue-400 to-indigo-500",
      },
      {
        name: "Literature in English",
        code: "LIT",
        category: "Humanities",
        description:
          "Read, analyse and appreciate poetry, prose, drama and literary expression.",
        icon: BookOpen,
        gradient: "from-pink-400 to-fuchsia-500",
      },
      {
        name: "Geography",
        code: "GEO",
        category: "Humanities",
        description:
          "Explore people, places, environments, maps and the physical world.",
        icon: Layers3,
        gradient: "from-teal-400 to-cyan-500",
      },
      {
        name: "Agricultural Science",
        code: "AGR",
        category: "Science",
        description:
          "Understand agriculture, farming systems, crops, animals and food production.",
        icon: FlaskConical,
        gradient: "from-lime-400 to-green-500",
      },
      {
        name: "Computer Studies",
        code: "ICT",
        category: "Technology",
        description:
          "Build digital literacy, computational thinking and technology skills.",
        icon: Laptop,
        gradient: "from-purple-400 to-indigo-500",
      },
      {
        name: "Basic Technology",
        code: "TEC",
        category: "Technology",
        description:
          "Explore technical principles, design, tools and practical technology.",
        icon: Laptop,
        gradient: "from-sky-400 to-blue-500",
      },
      {
        name: "Civic Education",
        code: "CIV",
        category: "Humanities",
        description:
          "Develop civic awareness, responsibility, values and national consciousness.",
        icon: Users,
        gradient: "from-amber-400 to-yellow-500",
      },
    ],
  };

  const currentSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return subjects[level];

    return subjects[level].filter(
      (subject) =>
        subject.name.toLowerCase().includes(query) ||
        subject.category.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query)
    );
  }, [level, search]);

  const academicStats = [
    {
      value: subjects.primary.length,
      label: "Primary Subjects",
      icon: BookOpen,
    },
    {
      value: subjects.secondary.length,
      label: "Secondary Subjects",
      icon: GraduationCap,
    },
    {
      value: "24/7",
      label: "Digital Access",
      icon: Laptop,
    },
    {
      value: "∞",
      label: "Learning Potential",
      icon: Sparkles,
    },
  ];

  const pathways = [
    {
      icon: BookOpen,
      number: "01",
      title: "Learn",
      text: "Follow structured lessons designed around your academic level.",
    },
    {
      icon: Brain,
      number: "02",
      title: "Understand",
      text: "Use smart learning tools and practical experiences to deepen understanding.",
    },
    {
      icon: Target,
      number: "03",
      title: "Practise",
      text: "Strengthen your knowledge through questions, assignments and CBT practice.",
    },
    {
      icon: Trophy,
      number: "04",
      title: "Achieve",
      text: "Track your progress and continue developing toward your academic goals.",
    },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#edf6ff] text-[#172b45] selection:bg-blue-200">

      {/* LIGHT BLUE BACKGROUND */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#f4f9ff_0%,#eaf4ff_48%,#f7fbff_100%)]" />

        <div className="absolute left-[-10%] top-[-15%] h-[600px] w-[600px] rounded-full bg-sky-300/[0.18] blur-[130px]" />

        <div className="absolute right-[-10%] top-[25%] h-[650px] w-[650px] rounded-full bg-blue-300/[0.15] blur-[150px]" />

        <div className="absolute bottom-[-10%] left-[15%] h-[500px] w-[700px] rounded-full bg-cyan-200/[0.20] blur-[150px]" />
      </div>

      {/* NAVBAR */}

      <header className="fixed inset-x-0 top-0 z-50 border-b border-blue-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[78px] max-w-[1600px] items-center justify-between px-5 sm:px-8 lg:px-12">

          <Link to={ACADEMY_ROUTES.home} className="group flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 p-2">
              <img
                src={cogLogo}
                alt="Class Of Genius"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="hidden sm:block">
              <div className="text-sm font-bold text-[#142b49]">Scholiqen</div>
              <div className="text-[9px] font-bold uppercase tracking-[0.3em] text-blue-500">
                Academy
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {[
              ["Home", ACADEMY_ROUTES.home],
              ["Academics", ACADEMY_ROUTES.academics],
              ["Resources", ACADEMY_ROUTES.resources],
              ["Community", ACADEMY_ROUTES.community],
              ["Our Story", ACADEMY_ROUTES.ourStory],
            ].map(([label, path]) => (
              <Link
                key={label}
                to={path}
                className={`relative rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  label === "Academics"
                    ? "text-blue-700"
                    : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {label}

                {label === "Academics" && (
                  <span className="absolute bottom-0 left-1/2 h-[2px] w-5 -translate-x-1/2 rounded-full bg-blue-500" />
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to={ACADEMY_ROUTES.studentLogin}
              className="hidden items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 sm:flex"
            >
              <Users size={16} />
              Student
            </Link>

            <Link
              to={ACADEMY_ROUTES.studentLogin}
              className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-blue-500/15 transition hover:-translate-y-0.5"
            >
              Enroll
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">

        {/* HERO SECTION — FULL IMAGE, NO IMAGE-WIDE FADE */}

        <section className="relative isolate min-h-[760px] overflow-hidden border-b border-blue-100 pt-[78px]">

          {/* Full-strength hero image */}

          <div className="absolute inset-0 -z-20">
            <img
              src={schoolImage}
              alt="Scholiqen Academy"
              className="h-full min-h-[760px] w-full object-cover object-center"
              style={{ opacity: 1 }}
            />
          </div>

          {/* Left-side text readability overlay only */}

          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071a32]/85 via-[#071a32]/45 to-transparent" />

          <div className="relative mx-auto flex min-h-[682px] max-w-[1600px] flex-col justify-center px-5 py-24 sm:px-8 lg:px-12 lg:py-32">

            <div className="max-w-5xl">

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-4 py-2 backdrop-blur-md"
              >
                <Sparkles size={13} className="text-sky-200" />
                <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-white">
                  Academic Centre
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.8 }}
                className="text-5xl font-black leading-[0.95] tracking-[-0.055em] text-white sm:text-7xl lg:text-[88px]"
              >
                Your academic
                <span className="block text-sky-200">
                  journey starts here.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.8 }}
                className="mt-7 max-w-2xl text-base leading-8 text-white/95 sm:text-lg"
              >
                Explore structured primary and secondary education,
                discover your subjects, build knowledge and prepare for
                the next stage of your academic journey.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.8 }}
                className="mt-9 flex flex-wrap gap-3"
              >
                <a
                  href="#subjects"
                  className="group flex items-center gap-2 rounded-xl bg-white px-6 py-4 text-sm font-black text-blue-700 shadow-xl transition hover:-translate-y-1 hover:bg-blue-50"
                >
                  Explore Subjects
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </a>

                <Link
                  to={ACADEMY_ROUTES.cbt}
                  className="group flex items-center gap-2 rounded-xl border border-white/40 bg-white/15 px-6 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:-translate-y-1 hover:bg-white/25"
                >
                  <FileText size={16} className="text-sky-200" />
                  Exam Practice
                  <ChevronRight
                    size={16}
                    className="text-white/80 transition group-hover:translate-x-1"
                  />
                </Link>
              </motion.div>

            </div>

            {/* STATISTICS */}

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
              className="mt-16 grid max-w-4xl grid-cols-2 overflow-hidden rounded-2xl border border-white/50 bg-white/95 shadow-xl shadow-blue-950/10 backdrop-blur-xl sm:grid-cols-4"
            >
              {academicStats.map((stat, index) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.label}
                    className={`p-5 sm:p-6 ${
                      index > 1 ? "border-t border-blue-100 sm:border-t-0" : ""
                    } ${
                      index % 2 === 1 ? "border-l border-blue-100" : ""
                    } sm:border-l ${
                      index === 0 ? "sm:border-l-0" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50">
                        <Icon size={17} className="text-blue-600" />
                      </div>

                      <div>
                        <div className="text-xl font-black text-[#172f50]">
                          {stat.value}
                        </div>
                        <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-500">
                          {stat.label}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </motion.div>

          </div>
        </section>

        {/* SUBJECTS */}

        <section id="subjects" className="relative border-b border-blue-100">
          <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">

            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div>
                <div className="mb-4 flex items-center gap-3">
                  <span className="h-px w-8 bg-blue-500" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-600">
                    Curriculum
                  </span>
                </div>

                <h2 className="text-4xl font-black tracking-[-0.045em] text-[#172f50] sm:text-6xl">
                  Explore your
                  <span className="text-blue-500"> subjects.</span>
                </h2>

                <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                  Choose your academic level and explore the subjects
                  available within the Scholiqen learning environment.
                </p>
              </div>

              <div className="inline-flex w-fit rounded-xl border border-blue-100 bg-white p-1 shadow-sm">
                {[
                  ["primary", "Primary"],
                  ["secondary", "Secondary"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setLevel(value);
                      setSearch("");
                    }}
                    className={`relative rounded-lg px-5 py-3 text-sm font-bold transition ${
                      level === value
                        ? "text-white"
                        : "text-slate-500 hover:text-blue-700"
                    }`}
                  >
                    {level === value && (
                      <motion.div
                        layoutId="academic-level"
                        className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-600 to-sky-500"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 30,
                        }}
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* SEARCH */}

            <div className="mt-12">
              <div className="relative max-w-xl">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search subjects..."
                  className="h-14 w-full rounded-xl border border-blue-100 bg-white pl-12 pr-12 text-sm text-[#172f50] shadow-sm outline-none placeholder:text-slate-400 transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* SUBJECT GRID */}

            <AnimatePresence mode="wait">
              <motion.div
                key={`${level}-${search}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.35 }}
                className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {currentSubjects.map((subject, index) => {
                  const Icon = subject.icon;

                  return (
                    <motion.div
                      key={subject.name}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.035 }}
                      whileHover={{ y: -5 }}
                      className="group relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-6 shadow-sm transition-all duration-300 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/[0.07]"
                    >
                      <div className={`absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r ${subject.gradient}`} />

                      <div className="relative flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 transition group-hover:border-blue-200 group-hover:bg-blue-100">
                          <Icon size={19} className="text-blue-600 transition-transform group-hover:scale-110" />
                        </div>

                        <span className="text-[10px] font-bold tracking-[0.18em] text-slate-400">
                          {subject.code}
                        </span>
                      </div>

                      <div className="relative mt-6">
                        <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-blue-600">
                          {subject.category}
                        </div>

                        <h3 className="mt-2 text-lg font-bold text-[#172f50]">
                          {subject.name}
                        </h3>

                        <p className="mt-2 text-xs leading-6 text-slate-500">
                          {subject.description}
                        </p>
                      </div>

                      <div className="relative mt-6 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 transition group-hover:text-blue-600">
                          Explore
                        </span>

                        <ArrowUpRight
                          size={16}
                          className="text-slate-400 transition group-hover:text-blue-600"
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </AnimatePresence>

            {currentSubjects.length === 0 && (
              <div className="mt-10 rounded-2xl border border-blue-100 bg-white p-12 text-center shadow-sm">
                <Search size={30} className="mx-auto text-blue-300" />
                <h3 className="mt-5 text-lg font-bold text-[#172f50]">
                  No subjects found
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Try searching for another subject.
                </p>
              </div>
            )}

          </div>
        </section>

        {/* ACADEMIC PATHWAY */}

        <section className="relative border-b border-blue-100 bg-[#f5faff]">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
            <div className="grid gap-14 lg:grid-cols-[0.75fr_1.25fr]">

              <motion.div
                initial={{ opacity: 0, x: -25 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
              >
                <div className="mb-5 flex items-center gap-3">
                  <span className="h-px w-8 bg-blue-500" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-600">
                    The Learning Path
                  </span>
                </div>

                <h2 className="text-4xl font-black leading-tight tracking-[-0.045em] text-[#172f50] sm:text-6xl">
                  Learn with
                  <span className="block text-blue-500">purpose.</span>
                </h2>

                <p className="mt-6 max-w-md text-base leading-8 text-slate-600">
                  Scholiqen is designed around a simple academic progression:
                  learn, understand, practise and achieve.
                </p>
              </motion.div>

              <div className="grid gap-4 sm:grid-cols-2">
                {pathways.map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <motion.div
                      key={item.title}
                      initial={{ opacity: 0, y: 25 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ delay: index * 0.08 }}
                      whileHover={{ y: -5 }}
                      className="group rounded-2xl border border-blue-100 bg-white p-7 shadow-sm transition hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/[0.06]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                          <Icon size={20} className="text-blue-600" />
                        </div>

                        <span className="text-[10px] font-bold tracking-widest text-slate-400">
                          {item.number}
                        </span>
                      </div>

                      <h3 className="mt-7 text-xl font-bold text-[#172f50]">
                        {item.title}
                      </h3>

                      <p className="mt-3 text-sm leading-7 text-slate-500">
                        {item.text}
                      </p>
                    </motion.div>
                  );
                })}
              </div>

            </div>
          </div>
        </section>

        {/* DIGITAL ACADEMIC TOOLS */}

        <section className="border-b border-blue-100 bg-[#eaf4ff]">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">

            <div className="mb-14">
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px w-8 bg-blue-500" />
                <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-blue-600">
                  Digital Academic Tools
                </span>
              </div>

              <h2 className="text-4xl font-black tracking-[-0.045em] text-[#172f50] sm:text-6xl">
                More tools.
                <span className="text-blue-500"> Better learning.</span>
              </h2>
            </div>

            <div className="grid gap-5 lg:grid-cols-3">

              <Link
                to={ACADEMY_ROUTES.aiTutor}
                className="group relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/[0.07]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                    <Brain size={22} className="text-cyan-600" />
                  </div>
                  <ArrowUpRight size={19} className="text-slate-400 transition group-hover:text-blue-600" />
                </div>

                <h3 className="mt-9 text-2xl font-black text-[#172f50]">
                  AI Tutor
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  Get intelligent academic assistance when you need help
                  understanding difficult concepts.
                </p>
              </Link>

              <Link
                to={ACADEMY_ROUTES.virtualLab}
                className="group relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-blue-900/[0.07]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50">
                    <FlaskConical size={22} className="text-indigo-600" />
                  </div>
                  <ArrowUpRight size={19} className="text-slate-400 transition group-hover:text-indigo-600" />
                </div>

                <h3 className="mt-9 text-2xl font-black text-[#172f50]">
                  Virtual Laboratory
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  Explore science through interactive practical experiences
                  and digital simulations.
                </p>
              </Link>

              <Link
                to={ACADEMY_ROUTES.cbt}
                className="group relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-8 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/[0.07]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                    <FileText size={22} className="text-blue-600" />
                  </div>
                  <ArrowUpRight size={19} className="text-slate-400 transition group-hover:text-blue-600" />
                </div>

                <h3 className="mt-9 text-2xl font-black text-[#172f50]">
                  CBT Practice
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  Test your knowledge with examination-focused computer
                  based practice.
                </p>
              </Link>

            </div>
          </div>
        </section>

        {/* PREMIUM CTA */}

        <section className="relative overflow-hidden bg-[#f5faff]">
          <div className="mx-auto max-w-[1600px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="relative overflow-hidden rounded-[2rem] border border-blue-400/20 bg-gradient-to-br from-[#dceeff] via-[#e8f4ff] to-[#d5eaff] p-8 shadow-xl shadow-blue-900/[0.06] sm:p-12 lg:p-16"
            >
              <div className="absolute right-[-10%] top-[-40%] h-[450px] w-[450px] rounded-full bg-blue-400/[0.15] blur-[120px]" />

              <div className="relative z-10 flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
                <div>
                  <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/70 px-4 py-2">
                    <GraduationCap size={14} className="text-blue-600" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-700">
                      Start Learning
                    </span>
                  </div>

                  <h2 className="max-w-4xl text-4xl font-black leading-[0.98] tracking-[-0.05em] text-[#17365b] sm:text-6xl">
                    Your next academic
                    <span className="block text-blue-600">
                      chapter starts now.
                    </span>
                  </h2>

                  <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                    Explore your subjects, access digital tools and build
                    the knowledge you need for your academic future.
                  </p>
                </div>

                <Link
                  to={ACADEMY_ROUTES.studentLogin}
                  className="group flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-7 py-4 text-sm font-black text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-1 hover:bg-blue-700 sm:w-auto"
                >
                  Get Started
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

      </main>

{/* FOOTER */}

<footer className="relative z-20 mt-0 w-full border-t border-blue-200 bg-white text-[#172f50]">
  <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8 lg:px-12">

    <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">

      {/* BRAND */}

      <div>
        <Link
          to={ACADEMY_ROUTES.home}
          className="inline-flex items-center gap-3"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 p-2">
            <img
              src={cogLogo}
              alt="Class Of Genius"
              className="h-full w-full object-contain"
            />
          </div>

          <div>
            <h3 className="text-lg font-black text-[#172f50]">
              Scholiqen
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-blue-600">
              Academy
            </p>
          </div>
        </Link>

        <p className="mt-5 max-w-xs text-sm leading-7 text-slate-500">
          Empowering learners with structured education, digital
          resources and the tools to achieve academic excellence.
        </p>
      </div>

      {/* QUICK LINKS */}

      <div>
        <h4 className="text-sm font-black text-[#172f50]">
          Quick Links
        </h4>

        <div className="mt-5 flex flex-col gap-3 text-sm text-slate-500">
          <Link to={ACADEMY_ROUTES.home} className="transition hover:text-blue-600">
            Academy Home
          </Link>

          <Link to={ACADEMY_ROUTES.academics} className="transition hover:text-blue-600">
            Academics
          </Link>

          <Link to={ACADEMY_ROUTES.resources} className="transition hover:text-blue-600">
            Learning Resources
          </Link>

          <Link to={ACADEMY_ROUTES.community} className="transition hover:text-blue-600">
            Community
          </Link>

          <Link to={ACADEMY_ROUTES.ourStory} className="transition hover:text-blue-600">
            Our Story
          </Link>
        </div>
      </div>

      {/* LEARNING */}

      <div>
        <h4 className="text-sm font-black text-[#172f50]">
          Learning
        </h4>

        <div className="mt-5 flex flex-col gap-3 text-sm text-slate-500">
          <Link to={ACADEMY_ROUTES.aiTutor} className="transition hover:text-blue-600">
            AI Tutor
          </Link>

          <Link to={ACADEMY_ROUTES.virtualLab} className="transition hover:text-blue-600">
            Virtual Laboratory
          </Link>

          <Link to={ACADEMY_ROUTES.cbt} className="transition hover:text-blue-600">
            CBT Practice
          </Link>

          <Link to={ACADEMY_ROUTES.studentLogin} className="transition hover:text-blue-600">
            Student Portal
          </Link>
        </div>
      </div>

      {/* GET STARTED */}

      <div>
        <h4 className="text-sm font-black text-[#172f50]">
          Begin Your Journey
        </h4>

        <p className="mt-5 text-sm leading-7 text-slate-500">
          Take the next step in your academic journey with Scholiqen Academy.
        </p>

        <Link
          to={ACADEMY_ROUTES.studentLogin}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:-translate-y-1 hover:bg-blue-700"
        >
          Get Started
          <ArrowRight size={16} />
        </Link>
      </div>

    </div>

    {/* BOTTOM BAR */}

    <div className="mt-14 flex flex-col justify-between gap-4 border-t border-blue-100 pt-7 sm:flex-row sm:items-center">

      <p className="text-xs text-slate-500">
        © {new Date().getFullYear()} Scholiqen Academy. All rights reserved.
      </p>

      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        Learn. Grow. Achieve.
      </div>

    </div>

  </div>
</footer>

    </div>
  );
};

export default Academics;
