"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    setIsLoggedIn(!!token);
  }, []);

  return (
    <div>
      <header className="header">
        <div className="header-content">
          <span className="header-logo">EphraMed Academy</span>
          <nav className="header-nav">
            <a href="#features">Fonctionnalités</a>
            <a href="#about">À propos</a>
            {isLoggedIn ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => router.push("/dashboard")}
              >
                Tableau de bord
              </button>
            ) : (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => router.push("/login")}
                >
                  Connexion
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => router.push("/register")}
                >
                  Inscription
                </button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section style={{ textAlign: "center", padding: "6rem 1rem", maxWidth: 800, margin: "0 auto" }}>
          <h1 style={{ fontSize: "2.5rem", fontWeight: 800, marginBottom: "1rem", lineHeight: 1.2 }}>
            Plateforme Médicale Éducative
          </h1>
          <p style={{ fontSize: "1.125rem", color: "var(--color-text-secondary)", marginBottom: "2rem", lineHeight: 1.6 }}>
            Apprenez la médecine avec des cours interactifs, des QCM adaptatifs et un assistant IA
            conçu spécialement pour les étudiants francophones.
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
            <button
              className="btn btn-primary"
              onClick={() => router.push("/register")}
            >
              Commencer gratuitement
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => router.push("/login")}
            >
              Se connecter
            </button>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="container" style={{ padding: "4rem 1rem" }}>
          <h2 style={{ textAlign: "center", fontSize: "1.75rem", fontWeight: 700, marginBottom: "3rem" }}>
            Fonctionnalités
          </h2>
          <div className="card-grid">
            <div className="card">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📚 Cours PDF</h3>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Accédez à des cours médicaux complets au format PDF, organisés par spécialité et niveau.
              </p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📝 QCM Interactifs</h3>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Testez vos connaissances avec des QCM adaptatifs et suivez votre progression dans le temps.
              </p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>🤖 Assistant IA</h3>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Posez vos questions à notre assistant IA médical et obtenez des réponses pédagogiques.
              </p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📊 Suivi Analytics</h3>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Visualisez vos résultats, identifiez vos points faibles et optimisez vos révisions.
              </p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>🔔 Notifications</h3>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Recevez des alertes pour les nouveaux cours, les examens à venir et vos résultats.
              </p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>📱 Multi-plateforme</h3>
              <p style={{ color: "var(--color-text-secondary)", fontSize: "0.9rem" }}>
                Accédez à vos cours depuis le web, votre tablette ou votre mobile.
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer style={{ textAlign: "center", padding: "2rem", color: "var(--color-text-secondary)", fontSize: "0.85rem", borderTop: "1px solid var(--color-border)" }}>
          &copy; {new Date().getFullYear()} EphraMed Academy. Tous droits réservés.
        </footer>
      </main>
    </div>
  );
}