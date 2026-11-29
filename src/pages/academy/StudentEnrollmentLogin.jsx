
import React, { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  Mail,
  AlertCircle,
  Sparkles,
  BookOpen,
  Brain,
  Trophy,
  PlayCircle,
  CheckCircle2,
  Star,
  Layers3,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

/* =========================================================
   STORAGE KEYS
========================================================= */

const ACADEMY_TOKEN_KEY = "scholiqen_academy_token";
const ACADEMY_USER_KEY = "scholiqen_academy_user";
const AUTH_TOKEN_KEY = "scholiqen_auth_token";
const AUTH_USER_KEY = "scholiqen_current_user";

/* =========================================================
   STUDENT REFERENCE EXTRACTION
========================================================= */

const clean = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const findStudentReference = (source, depth = 0) => {
  if (!source || depth > 8) return "";

  if (typeof source === "string") {
    try {
      return findStudentReference(JSON.parse(source), depth + 1);
    } catch {
      return "";
    }
  }

  if (typeof source !== "object") return "";

  const referenceKeys = [
    "studentReference",
    "student_reference",
    "studentRef",
    "student_ref",
    "studentReferenceNumber",
    "student_reference_number",
    "referenceNumber",
    "reference_number",
    "studentCode",
    "student_code",
    "admissionNumber",
    "admission_number",
    "enrollmentReference",
    "enrollment_reference",
    "reference",
  ];

  for (const key of referenceKeys) {
    const value = clean(source[key]);
    if (value) return value;
  }

  const nestedKeys = [
    "student",
    "user",
    "data",
    "profile",
    "account",
    "enrollment",
    "application",
    "studentInfo",
    "student_info",
    "studentData",
    "student_data",
    "academyUser",
    "academy_user",
  ];

  for (const key of nestedKeys) {
    if (!source[key]) continue;

    const result = findStudentReference(source[key], depth + 1);
    if (result) return result;
  }

  return "";
};

/* =========================================================
   COMPONENT
========================================================= */

export default function StudentEnrollmentLogin() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* =========================================================
     HANDLE INPUT
  ========================================================= */

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError("");
  };

  /* =========================================================
     STUDENT LOGIN
  ========================================================= */

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const email = form.email.trim().toLowerCase();
    const password = form.password;

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/academy/student-login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Invalid email or password."
        );
      }

      if (data?.success === false) {
        throw new Error(
          data?.message || "Unable to sign in."
        );
      }

      const token =
        data?.token ||
        data?.accessToken ||
        data?.access_token ||
        data?.data?.token ||
        data?.data?.accessToken ||
        data?.data?.access_token;

      if (!token) {
        throw new Error(
          "Login succeeded, but no authentication token was returned."
        );
      }

      const rawUser =
        data?.user ||
        data?.data?.user ||
        data?.profile ||
        data?.data?.student ||
        data?.student ||
        data?.data;

      if (!rawUser || typeof rawUser !== "object") {
        throw new Error(
          "Login succeeded, but no student account information was returned."
        );
      }

      const studentReference =
        findStudentReference(rawUser) ||
        findStudentReference(data);

      if (!studentReference) {
        console.error(
          "Student login response has no recognized student reference.",
          {
            responseKeys: Object.keys(data || {}),
            userKeys: Object.keys(rawUser || {}),
          }
        );

        throw new Error(
          "Your login succeeded, but your student reference was not returned. Please contact the Academy administrator."
        );
      }

      const user = {
        ...rawUser,
        userType: "student",
        user_type: "student",
        studentReference,
        student_reference: studentReference,
        studentRef: studentReference,
        student_ref: studentReference,
        reference: studentReference,
      };

      /* SAVE ACADEMY SESSION */

      localStorage.setItem(ACADEMY_TOKEN_KEY, token);
      localStorage.setItem(ACADEMY_USER_KEY, JSON.stringify(user));

      /* BACKWARD-COMPATIBLE SESSION */

      localStorage.setItem(AUTH_TOKEN_KEY, token);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));

      /* SAVE STUDENT REFERENCE */

      const referenceKeys = [
        "studentReference",
        "student_reference",
        "studentRef",
        "student_ref",
        "student_reference_number",
        "referenceNumber",
        "reference_number",
      ];

      referenceKeys.forEach((key) => {
        localStorage.setItem(key, studentReference);
      });

      /* ADDITIONAL SESSION ALIASES */

      const studentSessionKeys = [
        "student",
        "scholiqen_student",
        "academy_student",
        "currentStudent",
        "current_student",
        "studentUser",
        "student_user",
      ];

      studentSessionKeys.forEach((key) => {
        localStorage.setItem(key, JSON.stringify(user));
      });

      console.log("======================================");
      console.log("STUDENT LOGIN SUCCESS");
      console.log("STUDENT REFERENCE:", studentReference);
      console.log("STUDENT USER:", user);
      console.log("STUDENT TOKEN SAVED");
      console.log("======================================");

      navigate("/academy/student", {
        replace: true,
      });
    } catch (err) {
      console.error("Student login error:", err);

      setError(
        err?.message ||
        "Unable to log in right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F4F6FB] text-slate-800">

      {/* BACKGROUND DECORATION */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[550px] w-[550px] rounded-full bg-blue-200/35 blur-[130px]" />
        <div className="absolute -right-40 top-20 h-[550px] w-[550px] rounded-full bg-violet-200/30 blur-[130px]" />
        <div className="absolute bottom-[-200px] left-[35%] h-[500px] w-[500px] rounded-full bg-sky-200/25 blur-[130px]" />

        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "radial-gradient(circle, #64748b 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />
      </div>

      {/* HEADER */}

      <header className="relative z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur-2xl">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">

          <button
            type="button"
            onClick={() => navigate("/academy")}
            className="group flex items-center gap-3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg shadow-blue-900/15 transition duration-300 group-hover:-rotate-3 group-hover:scale-105">
              <GraduationCap className="h-7 w-7 text-white" />
            </div>

            <div className="text-left">
              <p className="text-lg font-black tracking-tight text-slate-900">
                SCHOLIQEN
              </p>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-blue-600">
                Academy
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("/academy")}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back to Academy</span>
            <span className="sm:hidden">Back</span>
          </button>

        </div>

      </header>

      {/* MAIN */}

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-81px)] max-w-7xl items-center px-5 py-10 sm:px-8 lg:py-14">

        <div className="grid w-full items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">

          {/* =================================================
              LEFT BRANDING SECTION
          ================================================= */}

          <motion.section
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            className="relative hidden lg:block"
          >

            <div className="relative">

              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-extrabold tracking-wide text-blue-700 shadow-sm">
                <Sparkles className="h-4 w-4" />
                YOUR LEARNING JOURNEY STARTS HERE
              </div>

              <h1 className="max-w-xl text-5xl font-black leading-[1.15] tracking-tight text-slate-900 xl:text-6xl">
                Learn more.
                <span className="block bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                  Achieve more.
                </span>
                Become more.
              </h1>

              <p className="mt-6 max-w-lg text-base leading-8 text-slate-500">
                Welcome to a smarter learning experience.
                Access your lessons, assignments, learning
                resources and academic progress all in one place.
              </p>

              {/* FEATURE LIST */}

              <div className="mt-9 grid max-w-lg grid-cols-2 gap-4">

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      Smart Lessons
                    </p>
                    <p className="text-xs text-slate-400">
                      Learn at your pace
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Brain className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      Practice
                    </p>
                    <p className="text-xs text-slate-400">
                      Improve every day
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Trophy className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      Progress
                    </p>
                    <p className="text-xs text-slate-400">
                      Track achievements
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <PlayCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      Live Classes
                    </p>
                    <p className="text-xs text-slate-400">
                      Learn together
                    </p>
                  </div>
                </div>

              </div>

              {/* EDUCATIONAL VISUAL */}

              <div className="relative mt-12 h-[245px] max-w-xl">

                <div className="absolute bottom-0 left-8 right-8 h-[175px] rounded-[35px] bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 shadow-2xl shadow-indigo-900/20" />

                <div className="absolute bottom-5 left-16 right-16 top-0 overflow-hidden rounded-[28px] border border-white/30 bg-gradient-to-br from-blue-500 to-indigo-700 p-6 shadow-xl">

                  <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full border-[25px] border-white/10" />
                  <div className="absolute -bottom-20 -left-12 h-48 w-48 rounded-full border-[25px] border-white/10" />

                  <div className="relative z-10 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-100">
                        Scholiqen Learning
                      </p>
                      <h3 className="mt-2 text-2xl font-black text-white">
                        Your future,
                        <br />
                        your achievement.
                      </h3>
                    </div>

                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/15 backdrop-blur">
                      <GraduationCap className="h-8 w-8 text-white" />
                    </div>
                  </div>

                  <div className="relative z-10 mt-6 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                      <CheckCircle2 className="h-5 w-5 text-white" />
                    </div>
                    <p className="text-xs font-semibold text-white/90">
                      Every lesson brings you closer to your goals.
                    </p>
                  </div>

                </div>

                {/* FLOATING CARD */}

                <motion.div
                  animate={{ y: [0, -9, 0] }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute -right-2 top-3 z-20 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl sm:-right-5"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">
                      Keep growing
                    </p>
                    <p className="text-[10px] text-slate-400">
                      One step at a time
                    </p>
                  </div>
                </motion.div>

                {/* SECOND FLOATING CARD */}

                <motion.div
                  animate={{ y: [0, 8, 0] }}
                  transition={{
                    duration: 4.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute -bottom-3 left-0 z-20 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-xl"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                    <Layers3 className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">
                      All in one place
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Your learning hub
                    </p>
                  </div>
                </motion.div>

              </div>

            </div>

          </motion.section>

          {/* =================================================
              RIGHT LOGIN SECTION
          ================================================= */}

          <motion.section
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="mx-auto w-full max-w-[480px]"
          >

            {/* MOBILE BRANDING */}

            <div className="mb-7 text-center lg:hidden">

              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-xl shadow-blue-900/15">
                <GraduationCap className="h-9 w-9 text-white" />
              </div>

              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-blue-600">
                SCHOLIQEN ACADEMY
              </p>

            </div>

            {/* LOGIN CARD */}

            <div className="relative">

              <div className="absolute -inset-2 rounded-[35px] bg-gradient-to-br from-blue-200/60 via-indigo-100/50 to-violet-200/60 blur-xl" />

              <div className="relative overflow-hidden rounded-[30px] border border-white bg-white shadow-[0_25px_80px_rgba(30,41,59,0.12)]">

                {/* CARD TOP ACCENT */}

                <div className="h-2 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600" />

                <div className="p-6 sm:p-9">

                  {/* CARD HEADING */}

                  <div className="mb-8">

                    <div className="mb-5 flex items-center justify-between">

                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-700">
                        <LogIn className="h-6 w-6" />
                      </div>

                      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Student Access
                      </div>

                    </div>

                    <h2 className="text-3xl font-black tracking-tight text-slate-900">
                      Welcome back!
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Sign in to continue your learning journey
                      and access your student dashboard.
                    </p>

                  </div>

                  {/* ERROR */}

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-5 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 px-4 py-3.5 text-sm text-red-700"
                    >
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                      <span className="leading-6">{error}</span>
                    </motion.div>
                  )}

                  {/* FORM */}

                  <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                  >

                    {/* EMAIL */}

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-2 block text-sm font-bold text-slate-700"
                      >
                        Email Address
                      </label>

                      <div className="group relative">

                        <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition group-focus-within:text-blue-600" />

                        <input
                          id="email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          value={form.email}
                          onChange={handleChange}
                          placeholder="Enter your email address"
                          required
                          className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/70 pl-12 pr-4 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                        />

                      </div>
                    </div>

                    {/* PASSWORD */}

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <label
                          htmlFor="password"
                          className="block text-sm font-bold text-slate-700"
                        >
                          Password
                        </label>
                      </div>

                      <div className="group relative">

                        <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 transition group-focus-within:text-blue-600" />

                        <input
                          id="password"
                          name="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          value={form.password}
                          onChange={handleChange}
                          placeholder="Enter your password"
                          required
                          className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50/70 pl-12 pr-12 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((prev) => !prev)
                          }
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-blue-600"
                          aria-label={
                            showPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showPassword ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>

                      </div>
                    </div>

                    {/* SUBMIT */}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group relative flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 font-extrabold text-white shadow-xl shadow-indigo-900/15 transition duration-300 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-indigo-900/20 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                    >

                      <span className="absolute inset-0 translate-x-[-100%] bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-[100%]" />

                      <span className="relative flex items-center gap-2">
                        {loading ? (
                          <>
                            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            Signing in...
                          </>
                        ) : (
                          <>
                            Enter Student Portal
                            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                          </>
                        )}
                      </span>

                    </button>

                  </form>

                  {/* DIVIDER */}

                  <div className="my-7 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-100" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                      Secure access
                    </span>
                    <div className="h-px flex-1 bg-slate-100" />
                  </div>

                  {/* SECURITY */}

                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50 to-teal-50 p-4">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                      <ShieldCheck className="h-5 w-5 text-emerald-600" />
                    </div>

                    <div>
                      <p className="text-sm font-extrabold text-emerald-800">
                        Secure Student Access
                      </p>

                      <p className="mt-1 text-xs leading-5 text-emerald-700/75">
                        Your Academy account is protected by
                        Scholiqen authentication.
                      </p>
                    </div>

                  </div>

                </div>

                {/* CARD FOOTER */}

                <div className="border-t border-slate-100 bg-slate-50/80 px-6 py-4 text-center sm:px-9">
                  <p className="text-xs text-slate-500">
                    Need help accessing your account?
                    <span className="ml-1 font-bold text-blue-600">
                      Contact Academy support.
                    </span>
                  </p>
                </div>

              </div>

            </div>

            {/* ENROLLMENT PROMPT */}

            <div className="mt-7 rounded-2xl border border-slate-200 bg-white/80 px-5 py-4 text-center shadow-sm backdrop-blur">

              <p className="text-sm text-slate-500">
                Don't have a student account yet?
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate("/academy/student-enrollment")
                }
                className="mt-2 inline-flex items-center gap-2 text-sm font-extrabold text-blue-600 transition hover:text-indigo-700"
              >
                Start Student Enrollment
                <ArrowRight className="h-4 w-4" />
              </button>

            </div>

            {/* FOOTER */}

            <p className="mt-7 text-center text-[11px] font-medium text-slate-400">
              © {new Date().getFullYear()} Scholiqen Academy. All rights reserved.
            </p>

          </motion.section>

        </div>

      </main>

    </div>
  );
}
