
import React from "react";
import {
  GraduationCap,
  BookOpen,
  Mail,
  Globe,
  Heart,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="relative w-full overflow-hidden border-t border-blue-200/70 bg-gradient-to-br from-[#dceafa] via-[#e8f1fc] to-[#e1f5f8] text-[#183653]">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-blue-400/20 blur-[100px]" />
      <div className="pointer-events-none absolute -right-32 top-0 h-80 w-80 rounded-full bg-cyan-400/20 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-60 w-60 rounded-full bg-indigo-300/20 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-6 py-12 lg:py-16">

        <div className="grid gap-12 md:grid-cols-3">

          {/* BRAND */}
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/80 bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-600 text-white shadow-[0_8px_24px_rgba(30,90,170,0.25)]">
                <GraduationCap size={24} />
              </div>

              <div>
                <h2 className="text-xl font-black tracking-tight text-[#102b49]">
                  Scholiqen
                </h2>
                <p className="text-xs font-semibold tracking-wide text-blue-700">
                  LEARN. PRACTISE. EXCEL.
                </p>
              </div>
            </div>

            <p className="mt-6 max-w-sm text-sm leading-7 text-slate-600">
              A modern learning environment designed to make education
              more interactive, engaging and accessible through
              structured lessons, assessments and practical learning.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/65 px-4 py-2 text-xs font-bold text-blue-800 shadow-sm backdrop-blur-xl">
              <Sparkles size={14} className="text-cyan-600" />
              Inspiring a better way to learn
            </div>
          </div>

          {/* QUICK LINKS */}
          <div>
            <h3 className="mb-6 text-sm font-extrabold uppercase tracking-[0.15em] text-[#102b49]">
              Quick Links
            </h3>

            <div className="space-y-4">
              {[
                { icon: BookOpen, label: "Courses" },
                { label: "Weekly Tasks" },
                { label: "Learning Resources" },
                { label: "Certificates" },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.label}
                    className="group flex w-fit cursor-pointer items-center gap-3 text-sm font-medium text-slate-600 transition-colors hover:text-blue-700"
                  >
                    {Icon ? (
                      <Icon size={17} className="text-blue-600" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-600" />
                    )}

                    {item.label}

                    <ArrowUpRight
                      size={14}
                      className="opacity-0 transition-all group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* CONTACT */}
          <div>
            <h3 className="mb-6 text-sm font-extrabold uppercase tracking-[0.15em] text-[#102b49]">
              Get in Touch
            </h3>

            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white/80 text-blue-700 shadow-sm">
                  <Mail size={17} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Email Support
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#183653]">
                    support@classofgenius.com
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-white/80 text-cyan-700 shadow-sm">
                  <Globe size={17} />
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Website
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#183653]">
                    www.classofgenius.com
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* BOTTOM BAR */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-blue-200/80 pt-7 md:flex-row">

          <p className="text-center text-xs font-medium text-slate-500 md:text-left">
            © {year} Scholiqen. All rights reserved.
          </p>

          <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/50 px-4 py-2 text-xs font-medium text-slate-600 shadow-sm backdrop-blur-xl">
            Crafted with
            <Heart
              size={14}
              className="fill-rose-500 text-rose-500"
            />
            for better education.
          </div>

        </div>

      </div>
    </footer>
  );
};

export default Footer;
