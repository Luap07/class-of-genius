
import express from "express";
import crypto from "crypto";
import PDFDocument from "pdfkit";
import pool from "../lib/db.js";

import {
  resolveAuthenticatedStudent,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

/* =========================================================
   CONFIGURATION
========================================================= */

const CERTIFICATE_TABLE = "academy_certificates";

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

function getStudentReference(student) {
  return clean(
    student.student_reference ||
    student.studentReference ||
    student.reference ||
    student.student_id ||
    student.studentId
  );
}

function getStudentName(student) {
  return clean(
    student.full_name ||
    student.fullName ||
    student.name ||
    [student.first_name, student.last_name].filter(Boolean).join(" ")
  );
}

function getStudentEmail(student) {
  return clean(student.email);
}

function normalizeCertificate(row) {
  return {
    id: row.id,
    certificate_number: row.certificate_number,
    student_reference: row.student_reference,
    student_name: row.student_name,
    title: row.title,
    description: row.description,
    subject: row.subject,
    course_name: row.course_name,
    issued_at: row.issued_at,
    issued_by: row.issued_by,
    status: row.status,
    verification_url: row.verification_url,
  };
}

function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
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

      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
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
}

/* =========================================================
   AUTHENTICATION
========================================================= */

// Uses the existing academy student authentication resolver.
// This function should return the authenticated student record.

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

    next();
  } catch (error) {
    console.error("Student certificate authentication:", error);

    return res.status(401).json({
      success: false,
      message: "Unable to authenticate student.",
    });
  }
}

// IMPORTANT:
// Protect the admin endpoints with your existing admin authentication.
// Set this middleware when mounting the router.
// Do not expose admin issuance endpoints publicly.

function requireAdmin(req, res, next) {
  if (req.user?.role === "admin" || req.user?.userType === "admin") {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Administrator access required.",
  });
}

/* =========================================================
   CERTIFICATE PDF GENERATION
========================================================= */

function generateCertificatePDF(certificate, res) {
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
    `inline; filename="${filename}"`
  );

  doc.pipe(res);

  const width = doc.page.width;
  const height = doc.page.height;

  // Background
  doc.rect(0, 0, width, height).fill("#f4f8fd");

  // Outer border
  doc
    .lineWidth(5)
    .strokeColor("#15365f")
    .rect(22, 22, width - 44, height - 44)
    .stroke();

  // Inner border
  doc
    .lineWidth(1.5)
    .strokeColor("#c5a45a")
    .rect(34, 34, width - 68, height - 68)
    .stroke();

  // Academy name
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
    .text("LEARNING • EXCELLENCE • ACHIEVEMENT", {
      align: "center",
      characterSpacing: 2,
    });

  // Certificate heading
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

  // Student name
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

  // Certificate description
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
      .text(
        certificate.course_name || certificate.subject,
        80,
        355,
        {
          align: "center",
          width: width - 160,
        }
      );
  }

  // Issue date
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

  // Certificate number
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
    .text(
      "Officially issued by Scholiqen Academy",
      60,
      height - 85,
      {
        align: "center",
      }
    );

  doc.end();
}

/* =========================================================
   PUBLIC CERTIFICATE VERIFICATION
========================================================= */

router.get(
  "/verify/:certificateNumber",
  asyncHandler(async (req, res) => {
    const certificateNumber = clean(
      req.params.certificateNumber
    );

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
      certificate: {
        certificate_number: certificate.certificate_number,
        student_name: certificate.student_name,
        title: certificate.title,
        subject: certificate.subject,
        course_name: certificate.course_name,
        issued_at: certificate.issued_at,
        status: certificate.status,
      },
    });
  })
);

/* =========================================================
   ADMIN: ISSUE CERTIFICATE
========================================================= */

router.post(
  "/admin/issue",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const {
      studentReference,
      studentName,
      studentEmail,
      title,
      description,
      subject,
      courseName,
    } = req.body;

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

    const certificateNumber = createCertificateNumber();

    const issuedBy = clean(
      req.user?.email ||
      req.user?.reference ||
      req.user?.id ||
      "admin"
    );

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
        status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'issued')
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
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Certificate successfully issued.",
      certificate: normalizeCertificate(result.rows[0]),
    });
  })
);

/* =========================================================
   ADMIN: LIST CERTIFICATES
========================================================= */

router.get(
  "/admin/all",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const result = await pool.query(
      `
      SELECT *
      FROM ${CERTIFICATE_TABLE}
      ORDER BY issued_at DESC
      `
    );

    return res.json({
      success: true,
      certificates: result.rows.map(normalizeCertificate),
    });
  })
);

/* =========================================================
   ADMIN: REVOKE CERTIFICATE
========================================================= */

router.patch(
  "/admin/:id/revoke",
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = clean(req.params.id);
    const reason = clean(req.body.reason);

    const result = await pool.query(
      `
      UPDATE ${CERTIFICATE_TABLE}
      SET
        status = 'revoked',
        revoked_at = NOW(),
        revoked_by = $2,
        revocation_reason = $3,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [
        id,
        clean(req.user?.email || req.user?.id || "admin"),
        reason || null,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Certificate not found.",
      });
    }

    return res.json({
      success: true,
      message: "Certificate revoked successfully.",
      certificate: normalizeCertificate(result.rows[0]),
    });
  })
);

/* =========================================================
   STUDENT: LIST OWN CERTIFICATES
========================================================= */

router.get(
  "/student/certificates",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    const studentReference = getStudentReference(
      req.academyStudent
    );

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
   STUDENT: PREVIEW / DOWNLOAD CERTIFICATE
========================================================= */

router.get(
  "/student/certificates/:id/download",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    const studentReference = getStudentReference(
      req.academyStudent
    );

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

    generateCertificatePDF(result.rows[0], res);
  })
);

/* =========================================================
   ERROR HANDLER
========================================================= */

router.use((error, req, res, next) => {
  console.error("Academy certificate route error:", error);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).json({
    success: false,
    message: "An error occurred while processing certificates.",
  });
});

export default router;
