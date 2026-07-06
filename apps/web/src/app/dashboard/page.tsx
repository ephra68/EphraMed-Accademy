"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { courses, quizzes } from "@/lib/api";

interface User {
  id: string;
  email: string;
  role: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [courseCount, setCourseCount] = useState(0);
  const [quizCount, setQuizCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      setUser(JSON.parse(stored));
    }

    async function fetchData() {
      try {
        const [coursesRes, quizzesRes] = await Promise.all([
          courses.list(),
          quizzes.list()
        ]);
        setCourseCount(coursesRes.courses.length);
        setQuizCount(quizzesRes.quizzes.length);
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          Bonjour{user ? `, ${user.email.split("@")[0]}` : ""} 👋
        </h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Cours disponibles</div>
          <div className="stat-value">{courseCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">QCM disponibles</div>
          <div className="stat-value">{quizCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Mon rôle</div>
          <div className="stat-value" style={{ fontSize: "1rem", textTransform: "capitalize" }}>
            {user?.role === "student" ? "Étudiant" : user?.role === "teacher" ? "Enseignant" : "Administrateur"}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Plateforme</div>
          <div className="stat-value" style={{ fontSize: "1rem" }}>
            EphraMed Academy
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1rem" }}>
        Accès rapide
      </h2>
      <div className="card-grid">
        <div className="card" style={{ cursor: "pointer" }} onClick={() => router.push("/dashboard/courses")}>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📚 Cours</h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
            Accédez à tous les cours médicaux disponibles sur la plateforme.
          </p>
        </div>
        <div className="card" style={{ cursor: "pointer" }} onClick={() => router.push("/dashboard/quizzes")}>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📝 QCM</h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
            Testez vos connaissances avec des QCM interactifs.
          </p>
        </div>
        <div className="card" style={{ cursor: "pointer" }} onClick={() => router.push("/dashboard/chat")}>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>🤖 Assistant IA</h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
            Posez vos questions à l'assistant IA médical.
          </p>
        </div>
        <div className="card" style={{ cursor: "pointer" }} onClick={() => router.push("/dashboard/results")}>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📈 Résultats</h3>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
            Consultez vos résultats et suivez votre progression.
          </p>
        </div>
      </div>
    </div>
  );
}