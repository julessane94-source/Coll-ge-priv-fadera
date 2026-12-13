"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupEmail, setSetupEmail] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSetup, setShowSetup] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>, setup = false) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/${setup ? "setup-principal" : "login"}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(setup
          ? { email: setupEmail.trim(), password: setupPassword }
          : { email: email.trim(), password })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = Array.isArray(result.message) ? result.message.join(" ") : result.message;
        setError(message || (response.status === 429
          ? "Trop de tentatives. Patientez avant de réessayer."
          : setup
            ? "Initialisation impossible. Vérifiez les identifiants d'initialisation configurés sur le serveur."
            : "Adresse e-mail ou mot de passe incorrect."));
        return;
      }
      router.replace("/dashboard");
    } catch {
      setError("Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = { width: "100%", height: 46, padding: "0 12px", border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 15, color: "#1d2939", background: "white" as const };

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "#f3f6fa" }}>
      <section style={{ width: "100%", maxWidth: 430, background: "white", border: "1px solid #e2e8f0", borderRadius: 16, padding: 30, boxShadow: "0 16px 45px #12345b12" }}>
        <div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, letterSpacing: 2 }}>COLLÈGE PRIVÉ · SÉDHIOU</div>
        <h1 style={{ color: "#12345b", fontSize: 26, margin: "8px 0 4px" }}>FODÉ FADERA</h1>
        <p style={{ color: "#667085", margin: "0 0 26px", fontSize: 14 }}>Connectez-vous à votre espace de gestion scolaire.</p>

        <form onSubmit={event => submit(event)}>
          <label htmlFor="login-email" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 7 }}>Adresse e-mail</label>
          <input id="login-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} style={inputStyle} />
          <label htmlFor="login-password" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 7 }}>Mot de passe</label>
          <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} style={inputStyle} />
          <button type="submit" disabled={loading} style={{ width: "100%", height: 47, background: "#12345b", color: "white", border: 0, borderRadius: 8, fontWeight: 700, cursor: loading ? "wait" : "pointer" }}>
            {loading ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <div style={{ borderTop: "1px solid #eaecf0", marginTop: 22, paddingTop: 17 }}>
          <button type="button" aria-expanded={showSetup} onClick={() => { setShowSetup(value => !value); setError(""); }} style={{ width: "100%", background: "white", color: "#1d5fa7", border: "1px solid #b8cce2", borderRadius: 8, padding: 11, fontWeight: 700, cursor: "pointer" }}>
            {showSetup ? "Masquer le formulaire Directeur" : "Créer le premier compte Directeur"}
          </button>
          {showSetup && (
            <form onSubmit={event => submit(event, true)} style={{ marginTop: 16, padding: 15, background: "#f7f9fc", border: "1px solid #d8e2ee", borderRadius: 10 }}>
              <h2 style={{ color: "#12345b", fontSize: 17, margin: "0 0 8px" }}>Initialisation du compte Directeur</h2>
              <p style={{ color: "#667085", fontSize: 12, lineHeight: 1.5, margin: "0 0 14px" }}>Saisissez les identifiants d'initialisation fournis et configurés de manière sécurisée sur le serveur. Cette opération n'est possible que pour le tout premier compte.</p>
              <label htmlFor="setup-email" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 7 }}>Adresse e-mail d'initialisation</label>
              <input id="setup-email" type="email" autoComplete="off" required value={setupEmail} onChange={event => setSetupEmail(event.target.value)} style={inputStyle} />
              <label htmlFor="setup-password" style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 7 }}>Mot de passe d'initialisation</label>
              <input id="setup-password" type="password" autoComplete="new-password" minLength={14} required value={setupPassword} onChange={event => setSetupPassword(event.target.value)} style={inputStyle} />
              <button type="submit" disabled={loading || !setupEmail.trim() || setupPassword.length < 14} style={{ width: "100%", minHeight: 47, background: loading ? "#7897b8" : "#16704a", color: "white", border: 0, borderRadius: 8, fontWeight: 700, cursor: loading ? "wait" : "pointer" }}>
                {loading ? "Initialisation..." : "Initialiser le compte Directeur"}
              </button>
            </form>
          )}
        </div>
        {error && <p role="alert" style={{ color: "#b42318", background: "#fef3f2", borderRadius: 8, padding: 11, fontSize: 13, marginTop: 16 }}>{error}</p>}
        <p style={{ margin: "18px 0 0", color: "#98a2b3", fontSize: 11, lineHeight: 1.5 }}>Accès réservé aux utilisateurs autorisés par l'établissement. L'initialisation est limitée au tout premier compte.</p>
      </section>
    </main>
  );
}
