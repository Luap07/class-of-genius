
import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  momentLocalizer,
  Views,
} from "react-big-calendar";
import moment from "moment";
import {
  CalendarDays,
  Loader2,
  Plus,
  Trash2,
  X,
  Clock3,
  BookOpen,
} from "lucide-react";

import "react-big-calendar/lib/css/react-big-calendar.css";

const localizer = momentLocalizer(moment);

const API_ROOT = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const API_URL = `${API_ROOT}/api/calendar/events`;

function getToken() {
  const keys = [
    "scholiqen_academy_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }

  return null;
}

function getEventDate(value) {
  return value instanceof Date ? value : new Date(value);
}

export default function MyCalendar() {
  const [events, setEvents] = useState([]);
  const [view, setView] = useState(Views.MONTH);
  const [date, setDate] = useState(new Date());

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [error, setError] = useState("");

  const formattedEvents = useMemo(
    () =>
      events.map((event) => ({
        ...event,
        start: getEventDate(event.start),
        end: getEventDate(event.end),
      })),
    [events]
  );

  const request = async (url, options = {}) => {
    const token = getToken();

    if (!token) {
      throw new Error("Your session has expired. Please log in again.");
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        result.message || "Something went wrong. Please try again."
      );
    }

    return result;
  };

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const result = await request(API_URL);

      setEvents(result.events || []);
    } catch (err) {
      console.error("Calendar loading error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const openTaskModal = (slot = null) => {
    setSelectedSlot(
      slot || {
        start: new Date(),
        end: moment().add(1, "hour").toDate(),
      }
    );

    setTaskTitle("");
    setError("");
    setSelectedEvent(null);
    setShowTaskModal(true);
  };

  const handleSelectSlot = (slot) => {
    openTaskModal(slot);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();

    if (!taskTitle.trim() || !selectedSlot) return;

    try {
      setSaving(true);
      setError("");

      const result = await request(API_URL, {
        method: "POST",
        body: JSON.stringify({
          title: taskTitle.trim(),
          start: selectedSlot.start,
          end: selectedSlot.end,
        }),
      });

      setEvents((previous) => [...previous, result.event]);

      setShowTaskModal(false);
      setTaskTitle("");
      setSelectedSlot(null);
    } catch (err) {
      console.error("Calendar save error:", err);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!selectedEvent) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this study task?"
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await request(`${API_URL}/${selectedEvent.id}`, {
        method: "DELETE",
      });

      setEvents((previous) =>
        previous.filter((event) => event.id !== selectedEvent.id)
      );

      setSelectedEvent(null);
    } catch (err) {
      console.error("Calendar delete error:", err);
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const eventStyleGetter = () => ({
    style: {
      background:
        "linear-gradient(110deg, #2563eb 0%, #0891b2 100%)",
      border: "none",
      borderRadius: "8px",
      color: "#ffffff",
      padding: "4px 8px",
      fontWeight: 600,
      fontSize: "12px",
      boxShadow: "0 3px 9px rgba(37, 99, 235, 0.16)",
    },
  });

  const components = {
    toolbar: (props) => (
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-xl font-bold text-[#172b4d]">
            {moment(props.date).format("MMMM YYYY")}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Organise your learning schedule.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => props.onNavigate("TODAY")}
            className="rounded-xl border border-[#dbe5f2] bg-white px-4 py-2 text-sm font-semibold text-[#334b70] transition hover:bg-blue-50"
          >
            Today
          </button>

          <button
            onClick={() => props.onNavigate("PREV")}
            className="rounded-xl border border-[#dbe5f2] bg-white px-3 py-2 text-slate-600 hover:bg-blue-50"
          >
            ‹
          </button>

          <button
            onClick={() => props.onNavigate("NEXT")}
            className="rounded-xl border border-[#dbe5f2] bg-white px-3 py-2 text-slate-600 hover:bg-blue-50"
          >
            ›
          </button>

          <div className="flex rounded-xl border border-[#dbe5f2] bg-[#f4f7fc] p-1">
            {[
              ["month", Views.MONTH],
              ["week", Views.WEEK],
              ["day", Views.DAY],
              ["agenda", Views.AGENDA],
            ].map(([label, value]) => (
              <button
                key={value}
                onClick={() => props.onView(value)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                  props.view === value
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    ),
  };

  return (
    <section className="min-h-[600px] rounded-[24px] border border-[#e1e8f2] bg-white/90 p-4 shadow-[0_12px_40px_rgba(31,65,114,0.06)] sm:p-6">
      <style>{`
        .scholiqen-calendar .rbc-calendar {
          font-family: inherit;
          color: #334b70;
        }

        .scholiqen-calendar .rbc-header {
          padding: 12px 5px;
          border-bottom: 1px solid #e5ebf4;
          color: #64748b;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .scholiqen-calendar .rbc-month-view,
        .scholiqen-calendar .rbc-time-view,
        .scholiqen-calendar .rbc-agenda-view {
          border: 1px solid #e5ebf4;
          border-radius: 14px;
          overflow: hidden;
          background: #fff;
        }

        .scholiqen-calendar .rbc-day-bg,
        .scholiqen-calendar .rbc-month-row,
        .scholiqen-calendar .rbc-time-header-content,
        .scholiqen-calendar .rbc-time-content,
        .scholiqen-calendar .rbc-timeslot-group {
          border-color: #edf1f7;
        }

        .scholiqen-calendar .rbc-off-range-bg {
          background: #f8fafd;
        }

        .scholiqen-calendar .rbc-today {
          background: #eff6ff;
        }

        .scholiqen-calendar .rbc-date-cell {
          padding: 7px 9px;
          color: #475569;
          font-size: 13px;
        }

        .scholiqen-calendar .rbc-now .rbc-button-link {
          color: #2563eb;
          font-weight: 800;
        }

        .scholiqen-calendar .rbc-event {
          border: none;
          outline: none;
        }

        .scholiqen-calendar .rbc-event:focus {
          outline: 2px solid #93c5fd;
        }

        .scholiqen-calendar .rbc-show-more {
          color: #2563eb;
          font-size: 11px;
          font-weight: 700;
        }

        .scholiqen-calendar .rbc-time-gutter,
        .scholiqen-calendar .rbc-label {
          color: #94a3b8;
          font-size: 11px;
        }

        .scholiqen-calendar .rbc-agenda-date-cell,
        .scholiqen-calendar .rbc-agenda-time-cell {
          color: #64748b;
          padding: 12px;
        }

        .scholiqen-calendar .rbc-agenda-event-cell {
          color: #1e40af;
          padding: 12px;
          font-weight: 600;
        }

        .scholiqen-calendar .rbc-slot-selection {
          background: rgba(37,99,235,.12);
        }

        @media (max-width: 640px) {
          .scholiqen-calendar .rbc-toolbar {
            flex-wrap: wrap;
          }

          .scholiqen-calendar .rbc-month-view {
            min-height: 480px;
          }
        }
      `}</style>

      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-200">
            <CalendarDays size={23} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#172b4d]">
              My Calendar
            </h2>
            <p className="text-sm text-slate-500">
              Plan your study sessions and activities.
            </p>
          </div>
        </div>

        <button
          onClick={() => openTaskModal()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:-translate-y-0.5 hover:shadow-xl"
        >
          <Plus size={18} />
          Add Study Task
        </button>
      </div>

      {/* Summary */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <BookOpen size={16} className="text-blue-600" />
            Total tasks
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172b4d]">
            {events.length}
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50 to-white p-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <CalendarDays size={16} className="text-cyan-600" />
            This month
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172b4d]">
            {events.filter((event) =>
              moment(event.start).isSame(new Date(), "month")
            ).length}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Clock3 size={16} className="text-indigo-600" />
            Upcoming
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172b4d]">
            {events.filter(
              (event) => new Date(event.start) >= new Date()
            ).length}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Calendar */}
      <div className="scholiqen-calendar min-h-[550px]">
        {loading ? (
          <div className="flex min-h-[450px] items-center justify-center">
            <div className="text-center">
              <Loader2
                size={32}
                className="mx-auto animate-spin text-blue-600"
              />
              <p className="mt-3 text-sm text-slate-500">
                Loading your calendar...
              </p>
            </div>
          </div>
        ) : (
          <Calendar
            localizer={localizer}
            events={formattedEvents}
            startAccessor="start"
            endAccessor="end"
            titleAccessor="title"
            date={date}
            view={view}
            onNavigate={setDate}
            onView={setView}
            selectable
            popup
            resizable={false}
            onSelectSlot={handleSelectSlot}
            onSelectEvent={(event) => setSelectedEvent(event)}
            eventPropGetter={eventStyleGetter}
            components={components}
            style={{ height: 580 }}
          />
        )}
      </div>

      {/* Create Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10213b]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50 to-cyan-50 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-[#172b4d]">
                  Add Study Task
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add an activity to your calendar.
                </p>
              </div>

              <button
                onClick={() => setShowTaskModal(false)}
                className="rounded-xl p-2 text-slate-500 hover:bg-white hover:text-slate-800"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Task title
                </label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Mathematics revision"
                  required
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-[#f8fafd] px-4 py-3 text-sm text-[#172b4d] outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Start
                  </label>
                  <input
                    type="datetime-local"
                    value={moment(selectedSlot?.start).format("YYYY-MM-DDTHH:mm")}
                    onChange={(e) =>
                      setSelectedSlot((previous) => ({
                        ...previous,
                        start: new Date(e.target.value),
                      }))
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-[#f8fafd] px-3 py-3 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    End
                  </label>
                  <input
                    type="datetime-local"
                    value={moment(selectedSlot?.end).format("YYYY-MM-DDTHH:mm")}
                    onChange={(e) =>
                      setSelectedSlot((previous) => ({
                        ...previous,
                        end: new Date(e.target.value),
                      }))
                    }
                    required
                    className="w-full rounded-xl border border-slate-200 bg-[#f8fafd] px-3 py-3 text-sm text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || !taskTitle.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-3 font-semibold text-white shadow-lg shadow-blue-100 transition hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    Save Study Task
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Event Details Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10213b]/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50 to-cyan-50 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Calendar event
                </p>
                <h3 className="mt-1 text-lg font-bold text-[#172b4d]">
                  Task details
                </h3>
              </div>

              <button
                onClick={() => setSelectedEvent(null)}
                className="rounded-xl p-2 text-slate-500 hover:bg-white hover:text-slate-800"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <h4 className="text-xl font-bold text-[#172b4d]">
                {selectedEvent.title}
              </h4>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Starts
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172b4d]">
                  {moment(selectedEvent.start).format("dddd, MMMM D, YYYY")}
                </p>
                <p className="text-sm text-slate-600">
                  {moment(selectedEvent.start).format("h:mm A")}
                </p>

                <div className="my-3 border-t border-blue-100" />

                <p className="text-xs font-semibold uppercase text-slate-500">
                  Ends
                </p>
                <p className="mt-1 text-sm font-semibold text-[#172b4d]">
                  {moment(selectedEvent.end).format("dddd, MMMM D, YYYY")}
                </p>
                <p className="text-sm text-slate-600">
                  {moment(selectedEvent.end).format("h:mm A")}
                </p>
              </div>

              <button
                onClick={handleDeleteTask}
                disabled={deleting}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3 font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Trash2 size={18} />
                )}
                {deleting ? "Deleting..." : "Delete Study Task"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
