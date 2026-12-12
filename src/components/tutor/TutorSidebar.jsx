
import React, { useEffect, useState } from "react";

import {
  LayoutDashboard,
  ClipboardList,
  Presentation,
  Library,
  Video,
  Users,
  ClipboardCheck,
  MessageSquare,
  UserCircle,
  LogOut,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  CalendarDays,
  X,
  Sparkles,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  FileText,
  BookOpenText,
  NotebookPen,
  Gamepad2,
  Trophy,
  Link2,
  FileQuestion,
  FolderOpen,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";

import Cog from "../../assets/cog.png";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const API_BASE_URL = `${API_URL}/api/academy`;

const TOKEN_KEY = "scholiqen_academy_token";
const USER_KEY = "scholiqen_academy_user";

// ============================================================
// MENU ITEMS
// ============================================================

const menuItems = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/academy/tutor",
  },
  {
    id: "classes",
    label: "My Classes",
    icon: GraduationCap,
    children: [
      {
        label: "All Classes",
        path: "/academy/tutor/classes",
      },
      {
        label: "Class Details",
        path: "/academy/tutor/classes/details",
      },
      {
        label: "Students",
        path: "/academy/tutor/students",
      },
    ],
  },
  {
    id: "teaching-studio",
    label: "Teaching Studio",
    icon: Presentation,
    description: "Create and manage teaching content",
    children: [
      {
        label: "Studio Overview",
        path: "/academy/tutor/teaching-studio",
        icon: FolderOpen,
      },
      {
        label: "Slides",
        path: "/academy/tutor/teaching-studio/slides",
        icon: Presentation,
        count: 0,
      },
      {
        label: "PDFs",
        path: "/academy/tutor/teaching-studio/pdfs",
        icon: FileText,
        count: 0,
      },
      {
        label: "Study Notes",
        path: "/academy/tutor/teaching-studio/study-notes",
        icon: NotebookPen,
        count: 0,
      },
      {
        label: "Questions",
        path: "/academy/tutor/teaching-studio/questions",
        icon: FileQuestion,
        count: 0,
      },
      {
        label: "Games",
        path: "/academy/tutor/teaching-studio/games",
        icon: Gamepad2,
        count: 0,
      },
      {
        label: "Challenges",
        path: "/academy/tutor/teaching-studio/challenges",
        icon: Trophy,
        count: 0,
      },
      {
        label: "Assignments",
        path: "/academy/tutor/teaching-studio/assignments",
        icon: ClipboardCheck,
        count: 0,
      },
      {
        label: "Documents",
        path: "/academy/tutor/teaching-studio/documents",
        icon: BookOpenText,
        count: 0,
      },
      {
        label: "Links",
        path: "/academy/tutor/teaching-studio/links",
        icon: Link2,
        count: 0,
      },
    ],
  },
  {
    id: "tasks",
    label: "Tasks",
    icon: ClipboardList,
    children: [
      {
        label: "My Tasks",
        path: "/academy/tutor/tasks",
      },
      {
        label: "Create Task",
        path: "/academy/tutor/tasks/create",
      },
      {
        label: "Submissions",
        path: "/academy/tutor/task/submissions",
      },
    ],
  },
  {
    id: "assignments",
    label: "Assignments",
    icon: ClipboardCheck,
    children: [
      {
        label: "My Assignments",
        path: "/academy/tutor/assignments",
      },
      {
        label: "Create Assignment",
        path: "/academy/tutor/assignments/create",
      },
      {
        label: "Submissions",
        path: "/academy/tutor/assignments/submissions",
      },
    ],
  },
  {
    id: "lessons",
    label: "Lessons",
    icon: Presentation,
    children: [
      {
        label: "Lesson Plans",
        path: "/academy/tutor/lessons",
      },
      {
        label: "Create Lesson",
        path: "/academy/tutor/lessons/create",
      },
    ],
  },
  {
    id: "materials",
    label: "Materials",
    icon: Library,
    children: [
      {
        label: "My Materials",
        path: "/academy/tutor/materials",
      },
    ],
  },
  {
    id: "live-classes",
    label: "Live Classes",
    icon: Video,
    children: [
      {
        label: "Upcoming",
        path: "/academy/tutor/live",
      },
      {
        label: "Start Live Class",
        path: "/academy/tutor/live/start",
      },
      {
        label: "Live Classroom",
        path: "/academy/tutor/live/classroom",
      },
    ],
  },
  {
    id: "attendance",
    label: "Attendance",
    icon: Users,
    path: "/academy/tutor/attendance",
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: CalendarDays,
    path: "/academy/tutor/calendar",
  },
  {
    id: "messages",
    label: "Messages",
    icon: MessageSquare,
    children: [
      {
        label: "Students",
        path: "/academy/tutor/messages/students",
      },
    ],
  },
];

// ============================================================
// TUTOR HELPERS
// ============================================================

function getTutorReference() {
  try {
    const directReference =
      localStorage.getItem("tutorReference") ||
      localStorage.getItem("tutor_reference");

    if (directReference?.startsWith("SQA-")) {
      return directReference;
    }

    const storageKeys = [
      USER_KEY,
      "tutor",
      "academyTutor",
      "scholiqen_user",
    ];

    for (const key of storageKeys) {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      try {
        const user = JSON.parse(raw);

        const reference =
          user?.tutorReference ||
          user?.tutor_reference ||
          user?.applicationReference ||
          user?.application_reference ||
          user?.reference ||
          user?.user?.tutorReference ||
          user?.user?.reference ||
          user?.tutor?.reference;

        if (
          typeof reference === "string" &&
          reference.startsWith("SQA-")
        ) {
          return reference;
        }
      } catch {
        // Ignore invalid stored JSON.
      }
    }
  } catch {
    // Ignore storage access errors.
  }

  return "";
}

function getProfileImage(user) {
  return (
    user?.profileImage ||
    user?.profile_image ||
    user?.profileImageUrl ||
    user?.profile_image_url ||
    user?.imageUrl ||
    user?.image_url ||
    user?.avatar ||
    user?.photo ||
    user?.profile?.profileImage ||
    user?.profile?.profileImageUrl ||
    user?.data?.profileImage ||
    user?.data?.profileImageUrl ||
    ""
  );
}

function getImageUrl(image) {
  if (!image) return "";

  const value = String(image).trim();

  if (!value) return "";

  if (/^(https?:\/\/|blob:|data:)/i.test(value)) {
    return value;
  }

  return `${API_URL}/${value.replace(/^\/+/, "")}`;
}

// ============================================================
// SIDEBAR COMPONENT
// ============================================================

export default function TutorSidebar({
  open = false,
  onToggle,
  onClose,
  activePath,
  tutor: initialTutor,
}) {
  const navigate = useNavigate();
  const location = useLocation();

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const [expandedMenus, setExpandedMenus] = useState({});

  const [tutor, setTutor] = useState(initialTutor || null);

  const [profileImage, setProfileImage] = useState(
    getImageUrl(getProfileImage(initialTutor))
  );

  // ============================================================
  // SYNC TUTOR PROP
  // ============================================================

  useEffect(() => {
    if (initialTutor) {
      setTutor((previous) => ({
        ...(previous || {}),
        ...initialTutor,
      }));

      const image = getProfileImage(initialTutor);

      if (image) {
        setProfileImage(getImageUrl(image));
      }
    }
  }, [initialTutor]);

  // ============================================================
  // LOAD TUTOR PROFILE
  // ============================================================

  useEffect(() => {
    let cancelled = false;

    async function loadTutor() {
      let storedTutor = null;

      try {
        const stored = localStorage.getItem(USER_KEY);

        if (stored) {
          storedTutor = JSON.parse(stored);
        }
      } catch {
        // Ignore invalid stored tutor data.
      }

      if (!cancelled && storedTutor) {
        setTutor((previous) => ({
          ...(previous || {}),
          ...storedTutor,
        }));

        setProfileImage(
          getImageUrl(getProfileImage(storedTutor))
        );
      }

      const reference = getTutorReference();

      if (!reference) return;

      try {
        const response = await fetch(
          `${API_BASE_URL}/tutor/profile`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
              "x-tutor-reference": reference,
            },
            credentials: "include",
          }
        );

        if (!response.ok || cancelled) return;

        const data = await response.json();

        const profile =
          data?.profile ||
          data?.tutor ||
          data?.data ||
          data;

        if (cancelled || !profile) return;

        setTutor((previous) => ({
          ...(previous || {}),
          ...profile,
        }));

        const image = getProfileImage(profile);

        if (image) {
          setProfileImage(getImageUrl(image));
        }
      } catch (error) {
        console.error(
          "Unable to load tutor profile:",
          error
        );
      }
    }

    loadTutor();

    return () => {
      cancelled = true;
    };
  }, []);

  // ============================================================
  // PROFILE IMAGE UPDATES
  // ============================================================

  useEffect(() => {
    const handleProfileImageUpdate = (event) => {
      const image =
        event?.detail?.profileImage ||
        event?.detail?.profileImageUrl ||
        event?.detail?.profile_image_url;

      if (image) {
        setProfileImage(getImageUrl(image));
      }
    };

    window.addEventListener(
      "tutorProfileUpdated",
      handleProfileImageUpdate
    );

    return () => {
      window.removeEventListener(
        "tutorProfileUpdated",
        handleProfileImageUpdate
      );
    };
  }, []);

  // ============================================================
  // ACTIVE ROUTE MANAGEMENT
  // ============================================================

  function isPathActive(path) {
    if (!path) return false;

    const currentPath = activePath || location.pathname;

    if (path === "/academy/tutor") {
      return currentPath === path;
    }

    return (
      currentPath === path ||
      currentPath.startsWith(`${path}/`)
    );
  }

  useEffect(() => {
    setIsMobileOpen(false);

    const activeMenus = {};

    menuItems.forEach((item) => {
      if (
        item.children?.some((child) =>
          isPathActive(child.path)
        )
      ) {
        activeMenus[item.id] = true;
      }
    });

    setExpandedMenus((previous) => ({
      ...previous,
      ...activeMenus,
    }));
  }, [location.pathname, activePath]);

  // ============================================================
  // NAVIGATION
  // ============================================================

  const closeMobileSidebar = () => {
    setIsMobileOpen(false);

    if (onClose) {
      onClose();
    }
  };

  const navigateTo = (path) => {
    navigate(path);
    closeMobileSidebar();
  };

  const toggleMenu = (id) => {
    setExpandedMenus((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  // ============================================================
  // SIGN OUT
  // ============================================================

  const handleSignOut = () => {
    [
      TOKEN_KEY,
      USER_KEY,
      "tutor",
      "academyTutor",
      "scholiqen_user",
      "tutorReference",
      "tutor_reference",
    ].forEach((key) => localStorage.removeItem(key));

    navigate("/academy/tutor/login", {
      replace: true,
    });
  };

  // ============================================================
  // TUTOR DETAILS
  // ============================================================

  const tutorName =
    tutor?.name ||
    tutor?.full_name ||
    tutor?.fullName ||
    tutor?.tutorName ||
    [
      tutor?.firstName || tutor?.first_name,
      tutor?.middleName || tutor?.middle_name,
      tutor?.lastName || tutor?.last_name,
    ]
      .filter(Boolean)
      .join(" ")
      .trim() ||
    "Tutor";

  const tutorReference =
    tutor?.tutorReference ||
    tutor?.tutor_reference ||
    tutor?.applicationReference ||
    tutor?.reference ||
    getTutorReference() ||
    "Academy Tutor";

  const initials = tutorName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  // ============================================================
  // SIDEBAR CONTENT
  // ============================================================

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#edf3f9] text-[#263b53]">

      {/* BRAND HEADER */}

      <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-[#dce5ef] bg-white px-5">
        <button
          type="button"
          onClick={() => navigateTo("/academy/tutor")}
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-blue-100 bg-blue-50">
            <img
              src={Cog}
              alt="Scholiqen"
              className="h-7 w-7 object-contain"
            />
          </div>

          <div className="text-left">
            <p className="text-sm font-extrabold tracking-wide text-[#1e3552]">
              SCHOLIQEN
            </p>

            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-blue-600">
              Academy Tutor
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={closeMobileSidebar}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          aria-label="Close sidebar"
        >
          <X size={20} />
        </button>
      </div>

      {/* TUTOR PROFILE */}

      <div className="mx-4 mt-4 rounded-2xl border border-[#dce5ef] bg-white p-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-blue-50">
            {profileImage ? (
              <img
                src={profileImage}
                alt={`${tutorName} profile`}
                className="h-full w-full object-cover"
                onError={() => setProfileImage("")}
              />
            ) : (
              <span className="text-xs font-black text-blue-700">
                {initials || "TU"}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#1e3552]">
              {tutorName}
            </p>

            <p className="truncate text-[11px] text-[#718096]">
              {tutorReference}
            </p>
          </div>
        </div>
      </div>

      {/* NAVIGATION */}

      <nav className="mt-5 flex-1 overflow-y-auto px-3 pb-5">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.22em] text-[#8291a5]">
          Workspace
        </p>

        <div className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const hasChildren = Boolean(item.children?.length);

            const active =
              !hasChildren && isPathActive(item.path);

            const parentActive =
              hasChildren &&
              item.children.some((child) =>
                isPathActive(child.path)
              );

            const expanded =
              Boolean(expandedMenus[item.id]) ||
              Boolean(parentActive);

            return (
              <div key={item.id}>

                {/* MAIN MENU */}

                <button
                  type="button"
                  onClick={() => {
                    if (hasChildren) {
                      toggleMenu(item.id);
                    } else if (item.path) {
                      navigateTo(item.path);
                    }
                  }}
                  className={`group flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition-all duration-200 ${
                    active || parentActive
                      ? "border border-blue-100 bg-[#dbeafe] text-[#1d4ed8]"
                      : "border border-transparent text-[#52657d] hover:border-white hover:bg-white hover:text-[#1e3552]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon
                      size={18}
                      className={
                        active || parentActive
                          ? "shrink-0 text-[#2563eb]"
                          : "shrink-0 text-[#8493a7] group-hover:text-[#2563eb]"
                      }
                    />

                    <span className="truncate text-sm font-semibold">
                      {item.label}
                    </span>
                  </span>

                  {hasChildren &&
                    (expanded ? (
                      <ChevronDown
                        size={16}
                        className="text-[#8493a7]"
                      />
                    ) : (
                      <ChevronRight
                        size={16}
                        className="text-[#8493a7]"
                      />
                    ))}
                </button>

                {/* SUBMENU */}

                {hasChildren && expanded && (
                  <div
                    className={`ml-5 mt-1 space-y-1 border-l pl-3 ${
                      item.id === "teaching-studio"
                        ? "border-blue-200"
                        : "border-[#dce5ef]"
                    }`}
                  >
                    {item.children.map((child) => {
                      const childActive = isPathActive(
                        child.path
                      );

                      const ChildIcon = child.icon;

                      return (
                        <button
                          key={child.path}
                          type="button"
                          onClick={() => navigateTo(child.path)}
                          className={`relative flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-all duration-200 ${
                            childActive
                              ? "bg-white font-semibold text-[#1d4ed8] shadow-sm"
                              : "text-[#718096] hover:bg-white hover:text-[#1e3552]"
                          }`}
                        >
                          {childActive && (
                            <span className="absolute -left-[17px] h-6 w-[3px] rounded-full bg-[#2563eb]" />
                          )}

                          <span className="flex min-w-0 items-center gap-2.5">
                            {ChildIcon && (
                              <ChildIcon
                                size={15}
                                className={
                                  childActive
                                    ? "shrink-0 text-[#2563eb]"
                                    : "shrink-0 text-[#9aa8b9]"
                                }
                              />
                            )}

                            <span className="truncate">
                              {child.label}
                            </span>
                          </span>

                          {typeof child.count === "number" && (
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                childActive
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {child.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {/* SMART TEACHING AI */}

      <div className="mx-4 mb-4 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50">
            <Sparkles
              size={17}
              className="text-blue-600"
            />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1e3552]">
              Smart Teaching AI
            </p>

            <p className="mt-1 text-[11px] leading-5 text-[#718096]">
              Get help creating engaging learning experiences
              for your students.
            </p>

            <button
              type="button"
              onClick={() => navigateTo("/ai-tutor")}
              className="mt-3 text-[11px] font-bold text-blue-600 transition hover:text-blue-800"
            >
              Open AI Assistant →
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM MENU */}

      <div className="border-t border-[#dce5ef] bg-white px-3 py-3">
        <button
          type="button"
          onClick={() => navigateTo("/academy/tutor/profile")}
          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#64748b] transition hover:bg-[#f1f5f9] hover:text-[#1e3552]"
        >
          <UserCircle size={18} />
          <span>Profile</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo("/academy/tutor/settings")}
          className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
            location.pathname.startsWith(
              "/academy/tutor/settings"
            )
              ? "bg-blue-50 text-blue-700"
              : "text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#1e3552]"
          }`}
        >
          <img
            src={Cog}
            alt=""
            className="h-[18px] w-[18px] object-contain opacity-70"
          />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#64748b] transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  // ============================================================
  // RESPONSIVE SIDEBAR + SHARED DESKTOP TOGGLE
  // ============================================================

  return (
    <>
      {/* DESKTOP SIDEBAR TOGGLE */}

      <button
        type="button"
        onClick={onToggle}
        className={`fixed top-5 z-[70] hidden h-10 w-10 items-center justify-center rounded-xl border border-[#dce5ef] bg-white text-[#52657d] shadow-md transition-all duration-300 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 lg:flex ${
          open ? "left-[282px]" : "left-4"
        }`}
        aria-label={open ? "Close sidebar" : "Open sidebar"}
        title={open ? "Close sidebar" : "Open sidebar"}
      >
        {open ? (
          <PanelLeftClose size={19} />
        ) : (
          <PanelLeftOpen size={19} />
        )}
      </button>

      {/* MOBILE SIDEBAR TOGGLE */}

      <button
        type="button"
        onClick={() => setIsMobileOpen(true)}
        className="fixed left-4 top-4 z-[60] flex h-11 w-11 items-center justify-center rounded-xl border border-[#dce5ef] bg-white text-[#52657d] shadow-lg transition hover:border-blue-300 hover:text-blue-700 lg:hidden"
        aria-label="Open tutor sidebar"
      >
        <Menu size={21} />
      </button>

      {/* MOBILE BACKDROP */}

      {isMobileOpen && (
        <button
          type="button"
          aria-label="Close sidebar backdrop"
          onClick={closeMobileSidebar}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* SIDEBAR PANEL */}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[270px] transform border-r border-[#dce5ef] shadow-[8px_0_30px_rgba(30,64,100,0.05)] transition-transform duration-300 ease-in-out ${
          isMobileOpen || open
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
        aria-hidden={!open && !isMobileOpen}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
