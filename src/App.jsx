import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Demandes from './pages/Demandes';
import DemandeDetail from './pages/DemandeDetail';
import Interventions from './pages/Interventions';
import Categories from './pages/Categories';
import Utilisateurs from './pages/Utilisateurs';
import Layout from './components/Layout';

function RequireAuth({ children }) {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/demandes" element={<Demandes />} />
        <Route path="/demandes/:id" element={<DemandeDetail />} />
        <Route path="/interventions" element={<Interventions />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/utilisateurs" element={<Utilisateurs />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;