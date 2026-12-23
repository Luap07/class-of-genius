
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Users,
  GraduationCap,
  Radio,
  ClipboardList,
  FileText,
  CalendarDays,
  ArrowUpRight,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Layers3,
  BookMarked,
  Activity,
} from "lucide-react";

const API = "/api/academy/tutor";

function readTutor() {
  const keys = [
    "scholiqen_academy_user",
    "scholiqen_user",
    "academyTutor",
    "tutor",
  ];

  for (const key of keys) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      if (value) return value;
    } catch {}
  }

  return {};
}

function getReference() {
  const tutor = readTutor();

  return String(
    tutor.reference ||
      tutor.tutorReference ||
      tutor.tutor_reference ||
      localStorage.getItem("tutorReference") ||
      localStorage.getItem("tutor_reference") ||
      ""
  ).trim();
}

function getToken() {
  return (
    localStorage.getItem("scholiqen_academy_token") ||
    localStorage.getItem("academy_token") ||
    localStorage.getItem("scholiqen_token") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    ""
  );
}

function formatDate(value) {
  if (!value) return "Date not specified";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date not specified";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatCard({ icon: Icon, label, value, detail, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </h3>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={23} />
        </div>
      </div>
    </motion.div>
  );
}

function SectionHeading({ title, subtitle, action, onClick }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        )}
      </div>

      {action && (
        <button
          type="button"
          onClick={onClick}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          {action}
          <ArrowUpRight size={16} />
        </button>
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-9 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
        <Icon size={23} />
      </div>
      <p className="font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
    </div>
  );
}

function getUniqueKey(item, index, prefix = "record") {
  const id =
    item?.id ??
    item?.reference ??
    item?.lesson_id ??
    item?.task_id ??
    item?.material_id;

  return `${prefix}-${id ?? "item"}-${index}`;
}

export default function TutorStudioOverview() {
  const navigate = useNavigate();

  const [data, setData] = useState({
    classes: null,
    liveClasses: [],
    lessons: [],
    tasks: [],
    materials: [],
    attendance: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const reference = useMemo(() => getReference(), []);

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!reference) {
        setError(
          "Your tutor reference could not be found. Please sign in again."
        );
        setLoading(false);
        setRefreshing(false);
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const token = getToken();

      const headers = {
        "Content-Type": "application/json",
        "x-tutor-reference": reference,
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const endpoints = [
        ["classes", "classes"],
        ["liveClasses", "live-classes"],
        ["lessons", "lessons"],
        ["tasks", "tasks"],
        ["materials", "materials"],
        ["attendance", "attendance"],
      ];

      try {
        const results = await Promise.allSettled(
          endpoints.map(async ([key, endpoint]) => {
            const response = await fetch(
              `${API}/${endpoint}?reference=${encodeURIComponent(reference)}`,
              {
                method: "GET",
                headers,
              }
            );

            const result = await response.json().catch(() => ({}));

            if (!response.ok || result.success === false) {
              throw new Error(
                result.message || `Unable to load ${key}. HTTP ${response.status}`
              );
            }

            return { key, result };
          })
        );

        const next = {
          classes: null,
          liveClasses: [],
          lessons: [],
          tasks: [],
          materials: [],
          attendance: [],
        };

        const failures = [];

        results.forEach((item, index) => {
          const key = endpoints[index][0];
          const endpoint = endpoints[index][1];

          if (item.status === "fulfilled") {
            const result = item.value.result;

            if (key === "classes") {
              next.classes = result;
            } else {
              const responseKey = {
                liveClasses: "liveClasses",
                lessons: "lessons",
                tasks: "tasks",
                materials: "materials",
                attendance: "attendance",
              }[key];

              next[key] = Array.isArray(result[responseKey])
                ? result[responseKey]
                : [];
            }

            console.log(`[Studio Overview] ${endpoint}: SUCCESS`);
          } else {
            const message =
              item.reason?.message || "Unknown error";

            failures.push(`${endpoint}: ${message}`);

            console.error(
              `[Studio Overview] ${endpoint} FAILED:`,
              item.reason
            );
          }
        });

        setData(next);

        if (failures.length) {
          setError(
            "Some overview information could not be loaded:\n" +
              failures.join("\n")
          );
        } else {
          setError("");
        }
      } catch (err) {
        console.error("[Studio Overview] Error:", err);
        setError(err.message || "Unable to load your teaching overview.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [reference]
  );

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const tutor = readTutor();

  const tutorName =
    data.classes?.tutor?.fullName ||
    tutor.fullName ||
    tutor.name ||
    "Tutor";

  const stats = data.classes?.stats || {};

  const registeredClasses = Array.isArray(data.classes?.classes)
    ? data.classes.classes
    : [];

  const registeredSubjects = Array.isArray(
    data.classes?.registeredSubjects
  )
    ? data.classes.registeredSubjects
    : [];

  const students = Number(stats.totalStudents || 0);
  const courses = Number(stats.totalCourses || 0);
  const subjects = Number(stats.totalSubjects || 0);
  const activeClasses = Number(stats.activeClasses || 0);

  const liveNow = data.liveClasses.filter(
    (item) => String(item.status).toLowerCase() === "live"
  );

  const scheduledLiveClasses = data.liveClasses.filter(
    (item) => String(item.status).toLowerCase() === "scheduled"
  );

  const recentLessons = [...data.lessons]
    .sort(
      (a, b) =>
        new Date(b.lesson_date || b.created_at || 0) -
        new Date(a.lesson_date || a.created_at || 0)
    )
    .slice(0, 5);

  const recentTasks = [...data.tasks]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    )
    .slice(0, 4);

  const recentMaterials = [...data.materials]
    .sort(
      (a, b) =>
        new Date(b.created_at || 0) -
        new Date(a.created_at || 0)
    )
    .slice(0, 4);

  const attendanceCount = data.attendance.length;

  if (loading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">
        <div className="text-center">
          <RefreshCw
            className="mx-auto animate-spin text-blue-700"
            size={30}
          />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Loading your teaching overview...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#edf3f9] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              TEACHING STUDIO
            </p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {tutorName}
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Here is an overview of your teaching activities on Scholiqen.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadOverview(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 sm:self-center"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh overview
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 whitespace-pre-line rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* STATISTICS */}
        <div>
          <SectionHeading
            title="Your teaching at a glance"
            subtitle="Statistics retrieved from your tutor records."
          />

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={GraduationCap}
              label="Registered classes"
              value={courses}
              detail="Classes you registered to teach"
              color="bg-blue-50 text-blue-700"
            />

            <StatCard
              icon={BookOpen}
              label="Registered subjects"
              value={subjects}
              detail="Subjects on your tutor profile"
              color="bg-violet-50 text-violet-700"
            />

            <StatCard
              icon={Users}
              label="Registered students"
              value={students}
              detail="Students matched to your classes"
              color="bg-emerald-50 text-emerald-700"
            />

            <StatCard
              icon={CheckCircle2}
              label="Active classes"
              value={activeClasses}
              detail="Classes with verified students"
              color="bg-amber-50 text-amber-700"
            />
          </div>
        </div>

        {/* CLASSES AND SUBJECTS */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeading
              title="My registered classes"
              subtitle="Your registered classes and their student numbers."
              action="View classes"
              onClick={() => navigate("/academy/tutor/classes")}
            />

            {registeredClasses.length ? (
              <div className="space-y-3">
                {registeredClasses.map((item, index) => (
                  <div
                    key={getUniqueKey(item, index, "class")}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <GraduationCap size={20} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">
                          {item.grade}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.schoolLevel || "Registered class"}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-slate-900">
                        {item.studentCount || 0}
                      </p>
                      <p className="text-xs text-slate-500">Students</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={GraduationCap}
                title="No registered classes found"
                description="Your registered classes will appear here once your tutor records are available."
              />
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeading
              title="My subjects"
              subtitle="Subjects registered on your tutor profile."
            />

            {registeredSubjects.length ? (
              <div className="flex flex-wrap gap-2">
                {registeredSubjects.map((subject, index) => (
                  <div
                    key={`subject-${String(subject)}-${index}`}
                    className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-sm font-medium text-blue-800"
                  >
                    <BookMarked size={16} />
                    {subject}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={BookMarked}
                title="No subjects found"
                description="Your registered subjects will appear here."
              />
            )}
          </section>
        </div>

        {/* LESSONS */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Recent lessons"
            subtitle="Lessons saved in your teaching records."
            action="View lessons"
            onClick={() => navigate("/academy/tutor/lessons")}
          />

          {recentLessons.length ? (
            <div className="grid gap-3 md:grid-cols-2">
              {recentLessons.map((lesson, index) => (
                <div
                  key={getUniqueKey(lesson, index, "lesson")}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <BookOpen size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold text-slate-800">
                      {lesson.title || "Untitled lesson"}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      {lesson.subject || "No subject"} ·{" "}
                      {lesson.grade || "No class"}
                    </p>

                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
                      <CalendarDays size={13} />
                      {formatDate(lesson.lesson_date || lesson.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No lessons created yet"
              description="Lessons you create will appear here automatically."
            />
          )}
        </section>

        {/* LIVE CLASSES */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <SectionHeading
            title="Live class activity"
            subtitle="Your actual live-class records."
            action="Manage live classes"
            onClick={() => navigate("/academy/tutor/live")}
          />

          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Total sessions
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {data.liveClasses.length}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-medium text-emerald-700">
                Currently live
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {liveNow.length}
              </p>
            </div>

            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs font-medium text-blue-700">
                Scheduled
              </p>
              <p className="mt-1 text-2xl font-bold text-blue-800">
                {scheduledLiveClasses.length}
              </p>
            </div>
          </div>

          {data.liveClasses.length ? (
            <div className="space-y-3">
              {[...data.liveClasses]
                .sort(
                  (a, b) =>
                    new Date(b.created_at || b.scheduled_start || 0) -
                    new Date(a.created_at || a.scheduled_start || 0)
                )
                .slice(0, 4)
                .map((item, index) => (
                  <div
                    key={getUniqueKey(item, index, "live")}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                        <Radio size={19} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">
                          {item.title || "Untitled session"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.grade || "No class"} ·{" "}
                          {formatDate(item.scheduled_start || item.created_at)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        String(item.status).toLowerCase() === "live"
                          ? "bg-emerald-100 text-emerald-700"
                          : String(item.status).toLowerCase() === "ended"
                          ? "bg-slate-100 text-slate-600"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {item.status || "Scheduled"}
                    </span>
                  </div>
                ))}
            </div>
          ) : (
            <EmptyState
              icon={Radio}
              title="No live classes yet"
              description="Your live-class sessions will appear here after you create them."
            />
          )}
        </section>

        {/* TASKS AND MATERIALS */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeading
              title="Tasks"
              subtitle="Tasks created and their submission activity."
              action="View tasks"
              onClick={() => navigate("/academy/tutor/tasks")}
            />

            <div className="mb-4 flex items-center gap-3 rounded-xl bg-blue-50 p-4">
              <ClipboardList className="text-blue-700" size={24} />
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {data.tasks.length}
                </p>
                <p className="text-xs text-slate-500">Tasks created</p>
              </div>

              <div className="ml-auto text-right">
                <p className="text-2xl font-bold text-slate-900">
                  {data.tasks.reduce(
                    (sum, task) =>
                      sum + Number(task.submissions || 0),
                    0
                  )}
                </p>
                <p className="text-xs text-slate-500">Submissions</p>
              </div>
            </div>

            {recentTasks.length ? (
              <div className="space-y-3">
                {recentTasks.map((task, index) => (
                  <div
                    key={getUniqueKey(task, index, "task")}
                    className="rounded-xl border border-slate-100 p-3"
                  >
                    <p className="font-semibold text-slate-800">
                      {task.title || "Untitled task"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {task.subject || "No subject"} ·{" "}
                      {task.grade || "No class"}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      {Number(task.submissions || 0)} submissions ·{" "}
                      {Number(task.graded_submissions || 0)} graded
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={ClipboardList}
                title="No tasks created"
                description="Your created tasks will be displayed here."
              />
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <SectionHeading
              title="Teaching materials"
              subtitle="Materials saved in your teaching records."
              action="View materials"
              onClick={() => navigate("/academy/tutor/materials")}
            />

            <div className="mb-4 flex items-center gap-3 rounded-xl bg-violet-50 p-4">
              <Layers3 className="text-violet-700" size={24} />
              <div>
                <p className="text-2xl font-bold text-slate-900">
                  {data.materials.length}
                </p>
                <p className="text-xs text-slate-500">
                  Materials created
                </p>
              </div>
            </div>

            {recentMaterials.length ? (
              <div className="space-y-3">
                {recentMaterials.map((material, index) => (
                  <div
                    key={getUniqueKey(material, index, "material")}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                      <FileText size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-800">
                        {material.title || "Untitled material"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {material.subject || "No subject"} ·{" "}
                        {material.grade || "No class"}
                      </p>
                    </div>

                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600">
                      {material.material_type || "Material"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="No teaching materials"
                description="Materials you create will appear here."
              />
            )}
          </section>
        </div>

        {/* ATTENDANCE SUMMARY */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Activity size={21} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Attendance records
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Student attendance saved from your live sessions.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">
                  {attendanceCount}
                </p>
                <p className="text-xs text-slate-500">
                  Attendance records
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate("/academy/tutor/attendance")}
                className="flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                View
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        </section>

        <p className="pb-3 text-center text-xs text-slate-400">
          Scholiqen Academy · Teaching Studio
        </p>
      </div>
    </div>
  );
}
