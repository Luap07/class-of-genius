
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { motion, AnimatePresence } from "framer-motion";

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
   CONFIGURATION
========================================================= */

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const STORAGE_KEYS = [
  "scholiqen_academy_user",
  "scholiqen_student",
  "academyStudent",
  "student",
  "scholiqen_user",
];

const TOKEN_KEYS = [
  "scholiqen_academy_token",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
];

/* =========================================================
   STUDENT HELPERS
========================================================= */

const unwrapStudent = (value) => {
  if (!value || typeof value !== "object") return {};

  return value.user || value.student || value;
};

const readStoredStudent = () => {
  for (const key of STORAGE_KEYS) {
    try {
      const stored = localStorage.getItem(key);

      if (!stored) continue;

      const parsed = JSON.parse(stored);

      if (parsed && typeof parsed === "object") {
        return unwrapStudent(parsed);
      }
    } catch {
      // Continue checking storage keys.
    }
  }

  return {};
};

const getStudentToken = () => {
  for (const key of TOKEN_KEYS) {
    const token = localStorage.getItem(key);

    if (token) return token;
  }

  return "";
};

const getValue = (object, keys, fallback = "") => {
  for (const key of keys) {
    const value = object?.[key];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      return String(value);
    }
  }

  return fallback;
};

const getProfileImage = (student = {}) =>
  getValue(student, [
    "profileImage",
    "profile_image",
    "profile_image_url",
    "profileImageUrl",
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

const makeImageUrlAbsolute = (url) => {
  if (!url) return "";

  const imageUrl = String(url).trim();

  if (
    imageUrl.startsWith("http://") ||
    imageUrl.startsWith("https://") ||
    imageUrl.startsWith("data:") ||
    imageUrl.startsWith("blob:")
  ) {
    return imageUrl;
  }

  return `${API_BASE}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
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
    "student_phone",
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
   LOCAL STORAGE
========================================================= */

const saveStudentLocally = (updatedStudent) => {
  let saved = false;

  STORAGE_KEYS.forEach((key) => {
    try {
      const existingText = localStorage.getItem(key);

      if (!existingText) return;

      const existing = JSON.parse(existingText);

      let updatedValue = updatedStudent;

      if (existing?.user) {
        updatedValue = {
          ...existing,
          user: updatedStudent,
        };
      } else if (existing?.student) {
        updatedValue = {
          ...existing,
          student: updatedStudent,
        };
      }

      localStorage.setItem(
        key,
        JSON.stringify(updatedValue)
      );

      saved = true;
    } catch (error) {
      console.error(`Unable to update ${key}:`, error);
    }
  });

  if (!saved) {
    localStorage.setItem(
      "scholiqen_academy_user",
      JSON.stringify(updatedStudent)
    );
  }
};

const notifyStudentProfileUpdated = (updatedStudent) => {
  window.dispatchEvent(
    new CustomEvent("student-profile-updated", {
      detail: updatedStudent,
    })
  );
};

/* =========================================================
   IMAGE HELPERS
========================================================= */

const compressProfileImage = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () =>
      reject(new Error("Unable to read the selected image."));

    reader.onload = () => {
      const image = new window.Image();

      image.onerror = () =>
        reject(new Error("The selected image could not be opened."));

      image.onload = () => {
        try {
          const maxDimension = 600;

          let width = image.width;
          let height = image.height;

          if (!width || !height) {
            reject(new Error("Invalid image dimensions."));
            return;
          }

          const scale = Math.min(
            1,
            maxDimension / Math.max(width, height)
          );

          width = Math.round(width * scale);
          height = Math.round(height * scale);

          const canvas = document.createElement("canvas");

          canvas.width = width;
          canvas.height = height;

          const context = canvas.getContext("2d");

          if (!context) {
            reject(
              new Error("Image processing is not supported by this browser.")
            );
            return;
          }

          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, width, height);

          context.drawImage(image, 0, 0, width, height);

          resolve(canvas.toDataURL("image/jpeg", 0.78));
        } catch {
          reject(new Error("Unable to process this image."));
        }
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
};

const dataUrlToFile = async (dataUrl) => {
  const response = await fetch(dataUrl);

  if (!response.ok) {
    throw new Error("Unable to prepare your profile photo.");
  }

  const blob = await response.blob();

  return new File(
    [blob],
    "student-profile.jpg",
    { type: "image/jpeg" }
  );
};

/* =========================================================
   API HELPER
========================================================= */

const profileRequest = async (url, options = {}) => {
  const token = getStudentToken();

  const response = await fetch(`${API_BASE}${url}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || `Request failed (${response.status}).`
    );
  }

  return data;
};

/* =========================================================
   COMPONENT
========================================================= */

export default function StudentProfile() {
  const outletContext = useOutletContext();

  const contextStudent = outletContext?.student || null;

  const imageInputRef = useRef(null);

  const initialStudent =
    contextStudent || readStoredStudent();

  const [student, setStudent] = useState(initialStudent);

  const [isEditing, setIsEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  const [imageError, setImageError] = useState("");

  const [profileImage, setProfileImage] = useState(
    () => makeImageUrlAbsolute(getProfileImage(initialStudent))
  );

  const [form, setForm] = useState(
    () => getProfileForm(initialStudent)
  );

  /* =========================================================
     SYNC INITIAL STUDENT
  ========================================================= */

  useEffect(() => {
    if (!contextStudent) return;

    const current = {
      ...readStoredStudent(),
      ...contextStudent,
    };

    setStudent(current);
    setForm(getProfileForm(current));

    const image = makeImageUrlAbsolute(
      getProfileImage(current)
    );

    if (image) setProfileImage(image);
  }, [contextStudent]);

  /* =========================================================
     LOAD SERVER PROFILE
     Local information is retained if server fields are empty.
  ========================================================= */

  useEffect(() => {
    let active = true;

    const loadServerProfile = async () => {
      const token = getStudentToken();

      if (!token) return;

      try {
        const data = await profileRequest(
          "/api/academy/student/profile",
          { method: "GET" }
        );

        if (!active) return;

        const serverStudent =
          data.student ||
          data.profile ||
          {};

        const localStudent = {
          ...readStoredStudent(),
          ...(contextStudent || {}),
        };

        const nonEmptyServerFields = Object.fromEntries(
          Object.entries(serverStudent).filter(
            ([, value]) =>
              value !== null &&
              value !== undefined &&
              value !== ""
          )
        );

        const mergedStudent = {
          ...localStudent,
          ...nonEmptyServerFields,
        };

        const serverImage = makeImageUrlAbsolute(
          getProfileImage(serverStudent) ||
          getProfileImage(localStudent)
        );

        const finalStudent = {
          ...mergedStudent,
          profileImage: serverImage,
          profile_image: serverImage,
          profile_image_url: serverImage,
          profileImageUrl: serverImage,
          avatar: serverImage,
          avatar_url: serverImage,
        };

        setStudent(finalStudent);
        setForm(getProfileForm(finalStudent));
        setProfileImage(serverImage);

        saveStudentLocally(finalStudent);
        notifyStudentProfileUpdated(finalStudent);
      } catch (error) {
        console.error("SERVER PROFILE LOAD ERROR:", error);
      }
    };

    loadServerProfile();

    return () => {
      active = false;
    };
  }, []);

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
    ["accountStatus", "account_status", "status"],
    "Active"
  );

  const enrollmentStatus = getValue(
    student,
    ["enrollmentStatus", "enrollment_status"],
    "Verified"
  );

  const initials = useMemo(() => {
    const parts = fullName.split(" ").filter(Boolean);

    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }

    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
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

    setSaved(false);
  };

  /* =========================================================
     SELECT PROFILE PHOTO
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

    if (file.size > 10 * 1024 * 1024) {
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

      setProfileImage(compressedImage);
    } catch (error) {
      setImageError(
        error.message || "Unable to process your profile picture."
      );
    } finally {
      setImageUploading(false);

      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    }
  };

  const handleRemoveImage = () => {
    setProfileImage("");
    setImageError("");
    setSaved(false);
  };

  /* =========================================================
     UPLOAD PROFILE PHOTO
  ========================================================= */

  const uploadProfilePhoto = async (imageData) => {
    const imageFile = await dataUrlToFile(imageData);

    const formData = new FormData();

    formData.append("profileImage", imageFile);

    const data = await profileRequest(
      "/api/academy/student/profile/photo",
      {
        method: "POST",
        body: formData,
      }
    );

    return makeImageUrlAbsolute(
      data.profile_image_url ||
      data.profileImageUrl ||
      data.profileImage ||
      data.student?.profile_image_url ||
      ""
    );
  };

  const removeProfilePhotoFromServer = async () => {
    await profileRequest(
      "/api/academy/student/profile/photo",
      { method: "DELETE" }
    );

    return "";
  };

  /* =========================================================
     SAVE PROFILE DETAILS AND PHOTO
  ========================================================= */

  const handleSave = async () => {
    if (imageUploading || saving) return;

    if (!getStudentToken()) {
      setImageError(
        "Your student session has expired. Please log in again."
      );
      return;
    }

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setImageError("Please enter your first name and last name.");
      return;
    }

    setSaving(true);
    setImageError("");
    setSaved(false);

    try {
      /*
       * FIRST: Save personal and academic information
       * to the backend database.
       *
       * This requires:
       * PUT /api/academy/student/profile
       */

      const profilePayload = {
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        date_of_birth: form.dateOfBirth || null,
        gender: form.gender,
        address: form.address.trim(),
        school: form.school.trim(),
        grade: form.grade.trim(),
      };

      const profileData = await profileRequest(
        "/api/academy/student/profile",
        {
          method: "PUT",
          body: JSON.stringify(profilePayload),
        }
      );

      const serverStudent =
        profileData.student ||
        profileData.profile ||
        {};

      /*
       * SECOND: Save photo changes.
       */

      const originalImage = makeImageUrlAbsolute(
        getProfileImage(student)
      );

      let finalImage = originalImage;

      if (profileImage && profileImage !== originalImage) {
        finalImage = await uploadProfilePhoto(profileImage);
      } else if (!profileImage && originalImage) {
        finalImage = await removeProfilePhotoFromServer();
      }

      /*
       * THIRD: Merge server response with the form.
       */

      const updatedStudent = {
        ...student,
        ...serverStudent,

        firstName: form.firstName.trim(),
        first_name: form.firstName.trim(),

        lastName: form.lastName.trim(),
        last_name: form.lastName.trim(),

        fullName: `${form.firstName} ${form.lastName}`.trim(),
        full_name: `${form.firstName} ${form.lastName}`.trim(),

        email: form.email.trim(),
        phone: form.phone.trim(),

        dateOfBirth: form.dateOfBirth,
        date_of_birth: form.dateOfBirth,

        gender: form.gender,

        address: form.address.trim(),
        homeAddress: form.address.trim(),
        home_address: form.address.trim(),

        school: form.school.trim(),
        schoolName: form.school.trim(),
        school_name: form.school.trim(),

        grade: form.grade.trim(),

        profileImage: finalImage,
        profile_image: finalImage,
        profile_image_url: finalImage,
        profileImageUrl: finalImage,
        avatar: finalImage,
        avatar_url: finalImage,
      };

      saveStudentLocally(updatedStudent);
      notifyStudentProfileUpdated(updatedStudent);

      setStudent(updatedStudent);
      setForm(getProfileForm(updatedStudent));
      setProfileImage(finalImage);

      setIsEditing(false);
      setSaved(true);
      setImageError("");
    } catch (error) {
      console.error("PROFILE SAVE ERROR:", error);

      setImageError(
        error.message || "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     CANCEL EDITING
  ========================================================= */

  const handleCancel = () => {
    setForm(getProfileForm(student));

    setProfileImage(
      makeImageUrlAbsolute(getProfileImage(student))
    );

    setImageError("");
    setIsEditing(false);

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  /* =========================================================
     STYLES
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
    <div className="min-h-full bg-[#edf3f9] px-4 py-6 text-slate-800 sm:px-6 lg:px-8">

      {/* HEADER */}

      <div className="mb-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
              <User size={14} />
              Student Profile
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#10294f] md:text-4xl">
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
              onClick={() => {
                setForm(getProfileForm(student));
                setProfileImage(
                  makeImageUrlAbsolute(getProfileImage(student))
                );
                setImageError("");
                setIsEditing(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10294f] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/10 transition hover:bg-blue-800"
            >
              <Pencil size={17} />
              Edit Profile
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
              >
                <X size={17} />
                Cancel
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={imageUploading || saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Save size={17} />
                )}

                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SAVE MESSAGE */}

      <AnimatePresence>
        {saved && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700"
          >
            <CheckCircle2 size={18} />
            Your profile has been updated successfully.
          </motion.div>
        )}
      </AnimatePresence>

      {/* ERROR MESSAGE */}

      <AnimatePresence>
        {imageError && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <X size={18} className="mt-0.5 shrink-0" />
            <p className="flex-1">{imageError}</p>

            <button
              type="button"
              onClick={() => setImageError("")}
              className="text-red-500 hover:text-red-700"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PROFILE HERO */}

      <section className="mb-6 overflow-hidden rounded-3xl border border-white bg-white shadow-[0_12px_40px_rgba(15,39,75,0.06)]">
        <div className="relative p-6 md:p-8">
          <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-blue-100/70 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-indigo-100/50 blur-3xl" />

          <div className="relative flex flex-col gap-6 md:flex-row md:items-center">

            {/* PROFILE IMAGE */}

            <div className="relative w-fit shrink-0">
              <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-[28px] border-4 border-white bg-gradient-to-br from-blue-50 to-indigo-100 text-3xl font-bold text-blue-700 shadow-lg ring-1 ring-blue-100">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt={`${fullName} profile`}
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  initials
                )}
              </div>

              {isEditing && (
                <div className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white bg-blue-600 text-white shadow-md">
                  <Camera size={17} />
                </div>
              )}
            </div>

            {/* PROFILE DETAILS */}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold tracking-tight text-[#10294f]">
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
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  Student
                </span>

                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                  {reference}
                </span>

                <span className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                  {enrollmentStatus}
                </span>
              </div>

              {/* PHOTO CONTROLS */}

              <AnimatePresence>
                {isEditing && (
                  <motion.div
                    initial={{ opacity: 0, height: 0, y: 8 }}
                    animate={{ opacity: 1, height: "auto", y: 0 }}
                    exit={{ opacity: 0, height: 0, y: 8 }}
                    className="mt-5 overflow-hidden"
                  >
                    <div className="max-w-xl rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/90 to-indigo-50/70 p-4">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
                          <ImagePlus size={22} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-[#10294f]">
                            Profile Photo
                          </h3>

                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            Choose a photo that represents you.
                            Your image preview will appear here before saving.
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => imageInputRef.current?.click()}
                            disabled={imageUploading || saving}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
                          >
                            {imageUploading ? (
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            ) : (
                              <Camera size={15} />
                            )}

                            {imageUploading
                              ? "Processing..."
                              : profileImage
                                ? "Change Photo"
                                : "Upload Photo"}
                          </button>

                          {profileImage && (
                            <button
                              type="button"
                              onClick={handleRemoveImage}
                              disabled={imageUploading || saving}
                              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 size={14} />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleImageSelect}
                        className="hidden"
                      />

                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-blue-100 pt-3">
                        <span className="text-[11px] text-slate-500">
                          JPG, PNG, WEBP or GIF
                        </span>

                        <span className="text-[11px] font-medium text-slate-500">
                          Maximum size: 10MB
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN GRID */}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">

        {/* PERSONAL INFORMATION */}

        <section className="overflow-hidden rounded-2xl border border-white bg-white shadow-[0_8px_30px_rgba(15,39,75,0.04)]">
          <div className="border-b border-slate-100 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <User size={19} />
              </div>

              <div>
                <h2 className="font-bold text-[#10294f]">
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
                  <span>{form.address || "No address provided"}</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ACADEMIC AND ACCOUNT DETAILS */}

        <div className="space-y-6">

          {/* ACADEMIC DETAILS */}

          <section className="overflow-hidden rounded-2xl border border-white bg-white shadow-[0_8px_30px_rgba(15,39,75,0.04)]">
            <div className="border-b border-slate-100 px-5 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <GraduationCap size={19} />
                </div>

                <div>
                  <h2 className="font-bold text-[#10294f]">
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

          {/* ACCOUNT STATUS */}

          <section className="overflow-hidden rounded-2xl border border-white bg-white shadow-[0_8px_30px_rgba(15,39,75,0.04)]">
            <div className="border-b border-slate-100 px-5 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <h2 className="font-bold text-[#10294f]">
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

      <section className="mt-6 rounded-2xl border border-white bg-white p-5 shadow-[0_8px_30px_rgba(15,39,75,0.04)]">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Bell size={17} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#10294f]">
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
        Your student profile is connected to your Academy account.
      </div>
    </div>
  );
}
