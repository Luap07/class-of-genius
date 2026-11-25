
import express from "express";
import pool from "../lib/db.js";
import {
  resolveAuthenticatedStudent,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

const clean = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

const normalizeClass = (value) =>
  clean(value).replace(/\s+/g, " ").toLowerCase();

const firstValue = (...values) =>
  values.find((value) => clean(value) !== "") ?? "";

let tableReady = false;
let tablePromise = null;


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
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW()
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

  if (Array.isArray(data)) return data;

  if (typeof data === "object") {
    for (const key of ["assignments", "classes", "teaching_assignments"]) {
      if (Array.isArray(data[key])) return data[key];
    }

    return Object.values(data).filter(
      (item) => item && typeof item === "object"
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
      result.set(normalizeClass(className), clean(className));
    }
  }

  return [...result.values()];
}

async function getVerifiedTutor(reference) {
  const tutorReference = clean(reference);

  if (!tutorReference || !tutorReference.startsWith("SQA-")) {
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
      firstValue(row.application_status, row.account_status, row.status)
    ).toLowerCase();

    return (
      rowReference === tutorReference &&
      (status === "verified" || status === "approved")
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

async function getAuthenticatedUser(req) {
  const tutorReference = firstValue(
    req.headers["x-tutor-reference"],
    req.headers["x-tutor-ref"],
    req.headers["x-academy-tutor-reference"]
  );

  if (tutorReference) {
    const tutor = await getVerifiedTutor(tutorReference);

    if (!tutor) {
      const error = new Error("Your tutor account is not verified.");
      error.status = 403;
      throw error;
    }

    const requestedClass = firstValue(
      req.query.className,
      req.query.class,
      req.body?.className,
      req.body?.class
    );

    if (!requestedClass) {
      const error = new Error("A class is required.");
      error.status = 400;
      throw error;
    }

    const assignedClass = tutor.classes.find(
      (item) => normalizeClass(item) === normalizeClass(requestedClass)
    );

    if (!assignedClass) {
      const error = new Error(
        "You are not assigned to teach this class."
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

  // Do not trust student IDs, names, or classes sent by the browser.
  // Resolve the student from the authenticated login token only.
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

function serializeMessage(row) {
  return {
    id: row.id,
    senderRole: row.sender_role,
    senderReference: row.sender_reference,
    senderName: row.sender_name,
    message: row.message,
    createdAt: row.created_at,
  };
}

function handleError(res, error) {
  console.error("Class group chat error:", error);

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || "Unable to process class group chat.",
  });
}

/*
 * GET /api/academy/tutor/class-group/messages
 *
 * Students: identify class from authenticated student enrollment.
 * Tutors: send x-tutor-reference and className query parameter.
 */
router.get("/class-group/messages", async (req, res) => {
  try {
    await ensureChatTable();

    const user = await getAuthenticatedUser(req);
    const classKey = normalizeClass(user.className);

    const result = await pool.query(
      `
        SELECT
          id,
          sender_role,
          sender_reference,
          sender_name,
          message,
          created_at
        FROM public.academy_class_group_messages
        WHERE class_key = $1
        ORDER BY created_at ASC
        LIMIT 300
      `,
      [classKey]
    );

    const messages = result.rows.map(serializeMessage);

    const membersMap = new Map();

    for (const message of messages) {
      const key = `${message.senderRole}:${message.senderReference}`;

      membersMap.set(key, {
        reference: message.senderReference,
        name: message.senderName,
        role: message.senderRole,
      });
    }

    // Always include the currently authenticated user.
    membersMap.set(`${user.role}:${user.reference}`, {
      reference: user.reference,
      name: user.name,
      role: user.role,
    });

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
      },
      members: [...membersMap.values()],
      messages,
    });
  } catch (error) {
    return handleError(res, error);
  }
});

/*
 * POST /api/academy/tutor/class-group/messages
 *
 * Body: { message, className? }
 * Student identity and class are always resolved by the server.
 */
router.post("/class-group/messages", async (req, res) => {
  try {
    await ensureChatTable();

    const message = clean(req.body?.message);

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Type a message before sending.",
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Your message is too long. Maximum is 5,000 characters.",
      });
    }

    const user = await getAuthenticatedUser(req);
    const classKey = normalizeClass(user.className);

    const result = await pool.query(
      `
        INSERT INTO public.academy_class_group_messages (
          class_key,
          class_name,
          sender_role,
          sender_reference,
          sender_name,
          message
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
          id,
          sender_role,
          sender_reference,
          sender_name,
          message,
          created_at
      `,
      [
        classKey,
        user.className,
        user.role,
        user.reference,
        user.name,
        message,
      ]
    );

    return res.status(201).json({
      success: true,
      message: serializeMessage(result.rows[0]),
    });
  } catch (error) {
    return handleError(res, error);
  }
});

export default router;
