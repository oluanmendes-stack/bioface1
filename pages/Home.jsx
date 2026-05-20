import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession, getAtletaFotos, getInscricoesAtleta, supabase } from '../services/supabase';

function Home() {
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState('home');
  const [userName, setUserName] = useState('Usuário');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [stats, setStats] = useState({ fotos: 0, eventos: 0 });
  const [recentEvents, setRecentEvents] = useState([]);
  const [lastPhoto, setLastPhoto] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        const session = await getCurrentSession();
        if (!session.authenticated) {
          navigate('/');
          return;
        }

        const user = session.user;
        const firstName = user.nome_completo ? user.nome_completo.split(' ')[0] : 'Usuário';
        setUserName(firstName);
        setProfilePhotoUrl(user.url_foto_perfil || null);

        // Buscar estatísticas reais
        if (user.funcao === 'atleta') {
          // Buscar atleta ID
          const { data: atletaData } = await fetchAtletaId(user.id);
          if (atletaData) {
            const fotosResult = await getAtletaFotos(atletaData.id);
            const inscricoesResult = await getInscricoesAtleta(atletaData.id);

            setStats({
              fotos: fotosResult.success ? fotosResult.fotos.length : 0,
              eventos: inscricoesResult.success ? inscricoesResult.inscricoes.length : 0
            });

            if (fotosResult.success && fotosResult.fotos.length > 0) {
              setLastPhoto(fotosResult.fotos[0].caminho_url_publico);
            }

            if (inscricoesResult.success) {
              const events = inscricoesResult.inscricoes.map(ins => ({
                id: ins.id,
                name: ins.corridas.nome,
                date: new Date(ins.corridas.data_evento).toLocaleDateString('pt-BR', {
                  day: 'numeric', month: 'short', year: 'numeric'
                })
              }));
              setRecentEvents(events);
            }
          }
        }
      } catch (error) {
        console.error('Erro ao carregar dados da Home:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserData();
  }, [navigate]);

  // Função auxiliar para buscar ID do atleta (deveria estar no service)
  const fetchAtletaId = async (userId) => {
    if (!supabase) {
      return { data: { id: userId } };
    }

    return await supabase.from('atletas').select('id').eq('id_usuario', userId).single();
  };

  const handleNavClick = (navItem) => {
    setActiveNav(navItem);
    switch(navItem) {
      case 'autenticacao':
        navigate('/autenticacao');
        break;
      case 'resultado':
        navigate('/resultado');
        break;
      case 'corridas':
        navigate('/corridas');
        break;
      case 'perfil':
        navigate('/perfil');
        break;
      default:
        break;
    }
  };

  if (isLoading) {
    return <div className="loading-screen">Carregando...</div>;
  }

  return (
    <div className="home-page">
      <div className="home-header">
        <div className="home-header-top">
          <button className="menu-toggle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <h1 className="home-greeting">Olá, {userName}!</h1>
          <div className="profile-avatar">
            <img
              src={profilePhotoUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userName)}`}
              alt="Perfil"
            />
          </div>
        </div>
      </div>

      <div className="home-content">
        <div className="stats-section">
          <h2>Suas estatísticas</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="stat-icon">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                <circle cx="12" cy="13" r="4"></circle>
              </svg>
              <div className="stat-label">Fotos encontradas:</div>
              <div className="stat-value">{stats.fotos}</div>
            </div>
            <div className="stat-card">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="stat-icon">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <div className="stat-label">Eventos:</div>
              <div className="stat-value">{stats.eventos}</div>
            </div>
          </div>
        </div>

        {recentEvents.length > 0 && (
          <div className="recent-events-section">
            <h2>Corridas recentes</h2>
            <div className="events-list">
              {recentEvents.map((event) => (
                <div key={event.id} className="event-item">
                  <div className="event-name">{event.name}</div>
                  <div className="event-date">{event.date} <span className="arrow">›</span></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {lastPhoto && (
          <div className="highlight-section">
            <h2>Último destaque</h2>
            <div className="highlight-image">
              <img src={lastPhoto} alt="Destaque" />
            </div>
          </div>
        )}

        {recentEvents.length === 0 && !lastPhoto && (
          <div className="empty-state">
            <p>Você ainda não possui corridas registradas.</p>
            <button className="btn-primary" onClick={() => navigate('/corridas')}>
              Ver Corridas Disponíveis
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
          className={`nav-item ${activeNav === 'corridas' ? 'active' : ''}`}
          onClick={() => handleNavClick('corridas')}
        >
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
            <polyline points="13 2 13 9 20 9"></polyline>
          </svg>
          <div>Corridas</div>
        </div>
      </div>
    </div>
  );
}

export default Home;
