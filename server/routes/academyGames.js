
import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../lib/db.js";
import multer from "multer";
import { createRequire } from "node:module";

import {
  resolveAuthenticatedStudent,
  normalizeSubject,
  subjectsMatch,
  classesMatch,
  getStudentSubjectsFromEnrollment,
} from "./academyEnrollmentRoutes.js";

const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const router = express.Router();

/* ============================================================
   CONFIGURATION
============================================================ */

const MAX_QUESTIONS = 500;
const MAX_QUESTION_LENGTH = 10000;

const clean = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const firstValue = (...values) => {
  for (const value of values) {
    const result = clean(value);
    if (result) return result;
  }
  return "";
};

const parseJson = (value, fallback = []) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const normalizeText = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/g, "");

const normalizeReference = (value) =>
  clean(value).toUpperCase();

/* ============================================================
   JWT HELPERS
============================================================ */

const getJwtSecret = () =>
  process.env.JWT_SECRET?.trim() ||
  process.env.ACADEMY_JWT_SECRET?.trim() ||
  process.env.AUTH_SECRET?.trim() ||
  "scholiqen-development-secret";

const getToken = (req) => {
  const authorization = req.headers.authorization;

  if (authorization?.startsWith("Bearer ")) {
    return clean(authorization.substring(7));
  }

  return firstValue(
    req.headers["x-academy-token"],
    req.headers["x-tutor-token"]
  );
};

/* ============================================================
   TUTOR AUTHENTICATION
============================================================ */

const authenticateTutor = (req, res, next) => {
  try {
    const token = getToken(req);

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Tutor authentication required.",
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());

    const userType = firstValue(
      decoded.userType,
      decoded.user_type
    ).toLowerCase();

    if (
      userType !== "tutor" &&
      userType !== "academy_tutor"
    ) {
      return res.status(403).json({
        success: false,
        message: "Tutor access required.",
      });
    }

    const reference = firstValue(
      decoded.tutorReference,
      decoded.tutor_reference,
      decoded.reference
    );

    if (!/^SQA-/i.test(reference)) {
      return res.status(403).json({
        success: false,
        message: "Invalid tutor reference.",
      });
    }

    req.tutor = {
      ...decoded,
      reference: normalizeReference(reference),
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired tutor authentication.",
    });
  }
};

/* ============================================================
   STUDENT AUTHENTICATION
============================================================ */

const authenticateStudent = async (req, res) => {
  try {
    const auth = await resolveAuthenticatedStudent(req);

    if (!auth?.student) {
      return {
        success: false,
        status: 401,
        message: "Student authentication required.",
      };
    }

    const subjects = getStudentSubjectsFromEnrollment(
      auth.student,
      auth.columns || []
    );

    return {
      success: true,
      auth,
      student: auth.student,
      studentClass: clean(auth.studentClass),
      subjects,
      studentReference: firstValue(
        auth.serialized?.studentReference,
        auth.student.student_reference,
        auth.student.studentReference,
        auth.student.reference
      ),
      studentId: firstValue(
        auth.serialized?.studentId,
        auth.student.student_id,
        auth.student.studentId,
        auth.student.id
      ),
      enrollmentId: firstValue(
        auth.serialized?.enrollmentId,
        auth.student.enrollment_id,
        auth.student.enrollmentId
      ),
      email: clean(
        auth.serialized?.email ||
        auth.student.email
      ).toLowerCase(),
    };
  } catch (error) {
    return {
      success: false,
      status: error.status || 401,
      message:
        error.message ||
        "Unable to authenticate student.",
    };
  }
};

/* ============================================================
   DATABASE TABLES
============================================================ */

let tablesReady = false;
let tablePromise = null;

const ensureGamesTables = async () => {
  if (tablesReady) return;

  if (tablePromise) {
    await tablePromise;
    return;
  }

  tablePromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS academy_game_question_sets (
        id TEXT PRIMARY KEY,
        tutor_reference TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        class_name TEXT NOT NULL,
        topic TEXT NOT NULL,
        description TEXT DEFAULT '',
        questions JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'draft',
        question_count INTEGER NOT NULL DEFAULT 0,
        published_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_games_tutor
      ON academy_game_question_sets(tutor_reference)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_games_class_subject_topic
      ON academy_game_question_sets(class_name, subject, topic)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_games_status
      ON academy_game_question_sets(status)
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS academy_game_attempts (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        student_id TEXT,
        enrollment_id TEXT,
        student_reference TEXT,
        student_email TEXT,
        student_name TEXT,
        score NUMERIC NOT NULL DEFAULT 0,
        total_marks NUMERIC NOT NULL DEFAULT 0,
        correct_count INTEGER NOT NULL DEFAULT 0,
        question_count INTEGER NOT NULL DEFAULT 0,
        answers JSONB NOT NULL DEFAULT '{}'::jsonb,
        submitted_at TIMESTAMP DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_game_attempts_game
      ON academy_game_attempts(game_id)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_game_attempts_student
      ON academy_game_attempts(student_reference)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS
      idx_academy_game_attempts_score
      ON academy_game_attempts(game_id, score DESC)
    `);

    tablesReady = true;
  })();

  try {
    await tablePromise;
  } finally {
    tablePromise = null;
  }
};

/* ============================================================
   QUESTION NORMALIZATION
============================================================ */

const normalizeQuestion = (question, index) => {
  const source =
    question && typeof question === "object"
      ? question
      : {};

  const options = Array.isArray(source.options)
    ? source.options.map((option, optionIndex) => {
        if (typeof option === "object" && option !== null) {
          return {
            id: firstValue(
              option.id,
              String.fromCharCode(65 + optionIndex)
            ),
            text: firstValue(
              option.text,
              option.label,
              option.value
            ),
          };
        }

        return {
          id: String.fromCharCode(65 + optionIndex),
          text: clean(option),
        };
      })
    : [
        source.optionA,
        source.optionB,
        source.optionC,
        source.optionD,
      ]
        .filter((value) => value !== undefined)
        .map((value, optionIndex) => ({
          id: String.fromCharCode(65 + optionIndex),
          text: clean(value),
        }));

  const correctAnswer = firstValue(
    source.correct_answer,
    source.correctAnswer,
    source.answer,
    source.correct_option,
    source.correctOption
  );

  const acceptedAnswers = Array.isArray(
    source.accepted_answers || source.acceptedAnswers
  )
    ? (
        source.accepted_answers ||
        source.acceptedAnswers
      ).map(clean).filter(Boolean)
    : [];

  return {
    id: firstValue(
      source.id,
      `question-${index + 1}`
    ),

    question: clean(
      source.question ||
      source.text ||
      source.question_text
    ).slice(0, MAX_QUESTION_LENGTH),

    type: firstValue(
      source.type,
      source.question_type,
      "multiple_choice"
    ),

    options,

    correct_answer: correctAnswer,

    accepted_answers: acceptedAnswers,

    matching_pairs: parseJson(
      source.matching_pairs ||
      source.matchingPairs,
      []
    ),

    image_url: clean(
      source.image_url ||
      source.imageUrl
    ),

    audio_url: clean(
      source.audio_url ||
      source.audioUrl
    ),

    explanation: clean(
      source.explanation ||
      source.reason
    ),

    difficulty: firstValue(
      source.difficulty,
      "medium"
    ),

    marks: Math.max(
      1,
      Number(source.marks) || 1
    ),
  };
};

const normalizeQuestions = (questions) => {
  if (!Array.isArray(questions)) {
    throw new Error("Questions must be an array.");
  }

  if (!questions.length) {
    throw new Error("Add at least one question.");
  }

  if (questions.length > MAX_QUESTIONS) {
    throw new Error(
      `Maximum ${MAX_QUESTIONS} questions allowed.`
    );
  }

  return questions.map((question, index) => {
    const normalized = normalizeQuestion(
      question,
      index
    );

    if (!normalized.question) {
      throw new Error(
        `Question ${index + 1} has no question text.`
      );
    }

    return normalized;
  });
};

/* ============================================================
   METADATA VALIDATION
============================================================ */

const validateMetadata = (body) => {
  const title = clean(body.title);
  const subject = normalizeSubject(body.subject);

  const className = firstValue(
    body.className,
    body.class_name,
    body.grade,
    body.class
  );

  const topic = clean(body.topic);

  if (!title) {
    throw new Error("Game title is required.");
  }

  if (!subject) {
    throw new Error("Subject is required.");
  }

  if (!className) {
    throw new Error("Class is required.");
  }

  if (!topic) {
    throw new Error("Topic is required.");
  }

  return {
    title,
    subject,
    className,
    topic,
    description: clean(body.description),
  };
};

/* ============================================================
   SERIALIZE TUTOR QUESTION SET
   Tutor is allowed to see correct answers.
============================================================ */

const sanitizeQuestionSet = (row) => {
  if (!row) return null;

  const questions = parseJson(row.questions, []);

  return {
    id: row.id,
    tutor_reference: row.tutor_reference,
    tutorReference: row.tutor_reference,

    title: row.title,
    subject: row.subject,
    class_name: row.class_name,
    className: row.class_name,
    grade: row.class_name,

    topic: row.topic,
    description: row.description,

    questions,

    status: row.status,
    question_count: Number(row.question_count || questions.length),

    published_at: row.published_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

/* ============================================================
   STUDENT-SAFE QUESTION SERIALIZER
   NEVER SEND CORRECT ANSWERS TO STUDENTS.
============================================================ */

const sanitizeStudentQuestion = (question, index) => {
  const source =
    question && typeof question === "object"
      ? question
      : {};

  return {
    id: firstValue(
      source.id,
      `question-${index + 1}`
    ),

    question: clean(source.question),

    type: firstValue(
      source.type,
      "multiple_choice"
    ),

    options: Array.isArray(source.options)
      ? source.options.map((option, optionIndex) => ({
          id: firstValue(
            option?.id,
            String.fromCharCode(65 + optionIndex)
          ),
          text: clean(
            option?.text ||
            option?.label ||
            option?.value
          ),
        }))
      : [],

    image_url: clean(source.image_url),
    audio_url: clean(source.audio_url),

    difficulty: clean(source.difficulty),

    marks: Math.max(
      1,
      Number(source.marks) || 1
    ),
  };
};

const sanitizeStudentGame = (row) => {
  const questions = parseJson(row.questions, []);

  return {
    id: row.id,

    title: row.title,
    subject: row.subject,

    class_name: row.class_name,
    className: row.class_name,
    grade: row.class_name,

    topic: row.topic,
    description: row.description,

    question_count: Number(
      row.question_count || questions.length
    ),

    questions: questions.map(
      sanitizeStudentQuestion
    ),

    status: row.status,
    published_at: row.published_at,
  };
};

/* ============================================================
   OWNERSHIP
============================================================ */

const findOwnedQuestionSet = async (
  id,
  tutorReference
) => {
  await ensureGamesTables();

  const result = await pool.query(
    `
    SELECT *
    FROM academy_game_question_sets
    WHERE id = $1
      AND UPPER(TRIM(tutor_reference)) =
          UPPER(TRIM($2))
    LIMIT 1
    `,
    [id, tutorReference]
  );

  return result.rows[0] || null;
};

/* ============================================================
   TUTOR: GET QUESTION SETS
============================================================ */

router.get(
  "/tutor/games/questions",
  authenticateTutor,
  async (req, res) => {
    try {
      await ensureGamesTables();

      const result = await pool.query(
        `
        SELECT *
        FROM academy_game_question_sets
        WHERE UPPER(TRIM(tutor_reference)) =
              UPPER(TRIM($1))
        ORDER BY updated_at DESC
        `,
        [req.tutor.reference]
      );

      return res.json({
        success: true,
        games: result.rows.map(sanitizeQuestionSet),
        questionSets: result.rows.map(sanitizeQuestionSet),
      });
    } catch (error) {
      console.error("GET TUTOR GAMES ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load your game questions.",
      });
    }
  }
);

/* ============================================================
   TUTOR: CREATE QUESTION SET
============================================================ */

router.post(
  "/tutor/games/questions",
  authenticateTutor,
  async (req, res) => {
    try {
      await ensureGamesTables();

      const metadata = validateMetadata(req.body);

      const questions = normalizeQuestions(
        req.body.questions
      );

      const requestedStatus = clean(
        req.body.status
      ).toLowerCase();

      const status =
        requestedStatus === "published"
          ? "published"
          : "draft";

      const id = crypto.randomUUID();

      const result = await pool.query(
        `
        INSERT INTO academy_game_question_sets (
          id,
          tutor_reference,
          title,
          subject,
          class_name,
          topic,
          description,
          questions,
          status,
          question_count,
          published_at,
          created_at,
          updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8::jsonb, $9, $10,
          CASE WHEN $9 = 'published'
            THEN NOW()
            ELSE NULL
          END,
          NOW(),
          NOW()
        )
        RETURNING *
        `,
        [
          id,
          req.tutor.reference,
          metadata.title,
          metadata.subject,
          metadata.className,
          metadata.topic,
          metadata.description,
          JSON.stringify(questions),
          status,
          questions.length,
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Game question set created successfully.",
        game: sanitizeQuestionSet(result.rows[0]),
        questionSet: sanitizeQuestionSet(result.rows[0]),
      });
    } catch (error) {
      console.error("CREATE GAME QUESTIONS ERROR:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to create game.",
      });
    }
  }
);

/* ============================================================
   TUTOR: UPDATE QUESTION SET
============================================================ */

router.put(
  "/tutor/games/questions/:id",
  authenticateTutor,
  async (req, res) => {
    try {
      await ensureGamesTables();

      const existing = await findOwnedQuestionSet(
        req.params.id,
        req.tutor.reference
      );

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Game question set not found.",
        });
      }

      const metadata = validateMetadata(req.body);

      const questions = normalizeQuestions(
        req.body.questions
      );

      const result = await pool.query(
        `
        UPDATE academy_game_question_sets
        SET
          title = $1,
          subject = $2,
          class_name = $3,
          topic = $4,
          description = $5,
          questions = $6::jsonb,
          question_count = $7,
          updated_at = NOW()
        WHERE id = $8
          AND UPPER(TRIM(tutor_reference)) =
              UPPER(TRIM($9))
        RETURNING *
        `,
        [
          metadata.title,
          metadata.subject,
          metadata.className,
          metadata.topic,
          metadata.description,
          JSON.stringify(questions),
          questions.length,
          req.params.id,
          req.tutor.reference,
        ]
      );

      return res.json({
        success: true,
        message: "Game question set updated successfully.",
        game: sanitizeQuestionSet(result.rows[0]),
        questionSet: sanitizeQuestionSet(result.rows[0]),
      });
    } catch (error) {
      console.error("UPDATE GAME QUESTIONS ERROR:", error);

      return res.status(400).json({
        success: false,
        message: error.message || "Unable to update game.",
      });
    }
  }
);

/* ============================================================
   TUTOR: PUBLISH
============================================================ */

router.patch(
  "/tutor/games/questions/:id/publish",
  authenticateTutor,
  async (req, res) => {
    try {
      await ensureGamesTables();

      const existing = await findOwnedQuestionSet(
        req.params.id,
        req.tutor.reference
      );

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Game question set not found.",
        });
      }

      const result = await pool.query(
        `
        UPDATE academy_game_question_sets
        SET
          status = 'published',
          published_at = COALESCE(published_at, NOW()),
          updated_at = NOW()
        WHERE id = $1
          AND UPPER(TRIM(tutor_reference)) =
              UPPER(TRIM($2))
        RETURNING *
        `,
        [req.params.id, req.tutor.reference]
      );

      return res.json({
        success: true,
        message: "Game published successfully.",
        game: sanitizeQuestionSet(result.rows[0]),
      });
    } catch (error) {
      console.error("PUBLISH GAME ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to publish game.",
      });
    }
  }
);

/* ============================================================
   TUTOR: UNPUBLISH
============================================================ */

router.patch(
  "/tutor/games/questions/:id/unpublish",
  authenticateTutor,
  async (req, res) => {
    try {
      await ensureGamesTables();

      const existing = await findOwnedQuestionSet(
        req.params.id,
        req.tutor.reference
      );

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Game question set not found.",
        });
      }

      const result = await pool.query(
        `
        UPDATE academy_game_question_sets
        SET
          status = 'draft',
          published_at = NULL,
          updated_at = NOW()
        WHERE id = $1
          AND UPPER(TRIM(tutor_reference)) =
              UPPER(TRIM($2))
        RETURNING *
        `,
        [req.params.id, req.tutor.reference]
      );

      return res.json({
        success: true,
        message: "Game unpublished successfully.",
        game: sanitizeQuestionSet(result.rows[0]),
      });
    } catch (error) {
      console.error("UNPUBLISH GAME ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to unpublish game.",
      });
    }
  }
);

/* ============================================================
   TUTOR: DELETE
============================================================ */

router.delete(
  "/tutor/games/questions/:id",
  authenticateTutor,
  async (req, res) => {
    try {
      await ensureGamesTables();

      const existing = await findOwnedQuestionSet(
        req.params.id,
        req.tutor.reference
      );

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Game question set not found.",
        });
      }

      await pool.query(
        `
        DELETE FROM academy_game_attempts
        WHERE game_id = $1
        `,
        [req.params.id]
      );

      await pool.query(
        `
        DELETE FROM academy_game_question_sets
        WHERE id = $1
          AND UPPER(TRIM(tutor_reference)) =
              UPPER(TRIM($2))
        `,
        [req.params.id, req.tutor.reference]
      );

      return res.json({
        success: true,
        message: "Game question set deleted successfully.",
      });
    } catch (error) {
      console.error("DELETE GAME ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete game.",
      });
    }
  }
);

/* ============================================================
   PDF UPLOAD
============================================================ */

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024,
  },
  fileFilter: (req, file, callback) => {
    const valid =
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf");

    if (!valid) {
      return callback(
        new Error("Only PDF files are allowed.")
      );
    }

    callback(null, true);
  },
});

/* ============================================================
   TUTOR: CONVERT PDF TO EDITABLE QUESTIONS
============================================================ */

router.post(
  "/tutor/games/questions/convert-pdf",
  authenticateTutor,
  pdfUpload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Upload a PDF file.",
        });
      }

      const apiKey = process.env.GROQ_API_KEY;

      if (!apiKey) {
        return res.status(503).json({
          success: false,
          message: "PDF question conversion is not configured.",
        });
      }

      const parsed = await pdfParse(req.file.buffer);

      const pdfText = clean(parsed.text).slice(
        0,
        90000
      );

      if (!pdfText) {
        return res.status(400).json({
          success: false,
          message: "No readable text was found in this PDF.",
        });
      }

      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model:
              process.env.GROQ_MODEL ||
              "llama-3.3-70b-versatile",

            temperature: 0.1,

            response_format: {
              type: "json_object",
            },

            messages: [
              {
                role: "system",
                content: `
Extract multiple-choice questions from the supplied educational PDF.

Return valid JSON:
{
  "questions": [
    {
      "question": "Question text",
      "type": "multiple_choice",
      "options": [
        {"id":"A","text":"Option A"},
        {"id":"B","text":"Option B"},
        {"id":"C","text":"Option C"},
        {"id":"D","text":"Option D"}
      ],
      "correct_answer": "A",
      "explanation": "",
      "marks": 1,
      "difficulty": "medium"
    }
  ]
}

Rules:
- Extract only questions actually present in the PDF.
- Do not invent questions or options.
- Preserve the original meaning.
- If the answer is not supplied, use an empty correct_answer.
- Do not guess missing answers.
- Maximum 100 questions.
`,
              },
              {
                role: "user",
                content: pdfText,
              },
            ],
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        console.error(
          "GROQ PDF CONVERSION ERROR:",
          result
        );

        return res.status(502).json({
          success: false,
          message: "AI could not convert this PDF.",
        });
      }

      const content = result.choices?.[0]?.message?.content;

      const parsedResult = JSON.parse(content || "{}");

      const questions = Array.isArray(
        parsedResult.questions
      )
        ? parsedResult.questions.slice(0, 100)
        : [];

      return res.json({
        success: true,
        message: "PDF converted. Review the questions before saving.",
        questions: questions.map((question, index) => ({
          ...normalizeQuestion(question, index),
          needs_review: !clean(
            question.correct_answer ||
            question.correctAnswer ||
            question.answer
          ),
        })),
        count: questions.length,
      });
    } catch (error) {
      console.error("PDF CONVERSION ERROR:", error);

      return res.status(500).json({
        success: false,
        message:
          error.message ||
          "Unable to convert PDF.",
      });
    }
  }
);

/* ============================================================
   STUDENT: LIST AVAILABLE PUBLISHED GAMES
============================================================ */

router.get(
  "/student/games/competitions",
  async (req, res) => {
    try {
      await ensureGamesTables();

      const studentAuth = await authenticateStudent(
        req,
        res
      );

      if (!studentAuth.success) {
        return res.status(studentAuth.status).json({
          success: false,
          message: studentAuth.message,
          games: [],
        });
      }

      const {
        studentClass,
        subjects,
      } = studentAuth;

      if (!studentClass) {
        return res.status(400).json({
          success: false,
          message: "Your registered class could not be identified.",
          games: [],
        });
      }

      if (!subjects.length) {
        return res.json({
          success: true,
          games: [],
          count: 0,
          message: "No registered subjects were found.",
        });
      }

      const requestedSubject = clean(
        req.query.subject
      );

      const requestedTopic = clean(
        req.query.topic
      );

      const result = await pool.query(
        `
        SELECT *
        FROM academy_game_question_sets
        WHERE status = 'published'
          AND LOWER(TRIM(class_name)) =
              LOWER(TRIM($1))
        ORDER BY published_at DESC NULLS LAST,
                 created_at DESC
        `,
        [studentClass]
      );

      const availableGames = result.rows.filter((game) => {
        const subjectAllowed = subjects.some(
          (subject) =>
            subjectsMatch(subject, game.subject)
        );

        if (!subjectAllowed) return false;

        if (
          requestedSubject &&
          !subjectsMatch(
            requestedSubject,
            game.subject
          )
        ) {
          return false;
        }

        if (
          requestedTopic &&
          normalizeText(requestedTopic) !==
            normalizeText(game.topic)
        ) {
          return false;
        }

        return true;
      });

      const games = availableGames.map((game) => ({
        id: game.id,
        title: game.title,
        subject: game.subject,

        class_name: game.class_name,
        className: game.class_name,
        grade: game.class_name,

        topic: game.topic,
        description: game.description,

        question_count: Number(
          game.question_count ||
          parseJson(game.questions, []).length
        ),

        status: game.status,
        published_at: game.published_at,
      }));

      return res.json({
        success: true,
        games,
        competitions: games,
        count: games.length,
        studentClass,
      });
    } catch (error) {
      console.error(
        "STUDENT GAME LIST ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load available games.",
        games: [],
      });
    }
  }
);

/* ============================================================
   STUDENT: GET ONE GAME
   Correct answers are stripped.
============================================================ */

router.get(
  "/student/games/:id",
  async (req, res) => {
    try {
      await ensureGamesTables();

      const studentAuth = await authenticateStudent(
        req,
        res
      );

      if (!studentAuth.success) {
        return res.status(studentAuth.status).json({
          success: false,
          message: studentAuth.message,
        });
      }

      const result = await pool.query(
        `
        SELECT *
        FROM academy_game_question_sets
        WHERE id = $1
          AND status = 'published'
        LIMIT 1
        `,
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Game not found or not available.",
        });
      }

      const game = result.rows[0];

      const subjectAllowed =
        studentAuth.subjects.some((subject) =>
          subjectsMatch(subject, game.subject)
        );

      const classAllowed = classesMatch(
        studentAuth.studentClass,
        game.class_name
      );

      if (!subjectAllowed || !classAllowed) {
        return res.status(403).json({
          success: false,
          message: "This game is not available for your class or subjects.",
        });
      }

      return res.json({
        success: true,
        game: sanitizeStudentGame(game),
      });
    } catch (error) {
      console.error("GET STUDENT GAME ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load this game.",
      });
    }
  }
);

/* ============================================================
   ANSWER CHECKING
============================================================ */

const answerMatches = (question, submittedAnswer) => {
  const correct = normalizeText(
    question.correct_answer
  );

  const submitted = normalizeText(
    submittedAnswer
  );

  if (!submitted) return false;

  const accepted = [
    question.correct_answer,
    ...(Array.isArray(question.accepted_answers)
      ? question.accepted_answers
      : []),
  ]
    .map(normalizeText)
    .filter(Boolean);

  if (accepted.includes(submitted)) {
    return true;
  }

  const matchingOption = Array.isArray(question.options)
    ? question.options.find((option) => {
        return (
          normalizeText(option.id) === submitted ||
          normalizeText(option.text) === submitted
        );
      })
    : null;

  if (!matchingOption) return false;

  const correctOption = Array.isArray(question.options)
    ? question.options.find((option) => {
        return (
          normalizeText(option.id) === correct ||
          normalizeText(option.text) === correct
        );
      })
    : null;

  return Boolean(
    correctOption &&
    normalizeText(matchingOption.id) ===
      normalizeText(correctOption.id)
  );
};

const getSubmittedAnswer = (answers, question, index) => {
  if (Array.isArray(answers)) {
    const item = answers.find((answer) => {
      return (
        clean(answer?.questionId) === clean(question.id) ||
        clean(answer?.question_id) === clean(question.id)
      );
    });

    if (item) {
      return firstValue(
        item.answer,
        item.value,
        item.selectedOption,
        item.selected_option
      );
    }

    return firstValue(
      answers[index]?.answer,
      answers[index]?.value,
      answers[index]?.selectedOption
    );
  }

  if (answers && typeof answers === "object") {
    const value = answers[question.id];

    if (typeof value === "object" && value !== null) {
      return firstValue(
        value.answer,
        value.value,
        value.selectedOption
      );
    }

    return clean(value);
  }

  return "";
};

/* ============================================================
   STUDENT: SUBMIT GAME
   Scoring is calculated on the server.
============================================================ */

router.post(
  "/student/games/:id/submit",
  async (req, res) => {
    try {
      await ensureGamesTables();

      const studentAuth = await authenticateStudent(
        req,
        res
      );

      if (!studentAuth.success) {
        return res.status(studentAuth.status).json({
          success: false,
          message: studentAuth.message,
        });
      }

      const result = await pool.query(
        `
        SELECT *
        FROM academy_game_question_sets
        WHERE id = $1
          AND status = 'published'
        LIMIT 1
        `,
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Game not found or unavailable.",
        });
      }

      const game = result.rows[0];

      const subjectAllowed =
        studentAuth.subjects.some((subject) =>
          subjectsMatch(subject, game.subject)
        );

      const classAllowed = classesMatch(
        studentAuth.studentClass,
        game.class_name
      );

      if (!subjectAllowed || !classAllowed) {
        return res.status(403).json({
          success: false,
          message: "You are not registered for this game.",
        });
      }

      const questions = parseJson(
        game.questions,
        []
      );

      if (!questions.length) {
        return res.status(400).json({
          success: false,
          message: "This game has no questions.",
        });
      }

      const answers = req.body.answers;

      if (
        !answers ||
        (
          !Array.isArray(answers) &&
          typeof answers !== "object"
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Submitted answers are required.",
        });
      }

      let correctCount = 0;
      let score = 0;
      let totalMarks = 0;

      const answerReview = [];

      questions.forEach((question, index) => {
        const submittedAnswer = getSubmittedAnswer(
          answers,
          question,
          index
        );

        const marks = Math.max(
          1,
          Number(question.marks) || 1
        );

        totalMarks += marks;

        const isCorrect = answerMatches(
          question,
          submittedAnswer
        );

        if (isCorrect) {
          correctCount += 1;
          score += marks;
        }

        answerReview.push({
          questionId: question.id,
          answer: submittedAnswer,
          correct: isCorrect,
          marksAwarded: isCorrect ? marks : 0,
        });
      });

      const percentage = totalMarks > 0
        ? Number(
            ((score / totalMarks) * 100).toFixed(2)
          )
        : 0;

      const attemptId = crypto.randomUUID();

      const studentName = firstValue(
        studentAuth.student.full_name,
        studentAuth.student.fullName,
        studentAuth.student.name,
        [
          studentAuth.student.first_name,
          studentAuth.student.last_name,
        ].filter(Boolean).join(" ")
      );

      await pool.query(
        `
        INSERT INTO academy_game_attempts (
          id,
          game_id,
          student_id,
          enrollment_id,
          student_reference,
          student_email,
          student_name,
          score,
          total_marks,
          correct_count,
          question_count,
          answers,
          submitted_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12::jsonb, NOW()
        )
        `,
        [
          attemptId,
          game.id,
          studentAuth.studentId || null,
          studentAuth.enrollmentId || null,
          studentAuth.studentReference || null,
          studentAuth.email || null,
          studentName || "Student",
          score,
          totalMarks,
          correctCount,
          questions.length,
          JSON.stringify(answerReview),
        ]
      );

      return res.json({
        success: true,
        message: "Game submitted successfully.",

        result: {
          attemptId,
          gameId: game.id,
          title: game.title,

          score,
          totalMarks,
          percentage,

          correctCount,
          incorrectCount:
            questions.length - correctCount,

          questionCount: questions.length,

          answers: answerReview,
        },
      });
    } catch (error) {
      console.error(
        "STUDENT GAME SUBMISSION ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to submit your game.",
      });
    }
  }
);

/* ============================================================
   STUDENT: GAME LEADERBOARD
============================================================ */

router.get(
  "/student/games/:id/leaderboard",
  async (req, res) => {
    try {
      await ensureGamesTables();

      const studentAuth = await authenticateStudent(
        req,
        res
      );

      if (!studentAuth.success) {
        return res.status(studentAuth.status).json({
          success: false,
          message: studentAuth.message,
        });
      }

      const gameResult = await pool.query(
        `
        SELECT id, title, subject, class_name, status
        FROM academy_game_question_sets
        WHERE id = $1
          AND status = 'published'
        LIMIT 1
        `,
        [req.params.id]
      );

      if (!gameResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Game not found.",
        });
      }

      const game = gameResult.rows[0];

      const subjectAllowed =
        studentAuth.subjects.some((subject) =>
          subjectsMatch(subject, game.subject)
        );

      const classAllowed = classesMatch(
        studentAuth.studentClass,
        game.class_name
      );

      if (!subjectAllowed || !classAllowed) {
        return res.status(403).json({
          success: false,
          message: "Leaderboard is not available for this student.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          student_reference,
          student_email,
          student_name,
          MAX(score) AS best_score,
          MAX(total_marks) AS total_marks,
          MAX(correct_count) AS correct_count,
          MAX(question_count) AS question_count,
          MIN(submitted_at) AS first_submission,
          MAX(submitted_at) AS latest_submission
        FROM academy_game_attempts
        WHERE game_id = $1
        GROUP BY
          student_reference,
          student_email,
          student_name
        ORDER BY
          MAX(score) DESC,
          MAX(correct_count) DESC,
          MIN(submitted_at) ASC
        LIMIT 100
        `,
        [game.id]
      );

      const leaderboard = result.rows.map(
        (row, index) => ({
          rank: index + 1,

          studentName: firstValue(
            row.student_name,
            "Student"
          ),

          score: Number(row.best_score || 0),

          totalMarks: Number(
            row.total_marks || 0
          ),

          correctCount: Number(
            row.correct_count || 0
          ),

          questionCount: Number(
            row.question_count || 0
          ),

          submittedAt: row.latest_submission,
        })
      );

      const myEntry = leaderboard.find(
        (entry) => {
          const myReference = normalizeReference(
            studentAuth.studentReference
          );

          const myEmail = clean(
            studentAuth.email
          ).toLowerCase();

          const row = result.rows[
            entry.rank - 1
          ];

          return (
            (
              myReference &&
              normalizeReference(
                row.student_reference
              ) === myReference
            ) ||
            (
              myEmail &&
              clean(row.student_email).toLowerCase() ===
                myEmail
            )
          );
        }
      ) || null;

      return res.json({
        success: true,

        game: {
          id: game.id,
          title: game.title,
          subject: game.subject,
          class_name: game.class_name,
        },

        leaderboard,
        count: leaderboard.length,
        myEntry,
      });
    } catch (error) {
      console.error(
        "GAME LEADERBOARD ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load leaderboard.",
        leaderboard: [],
      });
    }
  }
);

/* ============================================================
   STUDENT: GAME ATTEMPT HISTORY
============================================================ */

router.get(
  "/student/games/:id/my-attempts",
  async (req, res) => {
    try {
      await ensureGamesTables();

      const studentAuth = await authenticateStudent(
        req,
        res
      );

      if (!studentAuth.success) {
        return res.status(studentAuth.status).json({
          success: false,
          message: studentAuth.message,
        });
      }

      const gameResult = await pool.query(
        `
        SELECT id, subject, class_name
        FROM academy_game_question_sets
        WHERE id = $1
          AND status = 'published'
        LIMIT 1
        `,
        [req.params.id]
      );

      if (!gameResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Game not found.",
        });
      }

      const game = gameResult.rows[0];

      const allowed =
        classesMatch(
          studentAuth.studentClass,
          game.class_name
        ) &&
        studentAuth.subjects.some((subject) =>
          subjectsMatch(subject, game.subject)
        );

      if (!allowed) {
        return res.status(403).json({
          success: false,
          message: "This game is not available to you.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          id,
          score,
          total_marks,
          correct_count,
          question_count,
          submitted_at
        FROM academy_game_attempts
        WHERE game_id = $1
          AND (
            (
              $2 <> ''
              AND student_reference = $2
            )
            OR (
              $3 <> ''
              AND LOWER(student_email) = $3
            )
            OR (
              $4 <> ''
              AND student_id = $4
            )
            OR (
              $5 <> ''
              AND enrollment_id = $5
            )
          )
        ORDER BY submitted_at DESC
        `,
        [
          game.id,
          studentAuth.studentReference,
          studentAuth.email,
          studentAuth.studentId,
          studentAuth.enrollmentId,
        ]
      );

      return res.json({
        success: true,
        attempts: result.rows.map((row) => ({
          id: row.id,
          score: Number(row.score || 0),
          totalMarks: Number(row.total_marks || 0),
          correctCount: Number(row.correct_count || 0),
          questionCount: Number(row.question_count || 0),
          submittedAt: row.submitted_at,
        })),
        count: result.rows.length,
      });
    } catch (error) {
      console.error(
        "STUDENT GAME ATTEMPTS ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load game attempts.",
      });
    }
  }
);

/* ============================================================
   EXPORT
============================================================ */

export default router;
