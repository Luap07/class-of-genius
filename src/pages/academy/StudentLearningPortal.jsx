
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  Award,
  Bell,
  BookOpen,
  BookText,
  Brain,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Target,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

/* =========================================================
   STORAGE
========================================================= */

const STUDENT_STORAGE_KEYS = [
  "scholiqen_academy_user",
  "scholiqen_student",
  "academyStudent",
  "student",
  "scholiqen_user",
  "scholiqen_current_user",
];

const TOKEN_STORAGE_KEYS = [
  "scholiqen_academy_token",
  "academyToken",
  "scholiqen_student_token",
  "studentToken",
];

/* =========================================================
   HELPERS
========================================================= */

const safeParse = (value) => {
  if (!value) return null;
  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const cleanValue = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const getFirstValue = (...values) => {
  for (const value of values) {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim()
    ) {
      return value;
    }
  }

  return "";
};

/* =========================================================
   STUDENT PROFILE IMAGE
========================================================= */

const getStudentProfileImage = (student) =>
  cleanValue(
    getFirstValue(
      student?.profileImage,
      student?.profile_image,
      student?.avatar,
      student?.avatarUrl,
      student?.avatar_url,
      student?.photo,
      student?.photoUrl,
      student?.photo_url,
      student?.image,
      student?.imageUrl,
      student?.image_url
    )
  );

/* =========================================================
   STORED STUDENT
========================================================= */

const getStoredStudent = () => {
  if (typeof window === "undefined") return null;

  for (const key of STUDENT_STORAGE_KEYS) {
    try {
      const stored = window.localStorage.getItem(key);

      if (!stored) continue;

      const parsed = safeParse(stored);

      if (parsed && typeof parsed === "object") {
        return parsed.student || parsed.user || parsed;
      }
    } catch (error) {
      console.warn("Unable to read student storage:", error);
    }
  }

  return null;
};

/* =========================================================
   STORED TOKEN
========================================================= */

const getStoredToken = () => {
  if (typeof window === "undefined") return "";

  for (const key of TOKEN_STORAGE_KEYS) {
    const token = window.localStorage.getItem(key);

    if (token) return token;
  }

  return "";
};

/* =========================================================
   STUDENT DETAILS
========================================================= */

const getStudentName = (student) => {
  if (!student) return "Student";

  const directName = getFirstValue(
    student.fullName,
    student.full_name,
    student.name,
    student.studentName,
    student.student_name
  );

  if (directName) return cleanValue(directName);

  const firstName = cleanValue(
    getFirstValue(
      student.firstName,
      student.first_name,
      student.firstname
    )
  );

  const lastName = cleanValue(
    getFirstValue(
      student.lastName,
      student.last_name,
      student.lastname
    )
  );

  return `${firstName} ${lastName}`.trim() || "Student";
};

const getFirstName = (student) =>
  getStudentName(student).split(/\s+/)[0] || "Student";

const getInitials = (student) => {
  const parts = getStudentName(student)
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) return "S";

  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }

  return `${parts[0].charAt(0)}${
    parts[parts.length - 1].charAt(0)
  }`.toUpperCase();
};

const getStudentClass = (student) =>
  cleanValue(
    getFirstValue(
      student?.className,
      student?.class_name,
      student?.currentClass,
      student?.current_class,
      student?.studentClass,
      student?.student_class,
      student?.schoolClass,
      student?.school_class,
      student?.grade,
      student?.classLevel,
      student?.class_level,
      student?.level,
      student?.class
    )
  );

const getSchoolLevel = (student) =>
  cleanValue(
    getFirstValue(
      student?.schoolLevel,
      student?.school_level,
      student?.educationLevel,
      student?.education_level,
      student?.programmeLevel,
      student?.programme_level
    )
  );

const getStudentId = (student) =>
  cleanValue(
    getFirstValue(
      student?.studentId,
      student?.student_id,
      student?.enrollmentId,
      student?.enrollment_id,
      student?.id,
      student?.reference
    )
  );

/* =========================================================
   NAVIGATION
========================================================= */

const NAVIGATION = [
  {
    label: "Overview",
    path: "/academy/student",
    icon: LayoutDashboard,
  },
  {
    label: "Subjects",
    path: "/academy/student/subjects",
    icon: BookOpen,
  },
  {
    label: "Lessons",
    path: "/academy/student/lessons",
    icon: BookText,
  },
  {
    label: "Materials",
    path: "/academy/student/textbooks",
    icon: GraduationCap,
  },
  {
    label: "Tasks",
    path: "/academy/student/tasks",
    icon: Target,
  },
  {
    label: "Assignments",
    path: "/academy/student/assignments",
    icon: ClipboardCheck,
  },
  {
    label: "CBT Practice",
    path: "/academy/student/cbt",
    icon: Brain,
  },
  {
    label: "Live Classes",
    path: "/academy/student/live",
    icon: Users,
  },
  {
    label: "Messages",
    path: "/academy/student/messages",
    icon: MessageCircle,
  },
  {
    label: "Progress",
    path: "/academy/student/progress",
    icon: Zap,
  },
  {
    label: "Achievements",
    path: "/academy/student/achievements",
    icon: Award,
  },
  {
    label: "Profile",
    path: "/academy/student/profile",
    icon: User,
  },
];

/* =========================================================
   COMPONENT
========================================================= */

export default function StudentLearningPortal() {
  const navigate = useNavigate();
  const location = useLocation();

  const [student, setStudent] = useState(() =>
    getStoredStudent()
  );

  const [sidebarCollapsed, setSidebarCollapsed] =
    useState(false);

  const [mobileSidebarOpen, setMobileSidebarOpen] =
    useState(false);

  const [notifications] = useState([]);

  const [loadingStudent, setLoadingStudent] =
    useState(false);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth >= 1024
      : false
  );

  /* =======================================================
     RESPONSIVE LAYOUT
  ======================================================= */

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");

    const handleResize = (event) => {
      setIsDesktop(event.matches);
    };

    setIsDesktop(mediaQuery.matches);

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  /* =======================================================
     LOAD STUDENT
  ======================================================= */

  const loadStudent = useCallback(async () => {
    const storedStudent = getStoredStudent();

    if (storedStudent) {
      setStudent(storedStudent);
    }

    const token = getStoredToken();

    if (!token) return;

    try {
      setLoadingStudent(true);

      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const studentId = getStudentId(storedStudent);

      const email = cleanValue(
        getFirstValue(
          storedStudent?.email,
          storedStudent?.studentEmail,
          storedStudent?.student_email
        )
      );

      const params = new URLSearchParams();

      if (studentId) params.set("studentId", studentId);
      if (email) params.set("email", email);

      const response = await fetch(
        `${API_URL}/api/academy/student/profile${
          params.toString() ? `?${params.toString()}` : ""
        }`,
        {
          method: "GET",
          headers,
        }
      );

      if (!response.ok) return;

      const payload = await response.json();

      const remoteStudent =
        payload?.student ||
        payload?.data?.student ||
        payload?.data ||
        null;

      if (
        remoteStudent &&
        typeof remoteStudent === "object"
      ) {
        setStudent((current) => {
          const currentImage =
            getStudentProfileImage(current);

          const remoteImage =
            getStudentProfileImage(remoteStudent);

          const mergedStudent = {
            ...(current || {}),
            ...remoteStudent,
          };

          // Preserve the locally uploaded photo when
          // the API response does not contain a photo.
          if (currentImage && !remoteImage) {
            mergedStudent.profileImage = currentImage;
            mergedStudent.profile_image = currentImage;
            mergedStudent.avatar = currentImage;
          }

          return mergedStudent;
        });
      }
    } catch (error) {
      console.warn(
        "STUDENT PORTAL PROFILE LOAD:",
        error
      );
    } finally {
      setLoadingStudent(false);
    }
  }, []);

  /* =======================================================
     EFFECTS
  ======================================================= */

  useEffect(() => {
    loadStudent();
  }, [loadStudent]);

  /* =======================================================
     LISTEN FOR PROFILE PHOTO UPDATES
  ======================================================= */

  useEffect(() => {
    const handleStudentProfileUpdate = (event) => {
      const updatedStudent = event.detail;

      if (
        !updatedStudent ||
        typeof updatedStudent !== "object"
      ) {
        return;
      }

      setStudent((current) => ({
        ...(current || {}),
        ...updatedStudent,
      }));
    };

    window.addEventListener(
      "student-profile-updated",
      handleStudentProfileUpdate
    );

    return () => {
      window.removeEventListener(
        "student-profile-updated",
        handleStudentProfileUpdate
      );
    };
  }, []);

  /* =======================================================
     SYNC PROFILE FROM OTHER TABS
  ======================================================= */

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (
        event.key &&
        STUDENT_STORAGE_KEYS.includes(event.key)
      ) {
        const updatedStudent = getStoredStudent();

        if (updatedStudent) {
          setStudent(updatedStudent);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange
      );
    };
  }, []);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileSidebarOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, []);

  /* =======================================================
     MEMO VALUES
  ======================================================= */

  const studentName = useMemo(
    () => getStudentName(student),
    [student]
  );

  const firstName = useMemo(
    () => getFirstName(student),
    [student]
  );

  const initials = useMemo(
    () => getInitials(student),
    [student]
  );

  const studentProfileImage = useMemo(
    () => getStudentProfileImage(student),
    [student]
  );

  const studentClass = useMemo(
    () => getStudentClass(student),
    [student]
  );

  const schoolLevel = useMemo(
    () => getSchoolLevel(student),
    [student]
  );

  const studentReference = useMemo(
    () => getStudentId(student),
    [student]
  );

  /* =======================================================
     PAGE TITLE
  ======================================================= */

  const pageTitle = useMemo(() => {
    if (
      location.pathname === "/academy/student" ||
      location.pathname === "/academy/student/"
    ) {
      return "Student Dashboard";
    }

    const matched = NAVIGATION.find(
      (item) =>
        location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`)
    );

    return matched?.label || "Student Portal";
  }, [location.pathname]);

  /* =======================================================
     ACTIONS
  ======================================================= */

  const handleLogout = useCallback(() => {
    if (typeof window !== "undefined") {
      [
        ...STUDENT_STORAGE_KEYS,
        ...TOKEN_STORAGE_KEYS,
      ].forEach((key) => {
        window.localStorage.removeItem(key);
      });
    }

    setStudent(null);

    navigate("/academy/student-enrollment-login", {
      replace: true,
    });
  }, [navigate]);

  const handleHome = useCallback(() => {
    navigate("/academy");
  }, [navigate]);

  const handleProfile = useCallback(() => {
    navigate("/academy/student/profile");
  }, [navigate]);

  const handleSearch = useCallback(() => {
    navigate("/academy/student/subjects");
  }, [navigate]);

  /* =======================================================
     SIDEBAR WIDTH
  ======================================================= */

  const sidebarWidth = sidebarCollapsed ? 82 : 270;

  /* =======================================================
     PROFILE AVATAR
  ======================================================= */

  const StudentAvatar = ({
    size = "sidebar",
  }) => {
    const isTopbar = size === "topbar";

    return (
      <div
        className={[
          "flex shrink-0 items-center justify-center overflow-hidden border border-[#C8DCF6] bg-[#DCEAFE] font-extrabold text-[#173B67] ring-1 ring-[#C8DCF6]",
          isTopbar
            ? "h-8 w-8 rounded-lg text-xs"
            : "h-10 w-10 rounded-xl text-sm",
        ].join(" ")}
      >
        {studentProfileImage ? (
          <img
            src={studentProfileImage}
            alt={`${studentName} profile`}
            className="h-full w-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = "none";
              event.currentTarget.parentElement.textContent =
                initials;
            }}
          />
        ) : (
          initials
        )}
      </div>
    );
  };

  /* =======================================================
     SIDEBAR CONTENT
  ======================================================= */

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex h-full flex-col bg-white">

      {/* BRAND */}

      <div className="flex h-[78px] shrink-0 items-center border-b border-[#E7EEF7] px-5">
        <button
          type="button"
          onClick={handleHome}
          className="group flex min-w-0 items-center gap-3"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DCE9F8] bg-[#EDF5FF]">
            <img
              src="/src/assets/cog.png"
              alt="Scholiqen"
              className="h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />

            <GraduationCap
              size={21}
              className="absolute text-[#173B67]"
            />
          </div>

          {!sidebarCollapsed || mobile ? (
            <div className="min-w-0 text-left">
              <div className="truncate text-[15px] font-extrabold tracking-wide text-[#142D4E]">
                SCHOLIQEN
              </div>

              <div className="truncate text-[10px] font-bold uppercase tracking-[0.22em] text-[#4779B5]">
                Academy
              </div>
            </div>
          ) : null}
        </button>

        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-[#EDF4FC] hover:text-[#142D4E]"
          >
            <X size={19} />
          </button>
        ) : null}
      </div>

      {/* STUDENT PROFILE */}

      <div
        className={[
          "border-b border-[#E7EEF7] p-4",
          sidebarCollapsed && !mobile
            ? "flex justify-center"
            : "",
        ].join(" ")}
      >
        <button
          type="button"
          onClick={handleProfile}
          className={[
            "group flex w-full items-center rounded-xl border border-[#E5EDF7] bg-[#F3F7FD] p-2.5 transition duration-200 hover:border-[#B9D0ED] hover:bg-[#EAF2FC]",
            sidebarCollapsed && !mobile ? "w-auto" : "",
          ].join(" ")}
        >
          <StudentAvatar size="sidebar" />

          {!sidebarCollapsed || mobile ? (
            <div className="ml-3 min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-bold text-[#183453]">
                {studentName}
              </p>

              <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                {studentClass || "Student"}
              </p>
            </div>
          ) : null}
        </button>
      </div>

      {/* NAVIGATION */}

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
        <div className="mb-3 px-2">
          {!sidebarCollapsed || mobile ? (
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#8A9BB0]">
              Learning workspace
            </p>
          ) : (
            <div className="mx-auto h-px w-7 bg-[#DCE6F2]" />
          )}
        </div>

        <div className="space-y-1.5">
          {NAVIGATION.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/academy/student"}
                title={
                  sidebarCollapsed && !mobile
                    ? item.label
                    : undefined
                }
                className={({ isActive }) =>
                  [
                    "group relative flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200",
                    sidebarCollapsed && !mobile
                      ? "justify-center"
                      : "gap-3",
                    isActive
                      ? "bg-[#17385F] text-white shadow-[0_5px_14px_rgba(23,56,95,0.20)]"
                      : "text-[#60738B] hover:bg-[#EDF4FC] hover:text-[#17385F]",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <>
                        <span className="absolute -left-[1px] top-1/2 h-7 w-[4px] -translate-y-1/2 rounded-r-full bg-[#59B9E8]" />

                        <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
                      </>
                    ) : null}

                    <Icon
                      size={18}
                      strokeWidth={isActive ? 2.3 : 1.9}
                      className={[
                        "relative z-10 shrink-0 transition-colors",
                        isActive
                          ? "text-[#8DD8FF]"
                          : "text-[#91A2B7] group-hover:text-[#315B89]",
                      ].join(" ")}
                    />

                    {!sidebarCollapsed || mobile ? (
                      <span className="relative z-10 truncate">
                        {item.label}
                      </span>
                    ) : null}

                    {isActive && (!sidebarCollapsed || mobile) ? (
                      <span className="relative z-10 ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#8DD8FF] shadow-[0_0_8px_rgba(141,216,255,0.7)]" />
                    ) : null}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>

      {/* SIDEBAR FOOTER */}

      <div className="shrink-0 border-t border-[#E7EEF7] p-3">
        <button
          type="button"
          onClick={handleLogout}
          title={
            sidebarCollapsed && !mobile
              ? "Logout"
              : undefined
          }
          className={[
            "flex w-full items-center rounded-xl px-3 py-2.5 text-[13px] font-semibold text-[#7B8798] transition hover:bg-red-50 hover:text-red-600",
            sidebarCollapsed && !mobile
              ? "justify-center"
              : "gap-3",
          ].join(" ")}
        >
          <LogOut size={18} />

          {!sidebarCollapsed || mobile ? (
            <span>Logout</span>
          ) : null}
        </button>

        {!sidebarCollapsed || mobile ? (
          <div className="mt-3 rounded-xl border border-[#E6EDF6] bg-[#F6F9FD] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E4EFFD] text-[#315F94]">
                <GraduationCap size={15} />
              </div>

              <div className="min-w-0">
                <p className="truncate text-[10px] font-bold text-[#294767]">
                  Scholiqen Academy
                </p>

                <p className="truncate text-[9px] text-slate-400">
                  Your learning workspace
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );

  /* =======================================================
     RETURN
  ======================================================= */

  return (
    <div
      className="min-h-screen text-[#172D49]"
      style={{
        backgroundColor: "#EEF4FB",
        backgroundImage:
          "radial-gradient(circle at 85% 8%, rgba(205,226,250,0.38), transparent 28%), radial-gradient(circle at 8% 85%, rgba(216,233,251,0.30), transparent 30%)",
      }}
    >

      {/* DESKTOP SIDEBAR */}

      <aside
        className="fixed inset-y-0 left-0 z-40 hidden border-r border-[#DDE7F2] bg-white lg:block"
        style={{
          width: sidebarWidth,
          transition: "width 220ms ease",
        }}
      >
        <SidebarContent />
      </aside>

      {/* MOBILE SIDEBAR */}

      <AnimatePresence>
        {mobileSidebarOpen ? (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 z-50 bg-[#10243E]/45 backdrop-blur-[3px] lg:hidden"
            />

            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 30,
              }}
              className="fixed inset-y-0 left-0 z-[60] w-[285px] border-r border-[#DDE7F2] bg-white shadow-2xl lg:hidden"
            >
              <SidebarContent mobile />
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      {/* MAIN AREA */}

      <div
        className="flex min-h-screen flex-col"
        style={{
          marginLeft: isDesktop ? sidebarWidth : 0,
          transition: "margin-left 220ms ease",
        }}
      >

        {/* TOPBAR */}

        <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center border-b border-[#DDE7F2] bg-white/95 px-4 shadow-[0_3px_14px_rgba(28,55,87,0.035)] backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">

            {/* MOBILE MENU */}

            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE6F1] bg-white text-[#526B87] transition hover:border-[#B9CDE5] hover:bg-[#F1F6FC] hover:text-[#17385F] lg:hidden"
            >
              <Menu size={20} />
            </button>

            {/* DESKTOP COLLAPSE */}

            <button
              type="button"
              onClick={() =>
                setSidebarCollapsed((current) => !current)
              }
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DCE6F1] bg-white text-[#526B87] transition hover:border-[#B9CDE5] hover:bg-[#F1F6FC] hover:text-[#17385F] lg:flex"
              title={
                sidebarCollapsed
                  ? "Expand sidebar"
                  : "Collapse sidebar"
              }
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={19} />
              ) : (
                <PanelLeftClose size={19} />
              )}
            </button>

            {/* PAGE TITLE */}

            <div className="min-w-0">
              <div className="mb-0.5 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3985C5]" />

                <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.17em] text-[#6482A4]">
                  Scholiqen Academy
                </p>
              </div>

              <h1 className="truncate text-[15px] font-extrabold tracking-tight text-[#183453] sm:text-[17px]">
                {pageTitle}
              </h1>
            </div>
          </div>

          {/* TOPBAR ACTIONS */}

          <div className="flex shrink-0 items-center gap-2">

            {/* SEARCH */}

            <button
              type="button"
              onClick={handleSearch}
              title="Go to subjects"
              className="hidden h-10 w-10 items-center justify-center rounded-xl border border-[#DCE6F1] bg-white text-[#71859D] transition hover:border-[#B9CDE5] hover:bg-[#F1F6FC] hover:text-[#17385F] sm:flex"
            >
              <Search size={18} />
            </button>

            {/* NOTIFICATIONS */}

            <button
              type="button"
              title="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE6F1] bg-white text-[#71859D] transition hover:border-[#B9CDE5] hover:bg-[#F1F6FC] hover:text-[#17385F]"
            >
              <Bell size={18} />

              {notifications.length > 0 ? (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-[#2586C8]" />
              ) : null}
            </button>

            {/* PROFILE */}

            <button
              type="button"
              onClick={handleProfile}
              className="ml-1 flex h-10 items-center gap-2 rounded-xl border border-[#DCE6F1] bg-white px-2 transition hover:border-[#B9CDE5] hover:bg-[#F4F8FD]"
            >
              <StudentAvatar size="topbar" />

              <span className="hidden max-w-[130px] truncate text-xs font-bold text-[#34516F] md:block">
                {studentName}
              </span>
            </button>
          </div>
        </header>

        {/* MAIN CONTENT */}

        <main className="flex flex-1 flex-col">
          <div className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-7">
            <Outlet
              context={{
                student,
                reloadStudent: loadStudent,
                studentName,
                firstName,
                studentClass,
                schoolLevel,
                studentReference,
              }}
            />
          </div>
        </main>

        {/* PROFILE LOADING */}

        {loadingStudent ? (
          <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#DCE6F1] bg-white/95 px-4 py-3 text-xs font-semibold text-[#526B87] shadow-[0_8px_30px_rgba(23,56,95,0.12)] backdrop-blur-xl">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#DCE6F1] border-t-[#24568C]" />
            Loading profile...
          </div>
        ) : null}
      </div>
    </div>
  );
}
