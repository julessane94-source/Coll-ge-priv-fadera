"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Student = { id: string; matricule: string; firstName: string; lastName: string };
type Guardian = { id: string; firstName: string; lastName: string; phone: string; email?: string | null; address?: string | null; students: Array<{ relation: string; isPrimary: boolean; student: Student }> };

const inputStyle = { display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939", background: "white" };

export default function GuardiansPage() {
  const router = useRouter();
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "", email: "", address: "", studentId: "", relation: "Père", isPrimary: true });

  async function load() {
    setLoading(true); setError("");
    try {
      const [guardianResponse, studentResponse] = await Promise.all([
        fetch(`${API_URL}/guardians?q=${encodeURIComponent(query)}`, { credentials: "include" }),
        fetch(`${API_URL}/students`, { credentials: "include" })
      ]);
      if (guardianResponse.status === 401 || studentResponse.status === 401) { router.replace("/login"); return; }
      if (!guardianResponse.ok || !studentResponse.ok) throw new Error("Impossible de charger les responsables et les élèves.");
      const [guardianData, studentData] = await Promise.all([guardianResponse.json(), studentResponse.json()]);
      setGuardians(guardianData); setStudents(studentData);
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [query]);

  async function createGuardian(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(`${API_URL}/guardians`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email || undefined, address: form.address || undefined })
      });
      if (response.status === 401) { router.replace("/login"); return; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "La création du responsable a échoué.");
      setSuccess("Responsable légal enregistré et associé à l'élève.");
      setForm({ firstName: "", lastName: "", phone: "", email: "", address: "", studentId: "", relation: "Père", isPrimary: true });
      setShowForm(false); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setSaving(false); }
  }

  return (
    <main style={{ minHeight: "100vh" }}>
      <header style={{ background: "#12345b", color: "white", padding: "18px 22px" }}>
        <div style={{ maxWidth: 1180, margin: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div><div style={{ fontSize: 11, letterSpacing: 2, opacity: .8 }}>COLLÈGE PRIVÉ</div><strong style={{ fontSize: 21 }}>FODÉ FADERA</strong><div style={{ fontSize: 12, opacity: .8 }}>Sédhiou · Sénégal</div></div>
          <Link href="/dashboard" style={{ color: "white", border: "1px solid #ffffff66", borderRadius: 8, padding: "9px 12px", fontSize: 13 }}>← Tableau de bord</Link>
        </div>
      </header>
      <div style={{ maxWidth: 1180, margin: "30px auto", padding: "0 22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          <div><div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>FAMILLES</div><h1 style={{ color: "#12345b", margin: "6px 0" }}>Parents et responsables légaux</h1><p style={{ color: "#667085", margin: 0, fontSize: 14 }}>Associer chaque responsable à un ou plusieurs élèves.</p></div>
          <button onClick={() => setShowForm(!showForm)} disabled={students.length === 0} style={{ border: 0, borderRadius: 8, padding: "11px 16px", background: "#12345b", color: "white", fontWeight: 700, cursor: "pointer" }}>+ Nouveau responsable</button>
        </div>
        {error && <div role="alert" style={{ marginTop: 18, background: "#fef3f2", color: "#b42318", border: "1px solid #fecdca", padding: 12, borderRadius: 8 }}>{error}</div>}
        {success && <div role="status" style={{ marginTop: 18, background: "#ecfdf3", color: "#027a48", border: "1px solid #abefc6", padding: 12, borderRadius: 8 }}>{success}</div>}
        {showForm && <form onSubmit={createGuardian} style={{ marginTop: 20, padding: 20, background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <h2 style={{ color: "#12345b", fontSize: 18, margin: "0 0 15px" }}>Enregistrer un responsable légal</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Prénom *<input required value={form.firstName} onChange={e => setForm(v => ({ ...v, firstName: e.target.value }))} style={inputStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Nom *<input required value={form.lastName} onChange={e => setForm(v => ({ ...v, lastName: e.target.value }))} style={inputStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Téléphone *<input required type="tel" value={form.phone} onChange={e => setForm(v => ({ ...v, phone: e.target.value }))} style={inputStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Adresse e-mail<input type="email" value={form.email} onChange={e => setForm(v => ({ ...v, email: e.target.value }))} style={inputStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Adresse<input value={form.address} onChange={e => setForm(v => ({ ...v, address: e.target.value }))} style={inputStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Élève associé *<select required value={form.studentId} onChange={e => setForm(v => ({ ...v, studentId: e.target.value }))} style={inputStyle}><option value="">Choisir un élève</option>{students.map(s => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} · {s.matricule}</option>)}</select></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Lien avec l'élève<select value={form.relation} onChange={e => setForm(v => ({ ...v, relation: e.target.value }))} style={inputStyle}><option>Père</option><option>Mère</option><option>Tuteur</option><option>Tutrice</option><option>Autre</option></select></label>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#344054", fontSize: 13, marginTop: 14 }}><input type="checkbox" checked={form.isPrimary} onChange={e => setForm(v => ({ ...v, isPrimary: e.target.checked }))} /> Responsable principal pour cet élève</label>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 15 }}><button disabled={saving} style={{ background: "#1d5fa7", color: "white", border: 0, borderRadius: 8, padding: "11px 18px", fontWeight: 700 }}>{saving ? "Enregistrement..." : "Enregistrer le responsable"}</button></div>
        </form>}
        <section style={{ display: "flex", gap: 10, margin: "22px 0 14px" }}><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher un responsable, téléphone ou e-mail..." style={{ width: "100%", height: 44, border: "1px solid #d0d5dd", borderRadius: 8, padding: "0 12px", background: "white", color: "#1d2939" }} /></section>
        <div style={{ color: "#667085", fontSize: 13, marginBottom: 10 }}>{guardians.length} responsable(s) affiché(s)</div>
        <div style={{ overflowX: "auto", background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
            <thead><tr style={{ background: "#f8fafc", textAlign: "left", color: "#475467", fontSize: 12 }}><th style={{ padding: 13 }}>RESPONSABLE</th><th style={{ padding: 13 }}>TÉLÉPHONE</th><th style={{ padding: 13 }}>E-MAIL</th><th style={{ padding: 13 }}>ÉLÈVES ASSOCIÉS</th></tr></thead>
            <tbody>{loading ? <tr><td colSpan={4} style={{ padding: 24, textAlign: "center", color: "#667085" }}>Chargement...</td></tr> : guardians.length === 0 ? <tr><td colSpan={4} style={{ padding: 28, textAlign: "center", color: "#667085" }}>Aucun responsable enregistré.</td></tr> : guardians.map(g => <tr key={g.id} style={{ borderTop: "1px solid #eef2f6", color: "#344054", fontSize: 14 }}><td style={{ padding: 13, fontWeight: 700, color: "#12345b" }}>{g.lastName.toUpperCase()} {g.firstName}</td><td style={{ padding: 13 }}>{g.phone}</td><td style={{ padding: 13 }}>{g.email || "—"}</td><td style={{ padding: 13 }}>{g.students.map(link => <div key={link.student.id}>{link.student.lastName} {link.student.firstName} · {link.relation}{link.isPrimary ? " (principal)" : ""}</div>)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
