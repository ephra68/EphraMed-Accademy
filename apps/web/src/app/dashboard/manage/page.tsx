"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { courses as coursesApi, quizzes as quizzesApi, ai } from "@/lib/api";

interface User {
  id: string;
  email: string;
  role: string;
}

export default function ManagePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<"course" | "quiz" | "ai">("course");

  // Course form
  const [courseTitle, setCourseTitle] = useState("");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseError, setCourseError] = useState("");
  const [courseSuccess, setCourseSuccess] = useState("");

  // Quiz form
  const [quizCourseId, setQuizCourseId] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizLevel, setQuizLevel] = useState("beginner");
  const [quizDuration, setQuizDuration] = useState(600);
  const [quizError, setQuizError] = useState("");
  const [quizSuccess, setQuizSuccess] = useState("");

  // AI Quiz generation
  const [aiCourseId, setAiCourseId] = useState("");
  const [aiTitle, setAiTitle] = useState("");
  const [aiLevel, setAiLevel] = useState("intermediate");
  const [aiCount, setAiCount] = useState(5);
  const [aiDuration, setAiDuration] = useState(600);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuccess, setAiSuccess] = useState("");

  const [courses, setCourses] = useState<Array<{ id: string; title: string }>>([]);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      const u = JSON.parse(stored);
      setUser(u);
      if (u.role !== "teacher" && u.role !== "admin") {
        router.push("/dashboard");
      }
    }

    coursesApi.list().then((res) => {
      setCourses(res.courses.map((c: { id: string; title: string }) => ({ id: c.id, title: c.title })));
    }).catch(() => {});
  }, [router]);

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setCourseError("");
    setCourseSuccess("");

    if (!user) return;

    try {
      const res = await coursesApi.create({
        title: courseTitle,
        description: courseDesc,
        createdById: user.id
      });
      setCourseSuccess(`Cours "${res.course.title}" créé avec succès !`);
      setCourseTitle("");
      setCourseDesc("");
    } catch (err) {
      setCourseError(err instanceof Error ? err.message : "Erreur de création");
    }
  }

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    setQuizError("");
    setQuizSuccess("");

    try {
      const res = await quizzesApi.create({
        courseId: quizCourseId,
        title: quizTitle,
        durationSeconds: quizDuration,
        level: quizLevel,
        questions: [
          {
            prompt: "Question exemple ?",
            choices: ["Choix A", "Choix B", "Choix C", "Choix D"],
            correctAnswer: "Choix A",
            explanation: "Explication de la réponse.",
            points: 1,
            order: 0
          }
        ]
      });
      setQuizSuccess(`QCM "${res.quiz.title}" créé avec succès !`);
      setQuizTitle("");
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : "Erreur de création");
    }
  }

  async function handleGenerateAIQuiz(e: React.FormEvent) {
    e.preventDefault();
    setAiError("");
    setAiSuccess("");
    setAiLoading(true);

    try {
      const res = await ai.generateQuiz({
        courseId: aiCourseId,
        title: aiTitle,
        level: aiLevel,
        questionCount: aiCount,
        durationSeconds: aiDuration
      });

      // Créer le QCM avec les questions générées
      if (res.quiz.questions && res.quiz.questions.length > 0) {
        await quizzesApi.create({
          courseId: aiCourseId,
          title: aiTitle,
          durationSeconds: aiDuration,
          level: aiLevel,
          questions: res.quiz.questions.map((q, i) => ({
            prompt: q.prompt,
            choices: q.choices,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            points: q.points || 1,
            order: i
          }))
        });
        setAiSuccess(`QCM "${aiTitle}" généré par IA et créé avec ${res.quiz.questions.length} questions !`);
      } else {
        setAiSuccess(`QCM "${aiTitle}" généré par IA (mode simulation).`);
      }

      setAiTitle("");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Erreur de génération");
    } finally {
      setAiLoading(false);
    }
  }

  if (!user || (user.role !== "teacher" && user.role !== "admin")) {
    return null;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">⚙️ Gestion</h1>
      </div>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem", flexWrap: "wrap" }}>
        <button
          className={`btn ${activeTab === "course" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("course")}
        >
          📚 Nouveau cours
        </button>
        <button
          className={`btn ${activeTab === "quiz" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("quiz")}
        >
          📝 Nouveau QCM
        </button>
        <button
          className={`btn ${activeTab === "ai" ? "btn-primary" : "btn-secondary"}`}
          onClick={() => setActiveTab("ai")}
        >
          🤖 Générer QCM (IA)
        </button>
      </div>

      {activeTab === "course" && (
        <div className="card">
          <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1.5rem" }}>
            Créer un nouveau cours
          </h2>

          {courseError && <div className="alert alert-error">{courseError}</div>}
          {courseSuccess && <div className="alert alert-success">{courseSuccess}</div>}

          <form onSubmit={handleCreateCourse}>
            <div className="form-group">
              <label className="form-label">Titre du cours</label>
              <input
                type="text"
                className="form-input"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Ex: Anatomie du coeur"
                required
                minLength={2}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-input"
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                placeholder="Description détaillée du cours..."
                required
                minLength={2}
                rows={4}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Créer le cours
            </button>
          </form>
        </div>
      )}

      {activeTab === "quiz" && (
        <div className="card">
          <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1.5rem" }}>
            Créer un nouveau QCM
          </h2>

          {quizError && <div className="alert alert-error">{quizError}</div>}
          {quizSuccess && <div className="alert alert-success">{quizSuccess}</div>}

          <form onSubmit={handleCreateQuiz}>
            <div className="form-group">
              <label className="form-label">Cours associé</label>
              <select
                className="form-input"
                value={quizCourseId}
                onChange={(e) => setQuizCourseId(e.target.value)}
                required
              >
                <option value="">Sélectionnez un cours</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Titre du QCM</label>
              <input
                type="text"
                className="form-input"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Ex: QCM sur l'anatomie cardiaque"
                required
                minLength={2}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Niveau</label>
              <select
                className="form-input"
                value={quizLevel}
                onChange={(e) => setQuizLevel(e.target.value)}
              >
                <option value="beginner">Débutant</option>
                <option value="intermediate">Intermédiaire</option>
                <option value="advanced">Avancé</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Durée (secondes)</label>
              <input
                type="number"
                className="form-input"
                value={quizDuration}
                onChange={(e) => setQuizDuration(Number(e.target.value))}
                min={60}
                max={7200}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Créer le QCM
            </button>
          </form>
        </div>
      )}

      {activeTab === "ai" && (
        <div className="card">
          <h2 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1.5rem" }}>
            Générer un QCM avec l'IA
          </h2>

          {aiError && <div className="alert alert-error">{aiError}</div>}
          {aiSuccess && <div className="alert alert-success">{aiSuccess}</div>}

          <form onSubmit={handleGenerateAIQuiz}>
            <div className="form-group">
              <label className="form-label">Cours associé</label>
              <select
                className="form-input"
                value={aiCourseId}
                onChange={(e) => setAiCourseId(e.target.value)}
                required
              >
                <option value="">Sélectionnez un cours</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Titre du QCM</label>
              <input
                type="text"
                className="form-input"
                value={aiTitle}
                onChange={(e) => setAiTitle(e.target.value)}
                placeholder="Ex: QCM généré par IA"
                required
                minLength={2}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Niveau</label>
              <select
                className="form-input"
                value={aiLevel}
                onChange={(e) => setAiLevel(e.target.value)}
              >
                <option value="beginner">Débutant</option>
                <option value="intermediate">Intermédiaire</option>
                <option value="advanced">Avancé</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Nombre de questions (max 20)</label>
              <input
                type="number"
                className="form-input"
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                min={1}
                max={20}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Durée (secondes)</label>
              <input
                type="number"
                className="form-input"
                value={aiDuration}
                onChange={(e) => setAiDuration(Number(e.target.value))}
                min={60}
                max={7200}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={aiLoading}
            >
              {aiLoading ? "Génération en cours..." : "🤖 Générer avec l'IA"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}