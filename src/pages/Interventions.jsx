import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, getUser } from '../services/api';
import './Interventions.css';

export default function Interventions() {
  const user = getUser();
  const [interventions, setInterventions] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [filtreStatut, setFiltreStatut] = useState('Toutes');

  useEffect(() => {
    apiFetch('/interventions')
      .then((data) => data && setInterventions(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }, []);

  const filtrees = interventions.filter((i) => {
    if (filtreStatut === 'En cours') return !i.date_fin;
    if (filtreStatut === 'Clôturées') return Boolean(i.date_fin);
    return true;
  });

  return (
    <div className="interventions-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">SUIVI</span>
          <h1>Interventions</h1>
          <p>
            {user?.role === 'technicien'
              ? 'Vos interventions techniques.'
              : user?.role === 'employe'
              ? 'Interventions liées à vos demandes.'
              : 'Toutes les interventions du département.'}
          </p>
        </div>
      </header>

      <div className="filters-bar">
        <select value={filtreStatut} onChange={(e) => setFiltreStatut(e.target.value)}>
          <option value="Toutes">Toutes</option>
          <option value="En cours">En cours</option>
          <option value="Clôturées">Clôturées</option>
        </select>
      </div>

      {erreur && <div className="alert-error">{erreur}</div>}
      {chargement && <p className="loading-text">Chargement…</p>}

      {!chargement && filtrees.length === 0 && (
        <p className="empty-text">Aucune intervention ne correspond à ces critères.</p>
      )}

      {!chargement && filtrees.length > 0 && (
        <div className="interventions-table">
          <div className="table-head">
            <span>Demande</span>
            <span>Technicien</span>
            <span>Début</span>
            <span>Fin</span>
            <span>Statut</span>
          </div>

          {filtrees.map((i) => (
            <Link to={`/demandes/${i.demande_id}`} key={i.id} className="table-row">
              <span className="row-titre">{i.demande?.titre || `Demande #${i.demande_id}`}</span>
              <span className="row-muted">{i.technicien?.name}</span>
              <span className="row-muted">
                {i.date_debut ? new Date(i.date_debut).toLocaleDateString('fr-FR') : '—'}
              </span>
              <span className="row-muted">
                {i.date_fin ? new Date(i.date_fin).toLocaleDateString('fr-FR') : '—'}
              </span>
              <span>
                {i.date_fin ? (
                  <span className="statut-badge" style={{ color: 'var(--green)', borderColor: 'var(--green)' }}>
                    Clôturée
                  </span>
                ) : (
                  <span className="statut-badge" style={{ color: 'var(--blue)', borderColor: 'var(--blue)' }}>
                    En cours
                  </span>
                )}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}