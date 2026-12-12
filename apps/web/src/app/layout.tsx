import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fodé FADERA | Gestion scolaire",
  description: "Plateforme de gestion scolaire du Collège privé Fodé FADERA de Sédhiou."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
