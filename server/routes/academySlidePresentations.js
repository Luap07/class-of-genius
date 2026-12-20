
// server/routes/academySlideRoutes.js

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

const TABLE = "academy_slide_presentations";
const LESSON_SLIDE_TABLE = "academy_lesson_slide_presentations";

/* =========================================================
   HELPERS
========================================================= */

const clean = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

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

    if (value.slides !== undefined) {
      return parseSlides(value.slides);
    }

    if (value.content !== undefined) {
      return parseSlides(value.content);
    }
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
let tableReadyPromise = null;

async function ensureTable() {
  if (tableReady) return;

  if (tableReadyPromise) {
    await tableReadyPromise;
    return;
  }

  tableReadyPromise = (async () => {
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

    // Connect presentations to lessons.
    // Deleting a lesson removes its associations.
    // Removing an association does not delete the presentation.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS ${LESSON_SLIDE_TABLE} (
        id BIGSERIAL PRIMARY KEY,
        lesson_id INTEGER NOT NULL
          REFERENCES academy_lessons(id)
          ON DELETE CASCADE,
        presentation_id TEXT NOT NULL,
        tutor_reference TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE (lesson_id, presentation_id)
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_lesson_slides_lesson
      ON ${LESSON_SLIDE_TABLE} (lesson_id)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_lesson_slides_tutor
      ON ${LESSON_SLIDE_TABLE} (tutor_reference)
    `);

    tableReady = true;
  })();

  try {
    await tableReadyPromise;
  } catch (error) {
    tableReady = false;
    throw error;
  } finally {
    tableReadyPromise = null;
  }
}

/* =========================================================
   SERIALIZATION
========================================================= */

function serializePresentation(row) {
  if (!row) return null;

  return {
    id: row.id,
    presentationId: row.id,
    presentation_id: row.id,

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
    throw Object.assign(
      new Error("Authentication token is missing."),
      { status: 401 }
    );
  }

  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    throw Object.assign(
      new Error("Your login session has expired. Please log in again."),
      { status: 401 }
    );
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
    throw Object.assign(
      new Error("Tutor authentication is required."),
      { status: 403 }
    );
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
    throw Object.assign(
      new Error("A valid tutor reference could not be found."),
      { status: 403 }
    );
  }

  const tutor = await findTutorByReference(reference);

  if (!tutor) {
    throw Object.assign(
      new Error("Tutor account could not be found."),
      { status: 404 }
    );
  }

  if (
    clean(tutor.application_status || tutor.applicationStatus).toLowerCase() !==
    "verified"
  ) {
    throw Object.assign(
      new Error("Your tutor account has not been verified."),
      { status: 403 }
    );
  }

  return {
    decoded,
    tutor,
    reference: clean(reference),
  };
}

/*
  IMPORTANT:

  resolveAuthenticatedStudent() returns an authentication wrapper.

  The actual enrollment record is inside auth.student.
  The database column information is inside auth.columns.

  Keep the complete wrapper so the subject resolver receives
  the correct enrollment record and its column information.
*/

async function getStudent(req) {
  verifyRequestToken(req);

  const auth = await resolveAuthenticatedStudent(req);

  if (!auth || !auth.student) {
    throw Object.assign(
      new Error("Your student enrollment could not be identified."),
      { status: 401 }
    );
  }

  return auth;
}

/* =========================================================
   LESSON AND PRESENTATION OWNERSHIP
========================================================= */

function validateLessonId(value) {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    throw Object.assign(
      new Error("A valid lesson ID is required."),
      { status: 400 }
    );
  }

  return id;
}

async function getTutorLesson(lessonId, reference) {
  const result = await pool.query(
    `
    SELECT *
    FROM academy_lessons
    WHERE id = $1
      AND tutor_reference = $2
    LIMIT 1
    `,
    [lessonId, reference]
  );

  if (!result.rowCount) {
    throw Object.assign(
      new Error("This lesson was not found in your account."),
      { status: 404 }
    );
  }

  return result.rows[0];
}

async function getTutorPresentation(presentationId, reference) {
  const result = await pool.query(
    `
    SELECT *
    FROM ${TABLE}
    WHERE id = $1
      AND tutor_reference = $2
    LIMIT 1
    `,
    [presentationId, reference]
  );

  if (!result.rowCount) {
    throw Object.assign(
      new Error("This presentation was not found in your account."),
      { status: 404 }
    );
  }

  return result.rows[0];
}

/* =========================================================
   STUDENT CLASS AND SUBJECTS
========================================================= */

function getStudentClass(auth) {
  const student = auth?.student || auth?.serialized || auth;

  return clean(
    getFirstValue(
      auth?.studentClass,

      student?.class_name,
      student?.className,
      student?.class,
      student?.grade,

      student?.current_class,
      student?.currentClass,

      student?.student_class,
      student?.studentClass,

      student?.school_class,
      student?.schoolClass,

      student?.schoolLevel,
      student?.school_level,

      student?.gradeLevel,
      student?.grade_level,

      student?.class_level,
      student?.classLevel,

      student?.academic_level,
      student?.academicLevel,

      student?.level
    )
  );
}

async function getStudentSubjects(auth) {
  const student = auth?.student || auth?.serialized || auth;
  const columns = auth?.columns || [];

  let subjects = [];

  /*
    Use the enrollment subject resolver with the actual
    enrollment record and its discovered database columns.
  */

  try {
    const result = await getStudentSubjectsFromEnrollment(
      student,
      columns
    );

    if (Array.isArray(result)) {
      subjects = result;
    }
  } catch (error) {
    console.error(
      "Unable to retrieve student registered subjects:",
      error
    );
  }

  /*
    Fallback to subject fields already present on the
    enrollment record.
  */

  if (!subjects.length) {
    subjects = [
      ...parseArray(student?.subjects),
      ...parseArray(student?.registeredSubjects),
      ...parseArray(student?.registered_subjects),
      ...parseArray(student?.studentSubjects),
      ...parseArray(student?.student_subjects),
      ...parseArray(student?.courseSubjects),
      ...parseArray(student?.course_subjects),
    ];

    if (student?.subject) {
      subjects.push(student.subject);
    }
  }

  return [
    ...new Set(
      subjects
        .map((item) => {
          if (typeof item === "string") {
            return clean(item);
          }

          return clean(
            item?.name ||
            item?.subject ||
            item?.subjectName ||
            item?.subject_name
          );
        })
        .filter(Boolean)
    ),
  ];
}

/* =========================================================
   STUDENT PRESENTATION ACCESS
========================================================= */

async function studentCanAccessPresentation(auth, presentation) {
  const studentClass = getStudentClass(auth);

  if (!studentClass) {
    console.error(
      "Student slide access denied: enrollment class is missing.",
      {
        student: auth?.serialized,
        enrollment: auth?.student,
      }
    );

    throw Object.assign(
      new Error(
        "Your student class could not be identified from your enrollment record."
      ),
      { status: 403 }
    );
  }

  const classMatches = classesMatch
    ? classesMatch(studentClass, presentation.grade)
    : normalizeClass(studentClass) ===
      normalizeClass(presentation.grade);

  if (!classMatches) {
    console.log("Student slide class mismatch:", {
      studentClass,
      presentationClass: presentation.grade,
    });

    return false;
  }

  const studentSubjects = await getStudentSubjects(auth);

  if (!studentSubjects.length) {
    console.error(
      "Student slide access denied: no registered subjects found.",
      {
        studentClass,
        enrollment: auth?.serialized,
      }
    );

    return false;
  }

  const subjectMatches = studentSubjects.some((subject) =>
    subjectsMatch
      ? subjectsMatch(subject, presentation.subject)
      : normalizeSubject(subject) ===
        normalizeSubject(presentation.subject)
  );

  if (!subjectMatches) {
    console.log("Student slide subject mismatch:", {
      studentSubjects,
      presentationSubject: presentation.subject,
    });
  }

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
    throw Object.assign(
      new Error("Presentation title is required."),
      { status: 400 }
    );
  }

  if (!subject) {
    throw Object.assign(
      new Error("Presentation subject is required."),
      { status: 400 }
    );
  }

  if (!grade) {
    throw Object.assign(
      new Error("Presentation class is required."),
      { status: 400 }
    );
  }

  if (!slides.length) {
    throw Object.assign(
      new Error("Add at least one slide before saving."),
      { status: 400 }
    );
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
   POST /tutor/slides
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
   TUTOR: GET ALL PRESENTATIONS
   GET /tutor/slides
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
   TUTOR: GET ONE PRESENTATION
   GET /tutor/slides/:id
========================================================= */

router.get("/tutor/slides/:id", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const result = await pool.query(
      `
      SELECT *
      FROM ${TABLE}
      WHERE id = $1
        AND tutor_reference = $2
      LIMIT 1
      `,
      [req.params.id, reference]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Presentation was not found in your account.",
      });
    }

    return res.json({
      success: true,
      presentation: serializePresentation(result.rows[0]),
    });
  } catch (error) {
    console.error("Get one tutor presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load presentation.",
    });
  }
});

/* =========================================================
   TUTOR: UPDATE PRESENTATION
   PUT /tutor/slides/:id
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
   POST /tutor/slides/:id/publish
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
   POST /tutor/slides/:id/unpublish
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
   DELETE /tutor/slides/:id
========================================================= */

router.delete("/tutor/slides/:id", async (req, res) => {
  const client = await pool.connect();

  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    await client.query("BEGIN");

    const result = await client.query(
      `
      DELETE FROM ${TABLE}
      WHERE id = $1
        AND tutor_reference = $2
      RETURNING id
      `,
      [req.params.id, reference]
    );

    if (!result.rowCount) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Presentation was not found.",
      });
    }

    await client.query(
      `
      DELETE FROM ${LESSON_SLIDE_TABLE}
      WHERE presentation_id = $1
        AND tutor_reference = $2
      `,
      [req.params.id, reference]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Presentation deleted successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    console.error("Delete presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to delete presentation.",
    });
  } finally {
    client.release();
  }
});

/* =========================================================
   TUTOR: ATTACH PRESENTATION TO LESSON
   POST /tutor/lessons/:id/slides
========================================================= */

router.post("/tutor/lessons/:id/slides", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const lessonId = validateLessonId(req.params.id);

    const presentationId = clean(
      getFirstValue(
        req.body?.presentationId,
        req.body?.presentation_id,
        req.body?.slideId,
        req.body?.slide_id,
        req.body?.id
      )
    );

    if (!presentationId) {
      return res.status(400).json({
        success: false,
        message: "The presentation ID is required.",
      });
    }

    const lesson = await getTutorLesson(lessonId, reference);

    const presentation = await getTutorPresentation(
      presentationId,
      reference
    );

    const lessonGrade = clean(
      getFirstValue(
        lesson.grade,
        lesson.className,
        lesson.class_name,
        lesson.class,
        lesson.school_level,
        lesson.schoolLevel
      )
    );

    const lessonSubject = clean(
      getFirstValue(
        lesson.subject,
        lesson.subject_name,
        lesson.subjectName
      )
    );

    if (
      lessonGrade &&
      !(
        classesMatch
          ? classesMatch(lessonGrade, presentation.grade)
          : normalizeClass(lessonGrade) ===
            normalizeClass(presentation.grade)
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "This presentation belongs to a different class. Choose a presentation for this lesson's class.",
      });
    }

    if (
      lessonSubject &&
      !(
        subjectsMatch
          ? subjectsMatch(lessonSubject, presentation.subject)
          : normalizeSubject(lessonSubject) ===
            normalizeSubject(presentation.subject)
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "This presentation belongs to a different subject. Choose a presentation for this lesson's subject.",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO ${LESSON_SLIDE_TABLE} (
        lesson_id,
        presentation_id,
        tutor_reference
      )
      VALUES ($1, $2, $3)
      ON CONFLICT (lesson_id, presentation_id)
      DO UPDATE SET tutor_reference = EXCLUDED.tutor_reference
      RETURNING *
      `,
      [lessonId, presentationId, reference]
    );

    return res.status(201).json({
      success: true,
      message: "Slide successfully attached to this lesson.",
      association: result.rows[0],
      presentation: serializePresentation(presentation),
    });
  } catch (error) {
    console.error("Attach lesson presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to attach presentation to lesson.",
    });
  }
});

/* =========================================================
   TUTOR: GET LESSON PRESENTATIONS
   GET /tutor/lessons/:id/slides
========================================================= */

router.get("/tutor/lessons/:id/slides", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const lessonId = validateLessonId(req.params.id);

    await getTutorLesson(lessonId, reference);

    const result = await pool.query(
      `
      SELECT
        p.*,
        ls.id AS association_id,
        ls.created_at AS attached_at
      FROM ${LESSON_SLIDE_TABLE} ls
      INNER JOIN ${TABLE} p
        ON p.id = ls.presentation_id
      WHERE ls.lesson_id = $1
        AND ls.tutor_reference = $2
        AND p.tutor_reference = $2
      ORDER BY ls.created_at DESC
      `,
      [lessonId, reference]
    );

    const presentations = result.rows.map((row) => ({
      ...serializePresentation(row),
      associationId: row.association_id,
      attachedAt: row.attached_at,
    }));

    return res.json({
      success: true,
      lessonId,
      presentations,
      slides: presentations,
      count: presentations.length,
    });
  } catch (error) {
    console.error("Get lesson presentations error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load lesson presentations.",
    });
  }
});

/* =========================================================
   TUTOR: DETACH PRESENTATION FROM LESSON
   DELETE /tutor/lessons/:id/slides/:presentationId

   Removes only the lesson association.
   The original presentation remains saved.
========================================================= */

router.delete(
  "/tutor/lessons/:id/slides/:presentationId",
  async (req, res) => {
    try {
      await ensureTable();

      const { reference } = await getTutor(req);

      const lessonId = validateLessonId(req.params.id);
      const presentationId = clean(req.params.presentationId);

      if (!presentationId) {
        return res.status(400).json({
          success: false,
          message: "The presentation ID is required.",
        });
      }

      await getTutorLesson(lessonId, reference);

      const result = await pool.query(
        `
        DELETE FROM ${LESSON_SLIDE_TABLE}
        WHERE lesson_id = $1
          AND presentation_id = $2
          AND tutor_reference = $3
        RETURNING id
        `,
        [lessonId, presentationId, reference]
      );

      if (!result.rowCount) {
        return res.status(404).json({
          success: false,
          message: "This presentation is not attached to the lesson.",
        });
      }

      return res.json({
        success: true,
        message:
          "Slide removed from this lesson. The original presentation is still saved.",
      });
    } catch (error) {
      console.error("Detach lesson presentation error:", error);

      return res.status(error.status || 500).json({
        success: false,
        message: error.message || "Unable to remove slide from lesson.",
      });
    }
  }
);

/* =========================================================
   TUTOR: DETACH PRESENTATION USING REQUEST BODY
   DELETE /tutor/lessons/:id/slides
========================================================= */

router.delete("/tutor/lessons/:id/slides", async (req, res) => {
  try {
    await ensureTable();

    const { reference } = await getTutor(req);

    const lessonId = validateLessonId(req.params.id);

    const presentationId = clean(
      getFirstValue(
        req.body?.presentationId,
        req.body?.presentation_id,
        req.body?.slideId,
        req.body?.slide_id,
        req.body?.id
      )
    );

    if (!presentationId) {
      return res.status(400).json({
        success: false,
        message: "The presentation ID is required.",
      });
    }

    await getTutorLesson(lessonId, reference);

    const result = await pool.query(
      `
      DELETE FROM ${LESSON_SLIDE_TABLE}
      WHERE lesson_id = $1
        AND presentation_id = $2
        AND tutor_reference = $3
      RETURNING id
      `,
      [lessonId, presentationId, reference]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "This presentation is not attached to the lesson.",
      });
    }

    return res.json({
      success: true,
      message:
        "Slide removed from this lesson. The original presentation is still saved.",
    });
  } catch (error) {
    console.error("Detach lesson presentation error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to remove slide from lesson.",
    });
  }
});

/* =========================================================
   STUDENT: GET PUBLISHED PRESENTATIONS
   GET /student/slides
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
      const allowed = await studentCanAccessPresentation(
        student,
        row
      );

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
   GET /student/slides/:id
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
        message:
          "You do not have access to this presentation. Check that its class and subject match your student enrollment.",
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

  if (res.headersSent) {
    return next(error);
  }

  return res.status(error.status || 500).json({
    success: false,
    message: error.message || "An unexpected error occurred.",
  });
});

export default router;
