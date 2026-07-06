"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { courses as coursesApi, quizzes as quizzesApi } from "@/lib/api";

interface CourseDetail {
  id: string;
  title: string;
  description: string;
  pdfUrl?: string;
  createdBy?: { id: string; email: string; role: string };
  quizzes: Array<{ id: string; title: string; description: string | null; durationSeconds: number; level: string; createdAt: string }>;
  createdAt: string;
}

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchCourse() {
      try {
        const id = params.id as string;
        const res = await coursesApi.get(id);
        setCourse(res.course as unknown as CourseDetail);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    fetchCourse();
  }, [params.id]);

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

  if (!course) {
    return <div className="alert alert-error">Cours non trouvé</div>;
  }

  return (
    <div>
      <button
        className="btn btn-secondary btn-sm"
        onClick={() => router.push("/dashboard/courses")}
        style={{ marginBottom: "1rem" }}
      >
        ← Retour aux cours
      </button>

      <div className="card" style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          {course.title}
        </h1>
        <p style={{ color: "var(--color-text-secondary)", marginBottom: "1rem", lineHeight: 1.6 }}>
          {course.description}
        </p>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {course.pdfUrl && (
            <a
              href={course.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              📄 Voir le PDF
            </a>
          )}
          {course.createdBy && (
            <span className="badge badge-warning">
              Enseignant: {course.createdBy.email}
            </span>
          )}
          <span className="badge badge-primary">
            {course.quizzes.length} QCM
          </span>
        </div>
      </div>

      <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1rem" }}>
        QCM associés
      </h2>

      {course.quizzes.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "2rem" }}>
          <p style={{ color: "var(--color-text-secondary)" }}>
            Aucun QCM associé à ce cours pour le moment.
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {course.quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="card"
              style={{ cursor: "pointer" }}
              onClick={() => router.push(`/dashboard/quizzes/${quiz.id}`)}
            >
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                {quiz.title}
              </h3>
              {quiz.description && (
                <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem", marginBottom: "0.75rem" }}>
                  {quiz.description}
                </p>
              )}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <span className="badge badge-primary">{quiz.level}</span>
                <span className="badge badge-success">
                  {Math.floor(quiz.durationSeconds / 60)} min
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}