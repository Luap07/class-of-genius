
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import pool from "../lib/db.js";
import { execFile } from "child_process";
import { promisify } from "util";
import {
  resolveAuthenticatedStudent,
  getSubjectsFromEnrollment,
} from "./academyEnrollmentRoutes.js";

const router = express.Router();

const MAX_FILE_SIZE = 250 * 1024 * 1024;
const MAX_FILES = 10;

const RESOURCE_TYPES = new Set([
  "slides",
  "pdf",
  "study_notes",
  "questions",
  "videos",
  "games",
  "challenges",
  "assignments",
  "documents",
  "links",
]);

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

/* =========================================================
   UPLOAD STORAGE
========================================================= */

const uploadDirectory = path.resolve(
  process.cwd(),
  "uploads",
  "academy-lessons"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDirectory),

  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname);

    cb(
      null,
      `${Date.now()}-${crypto.randomBytes(16).toString("hex")}${extension}`
    );
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new Error(
          "Unsupported file type. PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, images and videos are allowed."
        )
      );
    }

    cb(null, true);
  },
});

const execFileAsync = promisify(execFile);

const powerpointPreviewDirectory = path.resolve(
  process.cwd(),
  "uploads",
  "academy-lesson-previews"
);

fs.mkdirSync(powerpointPreviewDirectory, { recursive: true });

const getLibreOfficeCommand = () => {
  if (process.env.LIBREOFFICE_PATH) {
    return process.env.LIBREOFFICE_PATH;
  }

  if (process.platform === "win32") {
    const candidates = [
      "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
      "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
    ];

    return (
      candidates.find((candidate) => fs.existsSync(candidate)) ||
      "soffice"
    );
  }

  return "libreoffice";
};

const getPowerPointSourcePath = (fileUrl) => {
  if (!fileUrl) return "";

  let pathname = fileUrl;

  try {
    if (/^https?:\/\//i.test(fileUrl)) {
      pathname = new URL(fileUrl).pathname;
    }
  } catch {
    return "";
  }

  let filename;

  try {
    filename = path.basename(decodeURIComponent(pathname));
  } catch {
    return "";
  }

  if (!filename || filename === "." || filename === "..") {
    return "";
  }

  const sourcePath = path.resolve(uploadDirectory, filename);

  if (!sourcePath.startsWith(`${uploadDirectory}${path.sep}`)) {
    return "";
  }

  return sourcePath;
};

const convertPowerPointToPdf = async (resource) => {
  const sourcePath = getPowerPointSourcePath(resource.file_url);

  if (!sourcePath || !fs.existsSync(sourcePath)) {
    throw new Error("The original PowerPoint file could not be found.");
  }

  const extension = path.extname(sourcePath).toLowerCase();

  if (![".ppt", ".pptx"].includes(extension)) {
    throw new Error("This resource is not a supported PowerPoint file.");
  }

  const outputPath = path.join(
    powerpointPreviewDirectory,
    `resource-${resource.id}.pdf`
  );

  const sourceStat = fs.statSync(sourcePath);

  if (
    fs.existsSync(outputPath) &&
    fs.statSync(outputPath).mtimeMs >= sourceStat.mtimeMs
  ) {
    return outputPath;
  }

  const temporaryDirectory = fs.mkdtempSync(
    path.join(powerpointPreviewDirectory, `conversion-${resource.id}-`)
  );

  try {
    const command = getLibreOfficeCommand();

    await execFileAsync(
      command,
      [
        "--headless",
        "--convert-to",
        "pdf",
        "--outdir",
        temporaryDirectory,
        sourcePath,
      ],
      {
        timeout: 120000,
        maxBuffer: 10 * 1024 * 1024,
        windowsHide: true,
      }
    );

    const convertedPath = path.join(
      temporaryDirectory,
      `${path.parse(sourcePath).name}.pdf`
    );

    if (!fs.existsSync(convertedPath)) {
      throw new Error(
        "LibreOffice did not produce a PDF. Check that LibreOffice is installed correctly."
      );
    }

    fs.copyFileSync(convertedPath, outputPath);

    return outputPath;
  } finally {
    fs.rmSync(temporaryDirectory, {
      recursive: true,
      force: true,
    });
  }
};

/* =========================================================
   HELPERS
========================================================= */

const clean = (value) =>
  value === undefined || value === null
    ? ""
    : String(value).trim();

const getTutorReference = (req) =>
  clean(
    req.headers["x-tutor-reference"] ||
    req.query.reference ||
    req.query.tutorReference ||
    req.query.tutor_reference ||
    req.body?.reference ||
    req.body?.tutorReference ||
    req.body?.tutor_reference
  );

const getStudentReference = (req) =>
  clean(
    req.headers["x-student-reference"] ||
    req.query.reference ||
    req.query.studentReference ||
    req.query.student_reference ||
    req.body?.reference ||
    req.body?.studentReference ||
    req.body?.student_reference
  );

const isValidLessonId = (id) => /^\d+$/.test(String(id));

const normalizeResourceType = (value) => {
  const type = clean(value).toLowerCase();

  const aliases = {
    slide: "slides",
    presentation: "slides",
    presentations: "slides",
    notes: "study_notes",
    "study-notes": "study_notes",
    question: "questions",
    video: "videos",
    game: "games",
    challenge: "challenges",
    assignment: "assignments",
    document: "documents",
    link: "links",
  };

  const normalized = aliases[type] || type;

  return RESOURCE_TYPES.has(normalized) ? normalized : "";
};

/*
  Detect the actual uploaded file type.

  PDF detection is deliberately performed before
  generic document detection.
*/

const inferResourceType = (file) => {
  if (!file) return "documents";

  const extension = path
    .extname(file.originalname || "")
    .toLowerCase();

  const mime = clean(file.mimetype).toLowerCase();

  if (
    [".ppt", ".pptx"].includes(extension) ||
    mime.includes("presentation")
  ) {
    return "slides";
  }

  if (
    extension === ".pdf" ||
    mime === "application/pdf"
  ) {
    return "pdf";
  }

  if (
    mime.startsWith("video/") ||
    [".mp4", ".mov", ".webm"].includes(extension)
  ) {
    return "videos";
  }

  return "documents";
};

const getResourceTypeFromFile = (file) => inferResourceType(file);

/*
  Explicit categories such as study_notes and questions
  are preserved.

  However, a PDF uploaded into a generic documents category
  is automatically classified as PDF.
*/

const resolveResourceType = (requestedType, file) => {
  const requested = normalizeResourceType(requestedType);
  const detected = inferResourceType(file);

  if (
    requested &&
    !["documents", "pdf", "slides", "videos"].includes(requested)
  ) {
    return requested;
  }

  if (file && detected !== "documents") {
    return detected;
  }

  return requested || detected;
};

const isPdfResource = (resource) => {
  const type = clean(
    resource?.resource_type ||
    resource?.resourceType ||
    resource?.category
  ).toLowerCase();

  const mime = clean(
    resource?.file_type ||
    resource?.fileType ||
    resource?.mime_type ||
    resource?.mimeType
  ).toLowerCase();

  const filename = clean(
    resource?.file_name ||
    resource?.fileName ||
    resource?.original_name ||
    resource?.originalName
  ).toLowerCase();

  const fileUrl = clean(
    resource?.file_url ||
    resource?.fileUrl
  ).toLowerCase();

  return (
    type === "pdf" ||
    mime === "application/pdf" ||
    filename.endsWith(".pdf") ||
    fileUrl.split("?")[0].endsWith(".pdf")
  );
};

const serializeLessonResource = (resource) => {
  if (!resource) return null;

  const type = isPdfResource(resource)
    ? "pdf"
    : normalizeResourceType(resource.resource_type) ||
      "documents";

  const title =
    resource.title ||
    resource.file_name ||
    "Lesson resource";

  return {
    ...resource,

    id: resource.id,

    title,
    name: title,

    resourceType: type,
    resource_type: type,
    category: type,

    fileName: resource.file_name || "",
    file_name: resource.file_name || "",

    fileUrl: resource.file_url || "",
    file_url: resource.file_url || "",

    fileType: resource.file_type || "",
    file_type: resource.file_type || "",

    mimeType: resource.file_type || "",
    mime_type: resource.file_type || "",

    fileSize: Number(resource.file_size || 0),
    file_size: Number(resource.file_size || 0),

    externalUrl: resource.external_url || "",
    external_url: resource.external_url || "",

    content: resource.content || "",
  };
};

const serializeSlidePresentation = (presentation) => {
  let slides = presentation.slides || [];

  if (typeof slides === "string") {
    try {
      slides = JSON.parse(slides);
    } catch {
      slides = [];
    }
  }

  if (!Array.isArray(slides)) slides = [];

  return {
    id: `presentation:${presentation.id}`,
    presentation_id: presentation.id,
    presentationId: presentation.id,

    title: presentation.title || "Untitled presentation",
    name: presentation.title || "Untitled presentation",
    file_name: presentation.title || "Untitled presentation",

    resource_type: "slides",
    resourceType: "slides",
    category: "slides",

    file_url: "",
    fileUrl: "",

    file_type: "application/vnd.scholiqen.presentation",

    file_size: 0,
    content: "",
    external_url: "",

    subject: presentation.subject || "",
    grade: presentation.grade || "",
    topic: presentation.topic || "",

    theme: presentation.theme || "default",
    slides,
    slide_count: slides.length,

    status: presentation.status || "draft",

    created_at: presentation.created_at,
    updated_at: presentation.updated_at,
    published_at: presentation.published_at,

    attached_at: presentation.attached_at || null,

    is_slide_presentation: true,
  };
};

const removeUploadedFiles = (files = []) => {
  for (const file of files) {
    try {
      if (file?.path && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    } catch (error) {
      console.error("Unable to remove uploaded file:", error);
    }
  }
};

const removeResourceFile = (fileUrl) => {
  try {
    if (!fileUrl) return;

    const pathname = fileUrl.startsWith("http")
      ? new URL(fileUrl).pathname
      : fileUrl;

    const filename = path.basename(decodeURIComponent(pathname));

    const filePath = path.resolve(uploadDirectory, filename);

    if (
      filePath.startsWith(`${uploadDirectory}${path.sep}`) &&
      fs.existsSync(filePath)
    ) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error("Unable to remove resource file:", error);
  }
};

const isValidExternalUrl = (value) => {
  try {
    const parsed = new URL(value);

    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
};

/* =========================================================
   DATABASE INITIALIZATION
========================================================= */

let databaseReadyPromise = null;

const ensureTables = async () => {
  if (!databaseReadyPromise) {
    databaseReadyPromise = (async () => {
      /* LESSONS */

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_lessons (
          id SERIAL PRIMARY KEY,
          tutor_reference TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT DEFAULT '',
          content TEXT DEFAULT '',
          subject TEXT NOT NULL,
          class_name TEXT NOT NULL,
          grade TEXT DEFAULT '',
          topic TEXT DEFAULT '',
          instructions TEXT DEFAULT '',
          status TEXT NOT NULL DEFAULT 'published',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      const lessonColumns = [
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS tutor_reference TEXT`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS title TEXT`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS description TEXT DEFAULT ''`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS content TEXT DEFAULT ''`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS subject TEXT`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS class_name TEXT`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS grade TEXT DEFAULT ''`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS topic TEXT DEFAULT ''`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS instructions TEXT DEFAULT ''`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'published'`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
        `ALTER TABLE academy_lessons ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
      ];

      for (const query of lessonColumns) {
        await pool.query(query);
      }

      await pool.query(`
        UPDATE academy_lessons
        SET
          description = COALESCE(description, ''),
          content = COALESCE(content, ''),
          topic = COALESCE(topic, ''),
          instructions = COALESCE(instructions, ''),
          status = COALESCE(NULLIF(TRIM(status), ''), 'published'),
          grade = COALESCE(NULLIF(TRIM(grade), ''), class_name, ''),
          class_name = COALESCE(NULLIF(TRIM(class_name), ''), grade, '')
      `);

      /* LESSON RESOURCES */

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_lesson_resources (
          id SERIAL PRIMARY KEY,
          lesson_id INTEGER NOT NULL
            REFERENCES academy_lessons(id) ON DELETE CASCADE,
          tutor_reference TEXT,
          file_url TEXT,
          file_name TEXT,
          file_type TEXT DEFAULT '',
          file_size BIGINT DEFAULT 0,
          resource_type TEXT DEFAULT 'documents',
          title TEXT DEFAULT '',
          content TEXT DEFAULT '',
          external_url TEXT DEFAULT '',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      const resourceColumns = [
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS lesson_id INTEGER`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS tutor_reference TEXT`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS file_url TEXT`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS file_name TEXT`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS file_type TEXT DEFAULT ''`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS file_size BIGINT DEFAULT 0`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS resource_type TEXT DEFAULT 'documents'`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS title TEXT DEFAULT ''`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS content TEXT DEFAULT ''`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS external_url TEXT DEFAULT ''`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
        `ALTER TABLE academy_lesson_resources ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
      ];

      for (const query of resourceColumns) {
        await pool.query(query);
      }

      await pool.query(`
        ALTER TABLE academy_lesson_resources
        ALTER COLUMN file_url DROP NOT NULL
      `);

      await pool.query(`
        ALTER TABLE academy_lesson_resources
        ALTER COLUMN file_name DROP NOT NULL
      `);

      await pool.query(`
        UPDATE academy_lesson_resources
        SET
          resource_type = COALESCE(NULLIF(TRIM(resource_type), ''), 'documents'),
          title = COALESCE(NULLIF(TRIM(title), ''), file_name, ''),
          content = COALESCE(content, ''),
          external_url = COALESCE(external_url, '')
      `);

      /*
        REPAIR OLD PDF RECORDS.

        Some older uploads may have been stored as documents
        even though the actual file was a PDF.

        This corrects those records without changing other
        explicitly selected resource categories.
      */

      await pool.query(`
  UPDATE academy_lesson_resources
  SET
    resource_type = 'pdf',
    updated_at = NOW()
  WHERE
    (
      LOWER(COALESCE(file_type, '')) = 'application/pdf'
      OR LOWER(COALESCE(file_name, '')) LIKE '%.pdf'
      OR LOWER(COALESCE(file_url, '')) LIKE '%.pdf'
    )
    AND LOWER(COALESCE(resource_type, '')) IN (
      '',
      'documents',
      'document',
      'slides',
      'slide',
      'pdf'
    )
`);
      /* SLIDE PRESENTATIONS */

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_slide_presentations (
          id TEXT PRIMARY KEY,
          tutor_reference TEXT NOT NULL,
          title TEXT NOT NULL,
          subject TEXT NOT NULL,
          grade TEXT NOT NULL,
          topic TEXT DEFAULT '',
          theme TEXT DEFAULT 'default',
          slides JSONB NOT NULL DEFAULT '[]',
          status TEXT NOT NULL DEFAULT 'draft',
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          published_at TIMESTAMPTZ
        )
      `);

      /* LESSON / PRESENTATION CONNECTION */

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_lesson_slide_presentations (
          id BIGSERIAL PRIMARY KEY,
          lesson_id INTEGER NOT NULL
            REFERENCES academy_lessons(id) ON DELETE CASCADE,
          presentation_id TEXT NOT NULL,
          tutor_reference TEXT NOT NULL,
          created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (lesson_id, presentation_id)
        )
      `);

      /* PROGRESS */

      await pool.query(`
        CREATE TABLE IF NOT EXISTS academy_lesson_progress (
          id SERIAL PRIMARY KEY,
          lesson_id INTEGER NOT NULL
            REFERENCES academy_lessons(id) ON DELETE CASCADE,
          student_reference TEXT NOT NULL,
          completed BOOLEAN NOT NULL DEFAULT FALSE,
          is_completed BOOLEAN NOT NULL DEFAULT FALSE,
          completed_at TIMESTAMP NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE (lesson_id, student_reference)
        )
      `);

      const progressColumns = [
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS lesson_id INTEGER`,
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS student_reference TEXT`,
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS completed BOOLEAN DEFAULT FALSE`,
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE`,
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP NULL`,
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
        `ALTER TABLE academy_lesson_progress ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`,
      ];

      for (const query of progressColumns) {
        await pool.query(query);
      }

      await pool.query(`
        UPDATE academy_lesson_progress
        SET
          completed = COALESCE(completed, FALSE),
          is_completed = COALESCE(is_completed, completed, FALSE)
      `);

      /* INDEXES */

      const indexes = [
        `CREATE INDEX IF NOT EXISTS academy_lessons_tutor_reference_idx ON academy_lessons(tutor_reference)`,
        `CREATE INDEX IF NOT EXISTS academy_lessons_subject_idx ON academy_lessons(subject)`,
        `CREATE INDEX IF NOT EXISTS academy_lessons_class_name_idx ON academy_lessons(class_name)`,
        `CREATE INDEX IF NOT EXISTS academy_lessons_grade_idx ON academy_lessons(grade)`,
        `CREATE INDEX IF NOT EXISTS academy_lesson_resources_lesson_id_idx ON academy_lesson_resources(lesson_id)`,
        `CREATE INDEX IF NOT EXISTS academy_lesson_resources_type_idx ON academy_lesson_resources(resource_type)`,
        `CREATE INDEX IF NOT EXISTS academy_lesson_slide_presentations_lesson_idx ON academy_lesson_slide_presentations(lesson_id)`,
        `CREATE INDEX IF NOT EXISTS academy_lesson_slide_presentations_presentation_idx ON academy_lesson_slide_presentations(presentation_id)`,
        `CREATE INDEX IF NOT EXISTS academy_lesson_progress_lesson_id_idx ON academy_lesson_progress(lesson_id)`,
        `CREATE INDEX IF NOT EXISTS academy_lesson_progress_student_reference_idx ON academy_lesson_progress(student_reference)`,
      ];

      for (const query of indexes) {
        await pool.query(query);
      }

      console.log("Academy lesson database is ready.");
    })().catch((error) => {
      databaseReadyPromise = null;

      console.error(
        "Academy lesson database initialization error:",
        error
      );

      throw error;
    });
  }

  return databaseReadyPromise;
};

/* =========================================================
   TUTOR: GET ALL LESSONS
========================================================= */

router.get("/tutor/lessons", async (req, res) => {
  try {
    await ensureTables();

    const tutorReference = getTutorReference(req);

    if (!tutorReference) {
      return res.status(400).json({
        success: false,
        message: "Tutor reference is required.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        l.*,

        (
          COUNT(DISTINCT r.id) +
          COUNT(DISTINCT a.presentation_id)
        )::INTEGER AS resource_count,

        COUNT(DISTINCT r.id)::INTEGER
          AS normal_resource_count,

        COUNT(DISTINCT a.presentation_id)::INTEGER
          AS slides_count,

      COUNT(DISTINCT r.id) FILTER (
  WHERE
    LOWER(COALESCE(r.resource_type, '')) = 'pdf'
    OR LOWER(COALESCE(r.file_type, '')) = 'application/pdf'
    OR LOWER(COALESCE(r.file_name, '')) LIKE '%.pdf'
    OR LOWER(COALESCE(r.file_url, '')) LIKE '%.pdf'
)::INTEGER AS pdf_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'study_notes'
        )::INTEGER AS study_notes_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'questions'
        )::INTEGER AS questions_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'videos'
        )::INTEGER AS videos_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'games'
        )::INTEGER AS games_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'challenges'
        )::INTEGER AS challenges_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'assignments'
        )::INTEGER AS assignments_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'documents'
            AND NOT (
              LOWER(COALESCE(r.file_type, '')) = 'application/pdf'
              OR LOWER(COALESCE(r.file_name, '')) LIKE '%.pdf'
              OR LOWER(COALESCE(r.file_url, '')) LIKE '%.pdf'
            )
        )::INTEGER AS documents_count,

        COUNT(DISTINCT r.id) FILTER (
          WHERE LOWER(r.resource_type) = 'links'
        )::INTEGER AS links_count

      FROM academy_lessons l

      LEFT JOIN academy_lesson_resources r
        ON r.lesson_id = l.id

      LEFT JOIN academy_lesson_slide_presentations a
        ON a.lesson_id = l.id
        AND a.tutor_reference = l.tutor_reference

      WHERE l.tutor_reference = $1

      GROUP BY l.id

      ORDER BY l.created_at DESC
      `,
      [tutorReference]
    );

    return res.json({
      success: true,
      lessons: result.rows,
    });
  } catch (error) {
    console.error("GET TUTOR LESSONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load lessons.",
      error: error.message,
    });
  }
});

/* =========================================================
   TUTOR: GET ONE LESSON
========================================================= */

router.get("/tutor/lessons/:id", async (req, res) => {
  try {
    await ensureTables();

    const tutorReference = getTutorReference(req);
    const lessonId = req.params.id;

    if (!tutorReference || !isValidLessonId(lessonId)) {
      return res.status(400).json({
        success: false,
        message: !tutorReference
          ? "Tutor reference is required."
          : "A valid lesson ID is required.",
      });
    }
// Repair older resources that were saved without a tutor reference.
await pool.query(`
  UPDATE academy_lesson_resources r
  SET
    tutor_reference = l.tutor_reference,
    updated_at = NOW()
  FROM academy_lessons l
  WHERE r.lesson_id = l.id
    AND (
      r.tutor_reference IS NULL
      OR TRIM(r.tutor_reference) = ''
    )
`);
    const lessonResult = await pool.query(
      `
      SELECT *
      FROM academy_lessons
      WHERE id = $1
        AND tutor_reference = $2
      LIMIT 1
      `,
      [lessonId, tutorReference]
    );

    if (!lessonResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found.",
      });
    }

    const resourcesResult = await pool.query(
      `
      SELECT *
      FROM academy_lesson_resources
      WHERE lesson_id = $1
      ORDER BY created_at ASC, id ASC
      `,
      [lessonId]
    );

    const slidesResult = await pool.query(
      `
      SELECT
        p.*,
        a.created_at AS attached_at

      FROM academy_lesson_slide_presentations a

      INNER JOIN academy_slide_presentations p
        ON p.id = a.presentation_id

      WHERE a.lesson_id = $1
        AND a.tutor_reference = $2
        AND p.tutor_reference = $2

      ORDER BY a.created_at ASC, p.created_at ASC
      `,
      [lessonId, tutorReference]
    );

    const slidePresentations = slidesResult.rows.map(
      serializeSlidePresentation
    );

    const allResources = [
      ...resourcesResult.rows.map(serializeLessonResource),
      ...slidePresentations,
    ].sort(
      (a, b) =>
        new Date(a.created_at || 0).getTime() -
        new Date(b.created_at || 0).getTime()
    );

    return res.json({
      success: true,

      lesson: {
        ...lessonResult.rows[0],
        resources: allResources,
        slidePresentations,
        slides_count: slidePresentations.length,
        resource_count: allResources.length,
      },
    });
  } catch (error) {
    console.error("GET TUTOR LESSON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load lesson.",
      error: error.message,
    });
  }
});

/* =========================================================
   TUTOR: CREATE LESSON
========================================================= */

router.post(
  "/tutor/lessons",
  upload.array("files", MAX_FILES),
  async (req, res) => {
    let client;

    try {
      await ensureTables();

      const tutorReference = getTutorReference(req);

      if (!tutorReference) {
        removeUploadedFiles(req.files);

        return res.status(401).json({
          success: false,
          message: "Tutor reference is required.",
        });
      }

      const title = clean(req.body.title);
      const subject = clean(req.body.subject);
      const className = clean(req.body.className || req.body.grade);

      if (!title || !subject || !className) {
        removeUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: "Title, subject and class are required.",
        });
      }

      const status =
        clean(req.body.status).toLowerCase() === "published"
          ? "published"
          : "draft";

      client = await pool.connect();

      await client.query("BEGIN");

      const lessonResult = await client.query(
        `
        INSERT INTO academy_lessons (
          tutor_reference,
          title,
          subject,
          class_name,
          grade,
          topic,
          description,
          content,
          instructions,
          status,
          created_at,
          updated_at
        )
        VALUES ($1,$2,$3,$4,$4,$5,$6,$7,$8,$9,NOW(),NOW())
        RETURNING *
        `,
        [
          tutorReference,
          title,
          subject,
          className,
          clean(req.body.topic),
          clean(req.body.description),
          clean(req.body.content),
          clean(req.body.instructions),
          status,
        ]
      );

      const lesson = lessonResult.rows[0];
      const createdResources = [];

      for (const file of req.files || []) {
        const resourceType = getResourceTypeFromFile(file);

        const resourceResult = await client.query(
          `
          INSERT INTO academy_lesson_resources (
            lesson_id,
            tutor_reference,
            resource_type,
            title,
            content,
            file_name,
            file_url,
            file_type,
            file_size,
            external_url,
            created_at,
            updated_at
          )
          VALUES ($1,$2,$3,$4,'',$4,$5,$6,$7,'',NOW(),NOW())
          RETURNING *
          `,
          [
            lesson.id,
            tutorReference,
            resourceType,
            file.originalname,
            `/uploads/academy-lessons/${file.filename}`,
            file.mimetype,
            file.size,
          ]
        );

        createdResources.push(
          serializeLessonResource(resourceResult.rows[0])
        );
      }

      await client.query("COMMIT");

      return res.status(201).json({
        success: true,
        message: "Lesson created successfully.",
        lesson,
        resources: createdResources,
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      removeUploadedFiles(req.files);

      console.error("CREATE LESSON ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to create lesson.",
        error: error.message,
      });
    } finally {
      client?.release();
    }
  }
);

/* =========================================================
   TUTOR: UPDATE LESSON
========================================================= */

router.patch(
  "/tutor/lessons/:id",
  upload.array("files", MAX_FILES),
  async (req, res) => {
    let client;

    try {
      await ensureTables();

      const tutorReference = getTutorReference(req);
      const lessonId = req.params.id;

      if (!tutorReference || !isValidLessonId(lessonId)) {
        removeUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: !tutorReference
            ? "Tutor reference is required."
            : "Invalid lesson ID.",
        });
      }

      client = await pool.connect();

      const existingResult = await client.query(
        `
        SELECT *
        FROM academy_lessons
        WHERE id = $1
          AND tutor_reference = $2
        LIMIT 1
        `,
        [lessonId, tutorReference]
      );

      if (!existingResult.rows.length) {
        removeUploadedFiles(req.files);

        return res.status(404).json({
          success: false,
          message: "Lesson not found.",
        });
      }

      const existing = existingResult.rows[0];

      const title = clean(req.body.title) || existing.title;
      const subject = clean(req.body.subject) || existing.subject;

      const className =
        clean(req.body.className || req.body.grade) ||
        existing.class_name;

      const topic =
        req.body.topic !== undefined
          ? clean(req.body.topic)
          : existing.topic;

      const description =
        req.body.description !== undefined
          ? clean(req.body.description)
          : existing.description;

      const content =
        req.body.content !== undefined
          ? clean(req.body.content)
          : existing.content;

      const instructions =
        req.body.instructions !== undefined
          ? clean(req.body.instructions)
          : existing.instructions;

      const status =
        req.body.status !== undefined
          ? clean(req.body.status).toLowerCase()
          : existing.status;

      if (!["draft", "published", "archived"].includes(status)) {
        removeUploadedFiles(req.files);

        return res.status(400).json({
          success: false,
          message: "Invalid lesson status.",
        });
      }

      await client.query("BEGIN");

      const updatedResult = await client.query(
        `
        UPDATE academy_lessons
        SET
          title = $1,
          subject = $2,
          class_name = $3,
          grade = $3,
          topic = $4,
          description = $5,
          content = $6,
          instructions = $7,
          status = $8,
          updated_at = NOW()
        WHERE id = $9
          AND tutor_reference = $10
        RETURNING *
        `,
        [
          title,
          subject,
          className,
          topic,
          description,
          content,
          instructions,
          status,
          lessonId,
          tutorReference,
        ]
      );

      const uploadedResources = [];

      for (const file of req.files || []) {
        const resourceType = getResourceTypeFromFile(file);

        const resourceResult = await client.query(
          `
          INSERT INTO academy_lesson_resources (
            lesson_id,
            tutor_reference,
            resource_type,
            title,
            content,
            file_name,
            file_url,
            file_type,
            file_size,
            external_url,
            created_at,
            updated_at
          )
          VALUES ($1,$2,$3,$4,'',$4,$5,$6,$7,'',NOW(),NOW())
          RETURNING *
          `,
          [
            lessonId,
            tutorReference,
            resourceType,
            file.originalname,
            `/uploads/academy-lessons/${file.filename}`,
            file.mimetype,
            file.size,
          ]
        );

        uploadedResources.push(
          serializeLessonResource(resourceResult.rows[0])
        );
      }

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "Lesson updated successfully.",
        lesson: updatedResult.rows[0],
        uploadedResources,
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      removeUploadedFiles(req.files);

      console.error("UPDATE LESSON ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update lesson.",
        error: error.message,
      });
    } finally {
      client?.release();
    }
  }
);

/* =========================================================
   TUTOR: ADD RESOURCE TO LESSON
========================================================= */

router.post(
  "/tutor/lessons/:id/resources",
  upload.single("file"),
  async (req, res) => {
    try {
      await ensureTables();

      const tutorReference = getTutorReference(req);
      const lessonId = req.params.id;

      if (!tutorReference || !isValidLessonId(lessonId)) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(400).json({
          success: false,
          message: !tutorReference
            ? "Tutor reference is required."
            : "Invalid lesson ID.",
        });
      }

      const lessonResult = await pool.query(
        `
        SELECT id
        FROM academy_lessons
        WHERE id = $1
          AND tutor_reference = $2
        LIMIT 1
        `,
        [lessonId, tutorReference]
      );

      if (!lessonResult.rows.length) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(404).json({
          success: false,
          message: "Lesson not found.",
        });
      }

      const resourceType = resolveResourceType(
        req.body.resourceType ||
        req.body.resource_type ||
        req.body.category,
        req.file
      );

      if (!resourceType) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(400).json({
          success: false,
          message: "Invalid resource type.",
        });
      }

      const title =
        clean(req.body.title) ||
        req.file?.originalname ||
        "Untitled resource";

      const content = clean(req.body.content);

      const externalUrl = clean(
        req.body.externalUrl ||
        req.body.external_url ||
        req.body.url
      );

      if (!req.file && !content && !externalUrl) {
        return res.status(400).json({
          success: false,
          message: "Upload a file or provide resource content or a link.",
        });
      }

      if (externalUrl && !isValidExternalUrl(externalUrl)) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(400).json({
          success: false,
          message: "Please provide a valid HTTP or HTTPS link.",
        });
      }

      const fileUrl = req.file
        ? `/uploads/academy-lessons/${req.file.filename}`
        : "";

      const result = await pool.query(
        `
        INSERT INTO academy_lesson_resources (
          lesson_id,
          tutor_reference,
          resource_type,
          title,
          content,
          file_name,
          file_url,
          file_type,
          file_size,
          external_url,
          created_at,
          updated_at
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW())
        RETURNING *
        `,
        [
          lessonId,
          tutorReference,
          resourceType,
          title,
          content,
          req.file?.originalname || "",
          fileUrl,
          req.file?.mimetype || "",
          req.file?.size || 0,
          externalUrl,
        ]
      );

      return res.status(201).json({
        success: true,
        message: "Lesson resource added successfully.",
        resource: serializeLessonResource(result.rows[0]),
      });
    } catch (error) {
      if (req.file) removeUploadedFiles([req.file]);

      console.error("ADD LESSON RESOURCE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to add lesson resource.",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   TUTOR: UPDATE LESSON RESOURCE
========================================================= */

router.patch(
  "/tutor/lessons/:id/resources/:resourceId",
  upload.single("file"),
  async (req, res) => {
    try {
      await ensureTables();

      const tutorReference = getTutorReference(req);
      const { id: lessonId, resourceId } = req.params;

      if (
        !tutorReference ||
        !isValidLessonId(lessonId) ||
        !isValidLessonId(resourceId)
      ) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(400).json({
          success: false,
          message: "Tutor reference and valid IDs are required.",
        });
      }

      const existingResult = await pool.query(
        `
        SELECT *
        FROM academy_lesson_resources
        WHERE id = $1
          AND lesson_id = $2
          AND tutor_reference = $3
        LIMIT 1
        `,
        [resourceId, lessonId, tutorReference]
      );

      if (!existingResult.rows.length) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(404).json({
          success: false,
          message: "Resource not found.",
        });
      }

      const existing = existingResult.rows[0];

      const resourceType = resolveResourceType(
        req.body.resourceType ||
        req.body.resource_type ||
        existing.resource_type,
        req.file
      );

      if (!resourceType) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(400).json({
          success: false,
          message: "Invalid resource type.",
        });
      }

      const title =
        req.body.title !== undefined
          ? clean(req.body.title)
          : existing.title;

      const content =
        req.body.content !== undefined
          ? clean(req.body.content)
          : existing.content;

      const externalUrl =
        req.body.externalUrl !== undefined ||
        req.body.external_url !== undefined ||
        req.body.url !== undefined
          ? clean(
              req.body.externalUrl ||
              req.body.external_url ||
              req.body.url
            )
          : existing.external_url;

      if (externalUrl && !isValidExternalUrl(externalUrl)) {
        if (req.file) removeUploadedFiles([req.file]);

        return res.status(400).json({
          success: false,
          message: "Please provide a valid HTTP or HTTPS link.",
        });
      }

      const fileUrl = req.file
        ? `/uploads/academy-lessons/${req.file.filename}`
        : existing.file_url;

      const fileName = req.file
        ? req.file.originalname
        : existing.file_name;

      const fileType = req.file
        ? req.file.mimetype
        : existing.file_type;

      const fileSize = req.file
        ? req.file.size
        : existing.file_size;

      const result = await pool.query(
        `
        UPDATE academy_lesson_resources
        SET
          resource_type = $1,
          title = $2,
          content = $3,
          external_url = $4,
          file_url = $5,
          file_name = $6,
          file_type = $7,
          file_size = $8,
          updated_at = NOW()
        WHERE id = $9
          AND lesson_id = $10
          AND tutor_reference = $11
        RETURNING *
        `,
        [
          resourceType,
          title,
          content,
          externalUrl,
          fileUrl,
          fileName,
          fileType,
          fileSize,
          resourceId,
          lessonId,
          tutorReference,
        ]
      );

      if (req.file && existing.file_url) {
        removeResourceFile(existing.file_url);
      }

      return res.json({
        success: true,
        message: "Lesson resource updated successfully.",
        resource: serializeLessonResource(result.rows[0]),
      });
    } catch (error) {
      if (req.file) removeUploadedFiles([req.file]);

      console.error("UPDATE LESSON RESOURCE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update lesson resource.",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   TUTOR: DELETE LESSON RESOURCE
========================================================= */

router.delete(
  "/tutor/lessons/:id/resources/:resourceId",
  async (req, res) => {
    try {
      await ensureTables();

      const tutorReference = getTutorReference(req);
      const { id: lessonId, resourceId } = req.params;

      if (
        !tutorReference ||
        !isValidLessonId(lessonId) ||
        !isValidLessonId(resourceId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Tutor reference and valid IDs are required.",
        });
      }

      const result = await pool.query(
        `
        DELETE FROM academy_lesson_resources
        WHERE id = $1
          AND lesson_id = $2
          AND tutor_reference = $3
        RETURNING *
        `,
        [resourceId, lessonId, tutorReference]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Resource not found.",
        });
      }

      removeResourceFile(result.rows[0].file_url);

      return res.json({
        success: true,
        message: "Lesson resource deleted successfully.",
      });
    } catch (error) {
      console.error("DELETE LESSON RESOURCE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to delete lesson resource.",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   TUTOR: DELETE LESSON
========================================================= */

router.delete("/tutor/lessons/:id", async (req, res) => {
  try {
    await ensureTables();

    const tutorReference = getTutorReference(req);
    const lessonId = req.params.id;

    if (!tutorReference || !isValidLessonId(lessonId)) {
      return res.status(400).json({
        success: false,
        message: !tutorReference
          ? "Tutor reference is required."
          : "Invalid lesson ID.",
      });
    }

    const resourcesResult = await pool.query(
      `
      SELECT file_url
      FROM academy_lesson_resources
      WHERE lesson_id = $1
        AND tutor_reference = $2
      `,
      [lessonId, tutorReference]
    );

    const deleteResult = await pool.query(
      `
      DELETE FROM academy_lessons
      WHERE id = $1
        AND tutor_reference = $2
      RETURNING id
      `,
      [lessonId, tutorReference]
    );

    if (!deleteResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found.",
      });
    }

    for (const resource of resourcesResult.rows) {
      removeResourceFile(resource.file_url);
    }

    return res.json({
      success: true,
      message: "Lesson and its resources deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE LESSON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete lesson.",
      error: error.message,
    });
  }
});

/* =========================================================
   STUDENT: GET ALL PUBLISHED LESSONS
========================================================= */

router.get("/student/lessons", async (req, res) => {
  try {
    await ensureTables();

    const studentReference = getStudentReference(req);
    const subject = clean(req.query.subject);

    const className = clean(
      req.query.className ||
      req.query.class ||
      req.query.grade
    );

    const result = await pool.query(
      `
      SELECT
        l.*,

        COALESCE(resource_stats.normal_resource_count, 0)::INTEGER
          AS normal_resource_count,

        COALESCE(slide_stats.slides_count, 0)::INTEGER
          AS slides_count,

        (
          COALESCE(resource_stats.normal_resource_count, 0) +
          COALESCE(slide_stats.slides_count, 0)
        )::INTEGER AS resource_count,

        COALESCE(resource_stats.pdf_count, 0)::INTEGER
          AS pdf_count,

        COALESCE(resource_stats.study_notes_count, 0)::INTEGER
          AS study_notes_count,

        COALESCE(resource_stats.questions_count, 0)::INTEGER
          AS questions_count,

        COALESCE(resource_stats.videos_count, 0)::INTEGER
          AS videos_count,

        COALESCE(resource_stats.games_count, 0)::INTEGER
          AS games_count,

        COALESCE(resource_stats.challenges_count, 0)::INTEGER
          AS challenges_count,

        COALESCE(resource_stats.assignments_count, 0)::INTEGER
          AS assignments_count,

        COALESCE(resource_stats.documents_count, 0)::INTEGER
          AS documents_count,

        COALESCE(resource_stats.links_count, 0)::INTEGER
          AS links_count,

        CASE
          WHEN $3 = '' THEN FALSE
          ELSE COALESCE(
            progress.is_completed,
            progress.completed,
            FALSE
          )
        END AS is_completed,

        progress.completed_at

      FROM academy_lessons l

      LEFT JOIN LATERAL (
        SELECT
          COUNT(*) AS normal_resource_count,

          COUNT(*) FILTER (
            WHERE
              LOWER(COALESCE(r.resource_type, '')) = 'pdf'
              OR (
                (
                  LOWER(COALESCE(r.file_type, '')) = 'application/pdf'
                  OR LOWER(COALESCE(r.file_name, '')) LIKE '%.pdf'
                  OR LOWER(COALESCE(r.file_url, '')) LIKE '%.pdf'
                )
                AND LOWER(COALESCE(r.resource_type, '')) IN (
                  'documents',
                  'document'
                )
              )
          ) AS pdf_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'study_notes',
              'study-notes',
              'notes'
            )
          ) AS study_notes_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'questions',
              'question'
            )
          ) AS questions_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'videos',
              'video'
            )
          ) AS videos_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'games',
              'game'
            )
          ) AS games_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'challenges',
              'challenge'
            )
          ) AS challenges_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'assignments',
              'assignment'
            )
          ) AS assignments_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'documents',
              'document'
            )
            AND NOT (
              LOWER(COALESCE(r.file_type, '')) = 'application/pdf'
              OR LOWER(COALESCE(r.file_name, '')) LIKE '%.pdf'
              OR LOWER(COALESCE(r.file_url, '')) LIKE '%.pdf'
            )
          ) AS documents_count,

          COUNT(*) FILTER (
            WHERE LOWER(r.resource_type) IN (
              'links',
              'link'
            )
          ) AS links_count

        FROM academy_lesson_resources r
        WHERE r.lesson_id = l.id
      ) resource_stats ON TRUE

      LEFT JOIN LATERAL (
        SELECT COUNT(*) AS slides_count

        FROM academy_lesson_slide_presentations lp

        INNER JOIN academy_slide_presentations p
          ON p.id = lp.presentation_id

        WHERE lp.lesson_id = l.id
          AND p.status = 'published'
          AND p.tutor_reference = l.tutor_reference
      ) slide_stats ON TRUE

      LEFT JOIN academy_lesson_progress progress
        ON progress.lesson_id = l.id
        AND progress.student_reference = NULLIF($3, '')

      WHERE LOWER(COALESCE(l.status, '')) = 'published'

        AND (
          $1 = ''
          OR LOWER(TRIM(l.subject)) = LOWER(TRIM($1))
        )

        AND (
          $2 = ''
          OR LOWER(TRIM(l.class_name)) = LOWER(TRIM($2))
          OR LOWER(TRIM(l.grade)) = LOWER(TRIM($2))
        )

      ORDER BY l.created_at DESC
      `,
      [subject, className, studentReference || ""]
    );

    const lessons = result.rows.map((lesson) => ({
      ...lesson,

      resource_counts: {
        pdf: Number(lesson.pdf_count || 0),
        study_notes: Number(lesson.study_notes_count || 0),
        questions: Number(lesson.questions_count || 0),
        videos: Number(lesson.videos_count || 0),
        games: Number(lesson.games_count || 0),
        challenges: Number(lesson.challenges_count || 0),
        assignments: Number(lesson.assignments_count || 0),
        documents: Number(lesson.documents_count || 0),
        links: Number(lesson.links_count || 0),
        slides: Number(lesson.slides_count || 0),
      },
    }));

    return res.json({
      success: true,
      lessons,
      total: lessons.length,
    });
  } catch (error) {
    console.error("STUDENT LIST LESSONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load lessons.",
      error: error.message,
    });
  }
});

/* =========================================================
   STUDENT: GET ONE PUBLISHED LESSON WITH RESOURCES
========================================================= */

router.get("/student/lessons/:id", async (req, res) => {
  try {
    await ensureTables();

    const lessonId = req.params.id;
    const studentReference = getStudentReference(req);

    if (!isValidLessonId(lessonId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson ID.",
      });
    }

    const lessonResult = await pool.query(
      `
      SELECT *
      FROM academy_lessons
      WHERE id = $1
        AND LOWER(COALESCE(status, '')) = 'published'
      LIMIT 1
      `,
      [lessonId]
    );

    if (!lessonResult.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found or not published.",
      });
    }

    const lesson = lessonResult.rows[0];

    /* NORMAL UPLOADED RESOURCES */

    const resourcesResult = await pool.query(
      `
      SELECT *
      FROM academy_lesson_resources
      WHERE lesson_id = $1
        AND tutor_reference = $2
      ORDER BY created_at ASC, id ASC
      `,
      [lessonId, lesson.tutor_reference]
    );

    const resources = resourcesResult.rows.map(
      serializeLessonResource
    );

    /* PUBLISHED SLIDE PRESENTATIONS */

    const slidesResult = await pool.query(
      `
      SELECT
        p.*,
        lp.created_at AS attached_at

      FROM academy_lesson_slide_presentations lp

      INNER JOIN academy_slide_presentations p
        ON p.id = lp.presentation_id

      WHERE lp.lesson_id = $1
        AND lp.tutor_reference = $2
        AND p.tutor_reference = $2
        AND LOWER(COALESCE(p.status, '')) = 'published'

      ORDER BY lp.created_at ASC
      `,
      [lessonId, lesson.tutor_reference]
    );

    const slides = slidesResult.rows.map((presentation) => {
      const serialized = serializeSlidePresentation(presentation);

      return {
        ...serialized,

        id: presentation.id,

        title: presentation.title || "Lesson slides",
        name: presentation.title || "Lesson slides",

        resourceType: "slides",
        resource_type: "slides",
        category: "slides",

        presentationId: presentation.id,
        presentation_id: presentation.id,

        slides: serialized.slides,
        status: presentation.status,
      };
    });

    /* COMBINE RESOURCES */

    const allResources = [
      ...resources,
      ...slides,
    ].sort((a, b) => {
      return (
        new Date(a.created_at || 0).getTime() -
        new Date(b.created_at || 0).getTime()
      );
    });

    /* RESOURCE COUNTS */

    const countByType = {
      pdf: 0,
      study_notes: 0,
      questions: 0,
      videos: 0,
      games: 0,
      challenges: 0,
      assignments: 0,
      documents: 0,
      links: 0,
      slides: 0,
    };

    for (const resource of allResources) {
      const type = clean(
        resource.resourceType ||
        resource.resource_type ||
        resource.category
      ).toLowerCase();

      if (resource.is_slide_presentation || resource.presentationId) {
        countByType.slides++;
      } else if (isPdfResource(resource)) {
        countByType.pdf++;
      } else if (
        ["slide", "slides"].includes(type)
      ) {
        countByType.slides++;
      } else if (
        ["study-notes", "notes", "study_notes"].includes(type)
      ) {
        countByType.study_notes++;
      } else if (
        ["question", "questions"].includes(type)
      ) {
        countByType.questions++;
      } else if (
        ["video", "videos"].includes(type)
      ) {
        countByType.videos++;
      } else if (
        ["game", "games"].includes(type)
      ) {
        countByType.games++;
      } else if (
        ["challenge", "challenges"].includes(type)
      ) {
        countByType.challenges++;
      } else if (
        ["assignment", "assignments"].includes(type)
      ) {
        countByType.assignments++;
      } else if (
        ["document", "documents"].includes(type)
      ) {
        countByType.documents++;
      } else if (
        ["link", "links"].includes(type)
      ) {
        countByType.links++;
      } else if (
        Object.prototype.hasOwnProperty.call(countByType, type)
      ) {
        countByType[type]++;
      }
    }

    /* STUDENT PROGRESS */

    let progress = null;

    if (studentReference) {
      const progressResult = await pool.query(
        `
        SELECT *
        FROM academy_lesson_progress
        WHERE lesson_id = $1
          AND student_reference = $2
        LIMIT 1
        `,
        [lessonId, studentReference]
      );

      progress = progressResult.rows[0] || null;
    }

    const isCompleted = Boolean(
      progress?.is_completed ?? progress?.completed ?? false
    );

    return res.json({
      success: true,

      lesson: {
        ...lesson,

        resources: allResources,

        normal_resource_count: resources.length,
        slides_count: slides.length,
        resource_count: allResources.length,

        pdf_count: countByType.pdf,

        resource_counts: countByType,

        is_completed: isCompleted,
        completed: isCompleted,

        completed_at: progress?.completed_at || null,
        progress,
      },

      resources: allResources,
      resource_counts: countByType,

      normal_resource_count: resources.length,
      slides_count: slides.length,
      resource_count: allResources.length,

      progress,
    });
  } catch (error) {
    console.error("STUDENT GET LESSON ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load lesson details.",
      error: error.message,
    });
  }
});

/* =========================================================
   STUDENT: MARK LESSON AS COMPLETED
========================================================= */

router.patch(
  "/student/lessons/:id/complete",
  async (req, res) => {
    try {
      await ensureTables();

      const studentReference = getStudentReference(req);
      const lessonId = req.params.id;

      if (!studentReference) {
        return res.status(401).json({
          success: false,
          message: "Student reference is required.",
        });
      }

      if (!isValidLessonId(lessonId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lesson ID.",
        });
      }

      const lessonResult = await pool.query(
        `
        SELECT id
        FROM academy_lessons
        WHERE id = $1
          AND LOWER(COALESCE(status, '')) = 'published'
        LIMIT 1
        `,
        [lessonId]
      );

      if (!lessonResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Published lesson not found.",
        });
      }

      const result = await pool.query(
        `
        INSERT INTO academy_lesson_progress (
          lesson_id,
          student_reference,
          is_completed,
          completed,
          completed_at,
          created_at,
          updated_at
        )
        VALUES ($1,$2,TRUE,TRUE,NOW(),NOW(),NOW())

        ON CONFLICT (lesson_id, student_reference)

        DO UPDATE SET
          is_completed = TRUE,
          completed = TRUE,
          completed_at = NOW(),
          updated_at = NOW()

        RETURNING *
        `,
        [lessonId, studentReference]
      );

      return res.json({
        success: true,
        message: "Lesson marked as completed.",
        progress: result.rows[0],
      });
    } catch (error) {
      console.error("COMPLETE LESSON ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update lesson progress.",
        error: error.message,
      });
    }
  }
);

/* =========================================================
   STUDENT: MARK LESSON AS INCOMPLETE
========================================================= */

router.patch(
  "/student/lessons/:id/incomplete",
  async (req, res) => {
    try {
      await ensureTables();

      const studentReference = getStudentReference(req);
      const lessonId = req.params.id;

      if (!studentReference) {
        return res.status(401).json({
          success: false,
          message: "Student reference is required.",
        });
      }

      if (!isValidLessonId(lessonId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lesson ID.",
        });
      }

      const lessonResult = await pool.query(
        `
        SELECT id
        FROM academy_lessons
        WHERE id = $1
          AND LOWER(COALESCE(status, '')) = 'published'
        LIMIT 1
        `,
        [lessonId]
      );

      if (!lessonResult.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Published lesson not found.",
        });
      }

      const result = await pool.query(
        `
        INSERT INTO academy_lesson_progress (
          lesson_id,
          student_reference,
          is_completed,
          completed,
          completed_at,
          created_at,
          updated_at
        )
        VALUES ($1,$2,FALSE,FALSE,NULL,NOW(),NOW())

        ON CONFLICT (lesson_id, student_reference)

        DO UPDATE SET
          is_completed = FALSE,
          completed = FALSE,
          completed_at = NULL,
          updated_at = NOW()

        RETURNING *
        `,
        [lessonId, studentReference]
      );

      return res.json({
        success: true,
        message: "Lesson marked as incomplete.",
        progress: result.rows[0],
      });
    } catch (error) {
      console.error("INCOMPLETE LESSON ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to update lesson progress.",
        error: error.message,
      });
    }
  }
);


/* =========================================================
   STUDENT: GET ONE LESSON RESOURCE
========================================================= */

router.get(
  "/student/lesson-resources/:resourceId",
  async (req, res) => {
    try {
      await ensureTables();

      const { resourceId } = req.params;

      if (!isValidLessonId(resourceId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource ID.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          r.*,
          l.title AS lesson_title,
          l.subject,
          l.class_name,
          l.grade,
          l.topic,
          l.status AS lesson_status
        FROM academy_lesson_resources r
        INNER JOIN academy_lessons l
          ON l.id = r.lesson_id
        WHERE r.id = $1
          AND LOWER(COALESCE(l.status, '')) = 'published'
        LIMIT 1
        `,
        [resourceId]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Published lesson resource not found.",
        });
      }

      return res.json({
        success: true,
        resource: serializeLessonResource(result.rows[0]),
      });
    } catch (error) {
      console.error("STUDENT GET LESSON RESOURCE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to load lesson resource.",
      });
    }
  }
);


/* =========================================================
   STUDENT: STREAM UPLOADED LESSON PDF
========================================================= */

router.get(
  "/student/lesson-resources/:resourceId/content",
  async (req, res) => {
    try {
      await ensureTables();

      const { resourceId } = req.params;

      if (!isValidLessonId(resourceId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource ID.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          r.id,
          r.file_url,
          r.file_name,
          r.file_type,
          r.resource_type
        FROM academy_lesson_resources r
        INNER JOIN academy_lessons l
          ON l.id = r.lesson_id
        WHERE r.id = $1
          AND LOWER(COALESCE(l.status, '')) = 'published'
        LIMIT 1
        `,
        [resourceId]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Published lesson resource not found.",
        });
      }

      const resource = result.rows[0];

      if (!isPdfResource(resource)) {
        return res.status(400).json({
          success: false,
          message: "This lesson resource is not a PDF.",
        });
      }

      const fileUrl = clean(resource.file_url);

      if (!fileUrl) {
        return res.status(404).json({
          success: false,
          message: "The PDF file URL is missing.",
        });
      }

      const filename = path.basename(
        decodeURIComponent(
          fileUrl.split("?")[0].split("#")[0]
        )
      );

      const filePath = path.resolve(uploadDirectory, filename);

      if (
        !filePath.startsWith(`${uploadDirectory}${path.sep}`) ||
        !fs.existsSync(filePath)
      ) {
        return res.status(404).json({
          success: false,
          message: "The uploaded PDF file could not be found.",
        });
      }

      // Read the original PDF without modifying its bytes.
      const pdfBuffer = await fs.promises.readFile(filePath);

      // Search the beginning of the file for a PDF signature.
      // Some valid PDFs contain whitespace before %PDF-.
      const headerArea = pdfBuffer
        .subarray(0, Math.min(pdfBuffer.length, 1024))
        .toString("latin1");

      if (!headerArea.includes("%PDF-")) {
        return res.status(415).json({
          success: false,
          message: "The uploaded file does not contain a valid PDF signature.",
        });
      }

      res.status(200);

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `inline; filename="${path.basename(
          resource.file_name || `lesson-${resource.id}.pdf`
        ).replace(/["\r\n]/g, "")}"`
      );

      res.setHeader("Content-Length", pdfBuffer.length);

      res.setHeader("Cache-Control", "private, no-store");

      res.setHeader("X-Content-Type-Options", "nosniff");

      return res.end(pdfBuffer);

    } catch (error) {
      console.error("STUDENT LESSON PDF ERROR:", error);

      if (!res.headersSent) {
        return res.status(500).json({
          success: false,
          message: "Unable to open this lesson PDF.",
          error: error.message,
        });
      }

      return res.end();
    }
  }
);
/* =========================================================
   STUDENT: OPEN UPLOADED POWERPOINT AS PDF FOR PDF.JS
========================================================= */

router.get(
  "/student/lesson-resources/:resourceId/powerpoint-pdf",
  async (req, res) => {
    try {
      await ensureTables();

      const { resourceId } = req.params;

      if (!isValidLessonId(resourceId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resource ID.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          r.id,
          r.lesson_id,
          r.file_url,
          r.file_name,
          r.file_type,
          r.resource_type,
          l.status AS lesson_status

        FROM academy_lesson_resources r

        INNER JOIN academy_lessons l
          ON l.id = r.lesson_id

        WHERE r.id = $1
          AND LOWER(COALESCE(l.status, '')) = 'published'
          AND LOWER(COALESCE(r.resource_type, '')) = 'slides'

        LIMIT 1
        `,
        [resourceId]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Published PowerPoint resource not found.",
        });
      }

      const resource = result.rows[0];

      const sourcePath = getPowerPointSourcePath(resource.file_url);
      const extension = path.extname(sourcePath || "").toLowerCase();

      if (![".ppt", ".pptx"].includes(extension)) {
        return res.status(400).json({
          success: false,
          message: "This resource is not a PowerPoint presentation.",
        });
      }

      const pdfPath = await convertPowerPointToPdf(resource);

      res.setHeader("Content-Type", "application/pdf");

      res.setHeader(
        "Content-Disposition",
        `inline; filename="presentation-${resource.id}.pdf"`
      );

      res.setHeader("Cache-Control", "private, no-store");

      return res.sendFile(pdfPath);
    } catch (error) {
      console.error("STUDENT POWERPOINT PREVIEW ERROR:", error);

      return res.status(500).json({
        success: false,
        message:
          error.message ||
          "Unable to convert this PowerPoint presentation.",
      });
    }
  }
);

/* =========================================================
   MULTER ERROR HANDLER
========================================================= */

router.use((error, req, res, next) => {
  if (!error) return next();

  if (
    error instanceof multer.MulterError ||
    error.code === "LIMIT_FILE_SIZE" ||
    error.code === "LIMIT_FILE_COUNT"
  ) {
    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "The uploaded file is too large or too many files were selected.",
    });
  }

  console.error("ACADEMY LESSON ROUTE ERROR:", error);

  return res.status(500).json({
    success: false,
    message:
      error.message ||
      "An error occurred while processing the lesson request.",
  });
});

/* =========================================================
   EXPORT
========================================================= */

export default router;
