
import express from "express";
import pool from "../lib/db.js";

import {
  resolveAuthenticatedStudent,
  getSubjectsFromEnrollment,
  subjectsMatch,
  classesMatch,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

/* =========================================================
   HELPERS
========================================================= */

const clean = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

const getTutorReference = (req, body = {}) =>
  clean(
    req.headers["x-tutor-reference"] ||
      req.headers["x-tutor-ref"] ||
      req.headers["x-academy-tutor-reference"] ||
      body.tutorReference ||
      body.tutor_reference ||
      req.query?.tutorReference ||
      req.query?.tutor_reference
  );

const getSessionId = (req) =>
  clean(req.params.id || req.body?.sessionId || req.body?.session_id);

const isValidBigIntId = (value) => /^\d+$/.test(clean(value));

const parseSubjects = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : parsed ? [parsed] : [];
    } catch {
      return value.split(",").map((item) => item.trim()).filter(Boolean);
    }
  }

  if (typeof value === "object") return Object.values(value);
  return [];
};

const isValidGoogleMeetUrl = (value) => {
  try {
    const url = new URL(clean(value));

    return (
      url.protocol === "https:" &&
      url.hostname.toLowerCase() === "meet.google.com"
    );
  } catch {
    return false;
  }
};

const sendError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, {
    message: error?.message,
    code: error?.code,
    detail: error?.detail,
    stack: error?.stack,
  });

  return res.status(error?.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? fallbackMessage
        : error?.message || fallbackMessage,
    ...(process.env.NODE_ENV !== "production"
      ? { code: error?.code || null, detail: error?.detail || null }
      : {}),
  });
};

/* =========================================================
   DATABASE SETUP
========================================================= */

const ensureLiveClassTables = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS academy_live_classes (
      id BIGSERIAL PRIMARY KEY,
      tutor_reference TEXT,
      grade TEXT,
      subjects JSONB,
      title TEXT,
      description TEXT,
      status TEXT DEFAULT 'scheduled',
      scheduled_start TIMESTAMPTZ,
      actual_start TIMESTAMPTZ,
      actual_end TIMESTAMPTZ,
      room_id TEXT,
      recording_status TEXT,
      recording_url TEXT,
      duration_seconds INTEGER,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      class_id TEXT,
      class_name TEXT,
      subject TEXT,
      scheduled_at TIMESTAMPTZ,
      started_at TIMESTAMPTZ,
      ended_at TIMESTAMPTZ,
      room_code TEXT,
      join_url TEXT,
      meeting_url TEXT,
      recording_duration INTEGER,
      stage TEXT DEFAULT 'video',
      stage_state JSONB DEFAULT '{}'::jsonb,
      google_meet_url TEXT,
      meet_message TEXT,
      published_at TIMESTAMPTZ
    )
  `);

  await pool.query(`
    ALTER TABLE academy_live_classes
      ADD COLUMN IF NOT EXISTS tutor_reference TEXT,
      ADD COLUMN IF NOT EXISTS grade TEXT,
      ADD COLUMN IF NOT EXISTS subjects JSONB,
      ADD COLUMN IF NOT EXISTS title TEXT,
      ADD COLUMN IF NOT EXISTS description TEXT,
      ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'scheduled',
      ADD COLUMN IF NOT EXISTS scheduled_start TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS actual_start TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS actual_end TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS room_id TEXT,
      ADD COLUMN IF NOT EXISTS recording_status TEXT,
      ADD COLUMN IF NOT EXISTS recording_url TEXT,
      ADD COLUMN IF NOT EXISTS duration_seconds INTEGER,
      ADD COLUMN IF NOT EXISTS class_id TEXT,
      ADD COLUMN IF NOT EXISTS class_name TEXT,
      ADD COLUMN IF NOT EXISTS subject TEXT,
      ADD COLUMN IF NOT EXISTS scheduled_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ,
      ADD COLUMN IF NOT EXISTS room_code TEXT,
      ADD COLUMN IF NOT EXISTS join_url TEXT,
      ADD COLUMN IF NOT EXISTS meeting_url TEXT,
      ADD COLUMN IF NOT EXISTS recording_duration INTEGER,
      ADD COLUMN IF NOT EXISTS stage TEXT DEFAULT 'video',
      ADD COLUMN IF NOT EXISTS stage_state JSONB DEFAULT '{}'::jsonb,
      ADD COLUMN IF NOT EXISTS google_meet_url TEXT,
      ADD COLUMN IF NOT EXISTS meet_message TEXT,
      ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS academy_live_meet_clicks (
      id BIGSERIAL PRIMARY KEY,
      live_class_id BIGINT NOT NULL,
      enrollment_id TEXT,
      student_id TEXT,
      student_name TEXT,
      student_email TEXT,
      clicked_at TIMESTAMPTZ DEFAULT NOW(),
      user_agent TEXT,
      ip_address TEXT
    )
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_live_classes_tutor
    ON academy_live_classes (tutor_reference)
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_live_classes_schedule
    ON academy_live_classes (scheduled_at DESC, id DESC)
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_live_meet_clicks_class
    ON academy_live_meet_clicks (live_class_id, clicked_at DESC)
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_live_meet_clicks_enrollment
    ON academy_live_meet_clicks (enrollment_id)
  `);
};

let databaseSetupPromise = null;

const initialiseLiveClassDatabase = async () => {
  if (!databaseSetupPromise) {
    databaseSetupPromise = ensureLiveClassTables().catch((error) => {
      databaseSetupPromise = null;
      throw error;
    });
  }

  return databaseSetupPromise;
};

router.use(async (req, res, next) => {
  try {
    await initialiseLiveClassDatabase();
    return next();
  } catch (error) {
    console.error("Live class database setup error:", error);

    return res.status(500).json({
      success: false,
      message: "Live class database is not ready",
      ...(process.env.NODE_ENV !== "production"
        ? { error: error.message, code: error.code }
        : {}),
    });
  }
});

/* =========================================================
   SESSION NORMALISATION
========================================================= */

const normaliseSession = (row) => {
  if (!row) return null;

  const meetUrl = clean(row.google_meet_url);
  const published = Boolean(row.published_at && meetUrl);

  return {
    id: row.id,
    title: row.title || "Live Class",
    description: row.description || "",

    tutor_reference: row.tutor_reference || "",
    tutor_name: row.tutor_name || row.tutor_reference || "Assigned Tutor",

    grade: row.grade || "",
    class_id: row.class_id || "",
    class_name: row.class_name || row.grade || "",

    subject: row.subject || "",
    subjects: row.subjects || [],

    scheduled_at: row.scheduled_at || row.scheduled_start || null,
    scheduled_start: row.scheduled_start || row.scheduled_at || null,

    started_at: row.started_at || row.actual_start || null,
    actual_start: row.actual_start || row.started_at || null,

    ended_at: row.ended_at || row.actual_end || null,
    actual_end: row.actual_end || row.ended_at || null,

    status: row.status || "scheduled",

    google_meet_url: meetUrl,
    googleMeetUrl: meetUrl,

    meet_message: row.meet_message || "",
    meetMessage: row.meet_message || "",

    is_published: published,
    isPublished: published,
    published_at: row.published_at || null,

    created_at: row.created_at || null,
    updated_at: row.updated_at || null,

    duration_seconds:
      row.duration_seconds ?? row.recording_duration ?? null,
  };
};

const getOwnedTutorSession = async (id, tutorReference) => {
  const result = await pool.query(
    `SELECT *
     FROM academy_live_classes
     WHERE id = $1::bigint
       AND tutor_reference = $2
     LIMIT 1`,
    [id, tutorReference]
  );

  return result.rows[0] || null;
};

/* =========================================================
   STUDENT AUTHENTICATION

   resolveAuthenticatedStudent already validates the JWT.
   Do not verify the same token a second time here.
========================================================= */

const authenticateLiveClassStudent = async (req) => {
  const auth = await resolveAuthenticatedStudent(req);

  if (!auth?.student || !auth?.serialized) {
    const error = new Error("Student enrollment could not be verified");
    error.status = 401;
    throw error;
  }

  const serialized = auth.serialized;
  const decoded = auth.decoded || {};

  const studentId = clean(
    serialized.studentId ||
      serialized.student_id ||
      auth.student.id ||
      auth.student.student_id ||
      decoded.studentId ||
      decoded.student_id
  );

  const enrollmentId = clean(
    serialized.enrollmentId ||
      serialized.enrollment_id ||
      serialized.studentEnrollmentId ||
      serialized.student_enrollment_id ||
      auth.student.enrollment_id ||
      decoded.enrollmentId ||
      decoded.enrollment_id
  );

  const subjects = getSubjectsFromEnrollment(
    auth.student,
    auth.columns || []
  );

  return {
    ...auth,
    studentId,
    enrollmentId: enrollmentId || studentId,

    studentName:
      clean(serialized.fullName) ||
      clean(serialized.full_name) ||
      clean(serialized.name) ||
      clean(auth.student.full_name) ||
      clean(auth.student.name) ||
      "Student",

    studentEmail:
      clean(serialized.email) ||
      clean(auth.student.email) ||
      clean(decoded.email),

    studentClass: clean(
      auth.studentClass ||
        serialized.className ||
        serialized.class_name ||
        serialized.grade ||
        auth.student.class_name ||
        auth.student.grade
    ),

    registeredSubjects: Array.isArray(subjects) ? subjects : [],
  };
};

const studentCanAccessSession = (student, session) => {
  const studentClass = clean(student.studentClass);
  const sessionClass = clean(session.class_name || session.grade);

  if (
    !studentClass ||
    !sessionClass ||
    !classesMatch(studentClass, sessionClass)
  ) {
    return false;
  }

  const studentSubjects = student.registeredSubjects || [];

  if (!studentSubjects.length) return false;

  const sessionSubjects = [
    ...parseSubjects(session.subjects),
    clean(session.subject),
  ].filter(Boolean);

  return sessionSubjects.some((sessionSubject) =>
    studentSubjects.some((studentSubject) =>
      subjectsMatch(
        clean(studentSubject?.name || studentSubject),
        clean(sessionSubject?.name || sessionSubject)
      )
    )
  );
};

/* =========================================================
   TUTOR: LIST LIVE CLASSES
   GET /api/academy/tutor/live-classes
========================================================= */

router.get("/tutor/live-classes", async (req, res) => {
  try {
    const tutorReference = getTutorReference(req);

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM academy_live_classes
       WHERE tutor_reference = $1
       ORDER BY COALESCE(scheduled_at, scheduled_start) DESC NULLS LAST,
                id DESC`,
      [tutorReference]
    );

    const sessions = result.rows.map(normaliseSession);

    return res.json({
      success: true,
      sessions,
      classes: sessions,
      liveClasses: sessions,
      data: sessions,
    });
  } catch (error) {
    return sendError(res, error, "Failed to fetch tutor live classes");
  }
});

/* =========================================================
   TUTOR: CREATE / SCHEDULE CLASS
   POST /api/academy/tutor/live-classes
========================================================= */

router.post("/tutor/live-classes", async (req, res) => {
  try {
    const body = req.body || {};
    const tutorReference = getTutorReference(req, body);

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const title = clean(body.title) || "Live Class";
    const description = clean(body.description);

    const classId = clean(
      body.classId || body.class_id || body.grade_id || body.gradeId
    );

    const className = clean(
      body.className ||
        body.class_name ||
        body.class ||
        body.gradeName ||
        body.grade_name ||
        body.grade
    );

    const grade = clean(body.grade || className);

    const subject = clean(
      body.subject || body.subject_name || body.subjectName
    );

    const scheduledValue =
      body.scheduledAt ||
      body.scheduled_at ||
      body.scheduledStart ||
      body.scheduled_start;

    if (!className && !grade) {
      return res.status(400).json({
        success: false,
        message: "Please select a class",
      });
    }

    if (!subject) {
      return res.status(400).json({
        success: false,
        message: "Please select a subject",
      });
    }

    if (!scheduledValue) {
      return res.status(400).json({
        success: false,
        message: "Class date and time are required",
      });
    }

    const scheduledDate = new Date(scheduledValue);

    if (Number.isNaN(scheduledDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid class date and time",
      });
    }

    const result = await pool.query(
      `INSERT INTO academy_live_classes (
        tutor_reference,
        grade,
        subjects,
        title,
        description,
        status,
        scheduled_start,
        scheduled_at,
        class_id,
        class_name,
        subject,
        meet_message,
        created_at,
        updated_at
      )
      VALUES (
        $1, $2, $3::jsonb, $4, $5, 'scheduled',
        $6, $6, $7, $8, $9, $10, NOW(), NOW()
      )
      RETURNING *`,
      [
        tutorReference,
        grade || className,
        JSON.stringify([subject]),
        title,
        description,
        scheduledDate.toISOString(),
        classId || null,
        className || grade,
        subject,
        clean(body.meetMessage || body.meet_message),
      ]
    );

    const session = normaliseSession(result.rows[0]);

    return res.status(201).json({
      success: true,
      message: "Live class scheduled. Add a Google Meet link to publish it.",
      session,
      liveClass: session,
      data: session,
    });
  } catch (error) {
    return sendError(res, error, "Failed to create live class");
  }
});

/* =========================================================
   TUTOR: GET ONE CLASS
   GET /api/academy/tutor/live-classes/:id
========================================================= */

router.get("/tutor/live-classes/:id", async (req, res) => {
  try {
    const id = getSessionId(req);
    const tutorReference = getTutorReference(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const row = await getOwnedTutorSession(id, tutorReference);

    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Live class not found",
      });
    }

    const session = normaliseSession(row);

    return res.json({
      success: true,
      session,
      liveClass: session,
      data: session,
    });
  } catch (error) {
    return sendError(res, error, "Failed to fetch live class");
  }
});

/* =========================================================
   TUTOR: SAVE / PUBLISH GOOGLE MEET LINK
   PATCH /api/academy/tutor/live-classes/:id/meet-link
========================================================= */

router.patch("/tutor/live-classes/:id/meet-link", async (req, res) => {
  try {
    const id = getSessionId(req);
    const tutorReference = getTutorReference(req);
    const body = req.body || {};

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const existing = await getOwnedTutorSession(id, tutorReference);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Live class not found",
      });
    }

    const suppliedUrl =
      body.googleMeetUrl ??
      body.google_meet_url ??
      body.meetUrl ??
      body.meet_url;

    const meetUrl = clean(suppliedUrl ?? existing.google_meet_url);

    const meetMessage = clean(
      body.meetMessage ??
        body.meet_message ??
        existing.meet_message
    );

    const shouldPublish =
      body.publish !== false && body.isPublished !== false;

    if (meetUrl && !isValidGoogleMeetUrl(meetUrl)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Google Meet URL",
      });
    }

    if (shouldPublish && !meetUrl) {
      return res.status(400).json({
        success: false,
        message: "Add a Google Meet link before publishing",
      });
    }

    const publishedAt = shouldPublish
      ? existing.published_at || new Date()
      : null;

    const result = await pool.query(
      `UPDATE academy_live_classes
       SET google_meet_url = $1,
           meet_message = $2,
           published_at = $3,
           updated_at = NOW()
       WHERE id = $4::bigint
         AND tutor_reference = $5
       RETURNING *`,
      [
        meetUrl || null,
        meetMessage,
        publishedAt,
        id,
        tutorReference,
      ]
    );

    const session = normaliseSession(result.rows[0]);

    return res.json({
      success: true,
      message: shouldPublish
        ? "Google Meet link published to eligible students"
        : "Google Meet link saved without publishing",
      session,
      liveClass: session,
      data: session,
    });
  } catch (error) {
    return sendError(res, error, "Failed to save Google Meet link");
  }
});

/* =========================================================
   TUTOR: START CLASS
========================================================= */

router.post("/tutor/live-classes/:id/start", async (req, res) => {
  try {
    const id = getSessionId(req);
    const tutorReference = getTutorReference(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const existing = await getOwnedTutorSession(id, tutorReference);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Live class not found",
      });
    }

    if (
      !existing.published_at ||
      !isValidGoogleMeetUrl(existing.google_meet_url)
    ) {
      return res.status(409).json({
        success: false,
        message: "Publish the Google Meet link before starting the class",
      });
    }

    if (
      ["ended", "completed", "cancelled"].includes(
        clean(existing.status).toLowerCase()
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "This class has already ended",
      });
    }

    const result = await pool.query(
      `UPDATE academy_live_classes
       SET status = 'live',
           started_at = COALESCE(started_at, NOW()),
           actual_start = COALESCE(actual_start, NOW()),
           updated_at = NOW()
       WHERE id = $1::bigint
         AND tutor_reference = $2
       RETURNING *`,
      [id, tutorReference]
    );

    const session = normaliseSession(result.rows[0]);

    return res.json({
      success: true,
      message: "Class marked as live in Scholiqen. Open Google Meet to conduct the class.",
      session,
      data: session,
    });
  } catch (error) {
    return sendError(res, error, "Failed to start live class");
  }
});

/* =========================================================
   TUTOR: END CLASS
========================================================= */

router.post("/tutor/live-classes/:id/end", async (req, res) => {
  try {
    const id = getSessionId(req);
    const tutorReference = getTutorReference(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const result = await pool.query(
      `UPDATE academy_live_classes
       SET status = 'ended',
           ended_at = COALESCE(ended_at, NOW()),
           actual_end = COALESCE(actual_end, NOW()),
           duration_seconds = CASE
             WHEN COALESCE(started_at, actual_start) IS NOT NULL
             THEN GREATEST(
               0,
               EXTRACT(
                 EPOCH FROM (
                   NOW() - COALESCE(started_at, actual_start)
                 )
               )::INTEGER
             )
             ELSE duration_seconds
           END,
           updated_at = NOW()
       WHERE id = $1::bigint
         AND tutor_reference = $2
         AND LOWER(COALESCE(status, 'scheduled'))
           NOT IN ('ended', 'completed', 'cancelled')
       RETURNING *`,
      [id, tutorReference]
    );

    if (!result.rows.length) {
      const existing = await getOwnedTutorSession(id, tutorReference);

      return res.status(existing ? 409 : 404).json({
        success: false,
        message: existing
          ? "This class has already ended"
          : "Live class not found",
      });
    }

    const session = normaliseSession(result.rows[0]);

    return res.json({
      success: true,
      message: "Live class ended",
      session,
      data: session,
    });
  } catch (error) {
    return sendError(res, error, "Failed to end live class");
  }
});

/* =========================================================
   TUTOR: VIEW STUDENT MEET-LINK CLICKS
========================================================= */

router.get("/tutor/live-classes/:id/activity", async (req, res) => {
  try {
    const id = getSessionId(req);
    const tutorReference = getTutorReference(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    if (!tutorReference) {
      return res.status(401).json({
        success: false,
        message: "Tutor reference is required",
      });
    }

    const session = await getOwnedTutorSession(id, tutorReference);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Live class not found",
      });
    }

    const result = await pool.query(
      `SELECT
         id,
         live_class_id,
         enrollment_id,
         student_id,
         student_name,
         student_email,
         clicked_at,
         user_agent
       FROM academy_live_meet_clicks
       WHERE live_class_id = $1::bigint
       ORDER BY clicked_at DESC, id DESC`,
      [id]
    );

    return res.json({
      success: true,
      activity: result.rows,
      clicks: result.rows,
      totalClicks: result.rows.length,
      note: "A Google Meet link click does not confirm attendance.",
      data: result.rows,
    });
  } catch (error) {
    return sendError(res, error, "Failed to fetch live class activity");
  }
});

/* =========================================================
   TUTOR: DELETE CLASS
========================================================= */

router.delete("/tutor/live-classes/:id", async (req, res) => {
  const id = getSessionId(req);
  const tutorReference = getTutorReference(req);

  if (!isValidBigIntId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid live class ID",
    });
  }

  if (!tutorReference) {
    return res.status(401).json({
      success: false,
      message: "Tutor reference is required",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const owned = await client.query(
      `SELECT id
       FROM academy_live_classes
       WHERE id = $1::bigint
         AND tutor_reference = $2
       FOR UPDATE`,
      [id, tutorReference]
    );

    if (!owned.rows.length) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Live class not found",
      });
    }

    await client.query(
      `DELETE FROM academy_live_meet_clicks
       WHERE live_class_id = $1::bigint`,
      [id]
    );

    // Only clean legacy tables when they contain a live_class_id column.
    const legacyTables = [
      "academy_live_chat",
      "academy_live_participants",
      "academy_live_recordings",
      "academy_live_resources",
      "academy_live_whiteboard_events",
    ];

    for (const table of legacyTables) {
      const column = await client.query(
        `SELECT 1
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = $1
           AND column_name = 'live_class_id'
         LIMIT 1`,
        [table]
      );

      if (column.rows.length) {
        await client.query(
          `DELETE FROM public.${table}
           WHERE live_class_id = $1::bigint`,
          [id]
        );
      }
    }

    await client.query(
      `DELETE FROM academy_live_classes
       WHERE id = $1::bigint
         AND tutor_reference = $2`,
      [id, tutorReference]
    );

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "Live class deleted successfully",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    return sendError(res, error, "Failed to delete live class");
  } finally {
    client.release();
  }
});

/* =========================================================
   STUDENT: LIST PUBLISHED LIVE CLASSES
   GET /api/academy/student/live-classes
========================================================= */

router.get("/student/live-classes", async (req, res) => {
  try {
    const student = await authenticateLiveClassStudent(req);

    const result = await pool.query(
      `SELECT *
       FROM academy_live_classes
       WHERE published_at IS NOT NULL
         AND NULLIF(TRIM(COALESCE(google_meet_url, '')), '') IS NOT NULL
         AND LOWER(COALESCE(status, 'scheduled'))
           IN ('scheduled', 'upcoming', 'live', 'active')
       ORDER BY COALESCE(scheduled_at, scheduled_start) ASC NULLS LAST,
                id ASC`
    );

    const sessions = result.rows
      .filter((row) => studentCanAccessSession(student, row))
      .map((row) => {
        const session = normaliseSession(row);

        return {
          ...session,
          tutorName: session.tutor_name,
          className: session.class_name || session.grade,
          scheduledAt: session.scheduled_at,
          startedAt: session.started_at,
          endedAt: session.ended_at,
          googleMeetUrl: session.google_meet_url,
          meetMessage: session.meet_message,
        };
      });

    return res.json({
      success: true,
      sessions,
      liveClasses: sessions,
      data: sessions,
      student: {
        studentId: student.studentId,
        enrollmentId: student.enrollmentId,
        name: student.studentName,
        className: student.studentClass,
      },
    });
  } catch (error) {
    return sendError(res, error, "Failed to fetch student live classes");
  }
});

/* =========================================================
   STUDENT: RECORD GOOGLE MEET CLICK AND RETURN LINK
   POST /api/academy/student/live-classes/:id/meet-click
========================================================= */

router.post("/student/live-classes/:id/meet-click", async (req, res) => {
  try {
    const id = getSessionId(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    const student = await authenticateLiveClassStudent(req);

    const result = await pool.query(
      `SELECT *
       FROM academy_live_classes
       WHERE id = $1::bigint
         AND published_at IS NOT NULL
         AND NULLIF(TRIM(COALESCE(google_meet_url, '')), '') IS NOT NULL
       LIMIT 1`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Published Google Meet class not found",
      });
    }

    const liveClass = result.rows[0];

    if (!studentCanAccessSession(student, liveClass)) {
      return res.status(403).json({
        success: false,
        message: "You are not registered for this class or subject",
      });
    }

    if (
      ["ended", "completed", "cancelled"].includes(
        clean(liveClass.status).toLowerCase()
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "This live class has already ended",
      });
    }

    const meetUrl = clean(liveClass.google_meet_url);

    if (!isValidGoogleMeetUrl(meetUrl)) {
      return res.status(409).json({
        success: false,
        message: "The tutor's Google Meet link is invalid",
      });
    }

    const clickResult = await pool.query(
      `INSERT INTO academy_live_meet_clicks (
         live_class_id,
         enrollment_id,
         student_id,
         student_name,
         student_email,
         clicked_at,
         user_agent,
         ip_address
       )
       VALUES ($1::bigint, $2, $3, $4, $5, NOW(), $6, $7)
       RETURNING id, clicked_at`,
      [
        id,
        student.enrollmentId || null,
        student.studentId || null,
        student.studentName || "Student",
        student.studentEmail || null,
        clean(req.headers["user-agent"]) || null,
        clean(req.ip) || null,
      ]
    );

    return res.json({
      success: true,
      message: "Google Meet link click recorded.",
      googleMeetUrl: meetUrl,
      meetUrl,
      click: clickResult.rows[0],
      session: normaliseSession(liveClass),
      attendanceVerified: false,
    });
  } catch (error) {
    return sendError(res, error, "Failed to open Google Meet class");
  }
});

export default router;
