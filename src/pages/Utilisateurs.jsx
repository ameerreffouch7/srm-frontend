import { useEffect, useState } from 'react';
import { apiFetch, getUser } from '../services/api';
import './Utilisateurs.css';

const ROLE_LABEL = {
  employe: 'Employé',
  technicien: 'Technicien',
  admin: 'Administrateur',
};

const ROLE_COLOR = {
  employe: 'var(--slate)',
  technicien: 'var(--blue)',
  admin: 'var(--amber)',
};

export default function Utilisateurs() {
  const currentUser = getUser();
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [recherche, setRecherche] = useState('');
  const [filtreRole, setFiltreRole] = useState('Tous');
  const [modalOuvert, setModalOuvert] = useState(false);
  const [utilisateurEnEdition, setUtilisateurEnEdition] = useState(null);

  function charger() {
    setChargement(true);
    apiFetch('/utilisateurs')
      .then((data) => data && setUtilisateurs(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }

  useEffect(() => {
    charger();
  }, []);

  if (currentUser?.role !== 'admin') {
    return (
      <div>
        <span className="eyebrow">GESTION</span>
        <h1 className="page-title">Accès refusé</h1>
        <p className="empty-text">Cette page est réservée à l'administrateur.</p>
      </div>
    );
  }

  const filtres = utilisateurs.filter((u) => {
    if (filtreRole !== 'Tous' && u.role !== filtreRole) return false;
    if (recherche) {
      const r = recherche.toLowerCase();
      if (!u.name.toLowerCase().includes(r) && !u.email.toLowerCase().includes(r)) return false;
    }
    return true;
  });

  async function handleSupprimer(u) {
    if (u.id === currentUser.id) {
      alert('Vous ne pouvez pas supprimer votre propre compte.');
      return;
    }
    if (!confirm(`Supprimer l'utilisateur "${u.name}" ? Cette action est irréversible.`)) return;

    try {
      await apiFetch(`/utilisateurs/${u.id}`, { method: 'DELETE' });
      charger();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="utilisateurs-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">GESTION</span>
          <h1>Utilisateurs</h1>
          <p>Employés, techniciens et administrateurs du système.</p>
        </div>
        <button
          className="primary-btn"
          onClick={() => {
            setUtilisateurEnEdition(null);
            setModalOuvert(true);
          }}
        >
          + Nouvel utilisateur
        </button>
      </header>

      <div className="filters-bar">
        <input
          className="search-input"
          placeholder="Rechercher un nom ou un e-mail…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        <select value={filtreRole} onChange={(e) => setFiltreRole(e.target.value)}>
          <option value="Tous">Tous les rôles</option>
          <option value="employe">Employé</option>
          <option value="technicien">Technicien</option>
          <option value="admin">Administrateur</option>
        </select>
      </div>

      {erreur && <div className="alert-error">{erreur}</div>}
      {chargement && <p className="loading-text">Chargement…</p>}

      {!chargement && filtres.length === 0 && (
        <p className="empty-text">Aucun utilisateur ne correspond à ces critères.</p>
      )}

      {!chargement && filtres.length > 0 && (
        <div className="utilisateurs-table">
          <div className="table-head">
            <span>Nom</span>
            <span>E-mail</span>
            <span>Rôle</span>
            <span>Actions</span>
          </div>

          {filtres.map((u) => (
            <div className="table-row" key={u.id}>
              <span className="row-titre">
                {u.name}
                {u.id === currentUser.id && <span className="you-tag">Vous</span>}
              </span>
              <span className="row-muted">{u.email}</span>
              <span>
                <span className="role-badge" style={{ color: ROLE_COLOR[u.role], borderColor: ROLE_COLOR[u.role] }}>
                  {ROLE_LABEL[u.role] || u.role}
                </span>
              </span>
              <span className="row-actions">
                <button
                  className="link-btn"
                  onClick={() => {
                    setUtilisateurEnEdition(u);
                    setModalOuvert(true);
                  }}
                >
                  Modifier
                </button>
                <button className="link-btn link-btn--danger" onClick={() => handleSupprimer(u)}>
                  Supprimer
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      {modalOuvert && (
        <UtilisateurModal
          utilisateur={utilisateurEnEdition}
          onClose={() => setModalOuvert(false)}
          onSauvegarde={() => {
            setModalOuvert(false);
            charger();
          }}
        />
      )}
    </div>
  );
}

function UtilisateurModal({ utilisateur, onClose, onSauvegarde }) {
  const estEdition = Boolean(utilisateur);
  const [name, setName] = useState(utilisateur?.name ?? '');
  const [email, setEmail] = useState(utilisateur?.email ?? '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(utilisateur?.role ?? 'employe');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur('');

    if (!estEdition && !password) {
      setErreur('Le mot de passe est requis à la création.');
      return;
    }

    setEnvoi(true);
    try {
      const body = { name, email, role };
      if (password) body.password = password;

      if (estEdition) {
        await apiFetch(`/utilisateurs/${utilisateur.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
      } else {
        await apiFetch('/utilisateurs', {
          method: 'POST',
          body: JSON.stringify(body),
        });
      }
      onSauvegarde();
    } catch (err) {
      setErreur(err.message);
      setEnvoi(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{estEdition ? 'Modifier l\u2019utilisateur' : 'Nouvel utilisateur'}</h2>

        {erreur && <div className="alert-error">{erreur}</div>}

        <label className="field">
          <span>Nom complet</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>

        <label className="field">
          <span>E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>

        <label className="field">
          <span>Mot de passe {estEdition && '(laisser vide pour ne pas changer)'}</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={estEdition ? '••••••••' : ''}
          />
        </label>

        <label className="field">
          <span>Rôle</span>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="employe">Employé</option>
            <option value="technicien">Technicien</option>
            <option value="admin">Administrateur</option>
          </select>
        </label>

        <div className="modal-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="primary-btn" disabled={envoi}>
            {envoi ? 'Enregistrement…' : estEdition ? 'Enregistrer' : 'Créer'}
          </button>
        </div>
      </form>
    </div>
  );
}