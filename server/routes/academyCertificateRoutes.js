
import express from "express";
import crypto from "crypto";
import PDFDocument from "pdfkit";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pool from "../lib/db.js";
import { resolveAuthenticatedStudent } from "./academyEnrollmentRoutes.js";
import { requireAdmin } from "./adminRoutes.js";

const router = express.Router();

const CERTIFICATE_TABLE = "academy_certificates";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CERTIFICATE_UPLOAD_DIR = path.resolve(
  __dirname,
  "../uploads/academy-certificates"
);

const MAX_PDF_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

/* =========================================================
   MULTIPART UPLOAD CONFIGURATION
   Accepts:
   - certificateImage
   - certificatePdf
========================================================= */

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_SIZE,
    files: 2,
  },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname || "").toLowerCase();

    if (file.fieldname === "certificateImage") {
      const validImage =
        ALLOWED_IMAGE_TYPES[file.mimetype] &&
        [".png", ".jpg", ".jpeg", ".webp"].includes(extension);

      if (!validImage) {
        return callback(
          new Error("Certificate image must be PNG, JPG, JPEG, or WebP.")
        );
      }

      return callback(null, true);
    }

    if (file.fieldname === "certificatePdf") {
      if (
        file.mimetype !== "application/pdf" ||
        extension !== ".pdf"
      ) {
        return callback(
          new Error("Only PDF certificate documents are allowed.")
        );
      }

      return callback(null, true);
    }

    return callback(
      new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname)
    );
  },
});

const certificateUpload = upload.fields([
  { name: "certificateImage", maxCount: 1 },
  { name: "certificatePdf", maxCount: 1 },
]);

/* =========================================================
   HELPERS
========================================================= */

function clean(value) {
  if (value === undefined || value === null) return "";
  return String(value).trim();
}

function createCertificateNumber() {
  const year = new Date().getFullYear();
  const random = crypto.randomBytes(5).toString("hex").toUpperCase();

  return `SQA-CERT-${year}-${random}`;
}

function getStudentReference(auth = {}) {
  const student = auth.student || {};
  const serialized = auth.serialized || {};
  const decoded = auth.decoded || {};

  const candidates = [
    // Raw student enrollment record
    student.student_reference,
    student.studentReference,
    student.student_reference_number,
    student.studentReferenceNumber,
    student.enrollment_reference,
    student.enrollmentReference,
    student.reference,
    student.reference_number,
    student.referenceNumber,
    student.admission_number,
    student.admissionNumber,
    student.student_ref,
    student.studentRef,

    // Serialized student record
    serialized.student_reference,
    serialized.studentReference,
    serialized.studentRef,
    serialized.student_ref,
    serialized.reference,

    // JWT payload
    decoded.student_reference,
    decoded.studentReference,
    decoded.studentRef,
    decoded.student_ref,
    decoded.reference,

    // Outer authentication object
    auth.student_reference,
    auth.studentReference,
    auth.studentRef,
    auth.student_ref,
    auth.reference,
  ];

  for (const candidate of candidates) {
    const reference = clean(candidate);

    if (reference) {
      return reference;
    }
  }

  return "";
}

function normalizeCertificate(row) {
  return {
    id: row.id,
    certificate_number: row.certificate_number,
    student_reference: row.student_reference,
    student_name: row.student_name,
    student_email: row.student_email,
    title: row.title,
    description: row.description,
    subject: row.subject,
    course_name: row.course_name,
    issued_at: row.issued_at,
    issued_by: row.issued_by,
    status: row.status,
    revoked_at: row.revoked_at,
    revoked_by: row.revoked_by,
    revocation_reason: row.revocation_reason,

    image_file_name: row.image_file_name || null,
    image_mime_type: row.image_mime_type || null,
    has_uploaded_image: Boolean(row.image_file_path),

    pdf_file_name: row.pdf_file_name || null,
    pdf_mime_type: row.pdf_mime_type || null,
    has_uploaded_pdf: Boolean(row.pdf_file_path),
  };
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function getStoredFilePath(storedPath) {
  if (!storedPath) return null;

  const filename = path.basename(storedPath);
  const fullPath = path.resolve(CERTIFICATE_UPLOAD_DIR, filename);

  if (!fullPath.startsWith(`${CERTIFICATE_UPLOAD_DIR}${path.sep}`)) {
    return null;
  }

  return fullPath;
}

function getUploadedFiles(req) {
  return {
    image: req.files?.certificateImage?.[0] || null,
    pdf: req.files?.certificatePdf?.[0] || null,
  };
}

function validateImage(file) {
  if (!file) return null;

  if (file.size > MAX_IMAGE_SIZE) {
    return "Certificate image must not be larger than 5 MB.";
  }

  const extension = path.extname(file.originalname || "").toLowerCase();
  const mimeExtension = ALLOWED_IMAGE_TYPES[file.mimetype];

  if (!mimeExtension) {
    return "Unsupported certificate image format.";
  }

  if (![".png", ".jpg", ".jpeg", ".webp"].includes(extension)) {
    return "Certificate image must be PNG, JPG, JPEG, or WebP.";
  }

  const buffer = file.buffer;

  let validSignature = false;

  if (file.mimetype === "image/png") {
    validSignature =
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );
  }

  if (file.mimetype === "image/jpeg") {
    validSignature =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
  }

  if (file.mimetype === "image/webp") {
    validSignature =
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";
  }

  if (!validSignature) {
    return "The uploaded certificate image is invalid or corrupted.";
  }

  return null;
}

function validatePdf(file) {
  if (!file) return null;

  if (
    file.mimetype !== "application/pdf" ||
    path.extname(file.originalname || "").toLowerCase() !== ".pdf"
  ) {
    return "Only PDF certificate documents are allowed.";
  }

  if (
    !file.buffer ||
    file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-"
  ) {
    return "The uploaded certificate PDF is invalid or corrupted.";
  }

  return null;
}

async function saveUploadedFile(file, extension) {
  const filename = `${crypto.randomUUID()}${extension}`;
  const fullPath = path.join(CERTIFICATE_UPLOAD_DIR, filename);

  await fs.promises.mkdir(CERTIFICATE_UPLOAD_DIR, {
    recursive: true,
  });

  await fs.promises.writeFile(fullPath, file.buffer, {
    flag: "wx",
  });

  return filename;
}

async function removeStoredFile(filename) {
  if (!filename) return;

  const filePath = getStoredFilePath(filename);

  if (filePath) {
    await fs.promises.unlink(filePath).catch(() => {});
  }
}

async function sendStoredFile(
  storedPath,
  originalName,
  mimeType,
  res,
  download = false
) {
  const filePath = getStoredFilePath(storedPath);

  if (!filePath || !fs.existsSync(filePath)) {
    return res.status(404).json({
      success: false,
      message: "The requested certificate file could not be found.",
    });
  }

  const filename = path
    .basename(originalName || path.basename(filePath))
    .replace(/["\\]/g, "");

  res.setHeader("Content-Type", mimeType || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${filename}"`
  );

  res.setHeader("X-Content-Type-Options", "nosniff");

  return res.sendFile(filePath);
}

/* =========================================================
   DATABASE INITIALIZATION
========================================================= */

export async function ensureCertificateTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${CERTIFICATE_TABLE} (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

      certificate_number VARCHAR(120) UNIQUE NOT NULL,

      student_reference VARCHAR(150) NOT NULL,
      student_name VARCHAR(255) NOT NULL,
      student_email VARCHAR(255),

      title VARCHAR(255) NOT NULL,
      description TEXT,

      subject VARCHAR(150),
      course_name VARCHAR(255),

      issued_by VARCHAR(150),

      status VARCHAR(30) NOT NULL DEFAULT 'issued'
        CHECK (status IN ('issued', 'revoked')),

      issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

      revoked_at TIMESTAMPTZ,
      revoked_by VARCHAR(150),
      revocation_reason TEXT,

      image_file_path TEXT,
      image_file_name VARCHAR(255),
      image_mime_type VARCHAR(100),

      pdf_file_path TEXT,
      pdf_file_name VARCHAR(255),
      pdf_mime_type VARCHAR(100),

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE ${CERTIFICATE_TABLE}
      ADD COLUMN IF NOT EXISTS image_file_path TEXT,
      ADD COLUMN IF NOT EXISTS image_file_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS image_mime_type VARCHAR(100),
      ADD COLUMN IF NOT EXISTS pdf_file_path TEXT,
      ADD COLUMN IF NOT EXISTS pdf_file_name VARCHAR(255),
      ADD COLUMN IF NOT EXISTS pdf_mime_type VARCHAR(100);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS
    idx_academy_certificates_student_reference
    ON ${CERTIFICATE_TABLE}(student_reference);
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS
    idx_academy_certificates_issued_at
    ON ${CERTIFICATE_TABLE}(issued_at DESC);
  `);

  await fs.promises.mkdir(CERTIFICATE_UPLOAD_DIR, {
    recursive: true,
  });

  console.log("Academy certificate tables initialized.");
}

/* =========================================================
   STUDENT AUTHENTICATION
========================================================= */
async function authenticateStudent(req, res, next) {
  try {
    const student = await resolveAuthenticatedStudent(req);

    if (!student) {
      return res.status(401).json({
        success: false,
        message: "Student authentication required.",
      });
    }

    req.academyStudent = student;
    return next();
  } catch (error) {
    console.error("Student certificate authentication:", error);

    return res.status(401).json({
      success: false,
      message: "Unable to authenticate student.",
    });
  }
}

/* =========================================================
   GENERATED PDF FALLBACK
========================================================= */

function generateCertificatePDF(certificate, res, download = false) {
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margins: {
      top: 45,
      bottom: 45,
      left: 55,
      right: 55,
    },
    bufferPages: true,
  });

  const filename = `${certificate.certificate_number}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename="${filename}"`
  );

  doc.pipe(res);

  const width = doc.page.width;
  const height = doc.page.height;

  doc.rect(0, 0, width, height).fill("#f4f8fd");

  doc
    .lineWidth(5)
    .strokeColor("#15365f")
    .rect(22, 22, width - 44, height - 44)
    .stroke();

  doc
    .lineWidth(1.5)
    .strokeColor("#c5a45a")
    .rect(34, 34, width - 68, height - 68)
    .stroke();

  doc
    .fillColor("#15365f")
    .font("Helvetica-Bold")
    .fontSize(25)
    .text("SCHOLIQEN ACADEMY", 60, 75, {
      align: "center",
    });

  doc
    .fillColor("#64748b")
    .font("Helvetica")
    .fontSize(10)
    .text("LEARNING • EXCELLENCE • ACHIEVEMENT", 60, 110, {
      align: "center",
      characterSpacing: 2,
    });

  doc
    .fillColor("#b38b36")
    .font("Helvetica-Bold")
    .fontSize(14)
    .text("CERTIFICATE OF ACHIEVEMENT", 60, 145, {
      align: "center",
    });

  doc
    .fillColor("#15365f")
    .font("Helvetica")
    .fontSize(13)
    .text("This certificate is proudly presented to", 60, 180, {
      align: "center",
    });

  doc
    .fillColor("#15365f")
    .font("Helvetica-Bold")
    .fontSize(31)
    .text(certificate.student_name, 65, 220, {
      align: "center",
      width: width - 130,
    });

  doc
    .moveTo(170, 270)
    .lineTo(width - 170, 270)
    .lineWidth(1)
    .strokeColor("#c5a45a")
    .stroke();

  doc
    .fillColor("#475569")
    .font("Helvetica")
    .fontSize(13)
    .text(
      certificate.description ||
        "In recognition of demonstrated dedication, commitment and achievement.",
      100,
      295,
      {
        align: "center",
        width: width - 200,
        lineGap: 5,
      }
    );

  if (certificate.course_name || certificate.subject) {
    doc
      .fillColor("#15365f")
      .font("Helvetica-Bold")
      .fontSize(17)
      .text(certificate.course_name || certificate.subject, 80, 355, {
        align: "center",
        width: width - 160,
      });
  }

  doc
    .fillColor("#64748b")
    .font("Helvetica")
    .fontSize(11)
    .text(
      `Issued on ${new Date(certificate.issued_at).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })}`,
      60,
      405,
      {
        align: "center",
      }
    );

  doc
    .fillColor("#15365f")
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(
      `Certificate No: ${certificate.certificate_number}`,
      60,
      height - 105,
      {
        align: "center",
      }
    );

  doc
    .fillColor("#64748b")
    .font("Helvetica")
    .fontSize(9)
    .text("Officially issued by Scholiqen Academy", 60, height - 85, {
      align: "center",
    });

  doc.end();
}

async function sendCertificatePdf(row, res, download = false) {
  if (row.pdf_file_path) {
    return sendStoredFile(
      row.pdf_file_path,
      row.pdf_file_name || `${row.certificate_number}.pdf`,
      "application/pdf",
      res,
      download
    );
  }

  return generateCertificatePDF(row, res, download);
}

/* =========================================================
   PUBLIC: VERIFY CERTIFICATE
========================================================= */

router.get(
  "/verify/:certificateNumber",
  asyncHandler(async (req, res) => {
    const certificateNumber = clean(req.params.certificateNumber);

    const result = await pool.query(
      `
      SELECT
        certificate_number,
        student_name,
        title,
        subject,
        course_name,
        issued_at,
        status
      FROM ${CERTIFICATE_TABLE}
      WHERE certificate_number = $1
      LIMIT 1
      `,
      [certificateNumber]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: "Certificate not found.",
      });
    }

    const certificate = result.rows[0];

    if (certificate.status !== "issued") {
      return res.status(410).json({
        success: false,
        valid: false,
        message: "This certificate is no longer valid.",
      });
    }

    return res.json({
      success: true,
      valid: true,
      certificate,
    });
  })
);

/* =========================================================
   ADMIN: ISSUE CERTIFICATE
   Accepts BOTH image and PDF.
========================================================= */

router.post(
  "/admin/issue",
  requireAdmin,
  certificateUpload,
  asyncHandler(async (req, res) => {
    const {
      studentReference,
      studentName,
      studentEmail,
      title,
      description,
      subject,
      courseName,
      issueDate,
    } = req.body || {};

    const { image, pdf } = getUploadedFiles(req);

    if (!clean(studentReference)) {
      return res.status(400).json({
        success: false,
        message: "Student reference is required.",
      });
    }

    if (!clean(studentName)) {
      return res.status(400).json({
        success: false,
        message: "Student name is required.",
      });
    }

    if (!clean(title)) {
      return res.status(400).json({
        success: false,
        message: "Certificate title is required.",
      });
    }

    if (!image) {
      return res.status(400).json({
        success: false,
        message: "Please upload the certificate image.",
      });
    }

    if (!pdf) {
      return res.status(400).json({
        success: false,
        message: "Please upload the certificate PDF.",
      });
    }

    const imageError = validateImage(image);

    if (imageError) {
      return res.status(400).json({
        success: false,
        message: imageError,
      });
    }

    const pdfError = validatePdf(pdf);

    if (pdfError) {
      return res.status(400).json({
        success: false,
        message: pdfError,
      });
    }

    let savedImageFilename = null;
    let savedPdfFilename = null;

    try {
      const imageExtension = ALLOWED_IMAGE_TYPES[image.mimetype];

      savedImageFilename = await saveUploadedFile(
        image,
        imageExtension
      );

      savedPdfFilename = await saveUploadedFile(pdf, ".pdf");

      const certificateNumber = createCertificateNumber();

      const issuedBy = clean(
        req.user?.email ||
          req.user?.reference ||
          req.user?.id ||
          "admin"
      );

      const parsedIssueDate = clean(issueDate);

      const validIssueDate =
        /^\d{4}-\d{2}-\d{2}$/.test(parsedIssueDate) &&
        !Number.isNaN(Date.parse(`${parsedIssueDate}T00:00:00Z`));

      const result = await pool.query(
        `
        INSERT INTO ${CERTIFICATE_TABLE} (
          certificate_number,
          student_reference,
          student_name,
          student_email,
          title,
          description,
          subject,
          course_name,
          issued_by,
          status,
          issued_at,

          image_file_path,
          image_file_name,
          image_mime_type,

          pdf_file_path,
          pdf_file_name,
          pdf_mime_type
        )
        VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,'issued',
          COALESCE($10::date::timestamptz, NOW()),
          $11,$12,$13,
          $14,$15,$16
        )
        RETURNING *
        `,
        [
          certificateNumber,
          clean(studentReference),
          clean(studentName),
          clean(studentEmail) || null,
          clean(title),
          clean(description) || null,
          clean(subject) || null,
          clean(courseName) || null,
          issuedBy,
          validIssueDate ? parsedIssueDate : null,

          savedImageFilename,
          path.basename(image.originalname),
          image.mimetype,

          savedPdfFilename,
          path.basename(pdf.originalname),
          "application/pdf",
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Certificate image and PDF successfully issued.",
        certificate: normalizeCertificate(result.rows[0]),
      });
    } catch (error) {
      await removeStoredFile(savedImageFilename);
      await removeStoredFile(savedPdfFilename);

      throw error;
    }
  })
);

/* =========================================================
   ADMIN: LIST ALL CERTIFICATES
========================================================= */

router.get(
  "/admin/all",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const result = await pool.query(`
      SELECT *
      FROM ${CERTIFICATE_TABLE}
      ORDER BY issued_at DESC
    `);

    return res.json({
      success: true,
      certificates: result.rows.map(normalizeCertificate),
    });
  })
);

/* =========================================================
   ADMIN: UNREVOKE / RESTORE CERTIFICATE
========================================================= */

router.patch(
  "/admin/:id/unrevoke",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = clean(req.params.id);

    const result = await pool.query(
      `
      UPDATE ${CERTIFICATE_TABLE}
      SET
        status = 'issued',
        revoked_at = NULL,
        revoked_by = NULL,
        revocation_reason = NULL,
        updated_at = NOW()
      WHERE id::text = $1
        AND status = 'revoked'
      RETURNING *
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found or is not revoked.",
      });
    }

    return res.json({
      success: true,
      message: "Certificate restored successfully.",
      certificate: normalizeCertificate(result.rows[0]),
    });
  })
);

/* =========================================================
   ADMIN: GET CERTIFICATE RECORD
========================================================= */

async function getCertificateById(id) {
  const result = await pool.query(
    `
    SELECT *
    FROM ${CERTIFICATE_TABLE}
    WHERE id::text = $1
    LIMIT 1
    `,
    [clean(id)]
  );

  return result.rows[0] || null;
}

/* =========================================================
   ADMIN: PREVIEW CERTIFICATE IMAGE
========================================================= */

router.get(
  "/admin/:id/image",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const certificate = await getCertificateById(req.params.id);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    if (!certificate.image_file_path) {
      return res.status(404).json({
        success: false,
        message: "No certificate image was uploaded.",
      });
    }

    return sendStoredFile(
      certificate.image_file_path,
      certificate.image_file_name,
      certificate.image_mime_type,
      res,
      false
    );
  })
);

/* =========================================================
   ADMIN: PREVIEW CERTIFICATE PDF
========================================================= */

router.get(
  "/admin/:id/preview",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const certificate = await getCertificateById(req.params.id);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    return sendCertificatePdf(certificate, res, false);
  })
);

/* =========================================================
   ADMIN: DOWNLOAD CERTIFICATE PDF
========================================================= */

router.get(
  "/admin/:id/download",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const certificate = await getCertificateById(req.params.id);

    if (!certificate) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    return sendCertificatePdf(certificate, res, true);
  })
);

/* =========================================================
   STUDENT: LIST OWN CERTIFICATES
========================================================= */

router.get(
  "/student/certificates",
  authenticateStudent,
  asyncHandler(async (req, res) => {
const studentReference = getStudentReference(req.academyStudent);
    if (!studentReference) {
      return res.status(400).json({
        success: false,
        message: "Student reference could not be identified.",
      });
    }

    const result = await pool.query(
      `
      SELECT *
      FROM ${CERTIFICATE_TABLE}
      WHERE student_reference = $1
        AND status = 'issued'
      ORDER BY issued_at DESC
      `,
      [studentReference]
    );

    return res.json({
      success: true,
      certificates: result.rows.map(normalizeCertificate),
    });
  })
);

/* =========================================================
   STUDENT: PREVIEW OWN CERTIFICATE IMAGE
========================================================= */

router.get(
  "/student/certificates/:id/image",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    const studentReference = getStudentReference(req.academyStudent);

    const result = await pool.query(
      `
      SELECT *
      FROM ${CERTIFICATE_TABLE}
      WHERE id::text = $1
        AND student_reference = $2
        AND status = 'issued'
      LIMIT 1
      `,
      [clean(req.params.id), studentReference]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    const certificate = result.rows[0];

    if (!certificate.image_file_path) {
      return res.status(404).json({
        success: false,
        message: "No certificate image is available.",
      });
    }

    return sendStoredFile(
      certificate.image_file_path,
      certificate.image_file_name,
      certificate.image_mime_type,
      res,
      false
    );
  })
);

/* =========================================================
   STUDENT: DOWNLOAD OWN CERTIFICATE PDF
========================================================= */

router.get(
  "/student/certificates/:id/download",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    const studentReference = getStudentReference(req.academyStudent);

    if (!studentReference) {
      return res.status(400).json({
        success: false,
        message: "Student reference could not be identified.",
      });
    }

    const result = await pool.query(
      `
      SELECT *
      FROM ${CERTIFICATE_TABLE}
      WHERE id::text = $1
        AND student_reference = $2
        AND status = 'issued'
      LIMIT 1
      `,
      [clean(req.params.id), studentReference]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    return sendCertificatePdf(result.rows[0], res, true);
  })
);

/* =========================================================
   ERROR HANDLER
========================================================= */

router.use((error, req, res, next) => {
  console.error("========================================");
  console.error("ACADEMY CERTIFICATE ERROR");
  console.error("Message:", error.message);
  console.error("Code:", error.code);
  console.error("Detail:", error.detail);
  console.error("Stack:", error.stack);
  console.error("========================================");

  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof multer.MulterError) {
    let message = error.message;

    if (error.code === "LIMIT_FILE_SIZE") {
      message = "The uploaded file exceeds the 10 MB upload limit.";
    }

    if (error.code === "LIMIT_FILE_COUNT") {
      message = "Only one certificate image and one certificate PDF are allowed.";
    }

    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      message =
        `Unexpected file field "${error.field}". ` +
        'Use "certificateImage" and "certificatePdf".';
    }

    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (
    error.message?.includes("Certificate image") ||
    error.message?.includes("Only PDF")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "An error occurred while processing certificates."
        : error.message,
    code: error.code || null,
  });
});

export default router;
