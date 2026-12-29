
import React, { useEffect, useState } from "react";
import {
  Menu,
  Bell,
  Search,
  UserCircle,
  LogOut,
  ChevronDown,
} from "lucide-react";

import { motion, AnimatePresence } from "framer-motion";
import Cog from "../../assets/cog.png";
import { useSearch } from "../../context/SearchContext";

const Topbar = ({ onMenuClick }) => {
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileImage, setProfileImage] = useState("");

  const { searchValue, setSearchValue } = useSearch();

  useEffect(() => {
    const loadProfileImage = () => {
      try {
        const storedUser =
          localStorage.getItem("scholiqen_academy_user") ||
          localStorage.getItem("academy_user") ||
          localStorage.getItem("student") ||
          localStorage.getItem("scholiqen_user");

        if (!storedUser) return;

        const user = JSON.parse(storedUser);

        const image =
          user?.profile_image_url ||
          user?.profileImageUrl ||
          user?.profile_image ||
          user?.profileImage ||
          user?.photo_url ||
          user?.photoUrl ||
          user?.avatar ||
          user?.image ||
          "";

        if (image) {
          const resolvedImage = /^https?:\/\//i.test(image)
            ? image
            : image.startsWith("/")
              ? `${window.location.origin}${image}`
              : `${window.location.origin}/${image}`;

          setProfileImage(resolvedImage);
        }
      } catch (error) {
        console.error("Unable to load profile image:", error);
      }
    };

    loadProfileImage();

    window.addEventListener("student-profile-updated", loadProfileImage);

    return () => {
      window.removeEventListener(
        "student-profile-updated",
        loadProfileImage
      );
    };
  }, []);

  const handleLogout = () => {
    const keys = [
      "scholiqen_academy_token",
      "scholiqen_academy_user",
      "academy_token",
      "scholiqen_token",
      "access_token",
      "token",
      "academy_user",
      "student",
      "scholiqen_user",
    ];

    keys.forEach((key) => localStorage.removeItem(key));

    window.location.href = "/academy/student-enrollment-login";
  };

  return (
    <div
      className="
        flex h-full w-full items-center justify-between
        gap-3
      "
    >
      {/* LEFT BRAND */}
      <div className="flex min-w-0 items-center gap-4">

        <button
          type="button"
          onClick={onMenuClick}
          className="
            rounded-xl border border-slate-200
            bg-white/80 p-2.5 text-[#193b5e]
            shadow-sm transition
            hover:border-cyan-300 hover:bg-cyan-50
            lg:hidden
          "
        >
          <Menu size={21} />
        </button>

        <div className="flex items-center gap-3">
          <div
            className="
              flex h-10 w-10 items-center justify-center
              rounded-2xl border border-blue-100
              bg-gradient-to-br from-white to-blue-50
              shadow-[0_3px_12px_rgba(37,99,170,0.09)]
            "
          >
            <img
              src={Cog}
              alt="Scholiqen"
              className="h-7 w-7 object-contain"
            />
          </div>

          <div className="hidden sm:block">
            <h1 className="text-lg font-black tracking-wide text-[#102b49]">
              SCHOLIQEN<span className="text-cyan-600">.</span>
            </h1>

            <p className="text-[9px] font-semibold uppercase tracking-[0.19em] text-slate-400">
              Learn Beyond Limits
            </p>
          </div>
        </div>
      </div>

      {/* SEARCH */}
      <div
        className="
          hidden w-full max-w-[420px]
          items-center gap-3
          rounded-2xl border border-slate-200/90
          bg-white/75 px-4 py-3
          shadow-[0_3px_14px_rgba(35,65,100,0.035)]
          transition
          focus-within:border-cyan-300
          focus-within:bg-white
          focus-within:shadow-[0_0_0_3px_rgba(6,182,212,0.08)]
          md:flex
        "
      >
        <Search size={19} className="shrink-0 text-slate-400" />

        <input
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          placeholder="Search courses, labs, lessons..."
          className="
            w-full bg-transparent text-sm
            font-medium text-[#183653]
            outline-none placeholder:text-slate-400
          "
        />
      </div>

      {/* RIGHT ACTIONS */}
      <div className="flex shrink-0 items-center gap-3">

        {/* NOTIFICATIONS */}
        <button
          type="button"
          aria-label="Notifications"
          className="
            relative rounded-xl
            border border-slate-200
            bg-white/80 p-2.5
            text-slate-500 shadow-sm
            transition hover:border-cyan-300
            hover:bg-cyan-50 hover:text-cyan-700
          "
        >
          <Bell size={20} />

          <span
            className="
              absolute right-2 top-2
              h-2 w-2 rounded-full
              bg-cyan-500
              ring-[3px] ring-white
            "
          />
        </button>

        {/* PROFILE IMAGE + LOGOUT */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((previous) => !previous)}
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            className="
              flex items-center gap-2
              rounded-2xl border border-slate-200
              bg-white/85 p-1.5
              shadow-[0_3px_14px_rgba(35,65,100,0.06)]
              transition
              hover:border-cyan-300 hover:shadow-md
            "
          >
            <div
              className="
                flex h-10 w-10 items-center
                justify-center overflow-hidden
                rounded-xl bg-gradient-to-br
                from-blue-50 to-cyan-100
              "
            >
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Student profile"
                  className="h-full w-full object-cover"
                  onError={() => setProfileImage("")}
                />
              ) : (
                <UserCircle
                  size={31}
                  className="text-cyan-700"
                />
              )}
            </div>

            <ChevronDown
              size={15}
              className={`mr-1 text-slate-400 transition-transform ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close profile menu"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setProfileOpen(false)}
                />

                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="
                    absolute right-0 top-full z-50 mt-3
                    w-52 overflow-hidden
                    rounded-2xl border border-slate-200
                    bg-white/95 p-2
                    shadow-[0_18px_50px_rgba(24,55,90,0.16)]
                    backdrop-blur-2xl
                  "
                >
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="
                      flex w-full items-center gap-3
                      rounded-xl px-4 py-3
                      text-sm font-semibold
                      text-rose-600 transition
                      hover:bg-rose-50
                    "
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Topbar;
