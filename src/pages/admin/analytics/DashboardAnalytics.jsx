
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  GraduationCap,
  Brain,
  Activity,
  Clock,
  TrendingUp,
  RefreshCw,
  Search,
  FileText,
  CheckCircle2,
  XCircle,
  CircleHelp,
  Eye,
  X,
  BarChart3,
  ClipboardList,
  Loader2,
  AlertCircle,
} from "lucide-react";

const API_URL = "/api/admin/learning-results";

const getToken = () => {
  const keys = [
    "scholiqen_auth_token",
    "token",
    "access_token",
    "admin_token",
  ];

  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  return "";
};

const formatDate = (value) => {
  if (!value) return "Not submitted";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatDuration = (startedAt, submittedAt) => {
  if (!startedAt || !submittedAt) return "—";

  const seconds = Math.max(
    0,
    Math.floor((new Date(submittedAt) - new Date(startedAt)) / 1000)
  );

  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
};

const statusStyle = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "submitted":
    case "completed":
      return "bg-emerald-50 text-emerald-700";
    case "expired":
      return "bg-rose-50 text-rose-700";
    case "in_progress":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
};

const normalizeResult = (item, type) => ({
  ...item,
  attempt_id: item.attempt_id || item.id,
  assessment_title:
    item.assessment_title ||
    item.assessment ||
    item.challenge_title ||
    (item.exam_id ? `CBT Exam #${item.exam_id}` : "Untitled assessment"),
  assessment_type: String(item.assessment_type || type).toLowerCase(),
  student_name: item.student_name || "Unknown Student",
  student_reference: item.student_reference || "",
  student_email: item.student_email || "",
  class_name: item.class_name || "Not available",
  subject:
    item.subject ||
    (Array.isArray(item.subjects) ? item.subjects.join(", ") : ""),
  score: Number(item.score || 0),
  total_questions: Number(item.total_questions || 0),
  correct_answers: Number(item.correct_answers || 0),
  incorrect_answers: Number(item.incorrect_answers || 0),
  unanswered: Number(item.unanswered || 0),
});

const DashboardAnalytics = () => {
  const [data, setData] = useState({
    summary: {},
    challenges: [],
    cbt: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedResult, setSelectedResult] = useState(null);

  const loadResults = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const token = getToken();

      const response = await fetch(API_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const responseText = await response.text();

      let result = {};

      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error(
          "The server returned an invalid response. Check the backend route."
        );
      }

      if (!response.ok) {
        throw new Error(
          result.message ||
          result.error ||
          `Unable to load results. Server returned ${response.status}.`
        );
      }

      if (result.success === false) {
        throw new Error(result.message || "Unable to load learning results.");
      }

      const challenges = Array.isArray(result.challenges)
        ? result.challenges.map((item) =>
            normalizeResult(item, "challenge")
          )
        : [];

      const cbt = Array.isArray(result.cbt)
        ? result.cbt.map((item) => normalizeResult(item, "cbt"))
        : [];

      const rawSummary = result.summary || {};

      const totalAttempts =
        rawSummary.totalAttempts ??
        rawSummary.total_attempts ??
        challenges.length + cbt.length;

      const completedAttempts =
        rawSummary.completedAttempts ??
        rawSummary.submitted_attempts ??
        challenges.concat(cbt).filter((item) =>
          ["submitted", "completed"].includes(
            String(item.status).toLowerCase()
          )
        ).length;

      const inProgressAttempts =
        rawSummary.inProgressAttempts ??
        rawSummary.in_progress_attempts ??
        challenges.concat(cbt).filter(
          (item) => String(item.status).toLowerCase() === "in_progress"
        ).length;

      setData({
        challenges,
        cbt,
        summary: {
          ...rawSummary,
          totalAttempts,
          completedAttempts,
          inProgressAttempts,
          challengeAttempts:
            rawSummary.challengeAttempts ??
            rawSummary.total_challenge_attempts ??
            challenges.length,
          cbtAttempts:
            rawSummary.cbtAttempts ??
            rawSummary.total_cbt_attempts ??
            cbt.length,
          averageScore:
            rawSummary.averageScore ??
            rawSummary.average_score ??
            0,
        },
      });
    } catch (err) {
      console.error("Admin learning results error:", err);
      setError(err.message || "Unable to load results.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const allAttempts = useMemo(
    () =>
      [...data.challenges, ...data.cbt].sort(
        (a, b) =>
          new Date(b.submitted_at || b.started_at || b.created_at || 0) -
          new Date(a.submitted_at || a.started_at || a.created_at || 0)
      ),
    [data]
  );

  const currentResults = useMemo(() => {
    if (activeTab === "challenges") return data.challenges;
    if (activeTab === "cbt") return data.cbt;
    return allAttempts;
  }, [activeTab, data, allAttempts]);

  const classes = useMemo(
    () =>
      [...new Set(allAttempts.map((item) => item.class_name).filter(Boolean))]
        .sort(),
    [allAttempts]
  );

  const subjects = useMemo(
    () =>
      [...new Set(allAttempts.map((item) => item.subject).filter(Boolean))]
        .sort(),
    [allAttempts]
  );

  const filteredResults = useMemo(() => {
    const query = search.trim().toLowerCase();

    return currentResults.filter((item) => {
      const matchesSearch =
        !query ||
        [
          item.student_name,
          item.student_reference,
          item.student_id,
          item.student_email,
          item.assessment_title,
          item.subject,
          item.enrollment_id,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );

      return (
        matchesSearch &&
        (classFilter === "all" || item.class_name === classFilter) &&
        (subjectFilter === "all" || item.subject === subjectFilter) &&
        (statusFilter === "all" || item.status === statusFilter)
      );
    });
  }, [
    currentResults,
    search,
    classFilter,
    subjectFilter,
    statusFilter,
  ]);

  const summary = data.summary || {};

  const statCards = [
    {
      title: "Challenge Attempts",
      value: summary.challengeAttempts || 0,
      icon: ClipboardList,
      color: "bg-violet-100 text-violet-700",
    },
    {
      title: "CBT Attempts",
      value: summary.cbtAttempts || 0,
      icon: Brain,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Completed Attempts",
      value: summary.completedAttempts || 0,
      icon: CheckCircle2,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Average Score",
      value: `${Number(summary.averageScore || 0).toFixed(1)}%`,
      icon: TrendingUp,
      color: "bg-amber-100 text-amber-700",
    },
  ];

  const resetFilters = () => {
    setSearch("");
    setClassFilter("all");
    setSubjectFilter("all");
    setStatusFilter("all");
  };

  const ResultTable = ({ results }) => {
    if (!results.length) {
      return (
        <div className="py-16 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <FileText className="text-slate-400" size={28} />
          </div>
          <h3 className="font-bold text-slate-800">No results found</h3>
          <p className="mt-2 text-sm text-slate-500">
            Student attempts will appear here when students begin and submit
            their assessments.
          </p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <th className="px-5 py-4">Student</th>
              <th className="px-5 py-4">Reference</th>
              <th className="px-5 py-4">Assessment</th>
              <th className="px-5 py-4">Class / Subject</th>
              <th className="px-5 py-4">Score</th>
              <th className="px-5 py-4">Correct</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Submitted</th>
              <th className="px-5 py-4">Details</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {results.map((item) => (
              <tr
                key={`${item.assessment_type}-${item.attempt_id}`}
                className="transition hover:bg-blue-50/40"
              >
                <td className="px-5 py-4">
                  <div className="font-semibold text-slate-800">
                    {item.student_name || "Unknown Student"}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {item.student_email || "No email"}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                    {item.student_reference || "Not available"}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="max-w-[190px] truncate font-medium text-slate-800">
                    {item.assessment_title}
                  </div>
                  <span
                    className={`mt-1 inline-block rounded-full px-2 py-1 text-[10px] font-bold uppercase ${
                      item.assessment_type === "challenge"
                        ? "bg-violet-50 text-violet-700"
                        : "bg-blue-50 text-blue-700"
                    }`}
                  >
                    {item.assessment_type}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <div className="text-sm font-medium text-slate-700">
                    {item.class_name || "—"}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {item.subject || "—"}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`text-lg font-bold ${
                      Number(item.score) >= 50
                        ? "text-emerald-600"
                        : "text-rose-600"
                    }`}
                  >
                    {Number(item.score || 0).toFixed(1)}%
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span className="font-semibold text-emerald-700">
                    {item.correct_answers}
                  </span>
                  <span className="text-slate-400">
                    {" "}/ {item.total_questions}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(item.status)}`}
                  >
                    {String(item.status || "unknown").replace("_", " ")}
                  </span>
                </td>

                <td className="px-5 py-4 text-xs text-slate-500">
                  {formatDate(item.submitted_at)}
                </td>

                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setSelectedResult(item)}
                    className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Eye size={15} />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#edf3f9] p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-600">
            <Activity size={17} />
            SCHOLIQEN ACADEMY
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Learning Analytics
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Monitor student challenges, CBT examinations and performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadResults(true)}
          disabled={loading || refreshing}
          className="flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-blue-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh Results
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load analytics</p>
            <p className="mt-1 text-sm">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => loadResults()}
            className="text-sm font-bold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-white bg-white/90 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon size={23} />
                </div>
                <TrendingUp size={18} className="text-slate-300" />
              </div>
              <p className="mt-5 text-sm font-medium text-slate-500">
                {item.title}
              </p>
              <h2 className="mt-1 text-3xl font-bold text-slate-900">
                {loading ? "—" : item.value}
              </h2>
            </div>
          );
        })}
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "In Progress",
            value: summary.inProgressAttempts || 0,
            icon: Clock,
            color: "bg-amber-50 text-amber-600",
          },
          {
            label: "Completed",
            value: summary.completedAttempts || 0,
            icon: CheckCircle2,
            color: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Total Attempts",
            value: summary.totalAttempts || 0,
            icon: BarChart3,
            color: "bg-blue-50 text-blue-600",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white bg-white/80 p-5 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className={`rounded-xl p-3 ${item.color}`}>
                  <Icon size={21} />
                </div>
                <div>
                  <p className="text-sm text-slate-500">{item.label}</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {loading ? "—" : item.value}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { id: "overview", label: "All Results", icon: Activity },
          { id: "challenges", label: "Challenge Results", icon: ClipboardList },
          { id: "cbt", label: "CBT Results", icon: Brain },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active
                  ? "bg-[#102b50] text-white shadow-md"
                  : "border border-white bg-white text-slate-600 hover:bg-blue-50"
              }`}
            >
              <Icon size={17} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-white bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {activeTab === "challenges"
                  ? "Challenge Performance"
                  : activeTab === "cbt"
                    ? "CBT Examination Performance"
                    : "All Student Attempts"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredResults.length} result(s) displayed
              </p>
            </div>
            <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
              Live database records
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student, reference..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-blue-400"
            >
              <option value="all">All Classes</option>
              {classes.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-blue-400"
            >
              <option value="all">All Subjects</option>
              {subjects.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-blue-400"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="expired">Expired</option>
              <option value="in_progress">In Progress</option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-800"
          >
            Clear all filters
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 size={35} className="animate-spin text-blue-600" />
            <p className="mt-4 text-sm text-slate-500">
              Loading student results...
            </p>
          </div>
        ) : (
          <ResultTable results={filteredResults} />
        )}
      </div>

      {selectedResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedResult(null)}
        >
          <div
            className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#102b50] p-6 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  Student Assessment Report
                </p>
                <h2 className="mt-2 text-xl font-bold">
                  {selectedResult.assessment_title || "Assessment"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResult(null)}
                className="rounded-xl bg-white/10 p-2 transition hover:bg-white/20"
              >
                <X size={21} />
              </button>
            </div>

            <div className="max-h-[75vh] overflow-y-auto p-6">
              <div className="mb-6 rounded-2xl bg-blue-50 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-blue-700">
                    <GraduationCap size={25} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {selectedResult.student_name || "Unknown Student"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {selectedResult.student_email || "No email"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    ["Student Reference", selectedResult.student_reference || "Not available"],
                    ["Student ID", selectedResult.student_id || "—"],
                    ["Enrollment ID", selectedResult.enrollment_id || "—"],
                    ["Class", selectedResult.class_name || "—"],
                    ["Subject", selectedResult.subject || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-white p-3">
                      <p className="text-xs text-slate-400">{label}</p>
                      <p className="mt-1 break-all font-semibold text-slate-800">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-6 rounded-2xl border border-slate-100 p-5 text-center">
                <p className="text-sm font-medium text-slate-500">Final Score</p>
                <h2 className={`my-2 text-5xl font-black ${
                  Number(selectedResult.score) >= 50
                    ? "text-emerald-600"
                    : "text-rose-600"
                }`}>
                  {Number(selectedResult.score || 0).toFixed(1)}%
                </h2>
                <p className="text-sm text-slate-500">
                  {Number(selectedResult.obtained_marks || 0)} out of{" "}
                  {Number(selectedResult.total_marks || 0)} marks
                </p>
                <span className={`mt-3 inline-block rounded-full px-4 py-2 text-xs font-bold capitalize ${statusStyle(selectedResult.status)}`}>
                  {String(selectedResult.status || "").replace("_", " ")}
                </span>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Total", value: selectedResult.total_questions, icon: FileText, color: "text-blue-600 bg-blue-50" },
                  { label: "Correct", value: selectedResult.correct_answers, icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
                  { label: "Incorrect", value: selectedResult.incorrect_answers, icon: XCircle, color: "text-rose-600 bg-rose-50" },
                  { label: "Unanswered", value: selectedResult.unanswered, icon: CircleHelp, color: "text-amber-600 bg-amber-50" },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div key={item.label} className="rounded-xl border border-slate-100 p-3">
                      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${item.color}`}>
                        <Icon size={18} />
                      </div>
                      <p className="text-xs text-slate-400">{item.label}</p>
                      <p className="mt-1 text-xl font-bold text-slate-800">
                        {item.value || 0}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-2xl bg-slate-50 p-5">
                {[
                  ["Assessment type", selectedResult.assessment_type || "—"],
                  ["Started", formatDate(selectedResult.started_at)],
                  ["Submitted", formatDate(selectedResult.submitted_at)],
                  ["Time taken", formatDuration(selectedResult.started_at, selectedResult.submitted_at)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-slate-500">{label}</span>
                    <span className="text-right font-medium capitalize text-slate-800">
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSelectedResult(null)}
                className="mt-6 w-full rounded-xl bg-[#102b50] py-3 font-semibold text-white transition hover:bg-blue-900"
              >
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardAnalytics;
