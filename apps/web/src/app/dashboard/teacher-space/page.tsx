"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Assignment = {
  id: string;
  subject: string;
  schoolClass: { id: string; name: string; level?: string | null; series?: string | null };
  academicYear: { id: string; name: string; isCurrent: boolean; isClosed: boolean };
};

export default function TeacherSpacePage() {
  const router = useRouter();
  const [items, setItems] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(API + "/school/teacher/assignments", { credentials: "include" })
      .then(async response => {
        if (response.status === 401) { router.replace("/login"); return []; }
        if (!response.ok) throw new Error("Impossible de charger vos affectations.");
        return response.json();
      })
      .then(data => { if (active && Array.isArray(data)) setItems(data); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Erreur de chargement."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  const current = items.filter(item => item.academicYear.isCurrent && !item.academicYear.isClosed);
  const archived = items.filter(item => !current.some(active => active.id === item.id));
  const card = { background: "#fff", border: "1px solid #e3eaf2", borderRadius: 16, padding: 20, boxShadow: "0 8px 24px #183b5b08" } as const;

  return <main style={{ color: "#17324f" }}>
    <header style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.5, color: "#3476ad" }}>ESPACE PÉDAGOGIQUE PERSONNEL</div>
      <h1 style={{ fontSize: "clamp(27px,4vw,36px)", margin: "8px 0", color: "#102f50" }}>Mes classes et mes matières</h1>
      <p style={{ color: "#6b7d91", margin: 0 }}>Seules les affectations validées par la Direction apparaissent dans cet espace.</p>
    </header>
    {error && <p role="alert" style={{ background: "#fff1f0", color: "#b42318", padding: 13, borderRadius: 10 }}>{error}</p>}
    {loading ? <section style={card}>Chargement de vos affectations…</section> : <>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14, marginBottom: 22 }}>
        <article style={card}><div style={{ color: "#6b7d91", fontSize: 13 }}>Affectations actives</div><strong style={{ display: "block", fontSize: 30, marginTop: 8 }}>{current.length}</strong></article>
        <article style={card}><div style={{ color: "#6b7d91", fontSize: 13 }}>Classes actuelles</div><strong style={{ display: "block", fontSize: 30, marginTop: 8 }}>{new Set(current.map(x => x.schoolClass.id)).size}</strong></article>
        <article style={card}><div style={{ color: "#6b7d91", fontSize: 13 }}>Matières enseignées</div><strong style={{ display: "block", fontSize: 30, marginTop: 8 }}>{new Set(current.map(x => x.subject.toLocaleLowerCase())).size}</strong></article>
      </section>
      <h2 style={{ fontSize: 20, margin: "0 0 13px" }}>Année scolaire en cours</h2>
      {current.length === 0 ? <section style={{ ...card, color: "#64748b" }}>Aucune affectation active n'est encore enregistrée. Contactez la Direction ou le responsable pédagogique pour faire valider vos classes et matières.</section> :
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))", gap: 14 }}>
          {current.map(item => <article key={item.id} style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#1d6b55", background: "#e9f7f0", padding: "6px 9px", borderRadius: 99 }}>AFFECTATION ACTIVE</span>
              <span style={{ color: "#718096", fontSize: 11 }}>{item.academicYear.name}</span>
            </div>
            <h3 style={{ fontSize: 21, margin: "16px 0 5px", color: "#12345b" }}>{item.schoolClass.name}</h3>
            <p style={{ color: "#60758c", margin: "0 0 14px", fontSize: 13 }}>{[item.schoolClass.level, item.schoolClass.series].filter(Boolean).join(" · ") || "Classe"}</p>
            <div style={{ borderTop: "1px solid #edf1f6", paddingTop: 13 }}>
              <div style={{ fontSize: 11, color: "#718096", fontWeight: 700 }}>MATIÈRE</div>
              <strong style={{ display: "block", marginTop: 5, fontSize: 16 }}>{item.subject}</strong>
            </div>
          </article>)}
        </section>}
      {archived.length > 0 && <><h2 style={{ fontSize: 20, margin: "28px 0 13px" }}>Autres années</h2><section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 12 }}>{archived.map(item => <article key={item.id} style={{ ...card, padding: 16 }}><strong>{item.schoolClass.name} · {item.subject}</strong><p style={{ margin: "6px 0 0", color: "#718096", fontSize: 13 }}>{item.academicYear.name}</p></article>)}</section></>}
    </>}
  </main>;
}
