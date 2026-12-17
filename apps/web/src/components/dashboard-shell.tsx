"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type SessionUser = { role: string; firstName?: string; lastName?: string };

const common = [{ label: "Vue d'ensemble", href: "/dashboard", icon: "⌂" }];
const direction = [
  { title: "PILOTAGE", items: common.concat([
    { label: "Élèves & inscriptions", href: "/dashboard/students", icon: "♧" },
    { label: "Classes", href: "/dashboard/classes", icon: "▦" },
    { label: "Appel & présences", href: "/dashboard/attendance", icon: "✓" },
    { label: "Progression scolaire", href: "/dashboard/progression", icon: "↗" },
    { label: "Années scolaires", href: "/dashboard/academic-years", icon: "◷" }
  ])},
  { title: "ADMINISTRATION", items: [
    { label: "Parents & responsables", href: "/dashboard/guardians", icon: "♡" },
    { label: "Finances", href: "/dashboard/finance", icon: "₣" },
    { label: "Personnel", href: "/dashboard/teachers", icon: "♙" },
    { label: "Comptes personnel", href: "/dashboard/accounts", icon: "⌑" },
    { label: "Affectations", href: "/dashboard/assignments", icon: "⌘" }
  ]}
];
const superAdmin = [
  { title: "GOUVERNANCE", items: common.concat([
    { label: "Vue Direction", href: "/dashboard/direction", icon: "▣" },
    { label: "Appel & présences", href: "/dashboard/attendance", icon: "✓" },
    { label: "Comptes & rôles", href: "/dashboard/teachers", icon: "♙" }
  ])},
  { title: "CONFIGURATION", items: [
    { label: "Établissement & classes", href: "/dashboard/classes", icon: "▦" },
    { label: "Années scolaires", href: "/dashboard/academic-years", icon: "◷" }
  ]}
];
const teacher = [
  { title: "MON ESPACE", items: [
    { label: "Tableau de bord", href: "/dashboard/teacher-home", icon: "⌂" },
    { label: "Mes classes et matières", href: "/dashboard/teacher-space", icon: "▦" },
    { label: "Mes évaluations", href: "/dashboard/teacher-evaluations", icon: "✎" },
    { label: "Appel & présences", href: "/dashboard/attendance", icon: "✓" }
  ]}
];
const parent = [{ title: "ESPACE FAMILLE", items: [{ label: "Suivi de mes enfants", href: "/dashboard/parent-space", icon: "♡" }] }];
const student = [{ title: "MON ESPACE", items: [{ label: "Mes résultats et présences", href: "/dashboard/student-space", icon: "✎" }] }];
const financier = [{ title: "GESTION FINANCIÈRE", items: [
  { label: "Tableau de bord", href: "/dashboard/workspace", icon: "⌂" },
  { label: "Frais et paiements", href: "/dashboard/finance", icon: "₣" }
]}];
const staff = [
  { title: "MON ESPACE", items: common.concat([
    { label: "Mon espace de travail", href: "/dashboard/workspace", icon: "▦" }
  ])}
];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    let active = true;
    fetch(API + "/auth/me", { credentials: "include" }).then(async r => {
      if (r.status === 401) { router.replace("/login"); return null; }
      if (!r.ok) throw new Error("Session indisponible");
      return r.json();
    }).then(d => { if (active && d?.user) setUser(d.user); }).catch(() => {});
    return () => { active = false; };
  }, [router]);
  const groups = useMemo(() => {
    if (user?.role === "SUPER_ADMIN") return superAdmin;
    if (user?.role === "PRINCIPAL") return direction;
    if (user?.role === "ENSEIGNANT") return teacher;
    if (user?.role === "PARENT") return parent;
    if (user?.role === "ELEVE") return student;
    if (user?.role === "FINANCIER") return financier;
  if (user?.role === "SURVEILLANT_GENERAL") return [{ title: "VIE SCOLAIRE", items: [
      { label: "Tableau de bord", href: "/dashboard/workspace", icon: "⌂" },
      ...(
        { label: "Emploi du temps", href: "/dashboard/timetable", icon: "◷" },
        { label: "Élèves & inscriptions", href: "/dashboard/students", icon: "♧" },
        { label: "Classes", href: "/dashboard/classes", icon: "▦" },
        { label: "Bulletins / relevés", href: "/dashboard/bulletins", icon: "▤" }
      ),
      { label: "Appel & présences", href: "/dashboard/attendance", icon: "✓" },
      { label: "Bulletins / relevés", href: "/dashboard/bulletins", icon: "▤" }
  ] }];
    if (user?.role === "SECRETARIAT") return [{ title: "SECRÉTARIAT", items: [
      { label: "Tableau de bord", href: "/dashboard/workspace", icon: "⌂" },
      { label: "Élèves & inscriptions", href: "/dashboard/students", icon: "♧" },
      { label: "Parents & responsables", href: "/dashboard/guardians", icon: "♡" },
      { label: "Classes", href: "/dashboard/classes", icon: "▦" }
    ]}];
    if (user?.role === "RESPONSABLE_PEDAGOGIQUE") return [{ title: "SUIVI PÉDAGOGIQUE", items: [
      { label: "Tableau de bord", href: "/dashboard/workspace", icon: "⌂" },
      { label: "Progression scolaire", href: "/dashboard/progression", icon: "↗" },
      { label: "Affectations", href: "/dashboard/assignments", icon: "⌘" },
      { label: "Bulletins / relevés", href: "/dashboard/bulletins", icon: "▤" },
      { label: "Classes", href: "/dashboard/classes", icon: "▦" }
    ]}];
    if (user?.role === "FINANCIER") return financier;
    if (user?.role === "BIBLIOTHECAIRE") return [{ title: "BIBLIOTHÈQUE", items: [
      { label: "Tableau de bord", href: "/dashboard/workspace", icon: "⌂" }
    ]}];
    return [];
  }, [user]);
  const title = user?.role === "SUPER_ADMIN" ? "Console Super administrateur" : user?.role === "PRINCIPAL" ? "Espace Direction" : user?.role === "ENSEIGNANT" ? "Espace Enseignant" : user?.role === "PARENT" ? "Espace Parent" : user?.role === "ELEVE" ? "Espace Élève" : user?.role === "FINANCIER" ? "Espace Financier" : user?.role === "SURVEILLANT_GENERAL" ? "Espace Vie scolaire" : user?.role === "SECRETARIAT" ? "Espace Secrétariat" : user?.role === "RESPONSABLE_PEDAGOGIQUE" ? "Espace Pédagogique" : user?.role === "BIBLIOTHECAIRE" ? "Espace Bibliothèque" : "Espace professionnel";
  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join("").toUpperCase();
  return (
    <div className="school-shell">
      <style jsx global>{`
        .school-shell { min-height:100vh; }
        .school-sidebar { position:fixed; inset:0 auto 0 0; width:274px; background:linear-gradient(165deg,#173b63 0%,#1e4b78 58%,#285f91 100%); color:#f6f1ff; padding:25px 17px 18px; display:flex; flex-direction:column; z-index:40; }
        .school-brand { padding:5px 13px 25px; border-bottom:1px solid #ffffff20; margin-bottom:25px; }
        .school-brand-mark { display:flex; align-items:center; gap:10px; }
        .school-brand-symbol { display:grid; place-items:center; width:39px; height:39px; border-radius:13px; background:linear-gradient(145deg,#75a9d8,#3979b4); color:white; font-size:19px; font-weight:900; box-shadow:0 8px 18px #130c2870; }
        .school-brand small { color:#c4d9ec; letter-spacing:1.8px; font-size:9px; font-weight:800; }
        .school-brand strong { display:block; font-size:16px; margin-top:4px; letter-spacing:.3px; }
        .school-brand span { display:block; color:#c4d9ec; font-size:11px; margin-top:13px; }
        .school-nav-group { margin-bottom:24px; }
        .school-nav-title { color:#9dbbd6; font-size:9px; font-weight:800; letter-spacing:1.7px; padding:0 13px 10px; }
        .school-nav-link { display:flex; align-items:center; gap:12px; color:#e0edf8; text-decoration:none; padding:11px 12px; border-radius:12px; font-size:12px; font-weight:600; margin:3px 0; transition:background .18s ease,color .18s ease,transform .18s ease; }
        .school-nav-link:hover { background:#ffffff12; color:white; transform:translateX(2px); }
        .school-nav-link.active { background:linear-gradient(100deg,#f5f0ff,#e8ddff); color:#173b63; font-weight:800; box-shadow:0 7px 18px #130c282b; }
        .school-nav-icon { display:grid; place-items:center; width:27px; height:27px; border-radius:9px; background:#ffffff12; font-size:15px; }
        .school-nav-link.active .school-nav-icon { background:#c9e0f5; }
        .school-sidebar-foot { margin-top:auto; border-top:1px solid #ffffff20; padding:16px 12px 0; color:#b7a8ce; font-size:10px; line-height:1.7; }
        .school-main { margin-left:274px; min-height:100vh; }
        .school-topbar { height:76px; background:#ffffffed; backdrop-filter:blur(16px); border-bottom:1px solid #ebe7f1; display:flex; align-items:center; justify-content:space-between; padding:0 34px; position:sticky; top:0; z-index:20; }
        .school-topbar-title { font-size:13px; font-weight:800; color:#382b4d; letter-spacing:-.01em; }
        .school-mobile-toggle { display:none; border:1px solid #e6dfef; background:white; border-radius:11px; padding:8px 11px; color:#245b8d; font-size:19px; }
        .school-user-chip { display:flex; align-items:center; gap:10px; color:#746d82; font-size:11px; font-weight:700; }
        .school-user-avatar { display:grid; place-items:center; width:35px; height:35px; border-radius:12px; background:#e4f0fa; color:#245b8d; font-weight:900; }
        .school-content { max-width:1500px; margin:0 auto; padding:32px 34px 48px; }
        @media(max-width:800px) {
          .school-sidebar { transform:translateX(-100%); transition:transform .22s ease; box-shadow:12px 0 35px #21143d40; }
          .school-sidebar.open { transform:translateX(0); }
          .school-main { margin-left:0; }
          .school-topbar { height:65px; padding:0 15px; gap:12px; }
          .school-mobile-toggle { display:block; }
          .school-content { padding:22px 15px 35px; }
          .school-overlay { position:fixed; inset:0; background:#171027a8; z-index:35; border:0; }
          .school-user-name { display:none; }
        }
      `}</style>
      {open && <button className="school-overlay" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}
      <aside className={`school-sidebar ${open ? "open" : ""}`}>
        <div className="school-brand"><div className="school-brand-mark"><div className="school-brand-symbol">F</div><div><small>PLATEFORME SCOLAIRE</small><strong>FODÉ FADERA</strong></div></div><span>Collège privé · Sédhiou</span></div>
        <nav aria-label="Navigation principale">
          {groups.map(group => <div className="school-nav-group" key={group.title}>
            <div className="school-nav-title">{group.title}</div>
            {group.items.map(item => <Link key={item.href} href={item.href} className={`school-nav-link ${pathname === item.href ? "active" : ""}`}>
              <span className="school-nav-icon">{item.icon}</span><span>{item.label}</span>
            </Link>)}
          </div>)}
        </nav>
        <div className="school-sidebar-foot">Espace numérique sécurisé<br/>Collège privé Fodé FADERA · Sédhiou</div>
      </aside>
      <div className="school-main">
        <header className="school-topbar">
          <div style={{display:"flex",alignItems:"center",gap:13}}>
            <button className="school-mobile-toggle" onClick={() => setOpen(!open)} aria-label="Ouvrir le menu">☰</button>
            <span className="school-topbar-title">{title}</span>
          </div>
          <div className="school-user-chip">{user && <span className="school-user-avatar">{initials || "U"}</span>}<span className="school-user-name">{user ? [user.firstName,user.lastName].filter(Boolean).join(" ") : "Vérification des accès"}</span></div>
        </header>
        <div className="school-content">{children}</div>
      </div>
    </div>
  );
}
