import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { CloudSun, MapPin, Loader2 } from "lucide-react";

import DashboardHeader from "../components/DashboardHeader";

const DashboardLayout = () => {
  const location = useLocation();

  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState("");

  /* =========================================================
     WEATHER
  ========================================================= */

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY;

        if (!apiKey) {
          setWeatherError("Weather unavailable");
          return;
        }

        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?q=Lagos&units=metric&appid=${apiKey}`
        );

        if (!response.ok) {
          setWeatherError("Weather unavailable");
          return;
        }

        const data = await response.json();

        if (Number(data.cod) !== 200) {
          setWeatherError("Weather unavailable");
          return;
        }

        setWeather(data);
        setWeatherError("");
      } catch (error) {
        console.error("Weather Error:", error);
        setWeatherError("Unable to load weather");
      }
    };

    fetchWeather();
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#f3f6fb] text-[#172b4d]">

      {/* =========================================================
          SOFT BACKGROUND ACCENTS
      ========================================================= */}

      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-40 top-40 h-[420px] w-[420px] rounded-full bg-blue-200/30 blur-[120px]" />
        <div className="absolute -right-40 top-[45%] h-[450px] w-[450px] rounded-full bg-indigo-200/20 blur-[130px]" />
        <div className="absolute bottom-0 left-[35%] h-[350px] w-[350px] rounded-full bg-sky-200/20 blur-[120px]" />
      </div>

      {/* =========================================================
          HEADER
      ========================================================= */}

      <div className="relative z-20">
        <DashboardHeader />
      </div>

      {/* =========================================================
          WEATHER BAR
      ========================================================= */}

      <div className="relative z-10 border-b border-[#e2e9f3] bg-white/80 px-4 py-3 shadow-[0_3px_15px_rgba(30,64,110,0.035)] backdrop-blur-xl sm:px-6 md:px-8">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">

          {/* Location */}

          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
              <MapPin
                size={17}
                className="text-blue-600"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8291a8]">
                Current Location
              </p>

              <p className="truncate text-sm font-bold text-[#203653]">
                Lagos, Nigeria
              </p>
            </div>
          </div>

          {/* Weather */}

          <div className="flex items-center gap-3">

            {weather ? (
              <>
                <div className="hidden text-right sm:block">
                  <p className="text-xs capitalize text-[#718096]">
                    {weather.weather?.[0]?.description}
                  </p>

                  <p className="text-sm font-extrabold tabular-nums text-[#203653]">
                    {Math.round(weather.main?.temp)}°C
                  </p>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50">
                  <CloudSun
                    size={22}
                    className="text-cyan-600"
                  />
                </div>
              </>
            ) : weatherError ? (
              <span className="text-xs font-medium text-[#8996a8]">
                {weatherError}
              </span>
            ) : (
              <div className="flex items-center gap-2 text-xs text-[#8291a8]">
                <Loader2
                  size={15}
                  className="animate-spin text-blue-500"
                />
                Loading weather...
              </div>
            )}

          </div>
        </div>
      </div>

      {/* =========================================================
          MAIN CONTENT
      ========================================================= */}

      <motion.main
        key={location.pathname}
        initial={{
          opacity: 0,
          y: 15,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.35,
          ease: "easeOut",
        }}
        className="relative z-10 min-h-[calc(100vh-125px)] overflow-y-auto bg-transparent"
      >
        <div className="min-h-full p-4 sm:p-6 md:p-8">
          <Outlet />
        </div>
      </motion.main>

    </div>
  );
};

export default DashboardLayout;
