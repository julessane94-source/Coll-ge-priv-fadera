"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const allowedRoles = ["PRINCIPAL", "SUPER_ADMIN", "SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE", "ENSEIGNANT"];
const statuses = [
  { value: "PRESENT", label: "Présent" },
  { value: "ABSENT", label: "Absent" },
  { value: "LATE", label: "En retard" },
  { value: "EXCUSED", label: "Absence justifiée" }
] as const;
type AttendanceStatus = typeof statuses[number]["value"];
type AcademicYear = { id: string; name: string; startsAt: string; endsAt: string; isCurrent: boolean; isClosed: boolean };
type SchoolClass = { id: string; name: string; level: string; series?: string | null; academicYearId: string };
type RosterStudent = { id: string; matricule: string; firstName: string; lastName: string; status: AttendanceStatus | ""; reason: string; recorded: boolean };

function localDate() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function dateForYear(year: AcademicYear) {
  const today = localDate();
  const start = year.startsAt.slice(0, 10);
  const end = year.endsAt.slice(0, 10);
  return today < start ? start : today > end ? end : today;
}

export default function AttendancePage() {
  const router = useRouter();
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [yearId, setYearId] = useState("");
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(localDate());
  const [records, setRecords] = useState<RosterStudent[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function loadSetup() {
      try {
        const [sessionResponse, yearsResponse] = await Promise.all([
          fetch(`${API}/auth/me`, { credentials: "include" }),
          fetch(`${API}/academic-years`, { credentials: "include" })
        ]);
        if (sessionResponse.status === 401 || yearsResponse.status === 401) {
          router.replace("/login");
          return;
        }
        if (!sessionResponse.ok || !yearsResponse.ok) throw new Error("Impossible de charger les années scolaires.");
        const session = await sessionResponse.json();
        if (!allowedRoles.includes(session.user?.role)) {
          router.replace("/dashboard");
          return;
        }
        const yearData: AcademicYear[] = await yearsResponse.json();
        if (!active) return;
        setYears(yearData);
        const currentYear = yearData.find((year) => year.isCurrent) ?? yearData[0];
        setYearId(currentYear?.id ?? "");
        if (currentYear) setDate(dateForYear(currentYear));
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Erreur de chargement.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSetup();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (!yearId) { setClasses([]); setClassId(""); return; }
    let active = true;
    setClassId("");
    setRecords([]);
    fetch(`${API}/classes?academicYearId=${encodeURIComponent(yearId)}`, { credentials: "include" })
      .then(async (response) => {
        if (response.status === 401) { router.replace("/login"); return []; }
        if (!response.ok) throw new Error("Impossible de charger les classes.");
        return response.json();
      })
      .then((data: SchoolClass[]) => {
        if (!active) return;
        setClasses(Array.isArray(data) ? data : []);
        setClassId(data?.[0]?.id ?? "");
      })
      .catch((loadError) => { if (active) setError(loadError instanceof Error ? loadError.message : "Erreur de chargement."); });
    return () => { active = false; };
  }, [yearId, router]);

  useEffect(() => {
    if (!yearId || !classId || !date) { setRecords([]); return; }
    let active = true;
    setLoadingRoster(true);
    setError("");
    setNotice("");
    fetch(`${API}/attendance/roster?classId=${encodeURIComponent(classId)}&academicYearId=${encodeURIComponent(yearId)}&date=${encodeURIComponent(date)}`, { credentials: "include" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (response.status === 401) { router.replace("/login"); return []; }
        if (!response.ok) throw new Error(data.message || "Impossible de charger la feuille d'appel.");
        return data;
      })
      .then((data: RosterStudent[]) => { if (active) setRecords(Array.isArray(data) ? data : []); })
      .catch((loadError) => { if (active) { setRecords([]); setError(loadError instanceof Error ? loadError.message : "Erreur de chargement."); } })
      .finally(() => { if (active) setLoadingRoster(false); });
    return () => { active = false; };
  }, [yearId, classId, date, router]);

  const selectedYear = years.find((year) => year.id === yearId);
  const selectedClass = classes.find((schoolClass) => schoolClass.id === classId);
  const filteredRecords = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return records;
    return records.filter((student) => `${student.firstName} ${student.lastName} ${student.matricule}`.toLocaleLowerCase().includes(normalized));
  }, [records, query]);
  const markedCount = records.filter((record) => Boolean(record.status)).length;

  function updateRecord(studentId: string, update: Partial<Pick<RosterStudent, "status" | "reason">>) {
    setRecords((current) => current.map((record) => record.id === studentId ? { ...record, ...update } : record));
    setNotice("");
  }

  async function saveAttendance() {
    setError("");
    setNotice("");
    const marked = records.filter((record) => record.status);
    if (!marked.length) { setError("Choisissez un statut pour au moins un élève."); return; }
    setSaving(true);
    try {
      const response = await fetch(`${API}/attendance/bulk`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          classId,
          academicYearId: yearId,
          date,
          records: marked.map((record) => ({ studentId: record.id, status: record.status, reason: record.reason.trim() || undefined }))
        })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(" ") : data.message || "L'appel n'a pas pu être enregistré.");
      setNotice(`Appel enregistré pour ${data.saved} élève${data.saved > 1 ? "s" : ""}.`);
      setRecords((current) => current.map((record) => record.status ? { ...record, recorded: true } : record));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Erreur d'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  const pageStyle = { color: "#17324f" } as const;
  const card = { background: "#fff", border: "1px solid #e3eaf2", borderRadius: 16, padding: 20, boxShadow: "0 8px 24px #183b5b08" } as const;
  const input = { minHeight: 44, width: "100%", border: "1px solid #d4deea", borderRadius: 10, padding: "0 12px", color: "#17324f", background: "#fff" } as const;

  return <main style={pageStyle}>
    <header style={{ marginBottom: 22 }}>
      <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: "#3476ad" }}>VIE SCOLAIRE</div>
      <h1 style={{ fontSize: "clamp(27px,4vw,36px)", margin: "8px 0", color: "#102f50" }}>Appel et présences</h1>
      <p style={{ color: "#6b7d91", margin: 0 }}>Saisissez les présences d'une classe en une seule fois. Les statuts non renseignés restent inchangés.</p>
    </header>

    {error && <p role="alert" style={{ background: "#fff1f0", color: "#b42318", padding: 13, borderRadius: 10 }}>{error}</p>}
    {notice && <p role="status" style={{ background: "#eaf7ef", color: "#176b45", padding: 13, borderRadius: 10 }}>{notice}</p>}

    <section style={{ ...card, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14, marginBottom: 18 }}>
      <label style={{ fontSize: 12, fontWeight: 700 }}>Année scolaire
        <select aria-label="Année scolaire" value={yearId} onChange={(event) => { const nextYear = years.find((year) => year.id === event.target.value); setYearId(event.target.value); if (nextYear) setDate(dateForYear(nextYear)); }} style={{ ...input, display: "block", marginTop: 7 }} disabled={loading || !years.length}>
          {years.map((year) => <option key={year.id} value={year.id}>{year.name}{year.isClosed ? " · clôturée" : year.isCurrent ? " · en cours" : ""}</option>)}
        </select>
      </label>
      <label style={{ fontSize: 12, fontWeight: 700 }}>Classe
        <select aria-label="Classe" value={classId} onChange={(event) => setClassId(event.target.value)} style={{ ...input, display: "block", marginTop: 7 }} disabled={loading || !classes.length}>
          {classes.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.name} · {schoolClass.level}</option>)}
        </select>
      </label>
      <label style={{ fontSize: 12, fontWeight: 700 }}>Date de l'appel
        <input aria-label="Date de l'appel" type="date" value={date} onChange={(event) => setDate(event.target.value)} style={{ ...input, display: "block", marginTop: 7 }} />
      </label>
      <label style={{ fontSize: 12, fontWeight: 700 }}>Rechercher un élève
        <input aria-label="Rechercher un élève" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nom ou matricule" style={{ ...input, display: "block", marginTop: 7 }} />
      </label>
    </section>

    <section style={{ ...card, padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: 18, borderBottom: "1px solid #e9eef4", flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>{selectedClass?.name ?? "Aucune classe"}</h2>
          <p style={{ margin: "5px 0 0", color: "#718096", fontSize: 13 }}>{selectedYear?.name ?? "Sélectionnez une année"} · {records.length} élève{records.length > 1 ? "s" : ""} · {markedCount} renseigné{markedCount > 1 ? "s" : ""}</p>
        </div>
        <button type="button" onClick={saveAttendance} disabled={saving || loadingRoster || !records.length || selectedYear?.isClosed} style={{ minHeight: 43, border: 0, borderRadius: 10, padding: "0 17px", background: saving || selectedYear?.isClosed ? "#9aa8b7" : "#12345b", color: "white", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>
          {saving ? "Enregistrement…" : selectedYear?.isClosed ? "Année clôturée" : "Enregistrer l'appel"}
        </button>
      </div>

      {loading || loadingRoster ? <p style={{ padding: 22, color: "#64748b" }}>Chargement de la feuille d'appel…</p> : !classId ? <p style={{ padding: 22, color: "#64748b" }}>Aucune classe n'est disponible pour cette année.</p> : records.length === 0 ? <p style={{ padding: 22, color: "#64748b" }}>Aucun élève inscrit dans cette classe pour cette année.</p> : filteredRecords.length === 0 ? <p style={{ padding: 22, color: "#64748b" }}>Aucun élève ne correspond à cette recherche.</p> :
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
            <thead><tr style={{ textAlign: "left", color: "#64748b", fontSize: 11, letterSpacing: .6, background: "#f8fafc" }}>
              <th style={{ padding: "12px 18px" }}>ÉLÈVE</th><th style={{ padding: "12px 18px" }}>STATUT</th><th style={{ padding: "12px 18px" }}>MOTIF / NOTE</th><th style={{ padding: "12px 18px" }}>ÉTAT</th>
            </tr></thead>
            <tbody>{filteredRecords.map((record) => <tr key={record.id} style={{ borderTop: "1px solid #edf1f6" }}>
              <td style={{ padding: "13px 18px" }}><strong style={{ display: "block" }}>{record.lastName} {record.firstName}</strong><span style={{ color: "#718096", fontSize: 12 }}>{record.matricule}</span></td>
              <td style={{ padding: "10px 18px", minWidth: 190 }}><select aria-label={`Statut de ${record.firstName} ${record.lastName}`} value={record.status} onChange={(event) => updateRecord(record.id, { status: event.target.value as AttendanceStatus | "" })} style={{ ...input, minWidth: 180 }}><option value="">À renseigner</option>{statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></td>
              <td style={{ padding: "10px 18px", minWidth: 200 }}><input aria-label={`Motif pour ${record.firstName} ${record.lastName}`} value={record.reason} onChange={(event) => updateRecord(record.id, { reason: event.target.value })} maxLength={200} placeholder="Facultatif" style={input} /></td>
              <td style={{ padding: "10px 18px", color: record.recorded ? "#176b45" : "#8a6a23", fontSize: 12, fontWeight: 700 }}>{record.recorded ? "Déjà enregistré" : record.status ? "À enregistrer" : "En attente"}</td>
            </tr>)}</tbody>
          </table>
        </div>}
    </section>
  </main>;
}
