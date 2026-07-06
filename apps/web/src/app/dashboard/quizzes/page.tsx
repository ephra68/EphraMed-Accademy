"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { quizzes as quizzesApi, type Quiz } from "@/lib/api";

export default function QuizzesPage() {
  const router = useRouter();
  const [quizzesList, setQuizzesList] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchQuizzes() {
      try {
        const res = await quizzesApi.list();
        setQuizzesList(res.quizzes);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    fetchQuizzes();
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
        <h1 className="page-title">📝 QCM</h1>
      </div>

      {quizzesList.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
          <p style={{ color: "var(--color-text-secondary)" }}>
            Aucun QCM disponible pour le moment.
          </p>
        </div>
      ) : (
        <div className="card-grid">
          {quizzesList.map((quiz) => (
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
                {quiz.questionCount !== undefined && (
                  <span className="badge badge-warning">
                    {quiz.questionCount} questions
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