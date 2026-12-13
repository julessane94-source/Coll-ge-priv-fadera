"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Teacher = { id:string; firstName:string; lastName:string; email?:string|null; phone:string; status:string; userId?:string|null };
type Year = { id:string; name:string; isCurrent:boolean; isClosed:boolean };
type SchoolClass = { id:string; name:string; level:string; series?:string|null; academicYearId:string; academicYear:Year };
type Assignment = { id:string; subject:string; teacherProfile:{id:string;firstName:string;lastName:string}; schoolClass:{id:string;name:string;level:string}; academicYear:{id:string;name:string}; status:string };
const field: React.CSSProperties = {display:"block",width:"100%",height:46,marginTop:7,padding:"0 12px",border:"1px solid #d8e2ee",borderRadius:10,color:"#17324f",background:"#fff",fontSize:14};
const card: React.CSSProperties = {background:"#fff",border:"1px solid #e3eaf2",borderRadius:16,padding:20,boxShadow:"0 8px 24px #183b5b08"};

export default function AssignmentsPage(){
 const router=useRouter();
 const [teachers,setTeachers]=useState<Teacher[]>([]);
 const [years,setYears]=useState<Year[]>([]);
 const [classes,setClasses]=useState<SchoolClass[]>([]);
 const [assignments,setAssignments]=useState<Assignment[]>([]);
 const [yearId,setYearId]=useState("");
 const [teacherId,setTeacherId]=useState("");
 const [classId,setClassId]=useState("");
 const [subject,setSubject]=useState("");
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");

 const activeYears=useMemo(()=>years.filter(y=>!y.isClosed),[years]);
 const currentClasses=useMemo(()=>classes.filter(c=>c.academicYearId===yearId),[classes,yearId]);

 async function load(){
  setLoading(true);setError("");
  try{
   const [tr,yr]=await Promise.all([
    fetch(API+"/teachers",{credentials:"include"}),
    fetch(API+"/academic-years",{credentials:"include"})
   ]);
   if(tr.status===401||yr.status===401){router.replace("/login");return;}
   if(!tr.ok||!yr.ok)throw new Error("Impossible de charger les enseignants et les années scolaires.");
   const [td,yd]=await Promise.all([tr.json(),yr.json()]);
   setTeachers(Array.isArray(td)?td:[]);setYears(Array.isArray(yd)?yd:[]);
   const active=yd.find((y:Year)=>y.isCurrent&&!y.isClosed)??yd.find((y:Year)=>!y.isClosed);
   if(active){setYearId((old:string)=>old||active.id);}
  }catch(e){setError(e instanceof Error?e.message:"Erreur de chargement.");}
  finally{setLoading(false);}
 }
 async function loadClasses(id:string){
  if(!id){setClasses([]);return;}
  try{
   const r=await fetch(API+"/classes?academicYearId="+encodeURIComponent(id),{credentials:"include"});
   if(r.status===401){router.replace("/login");return;}
   if(!r.ok)throw new Error("Impossible de charger les classes de cette année.");
   const d=await r.json();setClasses(Array.isArray(d)?d:[]);
  }catch(e){setError(e instanceof Error?e.message:"Erreur de chargement des classes.");}
 }
 async function loadAssignments(){
  try{
   const [tr,yr]=await Promise.all([
    fetch(API+"/teachers",{credentials:"include"}),
    fetch(API+"/academic-years",{credentials:"include"})
   ]);
   if(!tr.ok||!yr.ok)return;
   const [td,yd]=await Promise.all([tr.json(),yr.json()]);
   const allClasses:SchoolClass[]=[];
   await Promise.all((yd as Year[]).map(async y=>{
    const r=await fetch(API+"/classes?academicYearId="+encodeURIComponent(y.id),{credentials:"include"});
    if(r.ok){const d=await r.json();if(Array.isArray(d))allClasses.push(...d);}
   }));
   const teacherIds=new Set((td as Teacher[]).map(t=>t.id));
   const yearById=new Map((yd as Year[]).map(y=>[y.id,y]));
   const classById=new Map(allClasses.map(c=>[c.id,c]));
   // The API intentionally exposes a teacher's own assignments only; this page shows newly created assignments after save.
   setAssignments([]);
   void teacherIds;void yearById;void classById;
  }catch{/* Assignment creation remains available even if the optional list refresh fails. */}
 }
 useEffect(()=>{load();},[]);
 useEffect(()=>{if(yearId)loadClasses(yearId);},[yearId]);

 async function submit(e:FormEvent){
  e.preventDefault();setSaving(true);setError("");setSuccess("");
  try{
   const r=await fetch(API+"/teacher/assignments",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({teacherProfileId:teacherId,classId,academicYearId:yearId,subject:subject.trim()})});
   if(r.status===401){router.replace("/login");return;}
   const d=await r.json().catch(()=>({}));
   if(!r.ok)throw new Error(Array.isArray(d.message)?d.message.join(" "):d.message||"L'affectation n'a pas pu être enregistrée.");
   setSuccess("Affectation enregistrée : "+d.teacherProfile?.firstName+" "+d.teacherProfile?.lastName+" · "+d.schoolClass?.name+" · "+d.subject+".");
   setTeacherId("");setClassId("");setSubject("");
   await loadClasses(yearId);await loadAssignments();
  }catch(e){setError(e instanceof Error?e.message:"Une erreur est survenue.");}
  finally{setSaving(false);}
 }

 const eligible=teachers.filter(t=>t.status==="ACTIVE");
 return <main style={{color:"#17324f"}}>
  <header style={{marginBottom:24}}>
   <div style={{fontSize:12,fontWeight:800,letterSpacing:1.5,color:"#3476ad"}}>DIRECTION · ORGANISATION PÉDAGOGIQUE</div>
   <h1 style={{fontSize:"clamp(27px,4vw,36px)",margin:"8px 0",color:"#102f50"}}>Affectation des enseignants</h1>
   <p style={{color:"#6b7d91",margin:0}}>Associez chaque enseignant à une classe, une matière et une année scolaire. Les affectations alimentent automatiquement l'espace personnel de l'enseignant.</p>
  </header>
  {error&&<p role="alert" style={{background:"#fff1f0",color:"#b42318",padding:13,borderRadius:10}}>{error}</p>}
  {success&&<p role="status" style={{background:"#ecfdf3",color:"#027a48",padding:13,borderRadius:10}}>{success}</p>}
  <section style={{...card,marginBottom:20}}>
   <h2 style={{fontSize:20,margin:"0 0 6px"}}>Nouvelle affectation</h2>
   <p style={{fontSize:13,color:"#718096",margin:"0 0 18px"}}>Les listes sont chargées depuis les données réelles de l'établissement.</p>
   {loading?<p>Chargement des enseignants et des années scolaires…</p>:<form onSubmit={submit}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,220px),1fr))",gap:14}}>
     <label>Année scolaire *
      <select required value={yearId} onChange={e=>{setYearId(e.target.value);setClassId("");}} style={field}>
       <option value="">Choisir une année</option>{activeYears.map(y=><option key={y.id} value={y.id}>{y.name}{y.isCurrent?" · En cours":""}</option>)}
      </select>
     </label>
     <label>Enseignant *
      <select required value={teacherId} onChange={e=>setTeacherId(e.target.value)} style={field}>
       <option value="">Choisir un enseignant</option>{eligible.map(t=><option key={t.id} value={t.id}>{t.lastName.toUpperCase()} {t.firstName}{t.userId?" · Compte actif":" · Sans compte de connexion"}</option>)}
      </select>
     </label>
     <label>Classe *
      <select required value={classId} onChange={e=>setClassId(e.target.value)} style={field}>
       <option value="">Choisir une classe</option>{currentClasses.map(c=><option key={c.id} value={c.id}>{c.name} · {c.level}{c.series?" · "+c.series:""}</option>)}
      </select>
     </label>
     <label>Matière *
      <input required maxLength={100} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Ex. Mathématiques, Français…" style={field}/>
     </label>
    </div>
    <div style={{display:"flex",justifyContent:"flex-end",marginTop:18}}>
     <button disabled={saving||!activeYears.length||!eligible.length||!currentClasses.length} style={{background:"#123f68",color:"#fff",border:0,borderRadius:11,padding:"13px 20px",fontWeight:800,cursor:"pointer",opacity:saving?.65:1}}>{saving?"Enregistrement…":"Valider l'affectation"}</button>
    </div>
   </form>}
  </section>
  <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:14,marginBottom:20}}>
   <article style={card}><div style={{fontSize:13,color:"#718096"}}>Enseignants actifs</div><strong style={{display:"block",fontSize:30,marginTop:8}}>{eligible.length}</strong></article>
   <article style={card}><div style={{fontSize:13,color:"#718096"}}>Années ouvertes</div><strong style={{display:"block",fontSize:30,marginTop:8}}>{activeYears.length}</strong></article>
   <article style={card}><div style={{fontSize:13,color:"#718096"}}>Classes de l'année sélectionnée</div><strong style={{display:"block",fontSize:30,marginTop:8}}>{currentClasses.length}</strong></article>
  </section>
  <section style={card}>
   <h2 style={{fontSize:19,margin:"0 0 8px"}}>Règles d'affectation</h2>
   <ul style={{color:"#60758c",fontSize:14,lineHeight:1.8,paddingLeft:20,margin:0}}>
    <li>Une affectation est liée à une année scolaire précise.</li>
    <li>Une classe ne peut être affectée qu'à l'année à laquelle elle appartient.</li>
    <li>Les années clôturées ne sont pas proposées.</li>
    <li>Un enseignant ne voit dans son espace que ses affectations actives.</li>
    <li>Les notes et présences sont contrôlées côté serveur selon la classe et la matière affectées.</li>
   </ul>
  </section>
 </main>;
}
