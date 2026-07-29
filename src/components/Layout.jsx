import { NavLink, Outlet } from 'react-router-dom';
import { getUser, logout } from '../services/api';
import './Layout.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Tableau de bord', icon: '◧' },
  { to: '/demandes', label: 'Demandes', icon: '◎' },
  { to: '/interventions', label: 'Interventions', icon: '◈' },
  { to: '/categories', label: 'Catégories', icon: '▤' },
  { to: '/utilisateurs', label: 'Utilisateurs', icon: '◍', adminOnly: true },
];

const ROLE_LABEL = {
  admin: 'Administrateur',
  technicien: 'Technicien',
  employe: 'Employé',
};

export default function Layout() {
  const user = getUser();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-mark">SRM</span>
          <span className="brand-sub">MARRAKECH</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.filter((item) => !item.adminOnly || user?.role === 'admin').map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item ${isActive ? 'nav-item--active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">{user?.name?.charAt(0) ?? '?'}</div>
            <div className="user-meta">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">{ROLE_LABEL[user?.role] ?? user?.role}</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}
