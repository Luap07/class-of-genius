
import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../lib/db.js";

import {
  findTutorByReference,
  verifyTutorClassSubject,
  normalizeClass,
  normalizeSubject,
  classesMatch,
  subjectsMatch,
  getStudentFromToken,
} from "./academyRoutes.js";

const router = express.Router();

const clean = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

const getJwtSecret = () =>
  clean(
    process.env.JWT_SECRET ||
      process.env.ACADEMY_JWT_SECRET ||
      process.env.AUTH_SECRET
  );

const getToken = (req) => {
  const authorization = clean(req.headers.authorization);

  if (authorization.toLowerCase().startsWith("bearer ")) {
    return clean(authorization.slice(7));
  }

  return clean(
    req.headers["x-academy-token"] ||
      req.headers["x-student-token"]
  );
};

const ensureTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS academy_slide_presentations (
      id TEXT PRIMARY KEY,
      tutor_reference TEXT NOT NULL,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade TEXT NOT NULL,
      topic TEXT DEFAULT '',
      theme TEXT DEFAULT 'blue',
      slides JSONB NOT NULL DEFAULT '[]'::jsonb,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      published_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS idx_academy_slides_tutor
      ON academy_slide_presentations
      (tutor_reference, updated_at DESC);

    CREATE INDEX IF NOT EXISTS idx_academy_slides_students
      ON academy_slide_presentations
      (grade, subject, status, published_at DESC);
  `);
};

let tableReady = null;

const initializeTable = async () => {
  if (!tableReady) {
    tableReady = ensureTable().catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
};

const serializePresentation = (row) => ({
  id: row.id,
  title: row.title,
  subject: row.subject,
  grade: row.grade,
  className: row.grade,
  topic: row.topic || "",
  theme: row.theme || "blue",
  slides: Array.isArray(row.slides) ? row.slides : [],
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  publishedAt: row.published_at,
});

const getTutor = async (req) => {
  const token = getToken(req);
  const secret = getJwtSecret();

  if (!token) {
    return {
      ok: false,
      status: 401,
      message: "Tutor authentication token is missing.",
    };
  }

  if (!secret) {
    return {
      ok: false,
      status: 500,
      message: "JWT secret is not configured on the server.",
    };
  }

  let decoded;

  try {
    decoded = jwt.verify(token, secret);
  } catch {
    return {
      ok: false,
      status: 401,
      message: "Your session has expired. Please log in again.",
    };
  }

  const role = clean(
    decoded.userType ||
      decoded.user_type ||
      decoded.type ||
      decoded.role
  ).toLowerCase();

  if (role !== "tutor") {
    return {
      ok: false,
      status: 403,
      message: "Only verified tutors can manage presentations.",
    };
  }

  const reference = clean(
    decoded.tutorReference ||
      decoded.tutor_reference ||
      decoded.reference
  );

  if (!reference) {
    return {
      ok: false,
      status: 403,
      message: "Tutor reference was not found in your session.",
    };
  }

  try {
    const tutor = await findTutorByReference(reference);

    if (!tutor) {
      return {
        ok: false,
        status: 404,
        message: "Tutor account was not found.",
      };
    }

    if (clean(tutor.application_status).toLowerCase() !== "verified") {
      return {
        ok: false,
        status: 403,
        message: "Your tutor account is not verified.",
      };
    }

    return {
      ok: true,
      tutor,
      reference,
    };
  } catch (error) {
    console.error("Slide tutor authentication error:", error);

    return {
      ok: false,
      status: 500,
      message: "Unable to verify tutor account.",
    };
  }
};

const getStudent = async (req) => {
  const token = getToken(req);

  if (!token) {
    return {
      ok: false,
      status: 401,
      message: "Student authentication token is missing.",
    };
  }

  try {
    const result = await getStudentFromToken(req);

    if (!result?.ok || !result.student) {
      return {
        ok: false,
        status: 401,
        message: result?.message || "Student authentication failed.",
      };
    }

    return {
      ok: true,
      student: result.student,
    };
  } catch (error) {
    return {
      ok: false,
      status: error.status || 401,
      message: error.message || "Student authentication failed.",
    };
  }
};

const validatePresentation = (body) => {
  const title = clean(body.title);
  const subject = clean(body.subject);
  const grade = clean(body.grade || body.className);
  const topic = clean(body.topic);
  const theme = clean(body.theme) || "blue";
  const slides = body.slides;

  if (!title) {
    return { ok: false, message: "Presentation title is required." };
  }

  if (!subject) {
    return { ok: false, message: "Please select a subject." };
  }

  if (!grade) {
    return { ok: false, message: "Please select a class." };
  }

  if (!Array.isArray(slides) || slides.length < 1) {
    return {
      ok: false,
      message: "A presentation must contain at least one slide.",
    };
  }

  if (slides.length > 100) {
    return {
      ok: false,
      message: "A presentation cannot contain more than 100 slides.",
    };
  }

  for (const slide of slides) {
    if (!slide || typeof slide !== "object" || Array.isArray(slide)) {
      return { ok: false, message: "Invalid slide data." };
    }

    if (
      slide.elements !== undefined &&
      !Array.isArray(slide.elements)
    ) {
      return { ok: false, message: "Invalid slide elements." };
    }

    if ((slide.elements || []).length > 100) {
      return {
        ok: false,
        message: "A slide cannot contain more than 100 elements.",
      };
    }
  }

  let serialized;

  try {
    serialized = JSON.stringify(slides);
  } catch {
    return {
      ok: false,
      message: "The slide data could not be processed.",
    };
  }

  if (Buffer.byteLength(serialized, "utf8") > 20 * 1024 * 1024) {
    return {
      ok: false,
      message: "Presentation is too large. Reduce the size of its images.",
    };
  }

  return {
    ok: true,
    presentation: {
      title,
      subject,
      grade,
      topic,
      theme,
      slides,
    },
  };
};

const verifyAssignment = async (reference, grade, subject) => {
  return verifyTutorClassSubject(reference, grade, subject);
};

/* ============================================================
   TUTOR: GET ALL PRESENTATIONS
   GET /api/academy/tutor/slides
============================================================ */

router.get("/tutor/slides", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getTutor(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM academy_slide_presentations
       WHERE tutor_reference = $1
       ORDER BY updated_at DESC`,
      [auth.reference]
    );

    return res.json({
      success: true,
      presentations: result.rows.map(serializePresentation),
    });
  } catch (error) {
    console.error("Get tutor slides error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your presentations.",
    });
  }
});

/* ============================================================
   TUTOR: CREATE PRESENTATION
   POST /api/academy/tutor/slides
============================================================ */

router.post("/tutor/slides", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getTutor(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const validation = validatePresentation(req.body || {});

    if (!validation.ok) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const data = validation.presentation;

    const assignment = await verifyAssignment(
      auth.reference,
      data.grade,
      data.subject
    );

    if (!assignment.ok) {
      return res.status(assignment.status || 403).json({
        success: false,
        message:
          assignment.message ||
          "You are not assigned to teach this class and subject.",
      });
    }

    const id = crypto.randomUUID();

    const result = await pool.query(
      `INSERT INTO academy_slide_presentations
       (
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
       RETURNING *`,
      [
        id,
        auth.reference,
        data.title,
        data.subject,
        data.grade,
        data.topic,
        data.theme,
        JSON.stringify(data.slides),
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Presentation saved successfully.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Create tutor slide error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save presentation.",
    });
  }
});

/* ============================================================
   TUTOR: UPDATE PRESENTATION
   PUT /api/academy/tutor/slides/:id
============================================================ */

router.put("/tutor/slides/:id", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getTutor(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const validation = validatePresentation(req.body || {});

    if (!validation.ok) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const data = validation.presentation;

    const assignment = await verifyAssignment(
      auth.reference,
      data.grade,
      data.subject
    );

    if (!assignment.ok) {
      return res.status(assignment.status || 403).json({
        success: false,
        message:
          assignment.message ||
          "You are not assigned to this class and subject.",
      });
    }

    const result = await pool.query(
      `UPDATE academy_slide_presentations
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
       RETURNING *`,
      [
        data.title,
        data.subject,
        data.grade,
        data.topic,
        data.theme,
        JSON.stringify(data.slides),
        req.params.id,
        auth.reference,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Presentation not found.",
      });
    }

    return res.json({
      success: true,
      message: "Presentation updated successfully.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Update tutor slide error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update presentation.",
    });
  }
});

/* ============================================================
   TUTOR: PUBLISH PRESENTATION
   POST /api/academy/tutor/slides/:id/publish
============================================================ */

router.post("/tutor/slides/:id/publish", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getTutor(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const existing = await pool.query(
      `SELECT *
       FROM academy_slide_presentations
       WHERE id = $1 AND tutor_reference = $2
       LIMIT 1`,
      [req.params.id, auth.reference]
    );

    if (!existing.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Presentation not found.",
      });
    }

    const presentation = existing.rows[0];

    const assignment = await verifyAssignment(
      auth.reference,
      presentation.grade,
      presentation.subject
    );

    if (!assignment.ok) {
      return res.status(assignment.status || 403).json({
        success: false,
        message:
          assignment.message ||
          "You are no longer assigned to this class and subject.",
      });
    }

    const result = await pool.query(
      `UPDATE academy_slide_presentations
       SET
         status = 'published',
         published_at = NOW(),
         updated_at = NOW()
       WHERE id = $1 AND tutor_reference = $2
       RETURNING *`,
      [req.params.id, auth.reference]
    );

    return res.json({
      success: true,
      message: "Presentation published for students.",
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Publish tutor slide error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to publish presentation.",
    });
  }
});

/* ============================================================
   TUTOR: DELETE PRESENTATION
   DELETE /api/academy/tutor/slides/:id
============================================================ */

router.delete("/tutor/slides/:id", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getTutor(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const result = await pool.query(
      `DELETE FROM academy_slide_presentations
       WHERE id = $1 AND tutor_reference = $2
       RETURNING id`,
      [req.params.id, auth.reference]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Presentation not found.",
      });
    }

    return res.json({
      success: true,
      message: "Presentation deleted successfully.",
    });
  } catch (error) {
    console.error("Delete tutor slide error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete presentation.",
    });
  }
});

/* ============================================================
   STUDENT: GET PUBLISHED PRESENTATIONS
   GET /api/academy/student/slides
============================================================ */

router.get("/student/slides", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getStudent(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const student = auth.student;
    const studentClass = clean(
      student.grade || student.class || student.schoolLevel
    );

    if (!studentClass) {
      return res.status(403).json({
        success: false,
        message: "Your student class could not be identified.",
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM academy_slide_presentations
       WHERE status = 'published'
       ORDER BY published_at DESC NULLS LAST, updated_at DESC`
    );

    const studentSubjects = Array.isArray(student.subjects)
      ? student.subjects
      : [];

    const presentations = result.rows.filter((row) => {
      const sameClass = classesMatch(row.grade, studentClass);

      const sameSubject = studentSubjects.some((subject) =>
        subjectsMatch(subject, row.subject)
      );

      return sameClass && sameSubject;
    });

    return res.json({
      success: true,
      presentations: presentations.map(serializePresentation),
    });
  } catch (error) {
    console.error("Get student slides error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load published presentations.",
    });
  }
});

/* ============================================================
   STUDENT: GET ONE PUBLISHED PRESENTATION
   GET /api/academy/student/slides/:id
============================================================ */

router.get("/student/slides/:id", async (req, res) => {
  try {
    await initializeTable();

    const auth = await getStudent(req);

    if (!auth.ok) {
      return res.status(auth.status).json({
        success: false,
        message: auth.message,
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM academy_slide_presentations
       WHERE id = $1 AND status = 'published'
       LIMIT 1`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Published presentation not found.",
      });
    }

    const presentation = result.rows[0];
    const student = auth.student;

    const studentClass = clean(
      student.grade || student.class || student.schoolLevel
    );

    const studentSubjects = Array.isArray(student.subjects)
      ? student.subjects
      : [];

    const sameClass = classesMatch(
      presentation.grade,
      studentClass
    );

    const sameSubject = studentSubjects.some((subject) =>
      subjectsMatch(subject, presentation.subject)
    );

    if (!sameClass || !sameSubject) {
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
    console.error("Get student slide error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to open presentation.",
    });
  }
});

export default router;
