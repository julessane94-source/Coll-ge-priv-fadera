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
    { label: "Progression scolaire", href: "/dashboard/progression", icon: "⇧" },
    { label: "Années scolaires", href: "/dashboard/academic-years", icon: "◷" }
  ])},
  { title: "ADMINISTRATION", items: [
    { label: "Parents & responsables", href: "/dashboard/guardians", icon: "♡" },
    { label: "Finances", href: "/dashboard/finance", icon: "₣" },
    { label: "Personnel & affectations", href: "/dashboard/teachers", icon: "♙" }
  ]}
];
const superAdmin = [
  { title: "GOUVERNANCE", items: common.concat([
    { label: "Vue Direction", href: "/dashboard/direction", icon: "▣" },
    { label: "Comptes & rôles", href: "/dashboard/teachers", icon: "♙" }
  ])},
  { title: "CONFIGURATION", items: [
    { label: "Établissement & classes", href: "/dashboard/classes", icon: "▦" },
    { label: "Années scolaires", href: "/dashboard/academic-years", icon: "◷" }
  ]}
];
const teacher = [
  { title: "MON ESPACE", items: [
    { label: "Mes classes et matières", href: "/dashboard/teacher-space", icon: "▦" },
    { label: "Mes évaluations", href: "/dashboard/progression", icon: "✎" }
  ]}
];
const staff = [
  { title: "MON ESPACE", items: common.concat([
    { label: "Mon espace de travail", href: "/dashboard/teacher-space", icon: "▦" }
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
    if (user && ["SURVEILLANT_GENERAL","FINANCIER","SECRETARIAT","RESPONSABLE_PEDAGOGIQUE","BIBLIOTHECAIRE"].includes(user.role)) return staff;
    return direction;
  }, [user]);
  const title = user?.role === "SUPER_ADMIN" ? "Console Super administrateur" : user?.role === "PRINCIPAL" ? "Espace Direction" : user?.role === "ENSEIGNANT" ? "Espace Enseignant" : "Espace professionnel";
  return (
    <div className="school-shell">
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #f4f7fb; color: #182b45; }
        .school-shell { min-height: 100vh; }
        .school-sidebar { position: fixed; inset: 0 auto 0 0; width: 264px; background: #102b4c; color: #eaf1fa; padding: 24px 16px; display:flex; flex-direction:column; z-index:40; }
        .school-brand { padding: 4px 12px 25px; border-bottom:1px solid #ffffff20; margin-bottom:22px; }
        .school-brand small { color:#9db6d1; letter-spacing:2px; font-size:10px; font-weight:700; }
        .school-brand strong { display:block; font-size:19px; margin-top:7px; letter-spacing:.3px; }
        .school-brand span { display:block; color:#a9bdd3; font-size:12px; margin-top:4px; }
        .school-nav-group { margin-bottom:22px; }
        .school-nav-title { color:#91a9c3; font-size:10px; font-weight:800; letter-spacing:1.5px; padding:0 12px 9px; }
        .school-nav-link { display:flex; align-items:center; gap:12px; color:#d4e0ee; text-decoration:none; padding:11px 12px; border-radius:9px; font-size:13px; margin:3px 0; }
        .school-nav-link:hover { background:#ffffff12; color:white; }
        .school-nav-link.active { background:#e9f2ff; color:#12345b; font-weight:700; box-shadow:inset 3px 0 #4b91d1; }
        .school-nav-icon { width:22px; text-align:center; font-size:17px; }
        .school-sidebar-foot { margin-top:auto; border-top:1px solid #ffffff20; padding:17px 12px 0; color:#9db6d1; font-size:11px; line-height:1.6; }
        .school-main { margin-left:264px; min-height:100vh; }
        .school-topbar { height:68px; background:white; border-bottom:1px solid #e5ebf2; display:flex; align-items:center; justify-content:space-between; padding:0 30px; position:sticky; top:0; z-index:20; }
        .school-topbar-title { font-size:13px; font-weight:700; color:#38516d; }
        .school-mobile-toggle { display:none; border:1px solid #dce5ef; background:white; border-radius:8px; padding:8px 11px; color:#12345b; font-size:20px; }
        .school-content { max-width:1440px; margin:0 auto; padding:30px; }
        @media(max-width:800px) {
          .school-sidebar { transform:translateX(-100%); transition:transform .2s ease; box-shadow:12px 0 35px #102b4c30; }
          .school-sidebar.open { transform:translateX(0); }
          .school-main { margin-left:0; }
          .school-topbar { padding:0 16px; gap:12px; }
          .school-mobile-toggle { display:block; }
          .school-content { padding:20px 15px; }
          .school-overlay { position:fixed; inset:0; background:#07182b80; z-index:35; }
        }
      `}</style>
      {open && <button className="school-overlay" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}
      <aside className={`school-sidebar ${open ? "open" : ""}`}>
        <div className="school-brand"><small>ESPACE SÉCURISÉ</small><strong>FODÉ FADERA</strong><span>Collège privé · Sédhiou</span></div>
        <nav aria-label="Navigation principale">
          {groups.map(group => <div className="school-nav-group" key={group.title}>
            <div className="school-nav-title">{group.title}</div>
            {group.items.map(item => <Link key={item.href} href={item.href} className={`school-nav-link ${pathname === item.href ? "active" : ""}`}>
              <span className="school-nav-icon">{item.icon}</span><span>{item.label}</span>
            </Link>)}
          </div>)}
        </nav>
        <div className="school-sidebar-foot">Gestion scolaire sécurisée<br/>Collège privé Fodé FADERA · Sédhiou</div>
      </aside>
      <div className="school-main">
        <header className="school-topbar">
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <button className="school-mobile-toggle" onClick={() => setOpen(!open)} aria-label="Ouvrir le menu">☰</button>
            <span className="school-topbar-title">{title}</span>
          </div>
          <span style={{fontSize:12,color:"#75869b"}}>{user ? [user.firstName,user.lastName].filter(Boolean).join(" ") : "Vérification des accès"}</span>
        </header>
        <div className="school-content">{children}</div>
      </div>
    </div>
  );
}
