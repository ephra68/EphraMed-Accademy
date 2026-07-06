"use client";

import { useEffect, useState } from "react";
import { quizzes as quizzesApi } from "@/lib/api";

interface Result {
  id: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  createdAt: string;
}

export default function ResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchResults() {
      try {
        const stored = localStorage.getItem("user");
        if (!stored) return;
        const user = JSON.parse(stored);
        const res = await quizzesApi.results(user.id);
        setResults(res.results);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    fetchResults();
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

  const averagePercentage = results.length > 0
    ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length)
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">📈 Mes résultats</h1>
      </div>

      {results.length > 0 && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">QCM complétés</div>
            <div className="stat-value">{results.length}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Moyenne générale</div>
            <div className="stat-value" style={{ color: averagePercentage >= 70 ? "var(--color-secondary)" : averagePercentage >= 40 ? "var(--color-warning)" : "var(--color-danger)" }}>
              {averagePercentage}%
            </div>
          </div>
        </div>
      )}

      {results.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
          <p style={{ color: "var(--color-text-secondary)" }}>
            Vous n'avez pas encore complété de QCM.
          </p>
        </div>
      ) : (
        <div>
          {results.map((result) => (
            <div key={result.id} className="card" style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
                <div>
                  <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.25rem" }}>
                    {result.quizTitle}
                  </h3>
                  <p style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
                    {new Date(result.createdAt).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "1.5rem", fontWeight: 700, color: result.percentage >= 70 ? "var(--color-secondary)" : result.percentage >= 40 ? "var(--color-warning)" : "var(--color-danger)" }}>
                    {result.percentage}%
                  </div>
                  <p style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
                    {result.score} / {result.totalQuestions}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}