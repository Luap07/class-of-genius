
import express from "express";
import pool from "../lib/db.js";

import {
  resolveAuthenticatedStudent,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

/* =========================================================
   HELPERS
========================================================= */

const clean = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).trim();
};

const getTutorReference = (req) => {
  return clean(
    req.headers["x-tutor-reference"] ||
      req.headers["x-tutor-ref"] ||
      req.headers["x-academy-tutor-reference"] ||
      req.body?.tutorReference ||
      req.body?.tutor_reference ||
      req.query?.tutorReference ||
      req.query?.tutor_reference
  );
};

const getClassId = (req) => {
  return clean(
    req.params.id ||
      req.params.classId ||
      req.params.class_id
  );
};

const isValidBigIntId = (value) => {
  return /^\d+$/.test(clean(value)) && clean(value) !== "0";
};

const sendError = (res, error, fallback) => {
  console.error("LIVE CLASS CHAT ERROR:", {
    message: error?.message,
    code: error?.code,
    detail: error?.detail,
    stack: error?.stack,
  });

  return res.status(error?.status || 500).json({
    success: false,
    message: error?.message || fallback,
  });
};

/* =========================================================
   CLASSROOM LOOKUP
========================================================= */

const getLiveClass = async (id) => {
  const result = await pool.query(
    `
    SELECT
      id,
      tutor_reference,
      title,
      status
    FROM academy_live_classes
    WHERE id = $1::bigint
    LIMIT 1
    `,
    [id]
  );

  return result.rows[0] || null;
};

/* =========================================================
   AUTHENTICATE CHAT USER
========================================================= */

const resolveChatAccess = async (req, id) => {
  const liveClass = await getLiveClass(id);

  if (!liveClass) {
    const error = new Error("Live class not found");
    error.status = 404;
    throw error;
  }

  /* -------------------------
     TUTOR AUTHENTICATION
  ------------------------- */

  const tutorReference = getTutorReference(req);

  if (tutorReference) {
    if (
      clean(liveClass.tutor_reference).toLowerCase() !==
      tutorReference.toLowerCase()
    ) {
      const error = new Error(
        "You are not authorised to access this live class"
      );

      error.status = 403;
      throw error;
    }

    return {
      role: "tutor",
      senderId: tutorReference,
      senderName: "Tutor",
      tutorReference,
      liveClass,
    };
  }

  /* -------------------------
     STUDENT AUTHENTICATION
  ------------------------- */

  const student = await resolveAuthenticatedStudent(req);

  if (!student) {
    const error = new Error(
      "Student authentication is required"
    );

    error.status = 401;
    throw error;
  }

  const enrollmentId = clean(
    student.enrollmentId ||
      student.enrollment_id ||
      student.enrollment?.id
  );

  if (!enrollmentId) {
    const error = new Error(
      "Your enrollment could not be verified"
    );

    error.status = 403;
    throw error;
  }

  /*
   * A student must have joined this classroom.
   * Use the same participant table as the join route.
   */

  const participantResult = await pool.query(
    `
    SELECT id
    FROM academy_live_participants
    WHERE live_class_id = $1::bigint
      AND enrollment_id::TEXT = $2
      AND LOWER(COALESCE(role, 'student')) = 'student'
      AND COALESCE(is_present, FALSE) = TRUE
      AND left_at IS NULL
    LIMIT 1
    `,
    [id, enrollmentId]
  );

  if (!participantResult.rows.length) {
    const error = new Error(
      "Join the live classroom before using its chat"
    );

    error.status = 403;
    throw error;
  }

  return {
    role: "student",
    senderId: enrollmentId,
    senderName: clean(
      student.studentName ||
        student.student_name ||
        student.fullName ||
        student.full_name ||
        student.name
    ) || "Student",
    enrollmentId,
    student,
    liveClass,
  };
};

/* =========================================================
   GET CHAT MESSAGES
   SHARED TABLE: academy_live_chat
========================================================= */

router.get("/live-classes/:id/chat", async (req, res) => {
  try {
    const id = getClassId(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    const user = await resolveChatAccess(req, id);

    /*
     * IMPORTANT:
     * Do not filter by sender_id or sender_role.
     * Both tutor and students must receive every message
     * belonging to this live classroom.
     */

    const result = await pool.query(
      `
      SELECT
        id,
        live_class_id,
        sender_id,
        sender_name,
        sender_role,
        message,
        created_at
      FROM academy_live_chat
      WHERE live_class_id = $1::bigint
      ORDER BY created_at ASC, id ASC
      `,
      [id]
    );

    return res.json({
      success: true,
      messages: result.rows,
      chat: result.rows,
      data: result.rows,
      currentUser: {
        role: user.role,
        senderId: user.senderId,
        senderName: user.senderName,
      },
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to fetch live chat"
    );
  }
});

/* =========================================================
   SEND CHAT MESSAGE
   SHARED TABLE: academy_live_chat
========================================================= */

router.post("/live-classes/:id/chat", async (req, res) => {
  try {
    const id = getClassId(req);

    if (!isValidBigIntId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid live class ID",
      });
    }

    const message = clean(req.body?.message);

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 5000 characters",
      });
    }

    const user = await resolveChatAccess(req, id);

    const result = await pool.query(
      `
      INSERT INTO academy_live_chat (
        live_class_id,
        sender_id,
        sender_name,
        sender_role,
        message,
        created_at
      )
      VALUES (
        $1::bigint,
        $2,
        $3,
        $4,
        $5,
        NOW()
      )
      RETURNING
        id,
        live_class_id,
        sender_id,
        sender_name,
        sender_role,
        message,
        created_at
      `,
      [
        id,
        user.senderId,
        user.senderName,
        user.role,
        message,
      ]
    );

    const savedMessage = result.rows[0];

    /* -------------------------
       SOCKET.IO BROADCAST
    ------------------------- */

    const io = req.app.get("io");

    const room = `scholiqen-live-${String(id)}`;

    if (io) {
      io.to(room).emit("live:chat-message", {
        success: true,
        message: savedMessage,
        chat: savedMessage,
        data: savedMessage,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      chat: savedMessage,
      chatMessage: savedMessage,
      messageData: savedMessage,
      data: savedMessage,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Failed to send chat message"
    );
  }
});

/* =========================================================
   GET CLASS CHAT PARTICIPANTS
========================================================= */

router.get(
  "/live-classes/:id/participants",
  async (req, res) => {
    try {
      const id = getClassId(req);

      if (!isValidBigIntId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid live class ID",
        });
      }

      await resolveChatAccess(req, id);

      const result = await pool.query(
        `
        SELECT
          id,
          student_name,
          role,
          joined_at,
          left_at,
          is_present
        FROM academy_live_participants
        WHERE live_class_id = $1::bigint
        ORDER BY joined_at ASC, id ASC
        `,
        [id]
      );

      return res.json({
        success: true,
        participants: result.rows,
        data: result.rows,
      });
    } catch (error) {
      return sendError(
        res,
        error,
        "Failed to fetch chat participants"
      );
    }
  }
);

export default router;
