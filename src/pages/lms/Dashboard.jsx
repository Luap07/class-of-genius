
import React from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  MessageCircle,
  Rocket,
  Sparkles,
  Target,
  Trophy,
  Zap,
  ShieldCheck,
  Star,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useProfile } from "../../context/LMSContext/ProfileContext";
import Footer from "../../components/lms/Footer";

/* =========================================================
   ANIMATIONS
========================================================= */

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: "easeOut" },
  },
};

const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.09 },
  },
};

/* =========================================================
   PREMIUM DESIGN CONSTANTS
========================================================= */

const panel =
  "border border-white/80 bg-white/75 backdrop-blur-2xl shadow-[0_14px_45px_rgba(29,65,105,0.075)]";

const learningAreas = [
  {
    icon: BookOpen,
    number: "01",
    title: "Core Knowledge",
    description:
      "Build a strong understanding of the concepts and ideas that form the foundation of your subjects.",
    topics: ["Clear explanations", "Essential concepts", "Structured learning"],
  },
  {
    icon: Brain,
    number: "02",
    title: "Critical Thinking",
    description:
      "Develop the ability to analyse information, solve problems and approach difficult questions with confidence.",
    topics: ["Problem solving", "Logical reasoning", "Analytical thinking"],
  },
  {
    icon: FlaskConical,
    number: "03",
    title: "Practical Application",
    description:
      "Move beyond theory by connecting what you learn with practical situations and real-world applications.",
    topics: ["Practical examples", "Experiments", "Real-world learning"],
  },
  {
    icon: Zap,
    number: "04",
    title: "Skills Development",
    description:
      "Strengthen the academic and practical skills you need to become a more capable and independent learner.",
    topics: ["Academic skills", "Study techniques", "Independent learning"],
  },
  {
    icon: Target,
    number: "05",
    title: "Assessment & Practice",
    description:
      "Test your understanding through meaningful practice and assessment that helps reveal areas for improvement.",
    topics: ["Practice questions", "CBT preparation", "Self-assessment"],
  },
  {
    icon: Rocket,
    number: "06",
    title: "Continuous Growth",
    description:
      "Keep developing your knowledge, confidence and learning habits as you progress through your academic journey.",
    topics: ["Consistent learning", "Personal growth", "Long-term improvement"],
  },
];

const features = [
  {
    icon: GraduationCap,
    title: "Structured Learning",
    description:
      "A focused learning environment designed to make studying clearer and more organised.",
  },
  {
    icon: Brain,
    title: "Think Deeper",
    description:
      "Develop stronger reasoning and problem-solving skills instead of simply memorising information.",
  },
  {
    icon: FlaskConical,
    title: "Learn by Doing",
    description:
      "Connect classroom knowledge with practical activities, experiments and real-world examples.",
  },
  {
    icon: MessageCircle,
    title: "Learning Support",
    description:
      "Get guidance and support when you need help understanding challenging concepts.",
  },
  {
    icon: Target,
    title: "Practice & Prepare",
    description:
      "Reinforce your knowledge with practice activities and assessment opportunities.",
  },
  {
    icon: Trophy,
    title: "Grow With Confidence",
    description:
      "Build the knowledge, skills and confidence needed to take on bigger academic challenges.",
  },
];

const outcomes = [
  {
    icon: CheckCircle2,
    title: "Stronger Understanding",
    description:
      "Understand important concepts instead of relying only on memorisation.",
  },
  {
    icon: Brain,
    title: "Better Thinking",
    description:
      "Approach questions and problems with stronger reasoning and confidence.",
  },
  {
    icon: FlaskConical,
    title: "Practical Skills",
    description:
      "Understand how academic knowledge can be applied beyond the classroom.",
  },
  {
    icon: Trophy,
    title: "Academic Confidence",
    description:
      "Become more comfortable tackling lessons, assignments and examinations.",
  },
  {
    icon: MessageCircle,
    title: "Communication",
    description:
      "Express ideas more clearly through better understanding and organised thinking.",
  },
  {
    icon: Rocket,
    title: "Long-Term Growth",
    description:
      "Develop learning habits that continue to benefit you throughout your education.",
  },
];

/* =========================================================
   SECTION HEADING
========================================================= */

const SectionHeading = ({ eyebrow, title, description }) => (
  <motion.div variants={fadeUp} className="mx-auto mb-14 max-w-3xl text-center">
    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/80 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-blue-800 shadow-sm backdrop-blur-xl">
      <Sparkles className="h-3.5 w-3.5 text-cyan-600" />
      {eyebrow}
    </div>

    <h2 className="text-3xl font-black tracking-tight text-[#102b49] sm:text-4xl lg:text-[46px]">
      {title}
    </h2>

    <p className="mx-auto mt-5 max-w-2xl text-sm leading-8 text-slate-600 sm:text-base">
      {description}
    </p>
  </motion.div>
);

/* =========================================================
   FEATURE CARD
========================================================= */

const FeatureCard = ({ icon: Icon, title, description }) => (
  <motion.div
    variants={fadeUp}
    whileHover={{ y: -7, scale: 1.012 }}
    transition={{ duration: 0.25 }}
    className={`group relative overflow-hidden rounded-[25px] p-7 transition-all duration-300 hover:border-blue-200 hover:shadow-[0_22px_55px_rgba(29,75,130,0.13)] ${panel}`}
  >
    <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-blue-100/70 blur-3xl transition-all group-hover:bg-cyan-100/80" />

    <div className="relative">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 text-blue-700 shadow-[0_5px_16px_rgba(37,99,235,0.09)] transition-transform group-hover:scale-105">
        <Icon className="h-6 w-6" />
      </div>

      <h3 className="mt-6 text-lg font-extrabold tracking-tight text-[#183653]">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-slate-600">
        {description}
      </p>

      <div className="mt-6 h-1 w-12 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all duration-300 group-hover:w-20" />
    </div>
  </motion.div>
);

/* =========================================================
   LEARNING CARD
========================================================= */

const LearningCard = ({
  icon: Icon,
  number,
  title,
  description,
  topics,
}) => (
  <motion.div
    variants={fadeUp}
    whileHover={{ y: -7 }}
    transition={{ duration: 0.25 }}
    className={`group relative overflow-hidden rounded-[25px] p-7 transition-all duration-300 hover:border-blue-200 hover:shadow-[0_22px_55px_rgba(29,75,130,0.13)] ${panel}`}
  >
    <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-cyan-100/50 blur-3xl transition-all group-hover:bg-blue-100/80" />

    <div className="relative">
      <div className="flex items-center justify-between">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-100 bg-gradient-to-br from-white to-cyan-50 text-cyan-700 shadow-sm">
          <Icon className="h-6 w-6" />
        </div>

        <span className="text-xs font-black tracking-[0.22em] text-slate-300">
          {number}
        </span>
      </div>

      <h3 className="mt-7 text-xl font-extrabold tracking-tight text-[#183653]">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-slate-600">
        {description}
      </p>

      <div className="mt-6 space-y-3 border-t border-blue-100/80 pt-5">
        {topics.map((topic) => (
          <div key={topic} className="flex items-center gap-3 text-sm text-slate-600">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-50 text-cyan-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
            {topic}
          </div>
        ))}
      </div>
    </div>
  </motion.div>
);

/* =========================================================
   OUTCOME CARD
========================================================= */

const OutcomeCard = ({ icon: Icon, title, description }) => (
  <motion.div
    variants={fadeUp}
    whileHover={{ x: 4 }}
    className={`group flex gap-5 rounded-[22px] p-6 transition-all duration-300 hover:border-blue-200 hover:shadow-lg ${panel}`}
  >
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50 text-emerald-700 shadow-sm">
      <Icon className="h-5 w-5" />
    </div>

    <div>
      <h3 className="font-extrabold text-[#183653]">{title}</h3>
      <p className="mt-2 text-sm leading-7 text-slate-600">{description}</p>
    </div>
  </motion.div>
);

/* =========================================================
   DASHBOARD
========================================================= */

const Dashboard = () => {
  const navigate = useNavigate();
  const { profile } = useProfile();

  const displayName =
    profile?.username ||
    profile?.full_name ||
    profile?.fullName ||
    profile?.name ||
    "Student";

  const firstName = displayName.split(" ")[0];

  const goToCourses = () => navigate("/courses");

  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const scrollToLearning = () => {
    document.getElementById("learning-experience")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const scrollToLearningAreas = () => {
    document.getElementById("learning-areas")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div
      className="relative isolate min-h-screen w-full overflow-hidden bg-[#eaf1f9] text-[#183653]"
      style={{
        backgroundImage: `
          radial-gradient(ellipse at 4% 3%, rgba(83,143,220,0.25), transparent 34%),
          radial-gradient(ellipse at 96% 13%, rgba(43,190,210,0.20), transparent 31%),
          radial-gradient(ellipse at 48% 80%, rgba(145,145,220,0.13), transparent 42%),
          linear-gradient(145deg,#edf4fc 0%,#e7eff9 48%,#f4f7fc 100%)
        `,
      }}
    >
      {/* BACKGROUND DETAILS */}

      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(rgba(67,104,153,0.23) 0.65px,transparent 0.65px)",
          backgroundSize: "25px 25px",
        }}
      />

      <div className="pointer-events-none absolute -left-64 -top-48 h-[650px] w-[650px] rounded-full bg-blue-300/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-64 top-[20%] h-[650px] w-[650px] rounded-full bg-cyan-300/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-[-220px] left-[25%] h-[650px] w-[650px] rounded-full bg-indigo-300/15 blur-[150px]" />

      <div className="relative z-10">

        {/* HERO */}

        <section className="relative overflow-hidden">
          <div className="mx-auto max-w-[1500px] px-5 pb-20 pt-14 sm:px-8 sm:pt-20 lg:px-12 lg:pb-28 lg:pt-24">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={stagger}
              className="mx-auto max-w-5xl text-center"
            >
              <motion.div variants={fadeUp}>
                <div className="inline-flex items-center gap-3 rounded-full border border-white/90 bg-white/75 px-5 py-2.5 text-[10px] font-extrabold uppercase tracking-[0.17em] text-blue-800 shadow-[0_8px_25px_rgba(30,75,130,0.08)] backdrop-blur-xl">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-500 opacity-50" />
                    <span className="relative h-2 w-2 rounded-full bg-cyan-600" />
                  </span>
                  Scholiqen Learning Management System
                </div>
              </motion.div>

              <motion.div variants={fadeUp} className="mt-9 inline-flex items-center gap-2 text-sm font-bold text-slate-500">
                <Sparkles className="h-4 w-4 text-amber-500" />
                {getGreeting()}, {firstName}
              </motion.div>

              <motion.h1
                variants={fadeUp}
                className="mt-10 text-4xl font-black leading-[1.12] tracking-[-0.045em] text-[#102b49] sm:text-6xl lg:text-[76px]"
              >
                Learn with purpose.
                <span className="mt-2 block bg-gradient-to-r from-[#174e9c] via-[#087eaa] to-[#13a6a7] bg-clip-text text-transparent">
                  Grow with confidence.
                </span>
              </motion.h1>

              <motion.p
                variants={fadeUp}
                className="mx-auto mt-8 max-w-2xl text-sm leading-8 text-slate-600 sm:text-lg"
              >
                Welcome to a learning environment designed to help you
                understand more, think better, practise what you learn,
                and build the confidence to keep moving forward.
              </motion.p>

              <motion.div
                variants={fadeUp}
                className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
              >
                <button
                  type="button"
                  onClick={goToCourses}
                  className="group inline-flex min-w-[175px] items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#174f9c] to-[#087eaa] px-7 py-4 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(23,79,156,0.24)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_17px_38px_rgba(23,79,156,0.30)]"
                >
                  <BookOpen className="h-4 w-4" />
                  Courses
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  type="button"
                  onClick={scrollToLearning}
                  className="group inline-flex min-w-[190px] items-center justify-center gap-3 rounded-2xl border border-white bg-white/85 px-7 py-4 text-sm font-extrabold text-[#244565] shadow-[0_8px_25px_rgba(30,75,130,0.08)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200 hover:shadow-lg"
                >
                  <Brain className="h-4 w-4 text-cyan-700" />
                  Explore Learning
                  <ArrowRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  type="button"
                  onClick={scrollToLearningAreas}
                  className="group inline-flex min-w-[180px] items-center justify-center gap-3 rounded-2xl border border-blue-100/80 bg-blue-50/70 px-7 py-4 text-sm font-extrabold text-blue-800 transition-all duration-300 hover:-translate-y-1 hover:bg-white"
                >
                  <Sparkles className="h-4 w-4" />
                  Discover More
                  <ArrowRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-1" />
                </button>
              </motion.div>
            </motion.div>

            {/* HERO PANEL */}

            <motion.div
              initial={{ opacity: 0, y: 35 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="relative mx-auto mt-20 max-w-5xl"
            >
              <div className="absolute -inset-5 rounded-[40px] bg-gradient-to-r from-blue-300/30 via-cyan-200/30 to-indigo-300/30 blur-2xl" />

              <div className="relative rounded-[30px] border border-white/90 bg-white/65 p-2 shadow-[0_30px_90px_rgba(29,65,105,0.15)] backdrop-blur-2xl">
                <div className="rounded-[25px] border border-white/90 bg-gradient-to-br from-white/95 via-blue-50/90 to-cyan-50/80 p-5 sm:p-8">
                  <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-blue-700">
                        Your learning journey
                      </p>
                      <h2 className="mt-2 text-xl font-black text-[#183653] sm:text-2xl">
                        Discover your potential
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-[10px] font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Built for better learning
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    {[
                      {
                        icon: BookOpen,
                        title: "Learn",
                        description:
                          "Understand concepts clearly and build strong foundations.",
                        color: "blue",
                      },
                      {
                        icon: Brain,
                        title: "Practise",
                        description:
                          "Apply your knowledge and strengthen your understanding.",
                        color: "cyan",
                      },
                      {
                        icon: Rocket,
                        title: "Grow",
                        description:
                          "Turn knowledge into confidence and lasting skills.",
                        color: "teal",
                      },
                    ].map((item) => {
                      const Icon = item.icon;

                      const colors = {
                        blue: "bg-blue-50 text-blue-700 border-blue-100",
                        cyan: "bg-cyan-50 text-cyan-700 border-cyan-100",
                        teal: "bg-teal-50 text-teal-700 border-teal-100",
                      };

                      return (
                        <motion.div
                          key={item.title}
                          whileHover={{ y: -5 }}
                          className="rounded-[22px] border border-white bg-white/90 p-6 shadow-[0_8px_25px_rgba(30,75,130,0.06)] transition-all hover:shadow-lg"
                        >
                          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${colors[item.color]}`}>
                            <Icon className="h-5 w-5" />
                          </div>

                          <p className="mt-6 text-lg font-extrabold text-[#183653]">
                            {item.title}
                          </p>

                          <p className="mt-2 text-xs leading-6 text-slate-600">
                            {item.description}
                          </p>

                          <div className="mt-5 flex items-center gap-1 text-[10px] font-bold text-blue-700">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            Keep progressing
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-200 to-transparent" />
        </section>

        {/* LEARNING EXPERIENCE */}

        <section
          id="learning-experience"
          className="relative scroll-mt-20 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
        >
          <div className="mx-auto max-w-[1400px]">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              variants={stagger}
            >
              <SectionHeading
                eyebrow="The Learning Experience"
                title="Everything is built around better learning."
                description="Scholiqen brings together the tools, learning experiences and support you need to make your academic journey more effective."
              />

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {features.map((feature) => (
                  <FeatureCard key={feature.title} {...feature} />
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* HOW IT WORKS */}

        <section className="relative border-y border-white/80 bg-white/35 px-5 py-20 backdrop-blur-sm sm:px-8 lg:px-12 lg:py-28">
          <div className="mx-auto max-w-[1200px]">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={stagger}
            >
              <SectionHeading
                eyebrow="A Better Approach"
                title="Learn. Practise. Master."
                description="Learning becomes more powerful when knowledge is followed by practice and reflection."
              />

              <div className="relative grid gap-10 md:grid-cols-3">
                <div className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-px bg-gradient-to-r from-blue-200 via-cyan-300 to-blue-200 md:block" />

                {[
                  {
                    number: "01",
                    icon: BookOpen,
                    title: "Learn",
                    description:
                      "Build your knowledge through clear explanations and structured learning experiences.",
                  },
                  {
                    number: "02",
                    icon: Lightbulb,
                    title: "Practise",
                    description:
                      "Use questions, activities and practical experiences to reinforce what you understand.",
                  },
                  {
                    number: "03",
                    icon: Rocket,
                    title: "Master",
                    description:
                      "Develop confidence by applying your knowledge and continuously improving your skills.",
                  },
                ].map((step) => {
                  const Icon = step.icon;

                  return (
                    <motion.div
                      key={step.number}
                      variants={fadeUp}
                      className="relative text-center"
                    >
                      <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-white bg-white/90 shadow-[0_12px_35px_rgba(35,75,120,0.12)]">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-50 to-cyan-50 text-blue-700">
                          <Icon className="h-7 w-7" />
                        </div>

                        <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-blue-700 to-cyan-600 text-[10px] font-black text-white shadow-md">
                          {step.number}
                        </span>
                      </div>

                      <h3 className="mt-7 text-xl font-extrabold text-[#183653]">
                        {step.title}
                      </h3>

                      <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-slate-600">
                        {step.description}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </section>

        {/* LEARNING AREAS */}

        <section
          id="learning-areas"
          className="relative scroll-mt-20 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
        >
          <div className="mx-auto max-w-[1400px]">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={stagger}
            >
              <SectionHeading
                eyebrow="What You'll Develop"
                title="Build more than just knowledge."
                description="A strong education is about understanding, thinking, applying, practising and continuing to grow."
              />

              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {learningAreas.map((area) => (
                  <LearningCard key={area.number} {...area} />
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* LEARNING OUTCOMES */}

        <section className="relative border-y border-white/80 bg-white/35 px-5 py-20 backdrop-blur-sm sm:px-8 lg:px-12 lg:py-28">
          <div className="mx-auto max-w-[1200px]">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={stagger}
            >
              <SectionHeading
                eyebrow="Learning Outcomes"
                title="Where your learning can take you."
                description="The goal is not simply to complete lessons. It is to become a stronger, more confident and more capable learner."
              />

              <div className="grid gap-5 md:grid-cols-2">
                {outcomes.map((outcome) => (
                  <OutcomeCard key={outcome.title} {...outcome} />
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* FINAL CTA */}

        <section className="relative overflow-hidden px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
          <div className="mx-auto max-w-[1100px]">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative overflow-hidden rounded-[34px] border border-white/90 bg-gradient-to-br from-white/95 via-blue-50/95 to-cyan-50/90 p-9 text-center shadow-[0_25px_85px_rgba(29,65,105,0.13)] sm:p-14 lg:p-20"
            >
              <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-blue-200/60 blur-[100px]" />
              <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-cyan-200/60 blur-[100px]" />

              <div className="relative">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] border border-white bg-white/90 text-blue-700 shadow-[0_10px_30px_rgba(30,75,130,0.12)]">
                  <GraduationCap className="h-8 w-8" />
                </div>

                <div className="mt-7 inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Your future starts with learning
                </div>

                <h2 className="mt-5 text-3xl font-black tracking-tight text-[#102b49] sm:text-4xl lg:text-5xl">
                  Keep learning.
                  <span className="block bg-gradient-to-r from-blue-700 to-cyan-600 bg-clip-text text-transparent">
                    Keep growing.
                  </span>
                </h2>

                <p className="mx-auto mt-6 max-w-2xl text-sm leading-8 text-slate-600 sm:text-base">
                  Your learning journey is built one concept, one practice
                  session and one breakthrough at a time.
                </p>

                <button
                  type="button"
                  onClick={goToCourses}
                  className="mt-9 inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-[#174f9c] to-[#087eaa] px-8 py-4 text-sm font-extrabold text-white shadow-[0_12px_30px_rgba(23,79,156,0.22)] transition-all hover:-translate-y-1 hover:shadow-xl"
                >
                  Explore Courses
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* FOOTER */}

        <Footer />
      </div>
    </div>
  );
};

export default Dashboard;
