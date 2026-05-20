import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCorridaDetalhes, getCurrentSession } from '../services/supabase';

function CorridaDetalhes() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [activeNav] = useState('corridas');
  const [corrida, setCorrida] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadCorrida = async () => {
      try {
        const result = await getCorridaDetalhes(id);
        if (result.success) {
          setCorrida(result.corrida);
        }
      } catch (error) {
        console.error('Erro ao carregar detalhes da corrida:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadCorrida();
  }, [id]);

  const handleNavClick = (navItem) => {
    switch(navItem) {
      case 'home':
        navigate('/home');
        break;
      case 'autenticacao':
        navigate('/autenticacao');
        break;
      case 'resultado':
        navigate('/resultado');
        break;
      case 'corridas':
        navigate('/corridas');
        break;
      default:
        break;
    }
  };

  if (isLoading) {
    return <div className="loading-container">Carregando detalhes...</div>;
  }

  if (!corrida) {
    return (
      <div className="upload-page">
        <div className="upload-header">
          <button className="header-icon-btn" onClick={() => navigate('/corridas')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
          </button>
          <div className="upload-header-title">Corrida não encontrada</div>
        </div>
      </div>
    );
  }

  return (
    <div className="upload-page">
      <div className="upload-header">
        <button className="header-icon-btn" onClick={() => navigate('/corridas')} title="Voltar">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <path d="M19 12H5M12 19l-7-7 7-7"></path>
          </svg>
        </button>
        <div className="upload-header-title">Detalhes da Corrida</div>
      </div>

      <div className="upload-content">
        <div className="race-details-header">
          <div className="race-details-badge-container">
            <span className="race-details-category">{corrida.modalidade || 'Corrida'}</span>
            <span className={`race-details-status ${new Date(corrida.data_evento) < new Date() ? 'concluída' : 'aberta'}`}>
              {new Date(corrida.data_evento) < new Date() ? 'Concluída' : 'Aberta'}
            </span>
          </div>
          <h1 className="race-details-title">{corrida.nome}</h1>
          <p className="race-details-description">{corrida.descricao}</p>
        </div>

        <div className="race-details-card">
          <div className="race-info-grid">
            <div className="race-info-box">
              <div>
                <p className="race-info-label">Data</p>
                <p className="race-info-value">{new Date(corrida.data_evento).toLocaleDateString('pt-BR')}</p>
              </div>
            </div>
            <div className="race-info-box">
              <div>
                <p className="race-info-label">Local</p>
                <p className="race-info-value">{corrida.local}</p>
              </div>
            </div>
            {corrida.distancias && (
              <div className="race-info-box">
                <div>
                  <p className="race-info-label">Distâncias</p>
                  <p className="race-info-value">{corrida.distancias}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="race-details-card">
          <h2 className="race-details-section-title">Informações</h2>
          <p className="race-details-full-description">
            {corrida.informacoes_adicionais || 'Nenhuma informação adicional disponível para esta corrida.'}
          </p>
        </div>
      </div>

      <div className="bottom-nav">
        {/* Nav items omitidos por brevidade, mantidos iguais aos outros componentes */}
        <div className="nav-item" onClick={() => handleNavClick('home')}>Início</div>
        <div className="nav-item" onClick={() => handleNavClick('autenticacao')}>Facial</div>
        <div className="nav-item" onClick={() => handleNavClick('resultado')}>Fotos</div>
        <div className="nav-item active" onClick={() => handleNavClick('corridas')}>Corridas</div>
      </div>
    </div>
  );
}

export default CorridaDetalhes;
