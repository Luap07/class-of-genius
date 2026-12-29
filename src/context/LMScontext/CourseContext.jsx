
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

/* ============================================================
   API CONFIG
============================================================ */

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000";

/* ============================================================
   AUTHENTICATION HELPERS
============================================================ */

const getAuthToken = () => {
  const tokenKeys = [
    "scholiqen_auth_token",
    "scholiqen_academy_token",
    "scholiqen_academy_user_token",
    "academy_token",
    "scholiqen_token",
    "access_token",
    "token",
  ];

  try {
    for (const key of tokenKeys) {
      const token = localStorage.getItem(key);

      if (token) return token;
    }
  } catch (error) {
    console.warn(
      "Unable to read authentication token:",
      error
    );
  }

  return null;
};

const getAuthHeaders = () => {
  const token = getAuthToken();

  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };
};

/* ============================================================
   API REQUEST

   publicRequest = true:
   - Does not attach stored authentication tokens.
   - Does not send unnecessary Content-Type headers.
============================================================ */

const apiRequest = async (endpoint, options = {}) => {
  const {
    publicRequest = false,
    headers: customHeaders = {},
    ...fetchOptions
  } = options;

  const headers = publicRequest
    ? {
        Accept: "application/json",
        ...customHeaders,
      }
    : {
        ...getAuthHeaders(),
        ...customHeaders,
      };

  // Never allow an authentication token on a public request.
  if (publicRequest) {
    delete headers.Authorization;
    delete headers.authorization;
  }

  const url = `${API_BASE_URL}${endpoint}`;

  let response;

  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
    });
  } catch (error) {
    console.error("NETWORK REQUEST FAILED:", {
      url,
      error,
    });

    throw new Error(
      `Unable to connect to the server: ${url}`
    );
  }

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`;

    console.error("API REQUEST FAILED:", {
      url,
      status: response.status,
      message,
      response: data,
    });

    throw new Error(message);
  }

  if (data?.success === false) {
    throw new Error(
      data.message ||
      "The server could not complete the request."
    );
  }

  return data;
};

/* ============================================================
   GENERAL HELPERS
============================================================ */

const getArray = (data, key) => {
  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.[key])) {
    return data[key];
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
};

/* ============================================================
   NORMALIZE DOCUMENT
============================================================ */

const normalizeDocument = (document) => {
  const fileUrl =
    document.file_url ||
    document.fileUrl ||
    "";

  const thumbnailUrl =
    document.thumbnail_url ||
    document.thumbnailUrl ||
    document.thumbnail ||
    "";

  return {
    ...document,

    id: document.id,

    title:
      document.title ||
      document.name ||
      "Untitled material",

    description:
      document.description || "",

    category_id:
      document.category_id ??
      document.categoryId ??
      document.subject_id ??
      document.subjectId ??
      null,

    category:
      document.category ||
      document.category_name ||
      document.categoryName ||
      "",

    file_url: fileUrl,
    fileUrl,

    thumbnail: thumbnailUrl,
    thumbnail_url: thumbnailUrl,

    file_type: String(
      document.file_type ||
      document.fileType ||
      ""
    ).toLowerCase(),

    file_size:
      Number(
        document.file_size ||
        document.fileSize ||
        0
      ) || 0,

    created_at:
      document.created_at ||
      document.createdAt ||
      null,
  };
};

/* ============================================================
   CONTEXT
============================================================ */

const CourseContext = createContext(null);

/* ============================================================
   PROVIDER
============================================================ */

export const CourseProvider = ({ children }) => {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [documents, setDocuments] = useState([]);

  const [stats, setStats] = useState({
    courses: 0,
    categories: 0,
    students: 0,
    certificates: 0,
  });

  const [featuredCourses, setFeaturedCourses] = useState([]);
  const [recentCourses, setRecentCourses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  /* ============================================================
     FETCH COURSES
     GET /api/courses?status=Published
  ============================================================ */

  const fetchCourses = useCallback(async () => {
    try {
      const data = await apiRequest(
        "/api/courses?status=Published"
      );

      const rawCourses = getArray(data, "courses");

      const formatted = rawCourses.map((course) => ({
        ...course,

        thumbnail:
          course.thumbnail_url ||
          course.thumbnail ||
          "",

        rating: Number(course.rating) || 0,

        students: Number(course.students) || 0,

        featured:
          course.featured === true ||
          course.featured === 1 ||
          course.featured === "true",

        price: Number(course.price) || 0,
      }));

      setCourses(formatted);

      setFeaturedCourses(
        formatted.filter((course) => course.featured)
      );

      setRecentCourses(formatted.slice(0, 12));

      return formatted;
    } catch (err) {
      console.error("COURSES ERROR:", err);
      throw err;
    }
  }, []);

  /* ============================================================
     FETCH CATEGORIES
     GET /api/courses/categories
  ============================================================ */

  const fetchCategories = useCallback(async () => {
    try {
      const data = await apiRequest(
        "/api/courses/categories"
      );

      const rawCategories = getArray(
        data,
        "categories"
      );

      const formatted = rawCategories
        .map((category) => ({
          ...category,

          id: category.id,

          name:
            category.name ||
            category.category ||
            category.title ||
            "",
        }))
        .sort((a, b) =>
          String(a.name).localeCompare(String(b.name))
        );

      setCategories(formatted);

      console.log(
        "CATEGORIES FROM DATABASE:",
        formatted
      );

      return formatted;
    } catch (err) {
      console.error("CATEGORY ERROR:", err);
      throw err;
    }
  }, []);

  /* ============================================================
     FETCH UPLOADED STUDENT MATERIALS

     IMPORTANT:
     This endpoint is PUBLIC.
     It must not receive the admin authentication token.

     GET /api/documents/student/materials
  ============================================================ */

  const fetchDocuments = useCallback(async () => {
    try {
      console.log(
        "FETCHING STUDENT MATERIALS:",
        `${API_BASE_URL}/api/documents/student/materials`
      );

      const data = await apiRequest(
        "/api/documents/student/materials",
        {
          method: "GET",
          publicRequest: true,
        }
      );

      const rawDocuments = getArray(
        data,
        "documents"
      );

      const formatted = rawDocuments
        .filter((document) =>
          Boolean(
            document.file_url ||
            document.fileUrl
          )
        )
        .map(normalizeDocument)
        .sort((a, b) => {
          return (
            new Date(b.created_at || 0) -
            new Date(a.created_at || 0)
          );
        });

      setDocuments(formatted);

      console.log(
        "STUDENT MATERIALS LOADED:",
        formatted
      );

      console.log(
        "TOTAL STUDENT MATERIALS:",
        formatted.length
      );

      return formatted;
    } catch (err) {
      console.error(
        "STUDENT MATERIALS ERROR:",
        err
      );

      throw err;
    }
  }, []);

  /* ============================================================
     FETCH DASHBOARD STATS
     GET /api/courses/stats
  ============================================================ */

  const fetchStats = useCallback(async () => {
    try {
      const data = await apiRequest(
        "/api/courses/stats"
      );

      const statsData =
        data?.stats ||
        data?.data ||
        data ||
        {};

      const nextStats = {
        courses:
          Number(statsData.courses) || 0,

        categories:
          Number(statsData.categories) || 0,

        students:
          Number(statsData.students) || 0,

        certificates:
          Number(statsData.certificates) || 0,
      };

      setStats(nextStats);

      return nextStats;
    } catch (err) {
      console.error("STATS API ERROR:", err);

      setStats((previous) => ({
        courses:
          courses.length || previous.courses,

        categories:
          categories.length || previous.categories,

        students: previous.students || 0,

        certificates:
          previous.certificates || 0,
      }));

      return null;
    }
  }, [courses.length, categories.length]);

  /* ============================================================
     DOCUMENT CATEGORY COUNTS
  ============================================================ */

  const documentCategories = useMemo(() => {
    const map = {};

    documents.forEach((doc) => {
      const category = categories.find(
        (cat) =>
          String(cat.id) ===
          String(doc.category_id)
      );

      if (!category) return;

      if (!map[category.id]) {
        map[category.id] = {
          id: category.id,
          name: category.name,
          count: 0,
        };
      }

      map[category.id].count += 1;
    });

    return Object.values(map);
  }, [documents, categories]);

  /* ============================================================
     GET COURSE
  ============================================================ */

  const getCourse = useCallback(
    (id) => {
      if (!id) return undefined;

      return courses.find(
        (course) =>
          String(course.id) === String(id)
      );
    },
    [courses]
  );

  /* ============================================================
     GET DOCUMENTS BY CATEGORY
  ============================================================ */

  const getDocumentsByCategory = useCallback(
    (categoryId) => {
      if (
        categoryId === null ||
        categoryId === undefined ||
        categoryId === ""
      ) {
        return [];
      }

      return documents.filter(
        (document) =>
          String(document.category_id) ===
          String(categoryId)
      );
    },
    [documents]
  );

  /* ============================================================
     SEARCH DOCUMENTS
  ============================================================ */

  const searchDocuments = useCallback(
    (keyword = "") => {
      const text = String(keyword)
        .toLowerCase()
        .trim();

      if (!text) return documents;

      return documents.filter((document) => {
        const title = String(
          document.title || ""
        ).toLowerCase();

        const description = String(
          document.description || ""
        ).toLowerCase();

        const category = String(
          document.category || ""
        ).toLowerCase();

        return (
          title.includes(text) ||
          description.includes(text) ||
          category.includes(text)
        );
      });
    },
    [documents]
  );

  /* ============================================================
     SEARCH COURSES
  ============================================================ */

  const searchCourses = useCallback(
    (keyword = "") => {
      const text = String(keyword)
        .toLowerCase()
        .trim();

      if (!text) return courses;

      return courses.filter((course) => {
        const title = String(
          course.title || ""
        ).toLowerCase();

        const description = String(
          course.description || ""
        ).toLowerCase();

        const instructor = String(
          course.instructor || ""
        ).toLowerCase();

        const category = String(
          course.category || ""
        ).toLowerCase();

        const subject = String(
          course.subject || ""
        ).toLowerCase();

        return (
          title.includes(text) ||
          description.includes(text) ||
          instructor.includes(text) ||
          category.includes(text) ||
          subject.includes(text)
        );
      });
    },
    [courses]
  );

  /* ============================================================
     REFRESH ALL LMS DATA
  ============================================================ */

  const refreshCourses = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);

      const requests = [
        {
          name: "Courses",
          promise: fetchCourses(),
        },
        {
          name: "Categories",
          promise: fetchCategories(),
        },
        {
          name: "Student materials",
          promise: fetchDocuments(),
        },
        {
          name: "Statistics",
          promise: fetchStats(),
        },
      ];

      const results = await Promise.allSettled(
        requests.map((request) => request.promise)
      );

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          console.error(
            `${requests[index].name} request failed:`,
            result.reason
          );
        }
      });

      return results;
    } catch (err) {
      console.error("LMS REFRESH ERROR:", err);

      setError(
        err?.message ||
        "Failed to refresh LMS data."
      );

      return null;
    } finally {
      setRefreshing(false);
    }
  }, [
    fetchCourses,
    fetchCategories,
    fetchDocuments,
    fetchStats,
  ]);

  /* ============================================================
     INITIAL LOAD
  ============================================================ */

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      setLoading(true);
      setError(null);

      const requests = [
        {
          name: "Courses",
          promise: fetchCourses(),
        },
        {
          name: "Categories",
          promise: fetchCategories(),
        },
        {
          name: "Student materials",
          promise: fetchDocuments(),
        },
      ];

      try {
        const results = await Promise.allSettled(
          requests.map((request) => request.promise)
        );

        if (!mounted) return;

        results.forEach((result, index) => {
          if (result.status === "rejected") {
            console.error(
              `${requests[index].name} request failed:`,
              result.reason
            );
          }
        });

        const documentResult = results[2];

        if (documentResult.status === "rejected") {
          setError(
            documentResult.reason?.message ||
            "Unable to load uploaded learning materials."
          );
        } else {
          setError(null);
        }
      } catch (err) {
        if (!mounted) return;

        console.error("LMS LOAD ERROR:", err);

        setError(
          err?.message ||
          "Failed to load LMS data."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [
    fetchCourses,
    fetchCategories,
    fetchDocuments,
  ]);

  /* ============================================================
     LOAD STATS AFTER MAIN DATA
  ============================================================ */

  useEffect(() => {
    if (loading) return;

    fetchStats();
  }, [loading, fetchStats]);

  /* ============================================================
     CATEGORIES WITH DOCUMENT COUNTS
  ============================================================ */

  const categoriesWithCounts = useMemo(() => {
    return categories.map((category) => {
      const documentCategory =
        documentCategories.find(
          (item) =>
            String(item.id) ===
            String(category.id)
        );

      return {
        ...category,

        count:
          documentCategory?.count || 0,

        document_count:
          documentCategory?.count || 0,
      };
    });
  }, [categories, documentCategories]);

  /* ============================================================
     TOTALS
  ============================================================ */

  const totalCourses =
    stats.courses || courses.length;

  const totalCategories =
    stats.categories || categories.length;

  const totalDocuments =
    documents.length;

  /* ============================================================
     PROVIDER VALUE
  ============================================================ */

  const contextValue = useMemo(
    () => ({
      courses,

      categories: categoriesWithCounts,

      documents,

      stats,

      featuredCourses,

      recentCourses,

      loading,

      refreshing,

      error,

      totalCourses,

      totalDocuments,

      totalCategories,

      fetchCourses,

      fetchCategories,

      fetchDocuments,

      fetchStats,

      refreshCourses,

      getCourse,

      getDocumentsByCategory,

      searchCourses,

      searchDocuments,
    }),
    [
      courses,
      categoriesWithCounts,
      documents,
      stats,
      featuredCourses,
      recentCourses,
      loading,
      refreshing,
      error,
      totalCourses,
      totalDocuments,
      totalCategories,
      fetchCourses,
      fetchCategories,
      fetchDocuments,
      fetchStats,
      refreshCourses,
      getCourse,
      getDocumentsByCategory,
      searchCourses,
      searchDocuments,
    ]
  );

  return (
    <CourseContext.Provider value={contextValue}>
      {children}
    </CourseContext.Provider>
  );
};

/* ============================================================
   HOOK
============================================================ */

export const useCourses = () => {
  const context = useContext(CourseContext);

  if (!context) {
    throw new Error(
      "useCourses must be used inside CourseProvider"
    );
  }

  return context;
};

export default CourseContext;
