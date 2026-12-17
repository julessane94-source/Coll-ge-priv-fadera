"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
type SessionUser = { role: string; firstName?: string; lastName?: string };

const common = [{ label: "Vue d'ensemble", href: "/dashboard", icon: "⌂" }];
const direction = [
  { title: "PILOTAGE", items: common.concat([
    { label: "Élèves & inscriptions", href: "/dashboard/students", icon: "♧" },
    { label: "Classes", href: "/dashboard/classes", icon: "▦" },
    { label: "Emploi du temps", href: "/dashboard/timetable", icon: "◷" },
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
    { label: "Mes classes et matières", href: "/dashboard/teacher-space", icon: "▦" },
    { label: "Appel & présences", href: "/dashboard/attendance", icon: "✓" },
    { label: "Mes évaluations", href: "/dashboard/progression", icon: "✎" }
  ]}
];
const parent = [{ title: "ESPACE FAMILLE", items: [{ label: "Suivi de mes enfants", href: "/dashboard/parent-space", icon: "♡" }] }];
const student = [{ title: "MON ESPACE", items: [{ label: "Mes résultats et présences", href: "/dashboard/student-space", icon: "✎" }] }];
const financier = [{ title: "CAISSE & SCOLARITÉ", items: common.concat([{ label: "Situation financière", href: "/dashboard/finance", icon: "₣" }]) }];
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
  const [navQuery, setNavQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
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
  if (user && ["SURVEILLANT_GENERAL", "SECRETARIAT", "RESPONSABLE_PEDAGOGIQUE"].includes(user.role)) return [{ title: "VIE SCOLAIRE", items: common.concat([
      ...(user.role === "SURVEILLANT_GENERAL" ? [
        { label: "Emploi du temps", href: "/dashboard/timetable", icon: "◷" },
        { label: "Élèves & inscriptions", href: "/dashboard/students", icon: "♧" },
        { label: "Classes", href: "/dashboard/classes", icon: "▦" },
        { label: "Bulletins / relevés", href: "/dashboard/bulletins", icon: "▤" }
      ] : []),
      { label: "Appel & présences", href: "/dashboard/attendance", icon: "✓" },
      { label: "Mon espace de travail", href: "/dashboard/workspace", icon: "▦" }
  ]) }];
    if (user && ["SURVEILLANT_GENERAL","FINANCIER","SECRETARIAT","RESPONSABLE_PEDAGOGIQUE","BIBLIOTHECAIRE"].includes(user.role)) return staff;
    return direction;
  }, [user]);
  const visibleGroups = useMemo(() => {
    const query = navQuery.trim().toLocaleLowerCase();
    if (!query) return groups;
    return groups.map(group => ({ ...group, items: group.items.filter(item => item.label.toLocaleLowerCase().includes(query)) })).filter(group => group.items.length > 0);
  }, [groups, navQuery]);
  const activeItem = groups.flatMap(group => group.items).find(item => item.href === pathname || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")));
  const roleName: Record<string,string> = { SUPER_ADMIN:"Super administrateur", PRINCIPAL:"Direction", ENSEIGNANT:"Enseignant", PARENT:"Parent", ELEVE:"Élève", SURVEILLANT_GENERAL:"Censeur", FINANCIER:"Financier", SECRETARIAT:"Secrétariat", RESPONSABLE_PEDAGOGIQUE:"Responsable pédagogique", BIBLIOTHECAIRE:"Bibliothèque" };
  const title = activeItem?.label ?? (user ? `Espace ${roleName[user.role] ?? "professionnel"}` : "Espace sécurisé");
  const initials = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join("").toUpperCase();
  async function logout() {
    try { await fetch(API + "/auth/logout", { method: "POST", credentials: "include" }); }
    finally { router.replace("/login"); }
  }
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchRef.current?.focus(); }
      if (event.key === "Escape") { setOpen(false); setNavQuery(""); searchRef.current?.blur(); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="school-shell">
      <style jsx global>{`
        .school-shell { min-height:100vh; }
        .school-sidebar { position:fixed; inset:0 auto 0 0; width:274px; background:radial-gradient(ellipse at 15% 0%,#573d7d 0,transparent 34%),linear-gradient(165deg,#21143b 0%,#2d1b50 58%,#3a2860 100%); color:#f6f1ff; padding:23px 15px 16px; display:flex; flex-direction:column; z-index:40; }
        .school-brand { padding:5px 13px 25px; border-bottom:1px solid #ffffff20; margin-bottom:25px; }
        .school-brand-mark { display:flex; align-items:center; gap:10px; }
        .school-brand-symbol { display:grid; place-items:center; width:39px; height:39px; border-radius:13px; background:linear-gradient(145deg,#a98ae9,#7450bd); color:white; font-size:19px; font-weight:900; box-shadow:0 8px 18px #130c2870; }
        .school-brand small { color:#c7b6e6; letter-spacing:1.8px; font-size:9px; font-weight:800; }
        .school-brand strong { display:block; font-size:16px; margin-top:4px; letter-spacing:.3px; }
        .school-brand span { display:block; color:#c5b8d9; font-size:11px; margin-top:13px; }
        .school-nav {overflow-y:auto;flex:1;scrollbar-width:thin;scrollbar-color:#ffffff30 transparent}.school-nav-group { margin-bottom:22px; }
        .school-nav-title { color:#ad9bc9; font-size:9px; font-weight:800; letter-spacing:1.7px; padding:0 13px 10px; }
        .school-nav-link { display:flex; align-items:center; gap:11px; color:#ded5ed; text-decoration:none; padding:10px 11px; border-radius:11px; font-size:12px; font-weight:600; margin:3px 0; transition:background .18s ease,color .18s ease,transform .18s ease; }
        .school-nav-link:hover { background:#ffffff12; color:white; transform:translateX(2px); }
        .school-nav-link.active { background:linear-gradient(100deg,#f5f0ff,#e8ddff); color:#38235e; font-weight:800; box-shadow:0 7px 18px #130c282b; }
        .school-nav-icon { display:grid; place-items:center; width:27px; height:27px; border-radius:9px; background:#ffffff12; font-size:15px; }
        .school-nav-link.active .school-nav-icon { background:#d9c9fb; }
        .school-sidebar-foot { margin-top:auto; border-top:1px solid #ffffff20; padding:16px 12px 0; color:#b7a8ce; font-size:10px; line-height:1.7; }
        .school-main { margin-left:274px; min-height:100vh; }
        .school-topbar { min-height:76px; background:#ffffffed; backdrop-filter:blur(16px); border-bottom:1px solid #ebe7f1; display:flex; align-items:center; justify-content:space-between; gap:18px;padding:0 34px; position:sticky; top:0; z-index:20; }
        .school-topbar-title { font-size:14px; font-weight:850; color:#302342; letter-spacing:-.025em; }
        .school-command-search{height:39px;width:min(310px,30vw);display:flex;align-items:center;gap:8px;padding:0 11px;border:1px solid #eee9f4;border-radius:11px;background:#faf9fc;color:#8a8096}.school-command-search input{width:100%;border:0;outline:0;background:transparent;color:#34264a;font-size:11px}.school-command-search kbd{white-space:nowrap;border:1px solid #e5dfea;border-radius:5px;padding:2px 5px;font-size:9px;background:white}
        .school-mobile-toggle { display:none; border:1px solid #e6dfef; background:white; border-radius:11px; padding:8px 11px; color:#49316e; font-size:19px; }
        .school-user-chip { display:flex; align-items:center; gap:9px; color:#746d82; font-size:11px; font-weight:700; }
        .school-user-avatar { display:grid; place-items:center; width:35px; height:35px; border-radius:12px; background:#eee7fb; color:#583b8c; font-weight:900; }
        .school-logout{border:1px solid #e8e3ed;background:white;color:#655773;border-radius:10px;padding:8px 10px;font-size:10px;font-weight:800}.school-logout:hover{background:#f8f5fb}
        .school-content { max-width:1500px; margin:0 auto; padding:32px 34px 48px; }
        @media(max-width:800px) {
          .school-sidebar { transform:translateX(-100%); transition:transform .22s ease; box-shadow:12px 0 35px #21143d40; }
          .school-sidebar.open { transform:translateX(0); }
          .school-main { margin-left:0; }
          .school-topbar { min-height:65px;padding:0 15px;gap:10px; }
          .school-mobile-toggle { display:block; }
          .school-command-search{width:min(210px,38vw)}.school-command-search kbd{display:none}
          .school-content { padding:22px 15px 35px; }
          .school-overlay { position:fixed; inset:0; background:#171027a8; z-index:35; border:0; }
          .school-user-name { display:none; }
        }
      `}</style>
      {open && <button className="school-overlay" aria-label="Fermer le menu" onClick={() => setOpen(false)} />}
      <aside className={`school-sidebar ${open ? "open" : ""}`}>
        <div className="school-brand"><div className="school-brand-mark"><div className="school-brand-symbol">F</div><div><small>PLATEFORME SCOLAIRE</small><strong>FODÉ FADERA</strong></div></div><span>Collège privé · Sédhiou</span></div>
        <nav className="school-nav" aria-label="Navigation principale">
          {visibleGroups.map(group => <div className="school-nav-group" key={group.title}>
            <div className="school-nav-title">{group.title}</div>
            {group.items.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")) ? "page" : undefined} className={`school-nav-link ${pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")) ? "active" : ""}`}>
              <span className="school-nav-icon">{item.icon}</span><span>{item.label}</span>
            </Link>)}
          </div>)}
        </nav>
        <div className="school-sidebar-foot">Plateforme scolaire sécurisée<br/>Collège privé Fodé FADERA · Sédhiou</div>
      </aside>
      <div className="school-main">
        <header className="school-topbar">
          <div style={{display:"flex",alignItems:"center",gap:13}}>
            <button className="school-mobile-toggle" onClick={() => setOpen(!open)} aria-label="Ouvrir le menu">☰</button>
            <span className="school-topbar-title">{title}</span>
          </div>
          <label className="school-command-search"><span aria-hidden="true">⌕</span><input ref={searchRef} value={navQuery} onChange={e=>setNavQuery(e.target.value)} placeholder="Filtrer les modules…" aria-label="Filtrer les modules du menu"/><kbd>Ctrl K</kbd></label>
          <div className="school-user-chip">{user && <span className="school-user-avatar">{initials || "U"}</span>}<span className="school-user-name">{user ? [user.firstName,user.lastName].filter(Boolean).join(" ") : "Vérification des accès"}</span><button className="school-logout" onClick={logout}>Quitter</button></div>
        </header>
        <div className="school-content">{children}</div>
      </div>
    </div>
  );
}
