
// src/components/courses/CategoriesFooter.jsx

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";

import Cog from "../../assets/cog.png";

import {
  BookOpen,
  GraduationCap,
  BrainCircuit,
  FlaskConical,
  FileCheck2,
  BookMarked,
  LifeBuoy,
  Mail,
  Info,
  ArrowUpRight,
  Loader2,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from "lucide-react";

import {
  FaFacebookF,
  FaInstagram,
  FaLinkedinIn,
  FaXTwitter,
} from "react-icons/fa6";

const exploreLinks = [
  { title: "Categories", path: "/subjects", icon: GraduationCap },
  { title: "Courses", path: "/courses", icon: BookOpen },
  { title: "LMS Portal", path: "/lms", icon: BookMarked },
  { title: "Become Instructor", path: "/become-instructor", icon: ArrowUpRight },
];

const learningLinks = [
  { title: "AI Tutor", path: "/ai-tutor", icon: BrainCircuit },
  { title: "Virtual Labs", path: "/lab", icon: FlaskConical },
  { title: "CBT Exams", path: "/cbt", icon: FileCheck2 },
  { title: "Novels", path: "/novels", icon: BookOpen },
];

const supportLinks = [
  { title: "Support", path: "/support", icon: LifeBuoy },
  { title: "Contact", path: "/contact", icon: Mail },
  { title: "About", path: "/about", icon: Info },
];

const socials = [
  { icon: FaLinkedinIn, href: "#", label: "LinkedIn" },
  { icon: FaInstagram, href: "#", label: "Instagram" },
  { icon: FaFacebookF, href: "#", label: "Facebook" },
  { icon: FaXTwitter, href: "#", label: "X" },
];

export default function CategoriesFooter() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubscribe = async () => {
    setMessage("");

    if (!email.trim()) {
      setSuccess(false);
      setMessage("Please enter your email.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      setSuccess(false);
      setMessage("Enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase
        .from("newsletter_subscribers")
        .insert([
          {
            email: email.trim().toLowerCase(),
          },
        ]);

      if (error) {
        if (
          error.code === "23505" ||
          error.message.toLowerCase().includes("duplicate")
        ) {
          setSuccess(false);
          setMessage("You're already subscribed.");
        } else {
          throw error;
        }
      } else {
        setSuccess(true);
        setMessage("Successfully subscribed! 🎉");
        setEmail("");
      }
    } catch (err) {
      setSuccess(false);
      setMessage(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderLinks = (links) =>
    links.map((item) => {
      const Icon = item.icon;

      return (
        <Link
          key={item.title}
          to={item.path}
          className="
            group flex w-fit items-center gap-3
            text-sm font-semibold text-slate-600
            transition duration-300
            hover:translate-x-1 hover:text-blue-700
          "
        >
          <span className="
            flex h-9 w-9 items-center justify-center
            rounded-xl border border-blue-100
            bg-white/80 text-blue-600
            shadow-sm transition duration-300
            group-hover:border-blue-200
            group-hover:bg-blue-100
          ">
            <Icon size={17} />
          </span>

          {item.title}
        </Link>
      );
    });

  return (
    <footer
      className="
        relative mt-32 overflow-hidden
        border-t border-blue-200/80
        bg-gradient-to-br
        from-[#dceaff]
        via-[#e9eaff]
        to-[#d9f2f3]
      "
    >
      {/* Ambient background */}
      <div className="
        pointer-events-none absolute -left-40 -top-40
        h-[500px] w-[500px] rounded-full
        bg-blue-400/25 blur-[120px]
      " />

      <div className="
        pointer-events-none absolute -right-40 top-20
        h-[500px] w-[500px] rounded-full
        bg-violet-400/20 blur-[130px]
      " />

      <div className="
        pointer-events-none absolute -bottom-60 left-1/3
        h-[500px] w-[500px] rounded-full
        bg-cyan-400/25 blur-[120px]
      " />

      {/* Subtle pattern */}
      <div className="
        pointer-events-none absolute inset-0
        opacity-[0.13]
        bg-[radial-gradient(#64748b_0.8px,transparent_0.8px)]
        [background-size:25px_25px]
      " />

      <div className="
        relative z-10 mx-auto max-w-7xl
        px-5 py-16 sm:px-8 sm:py-20
      ">
        {/* Main footer content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="
            grid gap-12
            lg:grid-cols-[1.35fr_1fr_1fr_1fr]
            lg:gap-10
          "
        >
          {/* Brand */}
          <div>
            <div className="flex items-center gap-4">
              <div className="
                flex h-[68px] w-[68px] items-center justify-center
                rounded-[23px]
                border border-white/90
                bg-gradient-to-br from-white to-blue-100
                shadow-[0_10px_30px_rgba(59,130,246,0.14)]
              ">
                <img
                  src={Cog}
                  alt="Scholiqen"
                  className="h-11 w-11 object-contain"
                />
              </div>

              <div>
                <h2 className="
                  text-2xl font-black tracking-tight
                  text-[#142b50] sm:text-3xl
                ">
                  SCHOLIQEN
                </h2>

                <p className="
                  mt-1 text-sm font-bold
                  text-blue-600
                ">
                  Learn Beyond Limits
                </p>
              </div>
            </div>

            <p className="
              mt-7 max-w-md
              text-sm font-medium leading-8
              text-slate-600
            ">
              Scholiqen combines professional courses, AI tutoring,
              virtual laboratories, assessments and interactive
              learning into one intelligent education platform.
            </p>

            {/* Social links */}
            <div className="mt-8 flex gap-3">
              {socials.map((social, index) => {
                const Icon = social.icon;

                return (
                  <motion.a
                    key={index}
                    href={social.href}
                    aria-label={social.label}
                    whileHover={{ y: -5, scale: 1.08 }}
                    whileTap={{ scale: 0.95 }}
                    className="
                      flex h-12 w-12 items-center justify-center
                      rounded-2xl
                      border border-white/90
                      bg-white/75
                      text-blue-700
                      shadow-[0_5px_18px_rgba(59,130,246,0.08)]
                      backdrop-blur-md
                      transition duration-300
                      hover:border-blue-300
                      hover:bg-blue-600
                      hover:text-white
                      hover:shadow-lg
                    "
                  >
                    <Icon size={19} />
                  </motion.a>
                );
              })}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="
              mb-7 text-lg font-black
              tracking-tight text-[#142b50]
            ">
              Explore
            </h3>

            <div className="space-y-4">
              {renderLinks(exploreLinks)}
            </div>
          </div>

          {/* Learning */}
          <div>
            <h3 className="
              mb-7 text-lg font-black
              tracking-tight text-[#142b50]
            ">
              Learning
            </h3>

            <div className="space-y-4">
              {renderLinks(learningLinks)}
            </div>
          </div>

          {/* Support */}
          <div>
            <h3 className="
              mb-7 text-lg font-black
              tracking-tight text-[#142b50]
            ">
              Support
            </h3>

            <div className="space-y-4">
              {renderLinks(supportLinks)}
            </div>
          </div>
        </motion.div>

        {/* Newsletter */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="
            relative mt-20 overflow-hidden
            rounded-[32px]
            border border-blue-200/80
            bg-gradient-to-br
            from-[#d1e7ff]
            via-[#e0e5ff]
            to-[#d2f3f1]
            p-7
            shadow-[0_18px_55px_rgba(59,130,246,0.12)]
            sm:p-10 lg:p-12
          "
        >
          {/* Newsletter decoration */}
          <div className="
            pointer-events-none absolute -right-20 -top-28
            h-80 w-80 rounded-full
            bg-violet-400/25 blur-[90px]
          " />

          <div className="
            pointer-events-none absolute -bottom-32 left-1/4
            h-72 w-72 rounded-full
            bg-cyan-400/25 blur-[90px]
          " />

          <div className="
            relative z-10 flex flex-col gap-10
            lg:flex-row lg:items-center lg:justify-between
          ">
            <div className="max-w-2xl">
              <span className="
                inline-flex items-center gap-2
                rounded-full border border-blue-200
                bg-white/70 px-4 py-2
                text-xs font-extrabold uppercase
                tracking-[0.15em] text-blue-700
              ">
                <Sparkles size={14} />
                Join Scholiqen
              </span>

              <h3 className="
                mt-6 text-3xl font-black
                leading-tight tracking-tight
                text-[#142b50]
                sm:text-4xl
              ">
                Continue Your Learning Journey
              </h3>

              <p className="
                mt-4 max-w-xl
                text-sm font-medium leading-8
                text-slate-600 sm:text-base
              ">
                Get learning updates, professional courses,
                AI-powered tutoring, virtual laboratories,
                CBT practice, certificates and more—all in
                one intelligent learning platform.
              </p>
            </div>

            {/* Subscription form */}
            <div className="w-full max-w-xl">
              <div className="
                rounded-[26px]
                border border-white/90
                bg-white/65
                p-3
                shadow-[0_12px_35px_rgba(59,130,246,0.10)]
                backdrop-blur-xl
              ">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSubscribe();
                      }
                    }}
                    placeholder="Enter your email address"
                    className="
                      min-w-0 flex-1 rounded-2xl
                      border border-blue-100
                      bg-[#f0f6ff]
                      px-5 py-4
                      text-sm font-semibold text-[#19345a]
                      outline-none transition
                      placeholder:text-slate-400
                      focus:border-blue-400
                      focus:bg-white
                      focus:ring-4 focus:ring-blue-100
                    "
                  />

                  <button
                    type="button"
                    onClick={handleSubscribe}
                    disabled={loading}
                    className="
                      flex items-center justify-center gap-3
                      rounded-2xl
                      bg-gradient-to-r
                      from-blue-700 to-cyan-600
                      px-7 py-4
                      font-extrabold text-white
                      shadow-[0_8px_22px_rgba(37,99,235,0.22)]
                      transition duration-300
                      hover:-translate-y-0.5
                      hover:shadow-[0_12px_28px_rgba(37,99,235,0.32)]
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  >
                    {loading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Subscribing...
                      </>
                    ) : (
                      <>
                        Subscribe
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {message && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`
                    mt-4 flex items-center gap-2
                    rounded-xl border px-4 py-3
                    text-sm font-semibold
                    ${
                      success
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-rose-200 bg-rose-50 text-rose-700"
                    }
                  `}
                >
                  {success && <CheckCircle2 size={17} />}
                  <span>{message}</span>
                </motion.div>
              )}

              <p className="
                mt-3 text-center text-xs
                font-medium text-slate-500
              ">
                Stay informed. Keep learning. Keep growing.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Bottom bar */}
        <div className="
          mt-14 border-t border-blue-200/80 pt-8
        ">
          <div className="
            flex flex-col gap-6
            text-sm font-medium text-slate-500
            md:flex-row md:items-center md:justify-between
          ">
            <p>
              © {new Date().getFullYear()} Scholiqen · Class Of Genius.
              All rights reserved.
            </p>

            <div className="
              flex flex-wrap items-center gap-x-7 gap-y-3
            ">
              <Link
                to="/about"
                className="transition hover:text-blue-700"
              >
                About
              </Link>

              <Link
                to="/services"
                className="transition hover:text-blue-700"
              >
                Services
              </Link>

              <Link
                to="/support"
                className="transition hover:text-blue-700"
              >
                Support
              </Link>

              <Link
                to="/contact"
                className="transition hover:text-blue-700"
              >
                Contact
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
