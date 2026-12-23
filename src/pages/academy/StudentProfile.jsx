
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion } from "framer-motion";

import {
  Bell,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  ImagePlus,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  User,
  X,
} from "lucide-react";

import { useOutletContext } from "react-router-dom";

/* =========================================================
   HELPERS
========================================================= */

const readStoredStudent = () => {
  const keys = [
    "scholiqen_academy_user",
    "scholiqen_student",
    "academyStudent",
    "student",
    "scholiqen_user",
  ];

  for (const key of keys) {
    try {
      const stored = localStorage.getItem(key);

      if (stored) {
        const parsed = JSON.parse(stored);

        if (parsed && typeof parsed === "object") {
          return parsed;
        }
      }
    } catch {
      // Continue checking other storage keys.
    }
  }

  return {};
};

const getValue = (object, keys, fallback = "") => {
  for (const key of keys) {
    if (
      object?.[key] !== undefined &&
      object?.[key] !== null &&
      String(object[key]).trim() !== ""
    ) {
      return String(object[key]);
    }
  }

  return fallback;
};

const getProfileImage = (student = {}) => {
  return getValue(student, [
    "profileImage",
    "profile_image",
    "avatar",
    "avatarUrl",
    "avatar_url",
    "photo",
    "photoUrl",
    "photo_url",
    "image",
    "imageUrl",
    "image_url",
  ]);
};

const getProfileForm = (student = {}) => ({
  firstName: getValue(student, [
    "firstName",
    "first_name",
  ]),

  lastName: getValue(student, [
    "lastName",
    "last_name",
  ]),

  email: getValue(student, ["email"]),

  phone: getValue(student, [
    "phone",
    "phoneNumber",
    "phone_number",
  ]),

  dateOfBirth: getValue(student, [
    "dateOfBirth",
    "date_of_birth",
    "dob",
  ]).slice(0, 10),

  gender: getValue(student, ["gender"]),

  address: getValue(student, [
    "address",
    "homeAddress",
    "home_address",
  ]),

  school: getValue(student, [
    "school",
    "schoolName",
    "school_name",
  ]),

  grade: getValue(student, [
    "grade",
    "class",
    "level",
  ]),
});

/* =========================================================
   SAVE STUDENT LOCALLY
========================================================= */

const saveStudentLocally = (updatedStudent) => {
  const storageKeys = [
    "scholiqen_academy_user",
    "scholiqen_student",
    "academyStudent",
    "student",
    "scholiqen_user",
  ];

  let saved = false;

  storageKeys.forEach((key) => {
    try {
      if (localStorage.getItem(key)) {
        localStorage.setItem(
          key,
          JSON.stringify(updatedStudent)
        );

        saved = true;
      }
    } catch (error) {
      console.error(
        `Unable to update ${key}:`,
        error
      );
    }
  });

  if (!saved) {
    try {
      localStorage.setItem(
        "scholiqen_academy_user",
        JSON.stringify(updatedStudent)
      );
    } catch (error) {
      console.error(
        "Unable to save student profile:",
        error
      );

      throw new Error(
        "Your browser could not save this profile. Try using a smaller image."
      );
    }
  }
};

/* =========================================================
   NOTIFY STUDENT DASHBOARD
========================================================= */

const notifyStudentProfileUpdated = (updatedStudent) => {
  window.dispatchEvent(
    new CustomEvent("student-profile-updated", {
      detail: updatedStudent,
    })
  );
};

/* =========================================================
   COMPRESS PROFILE IMAGE
========================================================= */

const compressProfileImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(
        new Error("Unable to read the selected image.")
      );
    };

    reader.onload = () => {
      const image = new window.Image();

      image.onerror = () => {
        reject(
          new Error("The selected image could not be opened.")
        );
      };

      image.onload = () => {
        try {
          const MAX_DIMENSION = 600;

          let width = image.width;
          let height = image.height;

          if (!width || !height) {
            reject(
              new Error("Invalid image dimensions.")
            );
            return;
          }

          const scale = Math.min(
            1,
            MAX_DIMENSION / Math.max(width, height)
          );

          width = Math.round(width * scale);
          height = Math.round(height * scale);

          const canvas = document.createElement("canvas");

          canvas.width = width;
          canvas.height = height;

          const context = canvas.getContext("2d");

          if (!context) {
            reject(
              new Error(
                "Image processing is not supported by this browser."
              )
            );
            return;
          }

          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, width, height);

          context.drawImage(
            image,
            0,
            0,
            width,
            height
          );

          const compressedImage = canvas.toDataURL(
            "image/jpeg",
            0.78
          );

          resolve(compressedImage);
        } catch (error) {
          reject(
            new Error("Unable to process this image.")
          );
        }
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
};

/* =========================================================
   COMPONENT
========================================================= */

export default function StudentProfile() {
  const outletContext = useOutletContext();

  const contextStudent = outletContext?.student || null;

  const imageInputRef = useRef(null);

  const [student, setStudent] = useState(
    () => contextStudent || readStoredStudent()
  );

  const [isEditing, setIsEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState("");

  const [profileImage, setProfileImage] = useState(
    () =>
      getProfileImage(
        contextStudent || readStoredStudent()
      )
  );

  const [form, setForm] = useState(() =>
    getProfileForm(
      contextStudent || readStoredStudent()
    )
  );

  /* =========================================================
     SYNC STUDENT DATA
  ========================================================= */

  useEffect(() => {
    const currentStudent =
      contextStudent || readStoredStudent();

    setStudent(currentStudent);
    setForm(getProfileForm(currentStudent));
    setProfileImage(getProfileImage(currentStudent));
  }, [contextStudent]);

  /* =========================================================
     STUDENT DETAILS
  ========================================================= */

  const firstName = getValue(
    student,
    ["firstName", "first_name"],
    form.firstName || "Student"
  );

  const lastName = getValue(
    student,
    ["lastName", "last_name"],
    form.lastName
  );

  const fullName =
    getValue(
      student,
      ["fullName", "full_name", "name"],
      `${firstName} ${lastName}`.trim()
    ) || "Student";

  const email = getValue(
    student,
    ["email"],
    form.email || "Not provided"
  );

  const reference = getValue(
    student,
    [
      "reference",
      "studentReference",
      "student_reference",
      "enrollmentReference",
      "enrollment_reference",
    ],
    "SCH-STUDENT"
  );

  const accountStatus = getValue(
    student,
    [
      "accountStatus",
      "account_status",
      "status",
    ],
    "Active"
  );

  const enrollmentStatus = getValue(
    student,
    [
      "enrollmentStatus",
      "enrollment_status",
    ],
    "Verified"
  );

  const initials = useMemo(() => {
    const parts = fullName
      .split(" ")
      .filter(Boolean);

    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${
      parts[parts.length - 1][0]
    }`.toUpperCase();
  }, [fullName]);

  /* =========================================================
     FORM HANDLERS
  ========================================================= */

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  /* =========================================================
     IMAGE UPLOAD
  ========================================================= */

  const handleImageSelect = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setImageError("");
    setSaved(false);

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setImageError(
        "Please select a JPG, PNG, WEBP or GIF image."
      );

      event.target.value = "";
      return;
    }

    const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;

    if (file.size > MAX_UPLOAD_SIZE) {
      setImageError(
        "Your image is too large. Please choose an image below 10MB."
      );

      event.target.value = "";
      return;
    }

    try {
      setImageUploading(true);

      const compressedImage =
        await compressProfileImage(file);

      const updatedStudent = {
        ...student,
        profileImage: compressedImage,
        profile_image: compressedImage,
        avatar: compressedImage,
      };

      saveStudentLocally(updatedStudent);
      notifyStudentProfileUpdated(updatedStudent);

      setStudent(updatedStudent);
      setProfileImage(compressedImage);

      setImageError("");
    } catch (error) {
      console.error(
        "Profile image upload error:",
        error
      );

      setImageError(
        error?.message ||
        "Unable to upload your profile picture."
      );
    } finally {
      setImageUploading(false);

      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    }
  };

  /* =========================================================
     REMOVE PROFILE IMAGE
  ========================================================= */

  const handleRemoveImage = () => {
    try {
      const updatedStudent = {
        ...student,
        profileImage: "",
        profile_image: "",
        avatar: "",
      };

      saveStudentLocally(updatedStudent);
      notifyStudentProfileUpdated(updatedStudent);

      setStudent(updatedStudent);
      setProfileImage("");
      setImageError("");
    } catch (error) {
      setImageError(
        error?.message ||
        "Unable to remove your profile picture."
      );
    }
  };

  /* =========================================================
     SAVE PROFILE
  ========================================================= */

  const handleSave = () => {
    try {
      const updatedStudent = {
        ...student,

        firstName: form.firstName,
        first_name: form.firstName,

        lastName: form.lastName,
        last_name: form.lastName,

        email: form.email,
        phone: form.phone,

        dateOfBirth: form.dateOfBirth,
        date_of_birth: form.dateOfBirth,

        gender: form.gender,
        address: form.address,

        school: form.school,
        grade: form.grade,

        fullName: `${form.firstName} ${form.lastName}`.trim(),

        profileImage,
        profile_image: profileImage,
        avatar: profileImage,
      };

      saveStudentLocally(updatedStudent);
      notifyStudentProfileUpdated(updatedStudent);

      setStudent(updatedStudent);
      setIsEditing(false);
      setSaved(true);

      window.setTimeout(() => {
        setSaved(false);
      }, 2500);
    } catch (error) {
      console.error(
        "Profile save error:",
        error
      );

      setImageError(
        error?.message ||
        "Unable to save your profile."
      );
    }
  };

  /* =========================================================
     CANCEL
  ========================================================= */

  const handleCancel = () => {
    setForm(getProfileForm(student));
    setIsEditing(false);
  };

  /* =========================================================
     REUSABLE STYLES
  ========================================================= */

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-50";

  const displayClass =
    "min-h-[46px] rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700";

  const labelClass =
    "mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500";

  /* =========================================================
     UI
  ========================================================= */

  return (
    <div className="min-h-full bg-[#F5F7FB] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">

      {/* HEADER */}

      <div className="mb-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">

          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              <User size={14} />
              Student Profile
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
              My Profile
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Manage your personal information and view
              your Scholiqen Academy account details.
            </p>
          </div>

          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50"
              >
                <X size={17} />
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Save size={17} />
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SAVE MESSAGE */}

      {saved && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
        >
          <CheckCircle2 size={18} />
          Your profile has been updated successfully.
        </motion.div>
      )}

      {/* IMAGE ERROR */}

      {imageError && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <X size={18} className="mt-0.5 shrink-0" />

          <p className="flex-1">
            {imageError}
          </p>

          <button
            type="button"
            onClick={() => setImageError("")}
            className="text-red-500 hover:text-red-700"
            aria-label="Dismiss image error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* PROFILE HERO */}

      <section className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative p-6 md:p-8">

          <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-blue-100/70 blur-3xl" />

          <div className="relative flex flex-col gap-6 md:flex-row md:items-center">

            {/* PROFILE IMAGE */}

            <div className="relative w-fit shrink-0">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-4 border-white bg-blue-50 text-2xl font-bold text-blue-700 shadow-md ring-1 ring-blue-100">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt={`${fullName} profile`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  imageInputRef.current?.click()
                }
                disabled={imageUploading}
                className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white bg-blue-600 text-white shadow-md transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                title="Change profile picture"
                aria-label="Change profile picture"
              >
                {imageUploading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Camera size={17} />
                )}
              </button>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleImageSelect}
                className="hidden"
              />
            </div>

            {/* PROFILE DETAILS */}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-slate-900">
                  {fullName}
                </h2>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={12} />
                  {accountStatus}
                </span>
              </div>

              <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                <Mail size={15} />
                {email}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                  Student
                </span>

                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
                  {reference}
                </span>

                <span className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
                  {enrollmentStatus}
                </span>
              </div>

              {/* IMAGE CONTROLS */}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    imageInputRef.current?.click()
                  }
                  disabled={imageUploading}
                  className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
                >
                  <ImagePlus size={15} />

                  {imageUploading
                    ? "Uploading..."
                    : profileImage
                      ? "Change Photo"
                      : "Upload Photo"}
                </button>

                {profileImage && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={imageUploading}
                    className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                    Remove Photo
                  </button>
                )}

                <span className="text-[11px] text-slate-400">
                  JPG, PNG, WEBP or GIF · Max 10MB
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN GRID */}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">

        {/* PERSONAL INFORMATION */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="border-b border-slate-100 px-6 py-5">
            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <User size={19} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Personal Information
                </h2>

                <p className="mt-0.5 text-xs text-slate-500">
                  Your basic student information
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 p-6 md:grid-cols-2">

            <div>
              <label htmlFor="firstName" className={labelClass}>
                First Name
              </label>

              {isEditing ? (
                <input
                  id="firstName"
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  className={inputClass}
                />
              ) : (
                <div className={displayClass}>
                  {form.firstName || "Not provided"}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="lastName" className={labelClass}>
                Last Name
              </label>

              {isEditing ? (
                <input
                  id="lastName"
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  className={inputClass}
                />
              ) : (
                <div className={displayClass}>
                  {form.lastName || "Not provided"}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                Email Address
              </label>

              {isEditing ? (
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  className={inputClass}
                />
              ) : (
                <div className={`${displayClass} flex items-center gap-2`}>
                  <Mail size={15} className="text-slate-400" />
                  {form.email || "Not provided"}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone Number
              </label>

              {isEditing ? (
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  className={inputClass}
                />
              ) : (
                <div className={`${displayClass} flex items-center gap-2`}>
                  <Phone size={15} className="text-slate-400" />
                  {form.phone || "Not provided"}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="dateOfBirth" className={labelClass}>
                Date of Birth
              </label>

              {isEditing ? (
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                  className={inputClass}
                />
              ) : (
                <div className={`${displayClass} flex items-center gap-2`}>
                  <CalendarDays size={15} className="text-slate-400" />
                  {form.dateOfBirth || "Not provided"}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="gender" className={labelClass}>
                Gender
              </label>

              {isEditing ? (
                <select
                  id="gender"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              ) : (
                <div className={displayClass}>
                  {form.gender || "Not provided"}
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="address" className={labelClass}>
                Address
              </label>

              {isEditing ? (
                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  value={form.address}
                  onChange={handleChange}
                  className={`${inputClass} resize-none`}
                />
              ) : (
                <div className={`${displayClass} flex items-start gap-2 leading-6`}>
                  <MapPin size={15} className="mt-1 shrink-0 text-slate-400" />

                  <span>
                    {form.address || "No address provided"}
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ACADEMIC AND ACCOUNT DETAILS */}

        <div className="space-y-6">

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-5">
              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <GraduationCap size={19} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Academic Details
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-500">
                    Your current school information
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5">

              <div>
                <label htmlFor="school" className={labelClass}>
                  School
                </label>

                {isEditing ? (
                  <input
                    id="school"
                    name="school"
                    value={form.school}
                    onChange={handleChange}
                    className={inputClass}
                  />
                ) : (
                  <div className={displayClass}>
                    {form.school || "Not provided"}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="grade" className={labelClass}>
                  Class / Grade
                </label>

                {isEditing ? (
                  <input
                    id="grade"
                    name="grade"
                    value={form.grade}
                    onChange={handleChange}
                    className={inputClass}
                  />
                ) : (
                  <div className={displayClass}>
                    {form.grade || "Not provided"}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                <div className="flex items-start gap-3">
                  <BookOpen
                    size={18}
                    className="mt-0.5 text-blue-600"
                  />

                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Learning Track
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Your subjects, lessons, tasks and CBT
                      activities are connected to your
                      student account.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-5">
              <div className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Account Status
                  </h2>

                  <p className="mt-0.5 text-xs text-slate-500">
                    Student account verification
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 p-5">

              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Account
                  </p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    Current account status
                  </p>
                </div>

                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {accountStatus}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Enrollment
                  </p>

                  <p className="mt-0.5 text-xs text-slate-500">
                    Enrollment verification
                  </p>
                </div>

                <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {enrollmentStatus}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Student Reference
                </p>

                <p className="mt-2 break-all font-mono text-sm font-medium text-slate-700">
                  {reference}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* PROFILE INFORMATION NOTICE */}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Bell size={17} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Keep your information up to date
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Make sure your contact and academic details
              are accurate so your Scholiqen Academy records
              remain up to date.
            </p>
          </div>

          <ChevronRight
            size={17}
            className="ml-auto mt-1 shrink-0 text-slate-300"
          />
        </div>
      </section>

      {/* FOOTER */}

      <div className="mt-6 flex items-center justify-center gap-2 pb-4 text-xs text-slate-400">
        <ShieldCheck size={13} />
        Your student profile is connected to your Academy
        account.
      </div>
    </div>
  );
}
