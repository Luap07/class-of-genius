
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Users,
  User,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Crown,
  RefreshCw,
  Search,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const TOKEN_KEYS = [
  "scholiqen_academy_token",
  "scholiqen_token",
  "tutor_token",
  "access_token",
  "auth_token",
  "token",
];

const USER_KEYS = [
  "scholiqen_academy_user",
  "academy_user",
  "tutor_user",
  "user",
];

const clean = (value) => String(value ?? "").trim();

const readStoredUser = () => {
  for (const key of USER_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;

      const parsed = JSON.parse(raw);

      if (parsed && typeof parsed === "object") {
        return parsed.user || parsed.data?.user || parsed;
      }
    } catch {
      // Ignore invalid stored JSON.
    }
  }

  return {};
};

const getAuthToken = () => {
  for (const key of TOKEN_KEYS) {
    const value = clean(localStorage.getItem(key));

    if (!value) continue;

    try {
      const parsed = JSON.parse(value);

      if (typeof parsed === "string") return parsed;

      if (parsed && typeof parsed === "object") {
        const token =
          parsed.token ||
          parsed.accessToken ||
          parsed.access_token;

        if (token) return clean(token);
      }
    } catch {
      return value;
    }
  }

  return "";
};

const getTutorReference = (providedReference) => {
  if (providedReference) return clean(providedReference);

  const user = readStoredUser();

  return clean(
    user.tutor_reference ||
      user.tutorReference ||
      user.reference ||
      user.tutor_ref ||
      user.tutorRef ||
      user.application_reference ||
      user.applicationReference
  );
};

const getParticipantId = (participant) =>
  String(
    participant?.id ||
      participant?.enrollment_id ||
      participant?.enrollmentId ||
      participant?.student_id ||
      participant?.studentId ||
      `${participant?.student_name || participant?.name || "participant"}`
  );

const getParticipantName = (participant) =>
  participant?.student_name ||
  participant?.studentName ||
  participant?.name ||
  participant?.full_name ||
  participant?.fullName ||
  "Student";

const getParticipantRole = (participant) =>
  String(participant?.role || "student").toLowerCase();

const getPresence = (participant) => {
  if (participant?.is_present !== undefined) {
    return Boolean(participant.is_present);
  }

  if (participant?.isPresent !== undefined) {
    return Boolean(participant.isPresent);
  }

  return !participant?.left_at && !participant?.leftAt;
};

const getResponseMessage = (data, fallback) => {
  if (typeof data === "string" && data.trim()) {
    return data;
  }

  return (
    data?.message ||
    data?.error ||
    data?.details ||
    data?.data?.message ||
    data?.data?.error ||
    fallback
  );
};

export default function ParticipantsPanel({
  liveClassId,
  tutorReference,
  tutorName = "Tutor",
  participants = [],
  onParticipantUpdate,
}) {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [localParticipants, setLocalParticipants] = useState(
    Array.isArray(participants) ? participants : []
  );

  const [error, setError] = useState("");

  useEffect(() => {
    setLocalParticipants(
      Array.isArray(participants) ? participants : []
    );
  }, [participants]);

  const refreshParticipants = useCallback(async () => {
    if (!liveClassId) {
      setError("Live class ID is missing.");
      return;
    }

    try {
      setRefreshing(true);
      setError("");

      const token = getAuthToken();
      const reference = getTutorReference(tutorReference);

      const headers = {
        Accept: "application/json",
      };

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      if (reference) {
        headers["x-tutor-reference"] = reference;
        headers["x-tutor-ref"] = reference;
        headers["x-academy-tutor-reference"] = reference;
      }

      const response = await fetch(
        `${API_BASE_URL}/api/academy/tutor/live-classes/${encodeURIComponent(
          liveClassId
        )}/participants`,
        {
          method: "GET",
          headers,
          credentials: "include",
        }
      );

      const responseText = await response.text();

      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        data = { message: responseText };
      }

      if (!response.ok) {
        const message = getResponseMessage(
          data,
          `Unable to load participants (${response.status})`
        );

        throw new Error(
          `${message} [HTTP ${response.status}]`
        );
      }

      const incoming =
        data?.participants ||
        data?.data?.participants ||
        data?.data?.rows ||
        data?.rows ||
        data?.data ||
        [];

      if (!Array.isArray(incoming)) {
        throw new Error(
          "The participants endpoint returned an invalid response."
        );
      }

      setLocalParticipants(incoming);

      if (onParticipantUpdate) {
        incoming.forEach((participant) => {
          onParticipantUpdate(participant);
        });
      }
    } catch (err) {
      console.error("PARTICIPANTS ERROR:", err);
      setError(
        err?.message || "Unable to load participants."
      );
    } finally {
      setRefreshing(false);
    }
  }, [liveClassId, tutorReference, onParticipantUpdate]);

  const filteredParticipants = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return localParticipants;

    return localParticipants.filter((participant) =>
      getParticipantName(participant)
        .toLowerCase()
        .includes(query)
    );
  }, [localParticipants, search]);

  const onlineParticipants = useMemo(
    () => localParticipants.filter(getPresence),
    [localParticipants]
  );

  const offlineParticipants = useMemo(
    () => localParticipants.filter(
      (participant) => !getPresence(participant)
    ),
    [localParticipants]
  );

  const studentParticipants = useMemo(
    () =>
      filteredParticipants.filter((participant) => {
        const role = getParticipantRole(participant);

        return (
          role !== "tutor" &&
          role !== "teacher" &&
          role !== "admin"
        );
      }),
    [filteredParticipants]
  );

  const onlineStudents = useMemo(
    () =>
      onlineParticipants.filter((participant) => {
        const role = getParticipantRole(participant);

        return (
          role !== "tutor" &&
          role !== "teacher" &&
          role !== "admin"
        );
      }),
    [onlineParticipants]
  );

  const renderParticipant = (participant) => {
    const name = getParticipantName(participant);
    const role = getParticipantRole(participant);

    const isTutor =
      role === "tutor" ||
      role === "teacher" ||
      role === "admin";

    const isPresent = getPresence(participant);

    const cameraOn =
      participant?.camera_on ??
      participant?.cameraOn ??
      false;

    const micOn =
      participant?.mic_on ??
      participant?.micOn ??
      false;

    return (
      <div
        key={getParticipantId(participant)}
        className="
          flex items-center gap-3 px-4 py-3
          border-b border-white/[0.06]
          last:border-b-0
          hover:bg-white/[0.035]
          transition-colors duration-200
        "
      >
        <div className="relative flex-shrink-0">
          <div
            className={`
              w-10 h-10 rounded-full
              flex items-center justify-center
              border
              ${
                isTutor
                  ? "bg-indigo-500/15 text-indigo-300 border-indigo-400/20"
                  : "bg-white/[0.06] text-slate-300 border-white/10"
              }
            `}
          >
            {isTutor ? (
              <Crown size={18} />
            ) : (
              <User size={18} />
            )}
          </div>

          <span
            className={`
              absolute right-0 bottom-0
              w-3 h-3 rounded-full
              border-2 border-slate-950
              ${
                isPresent
                  ? "bg-emerald-400"
                  : "bg-slate-500"
              }
            `}
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium text-sm text-white truncate">
              {name}
            </p>

            {isTutor && (
              <span
                className="
                  text-[9px]
                  px-1.5 py-0.5
                  rounded-md
                  bg-indigo-500/15
                  border border-indigo-400/20
                  text-indigo-300
                  font-bold
                  tracking-wide
                "
              >
                TUTOR
              </span>
            )}
          </div>

          <p className="text-xs text-slate-500 mt-0.5">
            {isPresent ? "Present" : "Left class"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-slate-500">
          {isPresent && (
            <>
              {micOn ? (
                <Mic
                  size={15}
                  className="text-emerald-400"
                />
              ) : (
                <MicOff size={15} />
              )}

              {cameraOn ? (
                <Video
                  size={15}
                  className="text-emerald-400"
                />
              ) : (
                <VideoOff size={15} />
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="
        h-full
        flex flex-col
        bg-slate-950/95
        text-white
      "
    >
      <div
        className="
          px-4 py-4
          border-b border-white/[0.07]
          bg-white/[0.015]
          backdrop-blur-xl
        "
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div
                className="
                  w-8 h-8
                  rounded-lg
                  bg-indigo-500/10
                  border border-indigo-400/15
                  flex items-center justify-center
                "
              >
                <Users
                  size={17}
                  className="text-indigo-300"
                />
              </div>

              <h3 className="font-semibold text-white">
                Participants
              </h3>

              <span
                className="
                  px-2 py-0.5
                  rounded-full
                  bg-indigo-500/10
                  border border-indigo-400/15
                  text-indigo-300
                  text-xs
                  font-semibold
                "
              >
                {localParticipants.length}
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-2">
              {onlineParticipants.length} currently in class
            </p>
          </div>

          <button
            type="button"
            onClick={refreshParticipants}
            disabled={refreshing}
            className="
              p-2
              rounded-lg
              bg-white/[0.04]
              border border-white/[0.07]
              hover:bg-white/[0.08]
              hover:border-white/[0.12]
              text-slate-400
              hover:text-white
              disabled:opacity-50
              transition-all
            "
            title="Refresh participants"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
        </div>

        <div className="relative mt-4">
          <Search
            size={16}
            className="
              absolute
              left-3
              top-1/2
              -translate-y-1/2
              text-slate-500
            "
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search participants..."
            className="
              w-full
              pl-9 pr-3
              py-2.5
              text-sm
              text-white
              placeholder:text-slate-600
              bg-white/[0.035]
              border border-white/[0.08]
              rounded-xl
              outline-none
              focus:border-indigo-400/40
              focus:ring-2
              focus:ring-indigo-500/10
              transition-all
            "
          />
        </div>
      </div>

      {error && (
        <div
          className="
            mx-4 mt-3
            px-3 py-2.5
            rounded-xl
            bg-red-500/10
            border border-red-400/15
            text-red-300
            text-xs
          "
        >
          <p>{error}</p>

          <button
            type="button"
            onClick={refreshParticipants}
            disabled={refreshing}
            className="
              mt-2
              text-red-200
              underline
              underline-offset-2
              disabled:opacity-50
            "
          >
            Try again
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pt-5 pb-2">
          <p
            className="
              text-[10px]
              uppercase
              tracking-[0.14em]
              font-bold
              text-slate-600
            "
          >
            Instructor
          </p>
        </div>

        <div>
          {renderParticipant({
            id: `tutor-${tutorReference || "current"}`,
            enrollment_id: tutorReference,
            student_name: tutorName,
            role: "tutor",
            is_present: true,
            mic_on: true,
            camera_on: true,
          })}
        </div>

        <div className="px-4 pt-6 pb-2">
          <div className="flex items-center justify-between">
            <p
              className="
                text-[10px]
                uppercase
                tracking-[0.14em]
                font-bold
                text-slate-600
              "
            >
              Students
            </p>

            <span className="text-xs text-slate-500">
              {onlineStudents.length} online
            </span>
          </div>
        </div>

        {studentParticipants.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div
              className="
                w-14 h-14
                mx-auto
                rounded-2xl
                bg-white/[0.04]
                border border-white/[0.07]
                flex items-center justify-center
                text-slate-600
              "
            >
              <Users size={22} />
            </div>

            <p className="mt-4 text-sm font-medium text-slate-300">
              No students found
            </p>

            <p className="mt-1.5 text-xs text-slate-600">
              Students who join this class will appear here.
            </p>
          </div>
        ) : (
          <div>
            {studentParticipants.map(renderParticipant)}
          </div>
        )}

        {offlineParticipants.length > 0 && (
          <div className="px-4 pt-6 pb-4">
            <div
              className="
                rounded-xl
                bg-white/[0.025]
                border border-white/[0.06]
                px-3 py-3
              "
            >
              <p
                className="
                  text-[10px]
                  uppercase
                  tracking-[0.14em]
                  font-bold
                  text-slate-600
                "
              >
                Attendance
              </p>

              <p className="text-xs text-slate-500 mt-1.5">
                {offlineParticipants.length} participant
                {offlineParticipants.length !== 1 ? "s" : ""}{" "}
                have left the class.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
