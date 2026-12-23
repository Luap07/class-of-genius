
import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  File,
  FileText,
  Image as ImageIcon,
  Loader2,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/$/, "");

const LESSONS_URL = `${API_BASE_URL}/api/academy/tutor/lessons`;

/* =========================================================
   CLASS LISTS
========================================================= */

const PRIMARY_GRADES = [
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
  "Primary 6",
];

const JSS_CLASSES = ["JSS 1", "JSS 2", "JSS 3"];
const SSS_CLASSES = ["SSS 1", "SSS 2", "SSS 3"];

/* =========================================================
   SUBJECTS
========================================================= */

const SUBJECTS = [
  "Mathematics",
  "English Language",
  "Basic Science",
  "Basic Technology",
  "Social Studies",
  "Civic Education",
  "Computer Studies",
  "Agricultural Science",
  "Home Economics",
  "Physical and Health Education",
  "Christian Religious Studies",
  "Islamic Religious Studies",
  "Biology",
  "Chemistry",
  "Physics",
  "Economics",
  "Government",
  "Geography",
  "Literature in English",
  "Commerce",
  "Accounting",
  "Further Mathematics",
  "French",
  "Data Processing",
  "History",
  "Technical Drawing",
  "Food and Nutrition",
  "Marketing",
  "Other",
];

/* =========================================================
   FILE TYPES
========================================================= */

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const MAX_FILE_SIZE = 250 * 1024 * 1024;
const MAX_FILES = 10;

/* =========================================================
   HELPERS
========================================================= */

const getStoredUser = () => {
  const keys = [
    "scholiqen_academy_user",
    "academy_user",
    "scholiqen_user",
    "user",
  ];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      const parsed = JSON.parse(raw);

      if (parsed) return parsed;
    } catch {
      // Continue checking other storage keys.
    }
  }

  return null;
};

const getTutorReference = () => {
  const user = getStoredUser();

  if (!user) return "";

  const reference =
    user.reference ||
    user.tutorReference ||
    user.tutor_reference ||
    user.academyReference ||
    user.academy_reference ||
    user.id ||
    user.user_id ||
    user.userId ||
    user.profile?.reference ||
    user.profile?.tutorReference ||
    user.profile?.tutor_reference ||
    user.tutor?.reference ||
    user.tutor?.tutorReference ||
    user.tutor?.tutor_reference ||
    "";

  return String(reference).trim();
};

const getTutorName = () => {
  const user = getStoredUser();

  if (!user) return "Tutor";

  return (
    user.name ||
    user.full_name ||
    user.fullName ||
    user.displayName ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.profile?.name ||
    "Tutor"
  );
};

const formatFileSize = (bytes) => {
  if (!bytes) return "0 B";

  const units = ["B", "KB", "MB", "GB"];

  const index = Math.floor(
    Math.log(bytes) / Math.log(1024)
  );

  return `${(
    bytes / Math.pow(1024, index)
  ).toFixed(index === 0 ? 0 : 1)} ${
    units[index] || "GB"
  }`;
};

const getFileIcon = (file) => {
  if (!file) return <File size={20} />;

  const type = file.type || "";
  const name = file.name || "";

  if (type.startsWith("video/")) {
    return <Video size={20} />;
  }

  if (type.startsWith("image/")) {
    return <ImageIcon size={20} />;
  }

  if (
    type === "application/pdf" ||
    name.toLowerCase().endsWith(".pdf")
  ) {
    return <FileText size={20} />;
  }

  if (
    type.includes("word") ||
    name.toLowerCase().endsWith(".doc") ||
    name.toLowerCase().endsWith(".docx")
  ) {
    return <FileText size={20} />;
  }

  return <File size={20} />;
};

const isAllowedFile = (file) => {
  if (!file) return false;

  const extension = file.name
    ?.split(".")
    .pop()
    ?.toLowerCase();

  const allowedExtensions = new Set([
    "pdf",
    "doc",
    "docx",
    "jpg",
    "jpeg",
    "png",
    "webp",
    "gif",
    "mp4",
    "webm",
    "mov",
  ]);

  if (
    file.type &&
    ALLOWED_MIME_TYPES.has(file.type)
  ) {
    return true;
  }

  return allowedExtensions.has(extension);
};

const getResponseMessage = (data, response) => {
  if (data?.error) return String(data.error);
  if (data?.message) return String(data.message);
  if (data?.details) return String(data.details);

  if (response) {
    return `Unable to create lesson. Server returned ${response.status} ${response.statusText}.`;
  }

  return "Unable to create lesson.";
};

const readResponse = async (response) => {
  const contentType =
    response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json().catch(() => ({}));
  }

  const text = await response.text().catch(() => "");

  return {
    success: response.ok,
    message: text,
  };
};

/* =========================================================
   REUSABLE STYLES
========================================================= */

const inputClass =
  "w-full rounded-xl border border-[#d5dfeb] bg-[#f8fafc] px-4 py-3 text-sm text-[#1e3552] placeholder:text-[#94a3b8] outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-500/10";

const labelClass =
  "mb-2 block text-sm font-semibold text-[#334e68]";

const sectionClass =
  "rounded-2xl border border-[#dce5ef] bg-white p-5 shadow-sm sm:p-6";

/* =========================================================
   COMPONENT
========================================================= */

export default function TutorCreateLesson() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    content: "",
    className: "",
    subject: "",
  });

  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const tutorName = useMemo(
    () => getTutorName(),
    []
  );

  /* =======================================================
     FORM CHANGE
  ======================================================= */

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  };

  /* =======================================================
     FILE SELECT
  ======================================================= */

  const handleFileSelect = (event) => {
    const selectedFiles = Array.from(
      event.target.files || []
    );

    if (!selectedFiles.length) return;

    setError("");
    setSuccess("");

    const invalidFiles = selectedFiles.filter(
      (file) => !isAllowedFile(file)
    );

    if (invalidFiles.length) {
      setError(
        `Unsupported file type: ${invalidFiles
          .map((file) => file.name)
          .join(", ")}`
      );

      event.target.value = "";
      return;
    }

    const tooLarge = selectedFiles.find(
      (file) => file.size > MAX_FILE_SIZE
    );

    if (tooLarge) {
      setError(
        `${tooLarge.name} is larger than the 250MB maximum file size.`
      );

      event.target.value = "";
      return;
    }

    const existingKeys = new Set(
      files.map(
        (file) =>
          `${file.name}-${file.size}-${file.lastModified}`
      )
    );

    const uniqueNewFiles = selectedFiles.filter(
      (file) =>
        !existingKeys.has(
          `${file.name}-${file.size}-${file.lastModified}`
        )
    );

    const combined = [
      ...files,
      ...uniqueNewFiles,
    ];

    if (combined.length > MAX_FILES) {
      setError(
        `You can upload a maximum of ${MAX_FILES} files.`
      );

      event.target.value = "";
      return;
    }

    setFiles((previous) => [
      ...previous,
      ...uniqueNewFiles,
    ]);

    event.target.value = "";
  };

  /* =======================================================
     REMOVE FILE
  ======================================================= */

  const removeFile = (index) => {
    setFiles((previous) =>
      previous.filter(
        (_file, fileIndex) => fileIndex !== index
      )
    );

    setError("");
    setSuccess("");
  };

  const clearFiles = () => {
    setFiles([]);
    setError("");
    setSuccess("");
  };

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validate = () => {
    if (!form.className.trim()) {
      return "Class is required.";
    }

    if (!form.subject.trim()) {
      return "Subject is required.";
    }

    if (!form.title.trim()) {
      return "Lesson title is required.";
    }

    if (!form.content.trim()) {
      return "Lesson content is required.";
    }

    return "";
  };

  /* =======================================================
     SUBMIT
  ======================================================= */

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const validationError = validate();

    if (validationError) {
      setError(validationError);
      return;
    }

    const tutorReference = getTutorReference();

    if (!tutorReference) {
      setError(
        "Tutor account information could not be found. Please log in again."
      );
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("reference", tutorReference);
      formData.append("tutorReference", tutorReference);
      formData.append("tutor_reference", tutorReference);

      formData.append("title", form.title.trim());
      formData.append(
        "description",
        form.description.trim()
      );
      formData.append("content", form.content.trim());
      formData.append("subject", form.subject.trim());
      formData.append(
        "class_name",
        form.className.trim()
      );
      formData.append(
        "className",
        form.className.trim()
      );
      formData.append("status", "published");

      files.forEach((file) => {
        formData.append("files", file, file.name);
      });

      console.log("Creating Academy lesson...");
      console.log("Lesson endpoint:", LESSONS_URL);
      console.log("Tutor reference:", tutorReference);
      console.log("Class:", form.className);
      console.log("Subject:", form.subject);
      console.log(
        "Files:",
        files.map((file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
        }))
      );

      const response = await fetch(LESSONS_URL, {
        method: "POST",
        body: formData,
      });

      const data = await readResponse(response);

      console.log("Lesson create response:", {
        status: response.status,
        ok: response.ok,
        data,
      });

      if (!response.ok) {
        throw new Error(
          getResponseMessage(data, response)
        );
      }

      if (data?.success === false) {
        throw new Error(
          getResponseMessage(data, response)
        );
      }

      setSuccess(
        data?.message || "Lesson created successfully."
      );

      setForm({
        title: "",
        description: "",
        content: "",
        className: "",
        subject: "",
      });

      setFiles([]);

      window.setTimeout(() => {
        navigate("/academy/tutor/lessons");
      }, 900);
    } catch (submitError) {
      console.error(
        "Create lesson error:",
        submitError
      );

      let message =
        submitError?.message ||
        "Unable to create lesson.";

      if (message === "Failed to fetch") {
        message =
          `Unable to connect to the Academy server at ${API_BASE_URL}. Make sure the backend is running and VITE_API_URL is correct.`;
      }

      setError(message);
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="min-h-screen bg-[#edf3f9] text-[#263b53]">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">

        {/* TOP BAR */}

        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">

            <button
              type="button"
              onClick={() =>
                navigate("/academy/tutor/lessons")
              }
              className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#dce5ef] bg-white text-[#52677f] shadow-sm transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#2563eb]"
              aria-label="Back to lessons"
            >
              <ArrowLeft size={19} />
            </button>

            <div>
              <div className="mb-1 flex items-center gap-2">
                <BookOpen
                  size={18}
                  className="text-[#2563eb]"
                />

                <span className="text-sm font-semibold text-[#2563eb]">
                  Academy Lessons
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-[#1e3552] sm:text-3xl">
                Create Lesson
              </h1>

              <p className="mt-1 text-sm text-[#718096]">
                Create a lesson for a specific class and subject.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#dce5ef] bg-white px-4 py-2.5 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#2563eb]">
              <BookOpen size={16} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                Tutor
              </p>

              <p className="max-w-[180px] truncate text-sm font-semibold text-[#1e3552]">
                {tutorName}
              </p>
            </div>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700">
            <X
              size={18}
              className="mt-0.5 shrink-0"
            />

            <div className="min-w-0 flex-1">
              <p className="font-semibold text-red-800">
                Unable to create lesson
              </p>

              <p className="mt-1 break-words text-red-700">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* SUCCESS */}

        {success && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-700">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0"
            />

            <span className="font-medium">
              {success}
            </span>
          </div>
        )}

        {/* FORM */}

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >

          {/* CLASS + SUBJECT */}

          <section className={sectionClass}>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-[#1e3552]">
                Lesson Assignment
              </h2>

              <p className="mt-1 text-sm text-[#718096]">
                Choose exactly which class and subject should receive this lesson.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">

              {/* CLASS */}

              <div>
                <label
                  htmlFor="className"
                  className={labelClass}
                >
                  Class
                  <span className="ml-1 text-[#2563eb]">*</span>
                </label>

                <select
                  id="className"
                  name="className"
                  value={form.className}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select class</option>

                  <optgroup label="Primary">
                    {PRIMARY_GRADES.map((grade) => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Junior Secondary">
                    {JSS_CLASSES.map((grade) => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Senior Secondary">
                    {SSS_CLASSES.map((grade) => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* SUBJECT */}

              <div>
                <label
                  htmlFor="subject"
                  className={labelClass}
                >
                  Subject
                  <span className="ml-1 text-[#2563eb]">*</span>
                </label>

                <select
                  id="subject"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select subject</option>

                  {SUBJECTS.map((subject) => (
                    <option key={subject} value={subject}>
                      {subject}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* LESSON INFORMATION */}

          <section className={sectionClass}>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-[#1e3552]">
                Lesson Information
              </h2>

              <p className="mt-1 text-sm text-[#718096]">
                Give students a clear title and introduction to the lesson.
              </p>
            </div>

            <div className="space-y-5">

              {/* TITLE */}

              <div>
                <label
                  htmlFor="title"
                  className={labelClass}
                >
                  Lesson title
                  <span className="ml-1 text-[#2563eb]">*</span>
                </label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Introduction to Quadratic Equations"
                  className={inputClass}
                  maxLength={200}
                  required
                />
              </div>

              {/* DESCRIPTION */}

              <div>
                <label
                  htmlFor="description"
                  className={labelClass}
                >
                  Short description
                </label>

                <textarea
                  id="description"
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Briefly explain what students will learn in this lesson..."
                  rows={4}
                  maxLength={1000}
                  className={`${inputClass} resize-y leading-6`}
                />

                <p className="mt-1.5 text-right text-xs text-[#94a3b8]">
                  {form.description.length}/1000
                </p>
              </div>
            </div>
          </section>

          {/* LESSON CONTENT */}

          <section className={sectionClass}>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-[#1e3552]">
                Lesson Content
              </h2>

              <p className="mt-1 text-sm text-[#718096]">
                Write the main lesson students will read and study.
              </p>
            </div>

            <div>
              <label
                htmlFor="content"
                className={labelClass}
              >
                Content
                <span className="ml-1 text-[#2563eb]">*</span>
              </label>

              <textarea
                id="content"
                name="content"
                value={form.content}
                onChange={handleChange}
                placeholder={`Write your lesson here...

You can include:
• Explanations
• Definitions
• Examples
• Worked solutions
• Important notes
• Study instructions`}
                rows={18}
                className={`${inputClass} resize-y px-4 py-4 leading-7`}
                required
              />

              <p className="mt-2 text-xs text-[#94a3b8]">
                The lesson content will be displayed to students when they open the lesson.
              </p>
            </div>
          </section>

          {/* LESSON RESOURCES */}

          <section className={sectionClass}>
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1e3552]">
                  Lesson Resources
                </h2>

                <p className="mt-1 text-sm text-[#718096]">
                  Attach PDFs, Word documents, images or videos for students.
                </p>
              </div>

              {files.length > 0 && (
                <button
                  type="button"
                  onClick={clearFiles}
                  className="inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 size={14} />
                  Remove all
                </button>
              )}
            </div>

            {/* UPLOAD AREA */}

            <button
              type="button"
              onClick={() =>
                fileInputRef.current?.click()
              }
              className="group flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#c6d5e5] bg-[#f8fafc] px-5 py-10 text-center transition hover:border-[#2563eb] hover:bg-blue-50/70"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-[#2563eb] transition group-hover:bg-blue-200">
                <Upload size={24} />
              </div>

              <p className="text-sm font-bold text-[#1e3552]">
                Upload lesson resources
              </p>

              <p className="mt-1 max-w-md text-xs leading-5 text-[#8292a5]">
                PDF, DOC, DOCX, JPG, PNG, WEBP, GIF, MP4, WEBM and MOV.
                Maximum 10 files and 250MB per file.
              </p>

              <span className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#d5dfeb] bg-white px-4 py-2 text-xs font-semibold text-[#34516e] shadow-sm transition group-hover:border-blue-200 group-hover:text-[#2563eb]">
                <Plus size={14} />
                Choose files
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* FILE LIST */}

            {files.length > 0 && (
              <div className="mt-5 space-y-2">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#334e68]">
                    Selected files
                  </p>

                  <p className="text-xs font-medium text-[#8292a5]">
                    {files.length}/10 files
                  </p>
                </div>

                {files.map((file, index) => (
                  <div
                    key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                    className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 transition hover:border-[#cbd8e6]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[#2563eb]">
                      {getFileIcon(file)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#334e68]">
                        {file.name}
                      </p>

                      <p className="mt-0.5 text-xs text-[#94a3b8]">
                        {formatFileSize(file.size)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#94a3b8] transition hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${file.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* PUBLISHING SUMMARY */}

          <section className="rounded-2xl border border-blue-100 bg-[#eff6ff] p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#2563eb] shadow-sm">
                <PlayCircle size={19} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-[#1e3552]">
                  Publishing this lesson
                </h3>

                <p className="mt-1 text-xs leading-5 text-[#647b94]">
                  Once created, the lesson is published and can be shown to students whose class and subject match the lesson.
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {form.className && (
                    <span className="rounded-full border border-[#d5dfeb] bg-white px-3 py-1 text-xs font-medium text-[#52677f]">
                      {form.className}
                    </span>
                  )}

                  {form.subject && (
                    <span className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-[#2563eb]">
                      {form.subject}
                    </span>
                  )}

                  {files.length > 0 && (
                    <span className="rounded-full border border-[#d5dfeb] bg-white px-3 py-1 text-xs font-medium text-[#52677f]">
                      {files.length} resource
                      {files.length !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* ACTIONS */}

          <div className="flex flex-col-reverse gap-3 border-t border-[#dce5ef] pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() =>
                navigate("/academy/tutor/lessons")
              }
              disabled={saving}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#d5dfeb] bg-white px-5 text-sm font-semibold text-[#52677f] shadow-sm transition hover:border-[#bdcad9] hover:bg-[#f8fafc] hover:text-[#1e3552] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={17} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1d4ed8] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                  />
                  Creating lesson...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Create Lesson
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
