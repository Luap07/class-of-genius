import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  HelpCircle,
  Lightbulb,
  Bell,
  PanelLeft,
  X,
  ArrowRight,
} from "lucide-react";

import { AuthContext } from "../context/AuthContext";
import ProfileDropdown from "../components/profile/ProfileDropdown";
import cog from "../assets/cog.png";

const DashboardHeader = () => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showReminderMenu, setShowReminderMenu] = useState(false);
  const [showInsight, setShowInsight] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [reminderTime, setReminderTime] = useState("18:00");
  const [currentInsight, setCurrentInsight] = useState("Focus");

  const navigate = useNavigate();

  const { profile, user } = useContext(AuthContext);

  /* =========================================================
     USER NAME
  ========================================================= */

  const username =
    profile?.username ||
    profile?.full_name ||
    user?.user_metadata?.username ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Student";

  const firstLetter = String(username || "S").charAt(0).toUpperCase();

  /* =========================================================
     PROFILE IMAGE
  ========================================================= */

  const profileImage =
    profile?.profile_picture ||
    profile?.profile_picture_url ||
    profile?.avatar_url ||
    profile?.avatar ||
    profile?.profile_image ||
    profile?.profile_image_url ||
    profile?.photo_url ||
    profile?.image_url ||
    user?.user_metadata?.profile_picture ||
    user?.user_metadata?.profile_picture_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.avatar ||
    user?.user_metadata?.picture ||
    user?.user_metadata?.photo_url ||
    user?.user_metadata?.profile_image ||
    user?.user_metadata?.profile_image_url ||
    user?.user_metadata?.image_url ||
    null;

  /* =========================================================
     ENCOURAGING INSIGHTS
  ========================================================= */

  const insights = [
    "Focus",
    "Believe",
    "Persist",
    "Grow",
    "Create",
    "Excel",
    "Progress",
    "Conquer",
    "Achieve",
    "Succeed",
  ];

  /* =========================================================
     ROTATE INSIGHT
  ========================================================= */

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentInsight((previous) => {
        const currentIndex = insights.indexOf(previous);
        return insights[(currentIndex + 1) % insights.length];
      });
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  /* =========================================================
     FAQ
  ========================================================= */

  const scrollToFAQ = () => {
    const el = document.getElementById("faq-section");

    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      navigate("/help");
    }
  };

  /* =========================================================
     LOGOUT
  ========================================================= */

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  /* =========================================================
     INSIGHT HANDLER
  ========================================================= */

  const handleInsight = () => {
    setShowInsight((previous) => !previous);

    setCurrentInsight((previous) => {
      const currentIndex = insights.indexOf(previous);
      return insights[(currentIndex + 1) % insights.length];
    });
  };

  return (
    <>
      {/* =========================================================
          HEADER
      ========================================================= */}

      <header className="sticky top-0 z-40 border-b border-[#e4eaf3] bg-white/90 text-[#172b4d] shadow-[0_3px_18px_rgba(30,64,110,0.045)] backdrop-blur-2xl">

        <div className="flex h-[72px] items-center justify-between px-4 sm:px-6 md:px-8">

          {/* =====================================================
              LEFT
          ===================================================== */}

          <div className="flex items-center gap-3">

            {/* Mobile Menu */}

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl p-2 text-[#52647d] transition hover:bg-blue-50 hover:text-blue-600 md:hidden"
              aria-label="Open menu"
            >
              <PanelLeft size={20} />
            </button>

            {/* Logo */}

            <Link
              to="/dashboard"
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl transition hover:scale-105"
              aria-label="Scholiqen Dashboard"
            >
              <img
                src={cog}
                alt="Class Of Genius"
                className="h-full w-full object-contain"
              />
            </Link>

            {/* Welcome */}

            <h1 className="text-base font-extrabold text-[#263b59] sm:text-lg">
              Welcome{" "}
              <span className="text-blue-600">
                {username.split(" ")[0]}
              </span>
            </h1>

          </div>

          {/* =====================================================
              CENTER NAVIGATION
          ===================================================== */}

          <div className="hidden items-center gap-8 text-sm md:flex">

            {/* Dashboard */}

            <Link
              to="/dashboard"
              className="flex items-center gap-2 font-semibold text-[#52647d] transition hover:text-blue-600"
            >
              <LayoutDashboard size={18} />
              Dashboard
            </Link>

            {/* Insight */}

            <div className="relative">

              <button
                type="button"
                onClick={handleInsight}
                onMouseEnter={() => setShowInsight(true)}
                className={`flex items-center gap-2 rounded-xl px-3 py-2 font-semibold transition ${
                  showInsight
                    ? "bg-amber-50 text-amber-600"
                    : "text-[#52647d] hover:bg-amber-50 hover:text-amber-600"
                }`}
              >
                <Lightbulb size={18} />
                Insight
              </button>

              {/* Insight Popup */}

              {showInsight && (
                <div
                  onMouseLeave={() => setShowInsight(false)}
                  className="absolute left-1/2 top-full z-50 mt-3 -translate-x-1/2"
                >
                  <div className="relative min-w-[165px] overflow-hidden rounded-2xl border border-[#f3e6bf] bg-white px-5 py-4 text-center shadow-[0_15px_45px_rgba(30,50,80,0.13)]">

                    <div className="absolute -right-8 -top-8 h-20 w-20 rounded-full bg-amber-200/40 blur-2xl" />

                    <div className="relative">

                      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl border border-amber-100 bg-amber-50">
                        <Lightbulb
                          size={19}
                          className="text-amber-500"
                        />
                      </div>

                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#94a3b8]">
                        Today's Insight
                      </p>

                      <p className="mt-1 text-xl font-black tracking-tight text-[#203653]">
                        {currentInsight}
                      </p>

                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* FAQ */}

            <button
              type="button"
              onClick={scrollToFAQ}
              className="flex items-center gap-2 font-semibold text-[#52647d] transition hover:text-blue-600"
            >
              <HelpCircle size={18} />
              FAQs
            </button>

          </div>

          {/* =====================================================
              RIGHT
          ===================================================== */}

          <div className="flex items-center gap-3 sm:gap-4">

            {/* Reminder */}

            <div className="relative">

              <button
                type="button"
                onClick={() =>
                  setShowReminderMenu((previous) => !previous)
                }
                className="relative rounded-xl p-2 text-[#64748b] transition hover:bg-blue-50 hover:text-blue-600"
                aria-label="Study reminders"
              >
                <Bell size={20} />

                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-blue-500 ring-2 ring-white" />
              </button>

              {showReminderMenu && (
                <div className="absolute right-0 z-50 mt-3 w-[min(280px,calc(100vw-2rem))] rounded-2xl border border-[#e1e8f2] bg-white p-4 shadow-[0_18px_50px_rgba(30,50,80,0.13)]">

                  <div className="mb-4">
                    <p className="text-sm font-extrabold text-[#203653]">
                      Study Reminder
                    </p>

                    <p className="mt-1 text-xs text-[#8291a8]">
                      Stay consistent with your learning.
                    </p>
                  </div>

                  <div className="space-y-3">

                    <div className="flex items-center gap-2 rounded-xl bg-blue-50/80 p-3">
                      <span className="text-lg">📚</span>
                      <p className="text-sm font-medium text-[#52647d]">
                        Study your lesson
                      </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-xl bg-indigo-50/80 p-3">
                      <span className="text-lg">🧠</span>
                      <p className="text-sm font-medium text-[#52647d]">
                        CBT practice ready
                      </p>
                    </div>

                  </div>

                  <div className="mt-4">

                    <label className="mb-2 block text-xs font-bold text-[#718096]">
                      Reminder time
                    </label>

                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(event) =>
                        setReminderTime(event.target.value)
                      }
                      className="w-full rounded-xl border border-[#e1e8f2] bg-[#f8faff] p-3 text-sm font-semibold text-[#263b59] outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
                    />

                  </div>

                </div>
              )}

            </div>

            {/* Profile Image */}

            <div className="relative">

              <button
                type="button"
                onClick={() =>
                  setShowProfileMenu((previous) => !previous)
                }
                className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-blue-50 font-bold text-blue-700 shadow-[0_2px_10px_rgba(30,64,110,0.12)] ring-1 ring-[#e1e8f2] transition hover:ring-2 hover:ring-blue-400/40"
                aria-label="Open profile menu"
              >

                {profileImage ? (
                  <img
                    src={profileImage}
                    alt={username}
                    className="block h-full w-full object-cover"
                  />
                ) : (
                  <span>{firstLetter}</span>
                )}

              </button>

              {/* Profile Dropdown */}

              {showProfileMenu && (
                <div className="absolute right-0 z-50 mt-3">
                  <ProfileDropdown
                    onClose={() => setShowProfileMenu(false)}
                    onLogout={handleLogout}
                    onOpenProfile={() => navigate("/profile")}
                  />
                </div>
              )}

            </div>

          </div>

        </div>
      </header>

      {/* =========================================================
          MOBILE SIDEBAR OVERLAY
      ========================================================= */}

      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[999] bg-[#172b4d]/25 backdrop-blur-sm md:hidden"
        />
      )}

      {/* =========================================================
          MOBILE SIDEBAR
      ========================================================= */}

      <aside
        className={`fixed left-0 top-0 z-[1000] h-full w-72 border-r border-[#e1e8f2] bg-white shadow-[10px_0_45px_rgba(30,50,80,0.10)] transition-transform duration-300 ease-in-out md:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >

        <div className="p-6">

          {/* Mobile Sidebar Header */}

          <div className="mb-8 flex items-center justify-between">

            <div className="flex items-center gap-2">

              <Link
                to="/dashboard"
                onClick={() => setSidebarOpen(false)}
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl"
              >
                <img
                  src={cog}
                  alt="Class Of Genius"
                  className="h-full w-full object-contain"
                />
              </Link>

              <span className="font-black text-[#203653]">
                Scholiqen
              </span>

            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-xl p-2 text-[#718096] transition hover:bg-slate-100 hover:text-[#172b4d]"
              aria-label="Close menu"
            >
              <X size={22} />
            </button>

          </div>

          {/* Mobile Navigation */}

          <nav className="flex flex-col gap-2">

            <Link
              to="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-3 font-semibold text-[#52647d] transition hover:bg-blue-50 hover:text-blue-600"
            >
              <LayoutDashboard size={20} />
              Dashboard
            </Link>

            <button
              type="button"
              onClick={() => {
                handleInsight();
                setSidebarOpen(false);
              }}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-left font-semibold text-[#52647d] transition hover:bg-amber-50 hover:text-amber-600"
            >
              <Lightbulb size={20} />
              Insight
            </button>

            <button
              type="button"
              onClick={() => {
                scrollToFAQ();
                setSidebarOpen(false);
              }}
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-left font-semibold text-[#52647d] transition hover:bg-blue-50 hover:text-blue-600"
            >
              <HelpCircle size={20} />
              FAQs
            </button>

          </nav>

          {/* Mobile Insight */}

          {showInsight && (
            <div className="mt-8 rounded-2xl border border-amber-100 bg-amber-50/70 p-5 text-center">

              <Lightbulb
                size={22}
                className="mx-auto text-amber-500"
              />

              <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#94a3b8]">
                Today's Insight
              </p>

              <p className="mt-1 text-2xl font-black text-[#203653]">
                {currentInsight}
              </p>

              <div className="mt-3 flex items-center justify-center gap-1 text-xs font-medium text-[#8291a8]">
                Keep going
                <ArrowRight size={12} />
              </div>

            </div>
          )}

        </div>
      </aside>
    </>
  );
};

export default DashboardHeader;
