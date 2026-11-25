import express from "express";
import pool from "../lib/db.js";

const router = express.Router();

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function clean(value) {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
}

function getTutorReference(req) {
  return clean(
    req.body?.tutorReference ||
      req.body?.tutor_reference ||
      req.query?.tutorReference ||
      req.query?.tutor_reference ||
      req.headers["x-tutor-reference"] ||
      req.headers["x-tutor-ref"] ||
      req.headers["x-academy-tutor-reference"]
  );
}

function getStudentReference(req) {
  return clean(
    req.body?.studentReference ||
      req.body?.student_reference ||
      req.body?.studentId ||
      req.body?.student_id ||
      req.query?.studentReference ||
      req.query?.student_reference ||
      req.headers["x-student-reference"] ||
      req.headers["x-student-ref"]
  );
}

function getMessage(req) {
  return clean(
    req.body?.message ||
      req.body?.content ||
      req.body?.text
  );
}

function normalizeClassName(value) {
  return clean(value)
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function normalizeSubject(value) {
  return clean(value)
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function classNamesMatch(first, second) {
  return (
    normalizeClassName(first) ===
    normalizeClassName(second)
  );
}

function subjectsMatch(first, second) {
  return (
    normalizeSubject(first) ===
    normalizeSubject(second)
  );
}

/*
|--------------------------------------------------------------------------
| GROUP CHAT TABLE
|--------------------------------------------------------------------------
|
| Shared by tutors and students.
|
| A group is identified by:
|
| tutor_reference + class_name + subject
|
| This prevents messages from different tutors/classes/subjects
| from being mixed together.
|
*/

let groupTablePromise = null;

async function ensureGroupMessagesTable() {
  if (!groupTablePromise) {
    groupTablePromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_class_group_messages (
          id BIGSERIAL PRIMARY KEY,

          tutor_reference TEXT NOT NULL,

          class_name TEXT NOT NULL,

          subject TEXT DEFAULT '',

          sender_role TEXT NOT NULL,

          sender_reference TEXT NOT NULL,

          sender_name TEXT NOT NULL,

          message TEXT NOT NULL,

          is_read BOOLEAN DEFAULT FALSE,

          created_at TIMESTAMPTZ DEFAULT NOW()
        )
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS
        idx_academy_class_group_messages_group
        ON academy_class_group_messages (
          tutor_reference,
          class_name,
          subject,
          created_at
        )
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS
        idx_academy_class_group_messages_sender
        ON academy_class_group_messages (
          sender_reference,
          sender_role
        )
      `);
    })().catch((error) => {
      groupTablePromise = null;
      throw error;
    });
  }

  return groupTablePromise;
}

/*
|--------------------------------------------------------------------------
| GROUP HELPERS
|--------------------------------------------------------------------------
*/

function createGroupId(
  tutorReference,
  className,
  subject
) {
  return [
    clean(tutorReference),
    clean(className),
    clean(subject),
  ].join("::");
}

function normalizeGroup(row) {
  if (!row) return null;

  return {
    id: createGroupId(
      row.tutor_reference,
      row.class_name,
      row.subject
    ),

    tutorReference: row.tutor_reference,

    name:
      row.class_name ||
      "Class Group",

    className:
      row.class_name ||
      "",

    subject:
      row.subject ||
      "",

    description:
      row.subject
        ? `${row.class_name} · ${row.subject} discussion`
        : `${row.class_name} class discussion`,
  };
}

/*
|--------------------------------------------------------------------------
| RESOLVE GROUP
|--------------------------------------------------------------------------
|
| Tutor:
|   resolves group using tutor reference.
|
| Student:
|   resolves group using student reference + tutor reference.
|
| Group information is based on existing
| academy_tutor_student_conversations.
|
*/

async function resolveGroup({
  tutorReference,
  studentReference,
  className,
  subject,
}) {
  if (!tutorReference) {
    throw new Error(
      "Tutor reference is required."
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Student lookup
  |--------------------------------------------------------------------------
  */

  if (studentReference) {
    const result = await pool.query(
      `
      SELECT
        tutor_reference,
        class_name,
        subject

      FROM academy_tutor_student_conversations

      WHERE LOWER(TRIM(tutor_reference)) =
            LOWER(TRIM($1))

        AND LOWER(TRIM(student_reference)) =
            LOWER(TRIM($2))

      ORDER BY updated_at DESC NULLS LAST

      LIMIT 1
      `,
      [
        tutorReference,
        studentReference,
      ]
    );

    if (result.rows.length === 0) {
      throw new Error(
        "You are not a member of this class group."
      );
    }

    const conversation =
      result.rows[0];

    if (
      className &&
      !classNamesMatch(
        className,
        conversation.class_name
      )
    ) {
      throw new Error(
        "You do not have access to this class group."
      );
    }

    if (
      subject &&
      !subjectsMatch(
        subject,
        conversation.subject
      )
    ) {
      throw new Error(
        "You do not have access to this subject group."
      );
    }

    return {
      tutorReference:
        conversation.tutor_reference,

      className:
        conversation.class_name,

      subject:
        conversation.subject || "",
    };
  }

  /*
  |--------------------------------------------------------------------------
  | Tutor lookup
  |--------------------------------------------------------------------------
  */

  if (!className) {
    const result = await pool.query(
      `
      SELECT
        tutor_reference,
        class_name,
        subject

      FROM academy_tutor_student_conversations

      WHERE LOWER(TRIM(tutor_reference)) =
            LOWER(TRIM($1))

      ORDER BY
        updated_at DESC NULLS LAST,
        id DESC

      LIMIT 1
      `,
      [tutorReference]
    );

    if (result.rows.length === 0) {
      throw new Error(
        "No class group is available for this tutor yet."
      );
    }

    return {
      tutorReference:
        result.rows[0].tutor_reference,

      className:
        result.rows[0].class_name,

      subject:
        result.rows[0].subject || "",
    };
  }

  /*
  |--------------------------------------------------------------------------
  | Verify tutor has this class group
  |--------------------------------------------------------------------------
  */

  const result = await pool.query(
    `
    SELECT
      tutor_reference,
      class_name,
      subject

    FROM academy_tutor_student_conversations

    WHERE LOWER(TRIM(tutor_reference)) =
          LOWER(TRIM($1))

      AND LOWER(TRIM(class_name)) =
          LOWER(TRIM($2))

      AND LOWER(TRIM(COALESCE(subject, ''))) =
          LOWER(TRIM(COALESCE($3, '')))

    ORDER BY updated_at DESC NULLS LAST

    LIMIT 1
    `,
    [
      tutorReference,
      className,
      subject || "",
    ]
  );

  if (result.rows.length === 0) {
    throw new Error(
      "This class group does not belong to this tutor."
    );
  }

  return {
    tutorReference:
      result.rows[0].tutor_reference,

    className:
      result.rows[0].class_name,

    subject:
      result.rows[0].subject || "",
  };
}

/*
|--------------------------------------------------------------------------
| GET GROUP MEMBERS
|--------------------------------------------------------------------------
*/

async function getGroupMembers(group) {
  const result = await pool.query(
    `
    SELECT DISTINCT ON (
      LOWER(TRIM(student_reference))
    )
      student_reference,
      student_name,
      student_avatar,
      class_name,
      subject

    FROM academy_tutor_student_conversations

    WHERE LOWER(TRIM(tutor_reference)) =
          LOWER(TRIM($1))

      AND LOWER(TRIM(class_name)) =
          LOWER(TRIM($2))

      AND LOWER(TRIM(COALESCE(subject, ''))) =
          LOWER(TRIM(COALESCE($3, '')))

    ORDER BY
      LOWER(TRIM(student_reference)),
      updated_at DESC NULLS LAST
    `,
    [
      group.tutorReference,
      group.className,
      group.subject || "",
    ]
  );

  const students = result.rows.map(
    (student) => ({
      id: student.student_reference,

      reference:
        student.student_reference,

      studentReference:
        student.student_reference,

      name:
        student.student_name ||
        "Student",

      role: "student",

      avatar:
        student.student_avatar ||
        "",
    })
  );

  /*
  |--------------------------------------------------------------------------
  | Add tutor
  |--------------------------------------------------------------------------
  */

  students.unshift({
    id: group.tutorReference,

    reference:
      group.tutorReference,

    tutorReference:
      group.tutorReference,

    name: "Tutor",

    role: "tutor",

    avatar: "",
  });

  return students;
}

/*
|--------------------------------------------------------------------------
| GET GROUP MESSAGES
|--------------------------------------------------------------------------
*/

async function getGroupMessages(group) {
  await ensureGroupMessagesTable();

  const result = await pool.query(
    `
    SELECT
      id,

      tutor_reference,
      class_name,
      subject,

      sender_role,
      sender_reference,
      sender_name,

      message,
      message AS content,

      is_read,
      created_at

    FROM academy_class_group_messages

    WHERE LOWER(TRIM(tutor_reference)) =
          LOWER(TRIM($1))

      AND LOWER(TRIM(class_name)) =
          LOWER(TRIM($2))

      AND LOWER(TRIM(COALESCE(subject, ''))) =
          LOWER(TRIM(COALESCE($3, '')))

    ORDER BY created_at ASC, id ASC
    `,
    [
      group.tutorReference,
      group.className,
      group.subject || "",
    ]
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| MARK GROUP MESSAGES AS READ
|--------------------------------------------------------------------------
*/

async function markGroupMessagesRead({
  group,
  role,
}) {
  await ensureGroupMessagesTable();

  const senderRole =
    role === "tutor"
      ? "student"
      : "tutor";

  await pool.query(
    `
    UPDATE academy_class_group_messages

    SET is_read = TRUE

    WHERE LOWER(TRIM(tutor_reference)) =
          LOWER(TRIM($1))

      AND LOWER(TRIM(class_name)) =
          LOWER(TRIM($2))

      AND LOWER(TRIM(COALESCE(subject, ''))) =
          LOWER(TRIM(COALESCE($3, '')))

      AND LOWER(sender_role) =
          LOWER($4)

      AND is_read = FALSE
    `,
    [
      group.tutorReference,
      group.className,
      group.subject || "",
      senderRole,
    ]
  );
}

/*
|--------------------------------------------------------------------------
| GET /class-group/messages
|--------------------------------------------------------------------------
|
| Shared group-chat endpoint.
|
| Tutor:
|   x-tutor-reference
|
| Student:
|   x-student-reference
|   x-tutor-reference
|
| Optional:
|   ?className=JSS3
|   ?subject=Mathematics
|
*/

router.get(
  "/class-group/messages",
  async (req, res) => {
    try {
      await ensureGroupMessagesTable();

      const tutorReference =
        getTutorReference(req);

      const studentReference =
        getStudentReference(req);

      const className = clean(
        req.query?.className ||
          req.query?.class_name
      );

      const subject = clean(
        req.query?.subject ||
          req.query?.subject_name
      );

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      /*
      |--------------------------------------------------------------------------
      | Determine role
      |--------------------------------------------------------------------------
      */

      const role = studentReference
        ? "student"
        : "tutor";

      /*
      |--------------------------------------------------------------------------
      | Resolve group
      |--------------------------------------------------------------------------
      */

      const groupData =
        await resolveGroup({
          tutorReference,
          studentReference,
          className,
          subject,
        });

      const group =
        normalizeGroup(groupData);

      /*
      |--------------------------------------------------------------------------
      | Members
      |--------------------------------------------------------------------------
      */

      const members =
        await getGroupMembers(groupData);

      /*
      |--------------------------------------------------------------------------
      | Messages
      |--------------------------------------------------------------------------
      */

      const messages =
        await getGroupMessages(groupData);

      /*
      |--------------------------------------------------------------------------
      | Mark messages read
      |--------------------------------------------------------------------------
      */

      await markGroupMessagesRead({
        group: groupData,
        role,
      });

      return res.json({
        success: true,

        role,

        group,

        members,

        messages,
      });
    } catch (error) {
      console.error(
        "GET /class-group/messages error:",
        error
      );

      return res.status(
        error.message?.includes(
          "not a member"
        ) ||
          error.message?.includes(
            "access to"
          ) ||
          error.message?.includes(
            "does not belong"
          )
          ? 403
          : 500
      ).json({
        success: false,
        error:
          error.message ||
          "Unable to load class group messages.",
      });
    }
  }
);

/*
|--------------------------------------------------------------------------
| POST /class-group/messages
|--------------------------------------------------------------------------
|
| Shared group-chat send endpoint.
|
| Tutor:
|   x-tutor-reference
|
| Student:
|   x-student-reference
|   x-tutor-reference
|
*/

router.post(
  "/class-group/messages",
  async (req, res) => {
    let client;

    try {
      await ensureGroupMessagesTable();

      const tutorReference =
        getTutorReference(req);

      const studentReference =
        getStudentReference(req);

      const className = clean(
        req.body?.className ||
          req.body?.class_name
      );

      const subject = clean(
        req.body?.subject ||
          req.body?.subject_name
      );

      const message =
        getMessage(req);

      const suppliedName = clean(
        req.body?.senderName ||
          req.body?.sender_name ||
          req.body?.tutorName ||
          req.body?.tutor_name ||
          req.body?.studentName ||
          req.body?.student_name
      );

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      if (!message) {
        return res.status(400).json({
          success: false,
          error: "Message cannot be empty.",
        });
      }

      if (message.length > 10000) {
        return res.status(400).json({
          success: false,
          error: "Message is too long.",
        });
      }

      const role = studentReference
        ? "student"
        : "tutor";

      /*
      |--------------------------------------------------------------------------
      | Resolve / verify group membership
      |--------------------------------------------------------------------------
      */

      const groupData =
        await resolveGroup({
          tutorReference,
          studentReference,
          className,
          subject,
        });

      const group =
        normalizeGroup(groupData);

      /*
      |--------------------------------------------------------------------------
      | Resolve sender identity
      |--------------------------------------------------------------------------
      */

      let senderReference = "";
      let senderName = "";

      if (role === "tutor") {
        senderReference =
          groupData.tutorReference;

        senderName =
          suppliedName ||
          "Tutor";
      } else {
        senderReference =
          studentReference;

        /*
        |--------------------------------------------------------------------------
        | Find student's actual name
        |--------------------------------------------------------------------------
        */

        const studentResult =
          await pool.query(
            `
            SELECT
              student_name

            FROM academy_tutor_student_conversations

            WHERE LOWER(TRIM(tutor_reference)) =
                  LOWER(TRIM($1))

              AND LOWER(TRIM(student_reference)) =
                  LOWER(TRIM($2))

              AND LOWER(TRIM(class_name)) =
                  LOWER(TRIM($3))

            ORDER BY updated_at DESC NULLS LAST

            LIMIT 1
            `,
            [
              groupData.tutorReference,
              studentReference,
              groupData.className,
            ]
          );

        senderName =
          studentResult.rows[0]
            ?.student_name ||
          suppliedName ||
          "Student";
      }

      /*
      |--------------------------------------------------------------------------
      | INSERT MESSAGE
      |--------------------------------------------------------------------------
      */

      client = await pool.connect();

      await client.query(
        "BEGIN"
      );

      const insertResult =
        await client.query(
          `
          INSERT INTO academy_class_group_messages (
            tutor_reference,
            class_name,
            subject,

            sender_role,
            sender_reference,
            sender_name,

            message,
            is_read,
            created_at
          )

          VALUES (
            $1,
            $2,
            $3,

            $4,
            $5,
            $6,

            $7,
            FALSE,
            NOW()
          )

          RETURNING
            id,

            tutor_reference,
            class_name,
            subject,

            sender_role,
            sender_reference,
            sender_name,

            message,
            message AS content,

            is_read,
            created_at
          `,
          [
            groupData.tutorReference,
            groupData.className,
            groupData.subject || "",
            role,
            senderReference,
            senderName,
            message,
          ]
        );

      const createdMessage =
        insertResult.rows[0];

      /*
      |--------------------------------------------------------------------------
      | Update existing private conversation previews
      |--------------------------------------------------------------------------
      |
      | This keeps the existing private messaging
      | conversation table compatible with the
      | group chat activity.
      |
      */

      if (role === "tutor") {
        await client.query(
          `
          UPDATE academy_tutor_student_conversations

          SET
            last_message = $1,
            last_message_at = NOW(),
            unread_count_student =
              COALESCE(unread_count_student, 0) + 1,
            updated_at = NOW()

          WHERE LOWER(TRIM(tutor_reference)) =
                LOWER(TRIM($2))

            AND LOWER(TRIM(class_name)) =
                LOWER(TRIM($3))

            AND LOWER(TRIM(COALESCE(subject, ''))) =
                LOWER(TRIM(COALESCE($4, '')))
          `,
          [
            message,
            groupData.tutorReference,
            groupData.className,
            groupData.subject || "",
          ]
        );
      } else {
        await client.query(
          `
          UPDATE academy_tutor_student_conversations

          SET
            last_message = $1,
            last_message_at = NOW(),
            unread_count_tutor =
              COALESCE(unread_count_tutor, 0) + 1,
            updated_at = NOW()

          WHERE LOWER(TRIM(tutor_reference)) =
                LOWER(TRIM($2))

            AND LOWER(TRIM(student_reference)) =
                LOWER(TRIM($3))

            AND LOWER(TRIM(class_name)) =
                LOWER(TRIM($4))

            AND LOWER(TRIM(COALESCE(subject, ''))) =
                LOWER(TRIM(COALESCE($5, '')))
          `,
          [
            message,
            groupData.tutorReference,
            studentReference,
            groupData.className,
            groupData.subject || "",
          ]
        );
      }

      await client.query(
        "COMMIT"
      );

      /*
      |--------------------------------------------------------------------------
      | SOCKET.IO BROADCAST
      |--------------------------------------------------------------------------
      |
      | If Socket.IO exists, broadcast to the class group.
      | Polling remains available as fallback.
      |
      */

      const io = req.app.get("io");

      if (io) {
        const room = createGroupId(
          groupData.tutorReference,
          groupData.className,
          groupData.subject
        );

        io.to(room).emit(
          "class-group:new-message",
          {
            group,
            message: createdMessage,
          }
        );
      }

      return res.status(201).json({
        success: true,

        group,

        message:
          createdMessage,

        data:
          createdMessage,
      });
    } catch (error) {
      if (client) {
        try {
          await client.query(
            "ROLLBACK"
          );
        } catch {
          // Ignore rollback errors.
        }
      }

      console.error(
        "POST /class-group/messages error:",
        error
      );

      return res.status(
        error.message?.includes(
          "not a member"
        ) ||
          error.message?.includes(
            "access to"
          ) ||
          error.message?.includes(
            "does not belong"
          )
          ? 403
          : 500
      ).json({
        success: false,
        error:
          error.message ||
          "Unable to send group message.",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  }
);

/*
|--------------------------------------------------------------------------
| GET /class-group/members
|--------------------------------------------------------------------------
*/

router.get(
  "/class-group/members",
  async (req, res) => {
    try {
      const tutorReference =
        getTutorReference(req);

      const studentReference =
        getStudentReference(req);

      const className = clean(
        req.query?.className ||
          req.query?.class_name
      );

      const subject = clean(
        req.query?.subject ||
          req.query?.subject_name
      );

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      const groupData =
        await resolveGroup({
          tutorReference,
          studentReference,
          className,
          subject,
        });

      const members =
        await getGroupMembers(groupData);

      return res.json({
        success: true,

        group:
          normalizeGroup(groupData),

        members,
      });
    } catch (error) {
      console.error(
        "GET /class-group/members error:",
        error
      );

      return res.status(403).json({
        success: false,
        error:
          error.message ||
          "Unable to load group members.",
      });
    }
  }
);

/*
|--------------------------------------------------------------------------
| PRIVATE MESSAGING
|--------------------------------------------------------------------------
|
| Existing private messaging endpoints remain
| available and are not replaced by group chat.
|
*/

/*
|--------------------------------------------------------------------------
| GET /messages
|--------------------------------------------------------------------------
*/

router.get(
  "/messages",
  async (req, res) => {
    try {
      const tutorReference =
        getTutorReference(req);

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          c.id,

          c.student_reference AS student_id,
          c.student_reference,

          c.student_name,
          c.student_avatar,

          c.class_name,
          c.subject,

          c.last_message,
          c.last_message_at,

          c.unread_count_tutor AS unread_count,

          c.created_at,
          c.updated_at

        FROM academy_tutor_student_conversations c

        WHERE LOWER(TRIM(c.tutor_reference)) =
              LOWER(TRIM($1))

        ORDER BY
          c.last_message_at DESC NULLS LAST,
          c.updated_at DESC NULLS LAST,
          c.id DESC
        `,
        [tutorReference]
      );

      return res.json({
        success: true,
        conversations: result.rows,
      });
    } catch (error) {
      console.error(
        "GET /tutor/messages error:",
        error
      );

      return res.status(500).json({
        success: false,
        error: "Unable to load student messages.",
        details: error.message,
      });
    }
  }
);

/*
|--------------------------------------------------------------------------
| GET /messages/:conversationId
|--------------------------------------------------------------------------
*/

router.get(
  "/messages/:conversationId",
  async (req, res) => {
    try {
      const tutorReference =
        getTutorReference(req);

      const conversationId = clean(
        req.params.conversationId
      );

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      if (!conversationId) {
        return res.status(400).json({
          success: false,
          error: "Conversation ID is required.",
        });
      }

      const conversationResult =
        await pool.query(
          `
          SELECT
            id,
            tutor_reference,
            student_reference,
            student_name,
            student_avatar,
            class_name,
            subject

          FROM academy_tutor_student_conversations

          WHERE id = $1

            AND LOWER(TRIM(tutor_reference)) =
                LOWER(TRIM($2))

          LIMIT 1
          `,
          [
            conversationId,
            tutorReference,
          ]
        );

      if (
        conversationResult.rows.length === 0
      ) {
        return res.status(404).json({
          success: false,
          error: "Conversation not found.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          id,

          sender_type,
          sender_reference,

          sender_type AS role,
          sender_reference AS sender_id,

          message,
          message AS content,

          is_read,
          is_read AS read,

          created_at

        FROM academy_tutor_student_messages

        WHERE conversation_id = $1

        ORDER BY created_at ASC, id ASC
        `,
        [conversationId]
      );

      await pool.query(
        `
        UPDATE academy_tutor_student_messages

        SET is_read = TRUE

        WHERE conversation_id = $1

          AND LOWER(sender_type) = 'student'

          AND is_read = FALSE
        `,
        [conversationId]
      );

      await pool.query(
        `
        UPDATE academy_tutor_student_conversations

        SET
          unread_count_tutor = 0,
          updated_at = NOW()

        WHERE id = $1

          AND LOWER(TRIM(tutor_reference)) =
              LOWER(TRIM($2))
        `,
        [
          conversationId,
          tutorReference,
        ]
      );

      return res.json({
        success: true,

        conversation:
          conversationResult.rows[0],

        messages:
          result.rows,
      });
    } catch (error) {
      console.error(
        "GET /tutor/messages/:conversationId error:",
        error
      );

      return res.status(500).json({
        success: false,
        error: "Unable to load conversation messages.",
        details: error.message,
      });
    }
  }
);

/*
|--------------------------------------------------------------------------
| POST /messages/:conversationId
|--------------------------------------------------------------------------
*/

router.post(
  "/messages/:conversationId",
  async (req, res) => {
    try {
      const tutorReference =
        getTutorReference(req);

      const conversationId = clean(
        req.params.conversationId
      );

      const message =
        getMessage(req);

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      if (!conversationId) {
        return res.status(400).json({
          success: false,
          error: "Conversation ID is required.",
        });
      }

      if (!message) {
        return res.status(400).json({
          success: false,
          error: "Message cannot be empty.",
        });
      }

      const conversationResult =
        await pool.query(
          `
          SELECT
            id,
            tutor_reference,
            student_reference,
            student_name,
            student_avatar,
            class_name,
            subject

          FROM academy_tutor_student_conversations

          WHERE id = $1

            AND LOWER(TRIM(tutor_reference)) =
                LOWER(TRIM($2))

          LIMIT 1
          `,
          [
            conversationId,
            tutorReference,
          ]
        );

      if (
        conversationResult.rows.length === 0
      ) {
        return res.status(404).json({
          success: false,
          error: "Conversation not found.",
        });
      }

      const conversation =
        conversationResult.rows[0];

      const result = await pool.query(
        `
        INSERT INTO academy_tutor_student_messages (
          conversation_id,
          tutor_reference,
          student_reference,
          sender_type,
          sender_reference,
          message,
          is_read,
          created_at
        )

        VALUES (
          $1,
          $2,
          $3,
          'tutor',
          $2,
          $4,
          FALSE,
          NOW()
        )

        RETURNING
          id,
          conversation_id,

          sender_type,
          sender_reference,

          message,
          message AS content,

          is_read,
          is_read AS read,

          created_at
        `,
        [
          conversationId,
          tutorReference,
          conversation.student_reference,
          message,
        ]
      );

      await pool.query(
        `
        UPDATE academy_tutor_student_conversations

        SET
          last_message = $1,
          last_message_at = NOW(),

          unread_count_student =
            COALESCE(unread_count_student, 0) + 1,

          updated_at = NOW()

        WHERE id = $2
        `,
        [
          message,
          conversationId,
        ]
      );

      const createdMessage =
        result.rows[0];

      return res.status(201).json({
        success: true,

        message:
          createdMessage,

        data:
          createdMessage,
      });
    } catch (error) {
      console.error(
        "POST /tutor/messages/:conversationId error:",
        error
      );

      return res.status(500).json({
        success: false,
        error: "Unable to send message.",
        details: error.message,
      });
    }
  }
);

/*
|--------------------------------------------------------------------------
| POST /messages/start
|--------------------------------------------------------------------------
*/

router.post(
  "/messages/start",
  async (req, res) => {
    try {
      const tutorReference =
        getTutorReference(req);

      const studentReference = clean(
        req.body?.studentReference ||
          req.body?.student_reference ||
          req.body?.studentId ||
          req.body?.student_id
      );

      const studentName = clean(
        req.body?.studentName ||
          req.body?.student_name ||
          req.body?.name
      );

      const studentAvatar = clean(
        req.body?.studentAvatar ||
          req.body?.student_avatar ||
          req.body?.avatar ||
          req.body?.profileImage
      );

      const className = clean(
        req.body?.className ||
          req.body?.class_name ||
          req.body?.grade
      );

      const subject = clean(
        req.body?.subject ||
          req.body?.subject_name
      );

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          error: "Tutor reference is required.",
        });
      }

      if (!studentReference) {
        return res.status(400).json({
          success: false,
          error: "Student reference is required.",
        });
      }

      const existing = await pool.query(
        `
        SELECT *

        FROM academy_tutor_student_conversations

        WHERE LOWER(TRIM(tutor_reference)) =
              LOWER(TRIM($1))

          AND LOWER(TRIM(student_reference)) =
              LOWER(TRIM($2))

        LIMIT 1
        `,
        [
          tutorReference,
          studentReference,
        ]
      );

      if (existing.rows.length > 0) {
        return res.json({
          success: true,

          conversation:
            existing.rows[0],

          created: false,
        });
      }

      const result = await pool.query(
        `
        INSERT INTO academy_tutor_student_conversations (
          tutor_reference,
          student_reference,
          student_name,
          student_avatar,
          class_name,
          subject,

          last_message,
          last_message_at,

          unread_count_tutor,
          unread_count_student,

          created_at,
          updated_at
        )

        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,

          NULL,
          NULL,

          0,
          0,

          NOW(),
          NOW()
        )

        RETURNING *
        `,
        [
          tutorReference,
          studentReference,
          studentName || "Student",
          studentAvatar || null,
          className || null,
          subject || null,
        ]
      );

      return res.status(201).json({
        success: true,

        conversation:
          result.rows[0],

        created: true,
      });
    } catch (error) {
      console.error(
        "POST /tutor/messages/start error:",
        error
      );

      return res.status(500).json({
        success: false,
        error: "Unable to create conversation.",
        details: error.message,
      });
    }
  }
);

export default router;