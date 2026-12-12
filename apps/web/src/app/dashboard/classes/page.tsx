"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type AcademicYear = { id: string; name: string; startsAt: string; endsAt: string; isCurrent: boolean; isClosed: boolean; _count?: { classes: number; enrollments: number } };
type SchoolClass = { id: string; name: string; level: string; series?: string | null; academicYearId: string; academicYear: AcademicYear; _count?: { enrollments: number } };

const fieldStyle = { display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939", background: "white" };

export default function ClassesPage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedYear, setSelectedYear] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showClassForm, setShowClassForm] = useState(false);
  const [showYearForm, setShowYearForm] = useState(false);
  const [classForm, setClassForm] = useState({ name: "", level: "", series: "", academicYearId: "" });
  const [yearForm, setYearForm] = useState({ name: "", startsAt: "", endsAt: "", isCurrent: false });

  async function load() {
    setLoading(true); setError("");
    try {
      const [yearResponse, classResponse] = await Promise.all([
        fetch(`${API_URL}/academic-years`, { credentials: "include" }),
        fetch(`${API_URL}/classes${selectedYear ? `?academicYearId=${encodeURIComponent(selectedYear)}` : ""}`, { credentials: "include" })
      ]);
      if (yearResponse.status === 401 || classResponse.status === 401) { router.replace("/login"); return; }
      if (!yearResponse.ok || !classResponse.ok) throw new Error("Impossible de charger les classes et les années scolaires.");
      const [yearData, classData] = await Promise.all([yearResponse.json(), classResponse.json()]);
      setYears(yearData); setClasses(classData);
      if (!selectedYear) {
        const current = yearData.find((year: AcademicYear) => year.isCurrent);
        if (current) setSelectedYear(current.id);
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [selectedYear]);

  async function submit(endpoint: string, payload: unknown, successMessage: string) {
    setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload)
      });
      if (response.status === 401) { router.replace("/login"); return false; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "L'enregistrement a échoué.");
      setSuccess(successMessage);
      await load();
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); return false; }
    finally { setSaving(false); }
  }

  async function createYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await submit("academic-years", yearForm, "Année scolaire créée.");
    if (ok) { setYearForm({ name: "", startsAt: "", endsAt: "", isCurrent: false }); setShowYearForm(false); }
  }

  async function createClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await submit("classes", { ...classForm, academicYearId: classForm.academicYearId || selectedYear }, "Classe créée.");
    if (ok) { setClassForm({ name: "", level: "", series: "", academicYearId: "" }); setShowClassForm(false); }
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
          <div><div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>ORGANISATION SCOLAIRE</div><h1 style={{ color: "#12345b", margin: "6px 0" }}>Classes et années scolaires</h1><p style={{ color: "#667085", margin: 0, fontSize: 14 }}>Configurez les années académiques et les classes de l'établissement.</p></div>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            <button onClick={() => { setShowYearForm(!showYearForm); setShowClassForm(false); }} style={{ border: "1px solid #12345b", borderRadius: 8, padding: "10px 13px", background: "white", color: "#12345b", fontWeight: 700, cursor: "pointer" }}>+ Année scolaire</button>
            <button onClick={() => { setShowClassForm(!showClassForm); setShowYearForm(false); }} disabled={years.length === 0} style={{ border: 0, borderRadius: 8, padding: "10px 13px", background: "#12345b", color: "white", fontWeight: 700, cursor: "pointer", opacity: years.length === 0 ? .5 : 1 }}>+ Nouvelle classe</button>
          </div>
        </div>
        {error && <div role="alert" style={{ marginTop: 18, background: "#fef3f2", color: "#b42318", border: "1px solid #fecdca", padding: 12, borderRadius: 8, fontSize: 14 }}>{error}</div>}
        {success && <div role="status" style={{ marginTop: 18, background: "#ecfdf3", color: "#027a48", border: "1px solid #abefc6", padding: 12, borderRadius: 8, fontSize: 14 }}>{success}</div>}
        {showYearForm && <form onSubmit={createYear} style={{ marginTop: 20, padding: 20, background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <h2 style={{ color: "#12345b", fontSize: 18, margin: "0 0 15px" }}>Créer une année scolaire</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Libellé (ex. 2026-2027)<input required value={yearForm.name} onChange={e => setYearForm(v => ({ ...v, name: e.target.value }))} style={fieldStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Date de début<input required type="date" value={yearForm.startsAt} onChange={e => setYearForm(v => ({ ...v, startsAt: e.target.value }))} style={fieldStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Date de fin<input required type="date" value={yearForm.endsAt} onChange={e => setYearForm(v => ({ ...v, endsAt: e.target.value }))} style={fieldStyle} /></label>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, color: "#344054", fontSize: 13, marginTop: 14 }}><input type="checkbox" checked={yearForm.isCurrent} onChange={e => setYearForm(v => ({ ...v, isCurrent: e.target.checked }))} /> Définir comme année scolaire en cours</label>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 15 }}><button disabled={saving} style={{ background: "#1d5fa7", color: "white", border: 0, borderRadius: 8, padding: "11px 18px", fontWeight: 700 }}>{saving ? "Enregistrement..." : "Créer l'année"}</button></div>
        </form>}
        {showClassForm && <form onSubmit={createClass} style={{ marginTop: 20, padding: 20, background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <h2 style={{ color: "#12345b", fontSize: 18, margin: "0 0 15px" }}>Créer une classe</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Nom de la classe<input required placeholder="Ex. 6e A" value={classForm.name} onChange={e => setClassForm(v => ({ ...v, name: e.target.value }))} style={fieldStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Niveau<input required placeholder="Ex. 6e, 3e, Seconde" value={classForm.level} onChange={e => setClassForm(v => ({ ...v, level: e.target.value }))} style={fieldStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Série (facultatif)<input placeholder="Ex. S, L" value={classForm.series} onChange={e => setClassForm(v => ({ ...v, series: e.target.value }))} style={fieldStyle} /></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Année scolaire<select required value={classForm.academicYearId || selectedYear} onChange={e => setClassForm(v => ({ ...v, academicYearId: e.target.value }))} style={fieldStyle}><option value="">Choisir une année</option>{years.filter(y => !y.isClosed).map(y => <option key={y.id} value={y.id}>{y.name}{y.isCurrent ? " · En cours" : ""}</option>)}</select></label>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 15 }}><button disabled={saving} style={{ background: "#1d5fa7", color: "white", border: 0, borderRadius: 8, padding: "11px 18px", fontWeight: 700 }}>{saving ? "Enregistrement..." : "Créer la classe"}</button></div>
        </form>}
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, margin: "24px 0" }}>
          <article style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 10, padding: 16 }}><div style={{ color: "#667085", fontSize: 13 }}>Années scolaires</div><strong style={{ display: "block", color: "#12345b", fontSize: 26, marginTop: 5 }}>{years.length}</strong></article>
          <article style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 10, padding: 16 }}><div style={{ color: "#667085", fontSize: 13 }}>Classes affichées</div><strong style={{ display: "block", color: "#12345b", fontSize: 26, marginTop: 5 }}>{classes.length}</strong></article>
          <article style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 10, padding: 16 }}><div style={{ color: "#667085", fontSize: 13 }}>Année active</div><strong style={{ display: "block", color: "#12345b", fontSize: 18, marginTop: 9 }}>{years.find(y => y.isCurrent)?.name ?? "Non définie"}</strong></article>
        </section>
        <section style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Filtrer par année<select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} style={{ ...fieldStyle, width: 240, marginTop: 4 }}><option value="">Toutes les années</option>{years.map(y => <option key={y.id} value={y.id}>{y.name}{y.isClosed ? " · Clôturée" : y.isCurrent ? " · En cours" : ""}</option>)}</select></label>
        </section>
        <div style={{ overflowX: "auto", background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
            <thead><tr style={{ background: "#f8fafc", textAlign: "left", color: "#475467", fontSize: 12 }}><th style={{ padding: 13 }}>CLASSE</th><th style={{ padding: 13 }}>NIVEAU</th><th style={{ padding: 13 }}>SÉRIE</th><th style={{ padding: 13 }}>ANNÉE SCOLAIRE</th><th style={{ padding: 13 }}>EFFECTIF INSCRIT</th></tr></thead>
            <tbody>{loading ? <tr><td colSpan={5} style={{ padding: 24, textAlign: "center", color: "#667085" }}>Chargement...</td></tr> : classes.length === 0 ? <tr><td colSpan={5} style={{ padding: 28, textAlign: "center", color: "#667085" }}>Aucune classe pour cette sélection. Créez d'abord une année scolaire, puis ses classes.</td></tr> : classes.map(c => <tr key={c.id} style={{ borderTop: "1px solid #eef2f6", color: "#344054", fontSize: 14 }}><td style={{ padding: 13, fontWeight: 700, color: "#12345b" }}>{c.name}</td><td style={{ padding: 13 }}>{c.level}</td><td style={{ padding: 13 }}>{c.series || "—"}</td><td style={{ padding: 13 }}>{c.academicYear?.name ?? "—"}</td><td style={{ padding: 13 }}>{c._count?.enrollments ?? 0}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
