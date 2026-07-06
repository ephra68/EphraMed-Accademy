"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { quizzes as quizzesApi, type Quiz, type QuizQuestion } from "@/lib/api";

export default function QuizDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ score: number; totalQuestions: number; percentage: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchQuiz() {
      try {
        const id = params.id as string;
        const res = await quizzesApi.get(id);
        setQuiz(res.quiz);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    fetchQuiz();
  }, [params.id]);

  function handleSelect(questionId: string, choice: string) {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: choice }));
  }

  async function handleSubmit() {
    if (!quiz) return;
    setSubmitting(true);

    try {
      const res = await quizzesApi.submit({
        quizId: quiz.id,
        answers
      });
      setResult(res.result);
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de soumission");
    } finally {
      setSubmitting(false);
    }
  }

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

  if (!quiz) {
    return <div className="alert alert-error">QCM non trouvé</div>;
  }

  const questions = quiz.questions ?? [];
  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.id]);

  return (
    <div>
      <button
        className="btn btn-secondary btn-sm"
        onClick={() => router.push("/dashboard/quizzes")}
        style={{ marginBottom: "1rem" }}
      >
        ← Retour aux QCM
      </button>

      <div className="card" style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>
          {quiz.title}
        </h1>
        {quiz.description && (
          <p style={{ color: "var(--color-text-secondary)", marginBottom: "0.75rem" }}>
            {quiz.description}
          </p>
        )}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <span className="badge badge-primary">{quiz.level}</span>
          <span className="badge badge-success">
            {Math.floor(quiz.durationSeconds / 60)} min
          </span>
          <span className="badge badge-warning">
            {questions.length} questions
          </span>
        </div>
      </div>

      {submitted && result ? (
        <div className="card" style={{ textAlign: "center", padding: "2rem", marginBottom: "2rem" }}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1rem" }}>
            Résultat
          </h2>
          <div style={{ fontSize: "3rem", fontWeight: 800, color: result.percentage >= 70 ? "var(--color-secondary)" : result.percentage >= 40 ? "var(--color-warning)" : "var(--color-danger)", marginBottom: "0.5rem" }}>
            {result.percentage}%
          </div>
          <p style={{ color: "var(--color-text-secondary)" }}>
            {result.score} / {result.totalPoints ?? result.totalQuestions} points
          </p>
          <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
            {result.totalQuestions} questions
          </p>
        </div>
      ) : null}

      {questions.map((question: QuizQuestion, index: number) => {
        const userAnswer = answers[question.id];
        const isCorrect = submitted && userAnswer === question.correctAnswer;
        const isWrong = submitted && userAnswer && userAnswer !== question.correctAnswer;

        return (
          <div key={question.id} className="quiz-question">
            <h3>
              Question {index + 1} ({question.points} pt{question.points > 1 ? "s" : ""})
            </h3>
            <p style={{ marginBottom: "1rem", lineHeight: 1.5 }}>{question.prompt}</p>

            {Array.isArray(question.choices) && question.choices.map((choice: string, ci: number) => {
              let className = "quiz-choice";
              if (userAnswer === choice) className += " selected";
              if (submitted && choice === question.correctAnswer) className += " correct";
              if (submitted && userAnswer === choice && choice !== question.correctAnswer) className += " incorrect";

              return (
                <div
                  key={ci}
                  className={className}
                  onClick={() => handleSelect(question.id, choice)}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={choice}
                    checked={userAnswer === choice}
                    onChange={() => handleSelect(question.id, choice)}
                    disabled={submitted}
                  />
                  <span>{choice}</span>
                </div>
              );
            })}

            {submitted && question.explanation && (
              <div style={{ marginTop: "0.75rem", padding: "0.75rem", background: "var(--color-bg)", borderRadius: "var(--radius)", fontSize: "0.9rem" }}>
                <strong>Explication :</strong> {question.explanation}
              </div>
            )}
          </div>
        );
      })}

      {!submitted && (
        <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
          <button
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={!allAnswered || submitting}
          >
            {submitting ? "Soumission..." : allAnswered ? "Soumettre mes réponses" : "Répondez à toutes les questions"}
          </button>
        </div>
      )}
    </div>
  );
}