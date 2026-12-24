
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Download,
  Eye,
  FileBadge,
  GraduationCap,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  AlertCircle,
  FileText,
} from "lucide-react";

/* =========================================================
   API CONFIGURATION
========================================================= */

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const API_BASE = API_BASE_URL.endsWith("/api/academy")
  ? API_BASE_URL
  : API_BASE_URL.endsWith("/api")
    ? `${API_BASE_URL}/academy`
    : `${API_BASE_URL}/api/academy`;

const TOKEN_KEYS = [
  "scholiqen_academy_token",
  "academy_token",
  "scholiqen_token",
  "access_token",
  "token",
  "scholiqen_auth_token",
];

/* =========================================================
   HELPERS
========================================================= */

function getStudentToken() {
  for (const key of TOKEN_KEYS) {
    const token = localStorage.getItem(key);

    if (token) return token;
  }

  return "";
}

function getAuthHeaders() {
  const token = getStudentToken();

  return {
    Accept: "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
          "x-academy-token": token,
          "x-student-token": token,
        }
      : {}),
  };
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    credentials: "include",
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = "Something went wrong. Please try again.";

    try {
      const data = await response.json();
      message = data.message || data.error || message;
    } catch {
      // Keep the default message.
    }

    throw new Error(message);
  }

  return response;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getCertificateId(certificate) {
  return (
    certificate.id ||
    certificate.certificate_id ||
    certificate.certificateId ||
    certificate.reference ||
    ""
  );
}

function getCertificateTitle(certificate) {
  return (
    certificate.title ||
    certificate.certificate_title ||
    certificate.name ||
    certificate.course_name ||
    certificate.subject ||
    "Certificate of Achievement"
  );
}

function getCertificateDate(certificate) {
  return (
    certificate.issued_at ||
    certificate.issuedAt ||
    certificate.issue_date ||
    certificate.created_at ||
    certificate.createdAt ||
    certificate.date_issued ||
    null
  );
}

function getCertificateNumber(certificate) {
  return (
    certificate.certificate_number ||
    certificate.certificateNumber ||
    certificate.reference ||
    certificate.certificate_reference ||
    "Not provided"
  );
}

/* =========================================================
   SMALL COMPONENTS
========================================================= */

function CertificateStat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

function CertificateCard({
  certificate,
  onPreview,
  onDownload,
  downloading,
}) {
  const title = getCertificateTitle(certificate);
  const date = getCertificateDate(certificate);
  const number = getCertificateNumber(certificate);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
    >
      <div className="relative overflow-hidden bg-gradient-to-br from-[#102c50] via-[#174578] to-[#2563a5] p-6">
        <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full border-[18px] border-white/5" />
        <div className="absolute -bottom-16 -left-8 h-36 w-36 rounded-full border-[18px] border-white/5" />

        <div className="relative flex items-start justify-between">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white backdrop-blur">
            <Award size={30} />
          </div>

          <span className="flex items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1.5 text-xs font-semibold text-emerald-100">
            <CheckCircle2 size={13} />
            Issued
          </span>
        </div>

        <div className="relative mt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
            Scholiqen Academy
          </p>

          <h3 className="mt-2 line-clamp-2 text-xl font-bold text-white">
            {title}
          </h3>

          <p className="mt-2 text-sm text-blue-100">
            Official Certificate
          </p>
        </div>

        <div className="relative mt-7 flex items-center justify-between border-t border-white/15 pt-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-blue-200">
              Certificate number
            </p>
            <p className="mt-1 text-xs font-semibold text-white">
              {number}
            </p>
          </div>

          <ShieldCheck className="text-blue-200" size={28} />
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <CalendarDays size={16} className="text-blue-600" />
          <span>Issued {formatDate(date)}</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onPreview(certificate)}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
          >
            <Eye size={17} />
            Preview
          </button>

          <button
            type="button"
            disabled={downloading}
            onClick={() => onDownload(certificate)}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Download size={17} />
            )}
            Download
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   MAIN CERTIFICATES PAGE
========================================================= */

export default function StudentAchievements() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);

  const [downloadingId, setDownloadingId] = useState(null);

  /* =======================================================
     LOAD ADMIN-ISSUED CERTIFICATES
  ======================================================= */

  const loadCertificates = useCallback(async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    setError("");

    try {
      const response = await apiRequest("/student/certificates");
      const data = await response.json();

      const records = Array.isArray(data)
        ? data
        : data.certificates ||
          data.data?.certificates ||
          data.data ||
          [];

      setCertificates(Array.isArray(records) ? records : []);
    } catch (err) {
      console.error("Certificate loading error:", err);
      setError(err.message || "Unable to load your certificates.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCertificates(true);
  }, [loadCertificates]);

  /* =======================================================
     FILTER CERTIFICATES
  ======================================================= */

  const filteredCertificates = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return certificates;

    return certificates.filter((certificate) => {
      const searchable = [
        getCertificateTitle(certificate),
        getCertificateNumber(certificate),
        certificate.subject,
        certificate.course_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });
  }, [certificates, search]);

  /* =======================================================
     DOWNLOAD CERTIFICATE
  ======================================================= */

  const handleDownload = async (certificate) => {
    const id = getCertificateId(certificate);

    if (!id) {
      setError("This certificate does not have a valid ID.");
      return;
    }

    setDownloadingId(id);
    setError("");

    try {
      const response = await apiRequest(
        `/student/certificates/${encodeURIComponent(id)}/download`,
        {
          headers: {
            Accept: "application/pdf, application/octet-stream",
          },
        }
      );

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The certificate file is empty.");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `Scholiqen-Certificate-${id}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Certificate download error:", err);
      setError(err.message || "Unable to download this certificate.");
    } finally {
      setDownloadingId(null);
    }
  };

  /* =======================================================
     PREVIEW CERTIFICATE
  ======================================================= */

  const handlePreview = async (certificate) => {
    const id = getCertificateId(certificate);

    if (!id) {
      setError("This certificate does not have a valid ID.");
      return;
    }

    setSelectedCertificate(certificate);
    setPreviewLoading(true);
    setPreviewUrl("");
    setError("");

    try {
      const response = await apiRequest(
        `/student/certificates/${encodeURIComponent(id)}/download`,
        {
          headers: {
            Accept: "application/pdf, application/octet-stream",
          },
        }
      );

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The certificate preview is empty.");
      }

      const url = window.URL.createObjectURL(blob);
      setPreviewUrl(url);
    } catch (err) {
      console.error("Certificate preview error:", err);
      setError(err.message || "Unable to preview this certificate.");
      setSelectedCertificate(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  /* =======================================================
     CLOSE PREVIEW
  ======================================================= */

  const closePreview = () => {
    if (previewUrl) {
      window.URL.revokeObjectURL(previewUrl);
    }

    setPreviewUrl("");
    setSelectedCertificate(null);
    setPreviewLoading(false);
  };

  useEffect(() => {
    return () => {
      if (previewUrl) {
        window.URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="min-h-screen bg-[#edf3f9] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-700">
              <GraduationCap size={18} />
              Student Portal
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              My Certificates
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              View and download your official certificates issued by
              Scholiqen Academy.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadCertificates(false)}
            disabled={refreshing || loading}
            className="flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-60 sm:self-auto"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* INTRO BANNER */}

        <div className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-r from-[#102c50] via-[#174578] to-[#2563a5] p-6 shadow-lg sm:p-8">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />
          <div className="absolute -bottom-24 right-40 h-52 w-52 rounded-full border-[25px] border-white/5" />

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-blue-100">
                <ShieldCheck size={14} />
                Official Academic Recognition
              </span>

              <h2 className="mt-4 text-2xl font-bold text-white sm:text-3xl">
                Your achievements, officially recognised.
              </h2>

              <p className="mt-3 text-sm leading-6 text-blue-100">
                Your certificates are made available here once they
                have been officially issued by the academy administration.
              </p>
            </div>

            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-white/20 bg-white/10 text-white">
              <Award size={52} strokeWidth={1.4} />
            </div>
          </div>
        </div>

        {/* STATISTICS */}

        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CertificateStat
            icon={Award}
            label="Certificates Issued"
            value={certificates.length}
          />

          <CertificateStat
            icon={ShieldCheck}
            label="Officially Recognised"
            value={certificates.length}
          />
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <div className="flex-1">{error}</div>
            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 hover:bg-red-100"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* CERTIFICATE LIST */}

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Your Certificates
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Certificates officially issued to you by the academy.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search certificates..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center">
              <Loader2 size={35} className="animate-spin text-blue-600" />
              <p className="mt-4 text-sm font-medium text-slate-500">
                Loading your certificates...
              </p>
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600">
                {search ? (
                  <Search size={34} />
                ) : (
                  <FileBadge size={38} />
                )}
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-800">
                {search
                  ? "No matching certificates"
                  : "No certificates issued yet"}
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                {search
                  ? "Try another search term."
                  : "When the academy administration issues a certificate to you, it will appear here. You can then preview and download it."}
              </p>

              {!search && (
                <div className="mt-5 flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700">
                  <ShieldCheck size={15} />
                  Awaiting official issuance
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="mb-5 flex items-center gap-2 text-sm text-slate-500">
                <FileText size={16} />
                Showing {filteredCertificates.length} certificate
                {filteredCertificates.length === 1 ? "" : "s"}
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredCertificates.map((certificate, index) => {
                  const id =
                    getCertificateId(certificate) || `certificate-${index}`;

                  return (
                    <CertificateCard
                      key={id}
                      certificate={certificate}
                      onPreview={handlePreview}
                      onDownload={handleDownload}
                      downloading={downloadingId === id}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* FOOTER */}

        <div className="mt-6 flex flex-col items-center justify-center gap-2 pb-6 text-center">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <ShieldCheck size={17} className="text-blue-600" />
            Scholiqen Academy
          </div>

          <p className="text-xs text-slate-400">
            Certificates displayed here are those officially issued by the academy.
          </p>
        </div>
      </div>

      {/* CERTIFICATE PREVIEW MODAL */}

      <AnimatePresence>
        {selectedCertificate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closePreview();
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.98 }}
              className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
                <div className="min-w-0">
                  <h3 className="truncate font-bold text-slate-900">
                    {getCertificateTitle(selectedCertificate)}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Official certificate preview
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownload(selectedCertificate)}
                    disabled={!!downloadingId}
                    className="flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Download size={16} />
                    <span className="hidden sm:inline">Download</span>
                  </button>

                  <button
                    type="button"
                    onClick={closePreview}
                    className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-100"
                    aria-label="Close preview"
                  >
                    <X size={19} />
                  </button>
                </div>
              </div>

              <div className="min-h-[350px] flex-1 bg-slate-100">
                {previewLoading ? (
                  <div className="flex h-[60vh] flex-col items-center justify-center">
                    <Loader2 size={35} className="animate-spin text-blue-600" />
                    <p className="mt-3 text-sm text-slate-500">
                      Preparing certificate preview...
                    </p>
                  </div>
                ) : previewUrl ? (
                  <iframe
                    title="Certificate preview"
                    src={previewUrl}
                    className="h-[75vh] w-full border-0"
                  />
                ) : (
                  <div className="flex h-[60vh] items-center justify-center text-sm text-slate-500">
                    Certificate preview is unavailable.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
