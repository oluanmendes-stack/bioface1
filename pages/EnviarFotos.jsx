import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getCurrentSession,
  getCorridas,
  getLocalUsuarios,
  saveFoto,
  supabase,
} from '../services/supabase';
import { fileToDataUrl, identifyRunnerPhotos } from '../services/deepface';

function EnviarFotos() {
  const navigate = useNavigate();
  const [selectedEvent, setSelectedEvent] = useState('');
  const [corridas, setCorridas] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeNav, setActiveNav] = useState('enviar');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');

  useEffect(() => {
    const loadData = async () => {
      const session = await getCurrentSession();
      if (!session.authenticated || session.user.funcao !== 'fotografo') {
        navigate('/home');
        return;
      }

      const result = await getCorridas();
      if (result.success && result.corridas.length > 0) {
        setCorridas(result.corridas);
        setSelectedEvent(result.corridas[0].id);
      }
    };
    loadData();
  }, [navigate]);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFiles(files);
    }
  };

  const handleUploadClick = () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = 'image/*';
    fileInput.onchange = (e) => {
      const files = Array.from(e.target.files);
      if (files.length > 0) {
        handleFiles(files);
      }
    };
    fileInput.click();
  };

  const handleFiles = async (files) => {
    setIsUploading(true);
    setUploadProgress(10);
    setProcessingMessage('Preparando imagens...');

    try {
      const session = await getCurrentSession();
      const currentUser = session.user;
      const photos = await Promise.all(files.map(async (file) => ({
        filename: file.name,
        image: await fileToDataUrl(file),
      })));

      setUploadProgress(35);

      if (!supabase) {
        const references = getLocalUsuarios()
          .filter((user) => user.funcao === 'atleta')
          .map((user) => ({
            id: user.id,
            name: user.nome_completo || user.email,
            image: user.face_reference_url || user.url_foto_perfil,
          }))
          .filter((reference) => Boolean(reference.image));

        if (references.length === 0) {
          throw new Error('Nenhum atleta possui foto de referência. Cadastre a foto de perfil ou registre o rosto do atleta primeiro.');
        }

        setProcessingMessage('Comparando rostos com DeepFace...');
        const results = await identifyRunnerPhotos({ references, photos });
        setUploadProgress(80);

        let identifiedCount = 0;
        for (const result of results) {
          const originalPhoto = photos.find((photo) => photo.filename === result.filename);
          if (result.best_match && originalPhoto) {
            identifiedCount += 1;
            await saveFoto({
              id_atleta: result.best_match.id,
              id_fotografo: currentUser.id,
              id_corrida: selectedEvent || null,
              caminho_arquivo: result.filename,
              caminho_url_publico: originalPhoto.image,
              tipo_captura: 'corrida',
              status_processamento: 'identificada_deepface',
              pontuacao_distancia: result.best_match.distance,
            });
          }
        }

        setUploadProgress(100);
        setProcessingMessage('');
        alert(`${identifiedCount} foto(s) identificada(s) com DeepFace.`);
      } else {
        setUploadProgress(100);
        alert('Para Supabase, conecte este fluxo ao Storage e envie as fotos para o endpoint DeepFace.');
      }
    } catch (error) {
      console.error('Erro ao identificar fotos:', error);
      alert(error.message || 'Erro ao identificar fotos com DeepFace.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleNavClick = (navItem) => {
    setActiveNav(navItem);
    switch(navItem) {
      case 'home': navigate('/home'); break;
      case 'perfil': navigate('/perfil'); break;
      default: break;
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div className="upload-header-title">Enviar Fotos</div>
      </div>

      <div className="upload-content">
        <div className="upload-section-title">Upload de Profissional</div>
        <div className="upload-section-subtitle">Vincule fotos aos eventos e atletas</div>

        <div className="form-group" style={{ marginBottom: '24px' }}>
          <label style={{ gap: '8px', marginBottom: '8px' }}>Evento Correspondente</label>
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="event-select"
          >
            {corridas.length > 0 ? (
              corridas.map(c => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))
            ) : (
              <option value="">Nenhum evento disponível</option>
            )}
          </select>
        </div>

        <div
          className={`upload-area ${isDragging ? 'dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleUploadClick}
        >
          <div className="upload-area-text">Clique ou arraste as fotos aqui</div>
          <div className="upload-area-hint">Suporta JPG, PNG e WebP</div>
        </div>

        {isUploading && (
          <div className="progress-section">
            <div className="progress-title">Progresso do envio</div>
            <div className="progress-info">
              <span>Processando imagens...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${uploadProgress}%` }}></div>
            </div>
            {processingMessage && <div className="upload-area-hint">{processingMessage}</div>}
          </div>
        )}

        <div className="warning-box">
          <div className="warning-text">
            <h4>Segurança e Qualidade</h4>
            <p>Os arquivos são processados para reconhecimento facial automático.</p>
          </div>
        </div>
      </div>

      <div className="bottom-nav">
        <div className="nav-item" onClick={() => handleNavClick('home')}>Início</div>
        <div className="nav-item active">Enviar</div>
        <div className="nav-item" onClick={() => handleNavClick('perfil')}>Perfil</div>
      </div>
    </div>
  );
}

export default EnviarFotos;
