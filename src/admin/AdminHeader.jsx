
import React, { useEffect, useState } from "react";
import {
  Search,
  Bell,
  Settings,
  UserCircle2,
  Sun,
  Moon,
} from "lucide-react";

const AdminHeader = () => {
  const [dateTime, setDateTime] = useState(new Date());
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setDateTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-blue-100 bg-[#dce6fa]/95  backdrop-blur-md">
      <div className="flex h-20 items-center justify-between px-6">

        {/* Left Section */}
        <div className="flex flex-col">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Admin Dashboard
          </h1>

          <p className="text-xs font-medium text-slate-500">
            {dateTime.toLocaleDateString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
            {" • "}
            {dateTime.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        {/* Search Bar */}
        <div className="mx-8 hidden max-w-md flex-1 lg:flex">
          <div className="group relative w-full">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-600"
            />

            <input
              type="text"
              placeholder="Search data..."
              className="w-full rounded-full border border-blue-100 bg-white/80 py-2.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2">
          {[
            {
              icon: darkMode ? Sun : Moon,
              onClick: () => setDarkMode(!darkMode),
            },
            { icon: Bell },
            { icon: Settings },
          ].map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={item.onClick}
              className="relative rounded-full border border-blue-100 bg-white/80 p-2.5 text-slate-600 transition-all hover:bg-blue-600 hover:text-white"
            >
              <item.icon size={20} />

              {idx === 1 && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-[#eef3ff]" />
              )}
            </button>
          ))}

          {/* Profile */}
          <div className="ml-2 flex items-center gap-3 border-l border-blue-200 pl-4">
            <div className="hidden text-right md:block">
              <p className="text-sm font-semibold text-slate-900">
                Scholiqen Admin
              </p>

              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                Super Admin
              </p>
            </div>

            <UserCircle2
              size={36}
              className="cursor-pointer text-slate-500 transition-colors hover:text-blue-600"
            />
          </div>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;
