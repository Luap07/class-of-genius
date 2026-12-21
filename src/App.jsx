
import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

/* ============================================================
   GENERAL PAGES
============================================================ */

import Terms from "./pages/Terms";
import Help from "./pages/Help";
import Privacy from "./pages/Privacy";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import LearningStats from "./pages/LearningStats";
import ResetPassword from "./pages/ResetPassword";

/* ============================================================
   SCHOLIQEN ACADEMY
============================================================ */

import StudentLiveClassroom from "./pages/academy/StudentLiveClassroom";
import StudentTaskSubmission from "./pages/academy/StudentTaskSubmission";
import AcademyEnvironment from "./pages/academy/AcademyEnvironment";
import Academy from "./pages/Academy";
import Academics from "./pages/academy/Academics";
import TutorEnrollmentLogin from "./pages/academy/TutorEnrollmentLogin";
import StudentEnrollmentLogin from "./pages/academy/StudentEnrollmentLogin";
import StudentEnrollment from "./pages/academy/StudentEnrollment";
import TutorEnrollment from "./pages/academy/TutorEnrollment";
import Resources from "./pages/academy/Resources";
import Community from "./pages/academy/Community";
import OurStory from "./pages/academy/OurStory";
import TutorStudents from "./pages/academy/TutorStudents";
import ClassGroupMessages from "./pages/academy/ClassGroupMessages";

/* ============================================================
   STUDENT PORTAL
============================================================ */

import StudentLearningPortal from "./pages/academy/StudentLearningPortal";
import StudentOverview from "./pages/academy/StudentOverview";
import StudentSubjects from "./pages/academy/StudentSubjects";
import StudentLessons from "./pages/academy/StudentLessons";
import StudentTextbooks from "./pages/academy/StudentTextbooks";
import StudentTasks from "./pages/academy/StudentTasks";
import StudentAssignments from "./pages/academy/StudentAssignments";
import StudentAssignmentDetails from "./pages/academy/StudentAssignmentDetails";
import StudentCBT from "./pages/academy/StudentCBT";
import StudentLiveClasses from "./pages/academy/StudentLiveClasses";
import StudentMessages from "./pages/academy/StudentMessages";
import StudentProgress from "./pages/academy/StudentProgress";
import StudentAchievements from "./pages/academy/StudentAchievements";
import StudentProfile from "./pages/academy/StudentProfile";
import StudentChallenges from "./pages/academy/StudentChallenges";
import StudentGameArena from "./pages/academy/games/StudentGameArena";
import BattleArena from "./pages/academy/games/BattleArena";
import SoloBattleSetup from "./pages/academy/games/SoloBattleSetup";
/* STUDENT PRESENTATION VIEWER */

import StudentSlideViewer from "./pages/student/StudentSlideViewer";

/* ============================================================
   TUTOR
============================================================ */

import TutorCreateTask from "./pages/tutor/TutorCreateTask";
import TutorMyTasks from "./pages/tutor/TutorMyTasks";
import TutorTaskSubmissions from "./pages/tutor/TutorTaskSubmissions";
import TutorSlides from "./components/tutor/TutorSlides";
import TutorCreateAssignment from "./pages/tutor/TutorCreateAssignment";
import TutorAssignments from "./pages/tutor/TutorAssignments";
import TutorAssignmentDetails from "./pages/tutor/TutorAssignmentDetails";
import TutorAssignmentSubmissions from "./pages/tutor/TutorAssignmentSubmissions";
import TutorAssignmentSubmissionGrade from "./pages/tutor/TutorAssignmentSubmissionGrade";
import TutorChallenges from "./pages/tutor/TutorChallenges";

import TutorAttendance from "./pages/tutor/TutorAttendance";
import TutorLiveClasses from "./pages/tutor/TutorLiveClasses";
import TutorLiveClassroom from "./pages/tutor/TutorLiveClassroom";
import TutorCreateLesson from "./pages/tutor/TutorCreateLesson";
import TutorLessonPlan from "./pages/tutor/TutorLessonPlan";
import TutorClassDetails from "./pages/tutor/TutorClassDetails";
import TutorDashboard from "./pages/tutor/TutorDashboard";
import TutorClasses from "./pages/tutor/TutorClasses";
import TutorProfile from "./pages/tutor/TutorProfile";
import TutorLayout from "./components/tutor/TutorLayout";
import TutorMaterials from "./pages/tutor/TutorMaterials";
import TutorCalendar from "./pages/tutor/TutorCalendar";
import TutorStudentMessages from "./pages/tutor/TutorStudentMessages";
import TutorAnnouncements from "./pages/tutor/TutorAnnouncements";
import TutorGamesQuestions from "./pages/academy/games/TutorGamesQuestions";

/* ============================================================
   ADMIN
============================================================ */

import Teachers from "./pages/admin/users/Teachers";
import AdminRoutes from "./admin/AdminRoutes";
import ProtectedAdminRoute from "./admin/ProtectedAdminRoute";

/* ============================================================
   LANGUAGE
============================================================ */

import GrammarReader from "./pages/languages/GrammarReader";
import LanguagesHome from "./pages/languages/LanguagesHome";
import LanguageDetails from "./pages/languages/LanguageDetails";

/* ============================================================
   SCHOOLS
============================================================ */

import Polytechnics from "./pages/Polytechnics/Polytechnics";
import PolytechnicDetails from "./pages/Polytechnics/PolytechnicDetails";
import Colleges from "./pages/colleges/Colleges";
import CollegeDetails from "./pages/colleges/CollegeDetails";
import Universities from "./pages/universities/Universities";
import UniversityDetails from "./pages/universities/UniversityDetails";

/* ============================================================
   COMPONENTS
============================================================ */

import Navbar from "./components/Navbar";
import Login from "./components/Login";
import Contact from "./components/Contact";
import ProtectedRoute from "./components/ProtectedRoute";

/* ============================================================
   GENERAL
============================================================ */

import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Libraries from "./pages/Libraries";
import Downloads from "./pages/Downloads";
import History from "./pages/History";
import Connects from "./pages/Connects";
import Requests from "./pages/Requests";
import Connections from "./pages/Connections";
import Services from "./pages/Services";
import ContactInbox from "./pages/ContactInbox";

/* ============================================================
   NOVELS
============================================================ */

import Novels from "./pages/Novels";
import StoryReader from "./pages/StoryReader";
import UploadNovel from "./pages/UploadNovel";
import GenrePayment from "./pages/Payment";

/* ============================================================
   LMS
============================================================ */

import LMSPortal from "./pages/lms/LMSPortal";
import Courses from "./pages/lms/Courses";
import CourseDetails from "./pages/lms/CourseDetails";
import Lesson from "./pages/lms/Lesson";
import VerifyCertificate from "./pages/lms/VerifyCertificate";

import ExploreCategories from "./pages/courses/ExploreCategories";
import ExploreCourses from "./pages/courses/ExploreCourses";
import CategorySubjects from "./pages/courses/CategorySubjects";
import CategorySubjectPayment from "./pages/courses/CategorySubjectPayment";

/* ============================================================
   PDF / VIDEO
============================================================ */

import PDFReader from "./pages/courses/PDFReader";
import VideoReader from "./pages/VideoReader";

/* ============================================================
   INSTRUCTOR
============================================================ */

import BecomeInstructorForm from "./pages/instructor/BecomeInstructorForm";

/* ============================================================
   AI
============================================================ */

import AITutor from "./pages/AITutor";
import AITutorSession from "./pages/AITutorSession";

/* ============================================================
   CBT
============================================================ */

import CBT from "./pages/cbt/CBT";
import SubjectSelect from "./pages/cbt/SubjectSelect";
import CBTExam from "./pages/cbt/CBTExam";
import CBTInstruction from "./pages/cbt/CBTInstruction";
import CBTPayment from "./pages/cbt/CBTPayment";

/* ============================================================
   VIRTUAL LAB
============================================================ */

import VirtualLabLanding from "./pages/VirtualLab";
import PhysicsLab from "./pages/PhysicsLab";
import ChemistryLab from "./pages/ChemistryLab";
import BiologyLab from "./pages/BiologyLab";
import MathematicsLab from "./pages/MathematicsLab";
import WorkEnergySimulation from "./pages/WorkEnergySimulation";
import About from "./pages/VirtualLab/About";
import LabPayment from "./pages/VirtualLab/LabPayment";

/* ============================================================
   SUPPORT
============================================================ */

import SupportHome from "./pages/support/SupportHome";
import FAQ from "./pages/support/FAQ";
import ChatSupport from "./pages/support/ChatSupport";

/* ============================================================
   DASHBOARD LAYOUT
============================================================ */

import DashboardLayout from "./layout/DashboardLayout";

/* ============================================================
   ACADEMY AUTH KEYS
============================================================ */

const ACADEMY_TOKEN_KEY = "scholiqen_academy_token";
const ACADEMY_USER_KEY = "scholiqen_academy_user";

const getAcademyToken = () => {
  try {
    const tokenKeys = [
      ACADEMY_TOKEN_KEY,
      "academy_token",
      "scholiqen_token",
      "access_token",
      "token",
    ];

    for (const key of tokenKeys) {
      const value = localStorage.getItem(key);

      if (value && value.trim()) {
        return value.trim();
      }
    }
  } catch (error) {
    console.error("Unable to read Academy token:", error);
  }

  return "";
};

/* ============================================================
   GET ACADEMY USER
============================================================ */

const getAcademyUser = () => {
  try {
    const candidates = [
      { key: ACADEMY_USER_KEY, tutorHint: false },
      { key: "tutor", tutorHint: true },
      { key: "academyTutor", tutorHint: true },
      { key: "scholiqen_user", tutorHint: false },
    ];

    for (const candidate of candidates) {
      const raw = localStorage.getItem(candidate.key);

      if (!raw) continue;

      let parsed;

      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }

      if (!parsed || typeof parsed !== "object") continue;

      const user =
        parsed.user && typeof parsed.user === "object"
          ? { ...parsed, ...parsed.user }
          : parsed;

      const userType = String(
        user.userType ||
          user.user_type ||
          user.role ||
          user.accountType ||
          ""
      )
        .trim()
        .toLowerCase();

      if (!userType && candidate.tutorHint) {
        return {
          ...user,
          userType: "tutor",
        };
      }

      return user;
    }
  } catch (error) {
    console.error("Unable to read Academy user:", error);
  }

  return null;
};

/* ============================================================
   GET VALID TUTOR REFERENCE
============================================================ */

const getTutorReference = (user) => {
  if (!user || typeof user !== "object") return "";

  const candidates = [
    user.reference,
    user.tutorReference,
    user.tutor_reference,
    user.applicationReference,
    user.application_reference,

    user.tutor?.reference,
    user.tutor?.tutorReference,
    user.tutor?.tutor_reference,
    user.tutor?.applicationReference,
    user.tutor?.application_reference,

    user.user?.reference,
    user.user?.tutorReference,
    user.user?.tutor_reference,
    user.user?.applicationReference,
    user.user?.application_reference,
  ];

  for (const candidate of candidates) {
    const reference = String(candidate || "").trim();

    if (/^SQA-/i.test(reference)) return reference;
  }

  return "";
};

/* ============================================================
   AUTHENTICATION LOADING
============================================================ */

const AuthLoading = ({ tutor = false }) => (
  <div
    className={`flex min-h-screen items-center justify-center ${
      tutor ? "bg-[#030712]" : "bg-[#050816]"
    } text-white`}
  >
    <div className="text-center">
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-cyan-400" />

      <p className="mt-4 text-sm text-slate-400">
        {tutor ? "Loading Tutor Workspace..." : "Loading Academy Portal..."}
      </p>
    </div>
  </div>
);

/* ============================================================
   ACADEMY STUDENT PROTECTED ROUTE
============================================================ */

const AcademyProtectedRoute = ({ children }) => {
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [authenticated, setAuthenticated] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    const checkAcademyAuthentication = () => {
      try {
        const token = getAcademyToken();
        const user = getAcademyUser();

        const userType = String(
          user?.userType ||
            user?.user_type ||
            user?.role ||
            user?.accountType ||
            ""
        )
          .trim()
          .toLowerCase();

        const valid =
          Boolean(token) &&
          Boolean(user) &&
          userType === "student";

        if (mounted) {
          setAuthenticated(valid);
          setCheckingAuth(false);
        }
      } catch (error) {
        console.error("Academy Student Authentication Error:", error);

        if (mounted) {
          setAuthenticated(false);
          setCheckingAuth(false);
        }
      }
    };

    checkAcademyAuthentication();

    return () => {
      mounted = false;
    };
  }, []);

  if (checkingAuth) return <AuthLoading />;

  if (!authenticated) {
    return (
      <Navigate
        to="/academy/student-enrollment-login"
        replace
      />
    );
  }

  return children;
};

/* ============================================================
   ACADEMY TUTOR PROTECTED ROUTE
============================================================ */

const TutorProtectedRoute = ({ children }) => {
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [authenticated, setAuthenticated] = React.useState(false);

  React.useEffect(() => {
    let mounted = true;

    const checkTutorAuthentication = () => {
      try {
        const token = getAcademyToken();
        const user = getAcademyUser();

        const userType = String(
          user?.userType ||
            user?.user_type ||
            user?.role ||
            user?.accountType ||
            ""
        )
          .trim()
          .toLowerCase();

        const tutorReference = getTutorReference(user);

        const valid =
          Boolean(token) &&
          Boolean(user) &&
          userType === "tutor" &&
          Boolean(tutorReference);

        if (!valid) {
          console.warn("Tutor authentication check failed.", {
            hasToken: Boolean(token),
            hasUser: Boolean(user),
            userType,
            hasValidTutorReference: Boolean(tutorReference),
          });
        }

        if (mounted) {
          setAuthenticated(valid);
          setCheckingAuth(false);
        }
      } catch (error) {
        console.error("Tutor Authentication Error:", error);

        if (mounted) {
          setAuthenticated(false);
          setCheckingAuth(false);
        }
      }
    };

    checkTutorAuthentication();

    return () => {
      mounted = false;
    };
  }, []);

  if (checkingAuth) return <AuthLoading tutor />;

  if (!authenticated) {
    return (
      <Navigate
        to="/academy/login"
        replace
      />
    );
  }

  return children;
};

/* ============================================================
   PAGE WRAPPER
============================================================ */

const PageWrapper = ({ children }) => (
  <motion.div
    className="w-full"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.25 }}
  >
    {children}
  </motion.div>
);

/* ============================================================
   TUTOR ERROR FALLBACK
============================================================ */

const TutorFallback = () => (
  <div className="min-h-screen bg-[#030712] px-6 py-20 text-white">
    <div className="mx-auto max-w-2xl rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center shadow-2xl">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-2xl">
        🎓
      </div>

      <h1 className="mt-6 text-2xl font-bold">Tutor Workspace</h1>

      <p className="mt-3 text-sm leading-6 text-slate-400">
        Your tutor account is authenticated, but this tutor feature
        has not been connected yet.
      </p>

      <button
        type="button"
        onClick={() => {
          window.location.href = "/academy/tutor";
        }}
        className="mt-6 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
      >
        Open Tutor Dashboard
      </button>
    </div>
  </div>
);

/* ============================================================
   ANIMATED ROUTES
============================================================ */

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>

        {/* HOME */}

        <Route
          path="/"
          element={
            <>
              <Navbar />
              <PageWrapper>
                <Home />
              </PageWrapper>
            </>
          }
        />

        {/* LOGIN */}

        <Route path="/login" element={<Login />} />

        {/* PROFILE */}

        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <Profile />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile/edit"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <EditProfile />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        {/* GENERAL */}

        <Route
          path="/contact"
          element={
            <PageWrapper>
              <Contact />
            </PageWrapper>
          }
        />

        <Route
          path="/learning-stats"
          element={
            <ProtectedRoute>
              <LearningStats />
            </ProtectedRoute>
          }
        />

        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/help" element={<Help />} />
        <Route path="/settings" element={<Settings />} />

        <Route
          path="/services"
          element={
            <PageWrapper>
              <Services />
            </PageWrapper>
          }
        />

        <Route
          path="/our-story"
          element={
            <PageWrapper>
              <OurStory />
            </PageWrapper>
          }
        />

        {/* SCHOLIQEN ACADEMY — PUBLIC PAGES */}

        <Route
          path="/academy"
          element={
            <PageWrapper>
              <AcademyEnvironment />
            </PageWrapper>
          }
        />

        <Route
          path="/academy/sign-in"
          element={
            <PageWrapper>
              <Academy />
            </PageWrapper>
          }
        />

        <Route
          path="/academy/academics"
          element={
            <PageWrapper>
              <Academics />
            </PageWrapper>
          }
        />

        <Route
          path="/academy/resources"
          element={
            <PageWrapper>
              <Resources />
            </PageWrapper>
          }
        />

        <Route
          path="/academy/community"
          element={
            <PageWrapper>
              <Community />
            </PageWrapper>
          }
        />

        {/* LEGACY ACADEMY URLS */}

        <Route
          path="/academy/our-story"
          element={<Navigate to="/our-story" replace />}
        />

        <Route
          path="/academics"
          element={<Navigate to="/academy/academics" replace />}
        />

        <Route
          path="/resources"
          element={<Navigate to="/academy/resources" replace />}
        />

        <Route
          path="/community"
          element={<Navigate to="/academy/community" replace />}
        />

        {/* STUDENT LOGIN */}

        <Route
          path="/academy/student-enrollment-login"
          element={
            <PageWrapper>
              <StudentEnrollmentLogin />
            </PageWrapper>
          }
        />

        {/* TUTOR LOGIN */}

        <Route
          path="/academy/login"
          element={
            <PageWrapper>
              <TutorEnrollmentLogin />
            </PageWrapper>
          }
        />

        {/* STUDENT ENROLLMENT */}

        <Route
          path="/academy/student-enrollment"
          element={
            <PageWrapper>
              <StudentEnrollment />
            </PageWrapper>
          }
        />

        {/* TUTOR ENROLLMENT */}

        <Route
          path="/academy/tutor-enrollment"
          element={
            <PageWrapper>
              <TutorEnrollment />
            </PageWrapper>
          }
        />

        {/* ====================================================
            STUDENT LEARNING PORTAL
        ==================================================== */}

        <Route
          path="/academy/student"
          element={
            <AcademyProtectedRoute>
              <PageWrapper>
                <StudentLearningPortal />
              </PageWrapper>
            </AcademyProtectedRoute>
          }
        >
          <Route index element={<StudentOverview />} />

          <Route path="subjects" element={<StudentSubjects />} />

          <Route path="lessons" element={<StudentLessons />} />

          <Route path="textbooks" element={<StudentTextbooks />} />

          <Route
            path="class-group"
            element={<ClassGroupMessages />}
          />

          <Route path="tasks" element={<StudentTasks />} />

          <Route
            path="assignments"
            element={<StudentAssignments />}
          />

          <Route
            path="assignments/:id"
            element={<StudentAssignmentDetails />}
          />

          <Route
            path="assignments/:id/result"
            element={<StudentAssignmentDetails />}
          />

          <Route
            path="challenges"
            element={<StudentChallenges />}
          />
          <Route
  path="games"
  element={<StudentGameArena />}
/>
<Route
  path="/academy/student/games/:id"
  element={<BattleArena />}
/>
<Route
  path="/academy/student/games/solo-setup"
  element={<SoloBattleSetup />}
/>
          <Route path="cbt" element={<StudentCBT />} />

          <Route path="live" element={<StudentLiveClasses />} />

          <Route path="messages" element={<StudentMessages />} />

          <Route path="progress" element={<StudentProgress />} />

          <Route
            path="achievements"
            element={<StudentAchievements />}
          />

          <Route path="profile" element={<StudentProfile />} />
        </Route>

        {/* STUDENT LESSON PDF READER */}

        <Route
          path="/academy/student/pdf/:id"
          element={
            <AcademyProtectedRoute>
              <PageWrapper>
                <PDFReader />
              </PageWrapper>
            </AcademyProtectedRoute>
          }
        />

        {/* STUDENT SLIDE VIEWER */}

        <Route
          path="/academy/student/slides/:id"
          element={
            <AcademyProtectedRoute>
              <StudentSlideViewer />
            </AcademyProtectedRoute>
          }
        />

        {/* STUDENT LIVE CLASSROOM */}

        <Route
          path="/academy/live-class/:roomCode"
          element={
            <AcademyProtectedRoute>
              <StudentLiveClassroom />
            </AcademyProtectedRoute>
          }
        />

        {/* ====================================================
            TUTOR ROUTES
        ==================================================== */}

        <Route
          path="/academy/tutor"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Tutor Dashboard">
                <TutorDashboard />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/dashboard"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Tutor Dashboard">
                <TutorDashboard />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/live/:id"
          element={
            <TutorProtectedRoute>
              <TutorLiveClassroom />
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/materials"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="My Materials">
                <TutorMaterials />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/classes"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="My Classes">
                <TutorClasses />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/classes/:grade"
          element={
            <TutorProtectedRoute>
              <TutorLayout>
                <TutorClassDetails />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/tasks/create"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Create Task">
                <TutorCreateTask />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/tasks"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="My Tasks">
                <TutorMyTasks />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/tasks/submissions"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Task Submissions">
                <TutorTaskSubmissions />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/assignments/create"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Create Assignment">
                <TutorCreateAssignment />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/assignments/submissions"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Assignment Submissions">
                <TutorAssignmentSubmissions />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/assignments/grading"
          element={
            <Navigate
              to="/academy/tutor/assignments/submissions"
              replace
            />
          }
        />

        <Route
          path="/academy/tutor/assignments"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="My Assignments">
                <TutorAssignments />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/assignments/:id/submissions"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Assignment Submissions">
                <TutorAssignmentSubmissions />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/assignments/:id/submissions/:submissionId"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Grade Submission">
                <TutorAssignmentSubmissionGrade />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/assignments/:id"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Assignment">
                <TutorAssignmentDetails />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/lessons/create"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Create Lesson">
                <TutorCreateLesson />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/lessons"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Lesson Plan">
                <TutorLessonPlan />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/messages/students"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Student Messages">
                <TutorStudentMessages />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/announcements"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Tutor Announcements">
                <TutorAnnouncements />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        <Route
          path="/academy/tutor/task/submissions"
          element={
            <Navigate
              to="/academy/tutor/tasks/submissions"
              replace
            />
          }
        />

        <Route
          path="/academy/tutor/profile"
          element={
            <TutorProtectedRoute>
              <TutorProfile />
            </TutorProtectedRoute>
          }
        />

        {/* TUTOR SLIDES STUDIO */}

        <Route
          path="/academy/tutor/teaching-studio/slides"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Slides Studio">
                <TutorSlides />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        {/* TUTOR GAMES QUESTIONS STUDIO */}

        <Route
          path="/academy/tutor/teaching-studio/games-questions"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Games Questions Studio">
                <TutorGamesQuestions />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        {/* TUTOR CHALLENGES STUDIO */}

        <Route
          path="/academy/tutor/teaching-studio/challenges"
          element={
            <TutorProtectedRoute>
              <TutorLayout title="Challenge Studio">
                <TutorChallenges />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        {/* OLD CHALLENGES URL — REDIRECT TO NEW STUDIO */}

        <Route
          path="/academy/tutor/challenges"
          element={
            <Navigate
              to="/academy/tutor/teaching-studio/challenges"
              replace
            />
          }
        />

        {/* UNKNOWN TUTOR ROUTES */}

        <Route
          path="/academy/tutor/*"
          element={
            <TutorProtectedRoute>
              <TutorLayout>
                <TutorFallback />
              </TutorLayout>
            </TutorProtectedRoute>
          }
        />

        {/* ====================================================
            ADMIN
        ==================================================== */}

        <Route
          path="/admin/users/teachers"
          element={
            <ProtectedRoute>
              <Teachers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/*"
          element={
            <ProtectedAdminRoute>
              <AdminRoutes />
            </ProtectedAdminRoute>
          }
        />

        {/* ====================================================
            LANGUAGE
        ==================================================== */}

        <Route path="/languages" element={<LanguagesHome />} />

        <Route
          path="/languages/:id"
          element={
            <PageWrapper>
              <LanguageDetails />
            </PageWrapper>
          }
        />

        <Route
          path="/grammar/:id"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <GrammarReader />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        {/* ====================================================
            SUPPORT
        ==================================================== */}

        <Route path="/support" element={<SupportHome />} />
        <Route path="/support/chat" element={<ChatSupport />} />
        <Route path="/support/faq" element={<FAQ />} />

        {/* ====================================================
            AI TUTOR
        ==================================================== */}

        <Route
          path="/ai-tutor"
          element={
            <PageWrapper>
              <AITutor />
            </PageWrapper>
          }
        />

        <Route
          path="/ai-tutor/session"
          element={
            <PageWrapper>
              <AITutorSession />
            </PageWrapper>
          }
        />

        {/* ====================================================
            NOVELS
        ==================================================== */}

        <Route
          path="/novels"
          element={
            <PageWrapper>
              <Novels />
            </PageWrapper>
          }
        />

        <Route
          path="/genre-payment/:genre"
          element={
            <PageWrapper>
              <GenrePayment />
            </PageWrapper>
          }
        />

        <Route
          path="/story/:id"
          element={
            <PageWrapper>
              <StoryReader />
            </PageWrapper>
          }
        />

        <Route
          path="/upload-novel"
          element={
            <PageWrapper>
              <UploadNovel />
            </PageWrapper>
          }
        />

        {/* ====================================================
            INSTRUCTOR
        ==================================================== */}

        <Route
          path="/become-instructor"
          element={<BecomeInstructorForm />}
        />

        {/* CERTIFICATE */}

        <Route
          path="/verify/:certificate_number"
          element={<VerifyCertificate />}
        />

        {/* CONTACT INBOX */}

        <Route
          path="/contact-inbox"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <ContactInbox />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        {/* ====================================================
            DASHBOARD
        ==================================================== */}

        <Route
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/libraries" element={<Libraries />} />
          <Route path="/downloads" element={<Downloads />} />
          <Route path="/history" element={<History />} />
          <Route path="/connects" element={<Connects />} />
          <Route path="/requests" element={<Requests />} />
          <Route path="/connections" element={<Connections />} />
        </Route>

        {/* ====================================================
            VIRTUAL LAB
        ==================================================== */}

        <Route
          path="/lab"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <VirtualLabLanding />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/payment/:subject"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <LabPayment />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/physics"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <PhysicsLab />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/chemistry"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <ChemistryLab />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/biology"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <BiologyLab />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/mathematics"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <MathematicsLab />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/work-energy"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <WorkEnergySimulation />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lab/about"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <About />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        {/* ====================================================
            GENERAL PDF / VIDEO
        ==================================================== */}

        <Route
          path="/pdf/:id"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <PDFReader />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/video/:id"
          element={
            <AcademyProtectedRoute>
              <PageWrapper>
                <VideoReader />
              </PageWrapper>
            </AcademyProtectedRoute>
          }
        />

        {/* ====================================================
            CBT
        ==================================================== */}

        <Route
          path="/cbt"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CBT />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/cbt/payment/:exam"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CBTPayment />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/cbt/instruction"
          element={
            <ProtectedRoute>
              <CBTInstruction />
            </ProtectedRoute>
          }
        />

        <Route
          path="/cbt/exam/:exam"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <SubjectSelect />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/cbt/start"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CBTExam />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        {/* ====================================================
            LMS
        ==================================================== */}

        <Route
          path="/lms"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <LMSPortal />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/courses"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <Courses />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/subjects"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <ExploreCategories />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/explore"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <ExploreCourses />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/courses/category/:categoryId"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CategorySubjects />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/courses/category/:categoryId/payment"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CategorySubjectPayment />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/courses/:id"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CourseDetails />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/course/:id"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CourseDetails />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lms/course/:id"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <CourseDetails />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        <Route
          path="/lms/course/:id/lesson/:lessonId"
          element={
            <ProtectedRoute>
              <PageWrapper>
                <Lesson />
              </PageWrapper>
            </ProtectedRoute>
          }
        />

        {/* ====================================================
            UNIVERSITIES
        ==================================================== */}

        <Route path="/universities" element={<Universities />} />

        <Route
          path="/universities/:id"
          element={<UniversityDetails />}
        />

        {/* COLLEGES */}

        <Route path="/colleges" element={<Colleges />} />

        <Route
          path="/colleges/:id"
          element={<CollegeDetails />}
        />

        {/* POLYTECHNICS */}

        <Route path="/polytechnics" element={<Polytechnics />} />

        <Route
          path="/polytechnics/:id"
          element={<PolytechnicDetails />}
        />

        {/* ====================================================
            UNKNOWN STUDENT ROUTES
        ==================================================== */}

        <Route
          path="/academy/student/*"
          element={
            <AcademyProtectedRoute>
              <Navigate to="/academy/student" replace />
            </AcademyProtectedRoute>
          }
        />

        {/* ====================================================
            404
        ==================================================== */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </AnimatePresence>
  );
};

/* ============================================================
   APP
============================================================ */

function App() {
  return (
    <Router>
      <AnimatedRoutes />
    </Router>
  );
}

export default App;
