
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

const ACADEMY_USER_KEY =
  "scholiqen_academy_user";

const ACADEMY_TOKEN_KEY =
  "scholiqen_academy_token";

const TutorLayout = ({
  children,
  title,
}) => {
  const location = useLocation();
  const navigate = useNavigate();

  // ============================================================
  // SHARED SIDEBAR STATE
  // ============================================================

  const [sidebarOpen, setSidebarOpen] =
    useState(true);

  const [tutor, setTutor] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  // ============================================================
  // CHECK TUTOR SESSION
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const checkTutorSession = () => {
      try {
        const storedUser =
          localStorage.getItem(
            ACADEMY_USER_KEY
          );

        const storedToken =
          localStorage.getItem(
            ACADEMY_TOKEN_KEY
          );

        if (!storedUser || !storedToken) {
          navigate(
            "/academy/login",
            { replace: true }
          );

          return;
        }

        const parsedUser =
          JSON.parse(storedUser);

        const userType = String(
          parsedUser?.userType ||
          parsedUser?.user_type ||
          ""
        )
          .trim()
          .toLowerCase();

        const reference =
          parsedUser?.reference ||
          parsedUser?.referenceId ||
          parsedUser?.reference_id ||
          parsedUser?.tutorReference ||
          parsedUser?.tutor_reference;

        if (
          userType !== "tutor" ||
          !reference
        ) {
          localStorage.removeItem(
            ACADEMY_USER_KEY
          );

          localStorage.removeItem(
            ACADEMY_TOKEN_KEY
          );

          navigate(
            "/academy/login",
            { replace: true }
          );

          return;
        }

        if (mounted) {
          setTutor(parsedUser);
        }
      } catch (error) {
        console.error(
          "Tutor session error:",
          error
        );

        localStorage.removeItem(
          ACADEMY_USER_KEY
        );

        localStorage.removeItem(
          ACADEMY_TOKEN_KEY
        );

        if (mounted) {
          navigate(
            "/academy/login",
            { replace: true }
          );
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
    if (title) {
      return title;
    }

    const path =
      location.pathname;

    if (
      path === "/academy/tutor"
    ) {
      return "Tutor Dashboard";
    }

    if (
      path.includes("/task-submissions")
    ) {
      return "Task Submissions";
    }

    if (
      path.includes("/tasks/create")
    ) {
      return "Create Task";
    }

    if (
      path.includes("/tasks")
    ) {
      return "My Tasks";
    }

    if (
      path.includes("/classes/details") ||
      path.includes("/classes/")
    ) {
      return "Class Details";
    }

    if (
      path.includes("/classes")
    ) {
      return "My Classes";
    }

    if (
      path.includes("/lessons")
    ) {
      return "Lessons";
    }

    if (
      path.includes("/materials")
    ) {
      return "Learning Materials";
    }

    if (
      path.includes("/live")
    ) {
      return "Live Classroom";
    }

    if (
      path.includes("/whiteboard")
    ) {
      return "Whiteboard";
    }

    if (
      path.includes("/students")
    ) {
      return "Students";
    }

    if (
      path.includes("/attendance")
    ) {
      return "Attendance";
    }

    if (
      path.includes("/progress")
    ) {
      return "Student Progress";
    }

    if (
      path.includes("/announcements")
    ) {
      return "Announcements";
    }

    if (
      path.includes("/messages")
    ) {
      return "Messages";
    }

    if (
      path.includes("/profile")
    ) {
      return "My Profile";
    }

    if (
      path.includes("/settings")
    ) {
      return "Settings";
    }

    if (
      path.includes("/teaching-studio/slides")
    ) {
      return "Slides Studio";
    }

    if (
      path.includes("/teaching-studio")
    ) {
      return "Teaching Studio";
    }

    return "Tutor Portal";
  }, [
    location.pathname,
    title,
  ]);

  // ============================================================
  // SIDEBAR CONTROLS
  // ============================================================

  const toggleSidebar = () => {
    setSidebarOpen((previous) => !previous);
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
        flex min-h-screen
        items-center justify-center
        bg-[#edf2f7]
        text-slate-900
      ">
        <div className="text-center">

          <div className="
            relative mx-auto
            h-12 w-12
          ">
            <div className="
              absolute inset-0
              animate-ping rounded-full
              bg-blue-500/10
            " />

            <div className="
              relative flex h-12 w-12
              items-center justify-center
              rounded-2xl
              border border-blue-200
              bg-white shadow-sm
            ">
              <div className="
                h-5 w-5 animate-spin
                rounded-full border-2
                border-slate-200
                border-t-blue-600
              " />
            </div>
          </div>

          <p className="
            mt-4 text-xs font-bold
            text-slate-500
          ">
            Loading Tutor Portal...
          </p>
        </div>
      </div>
    );
  }

  if (!tutor) {
    return null;
  }

  // ============================================================
  // MAIN LAYOUT
  // ============================================================

  return (
    <div className="
      relative min-h-screen
      w-full overflow-x-hidden
      bg-[#edf2f7]
      text-slate-900
    ">

      {/* ======================================================
          SIDEBAR
          Shared state controls the sidebar and page width.
      ====================================================== */}

      <TutorSidebar
        open={sidebarOpen}
        onToggle={toggleSidebar}
        onClose={closeSidebar}
        activePath={location.pathname}
        tutor={tutor}
      />

      {/* ======================================================
          MAIN CONTENT AREA
      ====================================================== */}

      <div
        className={`
          relative
          min-h-screen
          w-full
          min-w-0
          bg-[#edf2f7]
          transition-[padding]
          duration-300
          ease-in-out
          ${
            sidebarOpen
              ? "lg:pl-[270px]"
              : "lg:pl-0"
          }
        `}
      >

        {/* TOPBAR */}

        <TutorTopbar
          onMenuClick={toggleSidebar}
          tutor={tutor}
          title={pageTitle}
        />

        {/* PAGE CONTENT */}

        <main className="
          relative min-h-[calc(100vh-76px)]
          w-full min-w-0
          bg-[#edf2f7]
          px-3 py-5
          sm:px-5
          lg:px-7 lg:py-7
        ">

          <div className="
            w-full min-w-0
            max-w-none
          ">
            {children}
          </div>

        </main>
      </div>
    </div>
  );
};

export default TutorLayout;
