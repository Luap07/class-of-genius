
// src/pages/courses/ExploreCategories.jsx

import React, { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Cog from "../../assets/cog.png";

import {
  Atom,
  Laptop,
  Briefcase,
  Palette,
  Globe,
  HeartPulse,
  GraduationCap,
  Search,
  Sparkles,
  ArrowDown,
  BookOpen,
  Layers3,
  X,
} from "lucide-react";

import { useCourses } from "../../context/LMSContext/CourseContext";

import CategoryStats from "../../components/courses/CategoriesStats";
import CategoryCard from "../../components/courses/CategoryCard";
import CategoryCTA from "../../components/courses/CategoriesCTA";
import CategoriesFooter from "../../components/courses/CategoriesFooter";

const ICON_MAP = {
  Science: Atom,
  Technology: Laptop,
  Business: Briefcase,
  Arts: Palette,
  Geography: Globe,
  Health: HeartPulse,
  University: GraduationCap,
};

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 24,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function ExploreCategories() {
  const navigate = useNavigate();
  const categoryGridRef = useRef(null);

  const { categories = [], documents = [], loading } = useCourses();

  const [search, setSearch] = useState("");

  const formattedCategories = useMemo(() => {
    return categories.map((category) => {
      const Icon = ICON_MAP[category.name] || GraduationCap;

      const categoryDocuments = documents.filter(
        (doc) => String(doc.category_id) === String(category.id)
      );

      return {
        id: category.id,
        name: category.name,
        title: category.name,
        description:
          category.description || "Explore courses in this category.",
        icon: Icon,
        count: categoryDocuments.length,
        totalCourses: categoryDocuments.length,
        documents: categoryDocuments,
      };
    });
  }, [categories, documents]);

  const filteredCategories = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return formattedCategories;

    return formattedCategories.filter(
      (category) =>
        category.name?.toLowerCase().includes(keyword) ||
        category.description?.toLowerCase().includes(keyword)
    );
  }, [search, formattedCategories]);

  const scrollToCategories = () => {
    categoryGridRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#e1ebf8] text-[#102442]">
      {/* BACKGROUND */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#d5e7ff] via-[#e8e9fc] to-[#d7f2f5]" />

        <div className="absolute -left-40 -top-40 h-[600px] w-[600px] rounded-full bg-blue-400/35 blur-[110px]" />

        <div className="absolute -right-40 top-20 h-[550px] w-[550px] rounded-full bg-cyan-400/35 blur-[110px]" />

        <div className="absolute -bottom-52 left-[28%] h-[600px] w-[600px] rounded-full bg-violet-400/30 blur-[120px]" />

        <div className="absolute right-[20%] top-[42%] h-[350px] w-[350px] rounded-full bg-sky-300/25 blur-[100px]" />

        <div className="absolute inset-0 opacity-[0.13] [background-image:radial-gradient(#52749f_1px,transparent_1px)] [background-size:30px_30px]" />
      </div>

      <main className="relative z-10 mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        {/* HERO */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mb-12 text-center"
        >
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[26px] border border-white/80 bg-white/75 shadow-[0_15px_45px_rgba(37,99,235,0.16)] backdrop-blur-xl">
            <img
              src={Cog}
              alt="Scholiqen"
              className="h-12 w-12 object-contain"
            />
          </div>

          <div className="mt-5 flex items-center justify-center gap-2">
            <span className="h-px w-8 bg-blue-400" />
            <p className="text-xs font-black uppercase tracking-[0.32em] text-blue-700">
              Scholiqen Learning
            </p>
            <span className="h-px w-8 bg-cyan-400" />
          </div>

          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-black leading-tight tracking-tight text-[#102442] sm:text-5xl lg:text-6xl">
            Explore Learning{" "}
            <span className="bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-600 bg-clip-text text-transparent">
              Categories
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            Discover learning materials across different fields of study.
            Choose a category, explore available resources and take your next
            step towards learning.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={scrollToCategories}
              className="group inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-700 to-cyan-600 px-7 py-4 text-sm font-bold text-white shadow-[0_12px_28px_rgba(37,99,235,0.25)] transition hover:-translate-y-1 hover:shadow-[0_16px_35px_rgba(37,99,235,0.32)]"
            >
              Explore Categories
              <ArrowDown
                size={17}
                className="transition-transform group-hover:translate-y-1"
              />
            </button>

            <div className="inline-flex items-center gap-2 rounded-2xl border border-white/80 bg-white/65 px-5 py-4 text-sm font-semibold text-slate-600 shadow-sm backdrop-blur-xl">
              <Sparkles size={17} className="text-indigo-500" />
              Discover. Learn. Grow.
            </div>
          </div>
        </motion.section>

        {/* QUICK OVERVIEW */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.1 }}
          className="mx-auto mb-14 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <div className="rounded-3xl border border-white/80 bg-white/65 p-5 text-center shadow-[0_10px_30px_rgba(30,64,175,0.07)] backdrop-blur-xl">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
              <Layers3 size={21} />
            </div>
            <p className="text-2xl font-black text-[#102442]">
              {loading ? "—" : categories.length}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Categories
            </p>
          </div>

          <div className="rounded-3xl border border-white/80 bg-white/65 p-5 text-center shadow-[0_10px_30px_rgba(30,64,175,0.07)] backdrop-blur-xl">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-700">
              <BookOpen size={21} />
            </div>
            <p className="text-2xl font-black text-[#102442]">
              {loading ? "—" : documents.length}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Learning Materials
            </p>
          </div>

          <div className="rounded-3xl border border-white/80 bg-white/65 p-5 text-center shadow-[0_10px_30px_rgba(30,64,175,0.07)] backdrop-blur-xl">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <GraduationCap size={21} />
            </div>
            <p className="text-2xl font-black text-[#102442]">
              {loading ? "—" : filteredCategories.length}
            </p>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Available Results
            </p>
          </div>
        </motion.div>

        {/* SEARCH */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-3xl"
        >
          <div className="group flex items-center gap-4 rounded-[24px] border border-white/90 bg-white/75 px-5 py-2 shadow-[0_15px_45px_rgba(30,64,175,0.09)] backdrop-blur-2xl transition focus-within:border-blue-300 focus-within:shadow-[0_15px_45px_rgba(37,99,235,0.15)]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
              <Search size={20} />
            </div>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="min-w-0 flex-1 bg-transparent py-4 text-sm font-medium text-[#102442] outline-none placeholder:text-slate-400"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-blue-100 hover:text-blue-700"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </motion.div>

        {/* CATEGORY GRID */}
        <section className="mt-20 scroll-mt-10" ref={categoryGridRef}>
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mb-10 text-center"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/65 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-700 shadow-sm">
              <Sparkles size={14} />
              Find Your Learning Path
            </div>

            <h2 className="text-3xl font-black tracking-tight text-[#102442] sm:text-4xl">
              Explore Courses In Each Category
            </h2>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Choose a category and discover the available courses and learning
              materials.
            </p>

            {!loading && (
              <p className="mt-4 text-sm font-semibold text-blue-700">
                {filteredCategories.length}{" "}
                {filteredCategories.length === 1 ? "category" : "categories"}{" "}
                available
              </p>
            )}
          </motion.div>

          {loading ? (
            <div className="flex min-h-[300px] items-center justify-center rounded-[32px] border border-white/80 bg-white/55 shadow-xl backdrop-blur-xl">
              <div className="text-center">
                <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
                <p className="font-semibold text-slate-600">
                  Loading Categories...
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Preparing your learning space
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-3">
              {filteredCategories.length > 0 ? (
                filteredCategories.map((category, index) => (
                  <motion.div
                    key={category.id}
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      delay: (index % 3) * 0.08,
                    }}
                    className="h-full"
                  >
                    <CategoryCard
                      category={category}
                      onClick={() =>
                        navigate(`/courses/category/${category.id}`)
                      }
                    />
                  </motion.div>
                ))
              ) : (
                <div className="col-span-full rounded-[32px] border border-dashed border-blue-300/80 bg-white/65 px-6 py-16 text-center shadow-sm backdrop-blur-xl">
                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-100 text-blue-600">
                    <Search size={28} />
                  </div>

                  <h2 className="text-2xl font-black text-[#102442]">
                    No Categories Found
                  </h2>

                  <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
                    {search
                      ? `We couldn't find a category matching "${search}". Try another search.`
                      : "No learning categories are currently available."}
                  </p>

                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="mt-6 rounded-xl bg-blue-700 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-blue-800"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* STATS */}
        <div className="mt-20">
          <CategoryStats />
        </div>

        {/* CTA */}
        <div className="mt-16">
          <CategoryCTA scrollToCategories={scrollToCategories} />
        </div>

        {/* FOOTER */}
        <div className="mt-16">
          <CategoriesFooter />
        </div>
      </main>
    </div>
  );
}
