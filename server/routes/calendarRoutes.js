
import express from "express";
import jwt from "jsonwebtoken";
import pool from "../lib/db.js";

const router = express.Router();

let tableReady;

async function ensureCalendarTable() {
  if (!tableReady) {
    tableReady = pool.query(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        start_at TIMESTAMPTZ NOT NULL,
        end_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT calendar_event_valid_time
          CHECK (end_at > start_at)
      );

      CREATE INDEX IF NOT EXISTS idx_calendar_events_user_start
      ON calendar_events (user_id, start_at);
    `).catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
}

function getToken(req) {
  const authHeader = req.headers.authorization || "";

  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }

  return (
    req.headers["x-academy-token"] ||
    req.headers["x-student-token"] ||
    req.headers["x-auth-token"] ||
    null
  );
}

function getJwtSecret() {
  return (
    process.env.JWT_SECRET ||
    process.env.ACADEMY_JWT_SECRET ||
    process.env.AUTH_SECRET
  );
}

// Resolve regular users and Academy students.
async function resolveCalendarUser(decoded) {
  const userId =
    decoded.id ||
    decoded.userId ||
    decoded.user_id;

  const email = decoded.email;

  // Regular Scholiqen account.
  if (userId) {
    const userResult = await pool.query(
      `SELECT id, username, email, role, created_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [String(userId)]
    );

    if (userResult.rows.length) {
      const user = userResult.rows[0];

      return {
        ...user,
        calendarUserId: String(user.id),
        accountType: "user",
      };
    }
  }

  // Academy student account.
  const enrollmentId =
    decoded.enrollmentId ||
    decoded.enrollment_id;

  const studentId =
    decoded.studentId ||
    decoded.student_id;

  const studentLookups = [];

  if (studentId) {
    studentLookups.push({
      sql: `SELECT *
            FROM academy_users
            WHERE id::text = $1
            LIMIT 1`,
      value: String(studentId),
    });
  }

  if (userId) {
    studentLookups.push({
      sql: `SELECT *
            FROM academy_users
            WHERE id::text = $1
            LIMIT 1`,
      value: String(userId),
    });
  }

  if (enrollmentId) {
    studentLookups.push({
      sql: `SELECT *
            FROM academy_users
            WHERE student_enrollment_id::text = $1
            LIMIT 1`,
      value: String(enrollmentId),
    });
  }

  if (email) {
    studentLookups.push({
      sql: `SELECT *
            FROM academy_users
            WHERE LOWER(email) = LOWER($1)
            LIMIT 1`,
      value: String(email),
    });
  }

  for (const lookup of studentLookups) {
    const result = await pool.query(
      lookup.sql,
      [lookup.value]
    );

    if (result.rows.length) {
      const student = result.rows[0];

      return {
        ...student,
        calendarUserId: `academy:${student.id}`,
        accountType: "student",
      };
    }
  }

  return null;
}

async function requireAuth(req, res, next) {
  try {
    const token = getToken(req);
    const secret = getJwtSecret();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
    }

    if (!secret) {
      console.error("Calendar authentication: JWT secret is missing.");

      return res.status(500).json({
        success: false,
        message: "Authentication configuration error.",
      });
    }

    const decoded = jwt.verify(token, secret);

    const user = await resolveCalendarUser(decoded);

    if (!user) {
      console.error("Calendar account lookup failed:", {
        claims: {
          id: decoded.id,
          userId: decoded.userId,
          studentId: decoded.studentId,
          enrollmentId: decoded.enrollmentId,
          email: decoded.email,
          userType: decoded.userType,
        },
      });

      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Calendar authentication error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired session.",
    });
  }
}

// GET: Fetch authenticated user's events.
router.get("/events", requireAuth, async (req, res) => {
  try {
    await ensureCalendarTable();

    const result = await pool.query(
      `SELECT
         id,
         title,
         start_at AS start,
         end_at AS "end",
         created_at,
         updated_at
       FROM calendar_events
       WHERE user_id = $1
       ORDER BY start_at ASC`,
      [req.user.calendarUserId]
    );

    return res.json({
      success: true,
      events: result.rows,
    });
  } catch (error) {
    console.error("Fetch calendar events error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load calendar events.",
    });
  }
});

// POST: Create event.
router.post("/events", requireAuth, async (req, res) => {
  try {
    await ensureCalendarTable();

    const { title, start, end } = req.body;

    if (!title || !String(title).trim() || !start || !end) {
      return res.status(400).json({
        success: false,
        message: "Title, start time and end time are required.",
      });
    }

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid event dates.",
      });
    }

    const result = await pool.query(
      `INSERT INTO calendar_events
        (user_id, title, start_at, end_at)
       VALUES ($1, $2, $3, $4)
       RETURNING
         id,
         title,
         start_at AS start,
         end_at AS "end",
         created_at,
         updated_at`,
      [
        req.user.calendarUserId,
        String(title).trim(),
        startDate,
        endDate,
      ]
    );

    return res.status(201).json({
      success: true,
      event: result.rows[0],
      message: "Calendar event created successfully.",
    });
  } catch (error) {
    console.error("Create calendar event error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create calendar event.",
    });
  }
});

// DELETE: Only delete events belonging to the authenticated account.
router.delete("/events/:id", requireAuth, async (req, res) => {
  try {
    await ensureCalendarTable();

    const result = await pool.query(
      `DELETE FROM calendar_events
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [
        req.params.id,
        req.user.calendarUserId,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Calendar event not found.",
      });
    }

    return res.json({
      success: true,
      message: "Calendar event deleted successfully.",
    });
  } catch (error) {
    console.error("Delete calendar event error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete calendar event.",
    });
  }
});

export default router;
