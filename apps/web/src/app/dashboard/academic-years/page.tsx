"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type AcademicYear = {
  id: string; name: string; startsAt: string; endsAt: string;
  isCurrent: boolean; isClosed: boolean; _count?: { classes: number; enrollments: number };
};
const inputStyle = { width: "100%", height: 44, marginTop: 6, padding: "0 12px", border: "1px solid #d0d5dd", borderRadius: 9, background: "white", color: "#1d2939" };

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

export default function AcademicYearsPage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ name: "", startsAt: "", endsAt: "", isCurrent: false });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(API_URL + "/academic-years", { credentials: "include" });
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error("Impossible de charger les années scolaires.");
      setYears(await response.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [router]);

  async function createYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(API_URL + "/academic-years", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, startsAt: new Date(form.startsAt + "T00:00:00.000Z").toISOString(), endsAt: new Date(form.endsAt + "T00:00:00.000Z").toISOString() })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "La création de l'année scolaire a échoué.");
      setForm({ name: "", startsAt: "", endsAt: "", isCurrent: false });
      setShowForm(false);
      setSuccess("Année scolaire créée.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setSaving(false); }
  }

  const currentYear = years.find(year => year.isCurrent);
  const fieldLabel = { display: "block", color: "#344054", fontSize: 13, fontWeight: 700 as const };

  return (
    <main style={{ color: "#182b45" }}>
      <section style={{ padding: "26px clamp(18px, 4vw, 38px)", borderRadius: 22, color: "white", background: "linear-gradient(125deg,#28204a,#4c347a 66%,#7654a9)", boxShadow: "0 16px 34px #24164020" }}>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 2, opacity: .78 }}>PARAMÈTRES DE L’ÉTABLISSEMENT</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
          <div><h1 style={{ margin: "8px 0", fontSize: 30 }}>Années scolaires</h1><p style={{ margin: 0, opacity: .82 }}>Consultez les périodes, classes et inscriptions de chaque année.</p></div>
          <button type="button" onClick={() => setShowForm(value => !value)} style={{ border: 0, borderRadius: 10, padding: "12px 16px", background: "white", color: "#39275c", fontWeight: 800, cursor: "pointer" }}>{showForm ? "Fermer" : "+ Nouvelle année"}</button>
        </div>
      </section>

      {error && <div role="alert" style={{ marginTop: 18, padding: 13, borderRadius: 10, color: "#b42318", background: "#fef3f2", border: "1px solid #fecdca" }}>{error}</div>}
      {success && <div role="status" style={{ marginTop: 18, padding: 13, borderRadius: 10, color: "#067647", background: "#ecfdf3", border: "1px solid #abefc6" }}>{success}</div>}

      {showForm && <form onSubmit={createYear} style={{ marginTop: 20, padding: 22, border: "1px solid #e8e3f0", borderRadius: 16, background: "white", boxShadow: "0 8px 22px #2416400a" }}>
        <h2 style={{ margin: "0 0 16px", color: "#32234e", fontSize: 18 }}>Créer une année scolaire</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 16 }}>
          <label style={fieldLabel}>Libellé *<input required minLength={4} maxLength={20} placeholder="2026-2027" value={form.name} onChange={e => setForm(value => ({ ...value, name: e.target.value }))} style={inputStyle} /></label>
          <label style={fieldLabel}>Date de début *<input required type="date" value={form.startsAt} onChange={e => setForm(value => ({ ...value, startsAt: e.target.value }))} style={inputStyle} /></label>
          <label style={fieldLabel}>Date de fin *<input required type="date" min={form.startsAt || undefined} value={form.endsAt} onChange={e => setForm(value => ({ ...value, endsAt: e.target.value }))} style={inputStyle} /></label>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 9, marginTop: 15, color: "#344054", fontSize: 14 }}>
          <input type="checkbox" checked={form.isCurrent} onChange={e => setForm(value => ({ ...value, isCurrent: e.target.checked }))} />
          Définir comme année en cours (l’année précédente cessera d’être courante)
        </label>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}><button disabled={saving} style={{ border: 0, borderRadius: 9, padding: "11px 17px", background: "#533a83", color: "white", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "Création…" : "Créer l’année"}</button></div>
      </form>}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14, margin: "22px 0" }}>
        {[
          { label: "Années enregistrées", value: years.length, note: "Historique scolaire" },
          { label: "Année en cours", value: currentYear?.name || "Non définie", note: currentYear ? "Période active" : "À configurer" },
          { label: "Inscriptions en cours", value: currentYear?._count?.enrollments ?? 0, note: (currentYear?._count?.classes ?? 0) + " classe(s)" }
        ].map(card => <article key={card.label} style={{ padding: 18, border: "1px solid #ebe7f1", borderRadius: 15, background: "white" }}><div style={{ color: "#766d85", fontSize: 12, fontWeight: 700 }}>{card.label}</div><div style={{ marginTop: 8, color: "#31234c", fontSize: 24, fontWeight: 850 }}>{card.value}</div><div style={{ marginTop: 4, color: "#92909a", fontSize: 12 }}>{card.note}</div></article>)}
      </section>

      <section style={{ overflow: "hidden", border: "1px solid #ebe7f1", borderRadius: 16, background: "white" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "17px 20px", borderBottom: "1px solid #efedf2" }}><div><h2 style={{ margin: 0, color: "#32234e", fontSize: 17 }}>Historique des années</h2><p style={{ margin: "5px 0 0", color: "#7b7586", fontSize: 12 }}>Les inscriptions et classes restent rattachées à leur année.</p></div><button type="button" onClick={load} disabled={loading} style={{ padding: "8px 11px", border: "1px solid #ded8e8", borderRadius: 8, color: "#49356b", background: "white", cursor: "pointer" }}>Actualiser</button></div>
        {loading ? <p style={{ padding: 24, color: "#667085" }}>Chargement des années scolaires…</p> : years.length === 0 ? <div style={{ padding: 30, textAlign: "center", color: "#667085" }}>Aucune année scolaire enregistrée. Créez la première année pour démarrer les inscriptions et les classes.</div> :
          <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}><thead><tr style={{ background: "#faf9fc", textAlign: "left", color: "#70677d", fontSize: 11, letterSpacing: .5 }}><th style={{ padding: 13 }}>ANNÉE</th><th style={{ padding: 13 }}>PÉRIODE</th><th style={{ padding: 13 }}>CLASSES</th><th style={{ padding: 13 }}>INSCRIPTIONS</th><th style={{ padding: 13 }}>ÉTAT</th></tr></thead><tbody>{years.map(year => <tr key={year.id} style={{ borderTop: "1px solid #f0edf4" }}><td style={{ padding: 14, color: "#32234e", fontWeight: 800 }}>{year.name}</td><td style={{ padding: 14, color: "#5e5868" }}>{dateLabel(year.startsAt)} – {dateLabel(year.endsAt)}</td><td style={{ padding: 14 }}>{year._count?.classes ?? 0}</td><td style={{ padding: 14 }}>{year._count?.enrollments ?? 0}</td><td style={{ padding: 14 }}><span style={{ display: "inline-flex", padding: "5px 9px", borderRadius: 999, fontSize: 11, fontWeight: 800, color: year.isClosed ? "#667085" : year.isCurrent ? "#067647" : "#6941c6", background: year.isClosed ? "#f2f4f7" : year.isCurrent ? "#ecfdf3" : "#f4f0ff" }}>{year.isClosed ? "Clôturée" : year.isCurrent ? "En cours" : "Ouverte"}</span></td></tr>)}</tbody></table></div>}
      </section>
    </main>
  );
}
