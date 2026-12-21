import express from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../lib/db.js";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = express.Router();

/* =========================================================
   CONFIGURATION
========================================================= */

const MAX_QUESTIONS = 200;
const MAX_DURATION_MINUTES = 600;
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

const normalize = (value) =>
  clean(value)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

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

const parseObject = (value) => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);

      return parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }

  return {};
};

const getJwtSecret = () =>
  clean(
    process.env.JWT_SECRET ||
    process.env.ACADEMY_JWT_SECRET ||
    process.env.AUTH_SECRET
  );

const getToken = (req) => {
  const authorization = clean(req.headers.authorization);

  if (authorization.toLowerCase().startsWith("bearer ")) {
    return authorization.slice(7).trim();
  }

  return clean(
    req.headers["x-academy-token"] ||
    req.headers["x-student-token"]
  );
};

const asyncHandler = (handler) =>
  async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };

const validDifficulty = (value) => {
  const difficulty = clean(value).toLowerCase();

  return ["easy", "medium", "hard"].includes(difficulty)
    ? difficulty
    : "medium";
};

const validQuestionType = (value) => {
  const type = clean(value).toLowerCase().replace(/[\s-]+/g, "_");

  const allowed = [
    "multiple_choice",
    "objective",
    "true_false",
    "fill_blank",
    "matching",
    "short_answer",
    "essay",
  ];

  return allowed.includes(type) ? type : "";
};

const normalizeAcceptedAnswers = (question) => {
  const accepted = [
    ...parseArray(question.accepted_answers),
    ...parseArray(question.acceptedAnswers),
  ];

  const correct = clean(
    question.correct_answer ||
    question.correctAnswer ||
    question.answer
  );

  if (correct) accepted.push(correct);

  return [
    ...new Set(
      accepted.map(normalize).filter(Boolean)
    ),
  ];
};

/* =========================================================
   IMAGE UPLOAD CONFIGURATION
========================================================= */

const challengeUploadDirectory = path.join(
  process.cwd(),
  "uploads",
  "challenges"
);

if (!fs.existsSync(challengeUploadDirectory)) {
  fs.mkdirSync(challengeUploadDirectory, {
    recursive: true,
  });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, challengeUploadDirectory);
  },

  filename: (req, file, cb) => {
    const uniqueSuffix =
      Date.now() +
      "-" +
      crypto.randomBytes(6).toString("hex");

    const extension = path.extname(file.originalname).toLowerCase();

    cb(
      null,
      "challenge-image-" + uniqueSuffix + extension
    );
  },
});

const imageFileFilter = (req, file, cb) => {
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  if (!allowedTypes.includes(file.mimetype)) {
    return cb(
      new Error(
        "Only JPG, PNG, WEBP and GIF images are allowed."
      )
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE,
  },
});

/* =========================================================
   DATABASE INITIALIZATION
========================================================= */

let initializationPromise = null;

const initializeChallengeDatabase = async () => {
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS academy_challenges (
        id UUID PRIMARY KEY,
        tutor_reference TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        instructions TEXT DEFAULT '',
        subject TEXT NOT NULL,
        class_name TEXT NOT NULL,
        topic TEXT DEFAULT '',
        difficulty TEXT NOT NULL DEFAULT 'medium',
        duration_minutes INTEGER NOT NULL DEFAULT 30,
        total_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
        questions JSONB NOT NULL DEFAULT '[]'::jsonb,
        shuffle_questions BOOLEAN NOT NULL DEFAULT FALSE,
        shuffle_options BOOLEAN NOT NULL DEFAULT FALSE,
        show_explanations BOOLEAN NOT NULL DEFAULT TRUE,
        allow_retake BOOLEAN NOT NULL DEFAULT FALSE,
        status TEXT NOT NULL DEFAULT 'draft'
          CHECK (status IN ('draft', 'published', 'archived')),
        published_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS academy_challenge_attempts (
        id UUID PRIMARY KEY,
        challenge_id UUID NOT NULL
          REFERENCES academy_challenges(id) ON DELETE CASCADE,
        student_id TEXT NOT NULL,
        enrollment_id TEXT NOT NULL,
        student_name TEXT DEFAULT '',
        student_email TEXT DEFAULT '',
        student_class TEXT DEFAULT '',
        subject TEXT NOT NULL,
        answers JSONB NOT NULL DEFAULT '{}'::jsonb,
        question_order JSONB NOT NULL DEFAULT '[]'::jsonb,
        started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NOT NULL,
        submitted_at TIMESTAMPTZ,
        total_questions INTEGER NOT NULL DEFAULT 0,
        answered_questions INTEGER NOT NULL DEFAULT 0,
        correct_answers INTEGER NOT NULL DEFAULT 0,
        incorrect_answers INTEGER NOT NULL DEFAULT 0,
        unanswered INTEGER NOT NULL DEFAULT 0,
        total_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
        obtained_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
        score NUMERIC(6,2) NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'in_progress'
          CHECK (status IN ('in_progress', 'submitted', 'expired')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_academy_challenges_tutor
      ON academy_challenges(tutor_reference)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_academy_challenges_class_subject
      ON academy_challenges(class_name, subject, status)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_academy_challenge_attempts_student
      ON academy_challenge_attempts(student_id, enrollment_id)
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_academy_challenge_attempts_challenge
      ON academy_challenge_attempts(challenge_id)
    `);

    console.log("ACADEMY CHALLENGE DATABASE READY");
  })().catch((error) => {
    initializationPromise = null;
    throw error;
  });

  return initializationPromise;
};

/* =========================================================
   QUESTION VALIDATION AND SANITIZATION
========================================================= */

const normalizeQuestionInput = (input, index) => {
  const type = validQuestionType(
    input.question_type || input.type
  );

  if (!type) {
    throw new Error(
      `Question ${index + 1}: unsupported question type.`
    );
  }

  const questionText = clean(
    input.question ||
    input.question_text ||
    input.text
  );

  if (!questionText) {
    throw new Error(
      `Question ${index + 1}: question text is required.`
    );
  }

  const marks = Math.max(
    0,
    Number(input.marks) || 1
  );

  const options = parseArray(input.options)
    .map((option, optionIndex) => {
      if (typeof option === "string") {
        return {
          value: String.fromCharCode(65 + optionIndex),
          label: clean(option),
        };
      }

      return {
        value: clean(
          option.value ||
          option.key ||
          String.fromCharCode(65 + optionIndex)
        ),

        label: clean(
          option.label ||
          option.text ||
          option.content
        ),
      };
    })
    .filter((option) => option.label);

  if (
    ["multiple_choice", "objective"].includes(type) &&
    options.length < 2
  ) {
    throw new Error(
      `Question ${index + 1}: provide at least two options.`
    );
  }

  if (
    ["multiple_choice", "objective"].includes(type) &&
    !clean(
      input.correct_answer ||
      input.correctAnswer ||
      input.answer
    )
  ) {
    throw new Error(
      `Question ${index + 1}: correct answer is required.`
    );
  }

  if (
    type === "true_false" &&
    !["true", "false"].includes(
      normalize(
        input.correct_answer ||
        input.correctAnswer ||
        input.answer
      )
    )
  ) {
    throw new Error(
      `Question ${index + 1}: answer must be True or False.`
    );
  }

  const matchingPairs = parseArray(
    input.matching_pairs || input.matchingPairs
  )
    .map((pair) => ({
      left: clean(
        pair.left ||
        pair.question ||
        pair.term
      ),

      right: clean(
        pair.right ||
        pair.answer ||
        pair.match
      ),
    }))
    .filter((pair) => pair.left && pair.right);

  if (
    type === "matching" &&
    matchingPairs.length < 2
  ) {
    throw new Error(
      `Question ${index + 1}: provide at least two matching pairs.`
    );
  }

  const acceptedAnswers = normalizeAcceptedAnswers(input);

  if (
    ["fill_blank", "short_answer"].includes(type) &&
    !acceptedAnswers.length
  ) {
    throw new Error(
      `Question ${index + 1}: provide at least one accepted answer.`
    );
  }

  return {
    id: clean(input.id) || crypto.randomUUID(),

    question: questionText,

    question_type: type,

    options,

    correct_answer: clean(
      input.correct_answer ||
      input.correctAnswer ||
      input.answer
    ),

    accepted_answers: acceptedAnswers,

    matching_pairs: matchingPairs,

    image_url: clean(
      input.image_url || input.imageUrl
    ),

    audio_url: clean(
      input.audio_url || input.audioUrl
    ),

    explanation: clean(
      input.explanation || input.reason
    ),

    marks,

    difficulty: validDifficulty(input.difficulty),
  };
};

const sanitizeQuestionForStudent = (question) => {
  const safe = {
    id: question.id,

    question:
      question.question ||
      question.question_text ||
      question.text ||
      "",

    question_type: question.question_type,

    options: parseArray(question.options),

    image_url: question.image_url || null,

    audio_url: question.audio_url || null,

    marks: Number(question.marks) || 1,
  };

  if (question.question_type === "matching") {
    safe.matching_items = parseArray(
      question.matching_pairs
    ).map((pair) => ({
      left: pair.left,
    }));

    safe.matching_choices = parseArray(
      question.matching_pairs
    )
      .map((pair) => pair.right)
      .sort(() => Math.random() - 0.5);
  }

  return safe;
};

const sanitizeChallenge = (
  challenge,
  includeQuestions = true
) => {
  const questions = parseArray(challenge.questions);

  return {
    id: challenge.id,

    title: challenge.title,

    description: challenge.description,

    instructions: challenge.instructions,

    subject: challenge.subject,

    className: challenge.class_name,

    topic: challenge.topic,

    difficulty: challenge.difficulty,

    durationMinutes: Number(challenge.duration_minutes),

    totalMarks: Number(challenge.total_marks),

    totalQuestions: questions.length,

    shuffleQuestions: challenge.shuffle_questions,

    shuffleOptions: challenge.shuffle_options,

    showExplanations: challenge.show_explanations,

    allowRetake: challenge.allow_retake,

    status: challenge.status,

    publishedAt: challenge.published_at,

    createdAt: challenge.created_at,

    questions: includeQuestions
      ? questions.map((question) => ({
          ...question,

          question:
            question.question ||
            question.question_text ||
            question.text ||
            "",

          question_text:
            question.question_text ||
            question.question ||
            question.text ||
            "",
        }))
      : undefined,
  };
};

/* =========================================================
   STUDENT AUTHENTICATION
========================================================= */

const authenticateStudent = async (req, res, next) => {
  try {
    const token = getToken(req);
    const secret = getJwtSecret();

    if (!token || !secret) {
      return res.status(401).json({
        success: false,
        message: "Student authentication is required.",
      });
    }

    const decoded = jwt.verify(token, secret);

    const userType = clean(
      decoded.userType ||
      decoded.type ||
      decoded.role
    ).toLowerCase();

    if (
      userType &&
      !["student", "academy_student"].includes(userType)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only students can access challenges.",
      });
    }

    const userId = clean(
      decoded.id ||
      decoded.userId ||
      decoded.user_id ||
      decoded.sub
    );

    const email = clean(decoded.email).toLowerCase();

    if (!userId && !email) {
      return res.status(401).json({
        success: false,
        message: "Invalid student session.",
      });
    }

    const userResult = await pool.query(
      `
        SELECT *
        FROM academy_users
        WHERE ($1 <> '' AND id::text = $1)
           OR ($2 <> '' AND LOWER(email) = $2)
        LIMIT 1
      `,
      [userId, email]
    );

    const user = userResult.rows[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Student account was not found.",
      });
    }

    const actualType = clean(
      user.user_type ||
      user.userType ||
      user.type ||
      user.role
    ).toLowerCase();

    if (
      actualType &&
      !["student", "academy_student"].includes(actualType)
    ) {
      return res.status(403).json({
        success: false,
        message: "This account is not a student account.",
      });
    }

    const studentEmail = clean(
      user.email || email
    ).toLowerCase();

    const enrollmentId = clean(
      user.student_enrollment_id ||
      user.enrollment_id ||
      decoded.enrollment_id ||
      decoded.enrollmentId
    );

    const enrollmentResult = await pool.query(
      `
        SELECT *
        FROM academy_student_enrollments
        WHERE ($1 <> '' AND enrollment_id::text = $1)
           OR ($2 <> '' AND LOWER(email) = $2)
        ORDER BY
          CASE WHEN enrollment_id::text = $1 THEN 0 ELSE 1 END
        LIMIT 1
      `,
      [enrollmentId, studentEmail]
    );

    const enrollment = enrollmentResult.rows[0];

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "Your student enrollment could not be found.",
      });
    }

    const subjects = [
      ...parseArray(enrollment.subjects),
      ...parseArray(enrollment.registered_subjects),
      ...parseArray(enrollment.course_subjects),
      ...parseArray(enrollment.selected_subjects),
      ...parseArray(enrollment.subjects_registered),
      enrollment.subject,
    ]
      .map((item) =>
        typeof item === "object"
          ? clean(
              item.name ||
              item.subject ||
              item.title
            )
          : clean(item)
      )
      .filter(Boolean);

    const unique = [
      ...new Map(
        subjects.map((subject) => [
          normalize(subject),
          subject,
        ])
      ).values(),
    ];

    const className = clean(
      enrollment.class_name ||
      enrollment.class ||
      enrollment.grade ||
      enrollment.level ||
      enrollment.student_class ||
      user.class_name ||
      user.class ||
      user.grade ||
      user.level
    );

    if (!className || !unique.length) {
      return res.status(403).json({
        success: false,
        message:
          "Your enrolled class or registered subjects could not be identified.",
      });
    }

    req.challengeStudent = {
      id: clean(user.id),

      email: studentEmail,

      name: clean(
        user.full_name ||
        user.name ||
        user.student_name ||
        [
          user.first_name,
          user.last_name,
        ].filter(Boolean).join(" ")
      ),

      enrollmentId: clean(enrollment.enrollment_id),

      className,

      subjects: unique,
    };

    next();
  } catch (error) {
    console.error(
      "CHALLENGE STUDENT AUTH ERROR:",
      error
    );

    return res.status(401).json({
      success: false,
      message: "Your student session is invalid or expired.",
    });
  }
};

/* =========================================================
   TUTOR AUTHENTICATION
========================================================= */

const authenticateTutor = (req, res, next) => {
  try {
    const token = getToken(req);
    const secret = getJwtSecret();

    if (!token || !secret) {
      return res.status(401).json({
        success: false,
        message: "Tutor authentication is required.",
      });
    }

    const decoded = jwt.verify(token, secret);

    const userType = clean(
      decoded.userType ||
      decoded.type ||
      decoded.role
    ).toLowerCase();

    if (
      userType &&
      !["tutor", "academy_tutor"].includes(userType)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only tutors can manage challenges.",
      });
    }

    const reference = clean(
      decoded.tutorReference ||
      decoded.tutor_reference ||
      decoded.reference ||
      req.headers["x-tutor-reference"]
    );

    if (!reference || !/^SQA-/i.test(reference)) {
      return res.status(403).json({
        success: false,
        message: "A valid tutor reference is required.",
      });
    }

    req.challengeTutor = {
      reference,

      id: clean(
        decoded.id ||
        decoded.userId ||
        decoded.sub
      ),

      name: clean(
        decoded.name ||
        decoded.full_name
      ),
    };

    next();
  } catch (error) {
    console.error(
      "CHALLENGE TUTOR AUTH ERROR:",
      error
    );

    return res.status(401).json({
      success: false,
      message: "Your tutor session is invalid or expired.",
    });
  }
};

/* =========================================================
   TUTOR: UPLOAD QUESTION IMAGE
   POST /api/academy/tutor/challenges/upload-image
========================================================= */

router.post(
  "/tutor/challenges/upload-image",
  authenticateTutor,
  upload.single("image"),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image to upload.",
      });
    }

    const imageUrl =
      `${req.protocol}://${req.get("host")}` +
      `/uploads/challenges/${req.file.filename}`;

    return res.status(201).json({
      success: true,
      message: "Question image uploaded successfully.",
      url: imageUrl,
      imageUrl,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
  })
);

/* =========================================================
   OWNERSHIP AND ELIGIBILITY
========================================================= */

const getOwnedChallenge = async (
  id,
  tutorReference
) => {
  const result = await pool.query(
    `
      SELECT *
      FROM academy_challenges
      WHERE id = $1
        AND tutor_reference = $2
      LIMIT 1
    `,
    [id, tutorReference]
  );

  return result.rows[0] || null;
};

const studentCanAccess = (challenge, student) =>
  normalize(challenge.class_name) ===
    normalize(student.className) &&
  student.subjects.some(
    (subject) =>
      normalize(subject) === normalize(challenge.subject)
  );

const getStudentChallenge = async (id, student) => {
  const result = await pool.query(
    `
      SELECT *
      FROM academy_challenges
      WHERE id = $1
        AND status = 'published'
      LIMIT 1
    `,
    [id]
  );

  const challenge = result.rows[0];

  if (
    !challenge ||
    !studentCanAccess(challenge, student)
  ) {
    return null;
  }

  return challenge;
};

/* =========================================================
   ANSWER MARKING
========================================================= */

const isAnswerCorrect = (question, submitted) => {
  const type = question.question_type;

  const normalizeAnswer = (value) =>
    normalize(value);

  if (type === "matching") {
    const expected = parseArray(
      question.matching_pairs
    );

    const actual = parseObject(submitted);

    if (!expected.length) return false;

    return expected.every(
      (pair) =>
        normalizeAnswer(actual[pair.left]) ===
        normalizeAnswer(pair.right)
    );
  }

  if (
    submitted !== null &&
    typeof submitted === "object"
  ) {
    return false;
  }

  const submittedAnswer = normalizeAnswer(submitted);

  if (!submittedAnswer) return false;

  const correctAnswer = clean(
    question.correct_answer ||
    question.correctAnswer ||
    question.answer
  );

  const normalizedCorrect = normalizeAnswer(
    correctAnswer
  );

  const options = parseArray(question.options).map(
    (option, index) => {
      if (typeof option === "string") {
        return {
          value: String.fromCharCode(65 + index),
          label: clean(option),
        };
      }

      return {
        value: clean(
          option.value ||
          option.key ||
          String.fromCharCode(65 + index)
        ),

        label: clean(
          option.label ||
          option.text ||
          option.content
        ),
      };
    }
  );

  /*
    Resolve stored answer letters against the actual option.

    Example:
    correct_answer = "A"
    option A = "Pulley"

    Accept A, Pulley, or the option's saved value.
  */

  const correctOption = options.find(
    (option, index) => {
      const letter = String.fromCharCode(
        65 + index
      );

      return (
        normalizeAnswer(option.value) ===
          normalizedCorrect ||
        normalizeAnswer(option.label) ===
          normalizedCorrect ||
        normalizeAnswer(letter) ===
          normalizedCorrect
      );
    }
  );

  if (correctOption) {
    const acceptedOptionAnswers = [
      correctAnswer,
      correctOption.value,
      correctOption.label,
    ]
      .map(normalizeAnswer)
      .filter(Boolean);

    return acceptedOptionAnswers.includes(
      submittedAnswer
    );
  }

  const acceptedAnswers = normalizeAcceptedAnswers(
    question
  );

  return acceptedAnswers.includes(submittedAnswer);
};

const markAttempt = (questions, answers) => {
  let totalMarks = 0;
  let obtainedMarks = 0;
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let answered = 0;
  let manualReview = 0;

  const questionResults = [];

  for (const question of questions) {
    const marks = Math.max(
      0,
      Number(question.marks) || 1
    );

    totalMarks += marks;

    const submitted = answers[question.id];

    const hasAnswer =
      submitted !== undefined &&
      submitted !== null &&
      (
        typeof submitted === "object"
          ? Object.keys(submitted).length > 0
          : clean(submitted) !== ""
      );

    if (!hasAnswer) {
      unanswered++;

      questionResults.push({
        questionId: question.id,
        correct: false,
        marks: 0,
        totalMarks: marks,
      });

      continue;
    }

    answered++;

    if (question.question_type === "essay") {
      manualReview++;

      questionResults.push({
        questionId: question.id,
        correct: null,
        manualReview: true,
        marks: 0,
        totalMarks: marks,
      });

      continue;
    }

    const correctAnswer = isAnswerCorrect(
      question,
      submitted
    );

    if (correctAnswer) {
      correct++;
      obtainedMarks += marks;
    } else {
      incorrect++;
    }

    questionResults.push({
      questionId: question.id,
      correct: correctAnswer,
      marks: correctAnswer ? marks : 0,
      totalMarks: marks,
    });
  }

  const score = totalMarks
    ? Number(
        ((obtainedMarks / totalMarks) * 100).toFixed(2)
      )
    : 0;

  return {
    totalQuestions: questions.length,
    answeredQuestions: answered,
    correctAnswers: correct,
    incorrectAnswers: incorrect,
    unanswered,
    manualReview,
    totalMarks,
    obtainedMarks,
    score,
    questionResults,
  };
};

/* =========================================================
   TUTOR: CREATE CHALLENGE
   POST /api/academy/tutor/challenges
========================================================= */

router.post(
  "/tutor/challenges",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const body = req.body || {};

    const title = clean(body.title);
    const subject = clean(body.subject);

    const className = clean(
      body.class_name ||
      body.className ||
      body.grade
    );

    if (!title || !subject || !className) {
      return res.status(400).json({
        success: false,
        message: "Title, subject and class are required.",
      });
    }

    const status = clean(
      body.status || "draft"
    ).toLowerCase();

    if (
      !["draft", "published", "archived"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid challenge status.",
      });
    }

    const rawQuestions = parseArray(body.questions);

    if (
      !rawQuestions.length ||
      rawQuestions.length > MAX_QUESTIONS
    ) {
      return res.status(400).json({
        success: false,
        message:
          `A challenge must contain between 1 and ${MAX_QUESTIONS} questions.`,
      });
    }

    let questions;

    try {
      questions = rawQuestions.map(
        normalizeQuestionInput
      );
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    const duration = Math.min(
      Math.max(
        Number(
          body.duration_minutes ||
          body.durationMinutes
        ) || 30,
        1
      ),
      MAX_DURATION_MINUTES
    );

    const totalMarks = questions.reduce(
      (sum, question) =>
        sum + question.marks,
      0
    );

    const id = crypto.randomUUID();

    const result = await pool.query(
      `
        INSERT INTO academy_challenges (
          id,
          tutor_reference,
          title,
          description,
          instructions,
          subject,
          class_name,
          topic,
          difficulty,
          duration_minutes,
          total_marks,
          questions,
          shuffle_questions,
          shuffle_options,
          show_explanations,
          allow_retake,
          status,
          published_at
        )
        VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,
          $12::jsonb,$13,$14,$15,$16,$17,
          CASE WHEN $17 = 'published' THEN NOW() ELSE NULL END
        )
        RETURNING *
      `,
      [
        id,
        req.challengeTutor.reference,
        title,
        clean(body.description),
        clean(body.instructions),
        subject,
        className,
        clean(body.topic),
        validDifficulty(body.difficulty),
        duration,
        totalMarks,
        JSON.stringify(questions),
        Boolean(
          body.shuffle_questions ??
          body.shuffleQuestions
        ),
        Boolean(
          body.shuffle_options ??
          body.shuffleOptions
        ),
        body.show_explanations !== false &&
          body.showExplanations !== false,
        Boolean(
          body.allow_retake ??
          body.allowRetake
        ),
        status,
      ]
    );

    console.log(
      "CHALLENGE CREATED:",
      result.rows[0].id,
      "STATUS:",
      result.rows[0].status
    );

    res.status(201).json({
      success: true,

      message:
        status === "published"
          ? "Challenge published successfully."
          : "Challenge saved successfully.",

      challenge: sanitizeChallenge(
        result.rows[0]
      ),
    });
  })
);

/* =========================================================
   TUTOR: LIST CHALLENGES
   GET /api/academy/tutor/challenges
========================================================= */

router.get(
  "/tutor/challenges",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const result = await pool.query(
      `
        SELECT *
        FROM academy_challenges
        WHERE tutor_reference = $1
        ORDER BY updated_at DESC
      `,
      [req.challengeTutor.reference]
    );

    res.json({
      success: true,
      count: result.rows.length,

      challenges: result.rows.map(
        (challenge) =>
          sanitizeChallenge(challenge)
      ),
    });
  })
);

/* =========================================================
   TUTOR: GET ONE CHALLENGE
   GET /api/academy/tutor/challenges/:id
========================================================= */

router.get(
  "/tutor/challenges/:id",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const challenge = await getOwnedChallenge(
      req.params.id,
      req.challengeTutor.reference
    );

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found.",
      });
    }

    res.json({
      success: true,
      challenge: sanitizeChallenge(challenge),
    });
  })
);

/* =========================================================
   TUTOR: UPDATE CHALLENGE
   PUT /api/academy/tutor/challenges/:id
========================================================= */

router.put(
  "/tutor/challenges/:id",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const existing = await getOwnedChallenge(
      req.params.id,
      req.challengeTutor.reference
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found.",
      });
    }

    if (existing.status === "published") {
      return res.status(409).json({
        success: false,
        message:
          "Unpublish or archive the challenge before editing it.",
      });
    }

    const body = req.body || {};

    const status =
      body.status === undefined
        ? existing.status
        : clean(body.status).toLowerCase();

    if (
      !["draft", "published", "archived"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid challenge status.",
      });
    }

    const questions = parseArray(body.questions);

    let normalizedQuestions;

    try {
      normalizedQuestions = questions.length
        ? questions.map(normalizeQuestionInput)
        : parseArray(existing.questions);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    if (
      !normalizedQuestions.length ||
      normalizedQuestions.length > MAX_QUESTIONS
    ) {
      return res.status(400).json({
        success: false,
        message:
          "The challenge must contain valid questions.",
      });
    }

    const title = clean(body.title) || existing.title;
    const subject = clean(body.subject) || existing.subject;

    const className =
      clean(
        body.class_name ||
        body.className ||
        body.grade
      ) || existing.class_name;

    if (!title || !subject || !className) {
      return res.status(400).json({
        success: false,
        message: "Title, subject and class are required.",
      });
    }

    const totalMarks = normalizedQuestions.reduce(
      (sum, question) =>
        sum + (Number(question.marks) || 0),
      0
    );

    const duration = Math.min(
      Math.max(
        Number(
          body.duration_minutes ||
          body.durationMinutes
        ) ||
          Number(existing.duration_minutes) ||
          30,
        1
      ),
      MAX_DURATION_MINUTES
    );

    const result = await pool.query(
      `
        UPDATE academy_challenges
        SET
          title = $1,
          description = $2,
          instructions = $3,
          subject = $4,
          class_name = $5,
          topic = $6,
          difficulty = $7,
          duration_minutes = $8,
          total_marks = $9,
          questions = $10::jsonb,
          shuffle_questions = $11,
          shuffle_options = $12,
          show_explanations = $13,
          allow_retake = $14,
          status = $15,
          published_at = CASE
            WHEN $15 = 'published'
              THEN COALESCE(published_at, NOW())
            WHEN $15 = 'draft'
              THEN NULL
            ELSE published_at
          END,
          updated_at = NOW()
        WHERE id = $16
          AND tutor_reference = $17
        RETURNING *
      `,
      [
        title,

        body.description === undefined
          ? existing.description
          : clean(body.description),

        body.instructions === undefined
          ? existing.instructions
          : clean(body.instructions),

        subject,
        className,

        body.topic === undefined
          ? existing.topic
          : clean(body.topic),

        body.difficulty
          ? validDifficulty(body.difficulty)
          : existing.difficulty,

        duration,
        totalMarks,
        JSON.stringify(normalizedQuestions),

        body.shuffle_questions === undefined &&
        body.shuffleQuestions === undefined
          ? existing.shuffle_questions
          : Boolean(
              body.shuffle_questions ??
              body.shuffleQuestions
            ),

        body.shuffle_options === undefined &&
        body.shuffleOptions === undefined
          ? existing.shuffle_options
          : Boolean(
              body.shuffle_options ??
              body.shuffleOptions
            ),

        body.show_explanations === undefined &&
        body.showExplanations === undefined
          ? existing.show_explanations
          : Boolean(
              body.show_explanations ??
              body.showExplanations
            ),

        body.allow_retake === undefined &&
        body.allowRetake === undefined
          ? existing.allow_retake
          : Boolean(
              body.allow_retake ??
              body.allowRetake
            ),

        status,
        req.params.id,
        req.challengeTutor.reference,
      ]
    );

    console.log(
      "CHALLENGE UPDATED:",
      result.rows[0].id,
      "STATUS:",
      result.rows[0].status
    );

    res.json({
      success: true,

      message:
        status === "published"
          ? "Challenge published successfully."
          : "Challenge updated successfully.",

      challenge: sanitizeChallenge(
        result.rows[0]
      ),
    });
  })
);

/* =========================================================
   TUTOR: PUBLISH / ARCHIVE CHALLENGE
   PATCH /api/academy/tutor/challenges/:id/status
========================================================= */

router.patch(
  "/tutor/challenges/:id/status",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const status = clean(
      req.body?.status
    ).toLowerCase();

    if (
      !["draft", "published", "archived"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Status must be draft, published or archived.",
      });
    }

    const existing = await getOwnedChallenge(
      req.params.id,
      req.challengeTutor.reference
    );

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found.",
      });
    }

    if (status === "published") {
      const questions = parseArray(
        existing.questions
      );

      if (!questions.length) {
        return res.status(400).json({
          success: false,
          message:
            "Add questions before publishing this challenge.",
        });
      }
    }

    const result = await pool.query(
      `
        UPDATE academy_challenges
        SET
          status = $1,
          published_at = CASE
            WHEN $1 = 'published'
              THEN COALESCE(published_at, NOW())
            WHEN $1 = 'draft'
              THEN NULL
            ELSE published_at
          END,
          updated_at = NOW()
        WHERE id = $2
          AND tutor_reference = $3
        RETURNING *
      `,
      [
        status,
        req.params.id,
        req.challengeTutor.reference,
      ]
    );

    console.log(
      "CHALLENGE STATUS CHANGED:",
      result.rows[0].id,
      "STATUS:",
      result.rows[0].status
    );

    res.json({
      success: true,
      message: `Challenge ${status} successfully.`,
      challenge: sanitizeChallenge(
        result.rows[0]
      ),
    });
  })
);

/* =========================================================
   TUTOR: DELETE CHALLENGE
   DELETE /api/academy/tutor/challenges/:id
========================================================= */

router.delete(
  "/tutor/challenges/:id",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const result = await pool.query(
      `
        DELETE FROM academy_challenges
        WHERE id = $1
          AND tutor_reference = $2
        RETURNING id
      `,
      [
        req.params.id,
        req.challengeTutor.reference,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found.",
      });
    }

    res.json({
      success: true,
      message: "Challenge deleted successfully.",
    });
  })
);

/* =========================================================
   STUDENT: LIST PUBLISHED CHALLENGES
   GET /api/academy/student/challenges
========================================================= */

router.get(
  "/student/challenges",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const student = req.challengeStudent;

    const result = await pool.query(
      `
        SELECT
          c.*,
          latest.id AS latest_attempt_id,
          latest.status AS latest_attempt_status,
          latest.score AS latest_score,
          latest.submitted_at AS latest_submitted_at
        FROM academy_challenges c
        LEFT JOIN LATERAL (
          SELECT
            a.id,
            a.status,
            a.score,
            a.submitted_at
          FROM academy_challenge_attempts a
          WHERE a.challenge_id = c.id
            AND a.student_id = $1
            AND a.enrollment_id = $2
          ORDER BY a.created_at DESC
          LIMIT 1
        ) latest ON TRUE
        WHERE c.status = 'published'
        ORDER BY c.published_at DESC NULLS LAST
      `,
      [
        student.id,
        student.enrollmentId,
      ]
    );

    const challenges = result.rows
      .filter((challenge) =>
        studentCanAccess(challenge, student)
      )
      .map((challenge) => ({
        ...sanitizeChallenge(challenge, false),

        latestAttempt: challenge.latest_attempt_id
          ? {
              id: challenge.latest_attempt_id,
              status: challenge.latest_attempt_status,
              score: Number(challenge.latest_score) || 0,
              submittedAt: challenge.latest_submitted_at,
            }
          : null,
      }));

    res.json({
      success: true,

      student: {
        id: student.id,
        name: student.name,
        className: student.className,
        subjects: student.subjects,
      },

      count: challenges.length,

      challenges,
    });
  })
);

/* =========================================================
   STUDENT: GET CHALLENGE DETAILS
   GET /api/academy/student/challenges/:id
========================================================= */

router.get(
  "/student/challenges/:id",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const challenge = await getStudentChallenge(
      req.params.id,
      req.challengeStudent
    );

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message:
          "Challenge not found for your class or registered subjects.",
      });
    }

    res.json({
      success: true,
      challenge: sanitizeChallenge(
        challenge,
        false
      ),
    });
  })
);

/* =========================================================
   STUDENT: START / RESUME CHALLENGE
   POST /api/academy/student/challenges/:id/start
========================================================= */

router.post(
  "/student/challenges/:id/start",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const student = req.challengeStudent;

    const challenge = await getStudentChallenge(
      req.params.id,
      student
    );

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found.",
      });
    }

    const existingResult = await pool.query(
      `
        SELECT *
        FROM academy_challenge_attempts
        WHERE challenge_id = $1
          AND student_id = $2
          AND enrollment_id = $3
        ORDER BY created_at DESC
        LIMIT 1
      `,
      [
        challenge.id,
        student.id,
        student.enrollmentId,
      ]
    );

    const existing = existingResult.rows[0];

    if (
      existing &&
      ["submitted", "expired"].includes(existing.status) &&
      !challenge.allow_retake
    ) {
      return res.status(409).json({
        success: false,
        code: "CHALLENGE_ALREADY_COMPLETED",
        message:
          "You have already completed this challenge.",
        attemptId: existing.id,
        score: Number(existing.score),
      });
    }

    if (
      existing &&
      existing.status === "in_progress"
    ) {
      if (
        Date.now() >=
        new Date(existing.expires_at).getTime()
      ) {
        await pool.query(
          `
            UPDATE academy_challenge_attempts
            SET
              status = 'expired',
              submitted_at = NOW(),
              updated_at = NOW()
            WHERE id = $1
              AND status = 'in_progress'
          `,
          [existing.id]
        );

        return res.status(403).json({
          success: false,
          code: "CHALLENGE_EXPIRED",
          message:
            "Your challenge time has expired.",
        });
      }

      /*
        FIX:
        Recover all challenge questions when an older
        attempt has an incomplete question_order.
      */

      const allQuestions = parseArray(
        challenge.questions
      );

      const savedQuestionIds = parseArray(
        existing.question_order
      );

      const validSavedIds = [
        ...new Set(
          savedQuestionIds.filter((id) =>
            allQuestions.some(
              (question) => question.id === id
            )
          )
        ),
      ];

      const missingQuestionIds = allQuestions
        .filter(
          (question) =>
            question.id &&
            !validSavedIds.includes(question.id)
        )
        .map((question) => question.id);

      const questionIds = [
        ...validSavedIds,
        ...missingQuestionIds,
      ];

      const orderedQuestions = questionIds
        .map((id) =>
          allQuestions.find(
            (question) => question.id === id
          )
        )
        .filter(Boolean);

      if (
        questionIds.length !== savedQuestionIds.length
      ) {
        await pool.query(
          `
            UPDATE academy_challenge_attempts
            SET
              question_order = $1::jsonb,
              total_questions = $2,
              updated_at = NOW()
            WHERE id = $3
          `,
          [
            JSON.stringify(questionIds),
            orderedQuestions.length,
            existing.id,
          ]
        );
      }

      return res.json({
        success: true,
        resumed: true,

        attempt: {
          id: existing.id,
          startedAt: existing.started_at,
          expiresAt: existing.expires_at,
          answers: parseObject(existing.answers),
        },

        challenge: {
          ...sanitizeChallenge(challenge, false),

          questions: orderedQuestions.map(
            sanitizeQuestionForStudent
          ),
        },
      });
    }

    let questions = parseArray(
      challenge.questions
    );

    if (challenge.shuffle_questions) {
      questions = [...questions].sort(
        () => Math.random() - 0.5
      );
    }

    if (challenge.shuffle_options) {
      questions = questions.map((question) => ({
        ...question,

        options: [
          ...parseArray(question.options),
        ].sort(() => Math.random() - 0.5),
      }));
    }

    const duration = Math.min(
      Math.max(
        Number(challenge.duration_minutes) || 30,
        1
      ),
      MAX_DURATION_MINUTES
    );

    const startedAt = new Date();

    const expiresAt = new Date(
      startedAt.getTime() + duration * 60 * 1000
    );

    const attemptId = crypto.randomUUID();

    const questionOrder = questions.map(
      (question) => question.id
    );

    const result = await pool.query(
      `
        INSERT INTO academy_challenge_attempts (
          id,
          challenge_id,
          student_id,
          enrollment_id,
          student_name,
          student_email,
          student_class,
          subject,
          answers,
          question_order,
          started_at,
          expires_at,
          total_questions,
          status
        )
        VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,
          '{}'::jsonb,$9::jsonb,$10,$11,$12,'in_progress'
        )
        RETURNING *
      `,
      [
        attemptId,
        challenge.id,
        student.id,
        student.enrollmentId,
        student.name,
        student.email,
        student.className,
        challenge.subject,
        JSON.stringify(questionOrder),
        startedAt,
        expiresAt,
        questions.length,
      ]
    );

    res.status(201).json({
      success: true,
      resumed: false,

      attempt: {
        id: result.rows[0].id,
        startedAt: result.rows[0].started_at,
        expiresAt: result.rows[0].expires_at,
        answers: {},
      },

      challenge: {
        ...sanitizeChallenge(challenge, false),

        questions: questions.map(
          sanitizeQuestionForStudent
        ),
      },
    });
  })
);

/* =========================================================
   STUDENT: SAVE ANSWERS
   PUT /api/academy/student/challenge-attempts/:attemptId/answers
========================================================= */

router.put(
  "/student/challenge-attempts/:attemptId/answers",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const student = req.challengeStudent;
    const answers = req.body?.answers;

    if (
      !answers ||
      typeof answers !== "object" ||
      Array.isArray(answers)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid answers object is required.",
      });
    }

    const result = await pool.query(
      `
        SELECT *
        FROM academy_challenge_attempts
        WHERE id = $1
          AND student_id = $2
          AND enrollment_id = $3
        LIMIT 1
      `,
      [
        req.params.attemptId,
        student.id,
        student.enrollmentId,
      ]
    );

    const attempt = result.rows[0];

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Challenge attempt not found.",
      });
    }

    if (attempt.status !== "in_progress") {
      return res.status(409).json({
        success: false,
        message:
          "This challenge is no longer active.",
      });
    }

    if (
      Date.now() >=
      new Date(attempt.expires_at).getTime()
    ) {
      return res.status(403).json({
        success: false,
        code: "CHALLENGE_EXPIRED",
        message:
          "Your challenge time has expired.",
      });
    }

    const allowedIds = new Set(
      parseArray(attempt.question_order)
    );

    const previous = parseObject(attempt.answers);

    const merged = {
      ...previous,
    };

    for (const [questionId, answer] of Object.entries(answers)) {
      if (!allowedIds.has(questionId)) continue;

      if (
        typeof answer !== "string" &&
        typeof answer !== "number" &&
        !(
          answer &&
          typeof answer === "object" &&
          !Array.isArray(answer)
        )
      ) {
        continue;
      }

      merged[questionId] = answer;
    }

    await pool.query(
      `
        UPDATE academy_challenge_attempts
        SET
          answers = $1::jsonb,
          updated_at = NOW()
        WHERE id = $2
          AND student_id = $3
          AND status = 'in_progress'
      `,
      [
        JSON.stringify(merged),
        attempt.id,
        student.id,
      ]
    );

    res.json({
      success: true,
      message: "Challenge answers saved.",
      savedAnswers: Object.keys(merged).length,
      expiresAt: attempt.expires_at,
    });
  })
);

/* =========================================================
   STUDENT: SUBMIT CHALLENGE
   POST /api/academy/student/challenge-attempts/:attemptId/submit
========================================================= */

router.post(
  "/student/challenge-attempts/:attemptId/submit",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const student = req.challengeStudent;

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const attemptResult = await client.query(
        `
          SELECT *
          FROM academy_challenge_attempts
          WHERE id = $1
            AND student_id = $2
            AND enrollment_id = $3
          FOR UPDATE
        `,
        [
          req.params.attemptId,
          student.id,
          student.enrollmentId,
        ]
      );

      const attempt = attemptResult.rows[0];

      if (!attempt) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Challenge attempt not found.",
        });
      }

      if (attempt.status !== "in_progress") {
        await client.query("ROLLBACK");

        return res.status(409).json({
          success: false,
          message:
            "This challenge has already been submitted.",
        });
      }

      const challengeResult = await client.query(
        `
          SELECT *
          FROM academy_challenges
          WHERE id = $1
        `,
        [attempt.challenge_id]
      );

      const challenge = challengeResult.rows[0];

      if (!challenge) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Challenge not found.",
        });
      }

      const allQuestions = parseArray(
        challenge.questions
      );

      const questionOrder = parseArray(
        attempt.question_order
      );

      const questions = questionOrder
        .map((id) =>
          allQuestions.find(
            (question) => question.id === id
          )
        )
        .filter(Boolean);

      const answers = {
        ...parseObject(attempt.answers),
      };

      const incoming = req.body?.answers;

      if (
        incoming &&
        typeof incoming === "object" &&
        !Array.isArray(incoming)
      ) {
        const allowedIds = new Set(questionOrder);

        for (const [id, answer] of Object.entries(incoming)) {
          if (!allowedIds.has(id)) continue;

          if (
            typeof answer === "string" ||
            typeof answer === "number" ||
            (
              answer &&
              typeof answer === "object" &&
              !Array.isArray(answer)
            )
          ) {
            answers[id] = answer;
          }
        }
      }

      const marked = markAttempt(
        questions,
        answers
      );

      const submittedAt = new Date();

      const expired =
        submittedAt >= new Date(attempt.expires_at);

      const status = expired
        ? "expired"
        : "submitted";

      const durationSeconds = Math.max(
        0,
        Math.floor(
          (
            submittedAt.getTime() -
            new Date(attempt.started_at).getTime()
          ) / 1000
        )
      );

      await client.query(
        `
          UPDATE academy_challenge_attempts
          SET
            answers = $1::jsonb,
            submitted_at = $2,
            total_questions = $3,
            answered_questions = $4,
            correct_answers = $5,
            incorrect_answers = $6,
            unanswered = $7,
            total_marks = $8,
            obtained_marks = $9,
            score = $10,
            status = $11,
            updated_at = NOW()
          WHERE id = $12
        `,
        [
          JSON.stringify(answers),
          submittedAt,
          marked.totalQuestions,
          marked.answeredQuestions,
          marked.correctAnswers,
          marked.incorrectAnswers,
          marked.unanswered,
          marked.totalMarks,
          marked.obtainedMarks,
          marked.score,
          status,
          attempt.id,
        ]
      );

      await client.query("COMMIT");

      return res.json({
        success: true,
        message:
          "Challenge submitted successfully.",

        result: {
          attemptId: attempt.id,
          challengeId: challenge.id,
          title: challenge.title,
          subject: challenge.subject,

          totalQuestions: marked.totalQuestions,
          answeredQuestions: marked.answeredQuestions,
          correctAnswers: marked.correctAnswers,
          incorrectAnswers: marked.incorrectAnswers,
          unanswered: marked.unanswered,
          manualReview: marked.manualReview,

          totalMarks: marked.totalMarks,
          obtainedMarks: marked.obtainedMarks,

          score: marked.score,
          percentage: marked.score,

          status,
          durationSeconds,
          submittedAt,
        },
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  })
);

/* =========================================================
   STUDENT: GET RESULT
   GET /api/academy/student/challenge-attempts/:attemptId/result
========================================================= */

router.get(
  "/student/challenge-attempts/:attemptId/result",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const result = await pool.query(
      `
        SELECT
          a.*,
          c.title,
          c.show_explanations,
          c.questions
        FROM academy_challenge_attempts a
        INNER JOIN academy_challenges c
          ON c.id = a.challenge_id
        WHERE a.id = $1
          AND a.student_id = $2
          AND a.enrollment_id = $3
        LIMIT 1
      `,
      [
        req.params.attemptId,
        req.challengeStudent.id,
        req.challengeStudent.enrollmentId,
      ]
    );

    const attempt = result.rows[0];

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Challenge result not found.",
      });
    }

    if (attempt.status === "in_progress") {
      return res.status(403).json({
        success: false,
        message:
          "This challenge has not been submitted.",
      });
    }

    const questions = parseArray(
      attempt.questions
    );

    const questionOrder = parseArray(
      attempt.question_order
    );

    const answers = parseObject(
      attempt.answers
    );

    const questionResults = questionOrder
      .map((id) => {
        const question = questions.find(
          (item) => item.id === id
        );

        if (!question) return null;

        const answer = answers[id];

        const correct =
          question.question_type === "essay"
            ? null
            : isAnswerCorrect(question, answer);

        return {
          questionId: id,

          question:
            question.question ||
            question.question_text ||
            question.text ||
            "",

          questionType: question.question_type,

          submittedAnswer: answer ?? null,

          correct,

          correctAnswer:
            question.question_type === "matching"
              ? question.matching_pairs
              : question.correct_answer ||
                question.accepted_answers,

          explanation: attempt.show_explanations
            ? question.explanation || ""
            : "",

          marks: Number(question.marks) || 1,

          obtainedMarks: correct
            ? Number(question.marks) || 1
            : 0,

          manualReview:
            question.question_type === "essay",
        };
      })
      .filter(Boolean);

    res.json({
      success: true,

      result: {
        attemptId: attempt.id,
        challengeId: attempt.challenge_id,
        title: attempt.title,
        student: attempt.student_name,
        subject: attempt.subject,
        className: attempt.student_class,

        startedAt: attempt.started_at,
        submittedAt: attempt.submitted_at,

        totalQuestions: attempt.total_questions,
        answeredQuestions: attempt.answered_questions,
        correctAnswers: attempt.correct_answers,
        incorrectAnswers: attempt.incorrect_answers,
        unanswered: attempt.unanswered,

        totalMarks: Number(attempt.total_marks),
        obtainedMarks: Number(attempt.obtained_marks),

        score: Number(attempt.score),
        percentage: Number(attempt.score),

        status: attempt.status,

        questions: questionResults,
      },
    });
  })
);

/* =========================================================
   STUDENT: CHALLENGE HISTORY
   GET /api/academy/student/challenge-results
========================================================= */

router.get(
  "/student/challenge-results",
  authenticateStudent,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const result = await pool.query(
      `
        SELECT
          a.id,
          a.challenge_id,
          a.subject,
          a.student_class,
          a.started_at,
          a.submitted_at,
          a.total_questions,
          a.correct_answers,
          a.incorrect_answers,
          a.unanswered,
          a.total_marks,
          a.obtained_marks,
          a.score,
          a.status,
          c.title
        FROM academy_challenge_attempts a
        INNER JOIN academy_challenges c
          ON c.id = a.challenge_id
        WHERE a.student_id = $1
          AND a.enrollment_id = $2
        ORDER BY a.created_at DESC
      `,
      [
        req.challengeStudent.id,
        req.challengeStudent.enrollmentId,
      ]
    );

    res.json({
      success: true,
      count: result.rows.length,

      results: result.rows.map((attempt) => ({
        attemptId: attempt.id,
        challengeId: attempt.challenge_id,
        title: attempt.title,
        subject: attempt.subject,
        className: attempt.student_class,

        startedAt: attempt.started_at,
        submittedAt: attempt.submitted_at,

        totalQuestions: attempt.total_questions,
        correctAnswers: attempt.correct_answers,
        incorrectAnswers: attempt.incorrect_answers,
        unanswered: attempt.unanswered,

        totalMarks: Number(attempt.total_marks),
        obtainedMarks: Number(attempt.obtained_marks),

        score: Number(attempt.score),
        status: attempt.status,
      })),
    });
  })
);

/* =========================================================
   TUTOR: CHALLENGE LEADERBOARD
   GET /api/academy/tutor/challenges/:id/leaderboard
========================================================= */

router.get(
  "/tutor/challenges/:id/leaderboard",
  authenticateTutor,
  asyncHandler(async (req, res) => {
    await initializeChallengeDatabase();

    const challenge = await getOwnedChallenge(
      req.params.id,
      req.challengeTutor.reference
    );

    if (!challenge) {
      return res.status(404).json({
        success: false,
        message: "Challenge not found.",
      });
    }

    const result = await pool.query(
      `
        SELECT
          student_id,
          student_name,
          student_email,
          student_class,
          score,
          obtained_marks,
          total_marks,
          correct_answers,
          incorrect_answers,
          unanswered,
          submitted_at,
          status
        FROM academy_challenge_attempts
        WHERE challenge_id = $1
          AND status IN ('submitted', 'expired')
        ORDER BY score DESC, submitted_at ASC
      `,
      [challenge.id]
    );

    res.json({
      success: true,

      challenge: {
        id: challenge.id,
        title: challenge.title,
      },

      count: result.rows.length,

      leaderboard: result.rows.map(
        (item, index) => ({
          position: index + 1,

          studentId: item.student_id,
          studentName: item.student_name,
          studentEmail: item.student_email,
          className: item.student_class,

          score: Number(item.score),
          obtainedMarks: Number(item.obtained_marks),
          totalMarks: Number(item.total_marks),

          correctAnswers: item.correct_answers,
          incorrectAnswers: item.incorrect_answers,
          unanswered: item.unanswered,

          submittedAt: item.submitted_at,
          status: item.status,
        })
      ),
    });
  })
);

/* =========================================================
   ROUTE ERROR HANDLER
========================================================= */

router.use((error, req, res, next) => {
  console.error(
    "ACADEMY CHALLENGE ROUTE ERROR:",
    error
  );

  if (res.headersSent) return next(error);

  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,

      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "Image is too large. Maximum image size is 8MB."
          : error.message,
    });
  }

  if (
    error.message?.includes("Only JPG") ||
    error.message?.includes("image")
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  res.status(500).json({
    success: false,

    message:
      "An error occurred while processing the challenge request.",

    error:
      process.env.NODE_ENV === "development"
        ? error.message
        : undefined,
  });
});

/* =========================================================
   EXPORTS
========================================================= */

export {
  initializeChallengeDatabase,
};

export default router;