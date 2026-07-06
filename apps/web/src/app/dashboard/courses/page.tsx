"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { courses as coursesApi, type Course } from "@/lib/api";

export default function CoursesPage() {
  const router = useRouter();
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchCourses() {
      try {
        const res = await coursesApi.list();
        setCoursesList(res.courses);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    fetchCourses();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">📚 Cours</h1>
      </div>

      {coursesList.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
          <p style={{ color: "var(--color-text-secondary)" }}>
            Aucun cours disponible pour le moment.
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {coursesList.map((course) => (
            <div
              key={course.id}
              className="card"
              style={{ cursor: "pointer" }}
              onClick={() => router.push(`/dashboard/courses/${course.id}`)}
            >
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                {course.title}
              </h3>
              <p
                style={{
                  color: "var(--color-text-secondary)",
                  fontSize: "0.9rem",
                  marginBottom: "1rem",
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden"
                }}
              >
                {course.description}
              </p>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {course.quizCount !== undefined && course.quizCount > 0 && (
                  <span className="badge badge-primary">
                    {course.quizCount} QCM
                  </span>
                )}
                {course.pdfUrl && (
                  <span className="badge badge-success">PDF</span>
                )}
                {course.createdBy && (
                  <span className="badge badge-warning">
                    {course.createdBy.email}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}