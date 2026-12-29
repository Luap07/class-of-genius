
// src/pages/courses/CategorySubjects.jsx

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Search,
  BookOpen,
  FileText,
  Download,
  Sparkles,
  ExternalLink,
  Compass,
  CheckCircle2,
  Clock,
  Layers3,
  X,
  ChevronRight,
  Database,
  Grid3X3,
  List,
  SlidersHorizontal,
  TrendingUp,
  Zap,
  FolderOpen,
} from "lucide-react";

import { useCourses } from "../../context/LMSContext/CourseContext";
import { ConnectContext } from "../../context/ConnectContext";

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function CategorySubjects() {
  const navigate = useNavigate();
  const { categoryId } = useParams();

  const courseContext = useCourses();

  const categories = courseContext?.categories || [];
  const documents = courseContext?.documents || [];
  const loading = courseContext?.loading ?? false;

  const connectContext = React.useContext(ConnectContext) || {};
  const { isAdmin = false } = connectContext;

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [viewMode, setViewMode] = useState("grid");
  const [sortBy, setSortBy] = useState("latest");

  const selectedCategory = useMemo(
    () =>
      categories.find(
        (cat) => String(cat.id) === String(categoryId)
      ),
    [categories, categoryId]
  );

  const categoryDocuments = useMemo(() => {
    let list = documents.filter(
      (doc) => String(doc.category_id) === String(categoryId)
    );

    if (activeFilter === "pdf") {
      list = list.filter(
        (doc) => String(doc.file_type || "").toLowerCase() === "pdf"
      );
    }

    if (activeFilter === "other") {
      list = list.filter(
        (doc) => String(doc.file_type || "").toLowerCase() !== "pdf"
      );
    }

    if (search.trim()) {
      const keyword = search.toLowerCase().trim();

      list = list.filter((item) =>
        [
          item.title,
          item.description,
          item.file_type,
        ].some((value) =>
          String(value || "").toLowerCase().includes(keyword)
        )
      );
    }

    return [...list].sort((a, b) => {
      if (sortBy === "latest") {
        return new Date(b.created_at || 0) -
          new Date(a.created_at || 0);
      }

      if (sortBy === "oldest") {
        return new Date(a.created_at || 0) -
          new Date(b.created_at || 0);
      }

      if (sortBy === "name") {
        return String(a.title || "").localeCompare(
          String(b.title || "")
        );
      }

      return 0;
    });
  }, [documents, categoryId, search, activeFilter, sortBy]);

  const stats = useMemo(() => {
    const categoryDocs = documents.filter(
      (doc) => String(doc.category_id) === String(categoryId)
    );

    const pdfs = categoryDocs.filter(
      (doc) => String(doc.file_type || "").toLowerCase() === "pdf"
    );

    const totalSize = categoryDocs.reduce(
      (total, doc) => total + Number(doc.file_size || 0),
      0
    );

    return {
      total: categoryDocs.length,
      pdfs: pdfs.length,
      others: categoryDocs.length - pdfs.length,
      size: totalSize,
    };
  }, [documents, categoryId]);

  const formatTotalSize = (bytes) => {
    if (!bytes) return "0 MB";

    const mb = bytes / (1024 * 1024);

    if (mb < 1) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }

    return `${mb.toFixed(1)} MB`;
  };

  const handleOpenDocument = (doc) => {
    if (!doc?.id) {
      console.error("Cannot open document: missing ID", doc);
      return;
    }

    navigate(`/pdf/${encodeURIComponent(String(doc.id))}`);
  };

  const handleDownloadDocument = (doc) => {
    if (!doc?.id) {
      console.error("Cannot download document: missing ID", doc);
      return;
    }

    if (doc.file_url) {
      const link = document.createElement("a");
      link.href = doc.file_url;
      link.download = doc.title || "document";
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    handleOpenDocument(doc);
  };

  return (
    <div className="
      relative min-h-screen overflow-x-hidden
      bg-[#edf3f9] font-sans antialiased
      text-[#172b4d] selection:bg-blue-200
      selection:text-blue-950
    ">

      {/* BACKGROUND */}

      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">

        <div className="
          absolute inset-0
          bg-[radial-gradient(circle_at_15%_0%,#dbeafe_0%,transparent_40%),radial-gradient(circle_at_85%_15%,#e0e7ff_0%,transparent_38%),radial-gradient(circle_at_50%_100%,#dceefa_0%,transparent_45%)]
        " />

        <motion.div
          animate={{
            x: [0, 80, 20, 0],
            y: [0, 40, 90, 0],
            scale: [1, 1.15, 0.95, 1],
          }}
          transition={{
            duration: 16,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="
            absolute -left-[18%] -top-[18%]
            h-[800px] w-[800px] rounded-full
            bg-blue-400/[0.12] blur-[150px]
          "
        />

        <motion.div
          animate={{
            x: [0, -70, 20, 0],
            y: [0, 70, -20, 0],
            scale: [1, 0.92, 1.12, 1],
          }}
          transition={{
            duration: 19,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="
            absolute -right-[20%] top-[5%]
            h-[850px] w-[850px] rounded-full
            bg-indigo-400/[0.10] blur-[170px]
          "
        />

        <motion.div
          animate={{
            x: [0, 100, -30, 0],
            scale: [1, 1.1, 0.94, 1],
          }}
          transition={{
            duration: 21,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="
            absolute -bottom-[30%] left-[20%]
            h-[750px] w-[750px] rounded-full
            bg-sky-400/[0.12] blur-[160px]
          "
        />

        <div className="
          absolute inset-0
          bg-[linear-gradient(to_right,rgba(59,130,246,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(59,130,246,0.045)_1px,transparent_1px)]
          [background-size:4rem_4rem]
          opacity-70
          [mask-image:radial-gradient(ellipse_85%_70%_at_50%_10%,#000_45%,transparent_100%)]
        " />

        <AnimeParticles />

        <div className="
          absolute inset-0
          bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(219,234,254,0.35)_100%)]
        " />

      </div>

      {/* NAVBAR */}

      <header className="
        sticky top-0 z-50
        border-b border-blue-100/80
        bg-white/80 backdrop-blur-2xl
        shadow-[0_4px_24px_rgba(30,64,175,0.04)]
      ">
        <div className="
          mx-auto flex max-w-7xl items-center
          justify-between px-6 py-4 md:px-12
        ">

          <button
            type="button"
            onClick={() => navigate("/subjects")}
            className="
              group inline-flex items-center gap-2
              rounded-xl border border-blue-100
              bg-white px-4 py-2.5 text-xs
              font-black text-slate-600 shadow-sm
              transition-all hover:-translate-y-0.5
              hover:border-blue-300 hover:bg-blue-50
              hover:text-blue-700
            "
          >
            <ArrowLeft
              size={15}
              className="transition-transform group-hover:-translate-x-1"
            />
            Categories
          </button>

          <div className="
            flex items-center gap-2 rounded-full
            border border-emerald-200 bg-emerald-50
            px-4 py-2 text-xs font-black text-emerald-700
          ">
            <CheckCircle2 size={14} />
            {isAdmin ? "Admin Workspace" : "Free Learning Workspace"}
          </div>

        </div>
      </header>

      {/* MAIN */}

      <main className="
        relative z-10 mx-auto max-w-7xl
        px-6 py-10 md:px-12 md:py-14
      ">

        {/* HERO */}

        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="show"
        >
          <div className="
            relative overflow-hidden rounded-[38px]
            border border-blue-100
            bg-gradient-to-br from-white via-[#f7faff] to-[#eef2ff]
            p-7 shadow-[0_24px_70px_rgba(30,64,175,0.09)]
            backdrop-blur-3xl md:p-10
          ">

            <div className="
              absolute -right-20 -top-28
              h-80 w-80 rounded-full
              bg-blue-200/30 blur-3xl
            " />

            <div className="relative z-10">

              <div className="
                inline-flex items-center gap-2
                rounded-full border border-emerald-200
                bg-emerald-50 px-4 py-2
                text-[11px] font-black uppercase
                tracking-[0.18em] text-emerald-700
              ">
                <Sparkles size={13} />
                Free Learning Hub
              </div>

              <div className="
                mt-7 flex flex-col gap-10
                lg:flex-row lg:items-end lg:justify-between
              ">

                <div className="max-w-3xl">

                  <div className="flex items-center gap-4">

                    <div className="
                      flex h-16 w-16 shrink-0
                      items-center justify-center rounded-2xl
                      bg-gradient-to-br from-sky-400
                      via-blue-500 to-indigo-600
                      shadow-xl shadow-blue-500/20
                    ">
                      <BookOpen size={30} className="text-white" />
                    </div>

                    <div>
                      <p className="
                        text-xs font-bold uppercase
                        tracking-[0.2em] text-blue-500
                      ">
                        Learning Collection
                      </p>

                      <h1 className="
                        mt-1 text-4xl font-black
                        tracking-tight text-[#142b4d]
                        md:text-5xl
                      ">
                        {selectedCategory?.name || "Category Hub"}
                      </h1>
                    </div>

                  </div>

                  <p className="
                    mt-6 max-w-2xl text-sm
                    leading-7 text-slate-600 md:text-base
                  ">
                    Explore carefully organized learning resources,
                    study documents and educational materials
                    available to everyone.
                  </p>

                </div>

                <div className="
                  flex shrink-0 items-center gap-3
                  rounded-2xl border border-emerald-200
                  bg-emerald-50 px-5 py-4
                ">
                  <CheckCircle2 size={20} className="text-emerald-600" />

                  <div>
                    <p className="text-xs text-slate-500">
                      Workspace Status
                    </p>
                    <p className="mt-0.5 text-sm font-black text-emerald-700">
                      Free Access
                    </p>
                  </div>
                </div>

              </div>

              <div className="
                mt-10 grid gap-3
                sm:grid-cols-2 lg:grid-cols-4
              ">
                <PremiumStat
                  icon={<Database size={17} />}
                  label="Total Resources"
                  value={stats.total}
                />

                <PremiumStat
                  icon={<FileText size={17} />}
                  label="PDF Documents"
                  value={stats.pdfs}
                  accent
                />

                <PremiumStat
                  icon={<Layers3 size={17} />}
                  label="Other Assets"
                  value={stats.others}
                />

                <PremiumStat
                  icon={<TrendingUp size={17} />}
                  label="Archive Size"
                  value={formatTotalSize(stats.size)}
                />
              </div>

            </div>
          </div>
        </motion.section>

        {/* TOOLBAR */}

        <motion.section
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="mt-8"
        >
          <div className="
            rounded-[28px] border border-blue-100
            bg-white/85 p-3
            shadow-[0_12px_40px_rgba(30,64,175,0.06)]
            backdrop-blur-2xl
          ">
            <div className="
              flex flex-col gap-3
              lg:flex-row lg:items-center
            ">

              <div className="relative flex-1">

                <Search
                  size={18}
                  className="
                    pointer-events-none absolute left-4
                    top-1/2 -translate-y-1/2 text-blue-400
                  "
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search resources, topics, concepts..."
                  className="
                    w-full rounded-2xl border
                    border-slate-200 bg-[#f7faff]
                    py-3.5 pl-11 pr-11 text-sm
                    text-slate-800 outline-none
                    placeholder:text-slate-400
                    focus:border-blue-400
                    focus:ring-4 focus:ring-blue-100
                  "
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="
                      absolute right-3 top-1/2
                      -translate-y-1/2 rounded-lg
                      p-1.5 text-slate-400
                      hover:bg-blue-50 hover:text-blue-700
                    "
                  >
                    <X size={15} />
                  </button>
                )}

              </div>

              <div className="flex flex-wrap items-center gap-2">

                <FilterButton
                  active={activeFilter === "all"}
                  onClick={() => setActiveFilter("all")}
                >
                  All
                </FilterButton>

                <FilterButton
                  active={activeFilter === "pdf"}
                  onClick={() => setActiveFilter("pdf")}
                >
                  PDF
                </FilterButton>

                <FilterButton
                  active={activeFilter === "other"}
                  onClick={() => setActiveFilter("other")}
                >
                  Others
                </FilterButton>

              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="
                  appearance-none rounded-xl
                  border border-slate-200
                  bg-[#f7faff] px-4 py-3
                  text-xs font-bold text-slate-700
                  outline-none focus:border-blue-400
                "
              >
                <option value="latest">Latest</option>
                <option value="oldest">Oldest</option>
                <option value="name">Name</option>
              </select>

              <div className="
                flex items-center rounded-xl
                border border-slate-200
                bg-[#f7faff] p-1
              ">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`
                    rounded-lg p-2 transition
                    ${viewMode === "grid"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"}
                  `}
                >
                  <Grid3X3 size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`
                    rounded-lg p-2 transition
                    ${viewMode === "list"
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"}
                  `}
                >
                  <List size={15} />
                </button>
              </div>

            </div>
          </div>

          <div className="
            mt-4 flex items-center justify-between px-1
          ">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={14} className="text-blue-600" />
              <span className="text-xs text-slate-500">Showing</span>
              <span className="text-xs font-black text-slate-800">
                {categoryDocuments.length}
              </span>
              <span className="text-xs text-slate-500">resources</span>
            </div>

            {search && (
              <span className="text-xs text-slate-500">
                Search results for{" "}
                <span className="font-bold text-blue-700">
                  "{search}"
                </span>
              </span>
            )}
          </div>
        </motion.section>

        {/* DOCUMENTS */}

        <section className="mt-8">

          {loading ? (
            <PremiumLoader />
          ) : categoryDocuments.length > 0 ? (

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className={
                viewMode === "grid"
                  ? "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
                  : "flex flex-col gap-4"
              }
            >
              {categoryDocuments.map((doc, index) => (
                <DocumentCard
                  key={doc.id || `${doc.title}-${index}`}
                  doc={doc}
                  viewMode={viewMode}
                  onRead={handleOpenDocument}
                  onDownload={handleDownloadDocument}
                />
              ))}
            </motion.div>

          ) : (

            <EmptyState
              searchQuery={search}
              clearSearch={() => setSearch("")}
            />

          )}

        </section>

        {/* CTA */}

        <motion.section
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          className="
            relative mt-24 overflow-hidden
            rounded-[38px] border border-blue-100
            bg-gradient-to-br from-white
            via-[#f2f7ff] to-[#e9efff]
            p-8 shadow-[0_20px_60px_rgba(30,64,175,0.08)]
            md:p-12
          "
        >
          <div className="
            absolute -right-16 -top-24
            h-72 w-72 rounded-full
            bg-indigo-200/30 blur-3xl
          " />

          <div className="
            relative z-10 flex flex-col gap-8
            md:flex-row md:items-center md:justify-between
          ">
            <div className="max-w-2xl">

              <div className="
                inline-flex items-center gap-2
                rounded-full border border-blue-200
                bg-blue-50 px-4 py-2
                text-[11px] font-black uppercase
                tracking-widest text-blue-700
              ">
                <Sparkles size={14} />
                Keep Learning
              </div>

              <h2 className="
                mt-5 text-3xl font-black
                text-[#142b4d] md:text-4xl
              ">
                Build Your Knowledge Library
              </h2>

              <p className="
                mt-3 max-w-xl text-sm
                leading-7 text-slate-600 md:text-base
              ">
                Continue exploring Scholiqen's structured learning
                ecosystem and discover more resources across
                your subjects.
              </p>

            </div>

            <button
              type="button"
              onClick={() => navigate("/subjects")}
              className="
                group inline-flex items-center
                justify-center gap-2 rounded-2xl
                bg-gradient-to-r from-sky-500 to-blue-600
                px-7 py-4 text-sm font-black text-white
                shadow-xl shadow-blue-500/20
                transition-all hover:-translate-y-1
                hover:shadow-blue-500/30
              "
            >
              <Compass size={18} />
              Explore Categories
              <ChevronRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>

          </div>
        </motion.section>

      </main>
    </div>
  );
}

/* =========================================================
   DOCUMENT CARD
========================================================= */

function DocumentCard({ doc, viewMode, onRead, onDownload }) {
  if (viewMode === "list") {
    return (
      <motion.div
        variants={cardAnimationVariants}
        whileHover={{ y: -4 }}
        className="
          group relative overflow-hidden
          rounded-3xl border border-blue-100
          bg-white p-4 shadow-[0_8px_28px_rgba(30,64,175,0.06)]
          transition-all hover:border-blue-200
          hover:shadow-[0_14px_35px_rgba(30,64,175,0.10)]
        "
      >
        <div className="
          relative flex flex-col gap-5
          md:flex-row md:items-center
        ">

          <DocumentThumbnail doc={doc} compact />

          <div className="min-w-0 flex-1">

            <div className="flex flex-wrap items-center gap-2">
              <span className="
                rounded-full border border-blue-100
                bg-blue-50 px-2.5 py-1
                text-[10px] font-black text-blue-700
              ">
                {doc.file_type?.toUpperCase() || "FILE"}
              </span>

              <span className="
                inline-flex items-center gap-1
                rounded-full border border-emerald-200
                bg-emerald-50 px-2.5 py-1
                text-[10px] font-black text-emerald-700
              ">
                <CheckCircle2 size={10} />
                FREE ACCESS
              </span>
            </div>

            <h3 className="mt-2 truncate text-lg font-black text-[#172b4d]">
              {doc.title}
            </h3>

            <p className="mt-1 line-clamp-1 text-sm text-slate-500">
              {doc.description || "No description provided for this resource."}
            </p>

          </div>

          <div className="flex items-center gap-2">

            <button
              type="button"
              onClick={() => onRead(doc)}
              className="
                inline-flex items-center gap-2
                rounded-xl bg-gradient-to-r
                from-sky-500 to-blue-600
                px-5 py-3 text-xs font-black
                text-white shadow-lg shadow-blue-500/15
                transition active:scale-95
              "
            >
              <BookOpen size={15} />
              Read
            </button>

            <button
              type="button"
              onClick={() => onDownload(doc)}
              title="Download resource"
              className="
                rounded-xl border border-slate-200
                bg-slate-50 p-3 text-slate-500
                transition hover:border-blue-200
                hover:bg-blue-50 hover:text-blue-700
              "
            >
              <Download size={17} />
            </button>

          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.article
      variants={cardAnimationVariants}
      whileHover={{ y: -9, transition: { duration: 0.2 } }}
      className="
        group relative flex min-h-[485px]
        flex-col overflow-hidden rounded-[30px]
        border border-blue-100 bg-white p-4
        shadow-[0_12px_35px_rgba(30,64,175,0.07)]
        transition-all hover:border-blue-200
        hover:shadow-[0_20px_50px_rgba(30,64,175,0.12)]
      "
    >
      <div className="
        absolute right-6 top-6 z-30
        flex items-center gap-1.5
        rounded-full border border-emerald-200
        bg-emerald-50 px-3 py-1.5
        text-[10px] font-black uppercase
        tracking-wider text-emerald-700
      ">
        <CheckCircle2 size={11} />
        Free
      </div>

      <div className="relative z-10 flex h-full flex-col">

        <DocumentThumbnail doc={doc} />

        <div className="
          mt-5 flex items-center justify-between
          gap-3 text-[11px] font-semibold text-slate-500
        ">
          <span className="flex items-center gap-1.5">
            <Clock size={13} />
            {doc.created_at
              ? new Date(doc.created_at).toLocaleDateString()
              : "Learning Asset"}
          </span>

          {doc.file_size && (
            <span className="
              rounded-lg border border-slate-200
              bg-slate-50 px-2 py-1 text-slate-500
            ">
              {formatFileSize(doc.file_size)}
            </span>
          )}
        </div>

        <h3 className="
          mt-3 line-clamp-2 text-xl
          font-black tracking-tight text-[#172b4d]
          transition group-hover:text-blue-700
        ">
          {doc.title}
        </h3>

        <p className="
          mt-2 line-clamp-3 flex-grow
          text-sm leading-6 text-slate-500
        ">
          {doc.description ||
            "No description provided for this learning resource."}
        </p>

        <div className="
          mt-4 flex items-center gap-3
          rounded-2xl border border-emerald-100
          bg-emerald-50/70 p-3
        ">
          <div className="
            flex h-9 w-9 shrink-0
            items-center justify-center rounded-xl
            bg-emerald-100 text-emerald-700
          ">
            <CheckCircle2 size={16} />
          </div>

          <div>
            <p className="text-xs font-black text-emerald-800">
              Free Resource
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-700/70">
              Read and download this resource freely.
            </p>
          </div>
        </div>

        <div className="
          my-5 h-px
          bg-gradient-to-r from-transparent
          via-blue-100 to-transparent
        " />

        <div className="flex gap-2">

          <button
            type="button"
            onClick={() => onRead(doc)}
            className="
              group/read flex flex-1
              items-center justify-center gap-2
              rounded-xl bg-gradient-to-r
              from-sky-500 via-blue-600 to-indigo-600
              px-4 py-3 text-xs font-black text-white
              shadow-lg shadow-blue-500/15
              transition-all hover:-translate-y-0.5
              active:scale-95
            "
          >
            <BookOpen size={15} />
            Read Resource
            <ExternalLink
              size={14}
              className="transition-transform group-hover/read:translate-x-0.5"
            />
          </button>

          <button
            type="button"
            onClick={() => onDownload(doc)}
            title="Download resource"
            className="
              inline-flex items-center justify-center
              rounded-xl border border-slate-200
              bg-slate-50 p-3 text-slate-500
              transition-all hover:border-blue-200
              hover:bg-blue-50 hover:text-blue-700
              active:scale-95
            "
          >
            <Download size={17} />
          </button>

        </div>
      </div>
    </motion.article>
  );
}

/* =========================================================
   DOCUMENT THUMBNAIL
========================================================= */

function DocumentThumbnail({ doc, compact = false }) {
  return (
    <div className={`
      group/thumb relative flex
      ${compact ? "h-24 w-32 shrink-0" : "h-48 w-full"}
      items-center justify-center overflow-hidden
      rounded-2xl border border-blue-100
      bg-gradient-to-br from-[#eaf3ff]
      via-[#f1f5ff] to-[#e8edff]
    `}>

      {doc.thumbnail_url || doc.thumbnail ? (
        <img
          src={doc.thumbnail_url || doc.thumbnail}
          alt={doc.title || "Document"}
          className="
            h-full w-full object-cover
            transition-transform duration-700
            group-hover/thumb:scale-110
          "
        />
      ) : (
        <motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="
            relative flex flex-col
            items-center justify-center gap-3
          "
        >
          <div className="
            relative flex h-14 w-14
            items-center justify-center rounded-2xl
            border border-blue-100
            bg-gradient-to-br from-white to-blue-100
            text-blue-600 shadow-sm
          ">
            <FileText size={27} />
          </div>

          {!compact && (
            <span className="
              text-[10px] font-black uppercase
              tracking-widest text-slate-500
            ">
              {doc.file_type || "Document"}
            </span>
          )}
        </motion.div>
      )}

      <div className="
        absolute left-3 top-3
        flex items-center gap-1.5
        rounded-full border border-white/80
        bg-white/90 px-2.5 py-1
        text-[10px] font-black text-blue-700
        shadow-sm backdrop-blur-xl
      ">
        <Zap size={10} />
        {doc.file_type?.toUpperCase() || "FILE"}
      </div>
    </div>
  );
}

/* =========================================================
   FILE SIZE
========================================================= */

function formatFileSize(sizeInBytes) {
  if (!sizeInBytes) return null;

  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`;
  }

  if (sizeInBytes < 1024 * 1024) {
    return `${Math.round(sizeInBytes / 1024)} KB`;
  }

  if (sizeInBytes < 1024 * 1024 * 1024) {
    return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(
    sizeInBytes /
    (1024 * 1024 * 1024)
  ).toFixed(1)} GB`;
}

/* =========================================================
   PREMIUM STAT
========================================================= */

function PremiumStat({ icon, label, value, accent = false }) {
  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.015 }}
      className="
        rounded-2xl border border-blue-100
        bg-white/90 p-4
        shadow-[0_6px_20px_rgba(30,64,175,0.05)]
        backdrop-blur-xl
      "
    >
      <div className={`
        flex h-9 w-9 items-center
        justify-center rounded-xl
        ${accent
          ? "bg-blue-50 text-blue-700"
          : "bg-slate-100 text-slate-500"}
      `}>
        {icon}
      </div>

      <p className="
        mt-3 text-[11px] font-semibold
        uppercase tracking-wider text-slate-500
      ">
        {label}
      </p>

      <p className={`
        mt-1 text-2xl font-black
        ${accent ? "text-blue-700" : "text-[#172b4d]"}
      `}>
        {value}
      </p>
    </motion.div>
  );
}

/* =========================================================
   FILTER BUTTON
========================================================= */

function FilterButton({ children, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        rounded-xl px-4 py-2.5
        text-xs font-black transition-all
        ${active
          ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md shadow-blue-500/15"
          : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"}
      `}
    >
      {children}
    </button>
  );
}

/* =========================================================
   PARTICLES
========================================================= */

function AnimeParticles() {
  const particles = Array.from({ length: 32 }, (_, index) => ({
    id: index,
    left: `${(index * 37) % 100}%`,
    top: `${(index * 61) % 100}%`,
    size: 2 + (index % 3),
    delay: (index % 8) * 0.7,
    duration: 4 + (index % 6),
  }));

  return (
    <>
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="
            absolute rounded-full
            bg-blue-400/60
            shadow-[0_0_10px_rgba(96,165,250,0.35)]
          "
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
          }}
          animate={{
            opacity: [0, 0.6, 0],
            y: [0, -35, -70],
            x: [0, 8, -5],
            scale: [0.5, 1, 0.3],
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </>
  );
}

/* =========================================================
   ANIMATIONS
========================================================= */

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.08,
    },
  },
};

const cardAnimationVariants = {
  hidden: {
    opacity: 0,
    y: 35,
    scale: 0.96,
  },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 22,
    },
  },
};

const fadeUp = {
  hidden: {
    opacity: 0,
    y: 25,
  },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut",
    },
  },
};

/* =========================================================
   LOADER
========================================================= */

function PremiumLoader() {
  return (
    <div className="
      flex min-h-[400px]
      items-center justify-center
    ">
      <div className="flex flex-col items-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "linear",
          }}
          className="
            flex h-16 w-16 items-center
            justify-center rounded-2xl
            border border-blue-200
            bg-white shadow-lg shadow-blue-100
          "
        >
          <BookOpen size={25} className="text-blue-600" />
        </motion.div>

        <p className="mt-5 text-sm font-bold text-slate-600">
          Preparing your learning workspace...
        </p>
      </div>
    </div>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ searchQuery, clearSearch }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="
        flex min-h-[420px] flex-col
        items-center justify-center
        rounded-[36px] border border-dashed
        border-blue-200 bg-white/75
        p-10 text-center backdrop-blur-2xl
        shadow-[0_10px_35px_rgba(30,64,175,0.04)]
      "
    >
      <div className="
        flex h-20 w-20 items-center
        justify-center rounded-3xl
        border border-blue-100
        bg-gradient-to-br from-blue-50 to-indigo-100
        text-blue-500
      ">
        {searchQuery
          ? <Search size={32} />
          : <FolderOpen size={32} />}
      </div>

      <h2 className="mt-6 text-2xl font-black text-[#172b4d]">
        {searchQuery
          ? "No Matching Resources"
          : "No Learning Materials Yet"}
      </h2>

      <p className="
        mt-3 max-w-md text-sm
        leading-7 text-slate-500
      ">
        {searchQuery
          ? `Nothing matched "${searchQuery}". Try another keyword or clear your search.`
          : "This category does not have any resources available yet."}
      </p>

      {searchQuery && (
        <button
          type="button"
          onClick={clearSearch}
          className="
            mt-6 inline-flex items-center
            gap-2 rounded-xl
            bg-gradient-to-r from-sky-500 to-blue-600
            px-5 py-3 text-xs font-black text-white
            shadow-md shadow-blue-500/15
          "
        >
          <X size={15} />
          Clear Search
        </button>
      )}
    </motion.div>
  );
}