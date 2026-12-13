"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export default function DashboardEntry() {
  const router = useRouter();
  useEffect(() => {
    let active = true;
    fetch(API + "/auth/me", { credentials: "include" }).then(async response => {
      if (response.status === 401) { router.replace("/login"); return null; }
      if (!response.ok) throw new Error("Session indisponible");
      return response.json();
    }).then(data => {
      if (!active || !data?.user?.role) return;
      const role = data.user.role;
      if (role === "SUPER_ADMIN") router.replace("/dashboard/super-admin");
      else if (role === "PRINCIPAL") router.replace("/dashboard/direction");
      else if (role === "ENSEIGNANT") router.replace("/dashboard/teacher-space");
      else router.replace("/dashboard/workspace");
    }).catch(() => { if (active) router.replace("/login"); });
    return () => { active = false; };
  }, [router]);
  return <main style={{ minHeight: "50vh", display: "grid", placeItems: "center", color: "#64748b" }}>Ouverture de votre espace sécurisé…</main>;
}
