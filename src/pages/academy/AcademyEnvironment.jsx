
import React from "react";
import { Link } from "react-router-dom";

import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Users,
  Trophy,
  FlaskConical,
  FileText,
  BookMarked,
  ChevronRight,
  Search,
  Bell,
  User,
  Sparkles,
  School,
  Laptop,
  CheckCircle2,
  ShieldCheck,
  Brain,
} from "lucide-react";

import cogLogo from "../../assets/cog.png";
import hero from "../../assets/hero.jpeg";
import connect from "../../assets/connect.png";
import schoolImage from "../../assets/school.jpg";

const navItems = [
  { label: "Home", href: "/academy" },
  { label: "Academics", href: "/academy/academics" },
  { label: "Resources", href: "/academy/resources" },
  { label: "Community", href: "/academy/community" },
  { label: "Our Story", href: "/academy/our-story" },
];

const learningFeatures = [
  {
    icon: GraduationCap,
    title: "Primary Education",
    description:
      "Build strong academic foundations through structured, engaging learning experiences.",
  },
  {
    icon: BookOpen,
    title: "Secondary Education",
    description:
      "Develop deeper subject knowledge, critical thinking, and examination readiness.",
  },
  {
    icon: Users,
    title: "Tutor Guided",
    description:
      "Access academic guidance and support whenever students need an extra hand.",
  },
  {
    icon: Laptop,
    title: "Digital School",
    description:
      "Extend learning beyond the classroom with flexible digital learning tools.",
  },
];

const ecosystem = [
  {
    icon: BookOpen,
    title: "Structured Learning",
    description:
      "Organised academic content designed to help students learn progressively.",
  },
  {
    icon: Brain,
    title: "Smart Learning Tools",
    description:
      "Technology-powered tools that make learning more interactive and personalised.",
  },
  {
    icon: FlaskConical,
    title: "Virtual Laboratory",
    description:
      "Explore practical science concepts through an immersive digital environment.",
  },
  {
    icon: FileText,
    title: "CBT & Examination Practice",
    description:
      "Prepare for examinations with realistic computer-based practice and assessments.",
  },
  {
    icon: BookMarked,
    title: "Novel & Reading Experience",
    description:
      "Build stronger reading habits with access to books, novels, and learning materials.",
  },
  {
    icon: Trophy,
    title: "Achievements",
    description:
      "Celebrate progress, milestones, academic growth, and student accomplishments.",
  },
];

const stats = [
  { value: "01", label: "Connected Academy" },
  { value: "24/7", label: "Digital Access" },
  { value: "100%", label: "Student Focused" },
  { value: "∞", label: "Room to Grow" },
];

const principles = [
  "Strong academic foundations",
  "Technology-enhanced learning",
  "Student-centred experience",
  "Examination preparation",
  "Continuous academic support",
  "Future-ready skills",
];

const quickAccess = [
  {
    icon: FlaskConical,
    title: "Virtual Lab",
    description: "Explore practical learning",
    href: "/lab",
  },
  {
    icon: Brain,
    title: "AI Tutor",
    description: "Get intelligent academic help",
    href: "/ai-tutor",
  },
  {
    icon: FileText,
    title: "CBT Practice",
    description: "Test your knowledge",
    href: "/cbt",
  },
  {
    icon: BookMarked,
    title: "Novel Library",
    description: "Read and discover",
    href: "/novels",
  },
];

const cardStyle =
  "group relative overflow-hidden rounded-2xl border border-blue-100 bg-white/90 p-7 shadow-[0_8px_30px_rgba(30,64,120,0.055)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_18px_45px_rgba(30,64,120,0.11)]";

export default function AcademyEnvironment() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#eaf4ff] text-slate-800">

      {/* PAGE BACKGROUND */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#f6faff] via-[#eaf4ff] to-[#e2efff]" />

        <div className="absolute -left-52 top-[15%] h-[520px] w-[520px] rounded-full bg-sky-300/20 blur-[130px]" />
        <div className="absolute -right-52 top-[35%] h-[600px] w-[600px] rounded-full bg-blue-300/20 blur-[140px]" />
        <div className="absolute -left-40 bottom-[5%] h-[450px] w-[450px] rounded-full bg-cyan-200/25 blur-[130px]" />
      </div>

      {/* ANIMATIONS */}
      <style>{`
        @keyframes heroZoom {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.035); }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes floatSlow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }

        .academy-hero-image {
          animation: heroZoom 24s ease-in-out infinite;
          will-change: transform;
        }

        .academy-fade-up {
          animation: fadeUp .75s cubic-bezier(.22, 1, .36, 1) both;
        }

        .academy-delay-1 { animation-delay: .12s; }
        .academy-delay-2 { animation-delay: .24s; }
        .academy-delay-3 { animation-delay: .36s; }
        .academy-delay-4 { animation-delay: .48s; }

        .academy-float {
          animation: floatSlow 8s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .academy-hero-image,
          .academy-fade-up,
          .academy-float {
            animation: none !important;
          }
        }
      `}</style>

      {/* HEADER - MATCHES THE RESOURCES PAGE */}
      <header className="fixed left-0 right-0 top-0 z-50">
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <nav className="flex h-16 items-center justify-between rounded-2xl border border-white/10 bg-[#0B1220] px-4 shadow-xl shadow-black/30 backdrop-blur-2xl sm:px-6">
            <Link to="/academy" className="group flex items-center gap-3">
              <div className="relative">
                <div className="absolute -inset-2 rounded-2xl bg-cyan-400/10 blur-lg transition group-hover:bg-cyan-400/20" />
                <img
                  src={cogLogo}
                  alt="Scholiqen"
                  loading="eager"
                  decoding="async"
                  width="40"
                  height="40"
                  className="relative h-10 w-10 rounded-xl object-contain"
                />
              </div>

              <div className="hidden sm:block">
                <div className="text-sm font-black tracking-wide text-slate-100">
                  SCHOLIQEN
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                  Academy
                </div>
              </div>
            </Link>

            <div className="hidden items-center gap-1 md:flex">
              <Link
                to="/academy"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-slate-100"
              >
                Academy
              </Link>

              <Link
                to="/academy/academics"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-slate-100"
              >
                Academics
              </Link>

              <Link
                to="/academy/resources"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-slate-100"
              >
                Resources
              </Link>

              <Link
                to="/academy/community"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-slate-100"
              >
                Community
              </Link>

              <Link
                to="/our-story"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-slate-100"
              >
                Our Story
              </Link>
            </div>

            <Link
              to="/academy/student-enrollment-login"
              className="group hidden items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:scale-[1.02] md:flex"
            >
              Enroll Now
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </Link>
          </nav>
        </div>
      </header>

      
{/* HERO */}
<section className="relative isolate min-h-[760px] overflow-hidden bg-[#071b35] pt-[76px]">

  {/* FULL, CLEAR HERO IMAGE */}
  <div className="absolute inset-0 overflow-hidden">
    <img
      src={hero}
      alt="Scholiqen Academy"
      loading="eager"
      fetchPriority="high"
      decoding="async"
      width="1920"
      height="1080"
      className="academy-hero-image h-full w-full object-cover object-center"
    />
  </div>

  {/* DARKEN THE IMAGE ENOUGH TO KEEP ALL HERO TEXT CLEAR */}
  <div className="absolute inset-0 bg-[#061326]/35" />

  {/* STRONGER LEFT-SIDE CONTRAST, WITH THE IMAGE STILL VISIBLE */}
  <div className="absolute inset-0 bg-gradient-to-r from-[#061326]/95 via-[#061326]/75 to-[#061326]/15" />
  <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#061326]/65 to-transparent" />

  {/* REMOVE THE BOTTOM IMAGE FADE */}

  <div className="academy-float absolute right-[8%] top-[25%] h-80 w-80 rounded-full bg-cyan-300/10 blur-[120px]" />

  <div className="relative z-10 mx-auto flex min-h-[680px] max-w-7xl items-center px-5 py-20 sm:px-6 lg:px-8">
    <div className="max-w-3xl">

      <div className="academy-fade-up inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-md">
        <Sparkles size={14} className="text-cyan-300" />
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-50">
          The Scholiqen Academy
        </span>
      </div>

      <h1 className="academy-fade-up academy-delay-1 mt-7 max-w-3xl text-5xl font-black leading-[1.04] tracking-[-0.04em] text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.75)] sm:text-6xl lg:text-7xl">
        A smarter
        <span className="mt-1 block text-cyan-300 drop-shadow-[0_3px_18px_rgba(0,0,0,0.8)]">
          environment for learning.
        </span>
      </h1>

      <p className="academy-fade-up academy-delay-2 mt-7 max-w-2xl text-base font-medium leading-8 text-slate-100 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-lg">
        Scholiqen Academy brings academics, technology, resources,
        guidance, and student experiences together in one connected
        learning environment.
      </p>

      <div className="academy-fade-up academy-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
        <Link
          to="/academics"
          className="group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#15365f] shadow-xl transition duration-300 hover:-translate-y-1 hover:bg-blue-50"
        >
          Explore Academics
          <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
        </Link>

        <Link
          to="/resources"
          className="group inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white/20"
        >
          Explore Resources
          <ChevronRight size={17} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  </div>

  {/* STATISTICS */}
  <div className="absolute inset-x-0 bottom-0 z-20">
    <div className="mx-auto max-w-7xl px-5 pb-7 sm:px-6 lg:px-8">
      <div className="academy-fade-up academy-delay-4 grid grid-cols-2 overflow-hidden rounded-2xl border border-white/20 bg-[#15365f]/95 shadow-[0_15px_45px_rgba(15,40,75,0.20)] backdrop-blur-md lg:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`group px-5 py-5 transition duration-300 hover:bg-white/10 sm:px-7 ${
              index !== stats.length - 1
                ? "border-b border-white/10 lg:border-b-0 lg:border-r"
                : ""
            }`}
          >
            <div className="text-2xl font-black tracking-tight text-white transition group-hover:text-cyan-200">
              {stat.value}
            </div>
            <div className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-blue-100/75">
              {stat.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
</section>

      {/* INTRO */}
      <section className="relative z-10 bg-transparent px-5 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-end">
            <div className="academy-fade-up">
              <div className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                Learning without limits
              </div>
              <h2 className="max-w-xl text-4xl font-black tracking-[-0.035em] text-[#15365f] sm:text-5xl">
                Everything students need to move forward.
              </h2>
            </div>

            <div className="academy-fade-up academy-delay-1">
              <p className="text-base leading-8 text-slate-600">
                The Academy is designed around the complete student journey.
                From foundational education to examination preparation,
                digital resources, practical experiences, and continuous
                support, every part of the environment works together.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LEARNING FEATURES */}
      <section className="relative z-10 border-y border-blue-200/70 bg-[#dcecff]/65 px-5 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 max-w-2xl">
            <div className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
              Learning experience
            </div>
            <h2 className="text-4xl font-black tracking-[-0.035em] text-[#15365f] sm:text-5xl">
              Built around how students learn.
            </h2>
            <p className="mt-5 text-base leading-7 text-slate-600">
              A flexible academic environment that combines structured
              learning with the tools students need to understand, practise,
              and grow.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {learningFeatures.map((feature) => {
              const Icon = feature.icon;

              return (
                <div key={feature.title} className={cardStyle}>
                  <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-sky-100 opacity-0 blur-3xl transition duration-500 group-hover:opacity-100" />

                  <div className="relative z-10">
                    <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-[#edf5ff] transition duration-300 group-hover:scale-105 group-hover:bg-blue-100">
                      <Icon size={22} className="text-blue-700" />
                    </div>

                    <h3 className="text-lg font-bold text-[#15365f]">
                      {feature.title}
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {feature.description}
                    </p>

                    <Link
                      to="/academics"
                      className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-blue-700 transition group-hover:text-blue-900"
                    >
                      Learn more
                      <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONNECTED LEARNING */}
      <section className="relative z-10 overflow-hidden bg-transparent px-5 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">

            <div className="relative min-h-[600px] overflow-hidden rounded-[2rem] border border-blue-200 bg-[#15365f] shadow-[0_20px_55px_rgba(30,64,120,0.15)] lg:sticky lg:top-28 lg:self-start">
              <img
                src={connect}
                alt="Connected learning environment"
                loading="lazy"
                decoding="async"
                width="900"
                height="1200"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 hover:scale-105"
              />

              <div className="absolute inset-0 bg-[#102b50]/35" />
              <div className="absolute inset-0 bg-gradient-to-b from-[#102b50]/55 via-[#102b50]/55 to-[#102b50]/90" />

              <div className="relative z-10 flex min-h-[600px] flex-col justify-between p-8 sm:p-10 lg:p-12">
                <div>
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/15 backdrop-blur-md">
                    <School size={22} className="text-cyan-200" />
                  </div>

                  <div className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">
                    Connected learning
                  </div>

                  <h2 className="mt-4 text-4xl font-black leading-tight tracking-[-0.035em] text-white sm:text-5xl">
                    One environment.
                    <span className="block text-blue-100">
                      Multiple ways to learn.
                    </span>
                  </h2>

                  <p className="mt-6 max-w-lg text-sm leading-7 text-blue-50/85">
                    Learning doesn't stop when the classroom ends. Scholiqen
                    connects academic content, digital tools, practical
                    experiences, reading, assessment, and support into one
                    environment.
                  </p>
                </div>

                <div className="mt-12">
                  {[
                    "Everything connected in one place",
                    "Designed around student progress",
                    "Built for the future of education",
                  ].map((item) => (
                    <div
                      key={item}
                      className="mt-3 flex items-center gap-3 text-sm font-semibold text-white"
                    >
                      <CheckCircle2 size={18} className="text-cyan-200" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-8">
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                  Academy ecosystem
                </div>
                <h3 className="mt-3 text-3xl font-black tracking-[-0.03em] text-[#15365f]">
                  A complete learning toolkit.
                </h3>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {ecosystem.map((item, index) => {
                  const Icon = item.icon;

                  return (
                    <div key={item.title} className={cardStyle}>
                      <div className="absolute -right-10 -top-10 h-24 w-24 rounded-full bg-blue-100 opacity-0 blur-2xl transition duration-500 group-hover:opacity-100" />

                      <div className="relative z-10">
                        <div className="flex items-start justify-between">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-[#edf5ff] transition group-hover:scale-105">
                            <Icon size={20} className="text-blue-700" />
                          </div>
                          <span className="text-xs font-bold text-blue-300">
                            0{index + 1}
                          </span>
                        </div>

                        <h4 className="mt-6 text-base font-bold text-[#15365f]">
                          {item.title}
                        </h4>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {item.description}
                        </p>

                        <div className="mt-5 flex items-center gap-1 text-xs font-bold text-blue-700 transition group-hover:text-blue-900">
                          Explore
                          <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHY SCHOLIQEN */}
      <section className="relative z-10 border-y border-blue-200/70 bg-[#dcecff]/65 px-5 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">

            <div className="group relative overflow-hidden rounded-[2rem] border border-blue-200 bg-white shadow-[0_20px_55px_rgba(30,64,120,0.13)]">
              <img
                src={schoolImage}
                alt="Students learning at Scholiqen Academy"
                loading="lazy"
                decoding="async"
                width="900"
                height="650"
                className="h-[520px] w-full object-cover object-center transition duration-700 group-hover:scale-105"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#102b50]/65 via-transparent to-transparent" />

              <div className="absolute bottom-7 left-7 right-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#15365f]/85 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-xl">
                  <ShieldCheck size={15} className="text-cyan-200" />
                  Built around students
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                Why Scholiqen
              </div>

              <h2 className="mt-4 text-4xl font-black tracking-[-0.035em] text-[#15365f] sm:text-5xl">
                Education that prepares students for more.
              </h2>

              <p className="mt-6 text-base leading-8 text-slate-600">
                Scholiqen Academy is more than a place to access lessons. It
                is an environment designed to help students build knowledge,
                confidence, independence, and the skills required for the next
                stage of their journey.
              </p>

              <div className="mt-8 space-y-4">
                {principles.map((principle) => (
                  <div
                    key={principle}
                    className="group flex items-center gap-3 text-sm font-medium text-slate-700"
                  >
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 transition group-hover:bg-blue-200">
                      <CheckCircle2 size={15} className="text-blue-700" />
                    </div>
                    {principle}
                  </div>
                ))}
              </div>

              <Link
                to="/our-story"
                className="group mt-9 inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-bold text-[#15365f] shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-lg"
              >
                Discover Scholiqen
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK ACCESS */}
      <section className="relative z-10 bg-transparent px-5 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">
                Quick access
              </div>
              <h2 className="mt-3 text-3xl font-black tracking-[-0.03em] text-[#15365f] sm:text-4xl">
                Go straight to what you need.
              </h2>
            </div>

            <Link
              to="/resources"
              className="group inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition hover:text-blue-950"
            >
              View all resources
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickAccess.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.title}
                  to={item.href}
                  className={cardStyle}
                >
                  <div className="absolute -right-12 -top-12 h-28 w-28 rounded-full bg-blue-100 opacity-0 blur-3xl transition duration-500 group-hover:opacity-100" />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-[#edf5ff] transition group-hover:scale-105">
                        <Icon size={20} className="text-blue-700" />
                      </div>

                      <ArrowRight size={17} className="text-blue-300 transition group-hover:translate-x-1 group-hover:text-blue-700" />
                    </div>

                    <h3 className="mt-7 text-base font-bold text-[#15365f]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* START THE JOURNEY */}
      <section className="relative z-10 px-5 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="group relative overflow-hidden rounded-[2rem] border border-blue-900/10 bg-[#15365f] shadow-[0_25px_75px_rgba(15,40,75,0.20)]">

            <div
              className="absolute inset-0 opacity-[0.10]"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)
                `,
                backgroundSize: "42px 42px",
              }}
            />

            <div className="absolute -right-32 -top-40 h-[520px] w-[520px] rounded-full bg-blue-400/20 blur-[120px]" />
            <div className="academy-float absolute -bottom-40 left-[30%] h-[420px] w-[420px] rounded-full bg-cyan-400/15 blur-[120px]" />

            <div className="pointer-events-none absolute inset-3 rounded-[1.7rem] border border-cyan-200/20" />

            <div className="relative z-10 px-7 py-16 sm:px-12 sm:py-20 lg:px-16 lg:py-24">
              <div className="max-w-4xl">

                <div className="academy-fade-up inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-cyan-100">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-50" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
                  </span>
                  Start the journey
                </div>

                <h2 className="academy-fade-up academy-delay-1 mt-7 max-w-4xl text-4xl font-black leading-[1.03] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
                  Give learning a{" "}
                  <span className="bg-gradient-to-r from-white via-cyan-100 to-blue-300 bg-clip-text text-transparent">
                    better environment.
                  </span>
                </h2>

                <p className="academy-fade-up academy-delay-2 mt-6 max-w-2xl text-base leading-8 text-blue-100/80 sm:text-lg">
                  Discover an academy built to support students through every
                  stage of their educational journey — from the classroom to
                  digital learning, practice, discovery, and beyond.
                </p>

                <div className="academy-fade-up academy-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
                  <Link
                    to="/academy/sign-in"
                    className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#15365f] shadow-xl transition duration-300 hover:-translate-y-1 hover:bg-blue-50"
                  >
                    <span className="relative z-10">Explore Admissions</span>
                    <ArrowRight size={17} className="relative z-10 transition-transform group-hover:translate-x-1" />
                  </Link>

                  <Link
                    to="/community"
                    className="group inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:bg-white/20"
                  >
                    Join the Community
                    <Users size={17} className="transition-transform group-hover:scale-110" />
                  </Link>
                </div>

                <div className="academy-fade-up academy-delay-4 mt-12 flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-white/15 pt-7">
                  {["Student focused", "Digital first", "Built for growth"].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 text-xs font-medium text-blue-100/75"
                    >
                      <CheckCircle2 size={15} className="text-cyan-200" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="academy-float pointer-events-none absolute bottom-8 right-8 hidden h-36 w-36 items-center justify-center rounded-full border border-white/15 bg-white/5 lg:flex">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border border-cyan-200/20 bg-cyan-200/5">
                  <GraduationCap size={40} strokeWidth={1.2} className="text-cyan-100/80" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-blue-200/10 bg-[#15365f] px-5 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">

            <div>
              <Link to="/academy" className="group flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white transition duration-300 group-hover:scale-105">
                  <img
                    src={cogLogo}
                    alt="Scholiqen"
                    loading="lazy"
                    decoding="async"
                    width="40"
                    height="40"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div>
                  <div className="text-sm font-bold tracking-wide text-white">
                    SCHOLIQEN
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-blue-200/70">
                    Academy
                  </div>
                </div>
              </Link>

              <p className="mt-5 max-w-xs text-sm leading-6 text-blue-100/75">
                A connected learning environment designed to help every
                student learn, grow, and move forward.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-blue-100">
                Academy
              </h4>
              <div className="mt-5 space-y-3">
                <Link to="/academics" className="block text-sm text-blue-100/70 transition hover:text-white">Academics</Link>
                <Link to="/resources" className="block text-sm text-blue-100/70 transition hover:text-white">Resources</Link>
                <Link to="/community" className="block text-sm text-blue-100/70 transition hover:text-white">Community</Link>
                <Link to="/our-story" className="block text-sm text-blue-100/70 transition hover:text-white">About</Link>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-blue-100">
                Resources
              </h4>
              <div className="mt-5 space-y-3">
                <Link to="/lab" className="block text-sm text-blue-100/70 transition hover:text-white">Virtual Lab</Link>
                <Link to="/ai-tutor" className="block text-sm text-blue-100/70 transition hover:text-white">AI Tutor</Link>
                <Link to="/cbt" className="block text-sm text-blue-100/70 transition hover:text-white">CBT Practice</Link>
                <Link to="/novels" className="block text-sm text-blue-100/70 transition hover:text-white">Novel Library</Link>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-blue-100">
                Support
              </h4>
              <div className="mt-5 space-y-3">
                <Link to="/academy/sign-in" className="block text-sm text-blue-100/70 transition hover:text-white">Admissions</Link>
                <Link to="/community" className="block text-sm text-blue-100/70 transition hover:text-white">Student Community</Link>
                <Link to="/contact" className="block text-sm text-blue-100/70 transition hover:text-white">Contact</Link>
                <Link to="/help" className="block text-sm text-blue-100/70 transition hover:text-white">Help Centre</Link>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col justify-between gap-4 border-t border-white/15 pt-7 text-xs text-blue-100/60 sm:flex-row">
            <p>
              © {new Date().getFullYear()} Scholiqen Academy. All rights reserved.
            </p>

            <div className="flex gap-5">
              <Link to="/privacy" className="transition hover:text-white">Privacy</Link>
              <Link to="/terms" className="transition hover:text-white">Terms</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
