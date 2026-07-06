"use client";

import { useEffect, useState } from "react";
import {
  getAdminStats,
  getQuizAnalytics,
  type AdminStats,
  type QuizAnalytics,
} from "@/lib/api";
import {
  Users,
  GraduationCap,
  BookOpen,
  FileQuestion,
  ClipboardList,
  Bell,
  TrendingUp,
  Activity,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: `${color}15` }}
        >
          <Icon className="w-6 h-6" style={{ color }} />
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [analytics, setAnalytics] = useState<QuizAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [statsData, analyticsData] = await Promise.all([
          getAdminStats(),
          getQuizAnalytics(),
        ]);
        setStats(statsData.stats);
        setAnalytics(analyticsData.analytics);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erreur de chargement");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
        {error}
      </div>
    );
  }

  if (!stats) return null;

  const pieData = stats.usersByRole.map((item) => ({
    name:
      item.role === "student"
        ? "Étudiants"
        : item.role === "teacher"
        ? "Enseignants"
        : "Administrateurs",
    value: item.count,
  }));

  const levelData = analytics
    ? Object.entries(analytics.byLevel).map(([level, data]) => ({
        name: level,
        score: Math.round(data.avgScore),
        count: data.count,
      }))
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Tableau de bord
        </h1>
        <p className="text-gray-500 mt-1">
          Vue d'ensemble de la plateforme EphraMed Academy
        </p>
      </div>

      {/* Cartes statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        <StatCard
          title="Étudiants"
          value={stats.totalStudents}
          icon={Users}
          color="#3b82f6"
        />
        <StatCard
          title="Enseignants"
          value={stats.totalTeachers}
          icon={GraduationCap}
          color="#10b981"
        />
        <StatCard
          title="Cours"
          value={stats.totalCourses}
          icon={BookOpen}
          color="#f59e0b"
        />
        <StatCard
          title="Quiz"
          value={stats.totalQuizzes}
          icon={FileQuestion}
          color="#8b5cf6"
        />
        <StatCard
          title="Tentatives"
          value={stats.totalQuizAttempts}
          icon={ClipboardList}
          color="#ef4444"
        />
        <StatCard
          title="Notifications"
          value={stats.totalNotifications}
          icon={Bell}
          color="#ec4899"
        />
        <StatCard
          title="Taux de réussite"
          value={`${stats.quizPassRate.toFixed(1)}%`}
          icon={TrendingUp}
          color="#14b8a6"
        />
        <StatCard
          title="Total utilisateurs"
          value={stats.totalStudents + stats.totalTeachers}
          icon={Activity}
          color="#6366f1"
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Répartition des utilisateurs */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Répartition des utilisateurs
          </h2>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {pieData.map((_entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-12">
              Aucune donnée disponible
            </p>
          )}
        </div>

        {/* Performance par niveau */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Score moyen par niveau
          </h2>
          {levelData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={levelData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} unit="%" />
                <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                <Bar dataKey="score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 text-center py-12">
              Aucune donnée disponible
            </p>
          )}
        </div>
      </div>

      {/* Activités récentes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Derniers utilisateurs */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Derniers utilisateurs inscrits
          </h2>
          {stats.recentUsers.length > 0 ? (
            <div className="space-y-3">
              {stats.recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50"
                >
                  <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                    <span className="text-sm font-medium text-primary-700">
                      {user.email.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {user.email}
                    </p>
                    <p className="text-xs text-gray-500">
                      {user.role === "student"
                        ? "Étudiant"
                        : user.role === "teacher"
                        ? "Enseignant"
                        : "Admin"}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(user.createdAt).toLocaleDateString("fr-FR")}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">
              Aucun utilisateur
            </p>
          )}
        </div>

        {/* Derniers cours */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Derniers cours créés
          </h2>
          {stats.recentCourses.length > 0 ? (
            <div className="space-y-3">
              {stats.recentCourses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50"
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {course.title}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(course.createdAt).toLocaleDateString("fr-FR")}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-8">Aucun cours</p>
          )}
        </div>
      </div>
    </div>
  );
}