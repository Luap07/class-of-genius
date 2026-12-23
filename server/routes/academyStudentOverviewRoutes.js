
import express from "express";
import pool from "../lib/db.js";
import {
  resolveAuthenticatedStudent,
  getSubjectsFromEnrollment,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

/* =========================================================
   HELPERS
========================================================= */

const clean = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

const normalize = (value) => clean(value).toLowerCase();

const getStudentContext = async (req) => {
  const auth = await resolveAuthenticatedStudent(req);

  const studentReference = clean(
    auth?.serialized?.studentReference ||
    auth?.serialized?.student_reference ||
    auth?.serialized?.reference ||
    auth?.decoded?.studentReference ||
    auth?.decoded?.student_reference
  );

  if (!studentReference) {
    const error = new Error(
      "Your student account reference could not be identified."
    );
    error.status = 401;
    throw error;
  }

  const rawSubjects = getSubjectsFromEnrollment(
    auth.student,
    auth.columns
  );

  const subjects = [
    ...new Set(
      (Array.isArray(rawSubjects) ? rawSubjects : [])
        .map((item) =>
          typeof item === "string"
            ? clean(item)
            : clean(item?.subject || item?.name || item?.title)
        )
        .filter(Boolean)
    ),
  ];

  const studentClass = clean(
    auth.studentClass ||
    auth.student?.class_name ||
    auth.student?.className ||
    auth.student?.current_class ||
    auth.student?.grade ||
    auth.student?.class
  );

  const schoolLevel = clean(
    auth.schoolLevel ||
    auth.student?.school_level ||
    auth.student?.schoolLevel ||
    ""
  );

  return {
    studentReference,
    student: auth.student,
    studentClass,
    schoolLevel,
    subjects,
    normalizedSubjects: subjects.map(normalize),
  };
};

const sendError = (res, error, fallback) => {
  console.error(fallback, error);

  return res.status(error.status || 500).json({
    success: false,
    message:
      error.status === 401
        ? error.message
        : fallback,
    ...(process.env.NODE_ENV !== "production"
      ? { error: error.message }
      : {}),
  });
};

/* =========================================================
   DATABASE
========================================================= */

let databaseReadyPromise = null;

const ensureTables = async () => {
  if (!databaseReadyPromise) {
    databaseReadyPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_student_lesson_activity (
          id BIGSERIAL PRIMARY KEY,
          student_reference TEXT NOT NULL,
          lesson_id INTEGER NOT NULL
            REFERENCES academy_lessons(id) ON DELETE CASCADE,
          first_opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          open_count INTEGER NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (student_reference, lesson_id)
        )
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_student_activity_events (
          id BIGSERIAL PRIMARY KEY,
          student_reference TEXT NOT NULL,
          lesson_id INTEGER
            REFERENCES academy_lessons(id) ON DELETE SET NULL,
          event_type TEXT NOT NULL,
          event_data JSONB NOT NULL DEFAULT '{}'::JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_student_overview_preferences (
          student_reference TEXT PRIMARY KEY,
          next_activity_lesson_id INTEGER
            REFERENCES academy_lessons(id) ON DELETE SET NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS academy_student_lesson_activity_student_idx
        ON academy_student_lesson_activity(student_reference)
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS academy_student_lesson_activity_lesson_idx
        ON academy_student_lesson_activity(lesson_id)
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS academy_student_activity_events_student_date_idx
        ON academy_student_activity_events(student_reference, created_at DESC)
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS academy_student_activity_events_lesson_idx
        ON academy_student_activity_events(lesson_id)
      `);

      console.log("Academy student overview database is ready.");
    })().catch((error) => {
      databaseReadyPromise = null;
      console.error("STUDENT OVERVIEW DATABASE ERROR:", error);
      throw error;
    });
  }

  return databaseReadyPromise;
};

/* =========================================================
   STUDENT LESSON ACCESS
========================================================= */

const getAccessibleLesson = async (lessonId, studentContext) => {
  if (!/^\d+$/.test(String(lessonId))) {
    const error = new Error("Invalid lesson ID.");
    error.status = 400;
    throw error;
  }

  if (
    !studentContext.studentClass ||
    !studentContext.normalizedSubjects.length
  ) {
    const error = new Error(
      "Your enrolled class or registered subjects could not be identified."
    );

    error.status = 403;
    throw error;
  }

  const result = await pool.query(
    `
    SELECT
      l.id,
      l.title,
      l.description,
      l.subject,
      l.class_name,
      l.grade,
      l.topic,
      l.status,
      l.created_at,
      l.updated_at
    FROM academy_lessons l
    WHERE l.id = $1
      AND LOWER(COALESCE(l.status, '')) = 'published'
      AND LOWER(TRIM(l.subject)) = ANY($2::TEXT[])
      AND (
        LOWER(TRIM(COALESCE(l.class_name, ''))) = LOWER(TRIM($3))
        OR LOWER(TRIM(COALESCE(l.grade, ''))) = LOWER(TRIM($3))
      )
    LIMIT 1
    `,
    [
      Number(lessonId),
      studentContext.normalizedSubjects,
      studentContext.studentClass,
    ]
  );

  if (!result.rows.length) {
    const error = new Error(
      "This lesson is not available for your enrolled class and subjects."
    );

    error.status = 404;
    throw error;
  }

  return result.rows[0];
};

/* =========================================================
   STUDENT: GET TUTOR ANNOUNCEMENTS
========================================================= */

/*
  GET /api/academy/student/announcements

  Only returns announcements matching the student's
  enrolled class and registered subjects.
*/

router.get("/student/announcements", async (req, res) => {
  try {
    const studentContext = await getStudentContext(req);

    const studentClass = clean(studentContext.studentClass);
    const studentSubjects = studentContext.normalizedSubjects || [];

    if (!studentClass || !studentSubjects.length) {
      return res.json({
        success: true,
        announcements: [],
      });
    }

    const result = await pool.query(
      `
      SELECT
        id,
        tutor_reference,
        class_name,
        subject,
        title,
        message,
        created_at,
        updated_at
      FROM academy_tutor_announcements
      WHERE LOWER(TRIM(COALESCE(class_name, ''))) =
            LOWER(TRIM($1))
        AND LOWER(TRIM(COALESCE(subject, ''))) =
            ANY($2::TEXT[])
      ORDER BY created_at DESC
      LIMIT 100
      `,
      [studentClass, studentSubjects]
    );

    return res.json({
      success: true,
      announcements: result.rows,
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load tutor announcements."
    );
  }
});

/* =========================================================
   STUDENT: RECORD LESSON OPEN
========================================================= */

router.post(
  "/student/overview/lessons/:lessonId/open",
  async (req, res) => {
    try {
      await ensureTables();

      const studentContext = await getStudentContext(req);

      const lesson = await getAccessibleLesson(
        req.params.lessonId,
        studentContext
      );

      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        await client.query(
          `
          INSERT INTO academy_student_lesson_activity (
            student_reference,
            lesson_id,
            first_opened_at,
            last_opened_at,
            open_count,
            created_at,
            updated_at
          )
          VALUES ($1, $2, NOW(), NOW(), 1, NOW(), NOW())
          ON CONFLICT (student_reference, lesson_id)
          DO UPDATE SET
            last_opened_at = NOW(),
            open_count =
              academy_student_lesson_activity.open_count + 1,
            updated_at = NOW()
          `,
          [
            studentContext.studentReference,
            lesson.id,
          ]
        );

        await client.query(
          `
          INSERT INTO academy_student_activity_events (
            student_reference,
            lesson_id,
            event_type,
            event_data,
            created_at
          )
          VALUES ($1, $2, 'lesson_opened', $3::JSONB, NOW())
          `,
          [
            studentContext.studentReference,
            lesson.id,
            JSON.stringify({
              lessonTitle: lesson.title,
              subject: lesson.subject,
              topic: lesson.topic || "",
            }),
          ]
        );

        await client.query("COMMIT");

        return res.json({
          success: true,
          message: "Lesson activity recorded.",
        });
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      return sendError(
        res,
        error,
        "Unable to record lesson activity."
      );
    }
  }
);

/* =========================================================
   STUDENT: GET OVERVIEW
========================================================= */

router.get("/student/overview", async (req, res) => {
  try {
    await ensureTables();

    const studentContext = await getStudentContext(req);

    const {
      studentReference,
      studentClass,
      schoolLevel,
      subjects,
      normalizedSubjects,
    } = studentContext;

    if (!studentClass || !normalizedSubjects.length) {
      return res.json({
        success: true,
        enrollmentReady: false,

        student: {
          reference: studentReference,
          className: studentClass,
          schoolLevel,
        },

        stats: {
          subjects: subjects.length,
          totalLessons: 0,
          lessonsStarted: 0,
          lessonsCompleted: 0,
          overallProgress: 0,
        },

        subjects,
        lessons: [],
        continueLearning: [],
        progressItems: [],
        recentActivity: [],
        weeklyActivity: [],
        nextActivity: null,
        tasks: [],
        upcomingLessons: [],

        dataAvailability: {
          lessons: true,
          lessonActivity: true,
          assignments: false,
          lessonSchedule: false,
        },
      });
    }

    /* GET PUBLISHED LESSONS AND STUDENT PROGRESS */

    const lessonsResult = await pool.query(
      `
      SELECT
        l.id,
        l.title,
        l.description,
        l.subject,
        l.class_name,
        l.grade,
        l.topic,
        l.created_at,
        l.updated_at,

        (
          COALESCE(p.is_completed, FALSE)
          OR COALESCE(p.completed, FALSE)
        ) AS is_completed,

        p.completed_at,

        a.first_opened_at,
        a.last_opened_at,
        COALESCE(a.open_count, 0)::INTEGER AS open_count,

        (
          SELECT COUNT(*)::INTEGER
          FROM academy_lesson_resources r
          WHERE r.lesson_id = l.id
        ) AS resource_count,

        (
          SELECT COUNT(*)::INTEGER
          FROM academy_lesson_slide_presentations lp
          INNER JOIN academy_slide_presentations sp
            ON sp.id = lp.presentation_id
          WHERE lp.lesson_id = l.id
            AND sp.tutor_reference = l.tutor_reference
            AND LOWER(COALESCE(sp.status, '')) = 'published'
        ) AS slides_count

      FROM academy_lessons l

      LEFT JOIN academy_lesson_progress p
        ON p.lesson_id = l.id
        AND p.student_reference = $1

      LEFT JOIN academy_student_lesson_activity a
        ON a.lesson_id = l.id
        AND a.student_reference = $1

      WHERE LOWER(COALESCE(l.status, '')) = 'published'
        AND LOWER(TRIM(l.subject)) = ANY($2::TEXT[])
        AND (
          LOWER(TRIM(COALESCE(l.class_name, ''))) = LOWER(TRIM($3))
          OR LOWER(TRIM(COALESCE(l.grade, ''))) = LOWER(TRIM($3))
        )

      ORDER BY
        COALESCE(a.last_opened_at, l.updated_at, l.created_at) DESC,
        l.id DESC
      `,
      [
        studentReference,
        normalizedSubjects,
        studentClass,
      ]
    );

    const lessons = lessonsResult.rows.map((lesson) => {
      const completed = Boolean(lesson.is_completed);
      const opened = Boolean(lesson.first_opened_at);

      return {
        ...lesson,
        is_completed: completed,
        completed,
        is_started: opened,
        started: opened,
        resource_count: Number(lesson.resource_count || 0),
        slides_count: Number(lesson.slides_count || 0),
        open_count: Number(lesson.open_count || 0),
        progress_status: completed
          ? "completed"
          : opened
            ? "in_progress"
            : "not_started",
      };
    });

    /* SUMMARY STATS */

    const totalLessons = lessons.length;

    const lessonsCompleted = lessons.filter(
      (lesson) => lesson.is_completed
    ).length;

    const lessonsStarted = lessons.filter(
      (lesson) => lesson.is_started
    ).length;

    const overallProgress = totalLessons
      ? Math.round((lessonsCompleted / totalLessons) * 100)
      : 0;

    /* SUBJECT PROGRESS */

    const progressItems = subjects.map((subject) => {
      const subjectLessons = lessons.filter(
        (lesson) =>
          normalize(lesson.subject) === normalize(subject)
      );

      const completed = subjectLessons.filter(
        (lesson) => lesson.is_completed
      ).length;

      const started = subjectLessons.filter(
        (lesson) => lesson.is_started
      ).length;

      const total = subjectLessons.length;

      return {
        subject,
        totalLessons: total,
        lessonsStarted: started,
        lessonsCompleted: completed,
        progress: total
          ? Math.round((completed / total) * 100)
          : 0,
      };
    });

    /* CONTINUE LEARNING */

    const incompleteLessons = lessons.filter(
      (lesson) => !lesson.is_completed
    );

    const startedLessons = incompleteLessons
      .filter((lesson) => lesson.is_started)
      .sort(
        (a, b) =>
          new Date(b.last_opened_at || 0).getTime() -
          new Date(a.last_opened_at || 0).getTime()
      );

    const notStartedLessons = incompleteLessons
      .filter((lesson) => !lesson.is_started)
      .sort(
        (a, b) =>
          new Date(b.updated_at || b.created_at || 0).getTime() -
          new Date(a.updated_at || a.created_at || 0).getTime()
      );

    const continueLearning = [
      ...startedLessons,
      ...notStartedLessons,
    ].slice(0, 5);

    /* SAVED NEXT ACTIVITY */

    const preferenceResult = await pool.query(
      `
      SELECT
        p.next_activity_lesson_id,
        p.updated_at,
        l.title,
        l.subject,
        l.topic,
        l.class_name,
        l.grade,
        l.status
      FROM academy_student_overview_preferences p
      LEFT JOIN academy_lessons l
        ON l.id = p.next_activity_lesson_id
      WHERE p.student_reference = $1
      LIMIT 1
      `,
      [studentReference]
    );

    let nextActivity = null;

    if (preferenceResult.rows.length) {
      const saved = preferenceResult.rows[0];

      const accessibleSavedLesson = lessons.find(
        (lesson) =>
          Number(lesson.id) ===
          Number(saved.next_activity_lesson_id)
      );

      if (accessibleSavedLesson) {
        nextActivity = {
          lessonId: accessibleSavedLesson.id,
          title: accessibleSavedLesson.title,
          subject: accessibleSavedLesson.subject,
          topic: accessibleSavedLesson.topic || "",
          updatedAt: saved.updated_at,
          source: "saved",
        };
      }
    }

    if (!nextActivity && continueLearning.length) {
      const lesson = continueLearning[0];

      nextActivity = {
        lessonId: lesson.id,
        title: lesson.title,
        subject: lesson.subject,
        topic: lesson.topic || "",
        updatedAt: lesson.updated_at,
        source: "suggested",
      };
    }

    /* RECENT ACTIVITY */

    const activityResult = await pool.query(
      `
      SELECT
        e.id,
        e.event_type,
        e.event_data,
        e.created_at,
        l.id AS lesson_id,
        l.title AS lesson_title,
        l.subject,
        l.topic
      FROM academy_student_activity_events e
      LEFT JOIN academy_lessons l
        ON l.id = e.lesson_id
      WHERE e.student_reference = $1
      ORDER BY e.created_at DESC
      LIMIT 20
      `,
      [studentReference]
    );

    const completedActivityResult = await pool.query(
      `
      SELECT
        p.lesson_id,
        p.completed_at AS created_at,
        l.title AS lesson_title,
        l.subject,
        l.topic
      FROM academy_lesson_progress p
      INNER JOIN academy_lessons l
        ON l.id = p.lesson_id
      WHERE p.student_reference = $1
        AND COALESCE(p.is_completed, p.completed, FALSE) = TRUE
        AND p.completed_at IS NOT NULL
        AND LOWER(COALESCE(l.status, '')) = 'published'
      ORDER BY p.completed_at DESC
      LIMIT 20
      `,
      [studentReference]
    );

    const openedActivity = activityResult.rows.map((event) => ({
      id: `opened-${event.id}`,
      type: event.event_type,
      lessonId: event.lesson_id,
      lessonTitle:
        event.lesson_title ||
        event.event_data?.lessonTitle ||
        "Lesson",
      subject:
        event.subject ||
        event.event_data?.subject ||
        "",
      topic:
        event.topic ||
        event.event_data?.topic ||
        "",
      createdAt: event.created_at,
    }));

    const completedActivity =
      completedActivityResult.rows.map((event) => ({
        id: `completed-${event.lesson_id}-${new Date(
          event.created_at
        ).getTime()}`,
        type: "lesson_completed",
        lessonId: event.lesson_id,
        lessonTitle: event.lesson_title || "Lesson",
        subject: event.subject || "",
        topic: event.topic || "",
        createdAt: event.created_at,
      }));

    const recentActivity = [
      ...openedActivity,
      ...completedActivity,
    ]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      )
      .slice(0, 20);

    /* SEVEN-DAY ACTIVITY SUMMARY */

    const weeklyActivityResult = await pool.query(
      `
      SELECT
        TO_CHAR(
          DATE_TRUNC('day', created_at),
          'YYYY-MM-DD'
        ) AS activity_date,

        COUNT(*)::INTEGER AS activity_count,

        COUNT(*) FILTER (
          WHERE event_type = 'lesson_opened'
        )::INTEGER AS lessons_opened

      FROM academy_student_activity_events

      WHERE student_reference = $1
        AND created_at >= NOW() - INTERVAL '6 days'

      GROUP BY DATE_TRUNC('day', created_at)

      ORDER BY DATE_TRUNC('day', created_at) ASC
      `,
      [studentReference]
    );

    const weeklyActivityMap = new Map(
      weeklyActivityResult.rows.map((row) => [
        row.activity_date,
        row,
      ])
    );

    const weeklyActivity = [];

    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      const record = weeklyActivityMap.get(dateKey);

      weeklyActivity.push({
        date: dateKey,
        activityCount: Number(record?.activity_count || 0),
        lessonsOpened: Number(record?.lessons_opened || 0),
      });
    }

    /* RESPONSE */

    return res.json({
      success: true,
      enrollmentReady: true,

      student: {
        reference: studentReference,
        className: studentClass,
        schoolLevel,
      },

      stats: {
        subjects: subjects.length,
        totalLessons,
        lessonsStarted,
        lessonsCompleted,
        overallProgress,
      },

      subjects,
      lessons,
      continueLearning,
      progressItems,
      recentActivity,
      weeklyActivity,
      nextActivity,

      tasks: [],
      upcomingLessons: [],

      dataAvailability: {
        lessons: true,
        lessonActivity: true,
        assignments: false,
        lessonSchedule: false,
      },
    });
  } catch (error) {
    return sendError(
      res,
      error,
      "Unable to load your student overview."
    );
  }
});

/* =========================================================
   STUDENT: SAVE NEXT ACTIVITY
========================================================= */

router.put(
  "/student/overview/next-activity",
  async (req, res) => {
    try {
      await ensureTables();

      const studentContext = await getStudentContext(req);
      const lessonId = req.body?.lessonId;

      const lesson = await getAccessibleLesson(
        lessonId,
        studentContext
      );

      const result = await pool.query(
        `
        INSERT INTO academy_student_overview_preferences (
          student_reference,
          next_activity_lesson_id,
          updated_at
        )
        VALUES ($1, $2, NOW())
        ON CONFLICT (student_reference)
        DO UPDATE SET
          next_activity_lesson_id = EXCLUDED.next_activity_lesson_id,
          updated_at = NOW()
        RETURNING *
        `,
        [
          studentContext.studentReference,
          lesson.id,
        ]
      );

      return res.json({
        success: true,
        message: "Your next learning activity has been saved.",
        nextActivity: {
          lessonId: lesson.id,
          title: lesson.title,
          subject: lesson.subject,
          topic: lesson.topic || "",
          updatedAt: result.rows[0].updated_at,
        },
      });
    } catch (error) {
      return sendError(
        res,
        error,
        "Unable to save your next learning activity."
      );
    }
  }
);

/* =========================================================
   STUDENT: CLEAR NEXT ACTIVITY
========================================================= */

router.delete(
  "/student/overview/next-activity",
  async (req, res) => {
    try {
      await ensureTables();

      const studentContext = await getStudentContext(req);

      await pool.query(
        `
        DELETE FROM academy_student_overview_preferences
        WHERE student_reference = $1
        `,
        [studentContext.studentReference]
      );

      return res.json({
        success: true,
        message: "Your saved next activity has been cleared.",
      });
    } catch (error) {
      return sendError(
        res,
        error,
        "Unable to clear your saved next activity."
      );
    }
  }
);

export default router;
