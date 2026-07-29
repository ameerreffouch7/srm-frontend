import { useEffect, useState } from 'react';
import { apiFetch, getUser } from '../services/api';
import './Categories.css';

export default function Categories() {
  const user = getUser();
  const [categories, setCategories] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [modalOuvert, setModalOuvert] = useState(false);
  const [categorieEnEdition, setCategorieEnEdition] = useState(null);

  function charger() {
    setChargement(true);
    apiFetch('/categories')
      .then((data) => data && setCategories(data))
      .catch((err) => setErreur(err.message))
      .finally(() => setChargement(false));
  }

  useEffect(() => {
    charger();
  }, []);

  const estAdmin = user?.role === 'admin';

  async function handleSupprimer(c) {
    if (!confirm(`Supprimer la catégorie "${c.nom}" ? Les demandes liées pourraient être affectées.`)) return;
    try {
      await apiFetch(`/categories/${c.id}`, { method: 'DELETE' });
      charger();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div className="categories-page">
      <header className="page-header">
        <div>
          <span className="eyebrow">GESTION</span>
          <h1>Catégories</h1>
          <p>Catégories utilisées pour classer les demandes de support.</p>
        </div>
        {estAdmin && (
          <button
            className="primary-btn"
            onClick={() => {
              setCategorieEnEdition(null);
              setModalOuvert(true);
            }}
          >
            + Nouvelle catégorie
          </button>
        )}
      </header>

      {erreur && <div className="alert-error">{erreur}</div>}
      {chargement && <p className="loading-text">Chargement…</p>}

      {!chargement && categories.length === 0 && (
        <p className="empty-text">Aucune catégorie pour le moment.</p>
      )}

      {!chargement && categories.length > 0 && (
        <div className="categories-grid">
          {categories.map((c) => (
            <div className="categorie-card" key={c.id}>
              <h2>{c.nom}</h2>
              <p>{c.description || 'Aucune description.'}</p>
              {estAdmin && (
                <div className="categorie-actions">
                  <button
                    className="link-btn"
                    onClick={() => {
                      setCategorieEnEdition(c);
                      setModalOuvert(true);
                    }}
                  >
                    Modifier
                  </button>
                  <button className="link-btn link-btn--danger" onClick={() => handleSupprimer(c)}>
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOuvert && (
        <CategorieModal
          categorie={categorieEnEdition}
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

function CategorieModal({ categorie, onClose, onSauvegarde }) {
  const estEdition = Boolean(categorie);
  const [nom, setNom] = useState(categorie?.nom ?? '');
  const [description, setDescription] = useState(categorie?.description ?? '');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const body = { nom, description };
      if (estEdition) {
        await apiFetch(`/categories/${categorie.id}`, {
          method: 'PUT',
          body: JSON.stringify(body),
        });
      } else {
        await apiFetch('/categories', {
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
        <h2>{estEdition ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h2>

        {erreur && <div className="alert-error">{erreur}</div>}

        <label className="field">
          <span>Nom</span>
          <input value={nom} onChange={(e) => setNom(e.target.value)} required />
        </label>

        <label className="field">
          <span>Description</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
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