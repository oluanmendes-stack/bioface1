import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  supabase,
  createCorrida,
  getAuthLogs,
  getCorridas,
  getCurrentSession,
  getLocalUsuarios,
  deleteLocalUsuario,
  updateLocalUsuario,
} from '../services/supabase';
import { useAuth } from '../contexts/AuthContext';

function Admin() {
  const navigate = useNavigate();
  const { user: authUser, logout } = useAuth();

  const [activeNav, setActiveNav] = useState('admin');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [usuarios, setUsuarios] = useState([]);
  const [corridas, setCorridas] = useState([]);
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('usuarios');
  const [newRace, setNewRace] = useState({ nome: '', data_evento: '', local: '', distancia_km: '' });
  const [raceError, setRaceError] = useState('');
  const [creatingRace, setCreatingRace] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const checkAdminAndLoad = async () => {
      try {
        if (!supabase) {
          const session = await getCurrentSession();

          if (!session.authenticated) {
            navigate('/');
            return;
          }

          if (session.user.funcao !== 'admin') {
            navigate('/home');
            return;
          }

          setIsAdmin(true);
          setCurrentUser(session.user);
          setUsuarios(getLocalUsuarios().map(u => ({
            id: u.id,
            nome: u.nome_completo,
            email: u.email,
            funcao: u.funcao,
            status: 'Ativo',
            criado: new Date(u.criado_em).toLocaleDateString('pt-BR'),
          })));

          const corridasResult = await getCorridas();
          if (corridasResult.success) {
            setCorridas(corridasResult.corridas.map(c => ({
              id: c.id,
              nome: c.nome,
              data: new Date(c.data_evento).toLocaleDateString('pt-BR'),
              local: c.local || 'Não especificado',
              status: 'Agendada',
              criado: new Date(c.criado_em).toLocaleDateString('pt-BR'),
            })));
          }

          const logsResult = await getAuthLogs();
          if (logsResult.success) {
            setLogs(logsResult.logs.map(log => ({
              ...log,
              criado_em: new Date(log.criado_em).toLocaleString('pt-BR'),
            })));
          }
          return;
        }

        // Usa a sessão real do Supabase — não depende do localStorage
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();

        if (sessionError || !session) {
          navigate('/');
          return;
        }

        // Busca dados do usuário diretamente pelo auth.uid()
        const { data: userData, error: userError } = await supabase
          .from('usuarios')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (userError || !userData || userData.funcao !== 'admin') {
          navigate('/home');
          return;
        }

        setIsAdmin(true);
        setCurrentUser(userData);

        // Buscar todos os usuários (requer policy RLS de admin — ver supabase_setup_completo.sql)
        const { data: usuariosData, error: usuariosError } = await supabase
          .from('usuarios')
          .select('*')
          .order('criado_em', { ascending: false });

        if (usuariosError) {
          console.error('Erro ao buscar usuários:', usuariosError.message);
          // Pode ser bloqueio de RLS — ver instrução no README
        }

        if (usuariosData) {
          setUsuarios(usuariosData.map(u => ({
            id: u.id,
            nome: u.nome_completo,
            email: u.email,
            funcao: u.funcao,
            status: 'Ativo',
            criado: new Date(u.criado_em).toLocaleDateString('pt-BR'),
          })));
        }

        // Buscar corridas
        const { data: corridasData, error: corridasError } = await supabase
          .from('corridas')
          .select('*')
          .order('data_evento', { ascending: false });

        if (corridasError) {
          console.error('Erro ao buscar corridas:', corridasError.message);
        }

        if (corridasData) {
          setCorridas(corridasData.map(c => ({
            id: c.id,
            nome: c.nome,
            data: new Date(c.data_evento).toLocaleDateString('pt-BR'),
            local: c.local || 'Não especificado',
            status: 'Agendada',
            criado: new Date(c.criado_em).toLocaleDateString('pt-BR'),
          })));
        }

        const logsResult = await getAuthLogs();
        if (logsResult.success) {
          setLogs(logsResult.logs.map(log => ({
            ...log,
            criado_em: new Date(log.criado_em).toLocaleString('pt-BR'),
          })));
        }
      } catch (error) {
        console.error('Erro no Admin:', error);
      } finally {
        setIsLoading(false);
      }
    };

    checkAdminAndLoad();
  }, [navigate]);

  if (isLoading) {
    return <div className="loading-container">Carregando painel admin...</div>;
  }

  if (!isAdmin) {
    return null;
  }

  const handleNavClick = (navItem) => {
    setActiveNav(navItem);
    switch (navItem) {
      case 'home': navigate('/home'); break;
      case 'autenticacao': navigate('/autenticacao'); break;
      case 'resultado': navigate('/resultado'); break;
      default: break;
    }
  };

  const handleDeleteUsuario = async (id) => {
    if (window.confirm('Tem certeza que deseja excluir este usuário?')) {
      if (!supabase) {
        deleteLocalUsuario(id);
        setUsuarios(usuarios.filter(u => u.id !== id));
        return;
      }

      const { error } = await supabase.from('usuarios').delete().eq('id', id);
      if (!error) {
        setUsuarios(usuarios.filter(u => u.id !== id));
      } else {
        alert('Erro ao excluir usuário: ' + error.message);
      }
    }
  };

  const handleNewRaceChange = (e) => {
    const { name, value } = e.target;
    setNewRace(prev => ({ ...prev, [name]: value }));
    setRaceError('');
  };

  const handleCreateRace = async (e) => {
    e.preventDefault();
    setRaceError('');
    setCreatingRace(true);

    if (!newRace.nome || !newRace.data_evento || !newRace.local) {
      setRaceError('Por favor preencha nome, data e local da corrida.');
      setCreatingRace(false);
      return;
    }

    try {
      const result = await createCorrida(newRace);
      if (result.success) {
        setCorridas([{
          ...result.corrida,
          data: new Date(result.corrida.data_evento).toLocaleDateString('pt-BR'),
          local: result.corrida.local || 'Não especificado',
          status: 'Agendada',
          criado: new Date(result.corrida.criado_em).toLocaleDateString('pt-BR'),
        }, ...corridas]);
        setNewRace({ nome: '', data_evento: '', local: '', distancia_km: '' });
      } else {
        setRaceError(result.error || 'Erro ao criar corrida.');
      }
    } catch (error) {
      console.error('Erro ao criar corrida:', error);
      setRaceError('Erro ao criar corrida.');
    } finally {
      setCreatingRace(false);
    }
  };

  const handleProfilePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) setProfilePhoto(file);
  };

  const handleUploadProfilePhoto = async () => {
    if (!profilePhoto || !currentUser) {
      alert('Selecione uma foto antes de fazer upload');
      return;
    }

    setUploading(true);
    try {
      if (!supabase) {
        const reader = new FileReader();
        reader.onload = () => {
          const result = updateLocalUsuario(currentUser.id, { url_foto_perfil: reader.result });
          if (result.success) {
            setCurrentUser(result.user);
            setProfilePhoto(null);
            alert('Foto de perfil salva localmente!');
          }
          setUploading(false);
        };
        reader.onerror = () => {
          alert('Erro ao ler a imagem selecionada.');
          setUploading(false);
        };
        reader.readAsDataURL(profilePhoto);
        return;
      }

      const fileExt = profilePhoto.name.split('.').pop();
      const fileName = `${currentUser.id}-${Date.now()}.${fileExt}`;
      const filePath = `profile-photos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, profilePhoto);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('usuarios')
        .update({ url_foto_perfil: data.publicUrl })
        .eq('id', currentUser.id);

      if (updateError) throw updateError;

      alert('Foto de perfil enviada com sucesso!');
      setProfilePhoto(null);
      setCurrentUser({ ...currentUser, url_foto_perfil: data.publicUrl });
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      alert('Erro ao fazer upload: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-page">
      <div className="upload-header">
        <div className="upload-header-logo">
          <img src="/logo.webp" alt="BioFace" className="header-logo-small" />
        </div>
        <div className="upload-header-title">Administração</div>
        <button className="header-icon-btn" onClick={() => { logout(); navigate('/'); }} title="Sair">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 8 20 12 16 16"></polyline>
            <line x1="12" y1="12" x2="20" y2="12"></line>
          </svg>
        </button>
      </div>

      <div className="upload-content">
        <div className="admin-tabs">
          {['usuarios', 'corridas', 'logs', 'perfil'].map(tab => (
            <button
              key={tab}
              className={`admin-tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {activeTab === 'usuarios' && (
          <>
            <div className="upload-section-title">Usuários Cadastrados</div>
            <div className="admin-table">
              <table>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Email</th>
                    <th>Função</th>
                    <th>Cadastrado</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.length > 0 ? (
                    usuarios.map(u => (
                      <tr key={u.id}>
                        <td>{u.nome}</td>
                        <td>{u.email}</td>
                        <td>{u.funcao}</td>
                        <td>{u.criado}</td>
                        <td>
                          <button
                            className="btn-danger-small"
                            onClick={() => handleDeleteUsuario(u.id)}
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="empty-table-cell">
                        Nenhum usuário encontrado. Verifique a policy RLS da tabela usuarios.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'corridas' && (
          <>
            <div className="upload-section-title">Corridas</div>
            <div className="admin-form-card">
              <form onSubmit={handleCreateRace}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Nome</label>
                    <input type="text" name="nome" value={newRace.nome} onChange={handleNewRaceChange} placeholder="Nome da corrida" required />
                  </div>
                  <div className="form-group">
                    <label>Data do Evento</label>
                    <input type="date" name="data_evento" value={newRace.data_evento} onChange={handleNewRaceChange} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Local</label>
                    <input type="text" name="local" value={newRace.local} onChange={handleNewRaceChange} placeholder="Local da corrida" required />
                  </div>
                  <div className="form-group">
                    <label>Distância (km)</label>
                    <input type="number" step="0.01" name="distancia_km" value={newRace.distancia_km} onChange={handleNewRaceChange} placeholder="Ex: 10.00" />
                  </div>
                </div>
                {raceError && <div className="error-message">{raceError}</div>}
                <button type="submit" className="btn-primary" disabled={creatingRace}>
                  {creatingRace ? 'Criando corrida...' : 'Cadastrar Corrida'}
                </button>
              </form>
            </div>

            <div className="admin-table">
              <table>
                <thead>
                  <tr><th>Nome</th><th>Data</th><th>Local</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {corridas.length > 0 ? (
                    corridas.map(c => (
                      <tr key={c.id}>
                        <td>{c.nome}</td>
                        <td>{c.data}</td>
                        <td>{c.local}</td>
                        <td>{c.status}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="4" className="empty-table-cell">Nenhuma corrida encontrada</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="admin-stats">
              <div className="stat-card">
                <div className="stat-label">Total de Corridas</div>
                <div className="stat-value">{corridas.length}</div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'logs' && (
          <>
            <div className="upload-section-title">Logs de Autenticação</div>
            <div className="upload-section-subtitle">Registros recentes de login e tentativas faciais</div>
            <div className="admin-table">
              <table>
                <thead>
                  <tr><th>Usuário</th><th>Sucesso</th><th>Método</th><th>IP</th><th>Data / Hora</th></tr>
                </thead>
                <tbody>
                  {logs.length > 0 ? (
                    logs.map(log => (
                      <tr key={log.id}>
                        <td>{log.id_usuario}</td>
                        <td>{log.sucesso ? 'Sim' : 'Não'}</td>
                        <td>{log.metodo_autenticacao}</td>
                        <td>{log.endereco_ip || '---'}</td>
                        <td>{log.criado_em}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan="5" className="empty-table-cell">Nenhum log encontrado</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'perfil' && (
          <>
            <div className="upload-section-title">Foto de Perfil</div>
            <div className="upload-section-subtitle">Atualize sua foto de perfil</div>
            <div className="profile-upload-container">
              <div className="profile-upload-card">
                {currentUser?.url_foto_perfil && (
                  <div className="current-profile-photo">
                    <img src={currentUser.url_foto_perfil} alt="Perfil atual" className="profile-photo-img" />
                    <p>Foto de perfil atual</p>
                  </div>
                )}
                <div className="file-input-wrapper">
                  <input
                    type="file"
                    id="profile-photo-input"
                    onChange={handleProfilePhotoChange}
                    accept="image/*"
                    className="file-input"
                  />
                  <label htmlFor="profile-photo-input" className="file-input-label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="40" height="40">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                      <circle cx="12" cy="13" r="4"></circle>
                    </svg>
                    <div>Selecionar Foto</div>
                  </label>
                </div>
                {profilePhoto && (
                  <div className="selected-photo-info">
                    <p>Arquivo selecionado: {profilePhoto.name}</p>
                    <button className="btn-primary" onClick={handleUploadProfilePhoto} disabled={uploading}>
                      {uploading ? 'Enviando...' : 'Enviar Foto'}
                    </button>
                    <button className="btn-secondary" onClick={() => setProfilePhoto(null)} disabled={uploading}>
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="bottom-nav">
        <div className={`nav-item ${activeNav === 'home' ? 'active' : ''}`} onClick={() => handleNavClick('home')}>
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
          <div>Início</div>
        </div>
        <div className={`nav-item ${activeNav === 'autenticacao' ? 'active' : ''}`} onClick={() => handleNavClick('autenticacao')}>
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          <div>Facial</div>
        </div>
        <div className={`nav-item ${activeNav === 'resultado' ? 'active' : ''}`} onClick={() => handleNavClick('resultado')}>
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
            <circle cx="12" cy="13" r="4"></circle>
          </svg>
          <div>Fotos</div>
        </div>
        <div className={`nav-item ${activeNav === 'admin' ? 'active' : ''}`} onClick={() => handleNavClick('admin')}>
          <svg className="nav-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="1"></circle>
            <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m2.12 8.12l4.24 4.24M1 12h6m6 0h6M4.22 19.78l4.24-4.24m2.12-8.12l4.24-4.24"></path>
          </svg>
          <div>Admin</div>
        </div>
      </div>
    </div>
  );
}

export default Admin;
