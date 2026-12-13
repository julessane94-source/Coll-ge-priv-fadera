"use client";
import {FormEvent,useEffect,useMemo,useState} from "react";
import {useRouter} from "next/navigation";
const API=process.env.NEXT_PUBLIC_API_URL??"http://localhost:4000/api";
type Cls={id:string;name:string;level:string;academicYearId:string;academicYear:{name:string}};
type Student={id:string;matricule:string;firstName:string;lastName:string;payments:Array<{id:string;amount:string;receiptNumber:string;paidAt:string;fee:{label:string}} >};
type Fee={id:string;label:string;amount:string;remaining:number;schoolClass:{name:string};academicYear:{name:string}};
const money=(v:number|string)=>Number(v||0).toLocaleString("fr-FR")+" F CFA";
export default function FinancePage(){
 const router=useRouter();const [classes,setClasses]=useState<Cls[]>([]);const [students,setStudents]=useState<Student[]>([]);const [fees,setFees]=useState<Fee[]>([]);
 const [classId,setClassId]=useState("");const [paymentClassId,setPaymentClassId]=useState("");const [error,setError]=useState("");const [notice,setNotice]=useState("");const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);
 const [fee,setFee]=useState({label:"Mensualité",amount:"",classId:"",academicYearId:"",dueDate:""});const [payment,setPayment]=useState({studentId:"",feeId:"",amount:"",method:"Espèces"});
 const studentsForPayment=students;
 async function load(selectedClass=classId){
  setLoading(true);setError("");
  try{const [cr,fr]=await Promise.all([fetch(API+"/classes",{credentials:"include"}),fetch(API+"/finance"+(selectedClass?"?classId="+encodeURIComponent(selectedClass):""),{credentials:"include"})]);
   if(cr.status===401||fr.status===401){router.replace("/login");return;}
   if(!cr.ok||!fr.ok)throw new Error("Chargement des données financières impossible.");
   const [c,f]=await Promise.all([cr.json(),fr.json()]);setClasses(c);setStudents(f.students);setFees(f.fees);
   if(!fee.classId&&c.length){setFee(v=>({...v,classId:c[0].id,academicYearId:c[0].academicYearId}));}
   if(!paymentClassId&&c.length){setPaymentClassId(c[0].id);setClassId(c[0].id);const scoped=await fetch(API+"/finance?classId="+encodeURIComponent(c[0].id),{credentials:"include"});if(scoped.ok){const scopedData=await scoped.json();setStudents(scopedData.students);setFees(scopedData.fees);}}
  }catch(e){setError(e instanceof Error?e.message:"Erreur de chargement.");}finally{setLoading(false);}
 }
 useEffect(()=>{load("");},[]);
 async function changeClass(id:string){setClassId(id);setPaymentClassId(id);setClassId(id);setPayment({studentId:"",feeId:"",amount:"",method:"Espèces"});await load(id);}
 async function changePaymentClass(id:string){
  setPaymentClassId(id);setPayment({studentId:"",feeId:"",amount:"",method:"Espèces"});
  setLoading(true);setError("");
  try{const r=await fetch(API+"/finance"+(id?"?classId="+encodeURIComponent(id):""),{credentials:"include"});if(r.status===401){router.replace("/login");return;}if(!r.ok)throw new Error("Impossible de charger les dossiers de cette classe.");const d=await r.json();setStudents(d.students);setFees(d.fees);}
  catch(e){setError(e instanceof Error?e.message:"Erreur de chargement.");}finally{setLoading(false);}
 }
 async function send(e:FormEvent,endpoint:string,payload:unknown,msg:string){e.preventDefault();setBusy(true);setError("");setNotice("");try{const r=await fetch(API+endpoint,{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(Array.isArray(d.message)?d.message.join(" "):d.message||"Enregistrement impossible.");setNotice(msg);await load(classId);if(paymentClassId){const scoped=await fetch(API+"/finance?classId="+encodeURIComponent(paymentClassId),{credentials:"include"});if(scoped.ok){const scopedData=await scoped.json();setStudents(scopedData.students);setFees(scopedData.fees);}}}catch(e){setError(e instanceof Error?e.message:"Erreur.");}finally{setBusy(false);}}
 const field={display:"block",width:"100%",height:46,marginTop:7,padding:"0 12px",border:"1px solid #d8e2ee",borderRadius:10,color:"#172b44",background:"#fff",fontSize:14} as const;
 const card={background:"#fff",padding:22,border:"1px solid #e5ebf2",borderRadius:18,boxShadow:"0 8px 24px #183b5b08"} as const;
 const payStudents=studentsForPayment;
 const selectedFee=fees.find(f=>f.id===payment.feeId);
 return <main style={{color:"#17324f"}}>
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:16,flexWrap:"wrap",marginBottom:24}}>
   <div><div style={{fontSize:12,fontWeight:800,letterSpacing:1.5,color:"#3476ad"}}>GESTION FINANCIÈRE</div><h1 style={{fontSize:32,lineHeight:1.15,margin:"8px 0",color:"#102f50"}}>Mensualités & paiements</h1><p style={{color:"#6b7d91",margin:0}}>Suivez les frais, encaissements et reçus classe par classe.</p></div>
   <div style={{background:"#eaf3fc",padding:"10px 14px",borderRadius:12,color:"#225c8e",fontWeight:700,fontSize:13}}>Paiement par classe</div>
  </div>
  {error&&<p role="alert" style={{background:"#fff1f0",color:"#b42318",border:"1px solid #ffd5d2",padding:13,borderRadius:10}}>{error}</p>}
  {notice&&<p role="status" style={{background:"#ecfdf3",color:"#027a48",border:"1px solid #abefc6",padding:13,borderRadius:10}}>{notice}</p>}
  <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,330px),1fr))",gap:18,marginTop:18}}>
   <form onSubmit={e=>send(e,"/finance/fees",{...fee,amount:Number(fee.amount)},"Échéance créée pour la classe.")} style={card}>
    <div style={{fontSize:12,fontWeight:800,color:"#3476ad",letterSpacing:1}}>01 · CRÉER UNE ÉCHÉANCE</div><h2 style={{fontSize:20,margin:"8px 0 18px"}}>Frais de scolarité</h2>
    <label>Libellé<input required value={fee.label} onChange={e=>setFee(v=>({...v,label:e.target.value}))} style={field}/></label>
    <label style={{display:"block",marginTop:13}}>Montant (FCFA)<input required type="number" min="1" value={fee.amount} onChange={e=>setFee(v=>({...v,amount:e.target.value}))} style={field}/></label>
    <label style={{display:"block",marginTop:13}}>Classe<select required value={fee.classId} onChange={e=>{const c=classes.find(x=>x.id===e.target.value);setFee(v=>({...v,classId:e.target.value,academicYearId:c?.academicYearId||""}));}} style={field}><option value="">Choisir une classe</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.academicYear.name}</option>)}</select></label>
    <label style={{display:"block",marginTop:13}}>Date limite<input required type="date" value={fee.dueDate} onChange={e=>setFee(v=>({...v,dueDate:e.target.value}))} style={field}/></label>
    <button disabled={busy||!classes.length} style={button}>{busy?"Traitement…":"Créer l’échéance"}</button>
   </form>
   <form onSubmit={e=>send(e,"/finance/payments",{...payment,amount:Number(payment.amount)},"Paiement enregistré. Reçu généré.")} style={card}>
    <div style={{fontSize:12,fontWeight:800,color:"#16866b",letterSpacing:1}}>02 · ENCAISSER UN PAIEMENT</div><h2 style={{fontSize:20,margin:"8px 0 18px"}}>Sélectionner une classe</h2>
    <label>Classe<select required value={paymentClassId} onChange={e=>changePaymentClass(e.target.value)} style={field}><option value="">Choisir une classe</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.academicYear.name}</option>)}</select></label>
    <label style={{display:"block",marginTop:13}}>Élève<select required value={payment.studentId} onChange={e=>setPayment(v=>({...v,studentId:e.target.value,feeId:"",amount:""}))} style={field}><option value="">Choisir un élève de cette classe</option>{payStudents.map(s=><option key={s.id} value={s.id}>{s.lastName} {s.firstName} · {s.matricule}</option>)}</select></label>
    <label style={{display:"block",marginTop:13}}>Échéance de cette classe<select required value={payment.feeId} onChange={e=>setPayment(v=>({...v,feeId:e.target.value,amount:""}))} style={field}><option value="">Choisir une échéance</option>{fees.map(f=><option key={f.id} value={f.id}>{f.label} · Solde {money(f.remaining)}</option>)}</select></label>
    {selectedFee&&<div style={{marginTop:10,padding:12,borderRadius:10,background:"#f1f7fc",fontSize:13,color:"#48617a"}}>Solde restant : <strong style={{color:"#12345b"}}>{money(selectedFee.remaining)}</strong></div>}
    <label style={{display:"block",marginTop:13}}>Montant reçu (FCFA)<input required type="number" min="1" max={selectedFee?.remaining} value={payment.amount} onChange={e=>setPayment(v=>({...v,amount:e.target.value}))} style={field}/></label>
    <label style={{display:"block",marginTop:13}}>Mode de paiement<select value={payment.method} onChange={e=>setPayment(v=>({...v,method:e.target.value}))} style={field}><option>Espèces</option><option>Wave</option><option>Orange Money</option><option>Virement</option><option>Chèque</option></select></label>
    <button disabled={busy||!payment.studentId||!payment.feeId||!payment.amount||Number(payment.amount)<=0||Number(payment.amount)>(selectedFee?.remaining??0)} style={{...button,background:"#087c65"}}>{busy?"Enregistrement…":"Valider et générer le reçu"}</button>
   </form>
  </section>
  <section style={{...card,marginTop:22}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><h2 style={{margin:"0 0 5px",fontSize:20}}>Échéances et soldes</h2><p style={{margin:0,color:"#718096",fontSize:13}}>Filtrer les frais par classe.</p></div><select value={classId} onChange={e=>changeClass(e.target.value)} style={{...field,width:"min(100%,280px)",marginTop:0}}><option value="">Toutes les classes</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name} · {c.academicYear.name}</option>)}</select></div>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12,margin:"18px 0"}}><div style={stat}><small>Échéances affichées</small><strong>{fees.length}</strong></div><div style={stat}><small>Élèves dans la sélection</small><strong>{students.length}</strong></div><div style={stat}><small>Solde total restant</small><strong>{money(fees.reduce((n,f)=>n+f.remaining,0))}</strong></div></div>
   <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:560}}><thead><tr>{["Échéance","Classe","Année","Montant","Solde restant"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{loading?<tr><td colSpan={5} style={td}>Chargement…</td></tr>:fees.length===0?<tr><td colSpan={5} style={{...td,textAlign:"center",color:"#8291a3"}}>Aucune échéance pour cette sélection.</td></tr>:fees.map(f=><tr key={f.id}><td style={td}><strong>{f.label}</strong></td><td style={td}>{f.schoolClass.name}</td><td style={td}>{f.academicYear.name}</td><td style={td}>{money(f.amount)}</td><td style={td}>{money(f.remaining)}</td></tr>)}</tbody></table></div>
  </section>
  <section style={{...card,marginTop:22}}><h2 style={{margin:"0 0 16px",fontSize:20}}>Historique des paiements</h2><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:540}}><thead><tr>{["Élève","Matricule","Libellé","Montant","Reçu"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{students.flatMap(s=>s.payments.map(p=><tr key={p.id}><td style={td}>{s.lastName} {s.firstName}</td><td style={td}>{s.matricule}</td><td style={td}>{p.fee.label}</td><td style={td}>{money(p.amount)}</td><td style={td}>{p.receiptNumber}</td></tr>))}</tbody></table></div></section>
 </main>;
}
const th={textAlign:"left" as const,padding:"13px 12px",background:"#f4f7fb",fontSize:12,color:"#52677e",whiteSpace:"nowrap" as const};
const td={padding:"14px 12px",borderTop:"1px solid #edf1f6",fontSize:13,color:"#344b63"};
const button={marginTop:18,width:"100%",padding:14,background:"#123f68",color:"white",border:0,borderRadius:11,fontWeight:800,fontSize:14,cursor:"pointer"};
const stat={padding:14,background:"#f6f9fc",borderRadius:12,border:"1px solid #e7edf4",display:"grid",gap:6};
