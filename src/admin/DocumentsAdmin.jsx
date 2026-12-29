
import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import { motion } from "framer-motion";

import {
  Upload,
  FileText,
  FolderOpen,
  Search,
  RefreshCw,
  Loader2,
  Tag,
  AlignLeft,
  Trash2,
  ExternalLink,
  BarChart3,
  Files,
  Edit3,
  X,
} from "lucide-react";

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

const AUTH_TOKEN_KEY = "scholiqen_auth_token";

const getAuthHeaders = () => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const parseResponse = async (response) => {
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(
      data?.message || `Request failed with status ${response.status}.`
    );
  }

  return data;
};

const resolveAssetUrl = (url) => {
  if (!url) return "";

  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("blob:")
  ) {
    return url;
  }

  return `${API_URL}${url.startsWith("/") ? url : `/${url}`}`;
};

export default function DocumentsAdmin() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("");

  const [editingDoc, setEditingDoc] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editFile, setEditFile] = useState(null);
  const [editThumbnail, setEditThumbnail] = useState(null);
  const [updating, setUpdating] = useState(false);

  const [categories, setCategories] = useState([]);
  const [documents, setDocuments] = useState([]);

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [thumbnailPreview, setThumbnailPreview] = useState("");
  const [editThumbnailPreview, setEditThumbnailPreview] = useState("");

  useEffect(() => {
    fetchCategories();
    fetchDocuments();
  }, []);

  useEffect(() => {
    if (!thumbnail) {
      setThumbnailPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(thumbnail);
    setThumbnailPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [thumbnail]);

  useEffect(() => {
    if (!editThumbnail) {
      setEditThumbnailPreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(editThumbnail);
    setEditThumbnailPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [editThumbnail]);

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);

      const response = await fetch(`${API_URL}/api/documents/categories`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const data = await parseResponse(response);
      const list = Array.isArray(data?.categories) ? data.categories : [];

      setCategories(list);

      if (list.length && !selectedCategory) {
        setSelectedCategory(String(list[0].id));
      }
    } catch (error) {
      console.error("CATEGORY FETCH ERROR:", error);
      setCategories([]);

      if (error.message?.toLowerCase().includes("authentication")) {
        alert("Your admin session may have expired. Please log in again.");
      }
    } finally {
      setLoadingCategories(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      setLoadingDocuments(true);

      const response = await fetch(`${API_URL}/api/documents`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const data = await parseResponse(response);
      setDocuments(
        Array.isArray(data?.documents) ? data.documents : []
      );
    } catch (error) {
      console.error("DOCUMENT FETCH ERROR:", error);
      setDocuments([]);
      alert(error.message || "Unable to load documents.");
    } finally {
      setLoadingDocuments(false);
    }
  };

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        !keyword ||
        doc.title?.toLowerCase().includes(keyword) ||
        doc.description?.toLowerCase().includes(keyword);

      const matchesCategory =
        filterCategory === "all" ||
        String(doc.category_id) === String(filterCategory);

      return matchesSearch && matchesCategory;
    });
  }, [documents, search, filterCategory]);

  const stats = useMemo(() => ({
    total: documents.length,
    totalCategories: new Set(documents.map((doc) => doc.category_id)).size,
    pdfs: documents.filter(
      (doc) => doc.file_type?.toLowerCase() === "pdf"
    ).length,
    images: documents.filter((doc) => Boolean(doc.thumbnail_url)).length,
  }), [documents]);

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!title.trim()) return alert("Please enter a document title.");
    if (!selectedCategory) return alert("Please select a category.");
    if (!file) return alert("Please choose a document.");

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category_id", selectedCategory);
      formData.append("file", file);

      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      const response = await fetch(`${API_URL}/api/documents`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await parseResponse(response);

      if (!data?.document) {
        throw new Error("Document was uploaded but no document record was returned.");
      }

      setDocuments((prev) => [data.document, ...prev]);

      setTitle("");
      setDescription("");
      setFile(null);
      setThumbnail(null);

      if (categories.length) {
        setSelectedCategory(String(categories[0].id));
      }

      alert("Document uploaded successfully.");
      await fetchDocuments();
    } catch (error) {
      console.error("UPLOAD ERROR:", error);
      alert(error.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const startEditing = (doc) => {
    setEditingDoc(doc);
    setEditTitle(doc.title || "");
    setEditDescription(doc.description || "");
    setEditCategory(doc.category_id ? String(doc.category_id) : "");
    setEditFile(null);
    setEditThumbnail(null);
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!editingDoc) return;
    if (!editTitle.trim()) return alert("Please enter a title.");
    if (!editCategory) return alert("Please select a category.");

    try {
      setUpdating(true);

      const formData = new FormData();
      formData.append("title", editTitle.trim());
      formData.append("description", editDescription.trim());
      formData.append("category_id", editCategory);

      if (editFile) formData.append("file", editFile);
      if (editThumbnail) formData.append("thumbnail", editThumbnail);

      const response = await fetch(
        `${API_URL}/api/documents/${editingDoc.id}`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const data = await parseResponse(response);

      if (!data?.document) {
        throw new Error("Document updated but no document record was returned.");
      }

      setDocuments((prev) =>
        prev.map((doc) =>
          String(doc.id) === String(editingDoc.id) ? data.document : doc
        )
      );

      setEditingDoc(null);
      setEditFile(null);
      setEditThumbnail(null);

      alert("Document updated successfully.");
      await fetchDocuments();
    } catch (error) {
      console.error("UPDATE ERROR:", error);
      alert(error.message || "Failed to update document.");
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (doc) => {
    const confirmed = window.confirm(
      `Delete "${doc.title}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/api/documents/${doc.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      await parseResponse(response);

      setDocuments((prev) =>
        prev.filter((item) => String(item.id) !== String(doc.id))
      );

      alert("Document deleted successfully.");
    } catch (error) {
      console.error("DELETE ERROR:", error);
      alert(error.message || "Unable to delete document.");
    }
  };

  const openDocument = (url) => {
    if (!url) return alert("Document URL not found.");

    window.open(
      resolveAssetUrl(url),
      "_blank",
      "noopener,noreferrer"
    );
  };

  const refreshDocuments = async () => {
    await Promise.all([fetchDocuments(), fetchCategories()]);
  };

  const inputClass =
    "h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10";

  const textareaClass =
    "w-full resize-none rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10";

  const cardClass =
    "rounded-3xl border border-white bg-white/90 shadow-[0_8px_30px_rgba(15,23,42,0.05)]";

  return (
    <div className="min-h-screen bg-[#edf3f9] p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-9"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-100 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-700">
                <Files size={14} />
                ACADEMY CONTENT MANAGEMENT
              </div>

              <h1 className="text-3xl font-black tracking-tight text-[#10243e] sm:text-4xl">
                Document Manager
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                Upload, organize and manage all course learning materials.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshDocuments}
              disabled={loadingDocuments || loadingCategories}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-cyan-200 hover:text-cyan-700 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loadingDocuments ? "animate-spin" : ""}
              />
              Refresh data
            </button>
          </div>
        </motion.div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Documents",
              value: stats.total,
              icon: BarChart3,
              color: "text-cyan-700",
              bg: "bg-cyan-50",
            },
            {
              label: "Categories",
              value: stats.totalCategories,
              icon: FolderOpen,
              color: "text-amber-600",
              bg: "bg-amber-50",
            },
            {
              label: "PDF Files",
              value: stats.pdfs,
              icon: FileText,
              color: "text-rose-600",
              bg: "bg-rose-50",
            },
            {
              label: "With Thumbnails",
              value: stats.images,
              icon: Files,
              color: "text-emerald-600",
              bg: "bg-emerald-50",
            },
          ].map((item, index) => {
            const Icon = item.icon;

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                className={`${cardClass} p-5 sm:p-6`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {item.label}
                    </p>
                    <h2 className="mt-3 text-3xl font-black tabular-nums text-[#10243e]">
                      {item.value}
                    </h2>
                  </div>

                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}>
                    <Icon size={24} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">

          <motion.form
            onSubmit={handleUpload}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className={`${cardClass} h-fit space-y-5 p-5 sm:p-6`}
          >
            <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
                <Upload size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#10243e]">
                  Upload Document
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Add a new learning resource
                </p>
              </div>
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <FileText size={16} className="text-cyan-700" />
                Title
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Document title..."
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <AlignLeft size={16} className="text-cyan-700" />
                Description
              </label>

              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write a short description..."
                className={textareaClass}
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Tag size={16} className="text-cyan-700" />
                Category
              </label>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                disabled={loadingCategories}
                className={inputClass}
              >
                {loadingCategories ? (
                  <option>Loading categories...</option>
                ) : categories.length === 0 ? (
                  <option value="">No categories found</option>
                ) : (
                  categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <FolderOpen size={16} className="text-cyan-700" />
                Document File
              </label>

              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="block w-full cursor-pointer text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-cyan-50 file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-cyan-700 hover:file:bg-cyan-100"
              />

              {file && (
                <div className="mt-3 rounded-xl border border-cyan-100 bg-cyan-50/70 p-3">
                  <p className="break-all text-sm font-semibold text-slate-700">
                    {file.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Upload size={16} className="text-cyan-700" />
                Thumbnail
                <span className="text-xs font-normal text-slate-400">
                  Optional
                </span>
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnail(e.target.files?.[0] || null)}
                className="block w-full cursor-pointer text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-cyan-50 file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-cyan-700 hover:file:bg-cyan-100"
              />

              {thumbnailPreview && (
                <img
                  src={thumbnailPreview}
                  alt="Thumbnail preview"
                  className="mt-4 h-44 w-full rounded-2xl border border-slate-100 object-cover"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={
                uploading ||
                loadingCategories ||
                categories.length === 0
              }
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#087eaa] font-bold text-white shadow-lg shadow-cyan-900/10 transition hover:bg-[#066b91] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  Upload Document
                </>
              )}
            </button>
          </motion.form>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`${cardClass} min-w-0 p-5 sm:p-6`}
          >
            <div className="mb-6 flex flex-col gap-3 lg:flex-row">
              <div className="relative flex-1">
                <Search
                  size={18}
                  className="absolute left-4 top-3.5 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search documents..."
                  className={`${inputClass} pl-11`}
                />
              </div>

              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className={`${inputClass} lg:w-52`}
              >
                <option value="all">All Categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={refreshDocuments}
                disabled={loadingDocuments}
                className="flex h-12 w-full shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700 disabled:opacity-50 lg:w-12"
                title="Refresh"
              >
                <RefreshCw
                  size={18}
                  className={loadingDocuments ? "animate-spin" : ""}
                />
              </button>
            </div>

            {!loadingDocuments && (
              <div className="mb-5 flex items-center justify-between gap-3">
                <p className="text-sm text-slate-500">
                  Showing{" "}
                  <span className="font-bold text-[#10243e]">
                    {filteredDocuments.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-[#10243e]">
                    {documents.length}
                  </span>{" "}
                  documents
                </p>
              </div>
            )}

            {loadingDocuments ? (
              <div className="flex h-72 items-center justify-center">
                <Loader2 size={36} className="animate-spin text-cyan-600" />
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-300 shadow-sm">
                  <FileText size={32} />
                </div>

                <p className="font-semibold text-slate-600">
                  {documents.length === 0
                    ? "No documents found."
                    : "No documents match your search."}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Uploaded learning materials will appear here.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2">
                {filteredDocuments.map((doc) => {
                  const thumbnailUrl = resolveAssetUrl(doc.thumbnail_url);
                  const fallbackThumbnail =
                    "https://placehold.co/600x400/eaf2f8/087eaa?text=Document";

                  return (
                    <motion.div
                      key={doc.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ y: -4 }}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-cyan-200 hover:shadow-xl hover:shadow-slate-200/60"
                    >
                      <div className="aspect-video bg-slate-100">
                        <img
                          src={thumbnailUrl || fallbackThumbnail}
                          alt={doc.title}
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            if (event.currentTarget.src !== fallbackThumbnail) {
                              event.currentTarget.src = fallbackThumbnail;
                            }
                          }}
                        />
                      </div>

                      <div className="p-5">
                        <h3 className="line-clamp-2 text-lg font-bold text-[#10243e]">
                          {doc.title}
                        </h3>

                        <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-500">
                          {doc.description || "No description available."}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <span className="rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-700">
                            {doc.category || "General"}
                          </span>

                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                            {(doc.file_type || "file").toUpperCase()}
                          </span>

                          {doc.file_size && (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                              {(Number(doc.file_size) / 1024 / 1024).toFixed(2)} MB
                            </span>
                          )}
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                          <button
                            type="button"
                            onClick={() => openDocument(doc.file_url)}
                            disabled={!doc.file_url}
                            className="flex items-center gap-2 rounded-xl bg-[#087eaa] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#066b91] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <ExternalLink size={16} />
                            Open
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditing(doc)}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition hover:bg-amber-100"
                              title="Edit Document"
                            >
                              <Edit3 size={18} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(doc)}
                              className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                              title="Delete Document"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10243e]/40 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg rounded-3xl border border-white bg-white p-6 text-slate-800 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-black text-[#10243e]">
                  Edit Document
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Update document information or replace its files.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="rounded-xl bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleUpdate}
              className="mt-5 max-h-[75vh] space-y-4 overflow-y-auto pr-1"
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className={textareaClass}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Category
                </label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className={inputClass}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Replace Document File
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    Optional
                  </span>
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                  onChange={(e) => setEditFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-cyan-50 file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-cyan-700 hover:file:bg-cyan-100"
                />
                {editFile && (
                  <p className="mt-2 rounded-xl bg-cyan-50 p-3 text-sm text-slate-600">
                    {editFile.name}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Replace Thumbnail
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    Optional
                  </span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditThumbnail(e.target.files?.[0] || null)}
                  className="w-full text-sm text-slate-500 file:mr-3 file:rounded-xl file:border-0 file:bg-cyan-50 file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-cyan-700 hover:file:bg-cyan-100"
                />
                {editThumbnailPreview && (
                  <img
                    src={editThumbnailPreview}
                    alt="New thumbnail preview"
                    className="mt-4 h-40 w-full rounded-2xl object-cover"
                  />
                )}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  disabled={updating}
                  className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-200 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={updating}
                  className="flex items-center gap-2 rounded-xl bg-[#087eaa] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#066b91] disabled:opacity-50"
                >
                  {updating && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  {updating ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
