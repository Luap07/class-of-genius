
import React from "react";
import { AnimatePresence, motion } from "framer-motion";

import Dashboard from "../../pages/lms/Dashboard";
import Course from "../../pages/lms/Course";
import Lesson from "../../pages/lms/Lesson";

const pageAnimation = {
  hidden: {
    opacity: 0,
    y: 14,
    filter: "blur(4px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
  },
  exit: {
    opacity: 0,
    y: -10,
    filter: "blur(3px)",
  },
};

const MainContent = ({ activePage, setActivePage }) => {
  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Dashboard setActivePage={setActivePage} />;

      case "course":
        return <Course />;

      case "lesson":
        return <Lesson />;

      default:
        return <Dashboard setActivePage={setActivePage} />;
    }
  };

  return (
    <main className="relative isolate min-h-[calc(100vh-64px)] w-full">

      {/* =====================================================
          PREMIUM ACADEMIC BACKGROUND
      ===================================================== */}

      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">

        {/* Blue ambient light */}
        <div
          className="
            absolute -left-32 top-0
            h-[420px] w-[420px]
            rounded-full blur-[120px]
          "
          style={{
            background: "rgba(83, 151, 226, 0.10)",
          }}
        />

        {/* Cyan ambient light */}
        <div
          className="
            absolute -right-32 top-[28%]
            h-[420px] w-[420px]
            rounded-full blur-[130px]
          "
          style={{
            background: "rgba(48, 181, 207, 0.09)",
          }}
        />

        {/* Soft lavender lower glow */}
        <div
          className="
            absolute bottom-[-180px] left-[30%]
            h-[420px] w-[420px]
            rounded-full blur-[140px]
          "
          style={{
            background: "rgba(125, 142, 218, 0.08)",
          }}
        />

        {/* Fine premium texture */}
        <div
          className="absolute inset-0 opacity-[0.20]"
          style={{
            backgroundImage:
              "radial-gradient(#8ca5c1 0.7px, transparent 0.7px)",
            backgroundSize: "25px 25px",
          }}
        />

      </div>

      {/* =====================================================
          PAGE CONTENT
      ===================================================== */}

      <div className="relative z-10 mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-9">

        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            variants={pageAnimation}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{
              duration: 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="w-full"
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>

      </div>
    </main>
  );
};

export default MainContent;
