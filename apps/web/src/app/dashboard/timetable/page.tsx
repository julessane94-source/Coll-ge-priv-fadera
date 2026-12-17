"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Year = { id: string; name: string; isCurrent: boolean; isClosed: boolean };
type SchoolClass = { id: string; name: string; level: string; academicYearId: string };
type Assignment = { id: string; status: string; subject: string; teacherProfile: { firstName: string; lastName: string }; schoolClass: { id: string }; academicYear: { id: string } };
type Entry = { id: string; classId: string; academicYearId: string; dayOfWeek: number; startTime: string; endTime: string; subject: string; room?: string | null; schoolClass: { name: string }; teacherAssignment?: { teacherProfile: { firstName: string; lastName: string } } | null };
const days = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const field: React.CSSProperties = { display: "block", width: "100%", height: 44, marginTop: 6, padding: "0 10px", border: "1px solid #d4deea", borderRadius: 9, background: "white", color: "#17324f" };

export default function TimetablePage() {
  const router = useRouter();
  const [years, setYears] = useState<Year[]>([]); const [classes, setClasses] = useState<SchoolClass[]>([]); const [assignments, setAssignments] = useState<Assignment[]>([]); const [entries, setEntries] = useState<Entry[]>([]);
  const [yearId, setYearId] = useState(""); const [classId, setClassId] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ assignmentId: "", dayOfWeek: "1", startTime: "08:00", endTime: "09:00", room: "" });
  const dayClasses = useMemo(() => classes.filter(c => c.academicYearId === yearId), [classes, yearId]);
  async function load() {
    setError("");
    try {
      const [yr, cl, as] = await Promise.all([fetch(API + "/academic-years", { credentials: "include" }), fetch(API + "/classes", { credentials: "include" }), fetch(API + "/teacher/assignments/manage", { credentials: "include" })]);
      if ([yr, cl, as].some(r => r.status === 401)) { router.replace("/login"); return; }
      if ([yr, cl, as].some(r => !r.ok)) throw new Error("Impossible de charger les données scolaires.");
      const [y, c, a] = await Promise.all([yr.json(), cl.json(), as.json()]);
      setYears(y); setClasses(c); setAssignments(a);
      const current = y.find((v: Year) => v.isCurrent && !v.isClosed) ?? y.find((v: Year) => !v.isClosed);
      if (current) setYearId(old => old || current.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
  }
  async function loadEntries() {
    if (!classId || !yearId) { setEntries([]); return; }
    const r = await fetch(API + "/timetable?classId=" + encodeURIComponent(classId) + "&academicYearId=" + encodeURIComponent(yearId), { credentials: "include" });
    if (r.status === 401) { router.replace("/login"); return; }
    if (!r.ok) { setError("Impossible de charger l'emploi du temps."); return; }
    setEntries(await r.json());
  }
  useEffect(() => { load(); }, []);
  useEffect(() => { setClassId(""); }, [yearId]);
  useEffect(() => { loadEntries(); }, [classId, yearId]);
  const classAssignments = assignments.filter(a => a.status === "ACTIVE" && a.schoolClass.id === classId && a.academicYear.id === yearId);
  async function add(e: FormEvent) {
    e.preventDefault(); const assignment = classAssignments.find(a => a.id === form.assignmentId); if (!assignment) { setError("Choisissez une affectation de cette classe."); return; }
    setBusy(true); setError("");
    try {
      const r = await fetch(API + "/timetable", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ classId, academicYearId: yearId, teacherAssignmentId: assignment.id, subject: assignment.subject, dayOfWeek: Number(form.dayOfWeek), startTime: form.startTime, endTime: form.endTime, room: form.room || undefined }) });
      const d = await r.json().catch(() => ({})); if (r.status === 401) { router.replace("/login"); return; } if (!r.ok) throw new Error(Array.isArray(d.message) ? d.message.join(" ") : d.message || "Créneau non enregistré.");
      setForm(v => ({ ...v, assignmentId: "", room: "" })); await loadEntries();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); } finally { setBusy(false); }
  }
  async function remove(id: string) { if (!confirm("Supprimer ce créneau ?")) return; const r = await fetch(API + "/timetable/" + id, { method: "DELETE", credentials: "include" }); if (!r.ok) { setError("Suppression impossible."); return; } await loadEntries(); }
  const card: React.CSSProperties = { background: "white", border: "1px solid #e4eaf1", borderRadius: 14, padding: 18 };
  return <main style={{ color: "#17324f" }}><header style={{ marginBottom: 22 }}><div style={{ color: "#3476ad", fontSize: 12, fontWeight: 800, letterSpacing: 1 }}>ORGANISATION · VIE SCOLAIRE</div><h1 style={{ margin: "6px 0", color: "#12345b" }}>Emploi du temps</h1><p style={{ color: "#667085" }}>Le Censeur organise les créneaux par classe. Les conflits de classe et d’enseignant sont refusés.</p></header>
    {error && <p role="alert" style={{ background: "#fff1f0", color: "#b42318", padding: 12, borderRadius: 9 }}>{error}</p>}
    <section style={{ ...card, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, marginBottom: 16 }}><label>Année scolaire<select style={field} value={yearId} onChange={e => setYearId(e.target.value)}>{years.filter(y => !y.isClosed).map(y => <option key={y.id} value={y.id}>{y.name}</option>)}</select></label><label>Classe<select style={field} value={classId} onChange={e => setClassId(e.target.value)}><option value="">Choisir une classe</option>{dayClasses.map(c => <option key={c.id} value={c.id}>{c.name} · {c.level}</option>)}</select></label></section>
    {classId && <form onSubmit={add} style={{ ...card, marginBottom: 16 }}><h2 style={{ marginTop: 0 }}>Ajouter un cours</h2>{classAssignments.length === 0 ? <p>Aucune affectation active pour cette classe et cette année. Le responsable pédagogique doit d’abord affecter les enseignants.</p> : <><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 12 }}><label>Matière · enseignant<select required style={field} value={form.assignmentId} onChange={e => setForm(v => ({ ...v, assignmentId: e.target.value }))}><option value="">Sélectionner</option>{classAssignments.map(a => <option key={a.id} value={a.id}>{a.subject} · {a.teacherProfile.firstName} {a.teacherProfile.lastName}</option>)}</select></label><label>Jour<select style={field} value={form.dayOfWeek} onChange={e => setForm(v => ({ ...v, dayOfWeek: e.target.value }))}>{days.slice(1).map((d,i) => <option key={d} value={i+1}>{d}</option>)}</select></label><label>Début<input required type="time" value={form.startTime} onChange={e => setForm(v => ({ ...v, startTime: e.target.value }))} style={field}/></label><label>Fin<input required type="time" value={form.endTime} onChange={e => setForm(v => ({ ...v, endTime: e.target.value }))} style={field}/></label><label>Salle<input maxLength={80} value={form.room} onChange={e => setForm(v => ({ ...v, room: e.target.value }))} style={field} placeholder="Facultatif"/></label></div><div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}><button disabled={busy} style={{ border: 0, borderRadius: 9, padding: "11px 18px", background: "#123f68", color: "white", fontWeight: 800 }}>{busy ? "Enregistrement…" : "Ajouter au planning"}</button></div></>}</form>}
    <section style={{ ...card, overflowX: "auto" }}><h2 style={{ marginTop: 0 }}>{classes.find(c => c.id === classId)?.name ?? "Planning"}</h2>{entries.length === 0 ? <p style={{ color: "#667085" }}>Aucun cours planifié pour cette classe.</p> : <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 620 }}><thead><tr style={{ textAlign: "left", background: "#f8fafc" }}>{["Jour","Horaire","Matière","Enseignant","Salle",""].map(x => <th key={x} style={{ padding: 11 }}>{x}</th>)}</tr></thead><tbody>{entries.map(e => <tr key={e.id} style={{ borderTop: "1px solid #eef2f6" }}><td style={{ padding: 11 }}>{days[e.dayOfWeek]}</td><td style={{ padding: 11 }}>{e.startTime}–{e.endTime}</td><td style={{ padding: 11 }}>{e.subject}</td><td style={{ padding: 11 }}>{e.teacherAssignment ? `${e.teacherAssignment.teacherProfile.firstName} ${e.teacherAssignment.teacherProfile.lastName}` : "—"}</td><td style={{ padding: 11 }}>{e.room || "—"}</td><td style={{ padding: 11 }}><button onClick={() => remove(e.id)} style={{ color: "#b42318", border: "1px solid #fda29b", background: "white", borderRadius: 7, padding: "6px 9px" }}>Supprimer</button></td></tr>)}</tbody></table>}</section>
  </main>;
}
