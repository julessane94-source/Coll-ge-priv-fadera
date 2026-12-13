"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

type User = { firstName: string; lastName: string; email: string; role: string };

const modules = [
  ["Élèves & inscriptions", "Dossiers, responsables et historique annuel"],
  ["Vie scolaire", "Présences, retards et suivi disciplinaire"],
  ["Pédagogie", "Évaluations, notes et bulletins"],
  ["Finances", "Frais, encaissements et reçus"],
  ["Personnel", "Enseignants, matières et affectations"],
  ["Communication", "Annonces et notifications aux familles"]
];

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/auth/me`, { credentials: "include" })
      .then(async response => {
        if (response.status === 401) {
          router.replace("/login");
          return null;
        }
        if (!response.ok) throw new Error("Le service est temporairement indisponible.");
        return response.json();
      })
      .then(data => { if (data?.user) setUser(data.user); })
      .catch(() => setSessionError("Impossible de vérifier votre session pour le moment. Réessayez sans vous déconnecter."))
      .finally(() => setLoading(false));
  }, [router]);

  async function logout() {
    await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" });
    router.replace("/login");
  }

  if (loading) {
    return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#667085" }}>Vérification de votre session...</main>;
  }

  if (!user) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#f4f7fb" }}>
        <section style={{ maxWidth: 440, width: "100%", background: "white", border: "1px solid #e4eaf1", borderRadius: 14, padding: 24, color: "#12345b" }}>
          <h1 style={{ fontSize: 22, marginTop: 0 }}>Connexion momentanément indisponible</h1>
          <p role="alert" style={{ color: "#667085", lineHeight: 1.6 }}>{sessionError || "Votre session n'a pas pu être vérifiée."}</p>
          <button onClick={() => window.location.reload()} style={{ border: 0, background: "#12345b", color: "white", borderRadius: 8, padding: "11px 16px", cursor: "pointer", marginRight: 10 }}>Réessayer</button>
          <a href="/login" style={{ color: "#1d5fa7", fontWeight: 600 }}>Retour à la connexion</a>
        </section>
      </main>
    );
  }

  return (
    <main style={{ minHeight: "100vh" }}>
      <header style={{ background: "#12345b", color: "white", padding: "20px max(22px, calc((100vw - 1180px) / 2))" }}>
        <div style={{ maxWidth: 1180, margin: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: 2, opacity: .8 }}>COLLÈGE PRIVÉ</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>FODÉ FADERA</div>
            <div style={{ fontSize: 13, opacity: .8 }}>Sédhiou · Sénégal</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ fontSize: 13, textAlign: "right" }}>{user.firstName} {user.lastName}<br /><span style={{ opacity: .75 }}>{user.role}</span></div>
            <button onClick={logout} style={{ border: "1px solid #ffffff66", background: "transparent", color: "white", borderRadius: 8, padding: "9px 12px", cursor: "pointer" }}>Déconnexion</button>
          </div>
        </div>
      </header>
      <div style={{ maxWidth: 1180, margin: "34px auto", padding: "0 22px" }}>
        <div style={{ color: "#1d5fa7", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: 1 }}>Tableau de bord</div>
        <h1 style={{ color: "#12345b", fontSize: 29, margin: "8px 0" }}>Bienvenue, {user.firstName}</h1>
        <p style={{ color: "#667085", margin: "0 0 28px" }}>Votre session est authentifiée. Les indicateurs apparaîtront après la configuration des données scolaires.</p>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14, marginBottom: 30 }}>
          {["Élèves inscrits", "Enseignants", "Classes", "Présences du jour"].map(label => <article key={label} style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 20 }}>
            <div style={{ color: "#667085", fontSize: 13 }}>{label}</div>
            <div style={{ color: "#12345b", fontSize: 29, fontWeight: 700, margin: "10px 0 4px" }}>—</div>
            <div style={{ color: "#98a2b3", fontSize: 12 }}>En attente des données</div>
          </article>)}
        </section>
        <h2 style={{ color: "#12345b", fontSize: 20 }}>Modules de l'établissement</h2>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}>
          {modules.map(([title, description], index) => {
            const content = <>
              <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700 }}>0{index + 1}</div>
              <h3 style={{ margin: "8px 0", color: "#12345b", fontSize: 17 }}>{title}</h3>
              <p style={{ color: "#667085", fontSize: 14, lineHeight: 1.5, margin: 0 }}>{description}</p>
              {index === 0 && <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, marginTop: 14 }}>Ouvrir la gestion des élèves →</div>}
            </>;
            const style = { background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 20, display: "block" as const };
            return index === 0
              ? <a key={title} href="/dashboard/students" style={style}>{content}</a>
              : <article key={title} style={style}>{content}</article>;
          })}
        </section>
        <section style={{ marginTop: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 14 }}>
          <a href="/dashboard/classes" style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 20, display: "block" }}>
            <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700 }}>ORGANISATION</div>
            <h3 style={{ margin: "8px 0", color: "#12345b", fontSize: 17 }}>Classes et années scolaires</h3>
            <p style={{ color: "#667085", fontSize: 14, lineHeight: 1.5, margin: 0 }}>Créer les années académiques, définir l'année en cours et organiser les classes par niveau et série.</p>
            <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, marginTop: 14 }}>Ouvrir la gestion des classes →</div>
          </a>
          <a href="/dashboard/guardians" style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 20, display: "block" }}>
            <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700 }}>FAMILLES</div>
            <h3 style={{ margin: "8px 0", color: "#12345b", fontSize: 17 }}>Parents et responsables légaux</h3>
            <p style={{ color: "#667085", fontSize: 14, lineHeight: 1.5, margin: 0 }}>Enregistrer les contacts des familles et les associer aux dossiers de leurs enfants.</p>
            <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, marginTop: 14 }}>Ouvrir les responsables →</div>
          </a>

          <a href="/dashboard/teachers" style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 20, display: "block" }}>
            <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700 }}>PERSONNEL</div>
            <h3 style={{ margin: "8px 0", color: "#12345b", fontSize: 17 }}>Enseignants et personnel</h3>
            <p style={{ color: "#667085", fontSize: 14, lineHeight: 1.5, margin: 0 }}>Créer et consulter les dossiers administratifs des enseignants, sans créer automatiquement de compte de connexion.</p>
            <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, marginTop: 14 }}>Ouvrir le personnel →</div>
          </a>
        </section>
      </div>
    </main>
  );
}
