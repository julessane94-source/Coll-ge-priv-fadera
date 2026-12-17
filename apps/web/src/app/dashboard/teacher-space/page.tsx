"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Assignment = { id: string; subject: string; schoolClass: { id: string; name: string; level?: string | null; series?: string | null }; academicYear: { id: string; name: string; isCurrent: boolean; isClosed: boolean } };
type Student = { id: string; matricule: string; firstName: string; lastName: string };
type Slot = { id: string; classId: string; subject: string; dayOfWeek: number; startTime: string; endTime: string; room?: string | null; schoolClass: { name: string } };
const weekdays = ["", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const field: React.CSSProperties = { display: "block", width: "100%", height: 42, marginTop: 5, padding: "0 9px", border: "1px solid #cbd5e1", borderRadius: 8, color: "#172b44", background: "white" };

export default function TeacherSpacePage() {
  const router = useRouter(); const [items, setItems] = useState<Assignment[]>([]); const [selectedId, setSelectedId] = useState(""); const [students, setStudents] = useState<Student[]>([]); const [slots, setSlots] = useState<Slot[]>([]); const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const [grade, setGrade] = useState({ studentId: "", assessment: "", score: "", maxScore: "20", coefficient: "1", term: "1er trimestre", comment: "" });
  const active = items.filter(item => item.academicYear.isCurrent && !item.academicYear.isClosed);
  const selected = items.find(item => item.id === selectedId);
  const classSlots = useMemo(() => slots.filter(slot => slot.classId === selected?.schoolClass.id).sort((a,b)=>a.dayOfWeek-b.dayOfWeek||a.startTime.localeCompare(b.startTime)), [slots, selected]);
  useEffect(() => {
    let alive = true;
    Promise.all([fetch(API + "/teacher/assignments", { credentials: "include" }), fetch(API + "/timetable", { credentials: "include" })]).then(async ([a,t]) => {
      if (a.status === 401 || t.status === 401) { router.replace("/login"); return [[], []]; }
      if (!a.ok || !t.ok) throw new Error("Impossible de charger vos classes ou votre emploi du temps.");
      return Promise.all([a.json(), t.json()]);
    }).then(([a,t]) => { if (alive) { setItems(Array.isArray(a)?a:[]); setSlots(Array.isArray(t)?t:[]); } }).catch(e => { if (alive) setError(e instanceof Error?e.message:"Erreur de chargement."); }).finally(()=>{if(alive)setLoading(false);});
    return () => { alive = false; };
  }, [router]);
  useEffect(() => {
    if (!selected) { setStudents([]); return; }
    let alive = true;
    const url = API + "/teacher/class-roster?classId=" + encodeURIComponent(selected.schoolClass.id) + "&academicYearId=" + encodeURIComponent(selected.academicYear.id);
    fetch(url, { credentials: "include" }).then(async r => { if (r.status===401) {router.replace("/login");return [];} if(!r.ok)throw new Error("Impossible de charger la liste de cette classe.");return r.json(); }).then(d=>{if(alive)setStudents(Array.isArray(d)?d:[]);}).catch(e=>{if(alive)setError(e instanceof Error?e.message:"Erreur de chargement.");});
    return ()=>{alive=false;};
  }, [selectedId, selected?.schoolClass.id, selected?.academicYear.id, router]);
  function downloadRoster() {
    if (!selected) return;
    const quote = (value: string) => `"${value.replaceAll('"','""')}"`;
    const csv = [ ["Matricule","Nom","Prénom","Classe"], ...students.map(s=>[s.matricule,s.lastName,s.firstName,selected.schoolClass.name]) ].map(row=>row.map(quote).join(";")).join("\r\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"})); link.download = `liste-${selected.schoolClass.name.replaceAll(/[^a-z0-9-]/gi,"-")}.csv`; link.click(); URL.revokeObjectURL(link.href);
  }
  async function submitGrade(e: FormEvent) {
    e.preventDefault(); if(!selected)return; setBusy(true);setError("");setSuccess("");
    try { const r=await fetch(API+"/grades",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({...grade,score:Number(grade.score),maxScore:Number(grade.maxScore),coefficient:Number(grade.coefficient),classId:selected.schoolClass.id,academicYearId:selected.academicYear.id,subject:selected.subject})}); const d=await r.json().catch(()=>({})); if(r.status===401){router.replace("/login");return;} if(!r.ok)throw new Error(Array.isArray(d.message)?d.message.join(" "):d.message||"Note non enregistrée."); setSuccess("Note enregistrée et disponible dans l’espace parent/élève.");setGrade(v=>({...v,studentId:"",assessment:"",score:"",comment:""})); } catch(e){setError(e instanceof Error?e.message:"Erreur.");}finally{setBusy(false);}
  }
  const card: React.CSSProperties = { background: "#fff", border: "1px solid #e3eaf2", borderRadius: 16, padding: 20, boxShadow: "0 8px 24px #183b5b08" };
  return <main style={{ color: "#17324f" }}><header style={{ marginBottom: 22 }}><div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: "#3476ad" }}>ESPACE PÉDAGOGIQUE PERSONNEL</div><h1 style={{ fontSize: "clamp(27px,4vw,36px)", margin: "8px 0", color: "#102f50" }}>Mes classes, mes notes et mon planning</h1><p style={{ color: "#6b7d91", margin: 0 }}>Accès limité à vos affectations validées.</p></header>
    {error&&<p role="alert" style={{background:"#fff1f0",color:"#b42318",padding:13,borderRadius:10}}>{error}</p>}{success&&<p role="status" style={{background:"#ecfdf3",color:"#027a48",padding:13,borderRadius:10}}>{success}</p>}
    {loading?<section style={card}>Chargement…</section>:<>
      <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:14,marginBottom:20}}>{active.length?active.map(item=><button type="button" key={item.id} onClick={()=>{setSelectedId(item.id);setGrade(v=>({...v,studentId:""}));}} style={{...card,textAlign:"left",cursor:"pointer",borderColor:selectedId===item.id?"#5d45a1":"#e3eaf2"}}><span style={{fontSize:11,color:"#1d6b55",fontWeight:800}}>{item.academicYear.name}</span><h2 style={{margin:"8px 0 4px",fontSize:20}}>{item.schoolClass.name}</h2><p style={{margin:0,color:"#60758c"}}>{item.subject} · {item.schoolClass.level}</p></button>):<article style={card}>Aucune affectation active. Contactez la Direction.</article>}</section>
      {selected&&<>
        <section style={{...card,marginBottom:18}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 5px"}}>Liste de {selected.schoolClass.name}</h2><p style={{margin:0,color:"#667085"}}>{students.length} élève(s) inscrit(s) · {selected.subject}</p></div><button type="button" onClick={downloadRoster} disabled={!students.length} style={{border:0,borderRadius:9,padding:"11px 15px",background:"#123f68",color:"white",fontWeight:800}}>Télécharger la liste (CSV)</button></div>
          <div style={{overflowX:"auto",marginTop:15}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:480}}><thead><tr style={{textAlign:"left",background:"#f8fafc"}}>{["Matricule","Nom","Prénom"].map(x=><th key={x} style={{padding:10}}>{x}</th>)}</tr></thead><tbody>{students.map(s=><tr key={s.id} style={{borderTop:"1px solid #eef2f6"}}><td style={{padding:10}}>{s.matricule}</td><td style={{padding:10}}>{s.lastName}</td><td style={{padding:10}}>{s.firstName}</td></tr>)}</tbody></table></div>
        </section>
        <section style={{...card,marginBottom:18}}><h2 style={{marginTop:0}}>Saisir une note · {selected.subject}</h2>{selected.academicYear.isClosed?<p>Cette année scolaire est clôturée : la saisie des notes est désactivée.</p>:<form onSubmit={submitGrade}><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(175px,1fr))",gap:12}}><label>Élève<select required value={grade.studentId} onChange={e=>setGrade(v=>({...v,studentId:e.target.value}))} style={field}><option value="">Choisir un élève</option>{students.map(s=><option key={s.id} value={s.id}>{s.lastName} {s.firstName} · {s.matricule}</option>)}</select></label><label>Évaluation<input required maxLength={100} value={grade.assessment} onChange={e=>setGrade(v=>({...v,assessment:e.target.value}))} style={field} placeholder="Devoir 1"/></label><label>Note obtenue<input required type="number" min="0" step="0.25" value={grade.score} onChange={e=>setGrade(v=>({...v,score:e.target.value}))} style={field}/></label><label>Barème<input required type="number" min="0.25" step="0.25" value={grade.maxScore} onChange={e=>setGrade(v=>({...v,maxScore:e.target.value}))} style={field}/></label><label>Coefficient<input required type="number" min="0.25" step="0.25" value={grade.coefficient} onChange={e=>setGrade(v=>({...v,coefficient:e.target.value}))} style={field}/></label><label>Période<select value={grade.term} onChange={e=>setGrade(v=>({...v,term:e.target.value}))} style={field}>{["1er trimestre","2e trimestre","3e trimestre","Semestre 1","Semestre 2"].map(x=><option key={x}>{x}</option>)}</select></label></div><label style={{display:"block",marginTop:12}}>Appréciation facultative<input maxLength={500} value={grade.comment} onChange={e=>setGrade(v=>({...v,comment:e.target.value}))} style={field}/></label><div style={{display:"flex",justifyContent:"flex-end",marginTop:14}}><button disabled={busy||!students.length} style={{border:0,borderRadius:9,padding:"11px 18px",background:"#123f68",color:"white",fontWeight:800}}>{busy?"Enregistrement…":"Enregistrer la note"}</button></div></form>}</section>
        <section style={card}><h2 style={{marginTop:0}}>Emploi du temps · {selected.schoolClass.name}</h2>{classSlots.length?<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10}}>{classSlots.map(slot=><article key={slot.id} style={{padding:13,borderRadius:10,background:"#f7f9fc"}}><strong>{weekdays[slot.dayOfWeek]} · {slot.startTime}–{slot.endTime}</strong><div style={{marginTop:5}}>{slot.subject}{slot.room?` · Salle ${slot.room}`:""}</div></article>)}</div>:<p style={{color:"#667085"}}>L’emploi du temps n’est pas encore publié pour cette classe.</p>}</section>
      </>}
    </>}
  </main>;
}
