import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

const STATUTS = [
  { label: 'En attente', color: 'var(--amber)' },
  { label: 'En cours', color: 'var(--blue)', pulse: true },
  { label: 'Résolue', color: 'var(--green)' },
  { label: 'Fermée', color: 'var(--slate)' },
];

const ROLE_REDIRECT = {
  admin: '/dashboard',
  technicien: '/dashboard',
  employe: '/dashboard',
};

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErreur('');
    setChargement(true);

    try {
      const res = await fetch('http://127.0.0.1:8000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErreur(data.error || 'Identifiants incorrects. Vérifiez votre e-mail et votre mot de passe.');
        setChargement(false);
        return;
      }

      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));

      navigate(ROLE_REDIRECT[data.user.role] || '/dashboard');
    } catch (err) {
      setErreur('Impossible de joindre le serveur. Vérifiez que le backend est bien lancé.');
      setChargement(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-panel">
        <div className="login-panel-grid" aria-hidden="true">
          <svg viewBox="0 0 400 400" className="grid-svg">
            <defs>
              <pattern id="dots" width="34" height="34" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="rgba(255,255,255,0.08)" />
              </pattern>
            </defs>
            <rect width="400" height="400" fill="url(#dots)" />
            <path className="signal-line signal-line--1" d="M20,300 L120,300 L150,220 L260,220 L290,120 L380,120" />
            <path className="signal-line signal-line--2" d="M0,80 L90,80 L120,160 L220,160 L250,260 L360,260 L360,380" />
          </svg>
        </div>

        <div className="login-panel-content">
          <div className="brand">
            <span className="brand-mark">SRM</span>
            <span className="brand-sub">MARRAKECH</span>
          </div>

          <h1 className="panel-heading">
            Portail des interventions<br />informatiques
          </h1>
          <p className="panel-copy">
            Centralisation des demandes de support, suivi des interventions
            techniques et affectation des équipes du département informatique.
          </p>

          <ul className="statut-legend">
            {STATUTS.map((s) => (
              <li key={s.label}>
                <span
                  className={`dot ${s.pulse ? 'dot--pulse' : ''}`}
                  style={{ '--dot-color': s.color }}
                />
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="login-form-side">
        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <span className="eyebrow">ACCÈS SÉCURISÉ</span>
          <h2>Connexion</h2>
          <p className="login-card-sub">
            Entrez vos identifiants pour accéder à votre espace.
          </p>

          {erreur && (
            <div className="alert-error" role="alert">
              {erreur}
            </div>
          )}

          <label className="field">
            <span>Adresse e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="prenom.nom@srm.ma"
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Mot de passe</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </label>

          <button type="submit" className="submit-btn" disabled={chargement}>
            {chargement ? 'Connexion en cours…' : 'Se connecter'}
          </button>

          <p className="login-footnote">
            Accès réservé au personnel du département informatique — SRM Marrakech.
          </p>
        </form>
      </div>
    </div>
  );
}
