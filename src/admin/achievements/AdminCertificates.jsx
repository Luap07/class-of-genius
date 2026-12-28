
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Award,
  Search,
  Plus,
  RefreshCw,
  Download,
  Eye,
  Ban,
  CheckCircle2,
  Clock3,
  X,
  GraduationCap,
  User,
  CalendarDays,
  Hash,
  FileBadge,
  AlertCircle,
  ShieldCheck,
  Loader2,
  Filter,
  Copy,
  Upload,
  FileText,
  ExternalLink,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";

/* ============================================================
   API CONFIGURATION
============================================================ */

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const getAcademyApiBase = () => {
  if (/\/api\/academy$/i.test(API_BASE_URL)) return API_BASE_URL;
  if (/\/api$/i.test(API_BASE_URL)) return `${API_BASE_URL}/academy`;
  return `${API_BASE_URL}/api/academy`;
};

const CERTIFICATE_API = `${getAcademyApiBase()}/certificates`;

const MAX_PDF_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

/* ============================================================
   AUTHENTICATION
============================================================ */

const getAdminToken = () => {
  const keys = [
    "scholiqen_auth_token",
    "admin_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  for (const key of keys) {
    try {
      const value = localStorage.getItem(key);
      if (value?.trim()) return value.trim();
    } catch {
      // Continue.
    }
  }

  return "";
};

const getHeaders = () => {
  const token = getAdminToken();

  return {
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/* ============================================================
   HELPERS
============================================================ */

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatFileSize = (bytes) => {
  if (!bytes) return "0 KB";
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const getErrorMessage = (data, fallback) =>
  data?.message || data?.error || data?.details || fallback;

const getCertificateRows = (data) => {
  if (Array.isArray(data)) return data;

  const candidates = [
    data?.certificates,
    data?.rows,
    data?.results,
    data?.data?.certificates,
    data?.data?.rows,
    data?.data,
  ];

  return candidates.find(Array.isArray) || [];
};

const normalizeCertificate = (item) => ({
  ...item,

  id:
    item.id ||
    item.certificateId ||
    item.certificate_id ||
    item.uuid ||
    "",

  certificateNumber:
    item.certificateNumber ||
    item.certificate_number ||
    item.number ||
    "",

  studentName:
    item.studentName ||
    item.student_name ||
    item.fullName ||
    item.full_name ||
    item.name ||
    "Unknown student",

  studentReference:
    item.studentReference ||
    item.student_reference ||
    item.reference ||
    "",

  studentEmail:
    item.studentEmail ||
    item.student_email ||
    item.email ||
    "",

  title:
    item.title ||
    item.certificateTitle ||
    item.certificate_title ||
    item.programme ||
    item.courseName ||
    item.course_name ||
    "Certificate of Achievement",

  description:
    item.description ||
    item.achievement ||
    item.achievementDescription ||
    item.achievement_description ||
    "",

  status: String(item.status || "issued").toLowerCase(),

  issuedAt:
    item.issuedAt ||
    item.issued_at ||
    item.issueDate ||
    item.issue_date ||
    item.createdAt ||
    item.created_at ||
    null,

  revokedAt: item.revokedAt || item.revoked_at || null,

  pdfFileName:
    item.pdfFileName ||
    item.pdf_file_name ||
    "",

  imageFileName:
    item.imageFileName ||
    item.image_file_name ||
    "",

  hasUploadedPdf: Boolean(
    item.has_uploaded_pdf ||
    item.hasUploadedPdf ||
    item.pdf_file_path ||
    item.pdf_file_name
  ),

  hasUploadedImage: Boolean(
    item.has_uploaded_image ||
    item.hasUploadedImage ||
    item.image_file_path ||
    item.image_file_name
  ),
});

/* ============================================================
   STATUS BADGE
============================================================ */

const StatusBadge = ({ status }) => {
  const normalized = String(status || "").toLowerCase();

  const styles = {
    issued: "bg-emerald-50 text-emerald-700 border-emerald-200",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    revoked: "bg-red-50 text-red-700 border-red-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
  };

  const icons = {
    issued: CheckCircle2,
    active: CheckCircle2,
    approved: CheckCircle2,
    pending: Clock3,
    revoked: Ban,
    rejected: Ban,
  };

  const Icon = icons[normalized] || Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold capitalize ${
        styles[normalized] ||
        "border-slate-200 bg-slate-100 text-slate-600"
      }`}
    >
      <Icon size={13} />
      {normalized || "Unknown"}
    </span>
  );
};

/* ============================================================
   STAT CARD
============================================================ */

const StatCard = ({ title, value, description, icon: Icon, color }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-black tracking-tight text-slate-900">
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>

      <div className={`rounded-2xl p-3 ${color}`}>
        <Icon size={22} />
      </div>
    </div>
  </div>
);

/* ============================================================
   EMPTY FORM
============================================================ */

const createEmptyForm = () => ({
  studentReference: "",
  studentName: "",
  studentEmail: "",
  title: "Certificate of Achievement",
  description: "",
  issueDate: new Date().toISOString().slice(0, 10),
});

/* ============================================================
   MAIN COMPONENT
============================================================ */

export default function AdminCertificates() {
  const pdfInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const pdfObjectUrlRef = useRef("");
  const imageObjectUrlRef = useRef("");

  const savedPdfObjectUrlRef = useRef("");
  const savedImageObjectUrlRef = useRef("");

  const previewRequestRef = useRef(0);

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showIssueModal, setShowIssueModal] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [form, setForm] = useState(createEmptyForm);

  const [certificatePdf, setCertificatePdf] = useState(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");

  const [certificateImage, setCertificateImage] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");

  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [revokingId, setRevokingId] = useState("");

  const [previewLoading, setPreviewLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);

  const [certificatePreviewUrl, setCertificatePreviewUrl] = useState("");
  const [certificateImagePreviewUrl, setCertificateImagePreviewUrl] =
    useState("");

  const [previewError, setPreviewError] = useState("");
  const [imagePreviewError, setImagePreviewError] = useState("");

  /* ============================================================
     OBJECT URL CLEANUP
  ============================================================ */

  const clearSelectedPdf = useCallback(() => {
    if (pdfObjectUrlRef.current) {
      URL.revokeObjectURL(pdfObjectUrlRef.current);
      pdfObjectUrlRef.current = "";
    }

    setCertificatePdf(null);
    setPdfPreviewUrl("");

    if (pdfInputRef.current) {
      pdfInputRef.current.value = "";
    }
  }, []);

  const clearSelectedImage = useCallback(() => {
    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
      imageObjectUrlRef.current = "";
    }

    setCertificateImage(null);
    setImagePreviewUrl("");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }, []);

  const clearSavedPreviews = useCallback(() => {
    previewRequestRef.current += 1;

    if (savedPdfObjectUrlRef.current) {
      URL.revokeObjectURL(savedPdfObjectUrlRef.current);
      savedPdfObjectUrlRef.current = "";
    }

    if (savedImageObjectUrlRef.current) {
      URL.revokeObjectURL(savedImageObjectUrlRef.current);
      savedImageObjectUrlRef.current = "";
    }

    setCertificatePreviewUrl("");
    setCertificateImagePreviewUrl("");
  }, []);

  useEffect(() => {
    return () => {
      [
        pdfObjectUrlRef,
        imageObjectUrlRef,
        savedPdfObjectUrlRef,
        savedImageObjectUrlRef,
      ].forEach((ref) => {
        if (ref.current) URL.revokeObjectURL(ref.current);
      });
    };
  }, []);

  /* ============================================================
     LOAD CERTIFICATES
  ============================================================ */

  const loadCertificates = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await fetch(`${CERTIFICATE_API}/admin/all`, {
        method: "GET",
        headers: getHeaders(),
        credentials: "include",
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to load certificates.")
        );
      }

      setCertificates(
        getCertificateRows(data).map(normalizeCertificate)
      );
    } catch (err) {
      console.error("Admin certificates loading error:", err);
      setError(err.message || "Unable to load certificates.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  /* ============================================================
     STATISTICS
  ============================================================ */

  const stats = useMemo(() => {
    const total = certificates.length;

    const issued = certificates.filter((item) =>
      ["issued", "active", "approved"].includes(item.status)
    ).length;

    const revoked = certificates.filter(
      (item) => item.status === "revoked"
    ).length;

    const pending = certificates.filter(
      (item) => item.status === "pending"
    ).length;

    return { total, issued, revoked, pending };
  }, [certificates]);

  /* ============================================================
     FILTER CERTIFICATES
  ============================================================ */

  const filteredCertificates = useMemo(() => {
    const query = search.trim().toLowerCase();

    return certificates.filter((item) => {
      const matchesSearch =
        !query ||
        [
          item.studentName,
          item.studentReference,
          item.studentEmail,
          item.certificateNumber,
          item.title,
        ].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [certificates, search, statusFilter]);

  /* ============================================================
     FORM HANDLER
  ============================================================ */

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  /* ============================================================
     PDF SELECTION
  ============================================================ */

  const handlePdfSelection = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (
      file.type !== "application/pdf" ||
      extension !== "pdf"
    ) {
      setError("Please select a valid PDF file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_SIZE) {
      setError("The certificate PDF must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    if (!file.size) {
      setError("The selected PDF file is empty.");
      event.target.value = "";
      return;
    }

    try {
      const header = await file.slice(0, 5).text();

      if (header !== "%PDF-") {
        setError("The selected file does not appear to be a valid PDF.");
        event.target.value = "";
        return;
      }
    } catch {
      setError("Unable to read the selected PDF.");
      event.target.value = "";
      return;
    }

    if (pdfObjectUrlRef.current) {
      URL.revokeObjectURL(pdfObjectUrlRef.current);
    }

    const url = URL.createObjectURL(file);

    pdfObjectUrlRef.current = url;

    setCertificatePdf(file);
    setPdfPreviewUrl(url);
  };

  /* ============================================================
     IMAGE SELECTION
  ============================================================ */

  const handleImageSelection = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const extension = file.name.split(".").pop()?.toLowerCase();

    const allowedTypes = ["image/jpeg", "image/png"];
    const allowedExtensions = ["jpg", "jpeg", "png"];

    if (
      !allowedTypes.includes(file.type) ||
      !allowedExtensions.includes(extension)
    ) {
      setError("Please select a JPG, JPEG or PNG certificate image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("The certificate image must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    if (!file.size) {
      setError("The selected certificate image is empty.");
      event.target.value = "";
      return;
    }

    const validationUrl = URL.createObjectURL(file);

    try {
      const valid = await new Promise((resolve) => {
        const image = new Image();

        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);

        image.src = validationUrl;
      });

      if (!valid) {
        setError("The selected file is not a readable image.");
        event.target.value = "";
        return;
      }
    } catch {
      setError("Unable to read the selected certificate image.");
      event.target.value = "";
      return;
    } finally {
      URL.revokeObjectURL(validationUrl);
    }

    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
    }

    const url = URL.createObjectURL(file);

    imageObjectUrlRef.current = url;

    setCertificateImage(file);
    setImagePreviewUrl(url);
  };

  /* ============================================================
     ISSUE CERTIFICATE
  ============================================================ */

  const issueCertificate = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.studentReference.trim()) {
      setError("Enter the student's Academy reference.");
      return;
    }

    if (!form.studentName.trim()) {
      setError("Enter the student's full name.");
      return;
    }

    if (!form.title.trim()) {
      setError("Enter a certificate title.");
      return;
    }

    if (!certificateImage) {
      setError("Please upload the certificate image.");
      return;
    }

    if (!certificatePdf) {
      setError("Please upload the certificate PDF.");
      return;
    }

    setIssuing(true);

    try {
      const payload = new FormData();

      payload.append("studentReference", form.studentReference.trim());
      payload.append("studentName", form.studentName.trim());
      payload.append("studentEmail", form.studentEmail.trim());
      payload.append("title", form.title.trim());
      payload.append("description", form.description.trim());
      payload.append("issueDate", form.issueDate);
      payload.append("issuanceType", "admin");
      payload.append("status", "issued");

      payload.append(
        "certificateImage",
        certificateImage,
        certificateImage.name
      );

      payload.append(
        "certificatePdf",
        certificatePdf,
        certificatePdf.name
      );

      const response = await fetch(`${CERTIFICATE_API}/admin/issue`, {
        method: "POST",
        headers: getHeaders(),
        credentials: "include",
        body: payload,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Certificate could not be issued.")
        );
      }

      setSuccess(
        data.message ||
        "Certificate image and PDF issued successfully."
      );

      setForm(createEmptyForm());
      clearSelectedPdf();
      clearSelectedImage();
      setShowIssueModal(false);

      await loadCertificates(true);
    } catch (err) {
      console.error("Certificate issue error:", err);
      setError(err.message || "Unable to issue certificate.");
    } finally {
      setIssuing(false);
    }
  };

  /* ============================================================
     REVOKE CERTIFICATE
  ============================================================ */

  const revokeCertificate = async (certificate) => {
    if (!certificate.id) {
      setError("This certificate has no usable record ID.");
      return;
    }

    if (certificate.status === "revoked") return;

    const confirmed = window.confirm(
      `Revoke certificate ${certificate.certificateNumber || ""} for ${certificate.studentName}?`
    );

    if (!confirmed) return;

    const id = String(certificate.id);

    setRevokingId(id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${CERTIFICATE_API}/admin/${encodeURIComponent(id)}/revoke`,
        {
          method: "PATCH",
          headers: {
            ...getHeaders(),
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            reason: "Revoked by administrator",
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to revoke certificate.")
        );
      }

      setSuccess(data.message || "Certificate revoked successfully.");

      if (String(selectedCertificate?.id) === id) {
        closeDetailsModal();
      }

      await loadCertificates(true);
    } catch (err) {
      console.error("Certificate revoke error:", err);
      setError(err.message || "Unable to revoke certificate.");
    } finally {
      setRevokingId("");
    }
  };

  /* ============================================================
     RESTORE / UNREVOKE CERTIFICATE
  ============================================================ */

  const unrevokeCertificate = async (certificate) => {
    if (!certificate.id) {
      setError("This certificate has no usable record ID.");
      return;
    }

    if (certificate.status !== "revoked") return;

    const confirmed = window.confirm(
      `Restore certificate ${certificate.certificateNumber || ""} for ${certificate.studentName}?`
    );

    if (!confirmed) return;

    const id = String(certificate.id);

    setRevokingId(id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${CERTIFICATE_API}/admin/${encodeURIComponent(id)}/unrevoke`,
        {
          method: "PATCH",
          headers: {
            ...getHeaders(),
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({}),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to restore certificate.")
        );
      }

      setSuccess(data.message || "Certificate restored successfully.");

      if (String(selectedCertificate?.id) === id) {
        setSelectedCertificate((previous) =>
          previous
            ? {
                ...previous,
                status: data.certificate?.status || "issued",
                revokedAt: null,
              }
            : null
        );
      }

      await loadCertificates(true);
    } catch (err) {
      console.error("Certificate restoration error:", err);
      setError(err.message || "Unable to restore certificate.");
    } finally {
      setRevokingId("");
    }
  };

  /* ============================================================
     DOWNLOAD CERTIFICATE PDF
  ============================================================ */

  const downloadCertificate = async (certificate) => {
    if (!certificate.id) {
      setError("This certificate has no usable record ID.");
      return;
    }

    setError("");

    try {
      const response = await fetch(
        `${CERTIFICATE_API}/admin/${encodeURIComponent(certificate.id)}/download`,
        {
          method: "GET",
          headers: getHeaders(),
          credentials: "include",
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          getErrorMessage(data, "Unable to download certificate.")
        );
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The downloaded certificate file is empty.");
      }

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download =
        `${certificate.certificateNumber || "certificate"}.pdf`;

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      console.error("Certificate download error:", err);
      setError(err.message || "Unable to download certificate.");
    }
  };

  /* ============================================================
     PREVIEW SAVED CERTIFICATE
  ============================================================ */

  const previewCertificate = async (certificate) => {
    if (!certificate.id) {
      setError("This certificate has no usable record ID.");
      return;
    }

    clearSavedPreviews();

    const requestId = previewRequestRef.current;
    const id = encodeURIComponent(certificate.id);

    setSelectedCertificate(certificate);

    setPreviewLoading(true);
    setImageLoading(true);

    setPreviewError("");
    setImagePreviewError("");

    const pdfRequest = fetch(
      `${CERTIFICATE_API}/admin/${id}/preview`,
      {
        method: "GET",
        headers: getHeaders(),
        credentials: "include",
      }
    );

    const imageRequest = fetch(
      `${CERTIFICATE_API}/admin/${id}/image`,
      {
        method: "GET",
        headers: getHeaders(),
        credentials: "include",
      }
    );

    try {
      const response = await pdfRequest;

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          getErrorMessage(data, "Unable to preview certificate PDF.")
        );
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The certificate PDF is empty.");
      }

      if (requestId !== previewRequestRef.current) return;

      const url = URL.createObjectURL(blob);

      savedPdfObjectUrlRef.current = url;
      setCertificatePreviewUrl(url);
    } catch (err) {
      if (requestId === previewRequestRef.current) {
        console.error("Certificate PDF preview error:", err);
        setPreviewError(
          err.message || "Unable to preview certificate PDF."
        );
      }
    } finally {
      if (requestId === previewRequestRef.current) {
        setPreviewLoading(false);
      }
    }

    try {
      const response = await imageRequest;

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          getErrorMessage(data, "Unable to load certificate image.")
        );
      }

      const blob = await response.blob();

      if (!blob.type.startsWith("image/") || !blob.size) {
        throw new Error("The saved certificate image is invalid.");
      }

      if (requestId !== previewRequestRef.current) return;

      const url = URL.createObjectURL(blob);

      savedImageObjectUrlRef.current = url;
      setCertificateImagePreviewUrl(url);
    } catch (err) {
      if (requestId === previewRequestRef.current) {
        console.error("Certificate image preview error:", err);

        setImagePreviewError(
          err.message || "Unable to load certificate image."
        );
      }
    } finally {
      if (requestId === previewRequestRef.current) {
        setImageLoading(false);
      }
    }
  };

  /* ============================================================
     CLOSE DETAILS MODAL
  ============================================================ */

  const closeDetailsModal = () => {
    clearSavedPreviews();

    setSelectedCertificate(null);
    setPreviewError("");
    setImagePreviewError("");
    setPreviewLoading(false);
    setImageLoading(false);
  };

  /* ============================================================
     COPY CERTIFICATE NUMBER
  ============================================================ */

  const copyCertificateNumber = async (value) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setSuccess("Certificate number copied.");
      setError("");
    } catch {
      setError("Unable to copy certificate number.");
    }
  };

  /* ============================================================
     ISSUE MODAL
  ============================================================ */

  const openIssueModal = () => {
    setError("");
    setSuccess("");

    setForm(createEmptyForm());

    clearSelectedPdf();
    clearSelectedImage();

    setShowIssueModal(true);
  };

  const closeIssueModal = () => {
    if (issuing) return;

    setShowIssueModal(false);

    setForm(createEmptyForm());

    clearSelectedPdf();
    clearSelectedImage();
  };

  /* ============================================================
     REUSABLE ACTION BUTTONS
  ============================================================ */

  const CertificateActions = ({ certificate }) => {
    const id = String(certificate.id);
    const isBusy = revokingId === id;

    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          title="Preview certificate"
          onClick={() => previewCertificate(certificate)}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
          <Eye size={16} />
        </button>

        <button
          type="button"
          title="Download certificate PDF"
          onClick={() => downloadCertificate(certificate)}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
        >
          <Download size={16} />
        </button>

        {certificate.status === "revoked" ? (
          <button
            type="button"
            title="Restore certificate"
            disabled={isBusy}
            onClick={() => unrevokeCertificate(certificate)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isBusy ? "animate-spin" : ""}
            />
            Restore
          </button>
        ) : (
          <button
            type="button"
            title="Revoke certificate"
            disabled={isBusy}
            onClick={() => revokeCertificate(certificate)}
            className="rounded-lg border border-red-100 p-2 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
          >
            {isBusy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Ban size={16} />
            )}
          </button>
        )}
      </div>
    );
  };

  /* ============================================================
     PAGE
  ============================================================ */

  return (
    <div className="min-h-screen bg-[#edf3f9] px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* HEADER */}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
              <ShieldCheck size={14} />
              Academy Administration
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#10233f] sm:text-4xl">
              Certificates
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Manage student certificates, upload certificate designs and
              downloadable PDFs, monitor certificate records, and revoke
              or restore certificates when necessary.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => loadCertificates(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                size={17}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={openIssueModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#102c50] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/10 transition hover:bg-[#173d6d]"
            >
              <Plus size={18} />
              Issue Certificate
            </button>
          </div>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            <p className="flex-1">{success}</p>
            <button
              type="button"
              onClick={() => setSuccess("")}
              aria-label="Dismiss success"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Certificates"
            value={stats.total}
            description="All certificate records"
            icon={FileBadge}
            color="bg-blue-50 text-blue-700"
          />

          <StatCard
            title="Issued Certificates"
            value={stats.issued}
            description="Currently valid certificates"
            icon={Award}
            color="bg-emerald-50 text-emerald-700"
          />

          <StatCard
            title="Pending Review"
            value={stats.pending}
            description="Awaiting administrative action"
            icon={Clock3}
            color="bg-amber-50 text-amber-700"
          />

          <StatCard
            title="Revoked Certificates"
            value={stats.revoked}
            description="Certificates no longer valid"
            icon={Ban}
            color="bg-red-50 text-red-700"
          />
        </div>

        {/* CERTIFICATE TABLE */}

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-black text-[#10233f]">
                  Certificate Records
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Browse and manage certificates issued by Scholiqen Academy.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative min-w-0 sm:w-72">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search certificates..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div className="relative">
                  <Filter
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-8 text-sm font-semibold outline-none focus:border-blue-400 sm:w-40"
                  >
                    <option value="all">All statuses</option>
                    <option value="issued">Issued</option>
                    <option value="active">Active</option>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="revoked">Revoked</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-3">
              <Loader2 size={30} className="animate-spin text-blue-600" />
              <p className="text-sm font-semibold text-slate-500">
                Loading certificate records...
              </p>
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <Award size={30} />
              </div>

              <h3 className="mt-5 text-lg font-black text-slate-800">
                No certificates found
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                {search || statusFilter !== "all"
                  ? "Try changing your search or status filter."
                  : "Certificates will appear here when they are issued to students."}
              </p>

              {!search && statusFilter === "all" && (
                <button
                  type="button"
                  onClick={openIssueModal}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#102c50] px-5 py-3 text-sm font-bold text-white hover:bg-[#173d6d]"
                >
                  <Plus size={17} />
                  Issue First Certificate
                </button>
              )}
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-4 font-bold">Student</th>
                      <th className="px-6 py-4 font-bold">Certificate</th>
                      <th className="px-6 py-4 font-bold">Number</th>
                      <th className="px-6 py-4 font-bold">Image</th>
                      <th className="px-6 py-4 font-bold">PDF</th>
                      <th className="px-6 py-4 font-bold">Issue Date</th>
                      <th className="px-6 py-4 font-bold">Status</th>
                      <th className="px-6 py-4 text-right font-bold">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredCertificates.map((certificate) => (
                      <tr
                        key={certificate.id || certificate.certificateNumber}
                        className="transition hover:bg-blue-50/40"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                              <User size={18} />
                            </div>

                            <div>
                              <p className="font-bold text-slate-800">
                                {certificate.studentName}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {certificate.studentReference ||
                                  certificate.studentEmail ||
                                  "No student reference"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <p className="max-w-xs truncate text-sm font-semibold text-slate-800">
                            {certificate.title}
                          </p>
                        </td>

                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() =>
                              copyCertificateNumber(certificate.certificateNumber)
                            }
                            className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900"
                          >
                            {certificate.certificateNumber || "—"}
                            <Copy size={13} />
                          </button>
                        </td>

                        <td className="px-6 py-4">
                          {certificate.hasUploadedImage ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700">
                              <ImageIcon size={14} />
                              Uploaded
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-500">
                              <ImageIcon size={14} />
                              Missing
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          {certificate.hasUploadedPdf ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700">
                              <FileText size={14} />
                              Uploaded
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-500">
                              <FileBadge size={14} />
                              Generated
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-4 text-sm text-slate-600">
                          {formatDate(certificate.issuedAt)}
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge status={certificate.status} />
                        </td>

                        <td className="px-6 py-4">
                          <CertificateActions certificate={certificate} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS */}

              <div className="grid gap-3 p-4 lg:hidden">
                {filteredCertificates.map((certificate) => (
                  <article
                    key={certificate.id || certificate.certificateNumber}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                          <Award size={20} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">
                            {certificate.studentName}
                          </p>

                          <p className="mt-1 truncate text-xs text-slate-500">
                            {certificate.studentReference || "No reference"}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={certificate.status} />
                    </div>

                    <div className="mt-4">
                      <p className="text-sm font-bold text-slate-800">
                        {certificate.title}
                      </p>

                      <p className="mt-2 break-all text-xs text-blue-700">
                        {certificate.certificateNumber || "No certificate number"}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Issued: {formatDate(certificate.issuedAt)}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                        <span className={
                          certificate.hasUploadedImage
                            ? "text-emerald-700"
                            : "text-slate-500"
                        }>
                          Image: {certificate.hasUploadedImage ? "Uploaded" : "Missing"}
                        </span>

                        <span className={
                          certificate.hasUploadedPdf
                            ? "text-emerald-700"
                            : "text-slate-500"
                        }>
                          PDF: {certificate.hasUploadedPdf ? "Uploaded" : "Generated"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <CertificateActions certificate={certificate} />
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 text-xs font-medium text-slate-500">
            Showing {filteredCertificates.length} of {certificates.length} certificate records.
          </div>
        </section>

        {/* =====================================================
            ISSUE CERTIFICATE MODAL
        ===================================================== */}

        {showIssueModal && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeIssueModal();
              }
            }}
          >
            <div className="my-auto w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 bg-[#102c50] px-6 py-5 text-white">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
                    <Award size={15} />
                    Academy Certificates
                  </div>

                  <h2 className="mt-2 text-xl font-black">
                    Issue New Certificate
                  </h2>

                  <p className="mt-1 text-sm text-blue-100/80">
                    Add student details, upload the certificate image and its PDF.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeIssueModal}
                  disabled={issuing}
                  className="rounded-xl p-2 text-white/80 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  aria-label="Close"
                >
                  <X size={21} />
                </button>
              </div>

              <form onSubmit={issueCertificate} className="space-y-5 p-6">

                {/* STUDENT INFORMATION */}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Student Reference *
                    </label>

                    <div className="relative">
                      <Hash
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        required
                        value={form.studentReference}
                        onChange={(event) =>
                          updateForm("studentReference", event.target.value)
                        }
                        placeholder="Student Academy reference"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold text-slate-700">
                      Student Full Name *
                    </label>

                    <div className="relative">
                      <User
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />

                      <input
                        required
                        value={form.studentName}
                        onChange={(event) =>
                          updateForm("studentName", event.target.value)
                        }
                        placeholder="Full name"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Student Email
                  </label>

                  <input
                    type="email"
                    value={form.studentEmail}
                    onChange={(event) =>
                      updateForm("studentEmail", event.target.value)
                    }
                    placeholder="student@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                {/* CERTIFICATE DETAILS */}

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Certificate Title *
                  </label>

                  <div className="relative">
                    <GraduationCap
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      required
                      value={form.title}
                      onChange={(event) =>
                        updateForm("title", event.target.value)
                      }
                      placeholder="Certificate of Achievement"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Achievement Description
                  </label>

                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Describe the achievement or programme completed..."
                    className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-700">
                    Issue Date
                  </label>

                  <div className="relative">
                    <CalendarDays
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="date"
                      value={form.issueDate}
                      onChange={(event) =>
                        updateForm("issueDate", event.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {/* CERTIFICATE IMAGE UPLOAD */}

                <div className="overflow-hidden rounded-2xl border border-blue-200 bg-[#f5f9ff]">
                  <div className="border-b border-blue-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <ImageIcon size={20} />
                      </div>

                      <div>
                        <h3 className="font-black text-[#10233f]">
                          Certificate Display Image *
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          This is the certificate design students will see.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5">
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/png,image/jpeg,.jpg,.jpeg,.png"
                      onChange={handleImageSelection}
                      className="hidden"
                    />

                    {!certificateImage ? (
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-300 bg-white px-5 py-9 text-center transition hover:border-blue-500 hover:bg-blue-50/60"
                      >
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                          <Upload size={27} />
                        </div>

                        <p className="mt-4 text-sm font-black text-[#10233f]">
                          Upload certificate image
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          Choose the official certificate design from your computer.
                        </p>

                        <span className="mt-4 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                          JPG / JPEG / PNG · Maximum 5 MB
                        </span>
                      </button>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-700">
                              <ImageIcon size={23} />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-black text-slate-800">
                                {certificateImage.name}
                              </p>

                              <p className="mt-1 text-xs font-medium text-slate-500">
                                {formatFileSize(certificateImage.size)} · Certificate image
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 gap-2">
                            <button
                              type="button"
                              onClick={() => imageInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                            >
                              <Upload size={14} />
                              Replace
                            </button>

                            <button
                              type="button"
                              onClick={clearSelectedImage}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={14} />
                              Remove
                            </button>
                          </div>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                          <div className="border-b border-slate-100 px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Eye size={16} className="text-blue-700" />
                              <span className="text-sm font-bold text-slate-700">
                                Certificate Image Preview
                              </span>
                            </div>
                          </div>

                          <div className="bg-slate-100 p-3 sm:p-5">
                            <img
                              src={imagePreviewUrl}
                              alt="Certificate design preview"
                              className="mx-auto max-h-[500px] w-full rounded-lg object-contain shadow-md"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <p className="mt-3 text-xs leading-5 text-slate-500">
                      This image is the main visual certificate displayed to
                      the student. The PDF below is the downloadable version.
                    </p>
                  </div>
                </div>

                {/* CERTIFICATE PDF UPLOAD */}

                <div className="overflow-hidden rounded-2xl border border-blue-200 bg-[#f5f9ff]">
                  <div className="border-b border-blue-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                        <FileText size={20} />
                      </div>

                      <div>
                        <h3 className="font-black text-[#10233f]">
                          Downloadable Certificate PDF *
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Students will download this official PDF file.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5">
                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handlePdfSelection}
                      className="hidden"
                    />

                    {!certificatePdf ? (
                      <button
                        type="button"
                        onClick={() => pdfInputRef.current?.click()}
                        className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-300 bg-white px-5 py-9 text-center transition hover:border-blue-500 hover:bg-blue-50/60"
                      >
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                          <FileText size={27} />
                        </div>

                        <p className="mt-4 text-sm font-black text-[#10233f]">
                          Choose certificate PDF
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          Click to browse your computer
                        </p>

                        <span className="mt-4 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                          PDF only · Maximum 10 MB
                        </span>
                      </button>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-red-600">
                              <FileText size={23} />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-black text-slate-800">
                                {certificatePdf.name}
                              </p>

                              <p className="mt-1 text-xs font-medium text-slate-500">
                                {formatFileSize(certificatePdf.size)} · PDF document
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 gap-2">
                            <button
                              type="button"
                              onClick={() => pdfInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                            >
                              <Upload size={14} />
                              Replace
                            </button>

                            <button
                              type="button"
                              onClick={clearSelectedPdf}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 size={14} />
                              Remove
                            </button>
                          </div>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Eye size={16} className="text-blue-700" />
                              <span className="text-sm font-bold text-slate-700">
                                PDF Preview
                              </span>
                            </div>

                            <a
                              href={pdfPreviewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900"
                            >
                              Open separately
                              <ExternalLink size={13} />
                            </a>
                          </div>

                          <iframe
                            title="Selected certificate PDF preview"
                            src={pdfPreviewUrl}
                            className="h-[360px] w-full bg-slate-100"
                          />
                        </div>
                      </div>
                    )}

                    <p className="mt-3 text-xs leading-5 text-slate-500">
                      This PDF is stored separately from the display image and
                      is used for the student's download.
                    </p>
                  </div>
                </div>

                {/* ISSUANCE NOTICE */}

                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck
                      size={20}
                      className="mt-0.5 shrink-0 text-blue-700"
                    />

                    <div>
                      <p className="text-sm font-bold text-blue-900">
                        Administrator issuance
                      </p>

                      <p className="mt-1 text-xs leading-5 text-blue-800/80">
                        Both files will be attached to this certificate record.
                        The image is used for display, while the PDF is used for
                        downloading. The backend generates a unique certificate
                        number and stores both files.
                      </p>
                    </div>
                  </div>
                </div>

                {/* BUTTONS */}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeIssueModal}
                    disabled={issuing}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={issuing || !certificatePdf || !certificateImage}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#102c50] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-950/10 transition hover:bg-[#173d6d] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {issuing ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Uploading and issuing...
                      </>
                    ) : (
                      <>
                        <Award size={17} />
                        Issue Certificate
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* =====================================================
            CERTIFICATE DETAILS MODAL
        ===================================================== */}

        {selectedCertificate && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeDetailsModal();
              }
            }}
          >
            <div className="my-auto w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl">
              <div className="flex items-center justify-between bg-[#102c50] px-6 py-5 text-white">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
                    <FileBadge size={15} />
                    Certificate Record
                  </div>

                  <h2 className="mt-2 text-xl font-black">
                    Certificate Details
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeDetailsModal}
                  className="rounded-xl p-2 text-white/80 hover:bg-white/10 hover:text-white"
                  aria-label="Close"
                >
                  <X size={21} />
                </button>
              </div>

              <div className="grid gap-6 p-6 lg:grid-cols-[0.85fr_1.4fr]">

                {/* CERTIFICATE INFORMATION */}

                <div className="space-y-5">
                  <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-blue-700 shadow-sm">
                      <Award size={29} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                        Certificate Holder
                      </p>

                      <h3 className="mt-1 truncate text-lg font-black text-[#10233f]">
                        {selectedCertificate.studentName}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {selectedCertificate.studentReference || "No reference"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Certificate Title
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      {selectedCertificate.title}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Status
                    </p>
                    <div className="mt-2">
                      <StatusBadge status={selectedCertificate.status} />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Certificate Number
                    </p>
                    <p className="mt-2 break-all text-sm font-bold text-blue-700">
                      {selectedCertificate.certificateNumber || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Issue Date
                    </p>
                    <p className="mt-2 text-sm font-bold text-slate-800">
                      {formatDate(selectedCertificate.issuedAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Student Email
                    </p>
                    <p className="mt-2 break-all text-sm font-semibold text-slate-700">
                      {selectedCertificate.studentEmail || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Certificate Image
                    </p>
                    <p className="mt-2 break-all text-sm font-semibold text-emerald-700">
                      {selectedCertificate.imageFileName ||
                        (selectedCertificate.hasUploadedImage
                          ? "Uploaded image"
                          : "No uploaded image")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Certificate PDF
                    </p>
                    <p className="mt-2 break-all text-sm font-semibold text-emerald-700">
                      {selectedCertificate.pdfFileName ||
                        (selectedCertificate.hasUploadedPdf
                          ? "Uploaded PDF"
                          : "Generated PDF")}
                    </p>
                  </div>

                  {selectedCertificate.revokedAt && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-red-500">
                        Revocation Date
                      </p>
                      <p className="mt-2 text-sm font-bold text-red-700">
                        {formatDate(selectedCertificate.revokedAt)}
                      </p>
                    </div>
                  )}

                  {selectedCertificate.description && (
                    <div className="rounded-2xl border border-slate-200 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Achievement Description
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {selectedCertificate.description}
                      </p>
                    </div>
                  )}

                  {/* CERTIFICATE ACTIONS */}

                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() =>
                        copyCertificateNumber(selectedCertificate.certificateNumber)
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <Copy size={15} />
                      Copy Number
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadCertificate(selectedCertificate)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#102c50] px-3 py-3 text-xs font-bold text-white hover:bg-[#173d6d]"
                    >
                      <Download size={15} />
                      Download PDF
                    </button>

                    {selectedCertificate.status === "revoked" ? (
                      <button
                        type="button"
                        disabled={revokingId === String(selectedCertificate.id)}
                        onClick={() => unrevokeCertificate(selectedCertificate)}
                        className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <RefreshCw
                          size={15}
                          className={
                            revokingId === String(selectedCertificate.id)
                              ? "animate-spin"
                              : ""
                          }
                        />
                        Restore Certificate
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={revokingId === String(selectedCertificate.id)}
                        onClick={() => revokeCertificate(selectedCertificate)}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-3 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {revokingId === String(selectedCertificate.id) ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          <Ban size={15} />
                        )}
                        Revoke
                      </button>
                    )}
                  </div>
                </div>

                {/* IMAGE AND PDF PREVIEWS */}

                <div className="space-y-5">

                  {/* IMAGE PREVIEW */}

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="border-b border-slate-200 bg-white px-4 py-4">
                      <div className="flex items-center gap-2">
                        <ImageIcon size={17} className="text-blue-700" />
                        <h3 className="text-sm font-black text-[#10233f]">
                          Student-Facing Certificate Image
                        </h3>
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        This is the image students see on their certificate page.
                      </p>
                    </div>

                    {imageLoading ? (
                      <div className="flex min-h-64 flex-col items-center justify-center gap-3">
                        <Loader2 size={28} className="animate-spin text-blue-600" />
                        <p className="text-sm font-semibold text-slate-500">
                          Loading certificate image...
                        </p>
                      </div>
                    ) : imagePreviewError ? (
                      <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
                        <AlertCircle size={30} className="text-red-500" />

                        <p className="mt-3 text-sm font-bold text-red-700">
                          Image preview unavailable
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          {imagePreviewError}
                        </p>
                      </div>
                    ) : certificateImagePreviewUrl ? (
                      <div className="bg-slate-100 p-3 sm:p-5">
                        <img
                          src={certificateImagePreviewUrl}
                          alt={`${selectedCertificate.studentName} certificate`}
                          className="mx-auto max-h-[480px] w-full rounded-lg object-contain shadow-md"
                        />
                      </div>
                    ) : (
                      <div className="flex min-h-64 items-center justify-center">
                        <p className="text-sm text-slate-500">
                          No certificate image available.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* PDF PREVIEW */}

                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="flex flex-col justify-between gap-2 border-b border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <FileText size={17} className="text-blue-700" />

                          <h3 className="text-sm font-black text-[#10233f]">
                            Downloadable Certificate PDF
                          </h3>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          Official PDF document for downloading and printing.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => downloadCertificate(selectedCertificate)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Download size={14} />
                        Download
                      </button>
                    </div>

                    {previewLoading ? (
                      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
                        <Loader2 size={30} className="animate-spin text-blue-600" />

                        <p className="text-sm font-semibold text-slate-500">
                          Loading certificate PDF...
                        </p>
                      </div>
                    ) : previewError ? (
                      <div className="flex min-h-[400px] flex-col items-center justify-center px-5 text-center">
                        <AlertCircle size={32} className="text-red-500" />

                        <p className="mt-3 text-sm font-bold text-red-700">
                          PDF preview unavailable
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          {previewError}
                        </p>

                        <button
                          type="button"
                          onClick={() => previewCertificate(selectedCertificate)}
                          className="mt-4 rounded-lg bg-[#102c50] px-4 py-2 text-xs font-bold text-white"
                        >
                          Try again
                        </button>
                      </div>
                    ) : certificatePreviewUrl ? (
                      <iframe
                        title="Saved certificate PDF"
                        src={certificatePreviewUrl}
                        className="h-[500px] w-full bg-slate-100"
                      />
                    ) : (
                      <div className="flex min-h-[400px] items-center justify-center">
                        <p className="text-sm text-slate-500">
                          No PDF preview available.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
