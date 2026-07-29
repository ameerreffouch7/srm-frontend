import { useEffect, useState } from 'react';
import { apiFetch, getUser } from '../services/api';
import './Dashboard.css';

const PRIORITE_COLOR = {
  Faible: 'var(--slate)',
  Moyenne: 'var(--blue)',
  Elevee: 'var(--amber)',
  Urgente: 'var(--red)',
};

const STATUT_COLOR = {
  'En attente': 'var(--amber)',
  'En cours': 'var(--blue)',
  Resolue: 'var(--green)',
  Fermee: 'var(--slate)',
};

const STATUT_LABEL = {
  'En attente': 'En attente',
  'En cours': 'En cours',
  Resolue: 'Résolue',
  Fermee: 'Fermée',
};

export default function Dashboard() {
  const user = getUser();
  const [stats, setStats] = useState(null);
  const [demandes, setDemandes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [erreur, setErreur] = useState('');
  const [modalOuvert, setModalOuvert] = useState(false);

  const estGlobal = user?.role === 'admin' || user?.role === 'technicien';
  const peutCreer = user?.role === 'employe' || user?.role === 'admin';

  function chargerDonnees() {
    apiFetch('/dashboard')
      .then((data) => data && setStats(data))
      .catch((err) => setErreur(err.message));

    apiFetch('/demandes')
      .then((data) => data && setDemandes(data.slice(0, 5)))
      .catch(() => {});
  }

  useEffect(() => {
    chargerDonnees();
    if (peutCreer) {
      apiFetch('/categories').then((data) => data && setCategories(data)).catch(() => {});
    }
  }, []);

  const compteurs = stats
    ? {
        attente: stats.demandes_en_attente ?? stats.en_attente ?? 0,
        cours: stats.demandes_en_cours ?? stats.en_cours ?? 0,
        resolues: stats.demandes_resolues ?? stats.resolues ?? 0,
        fermees: stats.demandes_fermees ?? stats.fermees ?? 0,
        total: stats.nombre_demandes ?? stats.mes_demandes ?? 0,
      }
    : null;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <span className="eyebrow">TABLEAU DE BORD</span>
          <h1>Bonjour {user?.name?.split(' ')[0]}</h1>
          <p>
            {estGlobal
              ? 'Vue d\u2019ensemble des demandes et interventions du département.'
              : 'Suivi de vos demandes de support informatique.'}
          </p>
        </div>

        {peutCreer && (
          <button className="primary-btn" onClick={() => setModalOuvert(true)}>
            + Nouvelle demande
          </button>
        )}
      </header>

      {erreur && <div className="alert-error">{erreur}</div>}
      {!stats && !erreur && <p className="loading-text">Chargement des statistiques…</p>}

      {stats && estGlobal && <DashboardGlobal stats={stats} />}
      {stats && !estGlobal && <DashboardEmploye stats={stats} />}

      {compteurs && compteurs.total > 0 && (
        <div className="panels-grid panels-grid--secondary">
          <div className="panel">
            <h2>Répartition des statuts</h2>
            <StatutDonut compteurs={compteurs} />
          </div>

          <div className="panel panel--wide">
            <div className="panel-header-row">
              <h2>Demandes récentes</h2>
            </div>
            <RecentDemandes demandes={demandes} />
          </div>
        </div>
      )}

      {modalOuvert && (
        <NouvelleDemandeModal
          categories={categories}
          onClose={() => setModalOuvert(false)}
          onCree={() => {
            setModalOuvert(false);
            chargerDonnees();
          }}
        />
      )}
    </div>
  );
}

function DashboardGlobal({ stats }) {
  return (
    <>
      <div className="kpi-grid">
        <KpiCard label="Total demandes" value={stats.nombre_demandes} color="var(--text-hi)" />
        <KpiCard label="En attente" value={stats.demandes_en_attente} color="var(--amber)" />
        <KpiCard label="En cours" value={stats.demandes_en_cours} color="var(--blue)" />
        <KpiCard label="Résolues" value={stats.demandes_resolues} color="var(--green)" />
        <KpiCard label="Fermées" value={stats.demandes_fermees} color="var(--slate)" />
        <KpiCard label="Interventions" value={stats.nombre_interventions} color="var(--text-hi)" />
      </div>

      <div className="panels-grid">
        <div className="panel">
          <h2>Répartition par priorité</h2>
          {Object.keys(stats.repartition_par_priorite || {}).length === 0 && (
            <p className="empty-text">Aucune donnée pour le moment.</p>
          )}
          <ul className="bar-list">
            {Object.entries(stats.repartition_par_priorite || {}).map(([priorite, total]) => (
              <li key={priorite}>
                <span className="bar-label">{priorite}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, (total / stats.nombre_demandes) * 100)}%`,
                      background: PRIORITE_COLOR[priorite] || 'var(--blue)',
                    }}
                  />
                </div>
                <span className="bar-value">{total}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h2>Répartition par technicien</h2>
          {(stats.repartition_par_technicien || []).length === 0 && (
            <p className="empty-text">Aucune intervention affectée pour le moment.</p>
          )}
          <ul className="bar-list">
            {(stats.repartition_par_technicien || []).map((item) => (
              <li key={item.technicien}>
                <span className="bar-label">{item.technicien}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, (item.total / stats.nombre_interventions) * 100)}%`,
                      background: 'var(--blue)',
                    }}
                  />
                </div>
                <span className="bar-value">{item.total}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel panel--compact">
          <h2>Équipe</h2>
          <div className="team-stat">
            <span className="team-stat-value">{stats.nombre_techniciens}</span>
            <span className="team-stat-label">Techniciens</span>
          </div>
          <div className="team-stat">
            <span className="team-stat-value">{stats.nombre_employes}</span>
            <span className="team-stat-label">Employés</span>
          </div>
        </div>
      </div>
    </>
  );
}

function DashboardEmploye({ stats }) {
  return (
    <div className="kpi-grid">
      <KpiCard label="Mes demandes" value={stats.mes_demandes} color="var(--text-hi)" />
      <KpiCard label="En attente" value={stats.en_attente} color="var(--amber)" />
      <KpiCard label="En cours" value={stats.en_cours} color="var(--blue)" />
      <KpiCard label="Résolues" value={stats.resolues} color="var(--green)" />
      <KpiCard label="Fermées" value={stats.fermees} color="var(--slate)" />
    </div>
  );
}

function KpiCard({ label, value, color }) {
  return (
    <div className="kpi-card">
      <span className="kpi-value" style={{ color }}>
        {value}
      </span>
      <span className="kpi-label">{label}</span>
    </div>
  );
}

function StatutDonut({ compteurs }) {
  const segments = [
    { label: 'En attente', value: compteurs.attente, color: '#F5A623' },
    { label: 'En cours', value: compteurs.cours, color: '#4C8DFF' },
    { label: 'Résolues', value: compteurs.resolues, color: '#2ED9A0' },
    { label: 'Fermées', value: compteurs.fermees, color: '#5B6577' },
  ].filter((s) => s.value > 0);

  let acc = 0;
  const stops = segments.map((s) => {
    const start = (acc / compteurs.total) * 360;
    acc += s.value;
    const end = (acc / compteurs.total) * 360;
    return `${s.color} ${start}deg ${end}deg`;
  });

  return (
    <div className="donut-wrap">
      <div
        className="donut"
        style={{ background: `conic-gradient(${stops.join(', ')})` }}
      >
        <div className="donut-hole">
          <span className="donut-total">{compteurs.total}</span>
          <span className="donut-total-label">total</span>
        </div>
      </div>

      <ul className="donut-legend">
        {segments.map((s) => (
          <li key={s.label}>
            <span className="legend-dot" style={{ background: s.color }} />
            {s.label}
            <span className="legend-value">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RecentDemandes({ demandes }) {
  if (demandes.length === 0) {
    return <p className="empty-text">Aucune demande pour le moment.</p>;
  }

  return (
    <ul className="recent-list">
      {demandes.map((d) => (
        <li key={d.id} className="recent-item">
          <div className="recent-item-main">
            <span className="recent-title">{d.titre}</span>
            <span className="recent-meta">
              {d.categorie?.nom} · {d.user?.name}
            </span>
          </div>
          <span
            className="statut-badge"
            style={{
              color: STATUT_COLOR[d.statut] || 'var(--text-lo)',
              borderColor: STATUT_COLOR[d.statut] || 'var(--border)',
            }}
          >
            {STATUT_LABEL[d.statut] || d.statut}
          </span>
        </li>
      ))}
    </ul>
  );
}

function NouvelleDemandeModal({ categories, onClose, onCree }) {
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [priorite, setPriorite] = useState('Moyenne');
  const [categorieId, setCategorieId] = useState(categories[0]?.id ?? '');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur('');

    if (!categorieId) {
      setErreur('Sélectionnez une catégorie.');
      return;
    }

    setEnvoi(true);
    try {
      await apiFetch('/demandes', {
        method: 'POST',
        body: JSON.stringify({
          titre,
          description,
          priorite,
          categorie_id: categorieId,
        }),
      });
      onCree();
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>Nouvelle demande</h2>

        {erreur && <div className="alert-error">{erreur}</div>}

        <label className="field">
          <span>Titre</span>
          <input value={titre} onChange={(e) => setTitre(e.target.value)} required />
        </label>

        <label className="field">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            required
          />
        </label>

        <label className="field">
          <span>Priorité</span>
          <select value={priorite} onChange={(e) => setPriorite(e.target.value)}>
            <option value="Faible">Faible</option>
            <option value="Moyenne">Moyenne</option>
            <option value="Elevee">Élevée</option>
            <option value="Urgente">Urgente</option>
          </select>
        </label>

        <label className="field">
          <span>Catégorie</span>
          <select value={categorieId} onChange={(e) => setCategorieId(e.target.value)}>
            {categories.length === 0 && <option value="">Aucune catégorie disponible</option>}
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </select>
        </label>

        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="primary-btn" disabled={envoi}>
            {envoi ? 'Création…' : 'Créer la demande'}
          </button>
        </div>
      </form>
    </div>
  );
}