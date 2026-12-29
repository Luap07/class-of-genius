
import React from "react";
import {
  FlaskConical,
  Mail,
  BookOpen,
  Brain,
  Atom,
  Calculator,
  ArrowUpRight,
} from "lucide-react";
import { Link } from "react-router-dom";

const LabFooter = () => {
  const subjects = [
    {
      name: "Physics",
      path: "/lab/physics",
      icon: Atom,
      color: "text-blue-600",
    },
    {
      name: "Chemistry",
      path: "/lab/chemistry",
      icon: FlaskConical,
      color: "text-cyan-700",
    },
    {
      name: "Biology",
      path: "/lab/biology",
      icon: Brain,
      color: "text-teal-700",
    },
    {
      name: "Mathematics",
      path: "/lab/mathematics",
      icon: Calculator,
      color: "text-sky-700",
    },
  ];

  const linkStyle = `
    group flex items-center gap-3 rounded-xl
    px-3 py-2.5 text-slate-600
    transition-all duration-200
    hover:bg-slate-100 hover:text-blue-700
  `;

  return (
    <footer className="relative overflow-hidden border-t border-slate-300/80 bg-[#e5e7eb]">

      {/* BACKGROUND ATMOSPHERE */}

      <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-cyan-400/[0.12] blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-10 -right-10 h-72 w-72 rounded-full bg-blue-400/[0.10] blur-[120px]" />

      {/* SUBTLE GRID */}

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(30,64,100,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(30,64,100,.3) 1px, transparent 1px)",
          backgroundSize: "55px 55px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 py-16">

        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">

          {/* BRAND */}

          <div>

            <div className="mb-5 flex items-center gap-3">

              <div
                className="
                  flex h-12 w-12 items-center justify-center
                  rounded-xl border border-cyan-600/15
                  bg-white/80
                  shadow-[0_5px_20px_rgba(15,35,65,0.07)]
                "
              >
                <FlaskConical
                  size={24}
                  className="text-cyan-700"
                />
              </div>

              <div>
                <h3 className="text-xl font-black text-[#142d50]">
                  Virtual Lab
                </h3>

                <p className="text-sm text-slate-500">
                  Scholiqen Learning Platform
                </p>
              </div>

            </div>

            <p className="max-w-sm leading-relaxed text-slate-600">
              Explore science through interactive simulations,
              virtual experiments, guided learning and practical
              experiences designed to make difficult concepts easier
              to understand.
            </p>

          </div>

          {/* SUBJECTS */}

          <div>

            <h4 className="mb-5 font-black text-[#142d50]">
              Subjects
            </h4>

            <ul className="space-y-2">

              {subjects.map((subject) => {
                const Icon = subject.icon;

                return (
                  <li key={subject.name}>

                    <Link
                      to={subject.path}
                      className={`
                        group flex items-center justify-between
                        rounded-xl px-3 py-2.5
                        text-slate-600
                        transition-all duration-200
                        hover:bg-white/80 hover:text-blue-700
                      `}
                    >

                      <span className="flex items-center gap-3">

                        <Icon
                          size={17}
                          className={`${subject.color} transition-transform duration-200 group-hover:scale-110`}
                        />

                        <span className="text-sm font-medium">
                          {subject.name}
                        </span>

                      </span>

                      <ArrowUpRight
                        size={15}
                        className="
                          text-slate-400
                          opacity-0
                          transition-all duration-200
                          group-hover:-translate-y-0.5
                          group-hover:translate-x-0.5
                          group-hover:text-cyan-700
                          group-hover:opacity-100
                        "
                      />

                    </Link>

                  </li>
                );
              })}

            </ul>

          </div>

          {/* FEATURES */}

          <div>

            <h4 className="mb-5 font-black text-[#142d50]">
              Features
            </h4>

            <ul className="space-y-2">

              <li>
                <Link to="/ai-tutor" className={linkStyle}>
                  <Brain
                    size={18}
                    className="text-cyan-700 transition-transform group-hover:scale-110"
                  />
                  <span className="text-sm font-medium">AI Tutor</span>
                </Link>
              </li>

              <li>
                <Link to="/lab" className={linkStyle}>
                  <Atom
                    size={18}
                    className="text-blue-700 transition-transform group-hover:scale-110"
                  />
                  <span className="text-sm font-medium">
                    Virtual Experiments
                  </span>
                </Link>
              </li>

              <li>
                <Link to="/lab" className={linkStyle}>
                  <BookOpen
                    size={18}
                    className="text-teal-700 transition-transform group-hover:scale-110"
                  />
                  <span className="text-sm font-medium">
                    Interactive Learning
                  </span>
                </Link>
              </li>

            </ul>

          </div>

          {/* CONTACT */}

          <div>

            <h4 className="mb-5 font-black text-[#142d50]">
              Contact
            </h4>

            <div className="space-y-4">

              <div className="flex items-start gap-3 text-slate-600">

                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-600/10 bg-white/80 shadow-sm">
                  <Mail
                    size={17}
                    className="text-cyan-700"
                  />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Email
                  </p>

                  <a
                    href="mailto:scholiqen@gmail.com"
                    className="mt-1 block text-sm font-medium text-slate-600 transition-colors hover:text-cyan-700"
                  >
                    scholiqen@gmail.com
                  </a>
                </div>

              </div>

            </div>

          </div>

        </div>

        {/* BOTTOM DIVIDER */}

        <div className="mt-14 border-t border-slate-300/80 pt-8">

          <div className="flex flex-col items-center justify-between gap-5 md:flex-row">

            {/* COPYRIGHT */}

            <p className="text-center text-sm text-slate-500 md:text-left">
              © {new Date().getFullYear()} Scholiqen Virtual Lab.
              All rights reserved.
            </p>

            {/* NAVIGATION LINKS */}

            <div className="flex items-center gap-6">

              <Link
                to="/privacy"
                className="text-sm font-medium text-slate-500 transition-all duration-200 hover:text-cyan-700"
              >
                Privacy
              </Link>

              <Link
                to="/terms"
                className="text-sm font-medium text-slate-500 transition-all duration-200 hover:text-cyan-700"
              >
                Terms
              </Link>

              <Link
                to="/support"
                className="text-sm font-medium text-slate-500 transition-all duration-200 hover:text-cyan-700"
              >
                Support
              </Link>

            </div>

          </div>

        </div>

      </div>

    </footer>
  );
};

export default LabFooter;
