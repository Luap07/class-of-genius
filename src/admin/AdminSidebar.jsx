
import React, { useState } from "react";
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  GraduationCap,
  FlaskConical,
  FileText,
  Building2,
  BookOpen,
  Users,
  BarChart3,
  Settings,
  Mail,
  MessageSquareText,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Video,
  Languages,
  PanelLeftClose,
  PanelLeftOpen,
  ClipboardList,
  Image as ImageIcon,
  Library,
  Award,
} from "lucide-react";

/* ============================================================
   MENU
============================================================ */

const menuItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/admin",
  },
  {
    title: "LMS",
    icon: GraduationCap,
    path: "/admin/lms",
  },
  {
    title: "Tasks",
    icon: ClipboardList,
    path: "/admin/lms/tasks",
  },
  {
    title: "Achievements & Certificates",
    icon: Award,
    path: "/admin/certificates",
  },
  {
    title: "Schools",
    icon: Building2,
    collapsible: true,
    children: [
      { title: "Overview", path: "/admin/schools" },
      { title: "Universities", path: "/admin/schools/universities" },
      { title: "Colleges", path: "/admin/schools/colleges" },
      { title: "Polytechnics", path: "/admin/schools/polytechnics" },
    ],
  },
  {
    title: "Documents",
    icon: FileText,
    path: "/admin/documents",
  },
  {
    title: "Materials",
    icon: Library,
    path: "/admin/lms/materials",
  },
  {
    title: "Resources",
    icon: Video,
    path: "/admin/resources",
  },
  {
    title: "Virtual Labs",
    icon: FlaskConical,
    path: "/admin/labs",
  },
  {
    title: "CBT",
    icon: ClipboardList,
    collapsible: true,
    children: [
      { title: "Overview", path: "/admin/cbt" },
      { title: "Upload Questions", path: "/admin/cbt/questions/upload" },
      { title: "Extract From Image", path: "/admin/cbt/questions/upload" },
      { title: "Manage Questions", path: "/admin/cbt/questions" },
      { title: "Subjects", path: "/admin/cbt/subjects" },
      { title: "Exams", path: "/admin/cbt/exams" },
      { title: "Results", path: "/admin/cbt/results" },
      { title: "Analytics", path: "/admin/cbt/analytics" },
    ],
  },
  {
    title: "Novels",
    icon: BookOpen,
    path: "/admin/novels",
  },
  {
    title: "Users",
    icon: Users,
    path: "/admin/users",
  },
  {
    title: "Analytics",
    icon: BarChart3,
    path: "/admin/analytics",
  },
  {
    title: "Languages",
    icon: Languages,
    collapsible: true,
    children: [
      { title: "Overview", path: "/admin/languages" },
      { title: "Vocabulary Bank", path: "/admin/languages/vocabulary" },
      { title: "Grammar Rules", path: "/admin/languages/grammar" },
    ],
  },
  {
    title: "Messages",
    icon: MessageSquareText,
    path: "/admin/messages",
  },
  {
    title: "Settings",
    icon: Settings,
    path: "/admin/settings",
  },
  {
    title: "Newsletter",
    icon: Mail,
    path: "/admin/newsletter",
  },
];

/* ============================================================
   COMPONENT
============================================================ */

const AdminSidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [footerCollapsed, setFooterCollapsed] = useState(false);
  const [openMenus, setOpenMenus] = useState({});

  const toggleMenu = (title) => {
    setOpenMenus((previous) => ({
      ...previous,
      [title]: !previous[title],
    }));
  };

  const getCollapsedPath = (title, children) => {
    if (title === "CBT") return "/admin/cbt";
    if (title === "Languages") return "/admin/languages";
    if (title === "Schools") return "/admin/schools";
    return children?.[0]?.path || "/admin";
  };

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col select-none border-r border-blue-200 bg-[#f0eefe] transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-72"
      }`}
    >
      {/* HEADER */}
      <div
        className={`flex items-center border-b border-blue-200 py-5 ${
          isCollapsed
            ? "justify-center px-3"
            : "justify-between px-5"
        }`}
      >
        {!isCollapsed ? (
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
              SCHOLIQEN
            </h1>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Admin Panel
            </p>
          </div>
        ) : (
          <h1 className="text-lg font-extrabold text-blue-600">
            SQ
          </h1>
        )}

        <button
          type="button"
          onClick={() => setIsCollapsed((previous) => !previous)}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-100 hover:text-blue-700"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? (
            <PanelLeftOpen size={20} />
          ) : (
            <PanelLeftClose size={20} />
          )}
        </button>
      </div>

      {/* NAVIGATION */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-6 scrollbar-thin scrollbar-thumb-blue-200">
        {menuItems.map((item) => {
          const Icon = item.icon;

          if (item.collapsible) {
            const isOpen = Boolean(openMenus[item.title]);
            const collapsedPath = getCollapsedPath(
              item.title,
              item.children
            );

            if (isCollapsed) {
              return (
                <NavLink
                  key={item.title}
                  to={collapsedPath}
                  className={({ isActive }) =>
                    `flex items-center justify-center rounded-xl p-3 transition-all duration-200 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-200"
                        : "text-slate-600 hover:bg-blue-100 hover:text-blue-700"
                    }`
                  }
                  title={item.title}
                >
                  <Icon size={20} />
                </NavLink>
              );
            }

            return (
              <div key={item.title} className="space-y-1">
                <button
                  type="button"
                  onClick={() => toggleMenu(item.title)}
                  className={`group flex w-full items-center justify-between rounded-xl px-4 py-3 transition ${
                    isOpen
                      ? "bg-blue-100 text-blue-800"
                      : "text-slate-600 hover:bg-blue-100 hover:text-blue-800"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <Icon
                      size={20}
                      className={
                        isOpen ? "text-blue-600" : "text-slate-500"
                      }
                    />
                    <span className="text-sm font-medium">
                      {item.title}
                    </span>
                  </div>

                  {isOpen ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>

                {isOpen && (
                  <div className="ml-5 space-y-1 border-l border-blue-200 pl-3">
                    {item.children.map((child) => {
                      const isQuestionImporter =
                        child.title === "Upload Questions" ||
                        child.title === "Extract From Image";

                      const isExactRoute = [
                        "/admin/cbt",
                        "/admin/schools",
                        "/admin/languages",
                      ].includes(child.path);

                      return (
                        <NavLink
                          key={`${child.title}-${child.path}`}
                          to={child.path}
                          end={isExactRoute}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-all duration-200 ${
                              isActive
                                ? "bg-blue-600 font-medium text-white shadow-md shadow-blue-200"
                                : isQuestionImporter
                                  ? "text-blue-600 hover:bg-blue-100"
                                  : "text-slate-600 hover:bg-blue-100 hover:text-blue-800"
                            }`
                          }
                        >
                          {isQuestionImporter && (
                            <ImageIcon size={15} className="shrink-0" />
                          )}
                          <span>{child.title}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.title}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `flex items-center rounded-xl transition-all duration-200 ${
                  isCollapsed
                    ? "justify-center p-3"
                    : "gap-4 px-4 py-3"
                } ${
                  isActive
                    ? "bg-blue-600 font-medium text-white shadow-lg shadow-blue-200"
                    : "text-slate-600 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
              title={isCollapsed ? item.title : undefined}
            >
              <Icon size={20} />

              {!isCollapsed && (
                <span className="flex-1 text-sm font-medium">
                  {item.title}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* FOOTER */}
      {!isCollapsed && (
        <div className="border-t border-blue-200 p-4">
          <div className="relative rounded-xl border border-blue-200 bg-white/70 p-4">
            <button
              type="button"
              onClick={() =>
                setFooterCollapsed((previous) => !previous)
              }
              className="absolute right-2.5 top-2.5 rounded p-1 text-slate-500 transition hover:text-blue-700"
              title={footerCollapsed ? "Expand info" : "Collapse info"}
            >
              {footerCollapsed ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>

            {!footerCollapsed ? (
              <div className="pr-5">
                <p className="text-sm font-semibold tracking-wide text-slate-900">
                  Scholiqen
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Learning Management System
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 py-0.5 text-slate-600">
                <GraduationCap size={18} className="text-blue-600" />
                <span className="text-xs font-semibold text-slate-700">
                  LMS Info
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};

export default AdminSidebar;
