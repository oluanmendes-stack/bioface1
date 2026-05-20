import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession, getAtletaFotos, supabase } from '../services/supabase';

function Resultado() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('resultado');
  const [searchTerm, setSearchTerm] = useState('');
  const [fotos, setFotos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadFotos = async () => {
      try {
        const session = await getCurrentSession();
        if (!session.authenticated) {
          navigate('/');
          return;
        }

        const user = session.user;
        
        // Buscar atleta ID (deveria estar abstraído, mas vamos fazer aqui por enquanto)
        const atletaData = !supabase
          ? { id: user.id }
          : (await supabase.from('atletas').select('id').eq('id_usuario', user.id).single()).data;

        if (atletaData) {
          const result = await getAtletaFotos(atletaData.id);
          if (result.success) {
            setFotos(result.fotos);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar fotos:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadFotos();
  }, [navigate]);

  const handleNavClick = (navItem) => {
    setActiveNav(navItem);
    switch(navItem) {
      case 'home':
        navigate('/home');
        break;
      case 'autenticacao':
        navigate('/autenticacao');
        break;
      case 'perfil':
        navigate('/perfil');
        break;
      default:
        break;
    }
  };

  const filteredFotos = fotos.filter(foto => 
    foto.tipo_captura?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (foto.corridas?.nome && foto.corridas.nome.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div className="upload-header-logo">
          <img src="/logo.webp" alt="BioFace" className="header-logo-small" />
        </div>
        <div className="upload-header-title">Minha Galeria</div>
        <button className="header-icon-btn" title="Filtros">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
          </svg>
        </button>
      </div>

      <div className="upload-content">
        <div className="search-container">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder="Buscar Fotos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="loading-container">Carregando sua galeria...</div>
        ) : filteredFotos.length > 0 ? (
          <div className="fotos-gallery-grid">
            {filteredFotos.map((foto) => (
              <div key={foto.id} className="foto-gallery-card">
                <div className="foto-image-wrapper">
                  <img 
                    src={foto.caminho_url_publico} 
                    alt={`Foto ${foto.tipo_captura}`} 
                    className="foto-image" 
                  />
                  <div className="foto-info-overlay">
                    <span>{foto.tipo_captura}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>Nenhuma foto encontrada.</p>
            <button className="btn-primary" onClick={() => navigate('/autenticacao')}>
              Fazer Reconhecimento Facial
            </button>
          </div>
        )}
      </div>

      <div className="bottom-nav">
        <div
          className={`nav-item ${activeNav === 'home' ? 'active' : ''}`}
          onClick={() => handleNavClick('home')}
        >
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <div>Início</div>
        </div>
        <div
          className={`nav-item ${activeNav === 'autenticacao' ? 'active' : ''}`}
          onClick={() => handleNavClick('autenticacao')}
        >
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <div>Facial</div>
        </div>
        <div
          className={`nav-item ${activeNav === 'resultado' ? 'active' : ''}`}
          onClick={() => handleNavClick('resultado')}
        >
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
            <circle cx="12" cy="13" r="4"></circle>
          </svg>
          <div>Fotos</div>
        </div>
        <div
          className={`nav-item ${activeNav === 'perfil' ? 'active' : ''}`}
          onClick={() => handleNavClick('perfil')}
        >
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <div>Perfil</div>
        </div>
      </div>
    </div>
  );
}

export default Resultado;
