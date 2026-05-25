export type UserRole = "student" | "teacher" | "admin";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  teacherId: string;
  pdfUrl?: string;
}

export interface QuizSummary {
  id: string;
  title: string;
  courseId: string;
  duration: number;
  level: "beginner" | "intermediate" | "advanced";
}

export interface HealthResponse {
  service: string;
  status: "ok";
  timestamp: string;
}
