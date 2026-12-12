
import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../lib/db.js";

import {
  findTutorByReference,
  verifyTutorClassSubject,
  classesMatch,
  subjectsMatch,
} from "./academyRoutes.js";

import {
  resolveAuthenticatedStudent,
  getStudentSubjectsFromEnrollment,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

/* =========================================================
   CONSTANTS
========================================================= */

const TABLE = "academy_slide_presentations";

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

const getJwtSecret = () =>
  process.env.JWT_SECRET ||
  process.env.ACADEMY_JWT_SECRET ||
  process.env.AUTH_SECRET ||
  "scholiqen-development-secret";

const getToken = (req) => {
  const authorization = clean(req.headers.authorization);

  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim();
  }

  return (
    clean(req.headers["x-academy-token"]) ||
    clean(req.headers["x-tutor-token"]) ||
    clean(req.headers["x-student-token"])
  );
};

const parseArray = (value) => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
};

const parseSlides = (value) => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      return parseSlides(JSON.parse(value));
    } catch {
      return [];
    }
  }

  if (value && typeof value === "object") {
    if (Array.isArray(value.slides)) return value.slides;
    if (value.slides !== undefined) return parseSlides(value.slides);
    if (value.content !== undefined) return parseSlides(value.content);
  }

  return [];
};

const normalizeSubject = (value) =>
  clean(value).toLowerCase().replace(/[^a-z0-9]/g, "");

const normalizeClass = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/^(grade|class)\s*/i, "")
    .trim();

const getFirstValue = (...values) => {
  for (const value of values) {
    if (value !== undefined && value !== null && clean(value)) {
      return value;
    }
  }

  return "";
};

/* =========================================================
   DATABASE
========================================================= */

let tableReady = false;

async function ensureTable() {
  if (tableReady) return;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${TABLE} (
      id TEXT PRIMARY KEY,
      tutor_reference TEXT NOT NULL,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade TEXT NOT NULL,
      topic TEXT DEFAULT '',
      theme TEXT DEFAULT 'default',
      slides JSONB NOT NULL DEFAULT '[]'::jsonb,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      published_at TIMESTAMPTZ
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS
    idx_academy_slide_presentations_tutor
    ON ${TABLE} (tutor_reference)
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS
    idx_academy_slide_presentations_status
    ON ${TABLE} (status)
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS
    idx_academy_slide_presentations_class_subject
    ON ${TABLE} (grade, subject)
  `);

  tableReady = true;
}

/* =========================================================
   SERIALIZATION
========================================================= */

function serializePresentation(row) {
  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    grade: row.grade,
    className: row.grade,
    topic: row.topic || "",
    theme: row.theme || "default",
    slides: parseSlides(row.slides),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  };
}

/* =========================================================
   AUTHENTICATION
========================================================= */

function verifyRequestToken(req) {
  const token = getToken(req);

  if (!token) {
    const error = new Error("Authentication token is missing.");
    error.status = 401;
    throw error;
  }

  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    const error = new Error("Your login session has expired. Please log in again.");
    error.status = 401;
    throw error;
  }
}

async function getTutor(req) {
  const decoded = verifyRequestToken(req);

  const userType = clean(
    decoded.userType ||
    decoded.user_type ||
    decoded.role ||
    decoded.accountType
  ).toLowerCase();

  if (userType !== "tutor") {
    const error = new Error("Tutor authentication is required.");
    error.status = 403;
    throw error;
  }

  const reference = getFirstValue(
    decoded.reference,
    decoded.tutorReference,
    decoded.tutor_reference,
    decoded.applicationReference,
    decoded.application_reference,
    decoded.user?.reference,
    decoded.tutor?.reference
  );

  if (!/^SQA-/i.test(clean(reference))) {
    const error = new Error("A valid tutor reference could not be found.");
    error.status = 403;
    throw error;
  }

  const tutor = await findTutorByReference(reference);

  if (!tutor) {
    const error = new Error("Tutor account could not be found.");
    error.status = 404;
    throw error;
  }

  if (
    clean(tutor.application_status || tutor.applicationStatus).toLowerCase() !==
    "verified"
  ) {
    const error = new Error("Your tutor account has not been verified.");
    error.status = 403;
    throw error;
  }

  return {
    decoded,
    tutor,
    reference: clean(reference),
  };
}

/*
 * IMPORTANT:
 * resolveAuthenticatedStudent must accept the Express request object
 * and return the authenticated student's enrollment record.
 *
 * This uses the enrollment resolver rather than trusting a class
 * supplied by the browser.
 */
async function getStudent(req) {
  verifyRequestToken(req);

  const student = await resolveAuthenticatedStudent(req);

  if (!student) {
    const error = new Error("Your student enrollment could not be identified.");
    error.status = 401;
    throw error;
  }

  return student;
}

/* =========================================================
   STUDENT CLASS AND SUBJECTS
========================================================= */

function getStudentClass(student) {
  return clean(
    getFirstValue(
      student.grade,
      student.class,
      student.className,
      student.current_class,
      student.currentClass,
      student.student_class,
      student.studentClass,
      student.school_class,
      student.schoolClass,
      student.schoolLevel,
      student.school_level,
      student.gradeLevel,
      student.grade_level,
      student.level
    )
  );
}

async function getStudentSubjects(student) {
  let subjects = [];

  try {
    const result = await getStudentSubjectsFromEnrollment(student);

    if (Array.isArray(result)) {
      subjects = result;
    }
  } catch (error) {
    console.error("Unable to retrieve student registered subjects:", error);
  }

  if (!subjects.length) {
    subjects = [
      ...parseArray(student.subjects),
      ...parseArray(student.registeredSubjects),
      ...parseArray(student.registered_subjects),
      ...parseArray(student.studentSubjects),
      ...parseArray(student.student_subjects),
      ...parseArray(student.courseSubjects),
      ...parseArray(student.course_subjects),
    ];

    if (student.subject) {
      subjects.push(student.subject);
    }
  }

  return [...new Set(
    subjects
      .map((item) => {
        if (typeof item === "string") return clean(item);

        return clean(
          item?.name ||
          item?.subject ||
          item?.subjectName ||
          item?.subject_name
        );
      })
      .filter(Boolean)
  )];
}

async function studentCanAccessPresentation(student, presentation) {
  const studentClass = getStudentClass(student);

  if (!studentClass) {
    const error = new Error(
      "Your student class could not be identified from your enrollment record."
    );
    error.status = 403;
    throw error;
  }

  const classMatches = classesMatch
    ? classesMatch(studentClass, presentation.grade)
    : normalizeClass(studentClass) === normalizeClass(presentation.grade);

  if (!classMatches) return false;

  const studentSubjects = await getStudentSubjects(student);

  if (!studentSubjects.length) return false;

  const subjectMatches = subjectsMatch
    ? studentSubjects.some((subject) =>
        subjectsMatch(subject, presentation.subject)
      )
    : studentSubjects.some(
        (subject) =>
          normalizeSubject(subject) ===
          normalizeSubject(presentation.subject)
      );

  return subjectMatches;
}

/* =========================================================
   REQUEST VALIDATION
========================================================= */

function validatePresentation(body = {}) {
  const title = clean(body.title);
  const subject = clean(body.subject);
  const grade = clean(
    body.grade ||
    body.className ||
    body.class ||
    body.schoolLevel
  );

  const slides = parseSlides(body.slides);

  if (!title) {
    throw Object.assign(new Error("Presentation title is required."), {
      status: 400,
    });
  }

  if (!subject) {
    throw Object.assign(new Error("Presentation subject is required."), {
      status: 400,
    });
  }

  if (!grade) {
    throw Object.assign(new Error("Presentation class is required."), {
      status: 400,
    });
  }

  if (!slides.length) {
    throw Object.assign(new Error("Add at least one slide before saving."), {
      status: 400,
    });
  }

  return {
    title,
    subject,
    grade,
    topic: clean(body.topic),
    theme: clean(body.theme) || "default",
    slides,
  };
}

/* =========================================================
   TUTOR: CREATE PRESENTATION
   POST /api/academy/tutor/slides
========================================================= */

router.post("/tutor/slides", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);
    const presentation = validatePresentation(req.body);

    await verifyTutorClassSubject(
      reference,
      presentation.grade,
      presentation.subject
    );

    const id = `SLIDE-${crypto.randomUUID()}`;

    const result = await pool.query(
      `
      INSERT INTO ${TABLE} (
        id,
        tutor_reference,
        title,
        subject,
        grade,
        topic,
        theme,
        slides,
        status
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,'draft')
      RETURNING *
      `,
      [
        id,
        reference,
        presentation.title,
        presentation.subject,
        presentation.grade,
        presentation.topic,
        presentation.theme,
        JSON.stringify(presentation.slides),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Presentation saved successfully.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Create tutor presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to save presentation.",
    });
  }
});

/* =========================================================
   TUTOR: GET PRESENTATIONS
   GET /api/academy/tutor/slides
========================================================= */

router.get("/tutor/slides", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const result = await pool.query(
      `
      SELECT *
      FROM ${TABLE}
      WHERE tutor_reference = $1
      ORDER BY updated_at DESC
      `,
      [reference]
    );

    return res.json({
      success: true,
      presentations: result.rows.map(serializePresentation),
      count: result.rowCount,
    });
  } catch (error) {
    console.error("Get tutor presentations error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load presentations.",
    });
  }
});

/* =========================================================
   TUTOR: UPDATE PRESENTATION
   PUT /api/academy/tutor/slides/:id
========================================================= */

router.put("/tutor/slides/:id", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);
    const presentation = validatePresentation(req.body);

    await verifyTutorClassSubject(
      reference,
      presentation.grade,
      presentation.subject
    );

    const result = await pool.query(
      `
      UPDATE ${TABLE}
      SET
        title = $1,
        subject = $2,
        grade = $3,
        topic = $4,
        theme = $5,
        slides = $6::jsonb,
        updated_at = NOW()
      WHERE id = $7
        AND tutor_reference = $8
      RETURNING *
      `,
      [
        presentation.title,
        presentation.subject,
        presentation.grade,
        presentation.topic,
        presentation.theme,
        JSON.stringify(presentation.slides),
        req.params.id,
        reference,
      ]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Presentation was not found.",
      });
    }

    return res.json({
      success: true,
      message: "Presentation updated successfully.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Update tutor presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to update presentation.",
    });
  }
});

/* =========================================================
   TUTOR: PUBLISH PRESENTATION
   POST /api/academy/tutor/slides/:id/publish
========================================================= */

router.post("/tutor/slides/:id/publish", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const existing = await pool.query(
      `
      SELECT *
      FROM ${TABLE}
      WHERE id = $1
        AND tutor_reference = $2
      LIMIT 1
      `,
      [req.params.id, reference]
    );

    if (!existing.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Presentation was not found.",
      });
    }

    const presentation = existing.rows[0];

    if (!clean(presentation.title)) {
      return res.status(400).json({
        success: false,
        message: "Presentation title is required.",
      });
    }

    if (!parseSlides(presentation.slides).length) {
      return res.status(400).json({
        success: false,
        message: "Add at least one slide before publishing.",
      });
    }

    await verifyTutorClassSubject(
      reference,
      presentation.grade,
      presentation.subject
    );

    const result = await pool.query(
      `
      UPDATE ${TABLE}
      SET
        status = 'published',
        published_at = COALESCE(published_at, NOW()),
        updated_at = NOW()
      WHERE id = $1
        AND tutor_reference = $2
      RETURNING *
      `,
      [req.params.id, reference]
    );

    return res.json({
      success: true,
      message: "Presentation published successfully.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Publish tutor presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to publish presentation.",
    });
  }
});

/* =========================================================
   TUTOR: UNPUBLISH PRESENTATION
   POST /api/academy/tutor/slides/:id/unpublish
========================================================= */

router.post("/tutor/slides/:id/unpublish", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const result = await pool.query(
      `
      UPDATE ${TABLE}
      SET
        status = 'draft',
        updated_at = NOW()
      WHERE id = $1
        AND tutor_reference = $2
      RETURNING *
      `,
      [req.params.id, reference]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Presentation was not found.",
      });
    }

    return res.json({
      success: true,
      message: "Presentation moved back to drafts.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Unpublish presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to unpublish presentation.",
    });
  }
});

/* =========================================================
   TUTOR: DELETE PRESENTATION
   DELETE /api/academy/tutor/slides/:id
========================================================= */

router.delete("/tutor/slides/:id", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const result = await pool.query(
      `
      DELETE FROM ${TABLE}
      WHERE id = $1
        AND tutor_reference = $2
      RETURNING id
      `,
      [req.params.id, reference]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Presentation was not found.",
      });
    }

    return res.json({
      success: true,
      message: "Presentation deleted successfully.",
    });
  } catch (error) {
    console.error("Delete presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to delete presentation.",
    });
  }
});

/* =========================================================
   STUDENT: GET PUBLISHED PRESENTATIONS
   GET /api/academy/student/slides
========================================================= */

router.get("/student/slides", async (req, res) => {
  try {
    await ensureTable();

    const student = await getStudent(req);

    const result = await pool.query(
      `
      SELECT *
      FROM ${TABLE}
      WHERE LOWER(status) = 'published'
      ORDER BY published_at DESC NULLS LAST, updated_at DESC
      `
    );

    const accessible = [];

    for (const row of result.rows) {
      const allowed = await studentCanAccessPresentation(student, row);

      if (allowed) {
        accessible.push(serializePresentation(row));
      }
    }

    return res.json({
      success: true,
      presentations: accessible,
      count: accessible.length,
    });
  } catch (error) {
    console.error("Get student presentations error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load student presentations.",
    });
  }
});

/* =========================================================
   STUDENT: GET ONE PUBLISHED PRESENTATION
   GET /api/academy/student/slides/:id
========================================================= */

router.get("/student/slides/:id", async (req, res) => {
  try {
    await ensureTable();

    const student = await getStudent(req);

    const result = await pool.query(
      `
      SELECT *
      FROM ${TABLE}
      WHERE id = $1
        AND LOWER(status) = 'published'
      LIMIT 1
      `,
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Published presentation was not found.",
      });
    }

    const presentation = result.rows[0];

    const allowed = await studentCanAccessPresentation(
      student,
      presentation
    );

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this presentation.",
      });
    }

    return res.json({
      success: true,
      presentation: serializePresentation(presentation),
    });
  } catch (error) {
    console.error("Get student presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load presentation.",
    });
  }
});

/* =========================================================
   ERROR HANDLER
========================================================= */

router.use((error, req, res, next) => {
  console.error("Academy slide route error:", error);

  if (res.headersSent) return next(error);

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || "An unexpected error occurred.",
  });
});

export default router;
