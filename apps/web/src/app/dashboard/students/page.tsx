"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Student = {
  id: string; matricule: string; firstName: string; lastName: string;
  birthDate?: string | null; birthPlace?: string | null; gender?: string | null; address?: string | null; phone?: string | null; userId?: string | null;
  enrollments?: Array<{ schoolClass: { name: string; level: string }; academicYear: { name: string } }>;
};
type SchoolClass = { id: string; name: string; level: string; series?: string | null };
type StudentAccount = { id: string; email: string; firstName: string; lastName: string };

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [accounts, setAccounts] = useState<StudentAccount[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<Record<string,string>>({});
  const [linkingId, setLinkingId] = useState("");
  const [accountCredentials, setAccountCredentials] = useState("");
  const [query, setQuery] = useState("");
  const [classId, setClassId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editForm, setEditForm] = useState({ firstName: "", lastName: "", birthDate: "", birthPlace: "", gender: "", phone: "", address: "" });
  const [form, setForm] = useState({ firstName: "", lastName: "", birthDate: "", birthPlace: "", gender: "", phone: "", address: "", classId: "", guardianFirstName: "", guardianLastName: "", guardianPhone: "", guardianRelation: "Père" });

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [studentResponse, classResponse, accountResponse, sessionResponse] = await Promise.all([
        fetch(`${API_URL}/students?q=${encodeURIComponent(query)}&classId=${encodeURIComponent(classId)}`, { credentials: "include" }),
        fetch(`${API_URL}/classes`, { credentials: "include" }),
        fetch(`${API_URL}/students/available-accounts`, { credentials: "include" }),
        fetch(`${API_URL}/auth/me`, { credentials: "include" })
      ]);
      if (studentResponse.status === 401 || classResponse.status === 401 || sessionResponse.status === 401) { router.replace("/login"); return; }
      if (!studentResponse.ok || !classResponse.ok) throw new Error("Impossible de charger les données scolaires.");
      const [studentData, classData, sessionData] = await Promise.all([studentResponse.json(), classResponse.json(), sessionResponse.json()]);
      const accountData = accountResponse.ok ? await accountResponse.json() : [];
      setCanEdit(["PRINCIPAL", "SUPER_ADMIN", "SECRETARIAT"].includes(sessionData.user?.role));
      setStudents(studentData);
      setClasses(classData);
      setAccounts(accountData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [query, classId]);

  async function linkAccount(studentId: string) {
    const userId = selectedAccounts[studentId];
    if (!userId) return;
    setLinkingId(studentId); setError("");
    try {
      const response = await fetch(`${API_URL}/students/${studentId}/account`, {
        method: "PATCH", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Association du compte impossible.");
      setSelectedAccounts(current => ({ ...current, [studentId]: "" }));
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setLinkingId(""); }
  }

  async function createStudentAccount(student: Student) {
    if (!confirm(`Créer un accès élève pour ${student.firstName} ${student.lastName} ?`)) return;
    setLinkingId(student.id); setError(""); setAccountCredentials("");
    try {
      const response = await fetch(`${API_URL}/students/${student.id}/account`, { method: "POST", credentials: "include" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Création du compte impossible.");
      setAccountCredentials(`Identifiant : ${data.matricule} · Mot de passe provisoire à communiquer directement : ${data.temporaryPassword}. L’élève devra le changer à sa première connexion.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setLinkingId(""); }
  }

  async function saveStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingStudent) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(`${API_URL}/students/${editingStudent.id}`, {
        method: "PATCH", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editForm, birthDate: editForm.birthDate || undefined, gender: editForm.gender || undefined })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error(data.message || "La modification du dossier a échoué.");
      setEditingStudent(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Une erreur est survenue."); }
    finally { setSaving(false); }
  }

  async function createStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const response = await fetch(`${API_URL}/students`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, birthDate: form.birthDate || undefined, gender: form.gender || undefined })
      });
      if (response.status === 401) { router.replace("/login"); return; }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "La création de l'élève a échoué.");
      setForm({ firstName: "", lastName: "", birthDate: "", birthPlace: "", gender: "", phone: "", address: "", classId: "", guardianFirstName: "", guardianLastName: "", guardianPhone: "", guardianRelation: "Père" });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setSaving(false); }
  }


  async function exportClassRoster(format: "pdf" | "xls") {
    if (!classId) { setError("Sélectionnez une classe avant l'export."); return; }
    setExporting(true); setError("");
    try {
      const response = await fetch(`${API_URL}/classes/${encodeURIComponent(classId)}/roster`, { credentials: "include" });
      if (response.status === 401) { router.replace("/login"); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Export impossible.");
      const rows = data.students.map((s: any, i: number) => `<tr><td>${i + 1}</td><td>${s.matricule}</td><td>${s.lastName}</td><td>${s.firstName}</td><td>${s.gender || ""}</td><td>${s.phone || ""}</td></tr>`).join("");
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Liste ${data.schoolClass.name}</title><style>body{font-family:Arial;padding:24px;color:#17324f}h1{text-align:center;font-size:20px}p{text-align:center}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{border:1px solid #888;padding:8px;text-align:left;font-size:12px}th{background:#eaf0f7}@media print{button{display:none}}</style></head><body><h1>COLLÈGE PRIVÉ FODÉ FADERA</h1><p>Liste des élèves — ${data.schoolClass.name} · ${data.schoolClass.academicYear}</p><table><thead><tr><th>N°</th><th>Matricule</th><th>Nom</th><th>Prénom</th><th>Sexe</th><th>Téléphone</th></tr></thead><tbody>${rows}</tbody></table><p>Total : ${data.students.length} élève(s)</p></body></html>`;
      if (format === "xls") { const blob = new Blob(["\\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `liste-${data.schoolClass.name.replace(/[^a-z0-9]+/gi,"-")}.xls`; a.click(); URL.revokeObjectURL(url); }
      else { const w = window.open("", "_blank"); if (!w) throw new Error("Autorisez les fenêtres pop-up pour générer le PDF."); w.document.write(html); w.document.close(); w.focus(); setTimeout(() => w.print(), 300); }
    } catch (e) { setError(e instanceof Error ? e.message : "Export impossible."); }
    finally { setExporting(false); }
  }

  const countLabel = useMemo(() => `${students.length} élève(s) affiché(s)`, [students.length]);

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
          <div><div style={{ color: "#1d5fa7", fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>SCOLARITÉ</div><h1 style={{ color: "#12345b", margin: "6px 0" }}>Gestion des élèves</h1><p style={{ color: "#667085", margin: 0, fontSize: 14 }}>Dossiers individuels et inscriptions par année scolaire.</p></div>
          <button onClick={() => setShowForm(!showForm)} style={{ border: 0, borderRadius: 8, padding: "11px 16px", background: "#12345b", color: "white", fontWeight: 700, cursor: "pointer" }}>{showForm ? "Fermer" : "+ Nouvel élève"}</button>
        </div>
        {error && <div role="alert" style={{ marginTop: 18, background: "#fef3f2", color: "#b42318", border: "1px solid #fecdca", padding: 12, borderRadius: 8, fontSize: 14 }}>{error}</div>}
        {accountCredentials && <div role="status" style={{ marginTop: 12, background: "#fffaeb", color: "#854a0e", padding: 13, borderRadius: 8, overflowWrap: "anywhere" }}><strong>Identifiant à transmettre en privé :</strong> {accountCredentials}</div>}
        {editingStudent && <form onSubmit={saveStudent} style={{ marginTop: 18, padding: 20, background: "white", border: "1px solid #d9d0e8", borderRadius: 12 }}>
          <h2 style={{ color: "#12345b", fontSize: 18, margin: "0 0 14px" }}>Modifier le dossier de {editingStudent.firstName} {editingStudent.lastName}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
            {([["firstName", "Prénom *"], ["lastName", "Nom *"], ["birthDate", "Date de naissance"], ["birthPlace", "Lieu de naissance"], ["phone", "Téléphone"], ["address", "Adresse"]] as const).map(([key, label]) => <label key={key} style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>{label}<input required={key === "firstName" || key === "lastName"} type={key === "birthDate" ? "date" : "text"} value={editForm[key]} onChange={e => setEditForm(value => ({ ...value, [key]: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939" }} /></label>)}
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Sexe<select value={editForm.gender} onChange={e => setEditForm(value => ({ ...value, gender: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", background: "white" }}><option value="">Non précisé</option><option value="M">Masculin</option><option value="F">Féminin</option></select></label>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 9, marginTop: 16 }}><button type="button" onClick={() => setEditingStudent(null)} style={{ border: "1px solid #d0d5dd", borderRadius: 8, padding: "10px 14px", background: "white", color: "#344054" }}>Annuler</button><button disabled={saving} style={{ border: 0, borderRadius: 8, padding: "10px 16px", background: "#1d5fa7", color: "white", fontWeight: 700 }}>{saving ? "Enregistrement…" : "Enregistrer les modifications"}</button></div>
        </form>}
        {showForm && <form onSubmit={createStudent} style={{ marginTop: 22, padding: 20, background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <h2 style={{ color: "#12345b", fontSize: 18, margin: "0 0 16px" }}>Créer un dossier élève</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 13 }}>
            {([
              ["firstName","Prénom *"],["lastName","Nom *"],["birthDate","Date de naissance"],["birthPlace","Lieu de naissance"],["phone","Téléphone"],["address","Adresse"]
            ] as const).map(([key,label]) => <label key={key} style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>{label}<input required={key === "firstName" || key === "lastName"} type={key === "birthDate" ? "date" : "text"} value={form[key]} onChange={e => setForm(current => ({ ...current, [key]: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939" }} /></label>)}
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Classe à affecter *<select required value={form.classId} onChange={e => setForm(current => ({ ...current, classId: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", background: "white" }}><option value="">Choisir une classe</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name} · {c.level}</option>)}</select></label>
            <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Prénom du parent / tuteur *<input required value={form.guardianFirstName} onChange={e => setForm(current => ({ ...current, guardianFirstName: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939" }} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Nom du parent / tuteur *<input required value={form.guardianLastName} onChange={e => setForm(current => ({ ...current, guardianLastName: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939" }} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Téléphone du parent (identifiant) *<input required type="tel" value={form.guardianPhone} onChange={e => setForm(current => ({ ...current, guardianPhone: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", color: "#1d2939" }} /></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Lien avec l'élève *<select required value={form.guardianRelation} onChange={e => setForm(current => ({ ...current, guardianRelation: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", background: "white" }}><option>Père</option><option>Mère</option><option>Tuteur</option><option>Tutrice</option><option>Autre</option></select></label>
          <label style={{ color: "#344054", fontSize: 13, fontWeight: 600 }}>Sexe<select value={form.gender} onChange={e => setForm(current => ({ ...current, gender: e.target.value }))} style={{ display: "block", width: "100%", marginTop: 6, height: 42, border: "1px solid #cbd5e1", borderRadius: 7, padding: "0 10px", background: "white" }}><option value="">Non précisé</option><option value="M">Masculin</option><option value="F">Féminin</option></select></label>
          </div>
          <p style={{ color: "#667085", fontSize: 12, margin: "12px 0 0" }}>Le matricule est permanent. Le parent reçoit un accès avec son numéro de téléphone et un mot de passe provisoire à changer dès la première connexion.</p>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}><button disabled={saving || classes.length === 0} style={{ background: "#1d5fa7", color: "white", border: 0, borderRadius: 8, padding: "11px 18px", fontWeight: 700 }}>{saving ? "Enregistrement..." : "Enregistrer l'élève"}</button></div>
        </form>}
        <section style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "22px 0 14px" }}>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher par nom ou matricule..." style={{ flex: "1 1 260px", minWidth: 0, height: 44, border: "1px solid #d0d5dd", borderRadius: 8, padding: "0 12px", background: "white", color: "#1d2939" }} />
          <select value={classId} onChange={e => setClassId(e.target.value)} style={{ flex: "0 1 220px", height: 44, border: "1px solid #d0d5dd", borderRadius: 8, padding: "0 10px", background: "white", color: "#1d2939" }}><option value="">Toutes les classes</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name} · {c.level}</option>)}</select>
        </section>
        <div style={{ color: "#667085", fontSize: 13, marginBottom: 10 }}>{countLabel}</div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap",margin:"16px 0"}}><button type="button" disabled={!classId||exporting} onClick={()=>exportClassRoster("pdf")} style={{padding:"10px 14px",background:"#12345b",color:"white",border:0,borderRadius:8,fontWeight:700}}>Télécharger PDF</button><button type="button" disabled={!classId||exporting} onClick={()=>exportClassRoster("xls")} style={{padding:"10px 14px",background:"#167647",color:"white",border:0,borderRadius:8,fontWeight:700}}>Télécharger Excel</button></div><div style={{ overflowX: "auto", background: "white", border: "1px solid #e4eaf1", borderRadius: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650 }}>
            <thead><tr style={{ background: "#f8fafc", textAlign: "left", color: "#475467", fontSize: 12 }}><th style={{ padding: 13 }}>MATRICULE</th><th style={{ padding: 13 }}>ÉLÈVE</th><th style={{ padding: 13 }}>CLASSE ACTUELLE</th><th style={{ padding: 13 }}>ANNÉE</th><th style={{ padding: 13 }}>TÉLÉPHONE</th><th style={{ padding: 13 }}>COMPTE ÉLÈVE</th><th style={{ padding: 13 }}>ACTIONS</th></tr></thead>
            <tbody>{loading ? <tr><td colSpan={7} style={{ padding: 24, textAlign: "center", color: "#667085" }}>Chargement des dossiers...</td></tr> : students.length === 0 ? <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "#667085" }}>Aucun élève trouvé. Vous pouvez créer le premier dossier.</td></tr> : students.map(student => {
              const enrollment = student.enrollments?.[0];
              return <tr key={student.id} style={{ borderTop: "1px solid #eef2f6", color: "#344054", fontSize: 14 }}>
                <td style={{ padding: 13, fontWeight: 700, color: "#1d5fa7" }}>{student.matricule}</td>
                <td style={{ padding: 13 }}><strong style={{ color: "#12345b" }}>{student.lastName.toUpperCase()}</strong><div style={{ color: "#667085", fontSize: 12 }}>{student.firstName}</div></td>
                <td style={{ padding: 13 }}>{enrollment?.schoolClass.name ?? "Non inscrit"}</td>
                <td style={{ padding: 13 }}>{enrollment?.academicYear.name ?? "—"}</td>
                <td style={{ padding: 13 }}>{student.phone || "—"}</td>
                <td style={{ padding: 13, minWidth: 230 }}>
                  {student.userId ? <span style={{ color: "#16803c", fontWeight: 700, fontSize: 12 }}>Compte associé · {student.matricule}</span> : <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <select aria-label={`Compte à associer à ${student.firstName} ${student.lastName}`} value={selectedAccounts[student.id] || ""} onChange={e => setSelectedAccounts(current => ({ ...current, [student.id]: e.target.value }))} style={{ minWidth: 0, maxWidth: 180, border: "1px solid #d0d5dd", borderRadius: 7, padding: 7, background: "white", color: "#344054" }}>
                      <option value="">Choisir un compte</option>{accounts.map(account => <option key={account.id} value={account.id}>{account.lastName} {account.firstName} · {account.email}</option>)}
                    </select>
                    <button type="button" disabled={!selectedAccounts[student.id] || linkingId === student.id} onClick={() => linkAccount(student.id)} style={{ border: 0, borderRadius: 7, padding: "7px 9px", background: "#56358e", color: "white", fontWeight: 700 }}>{linkingId === student.id ? "…" : "Lier"}</button>
                    <button type="button" disabled={linkingId === student.id} onClick={() => createStudentAccount(student)} style={{ border: "1px solid #12345b", borderRadius: 7, padding: "7px 9px", background: "white", color: "#12345b", fontWeight: 700 }}>{linkingId === student.id ? "…" : "Créer accès matricule"}</button>
                  </div>}
                </td>
                <td style={{ padding: 13 }}>{canEdit ? <button type="button" onClick={() => { setEditingStudent(student); setEditForm({ firstName: student.firstName, lastName: student.lastName, birthDate: student.birthDate?.slice(0, 10) || "", birthPlace: student.birthPlace || "", gender: student.gender || "", phone: student.phone || "", address: student.address || "" }); }} style={{ border: "1px solid #d9d0e8", borderRadius: 7, padding: "8px 10px", background: "#faf8ff", color: "#49356b", fontWeight: 700, whiteSpace: "nowrap" }}>Modifier le dossier</button> : <span style={{ color: "#98a2b3", fontSize: 12 }}>Consultation</span>}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
