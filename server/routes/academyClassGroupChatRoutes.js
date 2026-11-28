
import express from "express";
import pool from "../lib/db.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "node:url";

import {
  resolveAuthenticatedStudent,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

// ============================================================
// PATHS AND CONFIGURATION
// ============================================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_DIR = path.resolve(
  __dirname,
  "../uploads/class-group-chat"
);

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_MESSAGE_LENGTH = 5000;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ============================================================
// HELPERS
// ============================================================

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

const normalizeClass = (value) =>
  clean(value).replace(/\s+/g, " ").toLowerCase();

const firstValue = (...values) =>
  values.find((value) => clean(value) !== "") ?? "";

const isStudentRole = (role) =>
  [
    "student",
    "academy_student",
    "academystudent",
  ].includes(clean(role).toLowerCase());

let tableReady = false;
let tablePromise = null;

// ============================================================
// DATABASE TABLE
// ============================================================

async function ensureChatTable() {
  if (tableReady) return;

  if (tablePromise) return tablePromise;

  tablePromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.academy_class_group_messages (
        id BIGSERIAL PRIMARY KEY,
        class_key TEXT,
        class_name TEXT,
        sender_role TEXT,
        sender_reference TEXT,
        sender_name TEXT,
        message TEXT,
        attachment_name TEXT,
        attachment_url TEXT,
        attachment_mime TEXT,
        attachment_size BIGINT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `);

    await pool.query(`
      ALTER TABLE public.academy_class_group_messages
        ADD COLUMN IF NOT EXISTS class_key TEXT,
        ADD COLUMN IF NOT EXISTS class_name TEXT,
        ADD COLUMN IF NOT EXISTS sender_role TEXT,
        ADD COLUMN IF NOT EXISTS sender_reference TEXT,
        ADD COLUMN IF NOT EXISTS sender_name TEXT,
        ADD COLUMN IF NOT EXISTS message TEXT,
        ADD COLUMN IF NOT EXISTS attachment_name TEXT,
        ADD COLUMN IF NOT EXISTS attachment_url TEXT,
        ADD COLUMN IF NOT EXISTS attachment_mime TEXT,
        ADD COLUMN IF NOT EXISTS attachment_size BIGINT,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS tutor_reference TEXT
    `);

    // Existing installations may have tutor_reference as NOT NULL.
    // Student messages do not require a tutor reference.
    await pool.query(`
      ALTER TABLE public.academy_class_group_messages
      ALTER COLUMN tutor_reference DROP NOT NULL
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      academy_class_group_messages_class_created_idx
      ON public.academy_class_group_messages
      (class_key, created_at)
    `);

    tableReady = true;
  })();

  try {
    await tablePromise;
  } catch (error) {
    tableReady = false;
    throw error;
  } finally {
    tablePromise = null;
  }
}

// ============================================================
// TUTOR ASSIGNMENTS
// ============================================================

function parseAssignments(value) {
  if (!value) return [];

  let data = value;

  if (typeof data === "string") {
    try {
      data = JSON.parse(data);
    } catch {
      return [];
    }
  }

  if (Array.isArray(data)) {
    return data;
  }

  if (typeof data === "object") {
    for (const key of [
      "assignments",
      "classes",
      "teaching_assignments",
    ]) {
      if (Array.isArray(data[key])) {
        return data[key];
      }
    }

    return Object.values(data).filter(
      (item) =>
        item &&
        typeof item === "object"
    );
  }

  return [];
}

function getAssignedClasses(assignments) {
  const rows = parseAssignments(assignments);
  const result = new Map();

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;

    const className = firstValue(
      row.class,
      row.class_name,
      row.className,
      row.grade,
      row.level,
      row.student_class,
      row.studentClass
    );

    if (className) {
      result.set(
        normalizeClass(className),
        clean(className)
      );
    }
  }

  return [...result.values()];
}

// ============================================================
// GET VERIFIED TUTOR
// ============================================================

async function getVerifiedTutor(reference) {
  const tutorReference = clean(reference);

  if (
    !tutorReference ||
    !tutorReference.startsWith("SQA-")
  ) {
    return null;
  }

  const result = await pool.query(`
    SELECT *
    FROM public.academy_tutor_applications
  `);

  const tutor = result.rows.find((row) => {
    const rowReference = firstValue(
      row.tutor_reference,
      row.tutorReference,
      row.reference,
      row.tutor_id,
      row.tutorId
    );

    const status = clean(
      firstValue(
        row.application_status,
        row.account_status,
        row.status
      )
    ).toLowerCase();

    return (
      rowReference === tutorReference &&
      ["verified", "approved"].includes(status)
    );
  });

  if (!tutor) return null;

  const assignments = firstValue(
    tutor.assignments,
    tutor.teaching_assignments,
    tutor.classes
  );

  return {
    reference: tutorReference,

    name: firstValue(
      tutor.full_name,
      tutor.fullName,
      tutor.name,
      tutor.tutor_name,
      tutor.email,
      "Tutor"
    ),

    classes: getAssignedClasses(assignments),
  };
}

// ============================================================
// AUTHENTICATED USER
// ============================================================

async function getAuthenticatedUser(req) {
  const tutorReference = firstValue(
    req.headers["x-tutor-reference"],
    req.headers["x-tutor-ref"],
    req.headers["x-academy-tutor-reference"]
  );

  const requestedClass = firstValue(
    req.query?.className,
    req.query?.class,
    req.body?.className,
    req.body?.class
  );

  // ----------------------------------------------------------
  // TUTOR ACCESS
  // Tutors can only monitor GET requests.
  // A class must be explicitly supplied.
  // ----------------------------------------------------------

  if (
    req.method === "GET" &&
    tutorReference &&
    requestedClass
  ) {
    const tutor = await getVerifiedTutor(
      tutorReference
    );

    if (!tutor) {
      const error = new Error(
        "Your tutor account is not verified."
      );

      error.status = 403;
      throw error;
    }

    const assignedClass = tutor.classes.find(
      (item) =>
        normalizeClass(item) ===
        normalizeClass(requestedClass)
    );

    if (!assignedClass) {
      const error = new Error(
        "You are not assigned to monitor this class."
      );

      error.status = 403;
      throw error;
    }

    return {
      role: "tutor",
      reference: tutor.reference,
      name: tutor.name,
      className: assignedClass,
    };
  }

  // ----------------------------------------------------------
  // STUDENT ACCESS
  // ----------------------------------------------------------

  const student = await resolveAuthenticatedStudent({
    headers: req.headers,
    query: {},
    body: {},
  });

  if (!student?.student) {
    const error = new Error(
      "Your student account could not be identified. Please sign in again."
    );

    error.status = 401;
    throw error;
  }

  const serialized = student.serialized || {};

  const className = clean(student.studentClass);

  if (!className) {
    const error = new Error(
      "Your enrolled class could not be identified."
    );

    error.status = 400;
    throw error;
  }

  const reference = clean(
    firstValue(
      serialized.studentId,
      serialized.student_id,
      serialized.enrollmentId,
      serialized.enrollment_id,
      student.student.id,
      student.student.student_id,
      student.student.enrollment_id
    )
  );

  if (!reference) {
    const error = new Error(
      "Your student reference could not be identified."
    );

    error.status = 401;
    throw error;
  }

  return {
    role: "student",
    reference,

    name: clean(
      firstValue(
        serialized.fullName,
        serialized.full_name,
        serialized.studentName,
        serialized.name,
        student.student.full_name,
        student.student.fullName,
        student.student.name,
        "Student"
      )
    ),

    className,
  };
}

// ============================================================
// PDF UPLOAD CONFIGURATION
// ============================================================

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, UPLOAD_DIR);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(
      file.originalname
    ).toLowerCase();

    const safeName = path
      .basename(file.originalname, extension)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 60);

    const uniqueName = [
      "class-chat",
      Date.now(),
      Math.round(Math.random() * 1e9),
      safeName || "document",
    ].join("-") + ".pdf";

    callback(null, uniqueName);
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    const extension = path.extname(
      file.originalname
    ).toLowerCase();

    const isPdf =
      extension === ".pdf" &&
      file.mimetype === "application/pdf";

    if (!isPdf) {
      const error = new Error(
        "Only PDF documents are allowed."
      );

      error.status = 400;

      return callback(error);
    }

    callback(null, true);
  },
});

// ============================================================
// MESSAGE SERIALIZER
// ============================================================

function serializeMessage(row) {
  return {
    id: row.id,

    senderRole: row.sender_role,

    senderReference: row.sender_reference,

    senderName: row.sender_name,

    message: row.message || "",

    attachment: row.attachment_url
      ? {
          name:
            row.attachment_name ||
            "Document.pdf",

          url: row.attachment_url,

          mimeType:
            row.attachment_mime ||
            "application/pdf",

          size: Number(
            row.attachment_size || 0
          ),
        }
      : null,

    createdAt: row.created_at,
  };
}

// ============================================================
// ERROR HANDLER
// ============================================================

function handleError(res, error) {
  console.error(
    "CLASS GROUP CHAT ERROR:",
    error?.message || error
  );

  let status = error.status || 500;

  if (error.code === "LIMIT_FILE_SIZE") {
    status = 413;
  }

  if (
    error.code === "LIMIT_FILE_COUNT" ||
    error.code === "LIMIT_UNEXPECTED_FILE"
  ) {
    status = 400;
  }

  return res.status(status).json({
    success: false,

    message:
      error.message ||
      "Unable to process class group chat.",
  });
}

// ============================================================
// AUTHENTICATION MIDDLEWARE FOR STUDENT POST
// ============================================================

async function authenticateMessageSender(
  req,
  res,
  next
) {
  try {
    await ensureChatTable();

    const user = await getAuthenticatedUser(req);

    if (user.role !== "student") {
      return res.status(403).json({
        success: false,

        message:
          "Tutors can monitor the class discussion but cannot send messages.",
      });
    }

    req.chatUser = user;

    next();
  } catch (error) {
    return handleError(res, error);
  }
}

// ============================================================
// GET TUTOR'S REGISTERED CLASS GROUPS
// ============================================================

router.get(
  "/class-group/classes",
  async (req, res) => {
    try {
      await ensureChatTable();

      const tutorReference = firstValue(
        req.headers["x-tutor-reference"],
        req.headers["x-tutor-ref"],
        req.headers["x-academy-tutor-reference"]
      );

      if (!tutorReference) {
        return res.status(401).json({
          success: false,
          message: "Tutor reference is missing.",
        });
      }

      const tutor = await getVerifiedTutor(
        tutorReference
      );

      if (!tutor) {
        return res.status(403).json({
          success: false,
          message:
            "Your tutor account is not verified.",
        });
      }

      const classes = tutor.classes.map(
        (className) => ({
          id: normalizeClass(className),
          name: className,
          className,
        })
      );

      return res.json({
        success: true,

        tutor: {
          reference: tutor.reference,
          name: tutor.name,
        },

        classes,
      });
    } catch (error) {
      return handleError(res, error);
    }
  }
);

// ============================================================
// GET CLASS GROUP MESSAGES
// ============================================================

router.get(
  "/class-group/messages",
  async (req, res) => {
    try {
      await ensureChatTable();

      const user = await getAuthenticatedUser(req);

      const classKey = normalizeClass(
        user.className
      );

      const result = await pool.query(
        `
          SELECT
            id,
            sender_role,
            sender_reference,
            sender_name,
            message,
            attachment_name,
            attachment_url,
            attachment_mime,
            attachment_size,
            created_at
          FROM public.academy_class_group_messages
          WHERE class_key = $1
            AND LOWER(
              COALESCE(sender_role, 'student')
            ) = 'student'
          ORDER BY created_at ASC
          LIMIT 300
        `,
        [classKey]
      );

      const messages = result.rows.map(
        serializeMessage
      );

      // ------------------------------------------------------
      // BUILD STUDENT-ONLY MEMBER LIST
      // ------------------------------------------------------

      const membersMap = new Map();

      for (const message of messages) {
        if (
          !isStudentRole(message.senderRole)
        ) {
          continue;
        }

        const key = `student:${message.senderReference}`;

        membersMap.set(key, {
          reference: message.senderReference,
          name: message.senderName,
          role: "student",
        });
      }

      // Include the currently authenticated student.
      if (user.role === "student") {
        membersMap.set(
          `student:${user.reference}`,
          {
            reference: user.reference,
            name: user.name,
            role: "student",
          }
        );
      }

      return res.json({
        success: true,

        group: {
          id: classKey,
          name: user.className,
          className: user.className,
        },

        currentUser: {
          reference: user.reference,
          name: user.name,
          role: user.role,
          readOnly: user.role === "tutor",
        },

        members: [...membersMap.values()],

        messages,
      });
    } catch (error) {
      return handleError(res, error);
    }
  }
);

// ============================================================
// POST CLASS GROUP MESSAGE
// STUDENTS ONLY
// ============================================================

router.post(
  "/class-group/messages",

  authenticateMessageSender,

  upload.single("attachment"),

  async (req, res) => {
    const uploadedFile = req.file;

    try {
      const user = req.chatUser;

      const message = clean(req.body?.message);

      const hasAttachment = Boolean(
        uploadedFile
      );

      if (!message && !hasAttachment) {
        return res.status(400).json({
          success: false,

          message:
            "Type a message or attach a PDF before sending.",
        });
      }

      if (message.length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({
          success: false,

          message:
            "Your message is too long. Maximum is 5,000 characters.",
        });
      }

      // ------------------------------------------------------
      // VERIFY ACTUAL PDF SIGNATURE
      // ------------------------------------------------------

      if (uploadedFile) {
        const buffer = Buffer.alloc(5);

        const fileDescriptor = fs.openSync(
          uploadedFile.path,
          "r"
        );

        try {
          fs.readSync(
            fileDescriptor,
            buffer,
            0,
            5,
            0
          );
        } finally {
          fs.closeSync(fileDescriptor);
        }

        if (
          buffer.toString("ascii") !== "%PDF-"
        ) {
          throw Object.assign(
            new Error(
              "The uploaded file is not a valid PDF."
            ),
            { status: 400 }
          );
        }
      }

      const finalMessage =
        message ||
        (
          uploadedFile
            ? `Shared a PDF document: ${uploadedFile.originalname}`
            : ""
        );

      const classKey = normalizeClass(
        user.className
      );

      const attachmentUrl = uploadedFile
        ? `/uploads/class-group-chat/${uploadedFile.filename}`
        : null;

      const result = await pool.query(
        `
          INSERT INTO public.academy_class_group_messages (
            class_key,
            class_name,
            sender_role,
            sender_reference,
            sender_name,
            message,
            attachment_name,
            attachment_url,
            attachment_mime,
            attachment_size
          )
          VALUES (
            $1, $2, 'student', $3, $4, $5,
            $6, $7, $8, $9
          )
          RETURNING
            id,
            sender_role,
            sender_reference,
            sender_name,
            message,
            attachment_name,
            attachment_url,
            attachment_mime,
            attachment_size,
            created_at
        `,
        [
          classKey,
          user.className,
          user.reference,
          user.name,
          finalMessage,
          uploadedFile?.originalname || null,
          attachmentUrl,
          uploadedFile?.mimetype || null,
          uploadedFile?.size || null,
        ]
      );

      return res.status(201).json({
        success: true,

        message: serializeMessage(
          result.rows[0]
        ),
      });
    } catch (error) {
      // Remove uploaded file if database insertion fails.
      if (
        uploadedFile?.path &&
        fs.existsSync(uploadedFile.path)
      ) {
        try {
          fs.unlinkSync(uploadedFile.path);
        } catch (cleanupError) {
          console.error(
            "Unable to remove failed chat upload:",
            cleanupError.message
          );
        }
      }

      return handleError(res, error);
    }
  }
);

// ============================================================
// MULTER ERROR HANDLER
// ============================================================

router.use((error, req, res, next) => {
  if (
    error instanceof multer.MulterError ||
    error.status
  ) {
    return handleError(res, error);
  }

  return next(error);
});

export default router;
