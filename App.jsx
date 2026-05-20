import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Login from './pages/Login';
import CadastroFotografo from './pages/CadastroFotografo';
import CadastroAtleta from './pages/CadastroAtleta';
import CadastroAdmin from './pages/CadastroAdmin';
import Home from './pages/Home';
import AutenticacaoFacial from './pages/AutenticacaoFacial';
import Resultado from './pages/Resultado';
import Admin from './pages/Admin';
import Perfil from './pages/Perfil';
import Corridas from './pages/Corridas';
import CorridaDetalhes from './pages/CorridaDetalhes';
import EnviarFotos from './pages/EnviarFotos';
import AdminShortcut from './components/AdminShortcut';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/cadastro-fotografo" element={<CadastroFotografo />} />
          <Route path="/cadastro-atleta" element={<CadastroAtleta />} />
          <Route path="/cadastro-admin" element={<CadastroAdmin />} />
          <Route path="/home" element={<Home />} />
          <Route path="/autenticacao" element={<AutenticacaoFacial />} />
          <Route path="/resultado" element={<Resultado />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/corridas" element={<Corridas />} />
          <Route path="/corrida-detalhes/:id" element={<CorridaDetalhes />} />
          <Route path="/upload" element={<EnviarFotos />} />
        </Routes>
        <AdminShortcut />
      </AuthProvider>
    </Router>
  );
}

export default App;
