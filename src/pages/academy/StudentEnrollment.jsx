
import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Mail,
  MapPin,
  Phone,
  School,
  ShieldCheck,
  User,
  Users,
  WalletCards,
  CreditCard,
  AlertCircle,
  Loader2,
  Sparkles,
  LogIn,
  GraduationCap,
} from "lucide-react";

/* =========================================================
   CONFIG
========================================================= */

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

/* =========================================================
   ACCEPTANCE FEE
========================================================= */

const ACCEPTANCE_FEE = {
  amount: "₦2,000",
  numericAmount: 2000,
  bank: "Opay",
  accountNumber: "8104264197",
  accountName: "Komolafe Damilare Paul",
};

/* =========================================================
   INITIAL FORM
========================================================= */

const INITIAL_FORM = {
  firstName: "",
  middleName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  studentPhone: "",
  email: "",
  schoolLevel: "",
  grade: "",
  academicSession: "2026/2027",
  state: "",
  city: "",
  subjects: [],
  guardianFirstName: "",
  guardianLastName: "",
  guardianRelationship: "",
  guardianPhone: "",
  guardianEmail: "",
  agree: false,
};

/* =========================================================
   GRADES
========================================================= */

const PRIMARY_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
];

const SECONDARY_CLASSES = [
  "JSS 1",
  "JSS 2",
  "JSS 3",
  "SS 1",
  "SS 2",
  "SS 3",
];

/* =========================================================
   CLASS-SPECIFIC SUBJECTS
========================================================= */

const SUBJECTS_BY_CLASS = {
  "Grade 1": [
    "English Studies",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Religious Studies",
  ],

  "Grade 2": [
    "English Studies",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Religious Studies",
  ],

  "Grade 3": [
    "English Studies",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Agricultural Science",
    "Home Economics",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Religious Studies",
  ],

  "Grade 4": [
    "English Studies",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Agricultural Science",
    "Home Economics",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Religious Studies",
  ],

  "Grade 5": [
    "English Studies",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Agricultural Science",
    "Home Economics",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Religious Studies",
  ],

  "Grade 6": [
    "English Studies",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Agricultural Science",
    "Home Economics",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Religious Studies",
  ],

  "JSS 1": [
    "English Language",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Business Studies",
    "Home Economics",
    "Agricultural Science",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
  ],

  "JSS 2": [
    "English Language",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Business Studies",
    "Home Economics",
    "Agricultural Science",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
  ],

  "JSS 3": [
    "English Language",
    "Mathematics",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Security Education",
    "Computer Studies",
    "Business Studies",
    "Home Economics",
    "Agricultural Science",
    "Cultural and Creative Arts",
    "Physical and Health Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
  ],

  "SS 1": [
    "English Language",
    "General Mathematics",
    "Further Mathematics",
    "Biology",
    "Chemistry",
    "Physics",
    "Agricultural Science",
    "Economics",
    "Government",
    "Geography",
    "Literature in English",
    "Commerce",
    "Financial Accounting",
    "Marketing",
    "Data Processing",
    "Computer Studies",
    "Civic Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
    "Technical Drawing",
    "Food and Nutrition",
    "Home Management",
    "Yoruba",
    "Igbo",
    "Hausa",
  ],

  "SS 2": [
    "English Language",
    "General Mathematics",
    "Further Mathematics",
    "Biology",
    "Chemistry",
    "Physics",
    "Agricultural Science",
    "Economics",
    "Government",
    "Geography",
    "Literature in English",
    "Commerce",
    "Financial Accounting",
    "Marketing",
    "Data Processing",
    "Computer Studies",
    "Civic Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
    "Technical Drawing",
    "Food and Nutrition",
    "Home Management",
    "Yoruba",
    "Igbo",
    "Hausa",
  ],

  "SS 3": [
    "English Language",
    "General Mathematics",
    "Further Mathematics",
    "Biology",
    "Chemistry",
    "Physics",
    "Agricultural Science",
    "Economics",
    "Government",
    "Geography",
    "Literature in English",
    "Commerce",
    "Financial Accounting",
    "Marketing",
    "Data Processing",
    "Computer Studies",
    "Civic Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "French",
    "Technical Drawing",
    "Food and Nutrition",
    "Home Management",
    "Yoruba",
    "Igbo",
    "Hausa",
  ],
};

/* =========================================================
   NIGERIAN STATES
========================================================= */

const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
  "Federal Capital Territory",
];

/* =========================================================
   STEPS
========================================================= */

const STEPS = [
  {
    id: 1,
    label: "Student",
    description: "Basic information",
    icon: User,
  },
  {
    id: 2,
    label: "Academics",
    description: "Level & class",
    icon: School,
  },
  {
    id: 3,
    label: "Subjects",
    description: "Learning subjects",
    icon: BookOpen,
  },
  {
    id: 4,
    label: "Guardian",
    description: "Parent information",
    icon: Users,
  },
  {
    id: 5,
    label: "Review",
    description: "Confirm enrollment",
    icon: ShieldCheck,
  },
];

/* =========================================================
   HELPERS
========================================================= */

const generatePaymentReference = () => {
  const timestamp = Date.now().toString(36).toUpperCase();

  const random = Math.random()
    .toString(36)
    .slice(2, 7)
    .toUpperCase();

  return `OPAY-${timestamp}-${random}`;
};

/* =========================================================
   INPUT FIELD
========================================================= */

function InputField({
  label,
  name,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
  icon: Icon,
  required = true,
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
        {required && (
          <span className="ml-1 text-blue-600">*</span>
        )}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
        )}

        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full rounded-xl border bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:ring-4 focus:ring-blue-500/10 ${
            Icon ? "pl-11" : ""
          } ${
            error
              ? "border-red-300 focus:border-red-400"
              : "border-slate-200 focus:border-blue-500"
          }`}
        />
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle size={13} />
          {error}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   SELECT FIELD
========================================================= */

function SelectField({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  error,
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-700">
        {label}
        <span className="ml-1 text-blue-600">*</span>
      </label>

      <select
        name={name}
        value={value}
        onChange={onChange}
        className={`w-full rounded-xl border bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition focus:ring-4 focus:ring-blue-500/10 ${
          error
            ? "border-red-300 focus:border-red-400"
            : "border-slate-200 focus:border-blue-500"
        }`}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>

      {error && (
        <p className="flex items-center gap-1.5 text-xs text-red-600">
          <AlertCircle size={13} />
          {error}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   REVIEW ITEM
========================================================= */

function ReviewItem({ label, value }) {
  return (
    <div>
      <p className="text-xs font-medium text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words font-semibold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

/* =========================================================
   SECTION HEADING
========================================================= */

function SectionHeading({ title, description }) {
  return (
    <div>
      <h4 className="text-lg font-bold text-slate-900">
        {title}
      </h4>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function StudentEnrollment() {
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [enrollmentResult, setEnrollmentResult] =
    useState(null);

  const [paymentReference, setPaymentReference] =
    useState("");

  const [paymentSubmitting, setPaymentSubmitting] =
    useState(false);

  const [paymentSubmitted, setPaymentSubmitted] =
    useState(false);

  /* =======================================================
     GRADES
  ======================================================= */

  const grades = useMemo(() => {
    if (form.schoolLevel === "Primary") {
      return PRIMARY_GRADES;
    }

    if (form.schoolLevel === "Secondary") {
      return SECONDARY_CLASSES;
    }

    return [];
  }, [form.schoolLevel]);

  /* =======================================================
     SUBJECTS
  ======================================================= */

  const subjects = useMemo(() => {
    if (!form.grade) return [];

    return SUBJECTS_BY_CLASS[form.grade] || [];
  }, [form.grade]);

  /* =======================================================
     FORM CHANGE
  ======================================================= */

  const handleChange = (event) => {
    const {
      name,
      value,
      type,
      checked,
    } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  /* =======================================================
     LEVEL CHANGE
  ======================================================= */

  const handleLevelChange = (value) => {
    setForm((prev) => ({
      ...prev,
      schoolLevel: value,
      grade: "",
      subjects: [],
    }));

    setErrors((prev) => ({
      ...prev,
      schoolLevel: "",
      grade: "",
      subjects: "",
    }));
  };

  /* =======================================================
     GRADE CHANGE
  ======================================================= */

  const handleGradeChange = (value) => {
    setForm((prev) => ({
      ...prev,
      grade: value,
      subjects: [],
    }));

    setErrors((prev) => ({
      ...prev,
      grade: "",
      subjects: "",
    }));
  };

  /* =======================================================
     SUBJECT TOGGLE
  ======================================================= */

  const toggleSubject = (subject) => {
    setForm((prev) => {
      if (!subjects.includes(subject)) return prev;

      const exists = prev.subjects.includes(subject);

      return {
        ...prev,
        subjects: exists
          ? prev.subjects.filter((item) => item !== subject)
          : [...prev.subjects, subject],
      };
    });

    setErrors((prev) => ({
      ...prev,
      subjects: "",
    }));
  };

  /* =======================================================
     VALIDATION
  ======================================================= */

  const validateStep = () => {
    const newErrors = {};

    if (currentStep === 1) {
      if (!form.firstName.trim()) {
        newErrors.firstName = "First name is required.";
      }

      if (!form.lastName.trim()) {
        newErrors.lastName = "Last name is required.";
      }

      if (!form.dateOfBirth) {
        newErrors.dateOfBirth = "Date of birth is required.";
      }

      if (!form.gender) {
        newErrors.gender = "Please select gender.";
      }

      if (!form.studentPhone.trim()) {
        newErrors.studentPhone = "Student phone number is required.";
      }

      if (!form.email.trim()) {
        newErrors.email = "Email address is required.";
      } else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
        newErrors.email = "Enter a valid email address.";
      }
    }

    if (currentStep === 2) {
      if (!form.schoolLevel) {
        newErrors.schoolLevel = "Please select a school level.";
      }

      if (!form.grade) {
        newErrors.grade = "Please select a class.";
      }

      if (!form.academicSession) {
        newErrors.academicSession = "Academic session is required.";
      }
    }

    if (currentStep === 3) {
      if (!form.grade) {
        newErrors.grade = "Please select a class first.";
      }

      if (!form.subjects.length) {
        newErrors.subjects = `Please select at least one subject for ${
          form.grade || "this class"
        }.`;
      }

      const invalidSubjects = form.subjects.filter(
        (subject) => !subjects.includes(subject)
      );

      if (invalidSubjects.length > 0) {
        newErrors.subjects =
          "One or more selected subjects do not belong to this class.";
      }
    }

    if (currentStep === 4) {
      if (!form.guardianFirstName.trim()) {
        newErrors.guardianFirstName = "Guardian first name is required.";
      }

      if (!form.guardianLastName.trim()) {
        newErrors.guardianLastName = "Guardian last name is required.";
      }

      if (!form.guardianRelationship) {
        newErrors.guardianRelationship = "Please select the relationship.";
      }

      if (!form.guardianPhone.trim()) {
        newErrors.guardianPhone = "Guardian phone number is required.";
      }

      if (!form.state) {
        newErrors.state = "Please select a state.";
      }

      if (!form.city.trim()) {
        newErrors.city = "City is required.";
      }
    }

    if (currentStep === 5 && !form.agree) {
      newErrors.agree =
        "You must agree to the enrollment information before submitting.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  /* =======================================================
     NEXT
  ======================================================= */

  const handleNext = () => {
    if (!validateStep()) return;

    setCurrentStep((prev) =>
      Math.min(prev + 1, STEPS.length)
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /* =======================================================
     BACK
  ======================================================= */

  const handleBack = () => {
    if (currentStep === 1) {
      navigate(-1);
      return;
    }

    setCurrentStep((prev) =>
      Math.max(prev - 1, 1)
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /* =======================================================
     SUBMIT ENROLLMENT
  ======================================================= */

  const submitEnrollment = async () => {
    if (!validateStep()) return;

    setSubmitting(true);

    try {
      const allowedSubjects =
        SUBJECTS_BY_CLASS[form.grade] || [];

      const cleanSubjects = form.subjects.filter(
        (subject) => allowedSubjects.includes(subject)
      );

      const payload = {
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        studentPhone: form.studentPhone.trim(),
        email: form.email.trim().toLowerCase(),
        schoolLevel: form.schoolLevel,
        grade: form.grade,
        academicSession: form.academicSession,
        state: form.state,
        city: form.city.trim(),
        subjects: cleanSubjects,
        guardianFirstName: form.guardianFirstName.trim(),
        guardianLastName: form.guardianLastName.trim(),
        guardianRelationship: form.guardianRelationship,
        guardianPhone: form.guardianPhone.trim(),
        guardianEmail: form.guardianEmail.trim().toLowerCase(),
      };

      const response = await axios.post(
        `${API_URL}/api/academy/student-enrollment`,
        payload
      );

      const result = response.data;

      setEnrollmentResult(result);
      setPaymentReference(generatePaymentReference());

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      console.error("Student enrollment error:", error);

      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Unable to complete registration. Please try again.";

      setErrors({ submit: message });

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } finally {
      setSubmitting(false);
    }
  };

  /* =======================================================
     PAYMENT CONFIRMATION
  ======================================================= */

  const confirmPayment = async () => {
    if (!enrollmentResult?.enrollmentId) {
      setErrors({
        payment: "Enrollment information is missing.",
      });
      return;
    }

    if (!paymentReference.trim()) {
      setErrors({
        payment: "Please enter your payment reference.",
      });
      return;
    }

    setPaymentSubmitting(true);

    try {
      const payload = {
        enrollmentId: enrollmentResult.enrollmentId,
        paymentReference: paymentReference.trim(),
        amount: ACCEPTANCE_FEE.numericAmount,
        paymentMethod: "bank_transfer",
        bank: ACCEPTANCE_FEE.bank,
        email: form.email.trim().toLowerCase(),
      };

      await axios.post(
        `${API_URL}/api/academy/acceptance-fee`,
        payload
      );

      setPaymentSubmitted(true);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (error) {
      console.error("Acceptance fee confirmation error:", error);

      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "Unable to submit payment confirmation.";

      setErrors({ payment: message });
    } finally {
      setPaymentSubmitting(false);
    }
  };

  /* =======================================================
     COPY ACCOUNT
  ======================================================= */

  const copyAccountNumber = async () => {
    try {
      await navigator.clipboard.writeText(
        ACCEPTANCE_FEE.accountNumber
      );
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  /* =======================================================
     SHARED PAGE BACKGROUND
  ======================================================= */

  const PageBackground = () => (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -left-40 -top-40 h-[500px] w-[500px] rounded-full bg-blue-200/30 blur-[120px]" />

      <div className="absolute -right-40 top-20 h-[500px] w-[500px] rounded-full bg-violet-200/25 blur-[120px]" />

      <div className="absolute bottom-[-180px] left-[35%] h-[500px] w-[500px] rounded-full bg-sky-200/20 blur-[130px]" />

      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "radial-gradient(circle, #64748b 1px, transparent 1px)",
          backgroundSize: "25px 25px",
        }}
      />
    </div>
  );

  /* =======================================================
     PAYMENT SUCCESS
  ======================================================= */

  if (paymentSubmitted) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-[#F5F7FB] text-slate-800">
        <PageBackground />

        <div className="relative mx-auto flex min-h-screen max-w-3xl items-center justify-center px-5 py-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="w-full rounded-[30px] border border-slate-200 bg-white p-8 text-center shadow-[0_20px_70px_rgba(15,23,42,0.08)] md:p-12"
          >
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl border border-emerald-100 bg-emerald-50">
              <CheckCircle2
                size={42}
                className="text-emerald-600"
              />
            </div>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
              <ShieldCheck size={14} />
              PAYMENT SUBMITTED
            </div>

            <h1 className="text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
              Enrollment Submitted Successfully
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-500">
              Your enrollment has been received and your
              acceptance-fee payment confirmation has been
              submitted for verification.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Enrollment ID
                </p>

                <p className="mt-2 break-all font-mono text-lg font-bold text-blue-700">
                  {enrollmentResult?.enrollmentId || "Pending"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Payment Status
                </p>

                <p className="mt-2 font-bold text-amber-700">
                  Awaiting Verification
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
              <div className="flex gap-3">
                <AlertCircle
                  size={20}
                  className="mt-0.5 shrink-0 text-amber-600"
                />

                <div>
                  <p className="font-bold text-amber-900">
                    What happens next?
                  </p>

                  <p className="mt-2 text-sm leading-6 text-amber-800">
                    Your payment will be reviewed by an
                    administrator. Once the transfer is
                    confirmed, your enrollment can be approved.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/academy")}
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700"
            >
              Return to Academy
              <ArrowRight size={17} />
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  /* =======================================================
     ACCEPTANCE FEE PAGE
  ======================================================= */

  if (enrollmentResult) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-[#F5F7FB] text-slate-800">
        <PageBackground />

        <header className="relative border-b border-slate-200 bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                Scholiqen Academy
              </p>

              <h1 className="mt-1 text-lg font-bold text-slate-900">
                Acceptance Fee
              </h1>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              <ShieldCheck size={14} />
              Registration Complete
            </div>
          </div>
        </header>

        <main className="relative mx-auto max-w-5xl px-5 py-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
                <WalletCards
                  size={30}
                  className="text-blue-600"
                />
              </div>

              <h2 className="text-3xl font-black text-slate-900">
                Acceptance Fee Payment
              </h2>

              <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                Complete your acceptance-fee transfer using
                the account details below.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
              <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_12px_45px_rgba(15,23,42,0.06)] md:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                      Amount Payable
                    </p>

                    <p className="mt-2 text-4xl font-black text-blue-700">
                      {ACCEPTANCE_FEE.amount}
                    </p>
                  </div>

                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
                    <CreditCard
                      size={26}
                      className="text-blue-600"
                    />
                  </div>
                </div>

                <div className="my-7 h-px bg-slate-100" />

                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Bank / Wallet
                    </p>

                    <p className="mt-1 text-base font-bold text-slate-900">
                      {ACCEPTANCE_FEE.bank}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Account Number
                    </p>

                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className="font-mono text-xl font-bold tracking-wider text-blue-700">
                        {ACCEPTANCE_FEE.accountNumber}
                      </p>

                      <button
                        type="button"
                        onClick={copyAccountNumber}
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                        title="Copy account number"
                      >
                        <Copy size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Account Name
                    </p>

                    <p className="mt-1 text-base font-bold text-slate-900">
                      {ACCEPTANCE_FEE.accountName}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Payment Method
                    </p>

                    <p className="mt-1 text-base font-bold text-slate-900">
                      Bank Transfer
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_12px_45px_rgba(15,23,42,0.06)] md:p-8">
                <div className="mb-6">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                    Enrollment ID
                  </p>

                  <p className="mt-2 break-all font-mono text-sm font-bold text-blue-700">
                    {enrollmentResult.enrollmentId}
                  </p>
                </div>

                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <div className="flex gap-3">
                    <AlertCircle
                      size={19}
                      className="mt-0.5 shrink-0 text-amber-600"
                    />

                    <p className="text-sm leading-6 text-amber-900">
                      Transfer exactly{" "}
                      <strong>₦2,000</strong> to the Opay
                      account above. Keep your transfer receipt
                      for verification.
                    </p>
                  </div>
                </div>

                <div className="my-7 h-px bg-slate-100" />

                <label className="text-sm font-semibold text-slate-700">
                  Payment Reference
                </label>

                <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10">
                  <WalletCards
                    size={18}
                    className="shrink-0 text-slate-400"
                  />

                  <input
                    value={paymentReference}
                    onChange={(event) =>
                      setPaymentReference(event.target.value)
                    }
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                    placeholder="Enter transfer reference"
                  />
                </div>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Enter your actual transfer reference if your
                  bank or Opay provides one.
                </p>

                {errors.payment && (
                  <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {errors.payment}
                  </div>
                )}

                <button
                  type="button"
                  disabled={paymentSubmitting}
                  onClick={confirmPayment}
                  className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {paymentSubmitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      I Have Made the Transfer
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <p className="mt-4 text-center text-xs leading-5 text-slate-500">
                  Your payment will remain pending until it is
                  verified by an administrator.
                </p>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  /* =======================================================
     MAIN FORM
  ======================================================= */

  const activeStep = STEPS[currentStep - 1];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F5F7FB] text-slate-800">
      <PageBackground />

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-5 py-4">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleBack}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <ArrowLeft size={17} />
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-blue-600">
                Scholiqen Academy
              </p>

              <h1 className="mt-0.5 text-sm font-bold text-slate-900 sm:text-base">
                Student Enrollment
              </h1>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              <ShieldCheck size={14} />

              <span className="hidden sm:inline">
                Secure
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-5 py-8 md:py-12">
        {/* TITLE */}

        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50">
              <Sparkles size={25} className="text-blue-600" />
            </div>

            <h2 className="text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
              Begin Your Enrollment
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Complete your student information carefully.
              Your selected class determines the subjects
              available.
            </p>
          </motion.div>
        </div>

        {/* ALREADY ENROLLED */}

        <div className="mx-auto mt-8 max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="relative overflow-hidden rounded-[26px] border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-violet-50 p-5 shadow-sm md:p-6"
          >
            <div className="absolute right-[-50px] top-[-50px] h-40 w-40 rounded-full bg-blue-100/70 blur-3xl" />

            <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-600 shadow-sm">
                  <GraduationCap size={23} />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900">
                      Already enrolled?
                    </h3>

                    <span className="rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Existing Student
                    </span>
                  </div>

                  <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
                    If you have already submitted your enrollment,
                    you do not need to register again. Sign in to
                    your student portal to check your enrollment
                    status.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate("/academy/student-enrollment-login")
                }
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-5 py-3 text-sm font-bold text-blue-700 shadow-sm transition hover:border-blue-300 hover:bg-blue-50"
              >
                <LogIn size={17} />
                Student Login
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        </div>

        {/* STEPS */}

        <div className="mx-auto mt-10 max-w-5xl">
          <div className="relative">
            <div className="absolute left-[10%] right-[10%] top-6 hidden h-px bg-slate-200 md:block" />

            <div className="relative grid grid-cols-5 gap-2">
              {STEPS.map((step) => {
                const Icon = step.icon;
                const active = currentStep === step.id;
                const completed = currentStep > step.id;

                return (
                  <div
                    key={step.id}
                    className="flex flex-col items-center text-center"
                  >
                    <div
                      className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                        completed
                          ? "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/15"
                          : active
                          ? "border-blue-200 bg-blue-50 text-blue-700 shadow-sm"
                          : "border-slate-200 bg-white text-slate-400"
                      }`}
                    >
                      {completed ? (
                        <Check size={20} />
                      ) : (
                        <Icon size={19} />
                      )}
                    </div>

                    <p
                      className={`mt-3 hidden text-xs font-bold sm:block ${
                        active || completed
                          ? "text-slate-900"
                          : "text-slate-400"
                      }`}
                    >
                      {step.label}
                    </p>

                    <p className="mt-1 hidden text-[10px] text-slate-400 md:block">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* FORM CARD */}

        <div className="mx-auto mt-10 max-w-5xl">
          <motion.div
            layout
            className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_15px_55px_rgba(15,23,42,0.06)]"
          >
            {/* CARD HEADER */}

            <div className="border-b border-slate-100 px-6 py-6 md:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
                  <activeStep.icon
                    size={20}
                    className="text-blue-600"
                  />
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
                    Step {currentStep} of {STEPS.length}
                  </p>

                  <h3 className="mt-1 text-xl font-bold text-slate-900">
                    {activeStep.label}
                  </h3>
                </div>
              </div>
            </div>

            {/* CONTENT */}

            <div className="px-6 py-7 md:px-8 md:py-9">
              <AnimatePresence mode="wait">
                {/* STEP 1 */}

                {currentStep === 1 && (
                  <motion.div
                    key="student"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    className="space-y-8"
                  >
                    <SectionHeading
                      title="Student Information"
                      description="Enter the student's personal details."
                    />

                    <div className="grid gap-5 md:grid-cols-3">
                      <InputField
                        label="First Name"
                        name="firstName"
                        value={form.firstName}
                        onChange={handleChange}
                        error={errors.firstName}
                        placeholder="First name"
                        icon={User}
                      />

                      <InputField
                        label="Middle Name"
                        name="middleName"
                        value={form.middleName}
                        onChange={handleChange}
                        error={errors.middleName}
                        placeholder="Middle name"
                        icon={User}
                        required={false}
                      />

                      <InputField
                        label="Last Name"
                        name="lastName"
                        value={form.lastName}
                        onChange={handleChange}
                        error={errors.lastName}
                        placeholder="Last name"
                        icon={User}
                      />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      <InputField
                        label="Date of Birth"
                        name="dateOfBirth"
                        value={form.dateOfBirth}
                        onChange={handleChange}
                        error={errors.dateOfBirth}
                        type="date"
                      />

                      <SelectField
                        label="Gender"
                        name="gender"
                        value={form.gender}
                        onChange={handleChange}
                        error={errors.gender}
                        placeholder="Select gender"
                        options={["Male", "Female"]}
                      />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      <InputField
                        label="Student Phone"
                        name="studentPhone"
                        value={form.studentPhone}
                        onChange={handleChange}
                        error={errors.studentPhone}
                        placeholder="08012345678"
                        icon={Phone}
                      />

                      <InputField
                        label="Email Address"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        error={errors.email}
                        placeholder="student@example.com"
                        type="email"
                        icon={Mail}
                      />
                    </div>

                    {errors.submit && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <div className="flex gap-3">
                          <AlertCircle
                            size={18}
                            className="mt-0.5 shrink-0"
                          />
                          <p>{errors.submit}</p>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* STEP 2 */}

                {currentStep === 2 && (
                  <motion.div
                    key="academics"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    className="space-y-8"
                  >
                    <SectionHeading
                      title="Academic Information"
                      description="Select the student's level and exact class."
                    />

                    <div className="grid gap-5 md:grid-cols-3">
                      <SelectField
                        label="School Level"
                        name="schoolLevel"
                        value={form.schoolLevel}
                        onChange={(event) =>
                          handleLevelChange(event.target.value)
                        }
                        error={errors.schoolLevel}
                        placeholder="Select level"
                        options={["Primary", "Secondary"]}
                      />

                      <SelectField
                        label="Class"
                        name="grade"
                        value={form.grade}
                        onChange={(event) =>
                          handleGradeChange(event.target.value)
                        }
                        error={errors.grade}
                        placeholder={
                          form.schoolLevel
                            ? "Select class"
                            : "Select level first"
                        }
                        options={grades}
                      />

                      <SelectField
                        label="Academic Session"
                        name="academicSession"
                        value={form.academicSession}
                        onChange={handleChange}
                        error={errors.academicSession}
                        placeholder="Select session"
                        options={[
                          "2026/2027",
                          "2027/2028",
                          "2028/2029",
                        ]}
                      />
                    </div>

                    <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-6">
                      <div className="flex gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white">
                          <BookOpen
                            size={20}
                            className="text-blue-600"
                          />
                        </div>

                        <div>
                          <h4 className="font-bold text-slate-900">
                            Class-Specific Subjects
                          </h4>

                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            Your selected class determines exactly
                            which subjects appear on the next step.
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* STEP 3 */}

                {currentStep === 3 && (
                  <motion.div
                    key="subjects"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    className="space-y-8"
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                      <div>
                        <h4 className="text-lg font-bold text-slate-900">
                          Select Subjects
                        </h4>

                        <p className="mt-1 text-sm text-slate-500">
                          Showing subjects for{" "}
                          <strong className="text-blue-700">
                            {form.grade || "your class"}
                          </strong>{" "}
                          only.
                        </p>
                      </div>

                      <div className="rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
                        {form.subjects.length} Selected
                      </div>
                    </div>

                    {form.grade ? (
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {subjects.map((subject) => {
                          const selected =
                            form.subjects.includes(subject);

                          return (
                            <button
                              type="button"
                              key={subject}
                              onClick={() => toggleSubject(subject)}
                              className={`group flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                                selected
                                  ? "border-blue-300 bg-blue-50"
                                  : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                              }`}
                            >
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                                  selected
                                    ? "border-blue-600 bg-blue-600 text-white"
                                    : "border-slate-300 text-transparent"
                                }`}
                              >
                                <Check size={14} />
                              </span>

                              <span
                                className={`text-sm font-semibold ${
                                  selected
                                    ? "text-blue-800"
                                    : "text-slate-600"
                                }`}
                              >
                                {subject}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
                        <School
                          size={34}
                          className="mx-auto text-slate-400"
                        />

                        <p className="mt-4 font-semibold text-slate-700">
                          Select a class first
                        </p>
                      </div>
                    )}

                    {errors.subjects && (
                      <p className="flex items-center gap-2 text-sm text-red-600">
                        <AlertCircle size={16} />
                        {errors.subjects}
                      </p>
                    )}
                  </motion.div>
                )}

                {/* STEP 4 */}

                {currentStep === 4 && (
                  <motion.div
                    key="guardian"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    className="space-y-8"
                  >
                    <SectionHeading
                      title="Guardian Information"
                      description="Provide the parent or guardian details."
                    />

                    <div className="grid gap-5 md:grid-cols-2">
                      <InputField
                        label="Guardian First Name"
                        name="guardianFirstName"
                        value={form.guardianFirstName}
                        onChange={handleChange}
                        error={errors.guardianFirstName}
                        placeholder="First name"
                        icon={User}
                      />

                      <InputField
                        label="Guardian Last Name"
                        name="guardianLastName"
                        value={form.guardianLastName}
                        onChange={handleChange}
                        error={errors.guardianLastName}
                        placeholder="Last name"
                        icon={User}
                      />
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      <SelectField
                        label="Relationship"
                        name="guardianRelationship"
                        value={form.guardianRelationship}
                        onChange={handleChange}
                        error={errors.guardianRelationship}
                        placeholder="Select relationship"
                        options={[
                          "Father",
                          "Mother",
                          "Guardian",
                          "Uncle",
                          "Aunt",
                          "Grandparent",
                          "Sibling",
                          "Other",
                        ]}
                      />

                      <InputField
                        label="Guardian Phone"
                        name="guardianPhone"
                        value={form.guardianPhone}
                        onChange={handleChange}
                        error={errors.guardianPhone}
                        placeholder="08012345678"
                        icon={Phone}
                      />
                    </div>

                    <InputField
                      label="Guardian Email"
                      name="guardianEmail"
                      value={form.guardianEmail}
                      onChange={handleChange}
                      error={errors.guardianEmail}
                      placeholder="guardian@example.com"
                      type="email"
                      icon={Mail}
                      required={false}
                    />

                    <div className="grid gap-5 md:grid-cols-2">
                      <SelectField
                        label="State"
                        name="state"
                        value={form.state}
                        onChange={handleChange}
                        error={errors.state}
                        placeholder="Select state"
                        options={NIGERIAN_STATES}
                      />

                      <InputField
                        label="City"
                        name="city"
                        value={form.city}
                        onChange={handleChange}
                        error={errors.city}
                        placeholder="Enter city"
                        icon={MapPin}
                      />
                    </div>
                  </motion.div>
                )}

                {/* STEP 5 */}

                {currentStep === 5 && (
                  <motion.div
                    key="review"
                    initial={{ opacity: 0, x: 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -15 }}
                    className="space-y-7"
                  >
                    <SectionHeading
                      title="Review Enrollment"
                      description="Check your information before submitting your registration."
                    />

                    {/* STUDENT */}

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                      <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-600">
                          <User size={18} />
                        </div>

                        <div>
                          <h5 className="font-bold text-slate-900">
                            Student
                          </h5>

                          <p className="text-xs text-slate-500">
                            Personal information
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-4 text-sm sm:grid-cols-2">
                        <ReviewItem
                          label="Full Name"
                          value={[
                            form.firstName,
                            form.middleName,
                            form.lastName,
                          ].filter(Boolean).join(" ")}
                        />

                        <ReviewItem label="Gender" value={form.gender} />
                        <ReviewItem
                          label="Date of Birth"
                          value={form.dateOfBirth}
                        />
                        <ReviewItem
                          label="Phone"
                          value={form.studentPhone}
                        />
                        <ReviewItem label="Email" value={form.email} />
                      </div>
                    </div>

                    {/* ACADEMICS */}

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                      <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-100 bg-white text-blue-600">
                          <School size={18} />
                        </div>

                        <div>
                          <h5 className="font-bold text-slate-900">
                            Academics
                          </h5>

                          <p className="text-xs text-slate-500">
                            Academic information
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-4 text-sm sm:grid-cols-3">
                        <ReviewItem
                          label="Level"
                          value={form.schoolLevel}
                        />

                        <ReviewItem
                          label="Class"
                          value={form.grade}
                        />

                        <ReviewItem
                          label="Session"
                          value={form.academicSession}
                        />
                      </div>
                    </div>

                    {/* SUBJECTS */}

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                      <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-100 bg-white text-violet-600">
                          <BookOpen size={18} />
                        </div>

                        <div>
                          <h5 className="font-bold text-slate-900">
                            Subjects
                          </h5>

                          <p className="text-xs text-slate-500">
                            {form.grade}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {form.subjects.map((subject) => (
                          <span
                            key={subject}
                            className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700"
                          >
                            {subject}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* GUARDIAN */}

                    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
                      <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-100 bg-white text-emerald-600">
                          <Users size={18} />
                        </div>

                        <div>
                          <h5 className="font-bold text-slate-900">
                            Guardian
                          </h5>

                          <p className="text-xs text-slate-500">
                            Parent/guardian information
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-4 text-sm sm:grid-cols-2">
                        <ReviewItem
                          label="Name"
                          value={`${form.guardianFirstName} ${form.guardianLastName}`}
                        />

                        <ReviewItem
                          label="Relationship"
                          value={form.guardianRelationship}
                        />

                        <ReviewItem
                          label="Phone"
                          value={form.guardianPhone}
                        />

                        <ReviewItem
                          label="Location"
                          value={`${form.city}, ${form.state}`}
                        />
                      </div>
                    </div>

                    {/* PAYMENT */}

                    <div className="overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-violet-50">
                      <div className="border-b border-blue-100 px-5 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-white">
                            <WalletCards
                              size={20}
                              className="text-blue-600"
                            />
                          </div>

                          <div>
                            <h5 className="font-bold text-slate-900">
                              Acceptance Fee
                            </h5>

                            <p className="text-xs text-slate-500">
                              Payment required after registration
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-px bg-blue-100 sm:grid-cols-2">
                        <div className="bg-white p-5">
                          <p className="text-xs font-medium text-slate-500">
                            Amount
                          </p>

                          <p className="mt-1 text-2xl font-black text-blue-700">
                            ₦2,000
                          </p>
                        </div>

                        <div className="bg-white p-5">
                          <p className="text-xs font-medium text-slate-500">
                            Payment Method
                          </p>

                          <p className="mt-1 font-bold text-slate-900">
                            Bank Transfer
                          </p>
                        </div>

                        <div className="bg-white p-5">
                          <p className="text-xs font-medium text-slate-500">
                            Bank / Wallet
                          </p>

                          <p className="mt-1 font-bold text-slate-900">
                            Opay
                          </p>
                        </div>

                        <div className="bg-white p-5">
                          <p className="text-xs font-medium text-slate-500">
                            Account Number
                          </p>

                          <p className="mt-1 font-mono font-bold tracking-wide text-blue-700">
                            8104264197
                          </p>
                        </div>

                        <div className="bg-white p-5 sm:col-span-2">
                          <p className="text-xs font-medium text-slate-500">
                            Account Name
                          </p>

                          <p className="mt-1 font-bold text-slate-900">
                            Komolafe Damilare Paul
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-blue-100 px-5 py-4">
                        <p className="text-xs leading-5 text-slate-600">
                          After submitting this registration, you
                          will be taken to the payment page where
                          you can complete the ₦2,000 transfer
                          and submit your payment reference for
                          verification.
                        </p>
                      </div>
                    </div>

                    {/* AGREEMENT */}

                    <label className="flex cursor-pointer gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <input
                        type="checkbox"
                        name="agree"
                        checked={form.agree}
                        onChange={handleChange}
                        className="mt-1 h-4 w-4 accent-blue-600"
                      />

                      <span className="text-sm leading-6 text-slate-600">
                        I confirm that the information provided
                        is accurate and I agree to the Scholiqen
                        Academy enrollment terms. I understand
                        that the acceptance fee is{" "}
                        <strong className="text-blue-700">
                          ₦2,000
                        </strong>{" "}
                        and payment must be verified before final
                        approval.
                      </span>
                    </label>

                    {errors.agree && (
                      <p className="flex items-center gap-2 text-sm text-red-600">
                        <AlertCircle size={16} />
                        {errors.agree}
                      </p>
                    )}

                    {errors.submit && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {errors.submit}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* FOOTER */}

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 px-6 py-5 sm:flex-row sm:items-center sm:justify-between md:px-8">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                <ArrowLeft size={17} />
                Back
              </button>

              {currentStep < STEPS.length ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700"
                >
                  Continue
                  <ChevronRight size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={submitEnrollment}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-600/15 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        size={18}
                        className="animate-spin"
                      />
                      Creating Enrollment...
                    </>
                  ) : (
                    <>
                      Submit Registration
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
