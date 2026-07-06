"use client";

import { useState } from "react";
import { broadcastNotification } from "@/lib/api";
import { Bell, Send, CheckCircle, AlertCircle } from "lucide-react";

const notificationTypes = [
  { value: "info", label: "Information", color: "bg-blue-100 text-blue-700" },
  { value: "success", label: "Succès", color: "bg-green-100 text-green-700" },
  { value: "warning", label: "Avertissement", color: "bg-yellow-100 text-yellow-700" },
  { value: "exam", label: "Examen", color: "bg-red-100 text-red-700" },
] as const;

export default function NotificationsPage() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<"info" | "success" | "warning" | "exam">("info");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const data = await broadcastNotification({ title, message, type });
      setResult({
        success: true,
        message: `Notification envoyée à ${data.count} utilisateur(s) avec succès.`,
      });
      setTitle("");
      setMessage("");
      setType("info");
    } catch (err) {
      setResult({
        success: false,
        message: err instanceof Error ? err.message : "Erreur lors de l'envoi",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
        <p className="text-gray-500 mt-1">
          Envoyer des notifications à tous les utilisateurs de la plateforme
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formulaire d'envoi */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Bell className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold text-gray-900">
              Nouvelle notification
            </h2>
          </div>

          {result && (
            <div
              className={`mb-4 p-3 rounded-lg text-sm flex items-center gap-2 ${
                result.success
                  ? "bg-green-50 border border-green-200 text-green-700"
                  : "bg-red-50 border border-red-200 text-red-700"
              }`}
            >
              {result.success ? (
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
              )}
              {result.message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type de notification
              </label>
              <div className="flex flex-wrap gap-2">
                {notificationTypes.map((nt) => (
                  <button
                    key={nt.value}
                    type="button"
                    onClick={() => setType(nt.value)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                      type === nt.value
                        ? nt.color + " ring-2 ring-offset-1 ring-gray-300"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {nt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Titre
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                placeholder="Ex: Nouveau cours disponible"
                required
                minLength={1}
              />
            </div>

            <div>
              <label
                htmlFor="message"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Message
              </label>
              <textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
                placeholder="Contenu de la notification..."
                required
                minLength={1}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white font-medium rounded-lg transition-colors"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  Envoi en cours...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Envoyer à tous les utilisateurs
                </>
              )}
            </button>
          </form>
        </div>

        {/* Aide */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Informations
          </h2>

          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <h3 className="text-sm font-medium text-blue-800 mb-1">
                Diffusion globale
              </h3>
              <p className="text-sm text-blue-600">
                Les notifications sont envoyées à tous les utilisateurs de la
                plateforme (étudiants, enseignants et administrateurs).
              </p>
            </div>

            <div className="p-4 bg-gray-50 rounded-lg">
              <h3 className="text-sm font-medium text-gray-800 mb-1">
                Types de notifications
              </h3>
              <ul className="text-sm text-gray-600 space-y-1.5 mt-2">
                {notificationTypes.map((nt) => (
                  <li key={nt.value} className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${nt.color.split(" ")[0]}`} />
                    <strong>{nt.label}</strong> — {
                      nt.value === "info" ? "Information générale" :
                      nt.value === "success" ? "Succès, félicitations" :
                      nt.value === "warning" ? "Avertissement important" :
                      "Annonce d'examen"
                    }
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 bg-amber-50 rounded-lg">
              <h3 className="text-sm font-medium text-amber-800 mb-1">
                Notification push
              </h3>
              <p className="text-sm text-amber-600">
                Les notifications sont stockées en base de données et visibles
                dans le tableau de bord de chaque utilisateur. L'envoi
                d'emails est disponible via le service de notification
                dédié.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}