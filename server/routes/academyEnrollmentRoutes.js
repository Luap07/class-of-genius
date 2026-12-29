
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import pool from "../lib/db.js";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const router = express.Router();

router.use(express.json());
router.use(express.urlencoded({ extended: true }));

/* ============================================================
   BASIC HELPERS
============================================================ */

const clean = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim();
};

const firstValue = (...values) => {
  for (const value of values) {
    const cleaned = clean(value);
    if (cleaned) return cleaned;
  }
  return "";
};

const parseJsonValue = (value, fallback = []) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  if (Array.isArray(value)) return value;
  if (typeof value === "object") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const uniqueStrings = (values = []) => {
  const result = [];
  const seen = new Set();

  for (const value of values) {
    const cleaned = clean(value);
    if (!cleaned) continue;

    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(cleaned);
  }

  return result;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STUDENT_PROFILE_UPLOAD_DIR = path.join(
  __dirname,
  "../uploads/student-profiles"
);

fs.mkdirSync(STUDENT_PROFILE_UPLOAD_DIR, {
  recursive: true,
});

/* ============================================================
   PROFILE PHOTO UPLOAD CONFIGURATION
============================================================ */

const profileImageStorage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, STUDENT_PROFILE_UPLOAD_DIR);
  },

  filename: (req, file, callback) => {
    const extensionMap = {
      "image/jpeg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
    };

    const extension = extensionMap[file.mimetype];

    if (!extension) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    callback(
      null,
      `student-${crypto.randomUUID()}${extension}`
    );
  },
});

const uploadStudentProfileImage = multer({
  storage: profileImageStorage,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only JPG, PNG and WEBP images are allowed.")
      );
    }

    callback(null, true);
  },
});

/* ============================================================
   SUBJECT HELPERS
============================================================ */

const SUBJECT_ALIASES = {
  "english studies": "English Language",
  "english study": "English Language",
  english: "English Language",
  maths: "Mathematics",
  math: "Mathematics",
  "basic science": "Basic Science",
  "basic technology": "Basic Technology",
  "social studies": "Social Studies",
  "civic education": "Civic Education",
  "computer studies": "Computer Studies",
  ict: "Computer Studies",
  "christian religious studies": "Christian Religious Studies",
  crs: "Christian Religious Studies",
  "islamic religious studies": "Islamic Religious Studies",
  irs: "Islamic Religious Studies",
  "home economics": "Home Economics",
  "agricultural science": "Agricultural Science",
  "physical health education": "Physical and Health Education",
  phe: "Physical and Health Education",
  "cultural and creative arts": "Cultural and Creative Arts",
  cca: "Cultural and Creative Arts",
  "business studies": "Business Studies",
  "literature in english": "Literature in English",
  "further mathematics": "Further Mathematics",
  economics: "Economics",
  biology: "Biology",
  chemistry: "Chemistry",
  physics: "Physics",
  geography: "Geography",
  government: "Government",
  commerce: "Commerce",
  accounting: "Accounting",
  "data processing": "Data Processing",
  "food and nutrition": "Food and Nutrition",
};

const normalizeSubject = (value) => {
  const subject = clean(value).replace(/\s+/g, " ");
  if (!subject) return "";

  return (
    SUBJECT_ALIASES[subject.toLowerCase()] ||
    subject
  );
};

const subjectsMatch = (a, b) => {
  const first = normalizeSubject(a);
  const second = normalizeSubject(b);

  if (!first || !second) return false;

  return first.toLowerCase() === second.toLowerCase();
};

/* ============================================================
   CLASS HELPERS
============================================================ */

const normalizeClass = (value) => {
  return clean(value).replace(/\s+/g, " ");
};

const normalizeClassKey = (value) => {
  return normalizeClass(value).toLowerCase();
};

const classesMatch = (a, b) => {
  const first = normalizeClassKey(a);
  const second = normalizeClassKey(b);

  if (!first || !second) return false;

  return first === second;
};

/* ============================================================
   JWT
============================================================ */

const getJwtSecret = () => {
  return (
    process.env.JWT_SECRET?.trim() ||
    "scholiqen-development-secret"
  );
};

const getBearerToken = (req) => {
  const authorization = req.headers.authorization || "";

  if (authorization.startsWith("Bearer ")) {
    return clean(authorization.substring(7));
  }

  return firstValue(
    req.headers["x-academy-token"],
    req.headers["x-auth-token"]
  );
};

/* ============================================================
   ENROLLMENT TABLE DISCOVERY
============================================================ */

const POSSIBLE_ENROLLMENT_TABLES = [
  "public.academy_student_enrollments",
  "public.academy_student_enrollment",
  "public.student_enrollments",
  "public.student_enrollment",
];

const findEnrollmentTable = async () => {
  for (const table of POSSIBLE_ENROLLMENT_TABLES) {
    const [schema, tableName] = table.split(".");

    const result = await pool.query(
      `
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = $1
          AND table_name = $2
      ) AS exists
      `,
      [schema, tableName]
    );

    if (result.rows[0]?.exists) {
      return table;
    }
  }

  return null;
};

/* ============================================================
   TABLE COLUMNS
============================================================ */

const getTableColumns = async (table) => {
  if (!table) return [];

  const [schema, tableName] = table.split(".");

  const result = await pool.query(
    `
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = $1
      AND table_name = $2
    ORDER BY ordinal_position
    `,
    [schema, tableName]
  );

  return result.rows.map((row) => row.column_name);
};

/* ============================================================
   ENSURE PASSWORD COLUMNS
============================================================ */

const ensurePasswordColumns = async (table) => {
  if (!table) return;

  await pool.query(`
    ALTER TABLE ${table}
    ADD COLUMN IF NOT EXISTS password_hash TEXT
  `);

  await pool.query(`
    ALTER TABLE ${table}
    ADD COLUMN IF NOT EXISTS password_updated_at TIMESTAMP
  `);
};

/* ============================================================
   ENSURE STUDENT PROFILE COLUMNS
============================================================ */

const ensureStudentProfileColumns = async (table) => {
  if (!table) {
    throw new Error("Student enrollment table not found.");
  }

  await pool.query(`
    ALTER TABLE ${table}
      ADD COLUMN IF NOT EXISTS address TEXT,
      ADD COLUMN IF NOT EXISTS school TEXT,
      ADD COLUMN IF NOT EXISTS profile_image_url TEXT,
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()
  `);
};

/* ============================================================
   STUDENT IDENTIFIER COLUMNS
============================================================ */

const getStudentIdentifierColumns = (columns) => {
  const possible = [
    "student_id",
    "studentId",
    "enrollment_id",
    "enrollmentId",
    "enrollment_reference",
    "enrollmentReference",
    "reference",
    "student_enrollment_id",
    "id",
  ];

  return possible.filter((column) => columns.includes(column));
};

/* ============================================================
   FIND STUDENT ENROLLMENT
============================================================ */

const findStudentEnrollment = async ({
  table,
  columns,
  studentId,
  enrollmentId,
  email,
}) => {
  if (!table || !columns?.length) return null;

  const identifiers = uniqueStrings([
    studentId,
    enrollmentId,
  ]);

  const identifierColumns =
    getStudentIdentifierColumns(columns);

  if (identifiers.length && identifierColumns.length) {
    for (const identifier of identifiers) {
      for (const column of identifierColumns) {
        const result = await pool.query(
          `
          SELECT *
          FROM ${table}
          WHERE CAST("${column}" AS TEXT) = $1
          LIMIT 1
          `,
          [identifier]
        );

        if (result.rows.length) {
          return result.rows[0];
        }
      }
    }
  }

  const emailColumns = [
    "email",
    "student_email",
    "studentEmail",
  ].filter((column) => columns.includes(column));

  const normalizedEmail = clean(email).toLowerCase();

  if (normalizedEmail && emailColumns.length) {
    for (const column of emailColumns) {
      const result = await pool.query(
        `
        SELECT *
        FROM ${table}
        WHERE LOWER(TRIM(CAST("${column}" AS TEXT))) = $1
        LIMIT 1
        `,
        [normalizedEmail]
      );

      if (result.rows.length) {
        return result.rows[0];
      }
    }
  }

  return null;
};

/* ============================================================
   STUDENT SUBJECT EXTRACTION
============================================================ */

const getSubjectsFromEnrollment = (student, columns) => {
  const possibleColumns = [
    "subjects",
    "subject",
    "student_subjects",
    "studentSubjects",
    "selected_subjects",
    "selectedSubjects",
    "registered_subjects",
    "registeredSubjects",
    "course_subjects",
    "courseSubjects",
  ];

  for (const column of possibleColumns) {
    if (!columns.includes(column)) continue;

    const raw = student[column];

    if (
      raw === undefined ||
      raw === null ||
      raw === ""
    ) {
      continue;
    }

    let values = [];

    if (Array.isArray(raw)) {
      values = raw;
    } else if (typeof raw === "object") {
      values = Object.values(raw);
    } else {
      const parsed = parseJsonValue(raw, null);

      if (Array.isArray(parsed)) {
        values = parsed;
      } else {
        values = String(raw)
          .split(",")
          .map((item) => item.trim());
      }
    }

    const subjects = values
      .map((item) => {
        if (typeof item === "string") {
          return normalizeSubject(item);
        }

        if (item && typeof item === "object") {
          return normalizeSubject(
            firstValue(
              item.subject,
              item.subject_name,
              item.subjectName,
              item.name,
              item.title
            )
          );
        }

        return "";
      })
      .filter(Boolean);

    if (subjects.length) {
      return uniqueStrings(subjects);
    }
  }

  return [];
};

/* ============================================================
   STUDENT CLASS
============================================================ */

const getStudentClass = (student, columns) => {
  const possibleColumns = [
    "grade",
    "class",
    "current_class",
    "currentClass",
    "student_class",
    "studentClass",
    "school_class",
    "schoolClass",
    "level",
    "class_level",
    "classLevel",
    "academic_level",
    "academicLevel",
  ];

  for (const column of possibleColumns) {
    if (!columns.includes(column)) continue;

    const value = normalizeClass(student[column]);
    if (value) return value;
  }

  return "";
};

/* ============================================================
   STUDENT SCHOOL LEVEL
============================================================ */

const getStudentSchoolLevel = (student, columns) => {
  const possibleColumns = [
    "school_level",
    "schoolLevel",
    "education_level",
    "educationLevel",
    "programme_level",
    "programmeLevel",
    "level",
  ];

  for (const column of possibleColumns) {
    if (!columns.includes(column)) continue;

    const value = clean(student[column]);
    if (value) return value;
  }

  return "";
};

/* ============================================================
   TUTOR ASSIGNMENT SUBJECTS
============================================================ */

const getSubjectsFromTutorAssignments = async (
  studentClass
) => {
  if (!studentClass) return [];

  try {
    const result = await pool.query(
      `
      SELECT assignments
      FROM academy_tutor_applications
      WHERE
        application_status = 'verified'
        OR account_status = 'verified'
      `
    );

    const subjects = [];

    for (const row of result.rows) {
      const assignments = parseJsonValue(
        row.assignments,
        []
      );

      if (!Array.isArray(assignments)) continue;

      for (const assignment of assignments) {
        if (
          !assignment ||
          typeof assignment !== "object"
        ) {
          continue;
        }

        const assignedClass = firstValue(
          assignment.class,
          assignment.class_name,
          assignment.className,
          assignment.grade,
          assignment.level
        );

        const assignedSubject = firstValue(
          assignment.subject,
          assignment.subject_name,
          assignment.subjectName,
          assignment.subject_title,
          assignment.subjectTitle
        );

        if (
          classesMatch(assignedClass, studentClass) &&
          assignedSubject
        ) {
          subjects.push(normalizeSubject(assignedSubject));
        }
      }
    }

    return uniqueStrings(subjects);
  } catch (error) {
    console.error(
      "TUTOR ASSIGNMENT SUBJECT ERROR:",
      error
    );

    return [];
  }
};

/* ============================================================
   BUILD STUDENT SUBJECTS
============================================================ */

const buildStudentSubjects = (subjects, studentClass) => {
  return uniqueStrings(subjects).map(
    (subject, index) => ({
      id: `student-subject-${index + 1}`,
      subject,
      name: subject,
      title: subject,
      class: studentClass,
      grade: studentClass,
      className: studentClass,
      progress: 0,
      lessons: 0,
      completedLessons: 0,
      tasks: 0,
      completedTasks: 0,
    })
  );
};

/* ============================================================
   SERIALIZE ENROLLMENT
============================================================ */

const serializeEnrollment = (row) => {
  if (!row) return null;

  const firstName = firstValue(
    row.first_name,
    row.firstName,
    row.firstname
  );

  const lastName = firstValue(
    row.last_name,
    row.lastName,
    row.lastname
  );

  const fullName = firstValue(
    row.full_name,
    row.fullName,
    `${firstName} ${lastName}`.trim(),
    row.name
  );

  const email = firstValue(
    row.email,
    row.student_email,
    row.studentEmail
  );

  const studentId = firstValue(
    row.student_id,
    row.studentId,
    row.enrollment_id,
    row.enrollmentId,
    row.id
  );

  const enrollmentId = firstValue(
    row.enrollment_id,
    row.enrollmentId,
    row.id
  );

  const studentReference = firstValue(
    row.student_reference,
    row.studentReference,
    row.student_reference_number,
    row.studentReferenceNumber,
    row.enrollment_reference,
    row.enrollmentReference,
    row.reference,
    row.reference_number,
    row.referenceNumber,
    row.admission_number,
    row.admissionNumber
  );

  const grade = firstValue(
    row.grade,
    row.class,
    row.current_class,
    row.currentClass,
    row.student_class,
    row.studentClass,
    row.school_class,
    row.schoolClass,
    row.level
  );

  const schoolLevel = firstValue(
    row.school_level,
    row.schoolLevel,
    row.education_level,
    row.educationLevel,
    row.programme_level,
    row.programmeLevel
  );

  const address = firstValue(
    row.address,
    row.home_address,
    row.homeAddress
  );

  const school = firstValue(
    row.school,
    row.school_name,
    row.schoolName
  );

  const profileImage = firstValue(
    row.profile_image_url,
    row.profileImageUrl,
    row.profileImage,
    row.avatar_url,
    row.avatar
  );

  return {
    ...row,

    id: row.id,

    userType: "student",
    user_type: "student",

    studentId,
    student_id: studentId,

    enrollmentId,
    enrollment_id: enrollmentId,

    studentReference,
    student_reference: studentReference,
    studentRef: studentReference,
    student_ref: studentReference,
    reference: studentReference,

    firstName,
    first_name: firstName,

    lastName,
    last_name: lastName,

    fullName,
    full_name: fullName,

    email,

    phone: firstValue(
      row.phone,
      row.phone_number,
      row.phoneNumber
    ),

    date_of_birth: firstValue(
      row.date_of_birth,
      row.dateOfBirth,
      row.dob
    ),

    dateOfBirth: firstValue(
      row.date_of_birth,
      row.dateOfBirth,
      row.dob
    ),

    gender: clean(row.gender),

    address,
    home_address: address,
    homeAddress: address,

    school,
    school_name: school,
    schoolName: school,

    profile_image_url: profileImage,
    profileImageUrl: profileImage,
    profileImage,
    avatar: profileImage,
    avatar_url: profileImage,

    grade,
    class: grade,
    className: grade,

    schoolLevel,
    school_level: schoolLevel,
  };
};

/* ============================================================
   RESOLVE AUTHENTICATED STUDENT
============================================================ */

const resolveAuthenticatedStudent = async (req) => {
  const table = await findEnrollmentTable();

  if (!table) {
    throw new Error(
      "Student enrollment table could not be found."
    );
  }

  let columns = await getTableColumns(table);

  await ensurePasswordColumns(table);

  columns = await getTableColumns(table);

  const studentId = firstValue(
    req.query.studentId,
    req.query.student_id,
    req.body?.studentId,
    req.body?.student_id
  );

  const enrollmentId = firstValue(
    req.query.enrollmentId,
    req.query.enrollment_id,
    req.query.enrollmentReference,
    req.query.enrollment_reference,
    req.body?.enrollmentId,
    req.body?.enrollment_id
  );

  const email = firstValue(
    req.query.email,
    req.body?.email
  );

  const token = getBearerToken(req);

  if (!token) {
    const error = new Error(
      "Student authentication required."
    );
    error.status = 401;
    throw error;
  }

  let decoded;

  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    const error = new Error(
      "Invalid or expired student authentication token."
    );
    error.status = 401;
    throw error;
  }

  if (
    decoded?.userType !== "student" &&
    decoded?.user_type !== "student"
  ) {
    const error = new Error("Student access required.");
    error.status = 403;
    throw error;
  }

  const student = await findStudentEnrollment({
    table,
    columns,

    studentId: firstValue(
      decoded.studentId,
      decoded.student_id,
      studentId
    ),

    enrollmentId: firstValue(
      decoded.enrollmentId,
      decoded.enrollment_id,
      decoded.studentReference,
      decoded.student_reference,
      enrollmentId
    ),

    email: firstValue(decoded.email, email),
  });

  if (!student) {
    const error = new Error(
      "Student enrollment could not be found."
    );
    error.status = 404;
    throw error;
  }

  const serialized = serializeEnrollment(student);

  const studentClass = getStudentClass(student, columns);
  const schoolLevel = getStudentSchoolLevel(student, columns);

  return {
    table,
    columns,
    student,
    serialized,
    studentClass,
    schoolLevel,
    decoded,
  };
};

/* ============================================================
   COMPATIBILITY HELPER
============================================================ */

function getStudentSubjectsFromEnrollment(
  student,
  columns = []
) {
  return getSubjectsFromEnrollment(student, columns);
}

/* ============================================================
   RESOURCE FORMATTER
============================================================ */

const formatStudentResource = (resource) => {
  if (!resource) return null;

  return {
    id: resource.id,
    title: clean(resource.title),
    description: clean(resource.description),
    resource_type: clean(resource.resource_type),
    file_url: clean(resource.file_url),

    videoUrl: clean(resource.file_url),
    video_url: clean(resource.file_url),

    topic_id: resource.topic_id,
    topic_title: clean(resource.topic_title),

    class_name: normalizeClass(resource.class_name),
    class: normalizeClass(resource.class_name),
    grade: normalizeClass(resource.class_name),
    className: normalizeClass(resource.class_name),

    subject: normalizeSubject(resource.subject),
    subject_name: normalizeSubject(resource.subject),
    subject_title: normalizeSubject(resource.subject),

    created_at: resource.created_at,
  };
};

/* ============================================================
   TUTOR PROFILE
============================================================ */

router.get(
  "/tutor-application/:tutorReference",
  async (req, res) => {
    try {
      const tutorReference = clean(
        req.params.tutorReference
      );

      if (!tutorReference) {
        return res.status(400).json({
          success: false,
          message: "Tutor reference is required.",
        });
      }

      const result = await pool.query(
        `
        SELECT
          reference,
          first_name,
          middle_name,
          last_name,
          profile_image_url,
          application_status,
          account_status
        FROM academy_tutor_applications
        WHERE UPPER(TRIM(reference)) = UPPER(TRIM($1))
        LIMIT 1
        `,
        [tutorReference]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Tutor profile not found.",
        });
      }

      const row = result.rows[0];

      const firstName = clean(row.first_name);
      const middleName = clean(row.middle_name);
      const lastName = clean(row.last_name);

      const fullName = [
        firstName,
        middleName,
        lastName,
      ].filter(Boolean).join(" ");

      const profileImageUrl = clean(
        row.profile_image_url
      );

      const tutor = {
        reference: row.reference,
        tutor_reference: row.reference,
        tutorReference: row.reference,

        first_name: firstName,
        firstName,

        middle_name: middleName,
        middleName,

        last_name: lastName,
        lastName,

        full_name: fullName,
        fullName,
        name: fullName,

        profile_image_url: profileImageUrl,
        profileImageUrl,
        profileImage: profileImageUrl,
        profile_picture_url: profileImageUrl,
        profile_picture: profileImageUrl,
        avatar_url: profileImageUrl,
        avatar: profileImageUrl,

        application_status: row.application_status,
        account_status: row.account_status,
      };

      return res.json({
        success: true,
        tutor,
        profile: tutor,
        data: tutor,
      });
    } catch (error) {
      console.error("GET TUTOR PROFILE ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch tutor profile.",
      });
    }
  }
);

/* ============================================================
   ADMIN ENROLLMENT HEALTH
============================================================ */

router.get(
  "/admin/enrollments/health",
  async (req, res) => {
    try {
      const table = await findEnrollmentTable();

      if (!table) {
        return res.status(500).json({
          success: false,
          message: "Student enrollment table not found.",
        });
      }

      const columns = await getTableColumns(table);

      return res.json({
        success: true,
        table,
        columns,
      });
    } catch (error) {
      console.error("ENROLLMENT HEALTH ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to inspect student enrollment table.",
      });
    }
  }
);

/* ============================================================
   ADMIN GET ENROLLMENTS
============================================================ */

router.get(
  "/admin/enrollments",
  async (req, res) => {
    try {
      const table = await findEnrollmentTable();

      if (!table) {
        return res.status(500).json({
          success: false,
          message: "Student enrollment table not found.",
        });
      }

      const result = await pool.query(`
        SELECT *
        FROM ${table}
        ORDER BY
          created_at DESC NULLS LAST,
          id DESC
      `);

      const data = result.rows.map(serializeEnrollment);

      return res.json({
        success: true,
        enrollments: data,
        data,
        results: data,
        count: data.length,
      });
    } catch (error) {
      console.error("ADMIN ENROLLMENTS ERROR:", error);

      return res.status(500).json({
        success: false,
        enrollments: [],
        data: [],
        results: [],
        count: 0,
        message: "Unable to fetch student enrollments.",
      });
    }
  }
);

/* ============================================================
   ADMIN GET SINGLE ENROLLMENT
============================================================ */

router.get(
  "/admin/enrollments/:id",
  async (req, res) => {
    try {
      const table = await findEnrollmentTable();

      if (!table) {
        return res.status(404).json({
          success: false,
          message: "Student enrollment table not found.",
        });
      }

      const columns = await getTableColumns(table);

      const student = await findStudentEnrollment({
        table,
        columns,
        studentId: req.params.id,
        enrollmentId: req.params.id,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student enrollment not found.",
        });
      }

      return res.json({
        success: true,
        enrollment: serializeEnrollment(student),
      });
    } catch (error) {
      console.error("SINGLE ENROLLMENT ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch student enrollment.",
      });
    }
  }
);

/* ============================================================
   ADMIN UPDATE ENROLLMENT STATUS
============================================================ */

router.patch(
  "/admin/enrollments/:id/status",
  async (req, res) => {
    try {
      const table = await findEnrollmentTable();

      if (!table) {
        return res.status(404).json({
          success: false,
          message: "Student enrollment table not found.",
        });
      }

      const columns = await getTableColumns(table);

      const student = await findStudentEnrollment({
        table,
        columns,
        studentId: req.params.id,
        enrollmentId: req.params.id,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student enrollment not found.",
        });
      }

      const status = firstValue(
        req.body.status,
        req.body.enrollment_status
      );

      if (!status) {
        return res.status(400).json({
          success: false,
          message: "Enrollment status is required.",
        });
      }

      const identifierColumns =
        getStudentIdentifierColumns(columns);

      const identifierColumn = identifierColumns.find(
        (column) =>
          clean(student[column]) === clean(req.params.id)
      ) || identifierColumns[0];

      if (!identifierColumn) {
        return res.status(500).json({
          success: false,
          message: "No enrollment identifier column is available.",
        });
      }

      const statusColumn = columns.includes("enrollment_status")
        ? "enrollment_status"
        : columns.includes("status")
          ? "status"
          : null;

      if (!statusColumn) {
        return res.status(500).json({
          success: false,
          message: "Enrollment status column not found.",
        });
      }

      const result = await pool.query(
        `
        UPDATE ${table}
        SET "${statusColumn}" = $1
        WHERE "${identifierColumn}"::text = $2
        RETURNING *
        `,
        [status, req.params.id]
      );

      return res.json({
        success: true,
        enrollment: serializeEnrollment(result.rows[0]),
      });
    } catch (error) {
      console.error(
        "ENROLLMENT STATUS UPDATE ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message: "Unable to update enrollment status.",
      });
    }
  }
);

/* ============================================================
   ADMIN STUDENT PASSWORD
============================================================ */

router.post(
  "/admin/student-password",
  async (req, res) => {
    try {
      const table = await findEnrollmentTable();

      if (!table) {
        return res.status(500).json({
          success: false,
          message: "Student enrollment table not found.",
        });
      }

      await ensurePasswordColumns(table);

      const columns = await getTableColumns(table);

      const identifier = firstValue(
        req.body.studentId,
        req.body.student_id,
        req.body.enrollmentId,
        req.body.enrollment_id,
        req.body.enrollmentReference,
        req.body.enrollment_reference,
        req.body.id
      );

      const password = clean(req.body.password);

      if (!identifier) {
        return res.status(400).json({
          success: false,
          message: "No enrollment identifier received.",
        });
      }

      if (!password) {
        return res.status(400).json({
          success: false,
          message: "Student password is required.",
        });
      }

      const student = await findStudentEnrollment({
        table,
        columns,
        studentId: identifier,
        enrollmentId: identifier,
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student enrollment not found.",
        });
      }

      const identifierColumns =
        getStudentIdentifierColumns(columns);

      let identifierColumn = identifierColumns.find(
        (column) => clean(student[column]) === identifier
      );

      if (!identifierColumn) {
        identifierColumn = identifierColumns[0];
      }

      if (!identifierColumn) {
        return res.status(500).json({
          success: false,
          message: "No enrollment identifier column is available.",
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const result = await pool.query(
        `
        UPDATE ${table}
        SET
          password_hash = $1,
          password_updated_at = NOW()
        WHERE "${identifierColumn}"::text = $2
        RETURNING *
        `,
        [passwordHash, identifier]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Student password could not be updated.",
        });
      }

      return res.json({
        success: true,
        message: "Student password updated successfully.",
        student: serializeEnrollment(result.rows[0]),
      });
    } catch (error) {
      console.error("STUDENT PASSWORD ERROR:", error);

      return res.status(500).json({
        success: false,
        message:
          error?.message ||
          "Unable to update student password.",
      });
    }
  }
);

/* ============================================================
   STUDENT LOGIN
============================================================ */

router.post(
  "/student-login",
  async (req, res) => {
    try {
      const table = await findEnrollmentTable();

      if (!table) {
        return res.status(500).json({
          success: false,
          message: "Student enrollment table not found.",
        });
      }

      await ensurePasswordColumns(table);

      const columns = await getTableColumns(table);

      const email = clean(req.body.email).toLowerCase();
      const password = clean(req.body.password);

      if (!email) {
        return res.status(400).json({
          success: false,
          message: "Email is required.",
        });
      }

      if (!password) {
        return res.status(400).json({
          success: false,
          message: "Password is required.",
        });
      }

      const student = await findStudentEnrollment({
        table,
        columns,
        email,
      });

      if (!student) {
        return res.status(401).json({
          success: false,
          message: "Invalid student email or password.",
        });
      }

      const storedHash = firstValue(student.password_hash);

      if (!storedHash) {
        return res.status(401).json({
          success: false,
          message: "Student password has not been created yet.",
        });
      }

      const passwordMatches = await bcrypt.compare(
        password,
        storedHash
      );

      if (!passwordMatches) {
        return res.status(401).json({
          success: false,
          message: "Invalid student email or password.",
        });
      }

      const studentIdentifier = firstValue(
        student.student_id,
        student.studentId,
        student.enrollment_id,
        student.enrollmentId,
        student.id
      );

      const enrollmentIdentifier = firstValue(
        student.enrollment_id,
        student.enrollmentId,
        student.id
      );

      let studentReference = firstValue(
        student.student_reference,
        student.studentReference,
        student.student_reference_number,
        student.studentReferenceNumber,
        student.enrollment_reference,
        student.enrollmentReference,
        student.reference,
        student.reference_number,
        student.referenceNumber,
        student.admission_number,
        student.admissionNumber
      );

      if (
        !studentReference &&
        student.student_id !== undefined &&
        student.student_id !== null
      ) {
        const candidate = clean(student.student_id);

        if (candidate && !/^\d+$/.test(candidate)) {
          studentReference = candidate;
        }
      }

      if (
        !studentReference &&
        student.enrollment_id !== undefined &&
        student.enrollment_id !== null
      ) {
        const candidate = clean(student.enrollment_id);

        if (candidate && !/^\d+$/.test(candidate)) {
          studentReference = candidate;
        }
      }

      const serialized = serializeEnrollment(student);

      const grade = firstValue(
        student.grade,
        student.class,
        student.current_class,
        student.currentClass,
        student.level
      );

      const schoolLevel = firstValue(
        student.school_level,
        student.schoolLevel,
        student.education_level,
        student.educationLevel,
        student.programme_level,
        student.programmeLevel
      );

      const firstName = firstValue(
        student.first_name,
        student.firstName
      );

      const lastName = firstValue(
        student.last_name,
        student.lastName
      );

      const fullName = firstValue(
        student.full_name,
        student.fullName,
        `${firstName} ${lastName}`.trim()
      );

      const token = jwt.sign(
        {
          studentId: studentIdentifier,
          student_id: studentIdentifier,

          enrollmentId: enrollmentIdentifier,
          enrollment_id: enrollmentIdentifier,

          studentReference,
          student_reference: studentReference,

          email,

          userType: "student",
        },
        getJwtSecret(),
        {
          expiresIn: "7d",
        }
      );

      const user = {
        ...serialized,

        id: student.id,

        userType: "student",
        user_type: "student",

        studentId: studentIdentifier,
        student_id: studentIdentifier,

        enrollmentId: enrollmentIdentifier,
        enrollment_id: enrollmentIdentifier,

        studentReference,
        student_reference: studentReference,
        studentRef: studentReference,
        student_ref: studentReference,
        reference: studentReference,

        first_name: firstName,
        firstName,

        last_name: lastName,
        lastName,

        fullName,
        full_name: fullName,
        name: fullName,

        email,

        grade,
        class: grade,
        className: grade,

        school_level: schoolLevel,
        schoolLevel,

        academic_session: firstValue(
          student.academic_session,
          student.academicSession
        ),

        enrollment_date: firstValue(
          student.enrollment_date,
          student.enrollmentDate,
          student.created_at
        ),
      };

      console.log("STUDENT LOGIN SUCCESS:", {
        email,
        studentId: studentIdentifier,
        enrollmentId: enrollmentIdentifier,
        studentReference: studentReference || "NOT FOUND",
      });

      return res.json({
        success: true,
        message: "Student login successful.",

        token,
        accessToken: token,

        studentReference,
        student_reference: studentReference,

        user,
        student: user,

        data: {
          token,
          accessToken: token,
          studentReference,
          student_reference: studentReference,
          user,
          student: user,
        },
      });
    } catch (error) {
      console.error("STUDENT LOGIN ERROR:", error);

      return res.status(500).json({
        success: false,
        message:
          error?.message || "Student login failed.",
      });
    }
  }
);

/* ============================================================
   STUDENT SUBJECTS
============================================================ */

router.get("/student/subjects", async (req, res) => {
  try {
    const authResult = await resolveAuthenticatedStudent(req);

    const student = authResult.student;
    const columns = authResult.columns || [];

    const subjects = getStudentSubjectsFromEnrollment(
      student,
      columns
    );

    return res.json({
      success: true,
      subjects: uniqueStrings(subjects),
    });
  } catch (error) {
    console.error("GET STUDENT SUBJECTS ERROR:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load student subjects.",
    });
  }
});

/* ============================================================
   STUDENT RESOURCES
============================================================ */

router.get("/student/resources", async (req, res) => {
  try {
    const authResult = await resolveAuthenticatedStudent(req);

    const student = authResult.student;
    const columns = authResult.columns || [];

    const studentClass = firstValue(
      student.class_name,
      student.className,
      student.student_class,
      student.studentClass,
      student.class,
      student.grade
    );

    const studentSubjects =
      getStudentSubjectsFromEnrollment(student, columns);

    const result = await pool.query(
      `
      SELECT
        r.id,
        r.title,
        r.description,
        r.resource_type,
        r.file_url,
        r.topic_id,
        r.class_name,
        r.subject,
        r.created_at,
        t.title AS topic_title
      FROM resources r
      LEFT JOIN course_topics t
        ON t.id = r.topic_id
      WHERE
        (
          r.class_name IS NULL
          OR TRIM(r.class_name) = ''
          OR LOWER(TRIM(r.class_name)) = LOWER(TRIM($1))
        )
        AND
        (
          r.subject IS NULL
          OR TRIM(r.subject) = ''
          OR LOWER(TRIM(r.subject)) = ANY($2::text[])
        )
      ORDER BY r.created_at DESC NULLS LAST, r.id DESC
      `,
      [
        clean(studentClass),
        studentSubjects.map((subject) =>
          normalizeSubject(subject).toLowerCase()
        ),
      ]
    );

    return res.json({
      success: true,
      resources: result.rows.map(formatStudentResource),
    });
  } catch (error) {
    console.error("GET STUDENT RESOURCES ERROR:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load student resources.",
    });
  }
});

/* ============================================================
   SINGLE STUDENT RESOURCE
============================================================ */

router.get("/student/resources/:id", async (req, res) => {
  try {
    const authResult = await resolveAuthenticatedStudent(req);

    const student = authResult.student;
    const columns = authResult.columns || [];

    const resourceId = Number(req.params.id);

    if (!Number.isInteger(resourceId) || resourceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid resource ID.",
      });
    }

    const studentClass = firstValue(
      student.class_name,
      student.className,
      student.student_class,
      student.studentClass,
      student.class,
      student.grade
    );

    const studentSubjects =
      getStudentSubjectsFromEnrollment(student, columns);

    const result = await pool.query(
      `
      SELECT
        r.id,
        r.title,
        r.description,
        r.resource_type,
        r.file_url,
        r.topic_id,
        r.class_name,
        r.subject,
        r.created_at,
        t.title AS topic_title
      FROM resources r
      LEFT JOIN course_topics t
        ON t.id = r.topic_id
      WHERE r.id = $1
        AND (
          r.class_name IS NULL
          OR TRIM(r.class_name) = ''
          OR LOWER(TRIM(r.class_name)) = LOWER(TRIM($2))
        )
        AND (
          r.subject IS NULL
          OR TRIM(r.subject) = ''
          OR LOWER(TRIM(r.subject)) = ANY($3::text[])
        )
      LIMIT 1
      `,
      [
        resourceId,
        clean(studentClass),
        studentSubjects.map((subject) =>
          normalizeSubject(subject).toLowerCase()
        ),
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Resource not found or unavailable for this student.",
      });
    }

    return res.json({
      success: true,
      resource: formatStudentResource(result.rows[0]),
    });
  } catch (error) {
    console.error("GET SINGLE STUDENT RESOURCE ERROR:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Unable to load this resource.",
    });
  }
});

/* ============================================================
   STUDENT PROFILE PHOTO HELPERS
============================================================ */

const getPublicProfileImageUrl = (filename) => {
  return `/uploads/student-profiles/${filename}`;
};

const deleteOldStudentProfileImage = (imageUrl) => {
  const url = clean(imageUrl);

  if (!url.startsWith("/uploads/student-profiles/")) {
    return;
  }

  const filename = path.basename(url);
  const filePath = path.join(
    STUDENT_PROFILE_UPLOAD_DIR,
    filename
  );

  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (error) {
    console.error(
      "OLD STUDENT PROFILE IMAGE DELETE ERROR:",
      error
    );
  }
};

/* ============================================================
   UPLOAD STUDENT PROFILE PHOTO
   POST /api/academy/student/profile/photo
============================================================ */

router.post(
  "/student/profile/photo",
  (req, res, next) => {
    uploadStudentProfileImage.single("profileImage")(
      req,
      res,
      (error) => {
        if (error) {
          return res.status(400).json({
            success: false,
            message:
              error.message || "Unable to upload profile photo.",
          });
        }

        next();
      }
    );
  },
  async (req, res) => {
    try {
      const authResult = await resolveAuthenticatedStudent(req);

      await ensureStudentProfileColumns(authResult.table);

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a profile photo.",
        });
      }

      const student = authResult.student;

      if (!student.id) {
        fs.unlinkSync(req.file.path);

        return res.status(500).json({
          success: false,
          message: "Student database ID could not be identified.",
        });
      }

      const imageUrl = getPublicProfileImageUrl(
        req.file.filename
      );

      const result = await pool.query(
        `
        UPDATE ${authResult.table}
        SET
          profile_image_url = $1,
          updated_at = NOW()
        WHERE id::text = $2
        RETURNING *
        `,
        [imageUrl, clean(student.id)]
      );

      if (!result.rows.length) {
        fs.unlinkSync(req.file.path);

        return res.status(404).json({
          success: false,
          message: "Student record could not be updated.",
        });
      }

      const oldImageUrl = student.profile_image_url;

      if (oldImageUrl && oldImageUrl !== imageUrl) {
        deleteOldStudentProfileImage(oldImageUrl);
      }

      const updatedStudent = serializeEnrollment(
        result.rows[0]
      );

      return res.json({
        success: true,
        message: "Profile photo saved successfully.",

        profile_image_url: imageUrl,
        profileImageUrl: imageUrl,
        profileImage: imageUrl,
        avatar: imageUrl,
        avatar_url: imageUrl,

        student: updatedStudent,
        profile: updatedStudent,
      });
    } catch (error) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error(
        "STUDENT PROFILE PHOTO UPLOAD ERROR:",
        error
      );

      return res.status(error.status || 500).json({
        success: false,
        message:
          error.message || "Unable to save student profile photo.",
      });
    }
  }
);

/* ============================================================
   REMOVE STUDENT PROFILE PHOTO
   DELETE /api/academy/student/profile/photo
============================================================ */

router.delete(
  "/student/profile/photo",
  async (req, res) => {
    try {
      const authResult = await resolveAuthenticatedStudent(req);

      await ensureStudentProfileColumns(authResult.table);

      const student = authResult.student;

      const result = await pool.query(
        `
        UPDATE ${authResult.table}
        SET
          profile_image_url = NULL,
          updated_at = NOW()
        WHERE id::text = $1
        RETURNING id
        `,
        [clean(student.id)]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "Student record could not be found.",
        });
      }

      deleteOldStudentProfileImage(
        student.profile_image_url
      );

      return res.json({
        success: true,
        message: "Profile photo removed successfully.",

        profile_image_url: "",
        profileImageUrl: "",
        profileImage: "",
        avatar: "",
        avatar_url: "",
      });
    } catch (error) {
      console.error(
        "STUDENT PROFILE PHOTO REMOVE ERROR:",
        error
      );

      return res.status(error.status || 500).json({
        success: false,
        message:
          error.message || "Unable to remove student profile photo.",
      });
    }
  }
);

/* ============================================================
   STUDENT PROFILE FORMATTER
============================================================ */

const serializeStudentProfile = (student, subjects = []) => {
  const firstName = firstValue(
    student.first_name,
    student.firstName
  );

  const lastName = firstValue(
    student.last_name,
    student.lastName
  );

  const fullName = firstValue(
    student.full_name,
    student.fullName,
    `${firstName} ${lastName}`.trim(),
    student.name
  );

  const profileImage = firstValue(
    student.profile_image_url,
    student.profileImageUrl,
    student.profileImage,
    student.avatar_url,
    student.avatar
  );

  const address = firstValue(
    student.address,
    student.home_address,
    student.homeAddress
  );

  const school = firstValue(
    student.school,
    student.school_name,
    student.schoolName
  );

  const grade = firstValue(
    student.grade,
    student.class,
    student.current_class,
    student.currentClass
  );

  const phone = firstValue(
    student.phone,
    student.phone_number,
    student.phoneNumber
  );

  const dateOfBirth = firstValue(
    student.date_of_birth,
    student.dateOfBirth,
    student.dob
  );

  return {
    ...student,

    first_name: firstName,
    firstName,

    last_name: lastName,
    lastName,

    full_name: fullName,
    fullName,
    name: fullName,

    email: firstValue(
      student.email,
      student.student_email,
      student.studentEmail
    ),

    phone,
    phone_number: phone,
    phoneNumber: phone,

    date_of_birth: dateOfBirth,
    dateOfBirth,
    dob: dateOfBirth,

    gender: clean(student.gender),

    address,
    home_address: address,
    homeAddress: address,

    school,
    school_name: school,
    schoolName: school,

    grade,
    class: grade,
    className: grade,

    profile_image_url: profileImage,
    profileImageUrl: profileImage,
    profileImage,
    avatar: profileImage,
    avatar_url: profileImage,

    subjects: uniqueStrings(subjects),
  };
};

/* ============================================================
   GET STUDENT PROFILE
   GET /api/academy/student/profile
============================================================ */

router.get("/student/profile", async (req, res) => {
  try {
    const authResult = await resolveAuthenticatedStudent(req);

    await ensureStudentProfileColumns(authResult.table);

    const columns = await getTableColumns(authResult.table);

    const result = await pool.query(
      `
      SELECT *
      FROM ${authResult.table}
      WHERE id::text = $1
      LIMIT 1
      `,
      [clean(authResult.student.id)]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found.",
      });
    }

    const student = result.rows[0];

    const subjects = getStudentSubjectsFromEnrollment(
      student,
      columns
    );

    const profile = serializeStudentProfile(
      student,
      subjects
    );

    return res.json({
      success: true,
      student: profile,
      profile,
      data: profile,
    });
  } catch (error) {
    console.error("GET STUDENT PROFILE ERROR:", error);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.message || "Unable to load student profile.",
    });
  }
});

/* ============================================================
   UPDATE STUDENT PROFILE
   PUT /api/academy/student/profile
============================================================ */

router.put("/student/profile", async (req, res) => {
  try {
    const authResult = await resolveAuthenticatedStudent(req);

    await ensureStudentProfileColumns(authResult.table);

    const columns = await getTableColumns(authResult.table);
    const student = authResult.student;

    /*
     * Only update fields that actually exist in the table.
     * Address and school are created above if they are missing.
     */

    const fieldMap = [
      {
        column: "first_name",
        values: ["first_name", "firstName"],
      },
      {
        column: "last_name",
        values: ["last_name", "lastName"],
      },
      {
        column: "phone",
        values: ["phone", "phone_number", "phoneNumber"],
      },
      {
        column: "date_of_birth",
        values: ["date_of_birth", "dateOfBirth", "dob"],
      },
      {
        column: "gender",
        values: ["gender"],
      },
      {
        column: "address",
        values: ["address", "home_address", "homeAddress"],
      },
      {
        column: "school",
        values: ["school", "school_name", "schoolName"],
      },
      {
        column: "grade",
        values: ["grade", "class", "className"],
      },
    ];

    const updates = [];

    for (const field of fieldMap) {
      /*
       * Find the first supported database column.
       * For fields with aliases, use the column already present.
       */
      const candidateColumns = {
        first_name: ["first_name", "firstName"],
        last_name: ["last_name", "lastName"],
        phone: ["phone", "phone_number", "phoneNumber"],
        date_of_birth: [
          "date_of_birth",
          "dateOfBirth",
          "dob",
        ],
        gender: ["gender"],
        address: ["address", "home_address", "homeAddress"],
        school: ["school", "school_name", "schoolName"],
        grade: ["grade", "class", "className"],
      }[field.column];

      const databaseColumn = candidateColumns.find(
        (column) => columns.includes(column)
      );

      if (!databaseColumn) continue;

      const supplied = field.values.some((key) =>
        Object.prototype.hasOwnProperty.call(req.body, key)
      );

      if (!supplied) continue;

      let value;

      for (const key of field.values) {
        if (
          Object.prototype.hasOwnProperty.call(req.body, key)
        ) {
          value = req.body[key];
          break;
        }
      }

      /*
       * An empty string is allowed. This lets students clear
       * a field they previously saved.
       */
      updates.push({
        column: databaseColumn,
        value:
          value === undefined || value === null
            ? ""
            : String(value).trim(),
      });
    }

    if (!updates.length) {
      return res.status(400).json({
        success: false,
        message: "No valid profile fields were provided.",
      });
    }

    const values = [];
    const assignments = [];

    updates.forEach((item, index) => {
      values.push(item.value);
      assignments.push(
        `"${item.column}" = $${index + 1}`
      );
    });

    if (columns.includes("updated_at")) {
      assignments.push("updated_at = NOW()");
    }

    values.push(clean(student.id));

    const result = await pool.query(
      `
      UPDATE ${authResult.table}
      SET ${assignments.join(", ")}
      WHERE id::text = $${values.length}
      RETURNING *
      `,
      values
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Student profile could not be updated.",
      });
    }

    const updatedStudent = result.rows[0];

    const subjects = getStudentSubjectsFromEnrollment(
      updatedStudent,
      columns
    );

    const profile = serializeStudentProfile(
      updatedStudent,
      subjects
    );

    return res.json({
      success: true,
      message: "Student profile updated successfully.",
      student: profile,
      profile,
      data: profile,
    });
  } catch (error) {
    console.error("UPDATE STUDENT PROFILE ERROR:", error);

    return res.status(error.status || 500).json({
      success: false,
      message:
        error.message || "Unable to update student profile.",
    });
  }
});

/* ============================================================
   FINAL ROUTER EXPORTS
============================================================ */

export {
  // Class helpers
  normalizeClass,
  normalizeClassKey,
  classesMatch,

  // Subject helpers
  normalizeSubject,
  subjectsMatch,

  // Enrollment helpers
  findEnrollmentTable,
  getTableColumns,
  getStudentIdentifierColumns,
  findStudentEnrollment,
  serializeEnrollment,
  resolveAuthenticatedStudent,

  // Student subjects
  getSubjectsFromEnrollment,
  getStudentSubjectsFromEnrollment,
};

export default router;
