"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Payment = {id:string;amount:string;receiptNumber:string;paidAt:string;fee:{label:string}};
type Child = {relation:string;student:{id:string;matricule:string;firstName:string;lastName:string;enrollments:Array<{academicYear:{name:string};schoolClass:{name:string;level:string}}>;payments:Payment[]}};
export default function ParentPage(){
 const router=useRouter();
 const [data,setData]=useState<{parent:{firstName:string;lastName:string;phone:string};children:Child[]}|null>(null);
 const [error,setError]=useState("");
 useEffect(()=>{fetch(API_URL+"/parent/portal",{credentials:"include"}).then(async r=>{if(r.status===401){router.replace("/login");return;}const d=await r.json();if(!r.ok)throw new Error(d.message||"Chargement impossible.");setData(d);}).catch(e=>setError(e.message));},[router]);
 return <main style={{minHeight:"100vh",background:"#f3f6fa",padding:24,color:"#17324f"}}><div style={{maxWidth:900,margin:"auto"}}><header style={{background:"#12345b",color:"white",padding:24,borderRadius:14}}><div style={{fontSize:11,letterSpacing:2}}>COLLÈGE PRIVÉ FODÉ FADERA · SÉDHIOU</div><h1 style={{margin:"8px 0"}}>Espace parent</h1>{data&&<p style={{margin:0}}>Bienvenue, {data.parent.firstName} {data.parent.lastName} · {data.parent.phone}</p>}</header>{error&&<p role="alert" style={{background:"#fee4e2",padding:14,borderRadius:8}}>{error}</p>}<h2>Mes enfants</h2>{!data?<p>Chargement...</p>:data.children.length===0?<p>Aucun élève associé à ce compte.</p>:data.children.map(({student,relation})=><article key={student.id} style={{background:"white",padding:20,borderRadius:12,marginBottom:14,border:"1px solid #e3eaf2"}}><h3 style={{margin:"0 0 6px"}}>{student.firstName} {student.lastName}</h3><p>Matricule : <strong>{student.matricule}</strong> · {relation}</p>{student.enrollments.map(e=><p key={e.academicYear.name}>Classe : {e.schoolClass.name} ({e.schoolClass.level}) · Année : {e.academicYear.name}</p>)}<h4>Historique des paiements</h4>{student.payments.length===0?<p>Aucun paiement enregistré.</p>:student.payments.map(p=><p key={p.id}>{p.fee.label} · {Number(p.amount).toLocaleString("fr-FR")} F CFA · Reçu {p.receiptNumber}</p>)}<p style={{color:"#667085",fontSize:13}}>Les notes, bulletins et absences seront ajoutés à cet espace dans le module pédagogique.</p></article>)}</div></main>;
}
