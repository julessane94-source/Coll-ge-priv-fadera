"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Teacher = { id: string; firstName: string; lastName: string; email?: string | null; phone: string; employeeNumber?: string | null; specialty?: string | null; hiredAt?: string | null; status: string };
const field = { display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939", background: "white" };

export default function TeachersPage() {
  const router = useRouter();
  const [items, setItems] = useState<Teacher[]>([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", employeeNumber: "", specialty: "", hiredAt: "" });
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch(`${API_URL}/teachers?q=${encodeURIComponent(query)}`, { credentials: "include" });
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error("Impossible de charger le personnel.");
      setItems(await response.json());
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [query]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(`${API_URL}/teachers`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email || undefined, employeeNumber: form.employeeNumber || undefined, specialty: form.specialty || undefined, hiredAt: form.hiredAt || undefined })
      });
      if (response.status === 401) { router.replace("/login"); return; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "L'enregistrement a échoué.");
      setSuccess("Dossier enseignant enregistré. Aucun compte de connexion n'a été créé.");
      setForm({ firstName: "", lastName: "", email: "", phone: "", employeeNumber: "", specialty: "", hiredAt: "" });
      setShowForm(false); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setSaving(false); }
  }

  return <main style={{ minHeight: "100vh" }}>
    <header style={{ background: "#12345b", color: "white", padding: "18px 22px" }}>
      <div style={{ maxWidth: 1180, margin: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div><div style={{ fontSize: 11, letterSpacing: 2, opacity: .8 }}>COLLÈGE PRIVÉ</div><strong style={{ fontSize: 21 }}>FODÉ FADERA</strong><div style={{ fontSize: 12, opacity: .8 }}>Sédhiou · Sénégal</div></div>
        <Link href="/dashboard" style={{ color: "white", border: "1px solid #ffffff66", borderRadius: 8, padding: "9px 12px", fontSize: 13 }}>← Tableau de bord</Link>
      </div>
    </header>
    <div style={{ maxWidth: 1180, margin: "30px auto", padding: "0 22px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
        <div><div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>RESSOURCES HUMAINES</div><h1 style={{ color: "#12345b", margin: "6px 0" }}>Enseignants et personnel</h1><p style={{ color: "#667085", margin: 0, fontSize: 14 }}>Dossiers administratifs et coordonnées du personnel enseignant.</p></div>
        <button onClick={() => setShowForm(!showForm)} style={{ border: 0, borderRadius: 8, padding: "11px 16px", background: "#12345b", color: "white", fontWeight: 700, cursor: "pointer" }}>+ Nouvel enseignant</button>
      </div>
      <p style={{ color: "#667085", fontSize: 12, marginTop: 12 }}>La création d'un dossier ne crée pas de compte utilisateur. Les accès seront attribués ultérieurement par une procédure sécurisée.</p>
      {error && <div role="alert" style={{ marginTop: 16, background: "#fef3f2", color: "#b42318", border: "1px solid #fecdca", padding: 12, borderRadius: 8 }}>{error}</div>}
      {success && <div role="status" style={{ marginTop: 16, background: "#ecfdf3", color: "#027a48", border: "1px solid #abefc6", padding: 12, borderRadius: 8 }}>{success}</div>}
      {showForm && <form onSubmit={create} style={{ marginTop: 20, padding: 20, background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
        <h2 style={{ color: "#12345b", fontSize: 18, margin: "0 0 15px" }}>Nouveau dossier enseignant</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Prénom *<input required value={form.firstName} onChange={e => setForm(v => ({ ...v, firstName: e.target.value }))} style={field} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Nom *<input required value={form.lastName} onChange={e => setForm(v => ({ ...v, lastName: e.target.value }))} style={field} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Téléphone *<input required type="tel" value={form.phone} onChange={e => setForm(v => ({ ...v, phone: e.target.value }))} style={field} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>E-mail<input type="email" value={form.email} onChange={e => setForm(v => ({ ...v, email: e.target.value }))} style={field} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Matricule personnel<input value={form.employeeNumber} onChange={e => setForm(v => ({ ...v, employeeNumber: e.target.value }))} style={field} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Spécialité / discipline<input value={form.specialty} onChange={e => setForm(v => ({ ...v, specialty: e.target.value }))} style={field} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Date de recrutement<input type="date" value={form.hiredAt} onChange={e => setForm(v => ({ ...v, hiredAt: e.target.value }))} style={field} /></label>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 15 }}><button disabled={saving} style={{ background: "#1d5fa7", color: "white", border: 0, borderRadius: 8, padding: "11px 18px", fontWeight: 700 }}>{saving ? "Enregistrement..." : "Enregistrer"}</button></div>
      </form>}
      <div style={{ margin: "22px 0 14px" }}><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher par nom, téléphone, e-mail ou matricule..." style={{ width: "100%", height: 44, border: "1px solid #d0d5dd", borderRadius: 8, padding: "0 12px", background: "white", color: "#1d2939" }} /></div>
      <div style={{ color: "#667085", fontSize: 13, marginBottom: 10 }}>{items.length} dossier(s)</div>
      <div style={{ overflowX: "auto", background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
          <thead><tr style={{ background: "#f8fafc", textAlign: "left", color: "#475467", fontSize: 12 }}><th style={{ padding: 13 }}>ENSEIGNANT</th><th style={{ padding: 13 }}>MATRICULE</th><th style={{ padding: 13 }}>DISCIPLINE</th><th style={{ padding: 13 }}>TÉLÉPHONE</th><th style={{ padding: 13 }}>STATUT</th></tr></thead>
          <tbody>{loading ? <tr><td colSpan={5} style={{ padding: 24, textAlign: "center", color: "#667085" }}>Chargement...</td></tr> : items.length === 0 ? <tr><td colSpan={5} style={{ padding: 28, textAlign: "center", color: "#667085" }}>Aucun dossier enregistré.</td></tr> : items.map(t => <tr key={t.id} style={{ borderTop: "1px solid #eef2f6", color: "#344054", fontSize: 14 }}><td style={{ padding: 13, fontWeight: 700, color: "#12345b" }}>{t.lastName.toUpperCase()} {t.firstName}<div style={{ color: "#667085", fontWeight: 400, fontSize: 12 }}>{t.email || "—"}</div></td><td style={{ padding: 13 }}>{t.employeeNumber || "—"}</td><td style={{ padding: 13 }}>{t.specialty || "—"}</td><td style={{ padding: 13 }}>{t.phone}</td><td style={{ padding: 13 }}>{t.status === "ACTIVE" ? "Actif" : "Inactif"}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  </main>;
}
