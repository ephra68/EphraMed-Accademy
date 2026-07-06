"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

interface User {
  id: string;
  email: string;
  role: string;
}

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("user");
    const token = localStorage.getItem("accessToken");

    if (!token || !stored) {
      router.push("/login");
      return;
    }

    try {
      setUser(JSON.parse(stored));
    } catch {
      router.push("/login");
    }
  }, [router]);

  function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
    router.push("/");
  }

  if (!user) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "Tableau de bord", icon: "📊" },
    { href: "/dashboard/courses", label: "Cours", icon: "📚" },
    { href: "/dashboard/quizzes", label: "QCM", icon: "📝" },
    { href: "/dashboard/chat", label: "Assistant IA", icon: "🤖" },
    { href: "/dashboard/results", label: "Mes résultats", icon: "📈" }
  ];

  if (user.role === "teacher" || user.role === "admin") {
    navItems.push({ href: "/dashboard/manage", label: "Gestion", icon: "⚙️" });
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <a href="/dashboard" className="sidebar-logo">
          EphraMed Academy
        </a>
        <ul className="sidebar-nav">
          {navItems.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className={pathname === item.href ? "active" : ""}
                onClick={(e) => {
                  e.preventDefault();
                  router.push(item.href);
                }}
              >
                <span>{item.icon}</span>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div style={{ marginTop: "auto", paddingTop: "2rem" }}>
          <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)", marginBottom: "0.5rem", padding: "0 1rem" }}>
            {user.email}
            <br />
            <span className="badge badge-primary">{user.role}</span>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            style={{ width: "100%" }}
            onClick={handleLogout}
          >
            Déconnexion
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}