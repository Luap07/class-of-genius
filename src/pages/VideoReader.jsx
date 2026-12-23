
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
  X,
  Clock,
  BookOpen,
  GraduationCap,
  PlayCircle,
  CalendarDays,
  ChevronRight,
  FileVideo,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

/* =========================================================
   CONFIG
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const ACADEMY_API_BASE = API_URL.endsWith("/api/academy")
  ? API_URL
  : API_URL.endsWith("/api")
    ? `${API_URL}/academy`
    : `${API_URL}/api/academy`;
    
const ACADEMY_TOKEN_KEYS = [
  "scholiqen_academy_token",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
];

const ACADEMY_USER_KEYS = [
  "scholiqen_academy_user",
  "scholiqen_user",
  "academy_user",
  "currentUser",
];

/* =========================================================
   HELPERS
========================================================= */

const resolveMediaUrl = (url) => {
  if (!url || typeof url !== "string") return "";

  const cleanUrl = url.trim();

  if (/^(https?:)?\/\//i.test(cleanUrl)) {
    return cleanUrl.startsWith("//")
      ? `https:${cleanUrl}`
      : cleanUrl;
  }

  if (
    cleanUrl.startsWith("blob:") ||
    cleanUrl.startsWith("data:")
  ) {
    return cleanUrl;
  }

  return `${API_URL}${cleanUrl.startsWith("/") ? "" : "/"}${cleanUrl}`;
};

const getResourceVideoUrl = (resource) => {
  if (!resource) return "";

  return (
    resource.file_url ||
    resource.fileUrl ||
    resource.videoUrl ||
    resource.video_url ||
    resource.youtube_url ||
    resource.youtubeUrl ||
    resource.url ||
    ""
  );
};

const getYouTubeVideoId = (url = "") => {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.replace("/", "").split("?")[0];
    }

    if (
      parsed.hostname.includes("youtube.com") ||
      parsed.hostname.includes("youtube-nocookie.com")
    ) {
      const watchId = parsed.searchParams.get("v");

      if (watchId) return watchId;

      const embedMatch = parsed.pathname.match(
        /\/(?:embed|shorts|live)\/([^/?]+)/
      );

      if (embedMatch) return embedMatch[1];
    }
  } catch {
    const fallbackMatch = url.match(
      /(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([^&?/\s]+)/
    );

    return fallbackMatch?.[1] || null;
  }

  return null;
};

const isYouTubeUrl = (url = "") =>
  /(?:youtube\.com|youtu\.be|youtube-nocookie\.com)/i.test(url);

const getYouTubeEmbedUrl = (url) => {
  const videoId = getYouTubeVideoId(url);

  if (!videoId) return "";

  return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`;
};

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(
    2,
    "0"
  )}`;
};

const getStorageKey = (id) =>
  `scholiqen-video-progress-${String(id || "")}`;

const formatDate = (date) => {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

/* =========================================================
   SMALL UI COMPONENT
========================================================= */

const InfoItem = ({ icon: Icon, label, value }) => {
  if (!value) return null;

  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <Icon className="h-4 w-4" />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-700">
          {value}
        </p>
      </div>
    </div>
  );
};

/* =========================================================
   COMPONENT
========================================================= */

const VideoReader = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);
  const requestRef = useRef(null);

  const [resource, setResource] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const [playbackRate, setPlaybackRate] = useState(1);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [savedProgress, setSavedProgress] = useState(0);
  const [completed, setCompleted] = useState(false);

  /* =========================================================
     ACADEMY AUTH
  ========================================================= */

  const getAcademyToken = useCallback(() => {
    try {
      for (const key of ACADEMY_TOKEN_KEYS) {
        const token = localStorage.getItem(key);

        if (token && token.trim()) {
          return token.trim();
        }
      }

      return "";
    } catch (err) {
      console.warn("Unable to read Academy token:", err);
      return "";
    }
  }, []);

  const getAcademyUser = useCallback(() => {
    try {
      for (const key of ACADEMY_USER_KEYS) {
        const rawUser = localStorage.getItem(key);

        if (!rawUser) continue;

        try {
          const parsed = JSON.parse(rawUser);

          if (parsed && typeof parsed === "object") {
            return parsed;
          }
        } catch {
          // Continue checking other possible user keys.
        }
      }

      return null;
    } catch (err) {
      console.warn("Unable to read Academy user:", err);
      return null;
    }
  }, []);

  /* =========================================================
     RESOURCE TYPE
  ========================================================= */

  const resourceSource = useMemo(
    () => getResourceVideoUrl(resource),
    [resource]
  );

  const isYouTube = useMemo(() => {
    if (!resource) return false;

    return (
      String(resource.resource_type || "").toLowerCase() === "youtube" ||
      isYouTubeUrl(resourceSource)
    );
  }, [resource, resourceSource]);

  /* =========================================================
     MEDIA URL
  ========================================================= */

  const mediaUrl = useMemo(() => {
    if (!resource || !resourceSource) return "";

    if (isYouTube) {
      return getYouTubeEmbedUrl(resourceSource);
    }

    return resolveMediaUrl(resourceSource);
  }, [resource, resourceSource, isYouTube]);

  const progressPercent = useMemo(() => {
    if (!duration) return 0;

    return Math.min(
      100,
      Math.max(0, (currentTime / duration) * 100)
    );
  }, [currentTime, duration]);

  /* =========================================================
     FETCH STUDENT RESOURCE
    ======================================================== */
const fetchResource = useCallback(async () => {
  if (requestRef.current) {
    requestRef.current.abort();
  }

  const controller = new AbortController();
  requestRef.current = controller;

  setLoading(true);
  setError("");
  setResource(null);

  try {
    if (!id) {
      throw new Error("No video resource ID was provided.");
    }

    const token = getAcademyToken();

    const academyUser = getAcademyUser();

    const userType = String(
      academyUser?.userType ||
        academyUser?.user_type ||
        academyUser?.role ||
        ""
    )
      .toLowerCase()
      .trim();

    const acceptedStudentTypes = [
      "",
      "student",
      "academy_student",
      "academystudent",
    ];

    if (!acceptedStudentTypes.includes(userType)) {
      throw new Error(
        "Please log in with your student account to watch this lesson."
      );
    }

    // Academy Lessons resource endpoint.
    // The resource ID must be academy_lesson_resources.id.
    const endpoint =
      `${ACADEMY_API_BASE}/student/lesson-resources/${encodeURIComponent(id)}`;

    console.log("SCHOLIQEN ACADEMY VIDEO REQUEST:", {
      resourceId: id,
      endpoint,
      hasToken: Boolean(token),
      userType,
    });

    const headers = {
      Accept: "application/json",
    };

    // The endpoint can receive these headers if the session has a token.
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      headers["x-academy-token"] = token;
    }

    const response = await fetch(endpoint, {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);

    if (response.status === 401) {
      throw new Error(
        "Your student authentication token is invalid or has expired. Please log in again."
      );
    }

    if (response.status === 403) {
      throw new Error(
        data?.message ||
          "You are not authorized to access this video."
      );
    }

    if (response.status === 404) {
      throw new Error(
        data?.message ||
          "This video could not be found. Make sure the resource belongs to a published lesson."
      );
    }

    if (!response.ok) {
      console.error("Academy video resource API error:", {
        status: response.status,
        endpoint,
        response: data,
      });

      throw new Error(
        data?.message ||
          data?.error ||
          `Failed to load video (${response.status}).`
      );
    }

    const item =
      data?.resource ||
      data?.data?.resource ||
      data?.data ||
      data;

    if (!item || item.id === undefined || item.id === null) {
      console.error(
        "Unexpected Academy video resource response:",
        data
      );

      throw new Error(
        "The server responded, but the video resource was not returned."
      );
    }

    const videoSource = getResourceVideoUrl(item);

    if (!videoSource) {
      throw new Error(
        "This resource does not have a valid video URL. Check the uploaded video file."
      );
    }

    console.log("SCHOLIQEN VIDEO RESOURCE LOADED:", {
      id: item.id,
      title: item.title,
      resourceType: item.resource_type || item.resourceType,
      videoSource,
    });

    setResource(item);
  } catch (err) {
    if (err.name === "AbortError") return;

    console.error("VideoReader error:", err);

    setError(
      err?.message || "Unable to load this video."
    );
  } finally {
    if (!controller.signal.aborted) {
      setLoading(false);
    }
  }
}, [id, getAcademyToken, getAcademyUser]);

/* =========================================================
     LOAD RESOURCE WHEN PAGE OPENS
  ========================================================= */

  useEffect(() => {
    fetchResource();

    return () => {
      if (requestRef.current) {
        requestRef.current.abort();
      }
    };
  }, [fetchResource]);

  /* =========================================================
     RESET PLAYER WHEN VIDEO CHANGES
  ========================================================= */

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setCompleted(false);
    setSavedProgress(0);
    setPlaybackRate(1);
    setShowSettings(false);

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [id]);

  /* =========================================================
     LOAD SAVED PROGRESS
  ========================================================= */

  useEffect(() => {
    if (!resource?.id) return;

    try {
      const saved = localStorage.getItem(
        getStorageKey(resource.id)
      );

      if (!saved) {
        setSavedProgress(0);
        setCurrentTime(0);
        return;
      }

      const parsed = Number(saved);

      if (Number.isFinite(parsed) && parsed > 0) {
        setSavedProgress(parsed);
        setCurrentTime(parsed);
      }
    } catch (err) {
      console.warn("Unable to restore video progress:", err);
    }
  }, [resource?.id]);

  /* =========================================================
     SAVE PROGRESS
  ========================================================= */

  const saveProgress = useCallback(
    (time) => {
      if (!resource?.id) return;

      try {
        const progress = Math.floor(time || 0);

        localStorage.setItem(
          getStorageKey(resource.id),
          String(progress)
        );

        setSavedProgress(progress);
      } catch (err) {
        console.warn("Unable to save video progress:", err);
      }
    },
    [resource?.id]
  );

  /* =========================================================
     VIDEO EVENTS
  ========================================================= */

  const handleLoadedMetadata = () => {
    const video = videoRef.current;

    if (!video) return;

    const videoDuration = video.duration;

    setDuration(
      Number.isFinite(videoDuration) ? videoDuration : 0
    );

    if (savedProgress > 0 && Number.isFinite(videoDuration)) {
      try {
        const resumeTime = Math.min(
          savedProgress,
          Math.max(0, videoDuration - 2)
        );

        video.currentTime = resumeTime;
        setCurrentTime(resumeTime);
      } catch (err) {
        console.warn("Unable to resume video:", err);
      }
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;

    if (!video) return;

    setCurrentTime(video.currentTime);
    saveProgress(video.currentTime);

    if (
      video.duration &&
      video.currentTime / video.duration >= 0.9
    ) {
      setCompleted(true);
    }
  };

  const handlePlay = () => setIsPlaying(true);
  const handlePause = () => setIsPlaying(false);

  const handleEnded = () => {
    setIsPlaying(false);
    setCompleted(true);

    if (resource?.id) {
      localStorage.removeItem(getStorageKey(resource.id));
      setSavedProgress(0);
    }
  };

  /* =========================================================
     VIDEO ERROR
  ========================================================= */

  const handleVideoError = (event) => {
    const mediaError = event?.currentTarget?.error;

    console.error("HTML video playback error:", mediaError);

    let message =
      "The video file could not be played. Check that the uploaded file exists and that the server can serve it.";

    if (mediaError?.code === 2) {
      message = "A network error occurred while loading the video.";
    } else if (mediaError?.code === 3) {
      message = "The video file could not be decoded.";
    } else if (mediaError?.code === 4) {
      message =
        "The video format is not supported or the video file URL is incorrect.";
    }

    setError(message);
  };

  /* =========================================================
     PLAY / PAUSE
  ========================================================= */

  const togglePlay = useCallback(async () => {
    const video = videoRef.current;

    if (!video) return;

    try {
      if (video.paused) {
        await video.play();
      } else {
        video.pause();
      }
    } catch (err) {
      console.error("Unable to play video:", err);
    }
  }, []);

  /* =========================================================
     SEEK
  ========================================================= */

  const seekTo = useCallback(
    (time) => {
      const video = videoRef.current;

      if (!video) return;

      const nextTime = Math.max(
        0,
        Math.min(time, video.duration || 0)
      );

      video.currentTime = nextTime;
      setCurrentTime(nextTime);
      saveProgress(nextTime);
    },
    [saveProgress]
  );

  const skipForward = useCallback(() => {
    seekTo(currentTime + 10);
  }, [currentTime, seekTo]);

  const skipBackward = useCallback(() => {
    seekTo(currentTime - 10);
  }, [currentTime, seekTo]);

  /* =========================================================
     VOLUME
  ========================================================= */

  const handleVolumeChange = (event) => {
    const value = Number(event.target.value);
    const video = videoRef.current;

    setVolume(value);
    setIsMuted(value === 0);

    if (video) {
      video.volume = value;
      video.muted = value === 0;
    }
  };

  const toggleMute = useCallback(() => {
    const video = videoRef.current;

    if (!video) return;

    if (video.muted || video.volume === 0) {
      video.muted = false;

      const restoredVolume = volume > 0 ? volume : 1;

      video.volume = restoredVolume;

      setVolume(restoredVolume);
      setIsMuted(false);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  }, [volume]);

  /* =========================================================
     PLAYBACK SPEED
  ========================================================= */

  const changePlaybackRate = (rate) => {
    const video = videoRef.current;

    if (!video) return;

    video.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSettings(false);
  };

  /* =========================================================
     FULLSCREEN
  ========================================================= */

  const toggleFullscreen = useCallback(async () => {
    const container = playerContainerRef.current;

    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen error:", err);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener(
      "fullscreenchange",
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        "fullscreenchange",
        handleFullscreenChange
      );
    };
  }, []);

  /* =========================================================
     KEYBOARD SHORTCUTS
  ========================================================= */

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        togglePlay();
      }

      if (event.key === "ArrowRight") {
        seekTo(currentTime + 5);
      }

      if (event.key === "ArrowLeft") {
        seekTo(currentTime - 5);
      }

      if (event.key.toLowerCase() === "m") {
        toggleMute();
      }

      if (event.key.toLowerCase() === "f") {
        toggleFullscreen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    currentTime,
    togglePlay,
    seekTo,
    toggleMute,
    toggleFullscreen,
  ]);

  /* =========================================================
     RESET
  ========================================================= */

  const restartVideo = () => {
    seekTo(0);

    const video = videoRef.current;

    if (video) {
      video.play().catch(() => {});
    }
  };

  /* =========================================================
     ERROR CLASSIFICATION
  ========================================================= */

  const isAuthError =
    error?.toLowerCase().includes("authentication") ||
    error?.toLowerCase().includes("token") ||
    error?.toLowerCase().includes("log in again") ||
    error?.toLowerCase().includes("student account") ||
    error?.toLowerCase().includes("student session");

  /* =========================================================
     LOADING
  ========================================================= */

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-5">
        <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-9 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
            <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
          </div>

          <h2 className="text-base font-bold text-slate-800">
            Preparing your lesson
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Please wait while we load your learning material.
          </p>
        </div>
      </div>
    );
  }

  /* =========================================================
     ERROR
  ========================================================= */

  if (error || !resource) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-5 py-10">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
            <X className="h-8 w-8 text-red-500" />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            Unable to load video
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            {error || "This video resource could not be found."}
          </p>

          {isAuthError && (
            <p className="mt-3 text-xs text-slate-400">
              Your Academy student session may have expired.
            </p>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={() => navigate(-1)}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Go Back
            </button>

            {isAuthError ? (
              <button
                onClick={() =>
                  navigate(
                    "/academy/student-enrollment-login",
                    { replace: true }
                  )
                }
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Student Login
              </button>
            ) : (
              <button
                onClick={fetchResource}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Try Again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     MAIN RENDER
  ========================================================= */

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
      {/* TOP NAVIGATION */}

      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-[1600px] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
            title="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20 sm:flex">
              <GraduationCap className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {resource.course_title || resource.subject || "Learning Centre"}
              </p>

              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                <span>My Learning</span>
                <ChevronRight className="h-3 w-3" />
                <span className="truncate text-slate-500">
                  {resource.topic_title || resource.topic || "Lesson"}
                </span>
              </div>
            </div>
          </div>

          {completed && (
            <div className="flex shrink-0 items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span className="hidden sm:inline">Completed</span>
            </div>
          )}
        </div>
      </header>

      {/* PAGE CONTENT */}

      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* BREADCRUMB */}

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>Academy</span>
              <ChevronRight className="h-3 w-3" />
              <span>Video lessons</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-blue-600">Now watching</span>
            </div>

            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Continue your learning
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Watch, learn and track your lesson progress.
            </p>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 shadow-sm md:flex">
            <BookOpen className="h-4 w-4 text-blue-500" />
            Learning resources
          </div>
        </div>

        {/* MAIN GRID */}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* LEFT: VIDEO AND LESSON INFORMATION */}

          <section className="min-w-0 space-y-5">
            {/* VIDEO PLAYER */}

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#080b12] shadow-[0_18px_55px_rgba(15,23,42,0.16)]">
              {/* PLAYER HEADER */}

              <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#10141e] px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 text-blue-400">
                    <FileVideo className="h-4 w-4" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                      Now playing
                    </p>

                    <p className="truncate text-xs font-semibold text-slate-200 sm:text-sm">
                      {resource.title}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isYouTube ? "YouTube" : "Video lesson"}
                </span>
              </div>

              {/* VIDEO AREA */}

              <div
                ref={playerContainerRef}
                className="group relative overflow-hidden bg-black"
              >
                <div className="relative aspect-video w-full bg-black">
                  {isYouTube ? (
                    mediaUrl ? (
                      <iframe
                        src={mediaUrl}
                        title={resource.title || "Video lesson"}
                        className="absolute inset-0 h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        Invalid YouTube URL
                      </div>
                    )
                  ) : (
                    <>
                      {mediaUrl ? (
                        <video
                          ref={videoRef}
                          src={mediaUrl}
                          className="h-full w-full object-contain"
                          playsInline
                          preload="metadata"
                          onLoadedMetadata={handleLoadedMetadata}
                          onTimeUpdate={handleTimeUpdate}
                          onPlay={handlePlay}
                          onPause={handlePause}
                          onEnded={handleEnded}
                          onError={handleVideoError}
                          onClick={togglePlay}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-400">
                          No video file is attached to this resource.
                        </div>
                      )}

                      {!isPlaying && mediaUrl && (
                        <button
                          onClick={togglePlay}
                          aria-label="Play video"
                          className="absolute left-1/2 top-1/2 flex h-[68px] w-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-blue-600 text-white shadow-[0_8px_35px_rgba(37,99,235,0.5)] transition duration-200 hover:scale-110 hover:bg-blue-500"
                        >
                          <Play className="ml-1 h-7 w-7 fill-current" />
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* PLAYER CONTROLS */}

                {!isYouTube && (
                  <div className="border-t border-white/10 bg-[#10141e] px-3 py-3 sm:px-5">
                    {/* TIMELINE */}

                    <div className="group/timeline relative mb-3">
                      <input
                        type="range"
                        min="0"
                        max={duration || 0}
                        step="0.1"
                        value={Math.min(currentTime, duration || 0)}
                        onChange={(event) =>
                          seekTo(Number(event.target.value))
                        }
                        aria-label="Video progress"
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-blue-500 transition-all"
                        style={{
                          background: `linear-gradient(to right, #3b82f6 ${progressPercent}%, rgba(255,255,255,0.15) ${progressPercent}%)`,
                        }}
                      />
                    </div>

                    <div className="flex items-center gap-1 sm:gap-2">
                      {/* PLAY / PAUSE */}

                      <button
                        onClick={togglePlay}
                        aria-label={isPlaying ? "Pause" : "Play"}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition hover:bg-white/10"
                      >
                        {isPlaying ? (
                          <Pause className="h-5 w-5" />
                        ) : (
                          <Play className="h-5 w-5 fill-current" />
                        )}
                      </button>

                      {/* BACKWARD */}

                      <button
                        onClick={skipBackward}
                        title="Back 10 seconds"
                        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>

                      {/* FORWARD */}

                      <button
                        onClick={skipForward}
                        title="Forward 10 seconds"
                        className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white sm:flex"
                      >
                        <RotateCw className="h-4 w-4" />
                      </button>

                      {/* TIME */}

                      <div className="ml-1 whitespace-nowrap text-[10px] font-medium tabular-nums text-slate-400 sm:text-xs">
                        <span className="text-white">
                          {formatTime(currentTime)}
                        </span>
                        <span className="mx-1">/</span>
                        {formatTime(duration)}
                      </div>

                      <div className="flex-1" />

                      {/* VOLUME */}

                      <button
                        onClick={toggleMute}
                        aria-label={isMuted ? "Unmute" : "Mute"}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="h-5 w-5" />
                        ) : (
                          <Volume2 className="h-5 w-5" />
                        )}
                      </button>

                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        aria-label="Volume"
                        className="hidden w-16 cursor-pointer accent-blue-500 sm:block"
                      />

                      {/* SETTINGS */}

                      <div className="relative">
                        <button
                          onClick={() =>
                            setShowSettings((value) => !value)
                          }
                          aria-label="Playback settings"
                          className={`flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-white/10 hover:text-white ${
                            showSettings
                              ? "bg-white/10 text-blue-400"
                              : "text-slate-300"
                          }`}
                        >
                          <Settings className="h-5 w-5" />
                        </button>

                        {showSettings && (
                          <div className="absolute bottom-12 right-0 z-40 w-48 overflow-hidden rounded-xl border border-white/10 bg-[#171d2a] p-2 shadow-2xl">
                            <div className="px-3 py-2">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                Playback speed
                              </p>
                            </div>

                            {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                              (rate) => (
                                <button
                                  key={rate}
                                  onClick={() =>
                                    changePlaybackRate(rate)
                                  }
                                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                                    playbackRate === rate
                                      ? "bg-blue-500/15 text-blue-300"
                                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                                  }`}
                                >
                                  <span>
                                    {rate === 1 ? "Normal" : `${rate}×`}
                                  </span>

                                  {playbackRate === rate && (
                                    <CheckCircle2 className="h-4 w-4" />
                                  )}
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>

                      {/* FULLSCREEN */}

                      <button
                        onClick={toggleFullscreen}
                        aria-label="Toggle fullscreen"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
                      >
                        {isFullscreen ? (
                          <Minimize className="h-5 w-5" />
                        ) : (
                          <Maximize className="h-5 w-5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* YOUTUBE CONTROLS NOTE */}

                {isYouTube && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#10141e] px-4 py-3">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <ExternalLink className="h-4 w-4" />
                      Playback controls are provided by YouTube.
                    </div>

                    <a
                      href={resourceSource}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-blue-500"
                    >
                      Watch on YouTube
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* LESSON TITLE AND DETAILS */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                      {isYouTube ? "YouTube lesson" : "Video lesson"}
                    </span>

                    {(resource.topic_title || resource.topic) && (
                      <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[10px] font-semibold text-slate-600">
                        {resource.topic_title || resource.topic}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-2xl">
                    {resource.title}
                  </h2>

                  {(resource.course_title || resource.subject) && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                      <BookOpen className="h-4 w-4 text-blue-500" />
                      {resource.course_title || resource.subject}
                    </p>
                  )}
                </div>

                {completed && (
                  <div className="flex shrink-0 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Completed
                  </div>
                )}
              </div>

              <div className="my-5 border-t border-slate-100" />

              {/* LESSON META */}

              <div className="grid gap-5 sm:grid-cols-2">
                <InfoItem
                  icon={BookOpen}
                  label="Course"
                  value={resource.course_title || resource.subject}
                />

                <InfoItem
                  icon={GraduationCap}
                  label="Topic"
                  value={resource.topic_title || resource.topic}
                />

                <InfoItem
                  icon={CalendarDays}
                  label="Uploaded"
                  value={formatDate(resource.created_at)}
                />

                <InfoItem
                  icon={Clock}
                  label="Duration"
                  value={duration ? formatTime(duration) : "Video lesson"}
                />
              </div>

              {/* DESCRIPTION */}

              {resource.description && (
                <>
                  <div className="my-5 border-t border-slate-100" />

                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      About this lesson
                    </h3>

                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-500">
                      {resource.description}
                    </p>
                  </div>
                </>
              )}

              {/* RESUME */}

              {!isYouTube && savedProgress > 0 && !completed && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                      <PlayCircle className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-slate-800">
                        Pick up where you stopped
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        Last position: {formatTime(savedProgress)}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => seekTo(savedProgress)}
                    className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
                  >
                    Resume lesson
                  </button>
                </div>
              )}

              {/* COMPLETION */}

              {completed && (
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-emerald-800">
                      Lesson completed!
                    </p>

                    <p className="mt-1 text-xs text-emerald-700/80">
                      You have watched at least 90% of this lesson.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT: COURSE SIDEBAR */}

          <aside className="space-y-5">
            {/* COURSE OVERVIEW */}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="relative overflow-hidden bg-[#142b50] p-5 text-white">
                <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-blue-400/10" />
                <div className="absolute -bottom-12 right-16 h-28 w-28 rounded-full bg-blue-300/10" />

                <div className="relative">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                    <GraduationCap className="h-6 w-6 text-blue-200" />
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">
                    Your learning space
                  </p>

                  <h3 className="mt-2 text-lg font-extrabold leading-snug">
                    {resource.course_title || resource.subject || "Video lesson"}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-blue-100/70">
                    Stay focused and make progress with every lesson.
                  </p>
                </div>
              </div>

              <div className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Current lesson progress
                  </span>

                  <span className="text-sm font-extrabold text-blue-600">
                    {isYouTube ? "—" : `${Math.round(progressPercent)}%`}
                  </span>
                </div>

                {!isYouTube && (
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{
                        width: `${progressPercent}%`,
                      }}
                    />
                  </div>
                )}

                <div className="mt-5 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    {completed ? "Status" : "Learning status"}
                  </span>

                  <span
                    className={`font-bold ${
                      completed ? "text-emerald-600" : "text-blue-600"
                    }`}
                  >
                    {completed ? "Completed" : "In progress"}
                  </span>
                </div>

                <button
                  onClick={() => {
                    if (isYouTube) {
                      if (resourceSource) {
                        window.open(
                          resourceSource,
                          "_blank",
                          "noopener,noreferrer"
                        );
                      }
                    } else {
                      restartVideo();
                    }
                  }}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700"
                >
                  {isYouTube ? (
                    <ExternalLink className="h-4 w-4" />
                  ) : (
                    <RotateCcw className="h-4 w-4" />
                  )}

                  {isYouTube ? "Open YouTube Player" : "Restart Lesson"}
                </button>
              </div>
            </div>

            {/* LESSON DETAILS */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <BookOpen className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Lesson details
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-400">
                    Information about this material
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <InfoItem
                  icon={BookOpen}
                  label="Course"
                  value={resource.course_title || resource.subject || "Not specified"}
                />

                <div className="border-t border-slate-100" />

                <InfoItem
                  icon={GraduationCap}
                  label="Topic"
                  value={resource.topic_title || resource.topic || "Not specified"}
                />

                <div className="border-t border-slate-100" />

                <InfoItem
                  icon={FileVideo}
                  label="Material type"
                  value={isYouTube ? "YouTube video" : "Uploaded video"}
                />

                {resource.created_at && (
                  <>
                    <div className="border-t border-slate-100" />

                    <InfoItem
                      icon={CalendarDays}
                      label="Date added"
                      value={formatDate(resource.created_at)}
                    />
                  </>
                )}
              </div>
            </div>

            {/* PLAYER SHORTCUTS */}

            {!isYouTube && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <Settings className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Player shortcuts
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-400">
                      Control your video easily
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {[
                    { label: "Play / Pause", key: "Space" },
                    { label: "Rewind", key: "←" },
                    { label: "Forward", key: "→" },
                    { label: "Mute / Unmute", key: "M" },
                    { label: "Fullscreen", key: "F" },
                  ].map((shortcut) => (
                    <div
                      key={shortcut.label}
                      className="flex items-center justify-between"
                    >
                      <span className="text-xs font-medium text-slate-500">
                        {shortcut.label}
                      </span>

                      <kbd className="min-w-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-center text-[11px] font-bold text-slate-600">
                        {shortcut.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BACK TO RESOURCES */}

            <button
              onClick={() => navigate(-1)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Resources
            </button>
          </aside>
        </div>

        {/* BOTTOM LEARNING NOTE */}

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>

            <div>
              <p className="text-sm font-bold text-slate-800">
                Keep learning with Scholiqen
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Take your time, understand each lesson and continue building
                your knowledge.
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate(-1)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-blue-700 shadow-sm transition hover:bg-blue-100"
          >
            Explore lessons
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </main>
    </div>
  );
};

export default VideoReader;
