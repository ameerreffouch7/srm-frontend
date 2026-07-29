import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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

export default function DemandeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = getUser();

  const [demande, setDemande] = useState(null);
  const [techniciens, setTechniciens] = useState([]);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(true);
  const [suppression, setSuppression] = useState(false);

  function charger() {
    setChargement(true);
    apiFetch(`/demandes/${id}`)
      .then((data) => data && setDemande(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }

  useEffect(() => {
    charger();
    if (user?.role === 'admin') {
      apiFetch('/utilisateurs/techniciens').then((data) => data && setTechniciens(data)).catch(() => {});
    }
  }, [id]);

  async function handleSupprimer() {
    if (!confirm(`Supprimer définitivement la demande "${demande.titre}" ?`)) return;
    setSuppression(true);
    try {
      await apiFetch(`/demandes/${id}`, { method: 'DELETE' });
      navigate('/demandes');
    } catch (err) {
      alert(err.message);
      setSuppression(false);
    }
  }

  if (chargement) return <p className="loading-text">Chargement…</p>;
  if (erreur) return <div className="alert-error">{erreur}</div>;
  if (!demande) return null;

  const interventionActive = demande.interventions?.[0];
  const estTechnicienAffecte =
    user?.role === 'technicien' && interventionActive && interventionActive.technicien_id === user.id;

  return (
    <div className="detail-page">
      <Link to="/demandes" className="back-link">← Retour aux demandes</Link>

      <div className="detail-header">
        <div>
          <div className="detail-badges">
            <span
              className="statut-badge"
              style={{ color: STATUT_COLOR[demande.statut], borderColor: STATUT_COLOR[demande.statut] }}
            >
              {STATUT_LABEL[demande.statut] || demande.statut}
            </span>
            <span
              className="priorite-badge"
              style={{ color: PRIORITE_COLOR[demande.priorite], borderColor: PRIORITE_COLOR[demande.priorite] }}
            >
              {demande.priorite}
            </span>
          </div>
          <h1>{demande.titre}</h1>
          <p className="detail-meta">
            {demande.categorie?.nom} · Créée par {demande.user?.name} le{' '}
            {new Date(demande.created_at).toLocaleDateString('fr-FR')}
          </p>
        </div>

        {user?.role === 'admin' && (
          <button className="danger-btn" onClick={handleSupprimer} disabled={suppression}>
            {suppression ? 'Suppression…' : 'Supprimer la demande'}
          </button>
        )}
      </div>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="detail-section">
            <h2>Description</h2>
            <p className="detail-description">{demande.description}</p>
          </section>

          <section className="detail-section">
            <h2>Commentaires</h2>
            <CommentairesSection demandeId={demande.id} commentaires={demande.commentaires || []} onAjout={charger} />
          </section>
        </div>

        <aside className="detail-side">
          {user?.role === 'admin' && (
            <section className="detail-section">
              <h2>Statut de la demande</h2>
              <StatutForm demandeId={demande.id} statutActuel={demande.statut} onChange={charger} />
            </section>
          )}

          <section className="detail-section">
            <h2>Intervention</h2>
            {!interventionActive && (
              <p className="empty-text">Aucun technicien affecté pour le moment.</p>
            )}

            {interventionActive && (
              <div className="intervention-card">
                <p>
                  <span className="label-mini">Technicien</span>
                  <span>{interventionActive.technicien?.name}</span>
                </p>
                <p>
                  <span className="label-mini">Début</span>
                  <span>{new Date(interventionActive.date_debut).toLocaleString('fr-FR')}</span>
                </p>
                {interventionActive.date_fin && (
                  <p>
                    <span className="label-mini">Fin</span>
                    <span>{new Date(interventionActive.date_fin).toLocaleString('fr-FR')}</span>
                  </p>
                )}
                {interventionActive.rapport && (
                  <p>
                    <span className="label-mini">Rapport</span>
                    <span>{interventionActive.rapport}</span>
                  </p>
                )}
              </div>
            )}

            {user?.role === 'admin' && !interventionActive && (
              <AffectationForm demandeId={demande.id} techniciens={techniciens} onAffecte={charger} />
            )}

            {estTechnicienAffecte && !interventionActive.date_fin && (
              <RapportForm interventionId={interventionActive.id} onCloture={charger} />
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function StatutForm({ demandeId, statutActuel, onChange }) {
  const [statut, setStatut] = useState(statutActuel);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function handleMettreAJour() {
    setEnvoi(true);
    setErreur('');
    try {
      await apiFetch(`/demandes/${demandeId}`, {
        method: 'PUT',
        body: JSON.stringify({ statut }),
      });
      onChange();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="statut-form">
      {erreur && <div className="alert-error">{erreur}</div>}
      <select value={statut} onChange={(e) => setStatut(e.target.value)}>
        <option value="En attente">En attente</option>
        <option value="En cours">En cours</option>
        <option value="Resolue">Résolue</option>
        <option value="Fermee">Fermée</option>
      </select>
      <button
        className="primary-btn"
        onClick={handleMettreAJour}
        disabled={envoi || statut === statutActuel}
      >
        {envoi ? 'Mise à jour…' : 'Mettre à jour'}
      </button>
    </div>
  );
}

function AffectationForm({ demandeId, techniciens, onAffecte }) {
  const [technicienId, setTechnicienId] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (techniciens.length > 0 && !technicienId) {
      setTechnicienId(techniciens[0].id);
    }
  }, [techniciens]);

  async function handleAffecter() {
    if (!technicienId) {
      setErreur('Sélectionnez un technicien.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      await apiFetch('/interventions', {
        method: 'POST',
        body: JSON.stringify({ demande_id: demandeId, technicien_id: technicienId }),
      });
      onAffecte();
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  }

  return (
    <div className="affectation-form">
      {erreur && <div className="alert-error">{erreur}</div>}
      <select value={technicienId} onChange={(e) => setTechnicienId(e.target.value)}>
        {techniciens.length === 0 && <option value="">Aucun technicien disponible</option>}
        {techniciens.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
      <button className="primary-btn" onClick={handleAffecter} disabled={envoi}>
        {envoi ? 'Affectation…' : 'Affecter'}
      </button>
    </div>
  );
}

function RapportForm({ interventionId, onCloture }) {
  const [rapport, setRapport] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function handleCloturer() {
    if (!rapport.trim()) {
      setErreur('Renseignez un rapport avant de clôturer.');
      return;
    }
    setEnvoi(true);
    setErreur('');
    try {
      await apiFetch(`/interventions/${interventionId}`, {
        method: 'PUT',
        body: JSON.stringify({ rapport, cloturer: true }),
      });
      onCloture();
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  }

  return (
    <div className="rapport-form">
      {erreur && <div className="alert-error">{erreur}</div>}
      <label className="field">
        <span>Rapport d'intervention</span>
        <textarea value={rapport} onChange={(e) => setRapport(e.target.value)} rows={3} />
      </label>
      <button className="primary-btn" onClick={handleCloturer} disabled={envoi}>
        {envoi ? 'Clôture…' : 'Clôturer l\u2019intervention'}
      </button>
    </div>
  );
}

function CommentairesSection({ demandeId, commentaires, onAjout }) {
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  async function handleEnvoyer() {
    if (!texte.trim()) return;
    setEnvoi(true);
    setErreur('');
    try {
      await apiFetch('/commentaires', {
        method: 'POST',
        body: JSON.stringify({ demande_id: demandeId, contenu: texte }),
      });
      setTexte('');
      onAjout();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="commentaires">
      {commentaires.length === 0 && <p className="empty-text">Aucun commentaire pour le moment.</p>}

      <ul className="commentaire-list">
        {commentaires.map((c) => (
          <li key={c.id} className="commentaire-item">
            <div className="commentaire-head">
              <span className="commentaire-auteur">{c.user?.name}</span>
              <span className="commentaire-date">
                {new Date(c.created_at).toLocaleString('fr-FR')}
              </span>
            </div>
            <p>{c.contenu}</p>
          </li>
        ))}
      </ul>

      {erreur && <div className="alert-error">{erreur}</div>}

      <div className="commentaire-form">
        <textarea
          placeholder="Ajouter un commentaire…"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          rows={2}
        />
        <button className="secondary-btn" onClick={handleEnvoyer} disabled={envoi}>
          {envoi ? 'Envoi…' : 'Envoyer'}
        </button>
      </div>
    </div>
  );
}