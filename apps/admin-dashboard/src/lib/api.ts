const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
}

function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refreshToken");
}

function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem("accessToken", accessToken);
  localStorage.setItem("refreshToken", refreshToken);
}

function clearTokens(): void {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      clearTokens();
      return null;
    }

    const data = await response.json();
    setTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    clearTokens();
    return null;
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {} } = options;
  const token = getToken();

  const fetchHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...headers,
  };

  if (token) {
    fetchHeaders["Authorization"] = `Bearer ${token}`;
  }

  let response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: fetchHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });

  // Tentative de refresh si 401
  if (response.status === 401 && token) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      fetchHeaders["Authorization"] = `Bearer ${newToken}`;
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: fetchHeaders,
        body: body ? JSON.stringify(body) : undefined,
      });
    }
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json() as Promise<T>;
}

// ─── Auth ─────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  role: "student" | "teacher" | "admin";
  createdAt: string;
  updatedAt: string;
  _count?: {
    courses: number;
    quizAttempts: number;
    notifications: number;
  };
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  setTokens(data.accessToken, data.refreshToken);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data;
}

export async function register(email: string, password: string, role: string = "student"): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    body: { email, password, role },
  });
  setTokens(data.accessToken, data.refreshToken);
  localStorage.setItem("user", JSON.stringify(data.user));
  return data;
}

export async function getMe(): Promise<{ user: User }> {
  return apiRequest<{ user: User }>("/auth/me");
}

export function logout(): void {
  clearTokens();
  window.location.href = "/login";
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  const stored = localStorage.getItem("user");
  return stored ? JSON.parse(stored) : null;
}

// ─── Admin Service ────────────────────────────────────────────

export interface AdminStats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalQuizzes: number;
  totalQuizAttempts: number;
  totalNotifications: number;
  quizPassRate: number;
  recentUsers: Array<{ id: string; email: string; role: string; createdAt: string }>;
  recentCourses: Array<{ id: string; title: string; createdAt: string }>;
  usersByRole: Array<{ role: string; count: number }>;
}

export interface PaginatedResponse<T> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  [key: string]: T[] | unknown;
}

export interface UsersResponse extends PaginatedResponse<User> {
  users: User[];
}

export interface CourseItem {
  id: string;
  title: string;
  description: string;
  pdfUrl?: string;
  createdBy: { id: string; email: string; role: string };
  quizCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoursesResponse extends PaginatedResponse<CourseItem> {
  courses: CourseItem[];
}

export interface QuizItem {
  id: string;
  title: string;
  description?: string;
  durationSeconds: number;
  level: string;
  course: { id: string; title: string };
  questionCount: number;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface QuizzesResponse extends PaginatedResponse<QuizItem> {
  quizzes: QuizItem[];
}

export interface UserDetailResponse {
  user: User;
  recentResults: Array<{
    id: string;
    quizTitle: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    createdAt: string;
  }>;
}

export interface QuizAnalytics {
  totalResults: number;
  averagePercentage: number;
  byLevel: Record<string, { count: number; avgScore: number }>;
}

// ─── Admin API Methods ────────────────────────────────────────

export async function getAdminStats(): Promise<{ stats: AdminStats }> {
  return apiRequest<{ stats: AdminStats }>("/admin/stats");
}

export async function getUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  sortBy?: string;
  sortOrder?: string;
} = {}): Promise<UsersResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.role) searchParams.set("role", params.role);
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const query = searchParams.toString();
  return apiRequest<UsersResponse>(`/admin/users${query ? `?${query}` : ""}`);
}

export async function getUserDetail(id: string): Promise<UserDetailResponse> {
  return apiRequest<UserDetailResponse>(`/admin/users/${id}`);
}

export async function updateUserRole(id: string, role: string): Promise<{ user: User }> {
  return apiRequest<{ user: User }>(`/admin/users/${id}/role`, {
    method: "PATCH",
    body: { role },
  });
}

export async function deleteUser(id: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/admin/users/${id}`, {
    method: "DELETE",
  });
}

export async function getAdminCourses(params: {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
} = {}): Promise<CoursesResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const query = searchParams.toString();
  return apiRequest<CoursesResponse>(`/admin/courses${query ? `?${query}` : ""}`);
}

export async function getAdminQuizzes(params: {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
} = {}): Promise<QuizzesResponse> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const query = searchParams.toString();
  return apiRequest<QuizzesResponse>(`/admin/quizzes${query ? `?${query}` : ""}`);
}

export async function broadcastNotification(data: {
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "exam";
}): Promise<{ message: string; count: number }> {
  return apiRequest<{ message: string; count: number }>("/admin/notifications/broadcast", {
    method: "POST",
    body: data,
  });
}

export async function getQuizAnalytics(): Promise<{ analytics: QuizAnalytics }> {
  return apiRequest<{ analytics: QuizAnalytics }>("/admin/analytics/quiz-performance");
}

export function getUsersExportUrl(): string {
  const token = getToken();
  return `${API_BASE_URL}/admin/users/export?token=${token}`;
}