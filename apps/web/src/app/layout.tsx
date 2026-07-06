import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EphraMed Academy - Plateforme Médicale Éducative",
  description:
    "Plateforme d'apprentissage médicale francophone avec cours, QCM et assistant IA."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}