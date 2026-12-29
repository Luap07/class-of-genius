
import React, { useState } from "react";

import Topbar from "../../components/lms/Topbar";
import MainContent from "../../components/lms/MainContent";

import { LMSProvider } from "../../context/LMSContext";

const LMSPortalContent = () => {
  const [activePage, setActivePage] = useState("dashboard");

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden text-[#172d49]"
      style={{
        background:
          "linear-gradient(135deg, #edf4fb 0%, #e8f0f9 42%, #f3f6fc 100%)",
      }}
    >
      {/* =====================================================
          AMBIENT BACKGROUND
      ===================================================== */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Blue ambient glow */}
        <div
          className="absolute -left-32 -top-40 h-[520px] w-[520px] rounded-full blur-[120px]"
          style={{ background: "rgba(89, 155, 231, 0.16)" }}
        />

        {/* Cyan ambient glow */}
        <div
          className="absolute -right-40 top-[20%] h-[500px] w-[500px] rounded-full blur-[140px]"
          style={{ background: "rgba(65, 190, 213, 0.12)" }}
        />

        {/* Soft lavender glow */}
        <div
          className="absolute -bottom-48 left-[35%] h-[520px] w-[520px] rounded-full blur-[150px]"
          style={{ background: "rgba(139, 155, 230, 0.10)" }}
        />

        {/* Fine background texture */}
        <div
          className="absolute inset-0 opacity-[0.22]"
          style={{
            backgroundImage:
              "radial-gradient(#9aafc8 0.7px, transparent 0.7px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Gentle top highlight */}
        <div
          className="absolute inset-x-0 top-0 h-40"
          style={{
            background:
              "linear-gradient(to bottom, rgba(255,255,255,0.48), transparent)",
          }}
        />
      </div>

      {/* =====================================================
          TOPBAR
      ===================================================== */}

      <header
        className="
          sticky top-0 z-50
          h-16 w-full
          border-b border-white/80
          bg-white/85
          shadow-[0_4px_24px_rgba(31,65,104,0.045)]
          backdrop-blur-2xl
        "
      >
        <div className="mx-auto flex h-full w-full max-w-[1600px] items-center px-6 lg:px-8">
          <div className="w-full min-w-0">
            <Topbar />
          </div>
        </div>
      </header>

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <main className="relative min-h-[calc(100vh-4rem)] w-full overflow-y-auto">
        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-5 py-7 sm:px-6 lg:px-8 lg:py-9">
          <MainContent
            activePage={activePage}
            setActivePage={setActivePage}
          />
        </div>
      </main>
    </div>
  );
};

const LMSPortal = () => {
  return (
    <LMSProvider>
      <LMSPortalContent />
    </LMSProvider>
  );
};

export default LMSPortal;
