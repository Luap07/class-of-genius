
import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import TutorSidebar from "./TutorSidebar";
import TutorTopbar from "./TutorTopbar";

const ACADEMY_USER_KEY = "scholiqen_academy_user";
const ACADEMY_TOKEN_KEY = "scholiqen_academy_token";

const TutorLayout = ({ children, title }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);

  // ============================================================
  // CHECK TUTOR SESSION
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const checkTutorSession = () => {
      try {
        const storedUser = localStorage.getItem(
          ACADEMY_USER_KEY
        );

        const storedToken = localStorage.getItem(
          ACADEMY_TOKEN_KEY
        );

        if (!storedUser || !storedToken) {
          navigate("/academy/login", { replace: true });
          return;
        }

        const parsedUser = JSON.parse(storedUser);

        const userType = String(
          parsedUser?.userType ||
          parsedUser?.user_type ||
          ""
        ).trim().toLowerCase();

        const reference =
          parsedUser?.reference ||
          parsedUser?.referenceId ||
          parsedUser?.reference_id ||
          parsedUser?.tutorReference ||
          parsedUser?.tutor_reference;

        if (userType !== "tutor" || !reference) {
          localStorage.removeItem(ACADEMY_USER_KEY);
          localStorage.removeItem(ACADEMY_TOKEN_KEY);

          navigate("/academy/login", { replace: true });
          return;
        }

        if (mounted) {
          setTutor(parsedUser);
        }
      } catch (error) {
        console.error("Tutor session error:", error);

        localStorage.removeItem(ACADEMY_USER_KEY);
        localStorage.removeItem(ACADEMY_TOKEN_KEY);

        if (mounted) {
          navigate("/academy/login", { replace: true });
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    checkTutorSession();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  // ============================================================
  // PAGE TITLE
  // ============================================================

  const pageTitle = useMemo(() => {
    if (title) return title;

    const path = location.pathname;

    if (path === "/academy/tutor") return "Tutor Dashboard";
    if (path.includes("/task-submissions")) return "Task Submissions";
    if (path.includes("/tasks/create")) return "Create Task";
    if (path.includes("/tasks")) return "My Tasks";
    if (path.includes("/classes/details") || path.includes("/classes/")) {
      return "Class Details";
    }
    if (path.includes("/classes")) return "My Classes";
    if (path.includes("/lessons")) return "Lessons";
    if (path.includes("/materials")) return "Learning Materials";
    if (path.includes("/live")) return "Live Classroom";
    if (path.includes("/whiteboard")) return "Whiteboard";
    if (path.includes("/students")) return "Students";
    if (path.includes("/attendance")) return "Attendance";
    if (path.includes("/progress")) return "Student Progress";
    if (path.includes("/announcements")) return "Announcements";
    if (path.includes("/messages")) return "Messages";
    if (path.includes("/profile")) return "My Profile";
    if (path.includes("/settings")) return "Settings";
    if (path.includes("/teaching-studio/slides")) return "Slides Studio";
    if (path.includes("/teaching-studio")) return "Teaching Studio";
    if (path.includes("/calendar")) return "Tutor Calendar";

    return "Tutor Portal";
  }, [location.pathname, title]);

  // ============================================================
  // SIDEBAR CONTROLS
  // ============================================================

  const toggleSidebar = () => {
    setSidebarOpen(previous => !previous);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (loading) {
    return (
      <div className="
        flex min-h-screen items-center justify-center
        bg-[#f1f5fb] text-slate-900
      ">
        <div className="text-center">
          <div className="
            relative mx-auto flex h-14 w-14
            items-center justify-center rounded-2xl
            border border-blue-100 bg-white shadow-lg
          ">
            <div className="
              h-6 w-6 animate-spin rounded-full
              border-[3px] border-slate-200
              border-t-blue-600
            " />
          </div>

          <p className="
            mt-4 text-xs font-bold tracking-wide
            text-slate-500
          ">
            Loading Tutor Portal...
          </p>
        </div>
      </div>
    );
  }

  if (!tutor) return null;

  // ============================================================
  // MAIN LAYOUT
  // ============================================================

  return (
    <div className="
      relative min-h-screen w-full
      overflow-x-hidden
      bg-[#f1f5fb]
      text-slate-900
    ">

      {/* BACKGROUND LIGHTING */}

      <div className="
        pointer-events-none fixed inset-0
        z-0 overflow-hidden
      ">
        <div className="
          absolute -left-40 -top-40
          h-[520px] w-[520px]
          rounded-full bg-blue-200/25
          blur-[110px]
        " />

        <div className="
          absolute -right-40 top-[20%]
          h-[460px] w-[460px]
          rounded-full bg-indigo-100/35
          blur-[120px]
        " />

        <div className="
          absolute bottom-[-180px] left-[35%]
          h-[420px] w-[420px]
          rounded-full bg-sky-100/40
          blur-[110px]
        " />
      </div>

      {/* SIDEBAR */}

      <TutorSidebar
        open={sidebarOpen}
        onToggle={toggleSidebar}
        onClose={closeSidebar}
        activePath={location.pathname}
        tutor={tutor}
      />

      {/* MAIN CONTENT */}

      <div
        className={`
          relative z-10 min-h-screen w-full min-w-0
          transition-[padding] duration-300 ease-in-out
          ${sidebarOpen ? "lg:pl-[270px]" : "lg:pl-0"}
        `}
      >

        {/* TOPBAR */}

        <TutorTopbar
          onMenuClick={toggleSidebar}
          tutor={tutor}
          title={pageTitle}
        />

        {/* WORKSPACE */}

        <main className="
          relative min-h-[calc(100vh-76px)]
          w-full min-w-0
          bg-transparent
          px-3 py-5
          sm:px-5
          lg:px-7 lg:py-7
          xl:px-9
        ">

          <div className="
            relative mx-auto w-full
            min-w-0 max-w-[1600px]
          ">
            {children}
          </div>

        </main>
      </div>
    </div>
  );
};

export default TutorLayout;
