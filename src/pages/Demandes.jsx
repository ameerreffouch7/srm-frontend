import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, getUser } from '../services/api';
import './Demandes.css';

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

const PRIORITE_COLOR = {
  Faible: 'var(--slate)',
  Moyenne: 'var(--blue)',
  Elevee: 'var(--amber)',
  Urgente: 'var(--red)',
};

export default function Demandes() {
  const user = getUser();
  const [demandes, setDemandes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [modalOuvert, setModalOuvert] = useState(false);

  const [filtreStatut, setFiltreStatut] = useState('Tous');
  const [filtrePriorite, setFiltrePriorite] = useState('Toutes');
  const [recherche, setRecherche] = useState('');

  const peutCreer = user?.role === 'employe' || user?.role === 'admin';

  function charger() {
    setChargement(true);
    apiFetch('/demandes')
      .then((data) => data && setDemandes(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }

  useEffect(() => {
    charger();
    if (peutCreer) {
      apiFetch('/categories').then((data) => data && setCategories(data)).catch(() => {});
    }
  }, []);

  const demandesFiltrees = demandes.filter((d) => {
    if (filtreStatut !== 'Tous' && d.statut !== filtreStatut) return false;
    if (filtrePriorite !== 'Toutes' && d.priorite !== filtrePriorite) return false;
    if (recherche && !d.titre.toLowerCase().includes(recherche.toLowerCase())) return false;
    return true;
  });

  async function handleSupprimer(e, d) {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Supprimer définitivement la demande "${d.titre}" ?`)) return;

    try {
      await apiFetch(`/demandes/${d.id}`, { method: 'DELETE' });
      charger();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="demandes-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">GESTION</span>
          <h1>Demandes</h1>
          <p>
            {user?.role === 'employe'
              ? 'Vos demandes de support informatique.'
              : 'Toutes les demandes du département.'}
          </p>
        </div>
        {peutCreer && (
          <button className="primary-btn" onClick={() => setModalOuvert(true)}>
            + Nouvelle demande
          </button>
        )}
      </header>

      <div className="filters-bar">
        <input
          className="search-input"
          placeholder="Rechercher un titre…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />

        <select value={filtreStatut} onChange={(e) => setFiltreStatut(e.target.value)}>
          <option value="Tous">Tous les statuts</option>
          <option value="En attente">En attente</option>
          <option value="En cours">En cours</option>
          <option value="Resolue">Résolue</option>
          <option value="Fermee">Fermée</option>
        </select>

        <select value={filtrePriorite} onChange={(e) => setFiltrePriorite(e.target.value)}>
          <option value="Toutes">Toutes priorités</option>
          <option value="Faible">Faible</option>
          <option value="Moyenne">Moyenne</option>
          <option value="Elevee">Élevée</option>
          <option value="Urgente">Urgente</option>
        </select>
      </div>

      {erreur && <div className="alert-error">{erreur}</div>}
      {chargement && <p className="loading-text">Chargement…</p>}

      {!chargement && demandesFiltrees.length === 0 && (
        <p className="empty-text">Aucune demande ne correspond à ces critères.</p>
      )}

      {!chargement && demandesFiltrees.length > 0 && (
        <div className="demandes-table">
          <div className="table-head">
            <span>Titre</span>
            <span>Catégorie</span>
            {user?.role !== 'employe' && <span>Auteur</span>}
            <span>Priorité</span>
            <span>Statut</span>
            {user?.role === 'admin' && <span></span>}
          </div>

          {demandesFiltrees.map((d) => (
            <Link to={`/demandes/${d.id}`} key={d.id} className="table-row">
              <span className="row-titre">{d.titre}</span>
              <span className="row-muted">{d.categorie?.nom}</span>
              {user?.role !== 'employe' && <span className="row-muted">{d.user?.name}</span>}
              <span>
                <span
                  className="priorite-badge"
                  style={{ color: PRIORITE_COLOR[d.priorite], borderColor: PRIORITE_COLOR[d.priorite] }}
                >
                  {d.priorite}
                </span>
              </span>
              <span>
                <span
                  className="statut-badge"
                  style={{ color: STATUT_COLOR[d.statut], borderColor: STATUT_COLOR[d.statut] }}
                >
                  {STATUT_LABEL[d.statut] || d.statut}
                </span>
              </span>
              {user?.role === 'admin' && (
                <span>
                  <button className="link-btn link-btn--danger" onClick={(e) => handleSupprimer(e, d)}>
                    Supprimer
                  </button>
                </span>
              )}
            </Link>
          ))}
        </div>
      )}

      {modalOuvert && (
        <NouvelleDemandeModal
          categories={categories}
          onClose={() => setModalOuvert(false)}
          onCree={() => {
            setModalOuvert(false);
            charger();
          }}
        />
      )}
    </div>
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
        body: JSON.stringify({ titre, description, priorite, categorie_id: categorieId }),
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
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required />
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