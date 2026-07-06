const API_GATEWAY = process.env.NEXT_PUBLIC_API_GATEWAY ?? "http://localhost:4000";

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  authenticated?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {}, authenticated = false } = options;

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...headers
  };

  if (authenticated) {
    const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
    if (token) {
      requestHeaders["Authorization"] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_GATEWAY}${path}`, {
    method,
    headers: requestHeaders,
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

// Auth
export interface AuthResponse {
  user: { id: string; email: string; role: string; createdAt: string; updatedAt: string };
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export const auth = {
  register: (data: { email: string; password: string; role?: string }) =>
    request<AuthResponse>("/auth/register", { method: "POST", body: data }),

  login: (data: { email: string; password: string }) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: data }),

  refresh: (refreshToken: string) =>
    request<AuthResponse>("/auth/refresh", { method: "POST", body: { refreshToken } }),

  me: () =>
    request<{ user: AuthResponse["user"] }>("/auth/me", { authenticated: true })
};

// Courses
export interface Course {
  id: string;
  title: string;
  description: string;
  pdfUrl?: string;
  createdById: string;
  createdBy?: { id: string; email: string; role: string };
  quizCount?: number;
  createdAt: string;
  updatedAt: string;
}

export const courses = {
  list: () => request<{ courses: Course[] }>("/courses"),

  get: (id: string) => request<{ course: Course & { quizzes: unknown[] } }>(`/courses/${id}`),

  create: (data: { title: string; description: string; createdById: string; pdfUrl?: string }) =>
    request<{ course: Course }>("/courses", { method: "POST", body: data, authenticated: true }),

  upload: (data: { title: string; description: string; createdById: string; pdfData: string; pdfFileName: string }) =>
    request<{ course: Course; message: string }>("/courses/upload", { method: "POST", body: data, authenticated: true }),

  update: (id: string, data: Partial<{ title: string; description: string; pdfUrl: string }>) =>
    request<{ course: Course }>(`/courses/${id}`, { method: "PUT", body: data, authenticated: true }),

  delete: (id: string) =>
    request<{ message: string }>(`/courses/${id}`, { method: "DELETE", authenticated: true })
};

// Quizzes
export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  durationSeconds: number;
  level: string;
  questionCount?: number;
  questions?: QuizQuestion[];
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  choices: string[];
  correctAnswer: string;
  explanation?: string;
  points: number;
  order: number;
}

export const quizzes = {
  list: () => request<{ quizzes: Quiz[] }>("/quiz/quizzes"),

  get: (id: string) => request<{ quiz: Quiz }>(`/quiz/quizzes/${id}`),

  listByCourse: (courseId: string) =>
    request<{ quizzes: Quiz[] }>(`/quiz/courses/${courseId}/quizzes`),

  create: (data: {
    courseId: string;
    title: string;
    description?: string;
    durationSeconds: number;
    level: string;
    questions: Array<{
      prompt: string;
      choices: string[];
      correctAnswer: string;
      explanation?: string;
      points: number;
      order: number;
    }>;
  }) => request<{ quiz: Quiz }>("/quiz/quizzes", { method: "POST", body: data, authenticated: true }),

  submit: (data: { quizId: string; answers: Record<string, string>; userId?: string }) =>
    request<{ attempt: unknown; result: { score: number; totalQuestions: number; percentage: number } }>(
      "/quiz/submit-quiz",
      { method: "POST", body: data }
    ),

  results: (userId: string) =>
    request<{ results: Array<{ id: string; quizTitle: string; score: number; percentage: number; createdAt: string }> }>(
      `/quiz/results/${userId}`
    )
};

// AI
export const ai = {
  chat: (data: { message: string; context?: { courseId?: string; quizId?: string } }) =>
    request<{ reply: string; model: string }>("/ai/chat", { method: "POST", body: data }),

  generateQuiz: (data: { courseId: string; title: string; level: string; questionCount?: number; durationSeconds?: number }) =>
    request<{ quiz: Partial<Quiz>; model: string }>("/ai/generate-quiz", { method: "POST", body: data, authenticated: true })
};

// Notifications
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export const notifications = {
  list: (userId: string, unreadOnly = false) =>
    request<{ notifications: Notification[]; unreadCount: number }>(
      `/notifications/notifications/${userId}${unreadOnly ? "?unread=true" : ""}`,
      { authenticated: true }
    ),

  markRead: (notificationIds: string[]) =>
    request<{ count: number }>("/notifications/mark-read", { method: "POST", body: { notificationIds }, authenticated: true }),

  markAllRead: (userId: string) =>
    request<{ count: number }>(`/notifications/mark-all-read/${userId}`, { method: "POST", authenticated: true })
};