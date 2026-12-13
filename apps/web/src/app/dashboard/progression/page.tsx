"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Year = { id: string; name: string; isCurrent: boolean; isClosed: boolean };
type SchoolClass = { id: string; name: string; level: string; academicYearId: string; academicYear: Year };
type Student = { id: string; matricule: string; firstName: string; lastName: string };

const selectStyle = { width: "100%", height: 44, border: "1px solid #cbd5e1", borderRadius: 8, padding: "0 10px", background: "white", color: "#1d2939" };

export default function ProgressionPage() {
  const router = useRouter();
  const [years, setYears] = useState<Year[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sourceClassId, setSourceClassId] = useState("");
  const [targetYearId, setTargetYearId] = useState("");
  const [promotedClassId, setPromotedClassId] = useState("");
  const [repeatedClassId, setRepeatedClassId] = useState("");
  const [students, setStudents] = useState<Student[]>([]);
  const [promoted, setPromoted] = useState<string[]>([]);
  const [repeated, setRepeated] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadBase() {
    try {
      const [yr, cl] = await Promise.all([
        fetch(API_URL + "/academic-years", { credentials: "include" }),
        fetch(API_URL + "/classes", { credentials: "include" })
      ]);
      if (yr.status === 401 || cl.status === 401) { router.replace("/login"); return; }
      if (!yr.ok || !cl.ok) throw new Error("Impossible de charger les années et les classes.");
      const [y, c] = await Promise.all([yr.json(), cl.json()]);
      setYears(y); setClasses(c);
      const current = y.find((v: Year) => v.isCurrent);
      if (current) setTargetYearId((prev: string) => prev || "");
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
  }

  useEffect(() => { loadBase(); }, []);

  useEffect(() => {
    if (!sourceClassId) { setStudents([]); setPromoted([]); setRepeated([]); return; }
    let cancelled = false;
    setLoading(true); setError(""); setSuccess("");
    fetch(API_URL + "/students?classId=" + encodeURIComponent(sourceClassId), { credentials: "include" })
      .then(async response => {
        if (response.status === 401) { router.replace("/login"); throw new Error("Session expirée."); }
        if (!response.ok) throw new Error("Impossible de charger les élèves de cette classe.");
        return response.json();
      })
      .then(data => { if (!cancelled) { setStudents(data); setPromoted([]); setRepeated([]); } })
      .catch(e => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [sourceClassId]);

  const sourceClasses = useMemo(() => classes.filter(c => c.academicYearId !== targetYearId), [classes, targetYearId]);
  const targetClasses = useMemo(() => classes.filter(c => c.academicYearId === targetYearId), [classes, targetYearId]);

  function toggle(id: string, group: "promoted" | "repeated") {
    if (group === "promoted") {
      setPromoted(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]);
      setRepeated(v => v.filter(x => x !== id));
    } else {
      setRepeated(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]);
      setPromoted(v => v.filter(x => x !== id));
    }
  }

  function selectAll(group: "promoted" | "repeated") {
    if (group === "promoted") { setPromoted(students.map(s => s.id)); setRepeated([]); }
    else { setRepeated(students.map(s => s.id)); setPromoted([]); }
  }

  async function submit() {
    setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(API_URL + "/enrollments/bulk-transition", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceClassId, targetYearId, promotedClassId, repeatedClassId: repeated.length ? repeatedClassId : undefined, promotedStudentIds: promoted, repeatedStudentIds: repeated })
      });
      if (response.status === 401) { router.replace("/login"); return; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "Le traitement a échoué.");
      setSuccess(data.processed + " élève(s) traité(s) : " + data.promoted + " admis, " + data.repeated + " redoublant(s).");
      setStudents([]); setPromoted([]); setRepeated([]); setSourceClassId("");
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur lors du traitement."); }
    finally { setSaving(false); }
  }

  return <main style={{ maxWidth: 1100, margin: "0 auto", color: "#182b45" }}>
    <div style={{ marginBottom: 22 }}><div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 800, letterSpacing: 1 }}>FIN D’ANNÉE SCOLAIRE</div><h1 style={{ color: "#12345b", margin: "6px 0" }}>Passage et redoublement</h1><p style={{ color: "#667085", margin: 0 }}>Faites passer une classe entière ou sélectionnez individuellement les élèves admis et ceux qui redoublent.</p></div>
    {error && <div role="alert" style={{ padding: 12, borderRadius: 8, background: "#fef3f2", color: "#b42318", marginBottom: 15 }}>{error}</div>}
    {success && <div role="status" style={{ padding: 12, borderRadius: 8, background: "#ecfdf3", color: "#027a48", marginBottom: 15 }}>{success}</div>}
    <section style={{ background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 20, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 15 }}>
      <label style={{ fontSize: 13, fontWeight: 700 }}>Année scolaire de destination<select value={targetYearId} onChange={e => { setTargetYearId(e.target.value); setPromotedClassId(""); setRepeatedClassId(""); }} style={{ ...selectStyle, display: "block", marginTop: 7 }}><option value="">Choisir la nouvelle année</option>{years.filter(y => !y.isClosed).map(y => <option key={y.id} value={y.id}>{y.name}</option>)}</select></label>
      <label style={{ fontSize: 13, fontWeight: 700 }}>Classe de départ<select value={sourceClassId} onChange={e => setSourceClassId(e.target.value)} style={{ ...selectStyle, display: "block", marginTop: 7 }}><option value="">Choisir la classe actuelle</option>{sourceClasses.map(c => <option key={c.id} value={c.id}>{c.name} · {c.academicYear?.name}</option>)}</select></label>
      <label style={{ fontSize: 13, fontWeight: 700 }}>Classe pour les admis<select value={promotedClassId} onChange={e => setPromotedClassId(e.target.value)} style={{ ...selectStyle, display: "block", marginTop: 7 }}><option value="">Choisir la classe supérieure</option>{targetClasses.map(c => <option key={c.id} value={c.id}>{c.name} · {c.level}</option>)}</select></label>
      <label style={{ fontSize: 13, fontWeight: 700 }}>Classe pour les redoublants<select value={repeatedClassId} onChange={e => setRepeatedClassId(e.target.value)} style={{ ...selectStyle, display: "block", marginTop: 7 }}><option value="">Choisir la classe de redoublement</option>{targetClasses.map(c => <option key={c.id} value={c.id}>{c.name} · {c.level}</option>)}</select></label>
    </section>
    <section style={{ marginTop: 18, background: "white", border: "1px solid #e4eaf1", borderRadius: 12, padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}><h2 style={{ fontSize: 17, color: "#12345b", margin: 0 }}>Décision par élève</h2><span style={{ fontSize: 12, color: "#667085" }}>{students.length} élève(s) · {promoted.length} admis · {repeated.length} redoublant(s)</span></div>
      {!sourceClassId ? <p style={{ color: "#667085", fontSize: 14 }}>Choisissez une classe de départ pour afficher sa liste d’élèves.</p> : loading ? <p>Chargement des élèves...</p> : students.length === 0 ? <p style={{ color: "#667085", fontSize: 14 }}>Aucun élève actif trouvé dans cette classe.</p> : <>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
          <button type="button" onClick={() => selectAll("promoted")} style={{ border: "1px solid #16704a", color: "#16704a", background: "white", borderRadius: 8, padding: "8px 11px", fontWeight: 700 }}>Toute la classe passe</button>
          <button type="button" onClick={() => selectAll("repeated")} style={{ border: "1px solid #b54708", color: "#b54708", background: "white", borderRadius: 8, padding: "8px 11px", fontWeight: 700 }}>Toute la classe redouble</button>
          <button type="button" onClick={() => { setPromoted([]); setRepeated([]); }} style={{ border: "1px solid #cbd5e1", color: "#475467", background: "white", borderRadius: 8, padding: "8px 11px" }}>Tout désélectionner</button>
        </div>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}><thead><tr style={{ background: "#f8fafc", textAlign: "left", fontSize: 12, color: "#475467" }}><th style={{ padding: 10 }}>ÉLÈVE</th><th style={{ padding: 10 }}>ADMIS</th><th style={{ padding: 10 }}>REDOUBLE</th></tr></thead><tbody>{students.map(s => <tr key={s.id} style={{ borderTop: "1px solid #eef2f6", fontSize: 14 }}><td style={{ padding: 10 }}><strong>{s.lastName.toUpperCase()} {s.firstName}</strong><div style={{ color: "#667085", fontSize: 12 }}>{s.matricule}</div></td><td style={{ padding: 10 }}><input aria-label={"Admettre " + s.firstName + " " + s.lastName} type="checkbox" checked={promoted.includes(s.id)} onChange={() => toggle(s.id, "promoted")} /></td><td style={{ padding: 10 }}><input aria-label={"Faire redoubler " + s.firstName + " " + s.lastName} type="checkbox" checked={repeated.includes(s.id)} onChange={() => toggle(s.id, "repeated")} /></td></tr>)}</tbody></table></div>
      </>}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}><button type="button" disabled={saving || loading || !sourceClassId || !targetYearId || !promotedClassId || (repeated.length > 0 && !repeatedClassId) || promoted.length + repeated.length === 0} onClick={submit} style={{ background: "#12345b", color: "white", border: 0, borderRadius: 8, padding: "12px 18px", fontWeight: 700, opacity: saving ? .6 : 1 }}>{saving ? "Traitement..." : "Valider les passages et redoublements"}</button></div>
      <p style={{ color: "#667085", fontSize: 12, marginBottom: 0 }}>Les élèves non sélectionnés ne sont pas modifiés. Le matricule de chaque élève est conservé ; seule son inscription annuelle et sa classe changent.</p>
    </section>
  </main>;
}
