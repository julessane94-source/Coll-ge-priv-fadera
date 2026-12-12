const stats = [
  { label: "Élèves inscrits", value: "—", note: "Données à renseigner" },
  { label: "Enseignants", value: "—", note: "Données à renseigner" },
  { label: "Classes", value: "—", note: "Année scolaire active" },
  { label: "Présences du jour", value: "—", note: "Après configuration" }
];

const modules = [
  ["Élèves & inscriptions", "Dossiers, responsables et historique annuel"],
  ["Vie scolaire", "Présences, retards et suivi disciplinaire"],
  ["Pédagogie", "Évaluations, notes et bulletins"],
  ["Finances", "Frais, encaissements et reçus"],
  ["Personnel", "Enseignants, matières et affectations"],
  ["Communication", "Annonces et notifications aux familles"]
];

export default function HomePage() {
  return (
    <main style={{ minHeight: "100vh" }}>
      <header style={{ background: "var(--navy)", color: "white", padding: "22px max(24px, calc((100vw - 1180px) / 2))" }}>
        <div style={{ maxWidth: 1180, margin: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 12, letterSpacing: 2, opacity: .8 }}>COLLÈGE PRIVÉ</div>
            <div style={{ fontSize: 22, fontWeight: 700 }}>FODÉ FADERA</div>
            <div style={{ fontSize: 13, opacity: .8 }}>Sédhiou · Sénégal</div>
          </div>
          <div style={{ border: "1px solid #ffffff55", borderRadius: 8, padding: "9px 13px", fontSize: 13 }}>Espace de gestion scolaire</div>
        </div>
      </header>
      <div style={{ maxWidth: 1180, margin: "34px auto", padding: "0 22px" }}>
        <section style={{ marginBottom: 28 }}>
          <div style={{ color: "var(--blue)", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: 1 }}>Tableau de bord</div>
          <h1 style={{ color: "var(--navy)", fontSize: 30, margin: "8px 0" }}>Bienvenue dans votre espace de gestion</h1>
          <p style={{ color: "var(--muted)", margin: 0 }}>Le socle de votre plateforme scolaire est initialisé. Les indicateurs s'afficheront après la configuration et l'enregistrement des données.</p>
        </section>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14, marginBottom: 32 }}>
          {stats.map((item) => <article key={item.label} style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: 20 }}>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>{item.label}</div>
            <div style={{ color: "var(--navy)", fontSize: 30, fontWeight: 700, margin: "10px 0 4px" }}>{item.value}</div>
            <div style={{ color: "var(--muted)", fontSize: 12 }}>{item.note}</div>
          </article>)}
        </section>
        <h2 style={{ color: "var(--navy)", fontSize: 20 }}>Modules de l'établissement</h2>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
          {modules.map(([title, description], index) => <article key={title} style={{ background: "white", border: "1px solid var(--line)", borderRadius: 12, padding: 20 }}>
            <div style={{ color: "var(--blue)", fontSize: 12, fontWeight: 700 }}>0{index + 1}</div>
            <h3 style={{ margin: "8px 0", color: "var(--navy)", fontSize: 17 }}>{title}</h3>
            <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5, margin: 0 }}>{description}</p>
          </article>)}
        </section>
        <footer style={{ marginTop: 40, borderTop: "1px solid var(--line)", padding: "20px 0", color: "var(--muted)", fontSize: 12 }}>Fodé FADERA School Manager · Version fondation · Accès sécurisé à configurer avant utilisation réelle.</footer>
      </div>
    </main>
  );
}
