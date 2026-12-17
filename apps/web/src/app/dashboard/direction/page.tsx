"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type Overview = {
  academicYear: { id: string; name: string; startsAt: string; endsAt: string; isClosed: boolean } | null;
  students: number; classes: number; teachers: number; pendingEnrollments: number;
  attendance: Record<string, number>;
  paymentsToday: { count: number; amount: number };
  classesMissingRollCall: string[]; classesMissingTimetable: string[];
};
type User = { firstName: string; lastName: string; role: string };
const links = [
  { title: "Élèves et inscriptions", desc: "Dossiers, matricules et inscriptions annuelles.", href: "/dashboard/students", icon: "♧", tone: "blue" },
  { title: "Classes et planning", desc: "Organisation des classes et années scolaires.", href: "/dashboard/classes", icon: "▦", tone: "violet" },
  { title: "Appel et absences", desc: "Feuilles d’appel et suivi des absences.", href: "/dashboard/attendance", icon: "✓", tone: "green" },
  { title: "Finances et caisse", desc: "Mensualités, paiements et soldes individuels.", href: "/dashboard/finance", icon: "₣", tone: "amber" },
  { title: "Affectations", desc: "Classes et matières confiées aux enseignants.", href: "/dashboard/assignments", icon: "⌘", tone: "violet" },
  { title: "Comptes du personnel", desc: "Identifiants, accès et réinitialisation sécurisée.", href: "/dashboard/accounts", icon: "⌑", tone: "blue" }
];
const empty: Overview = { academicYear: null, students: 0, classes: 0, teachers: 0, pendingEnrollments: 0, attendance: {}, paymentsToday: { count: 0, amount: 0 }, classesMissingRollCall: [], classesMissingTimetable: [] };

export default function DirectionDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [overview, setOverview] = useState<Overview>(empty);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    try {
      const response = await fetch(API + "/dashboard/overview", { credentials: "include", cache: "no-store" });
      if (response.status === 401) { router.replace("/login"); return; }
      if (response.status === 403) { router.replace("/dashboard"); return; }
      if (!response.ok) throw new Error("Les indicateurs n’ont pas pu être chargés.");
      setOverview(await response.json()); setError(""); setUpdatedAt(new Date());
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    finally { setLoading(false); setRefreshing(false); }
  }, [router]);

  useEffect(() => {
    let alive = true;
    fetch(API + "/auth/me", { credentials: "include" }).then(async r => {
      if (r.status === 401) { router.replace("/login"); return null; }
      if (!r.ok) throw new Error("Session indisponible.");
      return r.json();
    }).then(d => {
      if (!alive || !d?.user) return;
      if (d.user.role !== "PRINCIPAL") { router.replace("/dashboard"); return; }
      setUser(d.user); void refresh();
    }).catch(() => { if (alive) router.replace("/login"); });
    return () => { alive = false; };
  }, [router, refresh]);
  useEffect(() => { if (!user) return; const timer = window.setInterval(() => refresh(true), 60_000); return () => window.clearInterval(timer); }, [user, refresh]);

  const card: React.CSSProperties = { background: "#fff", border: "1px solid #e9e5ef", borderRadius: 18, padding: 18, boxShadow: "0 12px 30px rgba(38,25,61,.045)" };
  const money = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(overview.paymentsToday.amount);
  const alerts = [
    ...(overview.pendingEnrollments ? [{ label: `${overview.pendingEnrollments} inscription(s) à vérifier`, href: "/dashboard/students", tone: "amber" }] : []),
    ...(overview.classesMissingRollCall.length ? [{ label: `${overview.classesMissingRollCall.length} classe(s) sans appel aujourd’hui`, detail: overview.classesMissingRollCall.slice(0, 4).join(" · "), href: "/dashboard/attendance", tone: "red" }] : []),
    ...(overview.classesMissingTimetable.length ? [{ label: `${overview.classesMissingTimetable.length} classe(s) sans emploi du temps`, detail: overview.classesMissingTimetable.slice(0, 4).join(" · "), href: "/dashboard/timetable", tone: "violet" }] : [])
  ];

  if (!user) return <main className="direction-loading">Ouverture de votre espace Direction…</main>;
  return <main className="direction-dashboard">
    <header className="direction-hero">
      <div><span className="direction-kicker">COLLÈGE PRIVÉ FODÉ FADERA · SÉDHIOU</span><h1>Bonjour {user.firstName}</h1><p>Votre établissement, en un coup d’œil.</p></div>
      <div className="direction-hero-meta"><span className="direction-year-pill">◷ &nbsp;{overview.academicYear?.name ?? "Aucune année active"}</span><button onClick={() => refresh()} disabled={refreshing} className="direction-refresh">{refreshing ? "Actualisation…" : "↻ Actualiser"}</button></div>
    </header>

    <section aria-label="Indicateurs de l'établissement" className="direction-metrics">
      {[
        { label: "Élèves inscrits", value: overview.students, foot: "Année scolaire en cours", icon: "♧", tone: "blue", href: "/dashboard/students" },
        { label: "Classes actives", value: overview.classes, foot: "Organisation de l’année", icon: "▦", tone: "violet", href: "/dashboard/classes" },
        { label: "Enseignants affectés", value: overview.teachers, foot: "Avec au moins une classe", icon: "♙", tone: "green", href: "/dashboard/assignments" },
        { label: "Encaissements du jour", value: `${money} F`, foot: `${overview.paymentsToday.count} paiement(s) enregistré(s)`, icon: "₣", tone: "amber", href: "/dashboard/finance" }
      ].map(metric => <Link key={metric.label} href={metric.href} className="direction-metric" style={card}>
        <div className={`direction-metric-icon ${metric.tone}`}>{metric.icon}</div><span>{metric.label}</span><strong>{loading ? "—" : metric.value}</strong><small>{metric.foot}</small>
      </Link>)}
    </section>

    {error && <div role="alert" className="direction-error">{error} <button onClick={() => refresh()}>Réessayer</button></div>}
    {!loading && !overview.academicYear && <div className="direction-notice">Aucune année scolaire n’est définie comme année en cours. Créez ou activez une année pour alimenter ces indicateurs.</div>}

    <section className="direction-lower-grid">
      <div className="direction-panel" style={card}>
        <div className="direction-panel-heading"><div><span className="direction-kicker">À SUIVRE</span><h2>Actions de la journée</h2></div><span className="direction-date">{new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</span></div>
        {loading ? <p className="direction-muted">Chargement des indicateurs…</p> : alerts.length === 0 ? <div className="direction-all-clear"><span>✓</span><div><strong>Tout est à jour</strong><p>Aucune inscription en attente ni classe sans appel ou planning signalée.</p></div></div> : <div className="direction-alert-list">{alerts.map(alert => <Link href={alert.href} key={alert.label} className={`direction-alert ${alert.tone}`}><span className="direction-alert-dot"/><span><strong>{alert.label}</strong>{alert.detail && <small>{alert.detail}</small>}</span><b>→</b></Link>)}</div>}
        <div className="direction-attendance-strip"><div><span>Présents</span><strong>{loading ? "—" : overview.attendance.PRESENT ?? 0}</strong></div><div><span>Absents</span><strong>{loading ? "—" : overview.attendance.ABSENT ?? 0}</strong></div><div><span>Retards</span><strong>{loading ? "—" : overview.attendance.LATE ?? 0}</strong></div><Link href="/dashboard/attendance">Voir les appels →</Link></div>
      </div>
      <aside className="direction-panel direction-quick-panel" style={card}>
        <div className="direction-panel-heading"><div><span className="direction-kicker">ACCÈS RAPIDE</span><h2>Modules de gestion</h2></div></div>
        <div className="direction-quick-links">{links.map(item => <Link href={item.href} key={item.href} className="direction-quick-link"><span className={`direction-quick-icon ${item.tone}`}>{item.icon}</span><span><strong>{item.title}</strong><small>{item.desc}</small></span><b>↗</b></Link>)}</div>
      </aside>
    </section>
    <footer className="direction-footnote">{updatedAt ? `Données actualisées à ${updatedAt.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · actualisation automatique chaque minute` : "Les indicateurs sont chargés depuis les données scolaires de l’établissement."}</footer>

    <style jsx>{`
      .direction-dashboard{max-width:1320px;margin:auto;color:#201a2a}.direction-loading{padding:50px;color:#746d82}.direction-hero{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;padding:30px 32px;margin-bottom:20px;border-radius:24px;color:white;background:radial-gradient(ellipse at 90% 0%,#b394eb 0,transparent 42%),linear-gradient(125deg,#24143e,#50317f 67%,#7450b6);box-shadow:0 20px 48px #3b236826}.direction-kicker{display:block;font-size:10px;font-weight:900;letter-spacing:.16em;color:#8e73bf}.direction-hero .direction-kicker{color:#e4d8fa}.direction-hero h1{font-size:clamp(29px,4vw,40px);margin:12px 0 5px;letter-spacing:-.055em}.direction-hero p{margin:0;color:#e2d9f0}.direction-hero-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.direction-year-pill,.direction-refresh{border:1px solid #ffffff46;border-radius:12px;padding:11px 14px;background:#ffffff14;color:white;font-size:12px;font-weight:800}.direction-refresh{cursor:pointer}.direction-refresh:hover{background:#ffffff25}.direction-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:16px}.direction-metric{display:grid;grid-template-columns:42px 1fr;column-gap:12px;align-items:center;color:inherit;text-decoration:none;transition:transform .18s ease,border-color .18s ease}.direction-metric:hover{transform:translateY(-2px);border-color:#cab9e7}.direction-metric-icon{grid-row:span 3;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font-size:19px}.direction-metric-icon.blue,.direction-quick-icon.blue{background:#eaf2ff;color:#3476bd}.direction-metric-icon.violet,.direction-quick-icon.violet{background:#f0eafd;color:#7048b5}.direction-metric-icon.green,.direction-quick-icon.green{background:#e7f7ef;color:#16845b}.direction-metric-icon.amber,.direction-quick-icon.amber{background:#fff3db;color:#b7791f}.direction-metric>span{font-size:12px;color:#746d82}.direction-metric strong{font-size:25px;letter-spacing:-.04em;color:#2a2140}.direction-metric small{font-size:10px;color:#9991a5}.direction-lower-grid{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(330px,.88fr);gap:15px}.direction-panel{min-width:0}.direction-panel-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}.direction-panel-heading h2{font-size:19px;color:#2a2140;margin:6px 0 0;letter-spacing:-.04em}.direction-date{font-size:11px;color:#81798d;padding-top:16px;text-transform:capitalize}.direction-muted{font-size:13px;color:#746d82}.direction-all-clear{display:flex;align-items:center;gap:13px;padding:16px;border-radius:14px;background:#effaf4;color:#126847}.direction-all-clear>span{width:32px;height:32px;display:grid;place-items:center;border-radius:10px;background:#d5f1e1;font-weight:900}.direction-all-clear p{font-size:12px;color:#4e7766;margin:5px 0 0}.direction-alert-list{display:grid;gap:8px}.direction-alert{display:flex;align-items:center;gap:10px;border-radius:12px;padding:11px 12px;text-decoration:none;color:#31283e;background:#fbf9fd}.direction-alert strong{font-size:12px}.direction-alert small{display:block;color:#81798d;font-size:10px;margin-top:4px}.direction-alert b{margin-left:auto;color:#8b7e9f}.direction-alert-dot{width:8px;height:8px;border-radius:50%;background:#8d69ca;flex:none}.direction-alert.red .direction-alert-dot{background:#d85d65}.direction-alert.amber .direction-alert-dot{background:#d39b36}.direction-attendance-strip{display:flex;align-items:center;gap:16px;flex-wrap:wrap;border-top:1px solid #f0edf4;margin-top:17px;padding-top:14px}.direction-attendance-strip div{display:grid;gap:3px}.direction-attendance-strip span{color:#81798d;font-size:10px}.direction-attendance-strip strong{color:#34294a;font-size:15px}.direction-attendance-strip>a{margin-left:auto;color:#67479e;font-size:11px;font-weight:800}.direction-quick-links{display:grid}.direction-quick-link{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #f2eff5;color:inherit;text-decoration:none}.direction-quick-icon{width:34px;height:34px;border-radius:11px;display:grid;place-items:center}.direction-quick-link strong{display:block;font-size:12px}.direction-quick-link small{display:block;color:#81798d;font-size:10px;margin-top:3px}.direction-quick-link>b{color:#9a8cac;font-size:13px}.direction-error,.direction-notice{padding:12px 14px;margin:12px 0;border-radius:12px;background:#fff2f1;color:#ad3434;font-size:13px}.direction-notice{background:#fff8e8;color:#795b18}.direction-error button{margin-left:10px;border:0;background:transparent;color:inherit;text-decoration:underline;font-weight:800}.direction-footnote{text-align:right;color:#938b9e;font-size:10px;margin-top:14px}@media(max-width:1000px){.direction-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.direction-lower-grid{grid-template-columns:1fr}}@media(max-width:520px){.direction-hero{padding:23px 20px}.direction-hero-meta{width:100%}.direction-year-pill{flex:1}.direction-metrics{gap:9px}.direction-metric{padding:13px!important;grid-template-columns:34px 1fr;column-gap:8px}.direction-metric-icon{width:34px;height:34px}.direction-metric strong{font-size:21px}.direction-metric small{font-size:9px}.direction-panel{padding:15px!important}.direction-footnote{text-align:left}}
    `}</style>
  </main>;
}
