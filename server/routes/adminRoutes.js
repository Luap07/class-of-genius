
import express from "express";
import jwt from "jsonwebtoken";
import pool from "../lib/db.js";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET;

// =========================================================
// ADMIN AUTH CHECK
// =========================================================

const requireAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    const cookieToken =
      req.cookies?.scholiqen_auth_token ||
      req.cookies?.token ||
      req.cookies?.access_token;

    const token = authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : cookieToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!JWT_SECRET) {
      console.error("JWT_SECRET is not configured.");

      return res.status(500).json({
        success: false,
        message: "Authentication configuration is missing.",
      });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    if (!decoded?.id) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const result = await pool.query(
      `
        SELECT id, username, email, role, created_at
        FROM users
        WHERE id = $1
        LIMIT 1
      `,
      [decoded.id]
    );

    if (!result.rows.length) {
      return res.status(401).json({
        success: false,
        message: "User account not found.",
      });
    }

    const user = result.rows[0];

    if (String(user.role).toLowerCase() !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Admin authentication error:", error);

    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }
};

// =========================================================
// GENERAL HELPERS
// =========================================================

const isValidUUID = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || "")
  );

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const firstValue = (...values) => {
  for (const value of values) {
    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      return value;
    }
  }

  return null;
};

const getJsonValue = (object, keys) => {
  if (!object || typeof object !== "object") return null;

  for (const key of keys) {
    const value = object[key];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== ""
    ) {
      return value;
    }
  }

  return null;
};

const tableExists = async (tableName) => {
  const result = await pool.query(
    `SELECT to_regclass($1) AS table_name`,
    [`public.${tableName}`]
  );

  return Boolean(result.rows[0]?.table_name);
};

const normalizeStatus = (status) => {
  const value = String(status || "unknown")
    .trim()
    .toLowerCase();

  if (["complete", "completed", "submitted"].includes(value)) {
    return "submitted";
  }

  if (["in progress", "in-progress", "started"].includes(value)) {
    return "in_progress";
  }

  return value;
};

const sortAttemptsByDate = (a, b) => {
  const dateA = new Date(
    a.submitted_at || a.started_at || a.created_at || 0
  ).getTime();

  const dateB = new Date(
    b.submitted_at || b.started_at || b.created_at || 0
  ).getTime();

  return dateB - dateA;
};

// =========================================================
// CBT QUESTION HELPERS
// =========================================================

const normalizeQuestionPayload = (body = {}) => {
  let options = body.options;

  if (typeof options === "string") {
    try {
      options = JSON.parse(options);
    } catch {
      options = [];
    }
  }

  if (!Array.isArray(options)) {
    options = [];
  }

  const optionA = body.optionA ?? options[0] ?? null;
  const optionB = body.optionB ?? options[1] ?? null;
  const optionC = body.optionC ?? options[2] ?? null;
  const optionD = body.optionD ?? options[3] ?? null;

  const passageOrder = Number(body.passage_order ?? 0);

  return {
    exam: String(body.exam || "").trim(),
    subject: String(body.subject || "").trim(),
    question: String(body.question || "").trim(),
    options,
    answer: String(body.answer || "").trim(),
    image: body.image ? String(body.image).trim() : null,
    reason: body.reason ? String(body.reason) : null,
    question_type: body.question_type
      ? String(body.question_type).trim()
      : "objective",
    passage_id: body.passage_id
      ? String(body.passage_id).trim()
      : null,
    passage_title: body.passage_title
      ? String(body.passage_title).trim()
      : null,
    passage: body.passage ? String(body.passage) : null,
    passage_order: Number.isFinite(passageOrder)
      ? passageOrder
      : 0,
    optionA: optionA == null ? null : String(optionA),
    optionB: optionB == null ? null : String(optionB),
    optionC: optionC == null ? null : String(optionC),
    optionD: optionD == null ? null : String(optionD),
    active:
      body.active === undefined
        ? true
        : body.active === true || body.active === "true",
  };
};

const validateQuestionPayload = (question) => {
  if (!question.exam) return "Exam is required.";
  if (!question.subject) return "Subject is required.";
  if (!question.question) return "Question text is required.";

  if (!Array.isArray(question.options) || question.options.length < 2) {
    return "At least two answer options are required.";
  }

  const validOptions = question.options.filter((option) => {
    if (option === null || option === undefined) return false;

    if (typeof option === "object") {
      return Boolean(
        String(
          option.text ?? option.value ?? option.content ?? ""
        ).trim()
      );
    }

    return Boolean(String(option).trim());
  });

  if (validOptions.length < 2) {
    return "At least two non-empty answer options are required.";
  }

  if (!question.answer) return "Correct answer is required.";

  return null;
};

// =========================================================
// SAFE COUNT HELPERS
// =========================================================

const getCount = async (table) => {
  const allowedTables = [
    "users",
    "courses",
    "virtual_labs",
    "cbt_questions",
    "novels",
  ];

  if (!allowedTables.includes(table)) return 0;

  try {
    const result = await pool.query(
      `SELECT COUNT(*)::int AS count FROM ${table}`
    );

    return Number(result.rows[0]?.count || 0);
  } catch (error) {
    console.error(`Error counting ${table}:`, error);
    return 0;
  }
};

const getCountSince = async (table, date) => {
  const allowedTables = [
    "users",
    "courses",
    "virtual_labs",
    "cbt_questions",
    "novels",
  ];

  if (!allowedTables.includes(table)) return 0;

  try {
    const result = await pool.query(
      `
        SELECT COUNT(*)::int AS count
        FROM ${table}
        WHERE created_at >= $1
      `,
      [date]
    );

    return Number(result.rows[0]?.count || 0);
  } catch (error) {
    console.error(`Error calculating growth for ${table}:`, error);
    return 0;
  }
};

// =========================================================
// GET CBT QUESTIONS
// GET /api/admin/cbt/questions
// =========================================================

router.get("/cbt/questions", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        exam,
        subject,
        question,
        options,
        answer,
        image,
        created_at,
        reason,
        question_type,
        passage_id,
        passage_title,
        passage,
        passage_order,
        "optionA",
        "optionB",
        "optionC",
        "optionD",
        active,
        source_question_id,
        generated_for,
        is_rephrased
      FROM cbt_questions
      ORDER BY created_at DESC NULLS LAST
    `);

    return res.json({
      success: true,
      questions: result.rows,
      count: result.rows.length,
    });
  } catch (error) {
    console.error("Fetch CBT questions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch CBT questions.",
      questions: [],
    });
  }
});

// =========================================================
// CREATE CBT QUESTION
// POST /api/admin/cbt/questions
// =========================================================

router.post("/cbt/questions", requireAdmin, async (req, res) => {
  try {
    const question = normalizeQuestionPayload(req.body);
    const validationError = validateQuestionPayload(question);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const result = await pool.query(
      `
        INSERT INTO cbt_questions (
          exam, subject, question, options, answer, image,
          reason, question_type, passage_id, passage_title,
          passage, passage_order, "optionA", "optionB",
          "optionC", "optionD", active
        )
        VALUES (
          $1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9,
          $10, $11, $12, $13, $14, $15, $16, $17
        )
        RETURNING *
      `,
      [
        question.exam,
        question.subject,
        question.question,
        JSON.stringify(question.options),
        question.answer,
        question.image,
        question.reason,
        question.question_type,
        question.passage_id,
        question.passage_title,
        question.passage,
        question.passage_order,
        question.optionA,
        question.optionB,
        question.optionC,
        question.optionD,
        question.active,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Question created successfully.",
      question: result.rows[0],
    });
  } catch (error) {
    console.error("Create CBT question error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create CBT question.",
    });
  }
});

// =========================================================
// UPDATE CBT QUESTION
// PATCH /api/admin/cbt/questions/:id
// =========================================================

router.patch("/cbt/questions/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const question = normalizeQuestionPayload(req.body);
    const validationError = validateQuestionPayload(question);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const result = await pool.query(
      `
        UPDATE cbt_questions
        SET
          exam = $1,
          subject = $2,
          question = $3,
          options = $4::jsonb,
          answer = $5,
          image = $6,
          reason = $7,
          question_type = $8,
          passage_id = $9,
          passage_title = $10,
          passage = $11,
          passage_order = $12,
          "optionA" = $13,
          "optionB" = $14,
          "optionC" = $15,
          "optionD" = $16,
          active = $17
        WHERE id = $18
        RETURNING *
      `,
      [
        question.exam,
        question.subject,
        question.question,
        JSON.stringify(question.options),
        question.answer,
        question.image,
        question.reason,
        question.question_type,
        question.passage_id,
        question.passage_title,
        question.passage,
        question.passage_order,
        question.optionA,
        question.optionB,
        question.optionC,
        question.optionD,
        question.active,
        id,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    return res.json({
      success: true,
      message: "Question updated successfully.",
      question: result.rows[0],
    });
  } catch (error) {
    console.error("Update CBT question error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update CBT question.",
    });
  }
});

// =========================================================
// UPDATE CBT QUESTION STATUS
// PATCH /api/admin/cbt/questions/:id/status
// =========================================================

router.patch(
  "/cbt/questions/:id/status",
  requireAdmin,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!isValidUUID(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid question ID.",
        });
      }

      const active =
        req.body?.active === true ||
        req.body?.active === "true";

      const result = await pool.query(
        `
          UPDATE cbt_questions
          SET active = $1
          WHERE id = $2
          RETURNING *
        `,
        [active, id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Question not found.",
        });
      }

      return res.json({
        success: true,
        message: active
          ? "Question activated successfully."
          : "Question deactivated successfully.",
        question: result.rows[0],
      });
    } catch (error) {
      console.error("Toggle CBT question status error:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update question status.",
      });
    }
  }
);

// =========================================================
// DELETE CBT QUESTION
// DELETE /api/admin/cbt/questions/:id
// =========================================================

router.delete("/cbt/questions/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidUUID(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM cbt_questions
        WHERE id = $1
        RETURNING id
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    return res.json({
      success: true,
      message: "Question deleted successfully.",
      id: result.rows[0].id,
    });
  } catch (error) {
    console.error("Delete CBT question error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete CBT question.",
    });
  }
});

// =========================================================
// GENERAL ADMIN DASHBOARD
// GET /api/admin/dashboard
// =========================================================

router.get("/dashboard", requireAdmin, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      usersCount,
      coursesCount,
      labsCount,
      questionsCount,
      novelsCount,
    ] = await Promise.all([
      getCount("users"),
      getCount("courses"),
      getCount("virtual_labs"),
      getCount("cbt_questions"),
      getCount("novels"),
    ]);

    const [
      usersGrowth,
      coursesGrowth,
      labsGrowth,
      questionsGrowth,
      novelsGrowth,
    ] = await Promise.all([
      getCountSince("users", thirtyDaysAgo),
      getCountSince("courses", thirtyDaysAgo),
      getCountSince("virtual_labs", thirtyDaysAgo),
      getCountSince("cbt_questions", thirtyDaysAgo),
      getCountSince("novels", thirtyDaysAgo),
    ]);

    const overallGrowth =
      usersGrowth +
      coursesGrowth +
      labsGrowth +
      questionsGrowth +
      novelsGrowth;

    let recentNovels = [];
    let recentCourses = [];
    let recentQuestions = [];

    try {
      const result = await pool.query(`
        SELECT id, title, created_at
        FROM novels
        ORDER BY created_at DESC
        LIMIT 3
      `);
      recentNovels = result.rows;
    } catch (error) {
      console.error("Recent novels error:", error);
    }

    try {
      const result = await pool.query(`
        SELECT id, title, created_at
        FROM courses
        ORDER BY created_at DESC
        LIMIT 3
      `);
      recentCourses = result.rows;
    } catch (error) {
      console.error("Recent courses error:", error);
    }

    try {
      const result = await pool.query(`
        SELECT id, created_at
        FROM cbt_questions
        ORDER BY created_at DESC
        LIMIT 3
      `);
      recentQuestions = result.rows;
    } catch (error) {
      console.error("Recent CBT questions error:", error);
    }

    return res.json({
      success: true,
      stats: {
        users: usersCount,
        courses: coursesCount,
        labs: labsCount,
        questions: questionsCount,
        novels: novelsCount,
      },
      growth: {
        users: usersGrowth,
        courses: coursesGrowth,
        labs: labsGrowth,
        questions: questionsGrowth,
        novels: novelsGrowth,
        overall: overallGrowth,
      },
      recent: {
        novels: recentNovels,
        courses: recentCourses,
        questions: recentQuestions,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load admin dashboard.",
    });
  }
});

// =========================================================
// CBT ADMIN DASHBOARD
// GET /api/admin/cbt/dashboard
// =========================================================

router.get("/cbt/dashboard", requireAdmin, async (req, res) => {
  try {
    const questionCountResult = await pool.query(`
      SELECT COUNT(*)::int AS count
      FROM cbt_questions
    `);

    const questionCount = Number(
      questionCountResult.rows[0]?.count || 0
    );

    const questionRowsResult = await pool.query(`
      SELECT
        COALESCE(NULLIF(TRIM(subject), ''), 'Unknown') AS subject,
        COALESCE(NULLIF(TRIM(exam), ''), 'Unspecified') AS exam,
        COUNT(*)::int AS "questionCount"
      FROM cbt_questions
      GROUP BY
        COALESCE(NULLIF(TRIM(subject), ''), 'Unknown'),
        COALESCE(NULLIF(TRIM(exam), ''), 'Unspecified')
      ORDER BY subject ASC, exam ASC
    `);

    const examCountResult = await pool.query(`
      SELECT COUNT(DISTINCT NULLIF(TRIM(exam), ''))::int AS count
      FROM cbt_questions
    `);

    let academyCbtAttemptsCount = 0;
    let schoolExamAttemptsCount = 0;

    try {
      if (await tableExists("academy_cbt_attempts")) {
        const attemptsResult = await pool.query(`
          SELECT COUNT(*)::int AS count
          FROM academy_cbt_attempts
        `);

        academyCbtAttemptsCount = Number(
          attemptsResult.rows[0]?.count || 0
        );
      }
    } catch (error) {
      console.error("Academy CBT attempts count error:", error);
    }

    try {
      if (await tableExists("school_exam_attempts")) {
        const attemptsResult = await pool.query(`
          SELECT COUNT(*)::int AS count
          FROM school_exam_attempts
        `);

        schoolExamAttemptsCount = Number(
          attemptsResult.rows[0]?.count || 0
        );
      }
    } catch (error) {
      console.error("School exam attempts count error:", error);
    }

    const attemptsCount =
      academyCbtAttemptsCount + schoolExamAttemptsCount;

    return res.json({
      success: true,
      questionRows: questionRowsResult.rows,
      questionCount,
      examCount: Number(examCountResult.rows[0]?.count || 0),
      attemptsCount,
      academyCbtAttemptsCount,
      schoolExamAttemptsCount,
    });
  } catch (error) {
    console.error("CBT admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load CBT dashboard.",
      questionRows: [],
      questionCount: 0,
      examCount: 0,
      attemptsCount: 0,
      academyCbtAttemptsCount: 0,
      schoolExamAttemptsCount: 0,
    });
  }
});

// =========================================================
// DELETE CBT SUBJECT
// DELETE /api/admin/cbt/subjects
// =========================================================

router.delete("/cbt/subjects", requireAdmin, async (req, res) => {
  try {
    const subject = String(req.body?.subject || "").trim();

    const suppliedSubjects = Array.isArray(req.body?.rawSubjects)
      ? req.body.rawSubjects
      : [];

    const rawSubjects = [
      ...new Set(
        suppliedSubjects
          .map((value) => String(value || "").trim())
          .filter(Boolean)
      ),
    ];

    if (!rawSubjects.length && subject) {
      rawSubjects.push(subject);
    }

    if (!subject || !rawSubjects.length) {
      return res.status(400).json({
        success: false,
        message: "A valid CBT subject is required.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM cbt_questions
        WHERE subject = ANY($1::text[])
        RETURNING id
      `,
      [rawSubjects]
    );

    const deletedCount = result.rowCount || 0;

    return res.json({
      success: true,
      message: deletedCount
        ? `${deletedCount} question(s) deleted successfully.`
        : "No questions were found for this subject.",
      subject,
      deletedCount,
    });
  } catch (error) {
    console.error("CBT subject deletion error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete CBT subject.",
    });
  }
});

// =========================================================
// CHALLENGE RESULTS NORMALIZER
// =========================================================

const normalizeChallengeAttempt = (row) => ({
  ...row,

  attempt_id: row.attempt_id,
  id: row.attempt_id,

  assessment_id: row.assessment_id,
  assessment_type: "challenge",

  assessment_title:
    row.assessment_title || "Untitled Challenge",

  student_name:
    row.student_name || "Unknown Student",

  student_reference:
    row.student_reference || "",

  student_email:
    row.student_email || "",

  enrollment_id:
    row.enrollment_id || "",

  class_name:
    row.class_name || "",

  subject:
    row.subject || "",

  score: toNumber(row.score),
  total_marks: toNumber(row.total_marks),
  obtained_marks: toNumber(row.obtained_marks),
  total_questions: toNumber(row.total_questions),
  answered_questions: toNumber(row.answered_questions),
  correct_answers: toNumber(row.correct_answers),
  incorrect_answers: toNumber(row.incorrect_answers),
  unanswered: toNumber(row.unanswered),

  status: normalizeStatus(row.status),
});

// =========================================================
// CBT RESULTS NORMALIZER
// =========================================================

const normalizeCBTAttempt = (raw) => {
  const id = firstValue(
    getJsonValue(raw, ["id", "attempt_id", "attemptId"])
  );

  const examId = firstValue(
    getJsonValue(raw, [
      "exam_id",
      "examId",
      "assessment_id",
      "test_id",
    ])
  );

  const title = firstValue(
    getJsonValue(raw, [
      "assessment_title",
      "exam_title",
      "exam_name",
      "exam",
      "title",
      "name",
    ]),
    examId ? `CBT Examination ${examId}` : "CBT Examination"
  );

  const subjects = getJsonValue(raw, [
    "subjects",
    "subject_list",
  ]);

  const subject = firstValue(
    getJsonValue(raw, ["subject", "subject_name"]),
    Array.isArray(subjects) ? subjects.join(", ") : subjects,
    ""
  );

  const studentName = firstValue(
    getJsonValue(raw, [
      "student_name",
      "studentName",
      "full_name",
      "fullName",
      "name",
      "candidate_name",
    ]),
    [
      getJsonValue(raw, ["first_name", "firstName"]),
      getJsonValue(raw, ["middle_name", "middleName"]),
      getJsonValue(raw, ["last_name", "lastName"]),
    ]
      .filter(Boolean)
      .join(" "),
    "Unknown Student"
  );

  const studentReference = firstValue(
    getJsonValue(raw, [
      "student_reference",
      "studentReference",
      "student_ref",
      "reference",
      "reference_number",
      "admission_number",
      "enrollment_id",
      "enrollmentId",
    ]),
    ""
  );

  const correct = toNumber(
    getJsonValue(raw, ["correct_answers", "correctAnswers"])
  );

  const incorrect = toNumber(
    getJsonValue(raw, ["incorrect_answers", "incorrectAnswers"])
  );

  const totalQuestions = toNumber(
    getJsonValue(raw, ["total_questions", "totalQuestions"])
  );

  const unanswered = toNumber(
    getJsonValue(raw, ["unanswered", "unanswered_questions"])
  );

  const answered = firstValue(
    getJsonValue(raw, ["answered_questions", "answeredQuestions"]),
    correct + incorrect
  );

  return {
    attempt_id: id,
    id,

    assessment_id: examId,
    assessment_type: "cbt",

    assessment_title: String(title),

    student_id: firstValue(
      getJsonValue(raw, ["student_id", "studentId"]),
      ""
    ),

    student_name: String(studentName),
    student_reference: String(studentReference),

    student_email: String(
      firstValue(
        getJsonValue(raw, [
          "student_email",
          "studentEmail",
          "email",
        ]),
        ""
      )
    ),

    enrollment_id: String(
      firstValue(
        getJsonValue(raw, ["enrollment_id", "enrollmentId"]),
        ""
      )
    ),

    class_name: String(
      firstValue(
        getJsonValue(raw, [
          "class_name",
          "student_class",
          "grade",
          "school_level",
          "class",
        ]),
        ""
      )
    ),

    subject: String(subject),

    subjects: Array.isArray(subjects) ? subjects : [],

    total_questions: totalQuestions,
    answered_questions: toNumber(answered),
    correct_answers: correct,
    incorrect_answers: incorrect,
    unanswered,

    total_marks: toNumber(
      getJsonValue(raw, ["total_marks", "totalMarks"])
    ),

    obtained_marks: toNumber(
      getJsonValue(raw, [
        "obtained_marks",
        "obtainedMarks",
        "marks_obtained",
      ])
    ),

    score: toNumber(
      getJsonValue(raw, [
        "score",
        "percentage",
        "score_percentage",
        "result",
      ])
    ),

    duration_seconds: toNumber(
      getJsonValue(raw, [
        "duration_seconds",
        "durationSeconds",
        "time_taken_seconds",
      ])
    ),

    status: normalizeStatus(
      getJsonValue(raw, ["status", "attempt_status"])
    ),

    started_at: firstValue(
      getJsonValue(raw, ["started_at", "startedAt"]),
      null
    ),

    submitted_at: firstValue(
      getJsonValue(raw, ["submitted_at", "submittedAt"]),
      null
    ),

    created_at: firstValue(
      getJsonValue(raw, ["created_at", "createdAt"]),
      null
    ),
  };
};

// =========================================================
// SCHOOL CBT RESULTS NORMALIZER
// =========================================================

const normalizeSchoolCBTAttempt = (
  attemptData,
  examData = {},
  enrollmentData = {},
  userData = {}
) => {
  const examId = attemptData.exam_id;

  const examTitle = firstValue(
    getJsonValue(examData, [
      "title",
      "exam_title",
      "name",
      "exam_name",
    ]),
    `School Examination ${examId}`
  );

  const examClass = firstValue(
    getJsonValue(examData, [
      "class_name",
      "student_class",
      "grade",
      "class",
    ]),
    ""
  );

  const studentReference = firstValue(
    attemptData.enrollment_id,
    attemptData.student_reference,
    enrollmentData.enrollment_id,
    userData.student_enrollment_id,
    ""
  );

  const studentName = firstValue(
    attemptData.student_name,
    [
      enrollmentData.first_name,
      enrollmentData.middle_name,
      enrollmentData.last_name,
    ]
      .filter(Boolean)
      .join(" "),
    [
      userData.first_name,
      userData.last_name,
    ]
      .filter(Boolean)
      .join(" "),
    "Unknown Student"
  );

  const studentEmail = firstValue(
    attemptData.student_email,
    enrollmentData.email,
    userData.email,
    ""
  );

  const normalized = normalizeCBTAttempt({
    ...attemptData,

    assessment_title: examTitle,
    exam_title: examTitle,

    student_name: studentName,
    student_email: studentEmail,
    student_reference: studentReference,

    class_name: firstValue(
      attemptData.student_class,
      examClass,
      enrollmentData.grade,
      enrollmentData.school_level,
      ""
    ),

    student_class: firstValue(
      attemptData.student_class,
      examClass,
      enrollmentData.grade,
      enrollmentData.school_level,
      ""
    ),

    subject: attemptData.subject || "",

    assessment_id: examId,
    exam_id: examId,
  });

  return {
    ...normalized,

    assessment_type: "cbt",
    cbt_source: "school_exam_attempts",

    attempt_id: attemptData.id,
    id: attemptData.id,

    assessment_id: examId,
    exam_id: examId,

    student_id: attemptData.student_id || "",

    enrollment_id: firstValue(
      attemptData.enrollment_id,
      enrollmentData.enrollment_id,
      userData.student_enrollment_id,
      ""
    ),

    student_reference: String(studentReference),

    student_name: String(studentName),
    student_email: String(studentEmail),

    class_name: firstValue(
      attemptData.student_class,
      examClass,
      enrollmentData.grade,
      enrollmentData.school_level,
      ""
    ),

    subject: attemptData.subject || "",

    total_questions: toNumber(attemptData.total_questions),
    correct_answers: toNumber(attemptData.correct_answers),
    incorrect_answers: toNumber(attemptData.incorrect_answers),
    unanswered: toNumber(attemptData.unanswered),

    answered_questions:
      toNumber(attemptData.correct_answers) +
      toNumber(attemptData.incorrect_answers),

    total_marks: toNumber(attemptData.total_marks),
    obtained_marks: toNumber(attemptData.obtained_marks),
    score: toNumber(attemptData.score),

    duration_seconds: toNumber(attemptData.duration_seconds),

    status: normalizeStatus(attemptData.status),

    started_at: attemptData.started_at || null,
    submitted_at: attemptData.submitted_at || null,
    created_at: attemptData.created_at || null,
    updated_at: attemptData.updated_at || null,
    expires_at: attemptData.expires_at || null,
  };
};

// =========================================================
// ADMIN LEARNING RESULTS
// GET /api/admin/learning-results
// =========================================================

router.get("/learning-results", requireAdmin, async (req, res) => {
  try {
    const [
      challengeAttemptsExists,
      challengesExists,
      cbtAttemptsExists,
      schoolExamAttemptsExists,
      schoolExamsExists,
      enrollmentsExists,
      academyUsersExists,
    ] = await Promise.all([
      tableExists("academy_challenge_attempts"),
      tableExists("academy_challenges"),
      tableExists("academy_cbt_attempts"),
      tableExists("school_exam_attempts"),
      tableExists("school_exams"),
      tableExists("academy_student_enrollments"),
      tableExists("academy_users"),
    ]);

    let challenges = [];
    let academyCbt = [];
    let schoolCbt = [];

    // -----------------------------------------------------
    // CHALLENGE ATTEMPTS
    // -----------------------------------------------------

    if (challengeAttemptsExists) {
      const challengeJoin = challengesExists
        ? `
            LEFT JOIN academy_challenges c
              ON c.id = a.challenge_id
          `
        : `
            LEFT JOIN (
              SELECT
                NULL::uuid AS id,
                NULL::text AS title,
                NULL::text AS class_name,
                NULL::text AS subject
            ) c ON FALSE
          `;

      const enrollmentJoin = enrollmentsExists
        ? `
            LEFT JOIN academy_student_enrollments en
              ON en.enrollment_id::text = a.enrollment_id::text
          `
        : `
            LEFT JOIN (
              SELECT NULL::text AS enrollment_id
            ) en ON FALSE
          `;

      const userJoin = academyUsersExists
        ? `
            LEFT JOIN academy_users u
              ON u.id::text = a.student_id::text
          `
        : `
            LEFT JOIN (
              SELECT NULL::text AS id
            ) u ON FALSE
          `;

      const result = await pool.query(`
        SELECT
          a.id AS attempt_id,
          a.challenge_id AS assessment_id,
          'challenge' AS assessment_type,

          COALESCE(
            NULLIF(TRIM(c.title), ''),
            'Untitled Challenge'
          ) AS assessment_title,

          COALESCE(
            NULLIF(TRIM(a.student_name), ''),
            NULLIF(TRIM(to_jsonb(u)->>'full_name'), ''),
            NULLIF(TRIM(to_jsonb(u)->>'fullName'), ''),
            NULLIF(TRIM(to_jsonb(u)->>'name'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'full_name'), ''),
            NULLIF(
              TRIM(
                CONCAT_WS(
                  ' ',
                  to_jsonb(en)->>'first_name',
                  to_jsonb(en)->>'last_name'
                )
              ),
              ''
            ),
            'Unknown Student'
          ) AS student_name,

          COALESCE(
            NULLIF(TRIM(to_jsonb(en)->>'enrollment_id'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'student_reference'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'studentReference'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'student_ref'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'reference'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'reference_number'), ''),
            NULLIF(TRIM(to_jsonb(en)->>'admission_number'), ''),
            NULLIF(TRIM(to_jsonb(u)->>'student_enrollment_id'), ''),
            NULLIF(TRIM(to_jsonb(u)->>'student_reference'), ''),
            NULLIF(TRIM(to_jsonb(u)->>'studentReference'), ''),
            NULLIF(TRIM(to_jsonb(u)->>'reference'), ''),
            ''
          ) AS student_reference,

          a.student_id,
          a.enrollment_id,
          a.student_email,

          COALESCE(
            NULLIF(TRIM(a.student_class), ''),
            c.class_name,
            ''
          ) AS class_name,

          COALESCE(a.subject, c.subject, '') AS subject,

          a.total_questions,
          a.answered_questions,
          a.correct_answers,
          a.incorrect_answers,
          a.unanswered,

          a.total_marks,
          a.obtained_marks,
          a.score,

          a.status,
          a.started_at,
          a.submitted_at,
          a.created_at,
          a.expires_at

        FROM academy_challenge_attempts a

        ${challengeJoin}
        ${enrollmentJoin}
        ${userJoin}

        ORDER BY
          a.submitted_at DESC NULLS LAST,
          a.created_at DESC NULLS LAST

        LIMIT 2000
      `);

      challenges = result.rows.map(normalizeChallengeAttempt);
    }

    // -----------------------------------------------------
    // ACADEMY CBT ATTEMPTS
    // -----------------------------------------------------

    if (cbtAttemptsExists) {
      const result = await pool.query(`
        SELECT to_jsonb(a) AS attempt_data
        FROM academy_cbt_attempts a
        ORDER BY
          (to_jsonb(a)->>'submitted_at') DESC NULLS LAST,
          (to_jsonb(a)->>'created_at') DESC NULLS LAST
        LIMIT 2000
      `);

      academyCbt = result.rows
        .map((row) =>
          normalizeCBTAttempt(row.attempt_data || {})
        )
        .map((attempt) => ({
          ...attempt,
          cbt_source: "academy_cbt_attempts",
        }))
        .sort(sortAttemptsByDate);
    }

    // -----------------------------------------------------
    // SCHOOL EXAMINATION CBT ATTEMPTS
    // -----------------------------------------------------

    if (schoolExamAttemptsExists) {
      const examJoin = schoolExamsExists
        ? `
            LEFT JOIN school_exams e
              ON e.id = a.exam_id
          `
        : `
            LEFT JOIN (
              SELECT
                NULL::bigint AS id,
                NULL::jsonb AS exam_data
            ) e ON FALSE
          `;

      const userJoin = academyUsersExists
        ? `
            LEFT JOIN academy_users u
              ON u.id::text = a.student_id::text
          `
        : `
            LEFT JOIN (
              SELECT
                NULL::text AS id,
                NULL::jsonb AS user_data
            ) u ON FALSE
          `;

      const enrollmentJoin = enrollmentsExists
        ? `
            LEFT JOIN academy_student_enrollments en
              ON en.enrollment_id::text = a.enrollment_id::text
              OR en.enrollment_id::text = u.student_enrollment_id::text
          `
        : `
            LEFT JOIN (
              SELECT
                NULL::text AS enrollment_id,
                NULL::jsonb AS enrollment_data
            ) en ON FALSE
          `;

      const result = await pool.query(`
        SELECT
          to_jsonb(a) AS attempt_data,
          to_jsonb(e) AS exam_data,
          to_jsonb(en) AS enrollment_data,
          to_jsonb(u) AS user_data

        FROM school_exam_attempts a

        ${examJoin}
        ${userJoin}
        ${enrollmentJoin}

        ORDER BY
          a.submitted_at DESC NULLS LAST,
          a.created_at DESC NULLS LAST

        LIMIT 5000
      `);

      schoolCbt = result.rows.map((row) =>
        normalizeSchoolCBTAttempt(
          row.attempt_data || {},
          row.exam_data || {},
          row.enrollment_data || {},
          row.user_data || {}
        )
      );

      schoolCbt.sort(sortAttemptsByDate);
    }

    // -----------------------------------------------------
    // COMBINE ACADEMY CBT + SCHOOL CBT
    // -----------------------------------------------------

    const cbt = [...academyCbt, ...schoolCbt].sort(
      sortAttemptsByDate
    );

    // -----------------------------------------------------
    // COMBINE ALL LEARNING RESULTS
    // -----------------------------------------------------

    const allAttempts = [...challenges, ...cbt];

    const completed = allAttempts.filter((item) =>
      ["submitted", "completed", "expired"].includes(
        String(item.status || "").toLowerCase()
      )
    );

    const inProgress = allAttempts.filter(
      (item) =>
        String(item.status || "").toLowerCase() === "in_progress"
    );

    const averageScore = completed.length
      ? Number(
          (
            completed.reduce(
              (total, item) => total + toNumber(item.score),
              0
            ) / completed.length
          ).toFixed(2)
        )
      : 0;

    // -----------------------------------------------------
    // RESPONSE
    // -----------------------------------------------------

    return res.json({
      success: true,

      summary: {
        challengeAttempts: challenges.length,
        cbtAttempts: cbt.length,

        academyCbtAttempts: academyCbt.length,
        schoolCbtAttempts: schoolCbt.length,

        totalAttempts: allAttempts.length,
        completedAttempts: completed.length,
        inProgressAttempts: inProgress.length,
        averageScore,

        total_attempts: allAttempts.length,
        total_cbt_attempts: cbt.length,
        total_challenge_attempts: challenges.length,
        submitted_attempts: completed.length,
        in_progress_attempts: inProgress.length,
        average_score: averageScore,
      },

      challenges,
      cbt,
      schoolCbt,
      academyCbt,
    });
  } catch (error) {
    console.error("Admin learning results database error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load Challenge and CBT results.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,

      summary: {
        challengeAttempts: 0,
        cbtAttempts: 0,
        academyCbtAttempts: 0,
        schoolCbtAttempts: 0,
        totalAttempts: 0,
        completedAttempts: 0,
        inProgressAttempts: 0,
        averageScore: 0,

        total_attempts: 0,
        total_cbt_attempts: 0,
        total_challenge_attempts: 0,
        submitted_attempts: 0,
        in_progress_attempts: 0,
        average_score: 0,
      },

      challenges: [],
      cbt: [],
      schoolCbt: [],
      academyCbt: [],
    });
  }
});

// =========================================================
// EXPORTS
// =========================================================

export { requireAdmin };
export default router;
