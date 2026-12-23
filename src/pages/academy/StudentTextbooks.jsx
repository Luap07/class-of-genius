
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { AnimatePresence, motion } from "framer-motion";

import {
  AlertCircle,
  BookOpen,
  Download,
  FileText,
  Loader2,
  Lock,
  PlayCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  GraduationCap,
  BookMarked,
  Library,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

/* ============================================================
   API
============================================================ */

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const MATERIALS_URL =
  `${API_BASE_URL}/api/academy/student/materials`;

/* ============================================================
   STORAGE
============================================================ */

const MATERIAL_TOKEN_PREFIX =
  "scholiqen_material_access_";

const getToken = () => {
  if (typeof window === "undefined") return "";

  return (
    window.localStorage.getItem(
      "scholiqen_academy_token"
    ) ||
    window.localStorage.getItem("academy_token") ||
    window.localStorage.getItem("scholiqen_token") ||
    window.localStorage.getItem("access_token") ||
    window.localStorage.getItem("token") ||
    ""
  ).trim();
};

/* ============================================================
   MATERIAL ACCESS TOKEN STORAGE
============================================================ */

const getMaterialAccessToken = (materialId) => {
  if (!materialId || typeof window === "undefined") {
    return "";
  }

  try {
    return (
      window.sessionStorage.getItem(
        `${MATERIAL_TOKEN_PREFIX}${materialId}`
      ) || ""
    ).trim();
  } catch {
    return "";
  }
};

const saveMaterialAccessToken = (
  materialId,
  token
) => {
  if (
    !materialId ||
    !token ||
    typeof window === "undefined"
  ) {
    return;
  }

  try {
    window.sessionStorage.setItem(
      `${MATERIAL_TOKEN_PREFIX}${materialId}`,
      token
    );
  } catch (error) {
    console.error(
      "Unable to save material access token:",
      error
    );
  }
};

const removeMaterialAccessToken = (materialId) => {
  if (!materialId || typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.removeItem(
      `${MATERIAL_TOKEN_PREFIX}${materialId}`
    );
  } catch {
    // Ignore storage errors.
  }
};

/* ============================================================
   URL HELPERS
============================================================ */

const normalizeUrl = (url) => {
  if (!url) return "";

  const value = String(url).trim();

  if (!value) return "";

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("blob:")
  ) {
    return value;
  }

  if (value.startsWith("/")) {
    return `${API_BASE_URL}${value}`;
  }

  return `${API_BASE_URL}/${value.replace(/^\/+/, "")}`;
};

/* ============================================================
   NORMALIZE MATERIAL
============================================================ */

const normalizeMaterial = (item) => {
  const material = item || {};

  const rawFileUrl =
    material.file_url ||
    material.fileUrl ||
    material.url ||
    "";

  const rawCoverUrl =
    material.cover_page_url ||
    material.coverPageUrl ||
    material.cover_url ||
    material.coverUrl ||
    material.thumbnail_url ||
    material.thumbnailUrl ||
    "";

  const rawLockStatus =
    material.is_locked ??
    material.isLocked ??
    false;

  const isLocked =
    rawLockStatus === true ||
    rawLockStatus === "true" ||
    rawLockStatus === 1 ||
    rawLockStatus === "1";

  return {
    ...material,

    id: material.id,

    title:
      material.title ||
      material.name ||
      "Untitled Material",

    description:
      material.description || "",

    subject:
      material.subject ||
      material.subject_name ||
      material.subjectName ||
      material.category ||
      "General",

    level:
      material.level ||
      material.class_name ||
      material.className ||
      material.class ||
      material.grade ||
      "All Classes",

    material_type:
      material.material_type ||
      material.type ||
      material.file_type ||
      material.file_mime_type ||
      "",

    file_name:
      material.file_name ||
      material.fileName ||
      material.title ||
      "material",

    file_url: rawFileUrl,

    cover_page_url: rawCoverUrl,

    file_mime_type:
      material.file_mime_type ||
      material.file_type ||
      "",

    normalizedFileUrl: normalizeUrl(rawFileUrl),

    normalizedCoverUrl: normalizeUrl(rawCoverUrl),

    is_locked: isLocked,
  };
};

/* ============================================================
   MATERIAL TYPE
============================================================ */

const getMaterialType = (material) => {
  const value = [
    material?.material_type,
    material?.file_type,
    material?.file_mime_type,
    material?.file_name,
    material?.file_url,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (
    value.includes("video") ||
    /\.(mp4|webm|mov)(\?|$)/i.test(value) ||
    value.includes("quicktime")
  ) {
    return "video";
  }

  if (
    value.includes("pdf") ||
    /\.pdf(\?|$)/i.test(value)
  ) {
    return "pdf";
  }

  return "document";
};

/* ============================================================
   API RESPONSE HELPER
============================================================ */

const readResponse = async (response) => {
  const responseText = await response.text();

  let data = {};

  try {
    data = responseText
      ? JSON.parse(responseText)
      : {};
  } catch {
    data = {
      error: responseText || "Invalid server response.",
    };
  }

  return data;
};

/* ============================================================
   COMPONENT
============================================================ */

export default function StudentTextbooks() {
  const navigate = useNavigate();

  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("All");

  const [unlockMaterial, setUnlockMaterial] =
    useState(null);

  const [accessCode, setAccessCode] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");

  const [downloadLoading, setDownloadLoading] =
    useState(null);

  /* ==========================================================
     LOAD ADMIN-UPLOADED MATERIALS
  ========================================================== */

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError("");

    const token = getToken();

    if (!token) {
      setError(
        "Your Academy login token is missing. Please log out and log in again."
      );

      setLoading(false);
      return;
    }

    try {
      const response = await fetch(MATERIALS_URL, {
        method: "GET",

        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },

        cache: "no-store",
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data?.error ||
          data?.message ||
          `Server returned HTTP ${response.status}`
        );
      }

      if (data?.success === false) {
        throw new Error(
          data?.error ||
          data?.message ||
          "The server rejected the materials request."
        );
      }

      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data?.materials)
        ? data.materials
        : Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.results)
        ? data.results
        : [];

      const normalized = rows
        .map(normalizeMaterial)
        .filter(
          (item) =>
            item.id !== undefined &&
            item.id !== null &&
            String(item.id).trim() !== ""
        );

      setMaterials(normalized);
    } catch (err) {
      console.error(
        "STUDENT MATERIALS FETCH ERROR:",
        err
      );

      let message =
        err?.message ||
        "Failed to fetch materials.";

      if (
        message === "Failed to fetch" ||
        message.includes("NetworkError") ||
        message.includes("Load failed")
      ) {
        message =
          `Cannot connect to the backend server. ` +
          `The frontend is trying to reach ${MATERIALS_URL}. ` +
          `Make sure the Express server is running and CORS is enabled.`;
      }

      setError(message);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ==========================================================
     INITIAL LOAD
  ========================================================== */

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  /* ==========================================================
     LEVELS
  ========================================================== */

  const levels = useMemo(() => {
    return [
      "All",
      ...Array.from(
        new Set(
          materials
            .map((item) => item.level)
            .filter(Boolean)
        )
      ),
    ];
  }, [materials]);

  /* ==========================================================
     FILTER MATERIALS
  ========================================================== */

  const filteredMaterials = useMemo(() => {
    const query = search.trim().toLowerCase();

    return materials.filter((material) => {
      const matchesSearch =
        !query ||
        String(material.title)
          .toLowerCase()
          .includes(query) ||
        String(material.subject)
          .toLowerCase()
          .includes(query) ||
        String(material.description)
          .toLowerCase()
          .includes(query);

      const matchesLevel =
        level === "All" ||
        String(material.level) === String(level);

      return matchesSearch && matchesLevel;
    });
  }, [materials, search, level]);

  /* ==========================================================
     CLOSE UNLOCK MODAL
  ========================================================== */

  const closeUnlockModal = () => {
    if (unlocking) return;

    setUnlockMaterial(null);
    setAccessCode("");
    setUnlockError("");
  };

  /* ==========================================================
     NAVIGATE TO MATERIAL
  ========================================================== */

  const navigateToMaterial = (material) => {
    if (!material?.id) return;

    const type = getMaterialType(material);

    const materialId = encodeURIComponent(
      String(material.id)
    );

    if (type === "video") {
      navigate(`/video/${materialId}`);
      return;
    }

    navigate(
      `/academy/student/pdf/${materialId}?source=textbook`
    );
  };

  /* ==========================================================
     OPEN MATERIAL
  ========================================================== */

  const openMaterial = (material) => {
    if (!material?.id) return;

    const existingToken = getMaterialAccessToken(
      material.id
    );

    if (existingToken) {
      navigateToMaterial(material);
      return;
    }

    if (!material.is_locked) {
      unlockMaterialWithoutCode(material);
      return;
    }

    setUnlockError("");
    setAccessCode("");
    setUnlockMaterial(material);
  };

  /* ==========================================================
     UNLOCK FREE / UNLOCKED MATERIAL
  ========================================================== */

  const unlockMaterialWithoutCode = async (
    material
  ) => {
    if (!material?.id || unlocking) return;

    setUnlocking(true);
    setUnlockError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error(
          "Your Academy login session has expired. Please log in again."
        );
      }

      const response = await fetch(
        `${MATERIALS_URL}/${encodeURIComponent(
          String(material.id)
        )}/unlock`,
        {
          method: "POST",

          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            code: "",
          }),
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Unable to open material."
        );
      }

      if (!data?.accessToken) {
        throw new Error(
          "The server did not return a material access token."
        );
      }

      saveMaterialAccessToken(
        material.id,
        data.accessToken
      );

      navigateToMaterial(material);
    } catch (error) {
      console.error(
        "Open material error:",
        error
      );

      setUnlockMaterial(material);

      setUnlockError(
        error?.message ||
        "Unable to open this material."
      );
    } finally {
      setUnlocking(false);
    }
  };

  /* ==========================================================
     SUBMIT ACCESS CODE
  ========================================================== */

  const handleUnlock = async (event) => {
    event.preventDefault();

    if (!unlockMaterial?.id || unlocking) return;

    const code = accessCode.trim();

    if (!code) {
      setUnlockError(
        "Enter the access code provided by your administrator."
      );
      return;
    }

    setUnlocking(true);
    setUnlockError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error(
          "Your Academy login session has expired. Please log in again."
        );
      }

      const materialId = String(
        unlockMaterial.id
      );

      const response = await fetch(
        `${MATERIALS_URL}/${encodeURIComponent(
          materialId
        )}/unlock`,
        {
          method: "POST",

          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            code,
          }),
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          data?.message ||
          data?.error ||
          `Unable to unlock material. HTTP ${response.status}`
        );
      }

      if (data?.success === false) {
        throw new Error(
          data?.message ||
          data?.error ||
          "Incorrect access code."
        );
      }

      if (!data?.accessToken) {
        throw new Error(
          "The server did not return a material access token."
        );
      }

      saveMaterialAccessToken(
        materialId,
        data.accessToken
      );

      const materialToOpen = unlockMaterial;

      setUnlockMaterial(null);
      setAccessCode("");
      setUnlockError("");

      navigateToMaterial(materialToOpen);
    } catch (error) {
      console.error(
        "Material unlock error:",
        error
      );

      setUnlockError(
        error?.message ||
        "Incorrect access code."
      );
    } finally {
      setUnlocking(false);
    }
  };

  /* ==========================================================
     DOWNLOAD MATERIAL
  ========================================================== */

  const downloadMaterial = async (material) => {
    if (!material?.id || downloadLoading !== null) {
      return;
    }

    try {
      setDownloadLoading(material.id);

      const academyToken = getToken();

      if (!academyToken) {
        throw new Error(
          "Your Academy login session has expired."
        );
      }

      let materialToken = getMaterialAccessToken(
        material.id
      );

      if (!materialToken) {
        if (material.is_locked) {
          setUnlockMaterial(material);

          setUnlockError(
            "Unlock this material first before downloading it."
          );

          return;
        }

        const unlockResponse = await fetch(
          `${MATERIALS_URL}/${encodeURIComponent(
            String(material.id)
          )}/unlock`,
          {
            method: "POST",

            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              Authorization: `Bearer ${academyToken}`,
            },

            body: JSON.stringify({
              code: "",
            }),
          }
        );

        const unlockData = await readResponse(
          unlockResponse
        );

        if (
          !unlockResponse.ok ||
          !unlockData?.accessToken
        ) {
          throw new Error(
            unlockData?.message ||
            unlockData?.error ||
            "Unable to unlock material for download."
          );
        }

        materialToken = unlockData.accessToken;

        saveMaterialAccessToken(
          material.id,
          materialToken
        );
      }

      const contentUrl =
        `${MATERIALS_URL}/${encodeURIComponent(
          String(material.id)
        )}/content`;

      const response = await fetch(contentUrl, {
        method: "GET",

        headers: {
          Accept:
            material.file_mime_type ||
            "*/*",

          Authorization: `Bearer ${academyToken}`,

          "X-Material-Access-Token":
            materialToken,
        },
      });

      if (!response.ok) {
        if (
          response.status === 401 ||
          response.status === 403
        ) {
          removeMaterialAccessToken(material.id);
        }

        throw new Error(
          `Download failed: HTTP ${response.status}`
        );
      }

      const blob = await response.blob();

      const blobUrl = URL.createObjectURL(blob);

      const anchor = document.createElement("a");

      anchor.href = blobUrl;

      anchor.download =
        material.file_name ||
        material.title ||
        "material";

      document.body.appendChild(anchor);

      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
      }, 1500);
    } catch (error) {
      console.error(
        "Material download error:",
        error
      );

      if (
        error?.message?.includes("expired")
      ) {
        removeMaterialAccessToken(material.id);
        setUnlockMaterial(material);
      }

      alert(
        error?.message ||
        "Unable to download this material."
      );
    } finally {
      setDownloadLoading(null);
    }
  };

  /* ==========================================================
     MATERIAL CARD — PREMIUM DESIGN
  ========================================================== */

  const MaterialCard = ({ material, index }) => {
    const type = getMaterialType(material);

    const isLocked = Boolean(material.is_locked);

    const hasAccess = Boolean(
      getMaterialAccessToken(material.id)
    );

    const isDownloading =
      downloadLoading === material.id;

    const typeLabel =
      type === "video"
        ? "VIDEO LESSON"
        : type === "pdf"
        ? "PDF DOCUMENT"
        : "LEARNING RESOURCE";

    return (
      <motion.article
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: Math.min(index * 0.045, 0.22),
          duration: 0.35,
        }}
        className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-[#D5E1EF] bg-white shadow-[0_5px_22px_rgba(20,45,75,0.065)] transition-all duration-300 hover:-translate-y-1 hover:border-[#9DB9D9] hover:shadow-[0_16px_38px_rgba(20,45,75,0.13)]"
      >
        {/* COVER IMAGE */}

        <button
          type="button"
          onClick={() => openMaterial(material)}
          className="relative block w-full overflow-hidden text-left"
        >
          <div className="relative aspect-[16/9] overflow-hidden bg-[#DCE8F5]">
            {material.normalizedCoverUrl ? (
              <img
                src={material.normalizedCoverUrl}
                alt={material.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={(event) => {
                  event.currentTarget.style.display =
                    "none";
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#DCEAF8] via-[#EAF2FA] to-[#C8DDF1]">
                <div className="flex h-20 w-20 items-center justify-center rounded-[24px] border border-white/80 bg-white/80 text-[#214D7B] shadow-lg">
                  {type === "video" ? (
                    <PlayCircle
                      size={36}
                      strokeWidth={1.7}
                    />
                  ) : (
                    <BookOpen
                      size={36}
                      strokeWidth={1.7}
                    />
                  )}
                </div>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-b from-[#071B32]/30 via-transparent to-[#071B32]/75" />

            {/* TOP STATUS */}

            <div className="absolute left-4 top-4">
              {isLocked && !hasAccess ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white px-3.5 py-2 text-[11px] font-extrabold tracking-wide text-[#9A5700] shadow-lg">
                  <Lock size={12} />
                  LOCKED
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white px-3.5 py-2 text-[11px] font-extrabold tracking-wide text-[#087447] shadow-lg">
                  <ShieldCheck size={13} />
                  {hasAccess ? "UNLOCKED" : "AVAILABLE"}
                </span>
              )}
            </div>

            {/* BOTTOM COVER INFORMATION */}

            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.2em] text-white/95">
                  SCHOLIQEN ACADEMY
                </p>

                <span className="inline-flex max-w-full items-center rounded-lg border border-white/20 bg-[#102E50]/95 px-3 py-2 text-xs font-bold text-white shadow-md backdrop-blur-md">
                  <span className="truncate">
                    {material.subject}
                  </span>
                </span>
              </div>

              <span className="shrink-0 rounded-lg border border-white/70 bg-white px-3 py-2 text-[10px] font-extrabold tracking-wider text-[#17385F] shadow-md">
                {type === "video"
                  ? "VIDEO"
                  : type === "pdf"
                  ? "PDF"
                  : "DOC"}
              </span>
            </div>
          </div>
        </button>

        {/* CARD CONTENT */}

        <div className="flex flex-1 flex-col p-5 sm:p-[22px]">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] border border-[#D6E5F5] bg-[#EDF4FC] text-[#204F80]">
              {type === "video" ? (
                <PlayCircle
                  size={23}
                  strokeWidth={1.8}
                />
              ) : (
                <FileText
                  size={23}
                  strokeWidth={1.8}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 pt-0.5">
              <p className="mb-1 text-[9px] font-extrabold uppercase tracking-[0.16em] text-[#526B86]">
                {typeLabel}
              </p>

              <h2 className="line-clamp-2 text-[16px] font-extrabold leading-[1.45] tracking-[-0.02em] text-[#102A48]">
                {material.title}
              </h2>
            </div>

            {isLocked && !hasAccess && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F2D9AE] bg-[#FFF7E9] text-[#A65D00]">
                <Lock size={16} />
              </div>
            )}
          </div>

          {/* DESCRIPTION */}

          <div className="mt-4 min-h-[48px]">
            <p className="line-clamp-2 text-[13px] font-medium leading-[1.8] text-[#40546B]">
              {material.description ||
                "Explore this learning resource and strengthen your understanding of the subject."}
            </p>
          </div>

          {/* RESOURCE INFORMATION */}

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E5ECF4] pt-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF3FA] text-[#315C87]">
                <GraduationCap size={17} />
              </div>

              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-wider text-[#52677F]">
                  CLASS
                </p>

                <p className="truncate text-xs font-extrabold text-[#17385F]">
                  {material.level}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#F0F5FB] px-3 py-2">
              <BookMarked
                size={13}
                className="text-[#315C87]"
              />

              <span className="text-[10px] font-bold text-[#31516F]">
                Study Resource
              </span>
            </div>
          </div>

          {/* ACTION BUTTONS */}

          <div className="mt-auto flex gap-2.5 pt-5">
            <button
              type="button"
              onClick={() => openMaterial(material)}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#17385F] px-3 py-3 text-xs font-extrabold text-white shadow-[0_4px_10px_rgba(23,56,95,0.17)] transition-all duration-200 hover:bg-[#214C7B] hover:shadow-[0_6px_16px_rgba(23,56,95,0.23)] active:scale-[0.98]"
            >
              {isLocked && !hasAccess ? (
                <>
                  <Lock size={15} />
                  Unlock Resource
                </>
              ) : type === "video" ? (
                <>
                  <PlayCircle size={16} />
                  Watch Lesson
                </>
              ) : (
                <>
                  <BookOpen size={16} />
                  Open Resource
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadMaterial(material)}
              disabled={isDownloading}
              title="Download material"
              aria-label={`Download ${material.title}`}
              className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-[#D3E0EF] bg-[#F3F7FC] text-[#244F7C] transition-all duration-200 hover:border-[#A9C2DE] hover:bg-[#E6F0FA] hover:text-[#102F52] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Download size={18} />
              )}
            </button>
          </div>
        </div>
      </motion.article>
    );
  };

  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DCE8F6] bg-white shadow-sm">
            <Loader2
              size={27}
              className="animate-spin text-[#214F80]"
            />
          </div>

          <h2 className="mt-5 text-base font-bold text-[#102A48]">
            Loading your library
          </h2>

          <p className="mt-1 text-sm font-medium text-[#52677F]">
            Preparing your learning materials...
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     ERROR
  ========================================================== */

  if (error) {
    return (
      <div className="mx-auto max-w-4xl py-8">
        <div className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          <div className="border-b border-red-100 bg-red-50 px-6 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-600">
                <AlertCircle size={22} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-[#102A48]">
                  Unable to load materials
                </h2>

                <p className="mt-0.5 text-xs font-medium text-[#52677F]">
                  There was a problem retrieving your library.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6">
            <p className="break-words text-sm font-medium leading-6 text-[#40546B]">
              {error}
            </p>

            <div className="mt-5 rounded-xl border border-[#DCE6F2] bg-[#F1F6FC] p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#52677F]">
                API endpoint
              </p>

              <p className="mt-2 break-all text-xs font-bold text-[#244F7C]">
                {MATERIALS_URL}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={loadMaterials}
                className="inline-flex items-center gap-2 rounded-xl bg-[#17385F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#214C7B]"
              >
                <RefreshCw size={15} />
                Try Again
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate("/academy/student")
                }
                className="rounded-xl border border-[#DCE6F2] bg-white px-5 py-3 text-sm font-bold text-[#40546B] transition hover:bg-[#F1F6FC]"
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================
     MAIN
  ========================================================== */

  return (
    <div className="min-h-[70vh]">
      {/* PAGE HEADER */}

      <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#245B91]" />

            <p className="text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#405D7B]">
              Student learning
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#D7E5F5] bg-white text-[#214F80] shadow-sm">
              <Library size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#102A48] sm:text-[28px]">
                Learning Materials
              </h1>

              <p className="mt-1 text-sm font-medium text-[#52677F]">
                Your textbooks, documents and video resources.
              </p>
            </div>
          </div>
        </div>

        {/* MATERIAL COUNT AND REFRESH */}

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-[#DCE6F2] bg-white px-4 py-2.5 shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#52677F]">
              Library resources
            </p>

            <p className="mt-0.5 text-lg font-extrabold tabular-nums text-[#102A48]">
              {materials.length}
            </p>
          </div>

          <button
            type="button"
            onClick={loadMaterials}
            disabled={loading}
            title="Refresh materials"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#DCE6F2] bg-white text-[#315C87] shadow-sm transition hover:border-[#A9C2DE] hover:bg-[#EDF4FC] hover:text-[#17385F] disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}

      <div className="mb-6 rounded-2xl border border-[#DCE6F2] bg-white p-4 shadow-[0_3px_14px_rgba(30,64,100,0.035)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#52677F]"
            />

            <input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by title, subject or description..."
              className="h-12 w-full rounded-xl border border-[#D5E1EF] bg-[#F3F7FC] pl-11 pr-11 text-sm font-medium text-[#102A48] outline-none transition placeholder:text-[#64748B] focus:border-[#7098C2] focus:bg-white focus:ring-4 focus:ring-[#E4EEF9]"
            />

            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#52677F] transition hover:text-[#17385F]"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>

          <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1 lg:max-w-[48%] lg:pb-0">
            <span className="mr-1 shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-[#40546B]">
              Class
            </span>

            {levels.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLevel(item)}
                className={[
                  "shrink-0 rounded-lg px-3.5 py-2.5 text-xs font-bold transition",
                  level === item
                    ? "bg-[#17385F] text-white shadow-md"
                    : "border border-[#D5E1EF] bg-white text-[#40546B] hover:border-[#A9C2DE] hover:bg-[#F1F6FC] hover:text-[#17385F]",
                ].join(" ")}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#E5ECF4] pt-3">
          <p className="text-xs font-medium text-[#52677F]">
            Showing{" "}
            <span className="font-extrabold text-[#17385F]">
              {filteredMaterials.length}
            </span>{" "}
            of{" "}
            <span className="font-extrabold text-[#17385F]">
              {materials.length}
            </span>{" "}
            resources
          </p>

          {(search || level !== "All") ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setLevel("All");
              }}
              className="text-xs font-extrabold text-[#244F7C] transition hover:text-[#102A48]"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {/* MATERIALS GRID */}

      {filteredMaterials.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE6F2] bg-white px-5 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#DCE8F6] bg-[#EDF4FC] text-[#315C87]">
            <BookMarked size={27} />
          </div>

          <h2 className="mt-5 text-lg font-extrabold text-[#102A48]">
            No materials found
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm font-medium leading-6 text-[#40546B]">
            {search || level !== "All"
              ? "Try changing your search or class filter to find other learning resources."
              : "There are currently no learning materials available for your account."}
          </p>

          {(search || level !== "All") ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setLevel("All");
              }}
              className="mt-5 rounded-xl bg-[#17385F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#214C7B]"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredMaterials.map((material, index) => (
            <MaterialCard
              key={material.id}
              material={material}
              index={index}
            />
          ))}
        </div>
      )}

      {/* ACCESS CODE MODAL */}

      <AnimatePresence>
        {unlockMaterial ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10243E]/65 px-4 py-6 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeUnlockModal();
              }
            }}
          >
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.96,
                y: 12,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                scale: 0.96,
                y: 12,
              }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md overflow-hidden rounded-[22px] border border-[#D5E1EF] bg-white shadow-[0_25px_80px_rgba(13,36,64,0.3)]"
            >
              {/* MODAL HEADER */}

              <div className="flex items-start justify-between border-b border-[#E5ECF4] bg-[#F1F6FC] p-6">
                <div className="flex gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
                    <Lock size={20} />
                  </div>

                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-amber-800">
                      Protected material
                    </p>

                    <h2 className="mt-1 text-lg font-extrabold text-[#102A48]">
                      Enter Access Code
                    </h2>

                    <p className="mt-1 text-xs font-medium text-[#52677F]">
                      Verify your access to continue.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeUnlockModal}
                  disabled={unlocking}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52677F] transition hover:bg-white hover:text-[#102A48] disabled:opacity-50"
                >
                  <X size={18} />
                </button>
              </div>

              {/* MODAL FORM */}

              <form
                onSubmit={handleUnlock}
                className="p-6"
              >
                <div className="rounded-xl border border-[#D5E1EF] bg-[#F3F7FC] p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#52677F]">
                    Selected material
                  </p>

                  <p className="mt-1 font-extrabold text-[#102A48]">
                    {unlockMaterial.title}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-[#40546B]">
                    {unlockMaterial.subject}
                    {" · "}
                    {unlockMaterial.level}
                  </p>
                </div>

                <label className="mt-5 block">
                  <span className="mb-2 block text-sm font-extrabold text-[#263F5B]">
                    Access Code
                  </span>

                  <input
                    type="password"
                    value={accessCode}
                    onChange={(event) =>
                      setAccessCode(event.target.value)
                    }
                    autoFocus
                    autoComplete="off"
                    placeholder="Enter your access code"
                    className="h-12 w-full rounded-xl border border-[#D5E1EF] bg-[#F7F9FC] px-4 text-sm font-medium text-[#102A48] outline-none transition placeholder:text-[#64748B] focus:border-[#7098C2] focus:bg-white focus:ring-4 focus:ring-[#E4EEF9]"
                  />
                </label>

                {unlockError ? (
                  <div className="mt-4 flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                    <AlertCircle
                      size={18}
                      className="mt-0.5 shrink-0 text-red-700"
                    />

                    <p className="text-xs font-semibold leading-5 text-red-800">
                      {unlockError}
                    </p>
                  </div>
                ) : null}

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={closeUnlockModal}
                    disabled={unlocking}
                    className="flex-1 rounded-xl border border-[#D5E1EF] bg-white px-4 py-3 text-sm font-bold text-[#40546B] transition hover:bg-[#F1F6FC] disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      unlocking || !accessCode.trim()
                    }
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#17385F] px-4 py-3 text-sm font-extrabold text-white transition hover:bg-[#214C7B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {unlocking ? (
                      <>
                        <Loader2
                          size={16}
                          className="animate-spin"
                        />
                        Checking...
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={16} />
                        Unlock Material
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-5 text-center text-[11px] font-medium leading-5 text-[#52677F]">
                  The access code is provided by your Academy administrator.
                </p>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
