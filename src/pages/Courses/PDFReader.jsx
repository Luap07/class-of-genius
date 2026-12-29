
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";

import {
  Document,
  Page,
  pdfjs,
} from "react-pdf";

import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  RotateCw,
  Search,
  ZoomIn,
  ZoomOut,
  Loader2,
  AlertCircle,
  RefreshCw,
  Home,
  Menu,
  X,
  Sparkles,
  PanelRight,
  PanelRightClose,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
} from "framer-motion";

/* ============================================================
   API CONFIGURATION
============================================================ */

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const API_ROOT = API_BASE_URL.replace(/\/api$/, "");

const ACADEMY_BASE_URL = `${API_ROOT}/api/academy`;
const DOCUMENTS_BASE_URL = `${API_ROOT}/api/documents`;

const MATERIALS_URL =
  `${ACADEMY_BASE_URL}/student/materials`;

const LESSON_RESOURCES_URL =
  `${ACADEMY_BASE_URL}/student/lesson-resources`;

/* ============================================================
   STORAGE
============================================================ */

const MATERIAL_TOKEN_PREFIX =
  "scholiqen_material_access_";

const getAcademyToken = () => {
  return (
    localStorage.getItem("scholiqen_academy_token") ||
    ""
  ).trim();
};

const getStoredStudent = () => {
  const keys = [
    "scholiqen_academy_user",
    "scholiqen_current_user",
    "scholiqen_auth_user",
  ];

  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);

      if (!raw) continue;

      const parsed = JSON.parse(raw);

      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
      // Continue checking.
    }
  }

  return {};
};

const getMaterialAccessToken = (id) => {
  if (!id) return "";

  try {
    return (
      sessionStorage.getItem(
        `${MATERIAL_TOKEN_PREFIX}${id}`
      ) || ""
    ).trim();
  } catch {
    return "";
  }
};

const removeMaterialAccessToken = (id) => {
  if (!id) return;

  try {
    sessionStorage.removeItem(
      `${MATERIAL_TOKEN_PREFIX}${id}`
    );
  } catch {
    // Ignore.
  }
};

/* ============================================================
   PDF WORKER
============================================================ */

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

/* ============================================================
   HELPERS
============================================================ */

const clean = (value) => {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
};

const clamp = (value, min, max) => {
  return Math.min(Math.max(value, min), max);
};

const getResponseError = async (response) => {
  let message = "";

  try {
    const type =
      response.headers.get("content-type") || "";

    if (type.includes("application/json")) {
      const data = await response.json();

      message =
        data?.message ||
        data?.error ||
        data?.details ||
        "";
    } else {
      message = await response.text();
    }
  } catch {
    message = "";
  }

  return (
    clean(message) ||
    `Server returned HTTP ${response.status}.`
  );
};

const getMetadataFromResponse = (data) => {
  return (
    data?.document ||
    data?.material ||
    data?.resource ||
    data?.data?.document ||
    data?.data?.material ||
    data?.data?.resource ||
    data?.data ||
    data?.result ||
    null
  );
};

const getFileName = (file) => {
  const name = clean(
    file?.file_name ||
    file?.fileName ||
    file?.original_name ||
    file?.originalName
  );

  if (name) return name;

  const title = clean(file?.title);

  if (title) {
    return title.toLowerCase().endsWith(".pdf")
      ? title
      : `${title}.pdf`;
  }

  return "document.pdf";
};

/* ============================================================
   PDF VALIDATION
============================================================ */

const normalizePdfData = (arrayBuffer) => {
  if (!(arrayBuffer instanceof ArrayBuffer)) {
    throw new Error(
      "The server did not return valid PDF data."
    );
  }

  const bytes = new Uint8Array(arrayBuffer);

  if (!bytes.length) {
    throw new Error(
      "The server returned an empty PDF."
    );
  }

  const signature = [
    0x25,
    0x50,
    0x44,
    0x46,
    0x2d,
  ];

  const limit = Math.min(
    bytes.length - signature.length,
    1024
  );

  let found = false;

  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === signature[0] &&
      bytes[i + 1] === signature[1] &&
      bytes[i + 2] === signature[2] &&
      bytes[i + 3] === signature[3] &&
      bytes[i + 4] === signature[4]
    ) {
      found = true;
      break;
    }
  }

  if (!found) {
    const preview = new TextDecoder().decode(
      bytes.slice(0, 180)
    );

    if (
      preview.toLowerCase().includes("<html") ||
      preview.toLowerCase().includes("<!doctype")
    ) {
      throw new Error(
        "The server returned an HTML page instead of a PDF."
      );
    }

    if (
      preview.trim().startsWith("{") ||
      preview.trim().startsWith("[")
    ) {
      throw new Error(
        `The server returned JSON instead of PDF data: ${preview.slice(0, 120)}`
      );
    }

    throw new Error(
      "Invalid PDF file. The PDF signature could not be detected."
    );
  }

  return bytes;
};

/* ============================================================
   MAIN COMPONENT
============================================================ */

export default function PDFReader() {
  const navigate = useNavigate();

  const { id } = useParams();

  const location = useLocation();

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );

  /* ==========================================================
     SOURCE DETECTION

     /pdf/:id
       Free Learning Hub document.

     /academy/student/pdf/:id?source=document
       Free Learning Hub document.

     /academy/student/pdf/:id?source=material
       Academy textbook.

     /academy/student/pdf/:id?source=lesson
       Tutor lesson PDF.
  ========================================================== */

  const resourceSource =
    searchParams.get("source") || "";

  const isLessonResource =
    resourceSource === "lesson";

  const isAcademyMaterial =
    resourceSource === "material";

  const isUploadedDocument =
    !isLessonResource &&
    !isAcademyMaterial;

  const sourceLabel = isLessonResource
    ? "Lesson PDF"
    : isAcademyMaterial
      ? "Textbook"
      : "Learning Document";

  /* ==========================================================
     STUDENT
  ========================================================== */

  const student = useMemo(
    () => getStoredStudent(),
    []
  );

  const academyToken = useMemo(
    () => getAcademyToken(),
    []
  );

  const studentId = clean(
    student?.studentId ||
    student?.student_id ||
    student?.id
  );

  const studentEmail = clean(
    student?.email
  );

  /* ==========================================================
     STATE
  ========================================================== */

  const [material, setMaterial] = useState(null);

  const [materialLoading, setMaterialLoading] =
    useState(true);

  const [materialError, setMaterialError] =
    useState(null);

  const [pdfSource, setPdfSource] = useState(null);

  const [numPages, setNumPages] = useState(null);

  const [pageNumber, setPageNumber] = useState(1);

  const [scale, setScale] = useState(1);

  const [rotation, setRotation] = useState(0);

  const [isFullscreen, setIsFullscreen] =
    useState(false);

  const [searchTerm, setSearchTerm] = useState("");

  const [pdfError, setPdfError] = useState(null);

  const [loadingPdf, setLoadingPdf] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  const [pageWidth, setPageWidth] = useState(900);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [showPagePanel, setShowPagePanel] =
    useState(false);

  const [isProgrammaticScroll, setIsProgrammaticScroll] =
    useState(false);

  /* ==========================================================
     REFS
  ========================================================== */

  const readerRef = useRef(null);

  const pageRefs = useRef({});

  const observerRef = useRef(null);

  const pdfBlobUrlRef = useRef(null);

  /* ==========================================================
     URLS
  ========================================================== */

  const resourceId = encodeURIComponent(
    String(id || "")
  );

  const textbookMetadataUrl = id
    ? `${MATERIALS_URL}/${resourceId}`
    : null;

  const textbookContentUrl = id
    ? `${MATERIALS_URL}/${resourceId}/content`
    : null;

  const lessonMetadataUrl = id
    ? `${LESSON_RESOURCES_URL}/${resourceId}`
    : null;

  const lessonContentUrl = id
    ? `${LESSON_RESOURCES_URL}/${resourceId}/content`
    : null;

  /*
   * Free Learning Hub document endpoints.
   *
   * Metadata:
   * GET /api/documents/student/materials
   *
   * PDF:
   * GET /api/documents/:id/file
   */

  const uploadedMetadataUrl = id
    ? `${DOCUMENTS_BASE_URL}/student/materials`
    : null;

  const uploadedContentUrl = id
    ? `${DOCUMENTS_BASE_URL}/${resourceId}/file`
    : null;

  const materialApiUrl = isUploadedDocument
    ? uploadedMetadataUrl
    : isLessonResource
      ? lessonMetadataUrl
      : textbookMetadataUrl;

  const materialContentUrl = isUploadedDocument
    ? uploadedContentUrl
    : isLessonResource
      ? lessonContentUrl
      : textbookContentUrl;

  /* ==========================================================
     HEADERS
  ========================================================== */

  const getStudentHeaders = useCallback(() => {
    const headers = {
      Accept: "application/json",
    };

    if (academyToken) {
      headers.Authorization =
        `Bearer ${academyToken}`;

      headers["x-academy-token"] =
        academyToken;
    }

    return headers;
  }, [academyToken]);

  const getPdfHeaders = useCallback(
    (accessToken = "") => {
      const headers = {
        Accept: "application/pdf",
      };

      if (academyToken) {
        headers.Authorization =
          `Bearer ${academyToken}`;

        headers["x-academy-token"] =
          academyToken;
      }

      if (
        isAcademyMaterial &&
        accessToken
      ) {
        headers["X-Material-Access-Token"] =
          accessToken;
      }

      return headers;
    },
    [academyToken, isAcademyMaterial]
  );

  /* ==========================================================
     LOAD DOCUMENT METADATA
  ========================================================== */

  const loadMaterial = useCallback(async () => {
    if (!id) {
      setMaterialLoading(false);

      setMaterialError(
        new Error("No document ID was provided.")
      );

      return;
    }

    setMaterialLoading(true);
    setMaterialError(null);
    setMaterial(null);

    try {
      console.log("PDF METADATA REQUEST", {
        id,
        sourceLabel,
        isUploadedDocument,
        isAcademyMaterial,
        isLessonResource,
        endpoint: materialApiUrl,
      });

      /*
       * FREE LEARNING HUB DOCUMENT
       *
       * Fetch the student collection and locate
       * the requested document by its database ID.
       */

      if (isUploadedDocument) {
        const response = await fetch(
          materialApiUrl,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error(
            `Document list error (${response.status}): ${await getResponseError(response)}`
          );
        }

        const data = await response.json();

        const documents = Array.isArray(data?.documents)
          ? data.documents
          : Array.isArray(data?.data?.documents)
            ? data.data.documents
            : [];

        const selected = documents.find(
          (document) =>
            String(document.id) === String(id)
        );

        if (!selected) {
          throw new Error(
            "This uploaded document could not be found in the student learning materials. Check that it is active and available to students."
          );
        }

        const fileType = clean(
          selected.file_type ||
          selected.fileType ||
          selected.mime_type
        ).toLowerCase();

        const fileUrl = clean(
          selected.file_url ||
          selected.fileUrl
        );

        const isPdf =
          fileType === "pdf" ||
          fileType === "application/pdf" ||
          fileUrl.toLowerCase().split("?")[0].endsWith(".pdf") ||
          clean(selected.original_name)
            .toLowerCase()
            .endsWith(".pdf");

        if (!isPdf) {
          throw new Error(
            "This document is not a PDF. Only PDF documents can be opened in this reader."
          );
        }

        setMaterial(selected);

        return;
      }

      /*
       * ACADEMY LESSONS AND TEXTBOOKS
       */

      if (!academyToken) {
        throw new Error(
          "Your Academy login session is missing. Please log in again."
        );
      }

      const params = new URLSearchParams();

      if (studentId) {
        params.set("studentId", studentId);
      }

      if (studentEmail) {
        params.set("email", studentEmail);
      }

      const requestUrl = params.toString()
        ? `${materialApiUrl}?${params.toString()}`
        : materialApiUrl;

      const response = await fetch(
        requestUrl,
        {
          method: "GET",
          headers: getStudentHeaders(),
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          `Document server error (${response.status}): ${await getResponseError(response)}`
        );
      }

      const data = await response.json();

      const loadedMaterial =
        getMetadataFromResponse(data);

      if (
        !loadedMaterial ||
        typeof loadedMaterial !== "object"
      ) {
        throw new Error(
          "The requested document was not found."
        );
      }

      if (isLessonResource) {
        const resourceType = clean(
          loadedMaterial.resource_type ||
          loadedMaterial.resourceType ||
          loadedMaterial.type
        ).toLowerCase();

        const fileName = clean(
          loadedMaterial.file_name ||
          loadedMaterial.fileName ||
          loadedMaterial.original_name ||
          loadedMaterial.originalName
        );

        const mimeType = clean(
          loadedMaterial.file_type ||
          loadedMaterial.file_mime_type ||
          loadedMaterial.mime_type ||
          loadedMaterial.mimeType
        ).toLowerCase();

        const isPdf =
          resourceType.includes("pdf") ||
          fileName.toLowerCase().endsWith(".pdf") ||
          mimeType === "application/pdf";

        if (!isPdf) {
          throw new Error(
            "This lesson resource is not a PDF document."
          );
        }
      }

      setMaterial(loadedMaterial);
    } catch (error) {
      console.error(
        "DOCUMENT METADATA ERROR:",
        error
      );

      setMaterialError(
        error instanceof Error
          ? error
          : new Error("Unable to load document.")
      );
    } finally {
      setMaterialLoading(false);
    }
  }, [
    id,
    sourceLabel,
    isUploadedDocument,
    isAcademyMaterial,
    isLessonResource,
    materialApiUrl,
    academyToken,
    studentId,
    studentEmail,
    getStudentHeaders,
  ]);

  /* ==========================================================
     INITIAL LOAD
  ========================================================== */

  useEffect(() => {
    loadMaterial();
  }, [loadMaterial, reloadKey]);

  /* ==========================================================
     LOAD PDF CONTENT
  ========================================================== */

  const loadPdf = useCallback(async () => {
    if (!id || !materialContentUrl) return;

    let accessToken = "";

    if (isAcademyMaterial) {
      accessToken = getMaterialAccessToken(id);

      if (!accessToken) {
        setPdfError(
          new Error(
            "This textbook has not been unlocked in this session. Please return to Materials and enter the access code."
          )
        );

        setLoadingPdf(false);

        return;
      }
    }

    if (
      !isUploadedDocument &&
      !academyToken
    ) {
      setPdfError(
        new Error(
          "Your Academy login session is missing. Please log in again."
        )
      );

      setLoadingPdf(false);

      return;
    }

    setLoadingPdf(true);
    setPdfError(null);
    setPdfSource(null);
    setNumPages(null);
    setPageNumber(1);

    if (pdfBlobUrlRef.current) {
      URL.revokeObjectURL(
        pdfBlobUrlRef.current
      );

      pdfBlobUrlRef.current = null;
    }

    try {
      console.log("PDF CONTENT REQUEST", {
        sourceLabel,
        id,
        url: materialContentUrl,
        uploadedDocument: isUploadedDocument,
        academyMaterial: isAcademyMaterial,
        lessonResource: isLessonResource,
      });

      const response = await fetch(
        materialContentUrl,
        {
          method: "GET",
          headers: getPdfHeaders(accessToken),
          cache: "no-store",
        }
      );

      console.log(
        "PDF RESPONSE:",
        response.status,
        response.headers.get("content-type")
      );

      if (!response.ok) {
        const message =
          await getResponseError(response);

        if (
          isAcademyMaterial &&
          (
            response.status === 401 ||
            response.status === 403
          )
        ) {
          removeMaterialAccessToken(id);

          throw new Error(
            "Your textbook access has expired or is invalid. Please unlock it again."
          );
        }

        throw new Error(
          `PDF server error (${response.status}): ${message}`
        );
      }

      const contentType = (
        response.headers.get("content-type") || ""
      ).toLowerCase();

      if (
        contentType.includes("application/json") ||
        contentType.includes("text/html")
      ) {
        throw new Error(
          "The PDF endpoint returned a webpage or JSON response instead of a PDF."
        );
      }

      const arrayBuffer =
        await response.arrayBuffer();

      const pdfBytes =
        normalizePdfData(arrayBuffer);

      const blob = new Blob(
        [pdfBytes],
        {
          type: "application/pdf",
        }
      );

      const blobUrl =
        URL.createObjectURL(blob);

      pdfBlobUrlRef.current = blobUrl;

      setPdfSource(blobUrl);

      console.log(
        "PDF READY:",
        pdfBytes.byteLength,
        "bytes"
      );
    } catch (error) {
      console.error(
        "PDF CONTENT ERROR:",
        error
      );

      setPdfSource(null);

      setPdfError(
        error instanceof Error
          ? error
          : new Error("Unable to load PDF.")
      );
    } finally {
      setLoadingPdf(false);
    }
  }, [
    id,
    academyToken,
    isUploadedDocument,
    isAcademyMaterial,
    isLessonResource,
    sourceLabel,
    materialContentUrl,
    getPdfHeaders,
  ]);

  /* ==========================================================
     LOAD PDF AFTER METADATA
  ========================================================== */

  useEffect(() => {
    if (materialLoading || !material) {
      return;
    }

    loadPdf();

    return () => {
      if (pdfBlobUrlRef.current) {
        URL.revokeObjectURL(
          pdfBlobUrlRef.current
        );

        pdfBlobUrlRef.current = null;
      }
    };
  }, [
    materialLoading,
    material,
    loadPdf,
  ]);

  /* ==========================================================
     RESPONSIVE PAGE WIDTH
  ========================================================== */

  useEffect(() => {
    const updateWidth = () => {
      const width = window.innerWidth;

      if (width < 640) {
        setPageWidth(
          Math.max(width - 28, 260)
        );
      } else if (width < 1024) {
        setPageWidth(
          Math.min(width - 70, 850)
        );
      } else {
        setPageWidth(
          Math.min(width - 170, 1100)
        );
      }
    };

    updateWidth();

    window.addEventListener(
      "resize",
      updateWidth
    );

    return () => {
      window.removeEventListener(
        "resize",
        updateWidth
      );
    };
  }, []);

  /* ==========================================================
     RESET WHEN DOCUMENT CHANGES
  ========================================================== */

  useEffect(() => {
    setPageNumber(1);
    setNumPages(null);
    setScale(1);
    setRotation(0);
    setPdfError(null);
    setLoadingPdf(true);
    setSidebarOpen(false);
    setShowPagePanel(false);

    pageRefs.current = {};

    if (pdfBlobUrlRef.current) {
      URL.revokeObjectURL(
        pdfBlobUrlRef.current
      );

      pdfBlobUrlRef.current = null;
    }
  }, [id, resourceSource]);

  /* ==========================================================
     PDF SUCCESS
  ========================================================== */

  const handleLoadSuccess = useCallback(
    ({ numPages: totalPages }) => {
      setNumPages(totalPages);
      setPageNumber(1);
      setLoadingPdf(false);
      setPdfError(null);
    },
    []
  );

  /* ==========================================================
     PDF FAILURE
  ========================================================== */

  const handleLoadError = useCallback(
    (error) => {
      console.error(
        "REACT PDF ERROR:",
        error
      );

      setLoadingPdf(false);

      setPdfError(
        error instanceof Error
          ? error
          : new Error(String(error))
      );
    },
    []
  );

  /* ==========================================================
     PAGE NAVIGATION
  ========================================================== */

  const scrollToPage = useCallback(
    (page) => {
      if (!numPages) return;

      const target = clamp(
        page,
        1,
        numPages
      );

      const element =
        pageRefs.current[target];

      if (!element) return;

      setPageNumber(target);
      setIsProgrammaticScroll(true);

      element.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      window.setTimeout(() => {
        setIsProgrammaticScroll(false);
      }, 700);
    },
    [numPages]
  );

  /* ==========================================================
     PAGE OBSERVER
  ========================================================== */

  useEffect(() => {
    if (!numPages) return;

    observerRef.current?.disconnect();

    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScroll) return;

        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              b.intersectionRatio -
              a.intersectionRatio
          );

        if (visible.length) {
          const page = Number(
            visible[0].target.dataset.page
          );

          if (page && page !== pageNumber) {
            setPageNumber(page);
          }
        }
      },
      {
        root: null,
        rootMargin: "-15% 0px -55% 0px",
        threshold: [
          0.05,
          0.15,
          0.3,
          0.5,
          0.75,
        ],
      }
    );

    Object.values(pageRefs.current).forEach(
      (element) => {
        if (element) {
          observer.observe(element);
        }
      }
    );

    observerRef.current = observer;

    return () => {
      observer.disconnect();
    };
  }, [
    numPages,
    pageNumber,
    isProgrammaticScroll,
    scale,
    rotation,
  ]);

  /* ==========================================================
     KEYBOARD CONTROLS
  ========================================================== */

  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;

      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (isTyping) return;

      if (
        event.key === "ArrowRight" ||
        event.key === "PageDown"
      ) {
        event.preventDefault();
        scrollToPage(pageNumber + 1);
      }

      if (
        event.key === "ArrowLeft" ||
        event.key === "PageUp"
      ) {
        event.preventDefault();
        scrollToPage(pageNumber - 1);
      }

      if (
        event.key === "+" ||
        event.key === "="
      ) {
        event.preventDefault();

        setScale((current) =>
          clamp(
            Number((current + 0.1).toFixed(2)),
            0.5,
            2.5
          )
        );
      }

      if (event.key === "-") {
        event.preventDefault();

        setScale((current) =>
          clamp(
            Number((current - 0.1).toFixed(2)),
            0.5,
            2.5
          )
        );
      }

      if (event.key === "Escape") {
        setIsFullscreen(false);
        setSidebarOpen(false);
      }

      if (event.key === "Home") {
        event.preventDefault();
        scrollToPage(1);
      }

      if (event.key === "End") {
        event.preventDefault();
        scrollToPage(numPages || 1);
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    pageNumber,
    numPages,
    scrollToPage,
  ]);

  /* ==========================================================
     RETRY
  ========================================================== */

  const retryPdf = () => {
    setPdfError(null);
    setMaterialError(null);
    setPdfSource(null);
    setLoadingPdf(true);
    setMaterialLoading(true);
    setNumPages(null);
    setPageNumber(1);

    pageRefs.current = {};

    if (pdfBlobUrlRef.current) {
      URL.revokeObjectURL(
        pdfBlobUrlRef.current
      );

      pdfBlobUrlRef.current = null;
    }

    setReloadKey((current) => current + 1);
  };

  /* ==========================================================
     DOWNLOAD
  ========================================================== */

  const handleDownload = async () => {
    if (!id || !materialContentUrl) return;

    try {
      let accessToken = "";

      if (isAcademyMaterial) {
        accessToken = getMaterialAccessToken(id);

        if (!accessToken) {
          throw new Error(
            "This textbook is not unlocked. Please unlock it again."
          );
        }
      }

      const response = await fetch(
        materialContentUrl,
        {
          method: "GET",
          headers: getPdfHeaders(accessToken),
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(
          `Download failed (${response.status}): ${await getResponseError(response)}`
        );
      }

      const arrayBuffer =
        await response.arrayBuffer();

      const bytes =
        normalizePdfData(arrayBuffer);

      const blob = new Blob(
        [bytes],
        {
          type: "application/pdf",
        }
      );

      const url =
        URL.createObjectURL(blob);

      const link =
        document.createElement("a");

      link.href = url;
      link.download = getFileName(material);

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1500);
    } catch (error) {
      console.error(
        "PDF DOWNLOAD ERROR:",
        error
      );

      setPdfError(
        error instanceof Error
          ? error
          : new Error("Unable to download PDF.")
      );
    }
  };

  /* ==========================================================
     CONTROLS
  ========================================================== */

  const zoomIn = () => {
    setScale((current) =>
      clamp(
        Number((current + 0.1).toFixed(2)),
        0.5,
        2.5
      )
    );
  };

  const zoomOut = () => {
    setScale((current) =>
      clamp(
        Number((current - 0.1).toFixed(2)),
        0.5,
        2.5
      )
    );
  };

  const handlePageInput = (event) => {
    const value = Number(
      event.target.value
    );

    if (
      !Number.isNaN(value) &&
      numPages
    ) {
      scrollToPage(value);
    }
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };

  /* ==========================================================
     LOADING SCREEN
  ========================================================== */

  if (materialLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eaf4ff] text-[#15365f]">
        <div className="text-center">
          <Loader2
            size={42}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-4 text-sm font-semibold text-slate-500">
            Loading {sourceLabel}...
          </p>
        </div>
      </div>
    );
  }

  /* ==========================================================
     METADATA ERROR
  ========================================================== */

  if (materialError || !material) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eaf4ff] px-6 text-[#15365f]">
        <div className="w-full max-w-lg rounded-[30px] border border-blue-100 bg-white p-8 text-center shadow-xl shadow-blue-900/5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50">
            <FileText
              size={42}
              className="text-blue-600"
            />
          </div>

          <h1 className="mt-6 text-2xl font-black">
            Document Not Found
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            The {sourceLabel.toLowerCase()} you are trying to open could not be found.
          </p>

          {materialError && (
            <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 p-4 text-left">
              <p className="break-words text-xs leading-5 text-red-600">
                {materialError.message}
              </p>
            </div>
          )}

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={retryPdf}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              <RefreshCw size={17} />
              Retry
            </button>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-5 py-3 text-sm font-bold text-[#15365f] transition hover:bg-blue-100"
            >
              <ArrowLeft size={17} />
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================
     PDF ERROR
  ========================================================== */

  if (pdfError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eaf4ff] px-6 text-[#15365f]">
        <div className="w-full max-w-lg rounded-[30px] border border-red-100 bg-white p-8 text-center shadow-xl shadow-blue-900/5">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-red-50">
            <AlertCircle
              size={40}
              className="text-red-500"
            />
          </div>

          <h1 className="mt-6 text-2xl font-black">
            PDF Could Not Load
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            The document was found, but its PDF content could not be loaded.
          </p>

          <div className="mt-5 overflow-hidden rounded-2xl border border-red-100 bg-red-50 p-4 text-left">
            <p className="break-words text-xs leading-5 text-red-600">
              {pdfError.message || "Unknown PDF error"}
            </p>
          </div>

          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-left">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Content endpoint
            </p>

            <p className="mt-2 break-all text-[11px] leading-5 text-slate-500">
              {materialContentUrl}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={retryPdf}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              <RefreshCw size={17} />
              Retry
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-5 py-3 text-sm font-bold text-[#15365f] transition hover:bg-blue-100"
            >
              <Download size={17} />
              Download
            </button>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-5 py-3 text-sm font-bold text-[#15365f] transition hover:bg-blue-100"
            >
              <ArrowLeft size={17} />
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ==========================================================
     MAIN READER
  ========================================================== */

  return (
    <div
      className={`min-h-screen overflow-x-hidden bg-[#eaf4ff] text-[#15365f] ${
        isFullscreen
          ? "fixed inset-0 z-[9999]"
          : ""
      }`}
    >
      {/* BACKGROUND */}

      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#ffffff_0%,#eaf4ff_55%,#dcecff_100%)]" />

        <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-blue-400/10 blur-[150px]" />

        <div className="absolute -right-40 top-[20%] h-[620px] w-[620px] rounded-full bg-indigo-400/10 blur-[170px]" />
      </div>

      {/* HEADER */}

      <header className="sticky top-0 z-50 border-b border-blue-100 bg-white/90 shadow-sm backdrop-blur-2xl">
        <div className="mx-auto flex min-h-[68px] max-w-[1700px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            title="Go back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:border-blue-300 hover:bg-blue-100"
          >
            <ArrowLeft size={18} />
          </button>

          <button
            type="button"
            onClick={() => navigate("/")}
            title="Home"
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 sm:flex"
          >
            <Home size={18} />
          </button>

          <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 sm:flex">
            <FileText
              size={18}
              className="text-blue-600"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-black tracking-tight text-[#15365f] sm:text-base">
                {material.title ||
                  material.lesson_title ||
                  material.file_name ||
                  "PDF Reader"}
              </h1>

              <span className="hidden items-center gap-1 rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-blue-600 md:inline-flex">
                <Sparkles size={10} />
                {sourceLabel}
              </span>
            </div>

            <p className="hidden truncate text-[11px] text-slate-400 sm:block">
              {(
                material.file_mime_type ||
                material.file_type ||
                material.resource_type ||
                "PDF"
              ).toUpperCase()}

              {" • "}

              {numPages
                ? `${numPages} pages`
                : "Loading..."}
            </p>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 lg:flex">
            <Search
              size={16}
              className="text-slate-400"
            />

            <input
              value={searchTerm}
              onChange={handleSearch}
              placeholder="Search document..."
              className="w-36 bg-transparent py-2.5 text-xs text-[#15365f] outline-none placeholder:text-slate-400 xl:w-48"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setSidebarOpen((current) => !current)
            }
            title="Reader menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 lg:hidden"
          >
            {sidebarOpen
              ? <X size={18} />
              : <Menu size={18} />}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Download"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:border-blue-300 hover:bg-blue-100"
          >
            <Download size={17} />
          </button>

          <button
            type="button"
            onClick={() =>
              setIsFullscreen((current) => !current)
            }
            title={
              isFullscreen
                ? "Exit fullscreen"
                : "Fullscreen"
            }
            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 sm:flex"
          >
            {isFullscreen
              ? <Minimize2 size={17} />
              : <Maximize2 size={17} />}
          </button>
        </div>
      </header>

      {/* TOOLBAR */}

      <div className="sticky top-[68px] z-40 border-b border-blue-100 bg-white/85 shadow-sm backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between gap-3 px-3 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                scrollToPage(pageNumber - 1)
              }
              disabled={pageNumber <= 1}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>

            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-100 bg-blue-50 px-2.5 py-1.5">
              <input
                type="number"
                min={1}
                max={numPages || 1}
                value={pageNumber}
                onChange={handlePageInput}
                className="w-9 bg-transparent text-center text-xs font-black text-[#15365f] outline-none"
              />

              <span className="text-slate-300">/</span>

              <span className="min-w-[25px] text-xs font-bold text-slate-500">
                {numPages || "—"}
              </span>
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToPage(pageNumber + 1)
              }
              disabled={
                !numPages ||
                pageNumber >= numPages
              }
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>
          </div>

          <div className="hidden items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={zoomOut}
              disabled={scale <= 0.5}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 disabled:opacity-30"
            >
              <ZoomOut size={16} />
            </button>

            <div className="min-w-[58px] rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-center text-[11px] font-black text-slate-500">
              {Math.round(scale * 100)}%
            </div>

            <button
              type="button"
              onClick={zoomIn}
              disabled={scale >= 2.5}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 disabled:opacity-30"
            >
              <ZoomIn size={16} />
            </button>

            <div className="mx-1 h-6 w-px bg-blue-100" />

            <button
              type="button"
              onClick={() =>
                setRotation(
                  (current) => (current + 90) % 360
                )
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100"
              title="Rotate"
            >
              <RotateCw size={16} />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setShowPagePanel((current) => !current)
              }
              title="Page overview"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] transition hover:bg-blue-100 md:flex"
            >
              {showPagePanel
                ? <PanelRightClose size={16} />
                : <PanelRight size={16} />}
            </button>

            <div className="flex items-center gap-1 sm:hidden">
              <button
                type="button"
                onClick={zoomOut}
                disabled={scale <= 0.5}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] disabled:opacity-30"
              >
                <ZoomOut size={15} />
              </button>

              <span className="w-10 text-center text-[10px] font-black text-slate-500">
                {Math.round(scale * 100)}%
              </span>

              <button
                type="button"
                onClick={zoomIn}
                disabled={scale >= 2.5}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#15365f] disabled:opacity-30"
              >
                <ZoomIn size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE SEARCH */}

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{
              opacity: 0,
              y: -10,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
              y: -10,
            }}
            className="sticky top-[116px] z-30 border-b border-blue-100 bg-white/95 px-4 py-3 backdrop-blur-2xl lg:hidden"
          >
            <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3">
              <Search
                size={16}
                className="text-slate-400"
              />

              <input
                value={searchTerm}
                onChange={handleSearch}
                placeholder="Search document..."
                className="min-w-0 flex-1 bg-transparent py-2.5 text-xs text-[#15365f] outline-none placeholder:text-slate-400"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* READER */}

      <main
        ref={readerRef}
        className="relative min-h-[calc(100vh-120px)] overflow-y-auto overflow-x-hidden px-2 py-6 sm:px-5 sm:py-8 lg:px-8"
      >
        <div className="relative mx-auto flex w-full max-w-[1500px] justify-center">
          <div className="w-full min-w-0">
            {pdfSource && (
              <Document
                key={`${reloadKey}-${pdfSource}`}
                file={pdfSource}
                onLoadSuccess={handleLoadSuccess}
                onLoadError={handleLoadError}
                loading={null}
                error={null}
                className="flex w-full flex-col items-center"
              >
                {numPages &&
                  Array.from(
                    { length: numPages },
                    (_, index) => {
                      const page = index + 1;

                      return (
                        <motion.div
                          key={page}
                          ref={(element) => {
                            if (element) {
                              pageRefs.current[page] = element;
                            } else {
                              delete pageRefs.current[page];
                            }
                          }}
                          data-page={page}
                          initial={{
                            opacity: 0,
                            y: 12,
                          }}
                          animate={{
                            opacity: 1,
                            y: 0,
                          }}
                          transition={{
                            duration: 0.25,
                            delay: Math.min(
                              index * 0.015,
                              0.25
                            ),
                          }}
                          className="relative mb-7 w-fit max-w-full sm:mb-9"
                        >
                          <div className="absolute -left-1 -top-6 flex items-center gap-2 sm:-left-10 sm:top-2 sm:flex-col">
                            <span className="rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-slate-500 shadow-sm sm:rotate-[-90deg]">
                              Page {page}
                            </span>
                          </div>

                          <div className="relative overflow-hidden rounded-sm border border-blue-100 bg-white shadow-[0_20px_60px_rgba(21,54,95,0.12)]">
                            <Page
                              pageNumber={page}
                              width={pageWidth * scale}
                              rotate={rotation}
                              renderTextLayer={true}
                              renderAnnotationLayer={true}
                              loading={
                                <div
                                  className="flex items-center justify-center bg-white"
                                  style={{
                                    width:
                                      pageWidth * scale,
                                    minHeight: 500,
                                  }}
                                >
                                  <Loader2
                                    size={28}
                                    className="animate-spin text-blue-500"
                                  />
                                </div>
                              }
                              className="block max-w-full"
                            />
                          </div>
                        </motion.div>
                      );
                    }
                  )}
              </Document>
            )}
          </div>

          {/* PAGE OVERVIEW */}

          <AnimatePresence>
            {showPagePanel && numPages && (
              <motion.aside
                initial={{
                  opacity: 0,
                  x: 20,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                exit={{
                  opacity: 0,
                  x: 20,
                }}
                className="sticky right-0 top-[145px] ml-5 hidden h-fit w-52 shrink-0 overflow-hidden rounded-2xl border border-blue-100 bg-white p-3 shadow-xl lg:block"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div>
                    <p className="text-xs font-black text-[#15365f]">
                      Pages
                    </p>

                    <p className="text-[10px] text-slate-400">
                      {numPages} total
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowPagePanel(false)
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-blue-50 hover:text-[#15365f]"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
                  {Array.from(
                    { length: numPages },
                    (_, index) => {
                      const page = index + 1;

                      const active =
                        page === pageNumber;

                      return (
                        <button
                          type="button"
                          key={page}
                          onClick={() =>
                            scrollToPage(page)
                          }
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                            active
                              ? "border border-blue-200 bg-blue-50 text-blue-700"
                              : "text-slate-500 hover:bg-blue-50 hover:text-[#15365f]"
                          }`}
                        >
                          <span>
                            Page {page}
                          </span>

                          {active && (
                            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                          )}
                        </button>
                      );
                    }
                  )}
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* LOADING OVERLAY */}

      {loadingPdf && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#eaf4ff]/60 backdrop-blur-[2px]"
        >
          <div className="rounded-3xl border border-blue-100 bg-white px-7 py-6 shadow-xl">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50">
                <Loader2
                  size={23}
                  className="animate-spin text-blue-600"
                />
              </div>

              <div>
                <p className="text-sm font-black text-[#15365f]">
                  Opening {sourceLabel}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Preparing your reading experience...
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* CURRENT PAGE */}

      {numPages && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
          <motion.div
            initial={{
              opacity: 0,
              y: 15,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            className="flex items-center gap-2 rounded-full border border-blue-100 bg-white/95 px-4 py-2 shadow-xl backdrop-blur-2xl"
          >
            <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />

            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Page
            </span>

            <span className="text-xs font-black text-[#15365f]">
              {pageNumber}
            </span>

            <span className="text-xs text-slate-300">
              /
            </span>

            <span className="text-xs font-bold text-slate-500">
              {numPages}
            </span>
          </motion.div>
        </div>
      )}
    </div>
  );
}
