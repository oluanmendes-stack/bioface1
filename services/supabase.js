import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || process.env.REACT_APP_SUPABASE_ANON_KEY;

// Criar cliente Supabase com fallback
let supabase = null;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    console.error('Erro ao criar cliente Supabase:', error);
  }
}

export { supabase };

const LOCAL_USERS_KEY = 'bioface_local_users';
const LOCAL_LOGS_KEY = 'bioface_local_auth_logs';
const LOCAL_CORRIDAS_KEY = 'bioface_local_corridas';
const LOCAL_FOTOS_KEY = 'bioface_local_fotos';

const readLocalList = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
};

const writeLocalList = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const notifyLocalAuthChange = () => {
  window.dispatchEvent(new Event('bioface-auth-change'));
};

const publicUser = (user) => {
  const { password, ...safeUser } = user;
  return safeUser;
};

const createLocalSession = (user) => ({
  access_token: `local-${user.id}`,
  user: { id: user.id, email: user.email },
  provider: 'local',
});

const appendLocalLog = (userId, success, metodo = 'login_local') => {
  const logs = readLocalList(LOCAL_LOGS_KEY);
  logs.unshift({
    id: `local-log-${Date.now()}`,
    id_usuario: userId,
    metodo_autenticacao: metodo,
    sucesso: success,
    endereco_ip: 'local',
    criado_em: new Date().toISOString(),
  });
  writeLocalList(LOCAL_LOGS_KEY, logs.slice(0, 50));
};

export const getLocalUsuarios = () => readLocalList(LOCAL_USERS_KEY).map(publicUser);

export const deleteLocalUsuario = (id) => {
  writeLocalList(LOCAL_USERS_KEY, readLocalList(LOCAL_USERS_KEY).filter((user) => user.id !== id));
  return { success: true };
};

export const updateLocalUsuario = (id, updates) => {
  const users = readLocalList(LOCAL_USERS_KEY);
  const updatedUsers = users.map((user) => (
    user.id === id ? { ...user, ...updates } : user
  ));
  const updatedUser = updatedUsers.find((user) => user.id === id);

  writeLocalList(LOCAL_USERS_KEY, updatedUsers);

  if (updatedUser) {
    const currentUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (currentUser?.id === id) {
      localStorage.setItem('user', JSON.stringify(publicUser(updatedUser)));
      notifyLocalAuthChange();
    }
  }

  return { success: Boolean(updatedUser), user: updatedUser ? publicUser(updatedUser) : null };
};

/**
 * Criar novo usuário com autenticação
 */
export const signUp = async (email, password, userData) => {
  try {
    if (!supabase) {
      const users = readLocalList(LOCAL_USERS_KEY);
      const normalizedEmail = email.trim().toLowerCase();

      if (users.some((user) => user.email === normalizedEmail)) {
        throw new Error('Este e-mail já está cadastrado localmente.');
      }

      const user = {
        id: `local-${Date.now()}`,
        email: normalizedEmail,
        password,
        nome_completo: userData.nome_completo || '',
        funcao: userData.funcao || 'atleta',
        criado_em: new Date().toISOString(),
        url_foto_perfil: null,
        ...userData,
      };
      const safeUser = publicUser(user);
      const session = createLocalSession(user);

      users.push(user);
      writeLocalList(LOCAL_USERS_KEY, users);
      localStorage.setItem('user', JSON.stringify(safeUser));
      localStorage.setItem('session', JSON.stringify(session));
      notifyLocalAuthChange();
      appendLocalLog(user.id, true, 'cadastro_local');

      return {
        success: true,
        user: safeUser,
        session,
        message: 'Usuário registrado localmente com sucesso!',
      };
    }

    // Registrar no Supabase Auth com metadados do usuário.
    // O trigger 'handle_new_user' no banco cria automaticamente
    // o registro na tabela 'usuarios' usando esses metadados.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nome_completo: userData.nome_completo || '',
          funcao: userData.funcao || 'atleta',
        },
      },
    });

    if (error) throw error;

    const userId = data.user.id;

    // Aguardar um momento para o trigger criar o registro do usuário
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Criar registro específico (atleta ou fotógrafo)
    if (userData.funcao === 'atleta') {
      const { error: athleteError } = await supabase
        .from('atletas')
        .insert([
          {
            id_usuario: userId,
            numero_inscricao: userData.numero_inscricao || null,
            data_nascimento: userData.data_nascimento || null,
            telefone: userData.telefone || null,
            endereco: userData.endereco || null,
            cidade: userData.cidade || null,
            estado: userData.estado || null,
            cep: userData.cep || null,
            nome_time: userData.nome_time || null,
          },
        ]);

      if (athleteError) throw athleteError;
    } else if (userData.funcao === 'fotografo') {
      const { error: photoError } = await supabase
        .from('fotografos')
        .insert([
          {
            id_usuario: userId,
            nome_profissional: userData.nome_profissional || null,
            telefone: userData.telefone || null,
            endereco: userData.endereco || null,
            especializacao: userData.especializacao || null,
            numero_licenca: userData.numero_licenca || null,
          },
        ]);

      if (photoError) throw photoError;
    }

    return {
      success: true,
      user: data.user,
      message: 'Usuário registrado com sucesso!',
    };
  } catch (error) {
    console.error('Erro ao registrar:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Login com email e senha
 */

export const signIn = async (email, password) => {
  try {
    if (!supabase) {
      const normalizedEmail = email.trim().toLowerCase();
      const users = readLocalList(LOCAL_USERS_KEY);
      const user = users.find((item) => item.email === normalizedEmail && item.password === password);

      if (!user) {
        appendLocalLog(normalizedEmail, false);
        throw new Error('E-mail ou senha inválidos.');
      }

      const safeUser = publicUser(user);
      const session = createLocalSession(user);
      localStorage.setItem('user', JSON.stringify(safeUser));
      localStorage.setItem('session', JSON.stringify(session));
      notifyLocalAuthChange();
      appendLocalLog(user.id, true);

      return {
        success: true,
        user: safeUser,
        session,
        message: 'Login local realizado com sucesso!',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Tenta buscar dados do usuário com retry (trigger pode ter delay)
    let userData = null;
    for (let i = 0; i < 5; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      const { data: u, error: uError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (u) { userData = u; break; }
    }

    if (!userData) throw new Error('Usuário não encontrado na tabela usuarios. Verifique o trigger handle_new_user.');

    return {
      success: true,
      user: userData,
      session: data.session,
      message: 'Login realizado com sucesso!',
    };
  } catch (error) {
    console.error('Erro ao fazer login:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Fazer logout
 */
export const signOut = async () => {
  try {
    if (!supabase) {
      localStorage.removeItem('user');
      localStorage.removeItem('session');
      notifyLocalAuthChange();
      return { success: true };
    }

    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    return {
      success: true,
      message: 'Logout realizado com sucesso!',
    };
  } catch (error) {
    console.error('Erro ao fazer logout:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Obter sessão atual
 */
export const getCurrentSession = async () => {
  try {
    if (!supabase) {
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const session = JSON.parse(localStorage.getItem('session') || 'null');

      return {
        authenticated: Boolean(user && session),
        user,
        session,
      };
    }

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) throw error;

    if (session) {
      // Buscar dados do usuário
      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (userError) throw userError;

      return {
        authenticated: true,
        user: userData,
        session,
      };
    }

    return {
      authenticated: false,
      user: null,
      session: null,
    };
  } catch (error) {
    console.error('Erro ao obter sessão:', error);
    return {
      authenticated: false,
      user: null,
      session: null,
      error: error.message,
    };
  }
};

/**
 * Registrar autenticação facial
 */
export const logFacialAuthentication = async (
  userId,
  success,
  distanceScore,
  confidenceLevel,
  ipAddress = null
) => {
  try {
    if (!supabase) {
      appendLocalLog(userId, success, 'reconhecimento_facial_local');
      return { success: true };
    }

    const { error } = await supabase
      .from('registros_autenticacao')
      .insert([
        {
          id_usuario: userId,
          metodo_autenticacao: 'reconhecimento_facial',
          sucesso: success,
          pontuacao_distancia: distanceScore,
          nivel_confianca: confidenceLevel,
          endereco_ip: ipAddress,
          agente_usuario: navigator.userAgent,
        },
      ]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Erro ao registrar autenticação:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Salvar descritor facial do usuário
 */
export const saveFaceDescriptor = async (userId, descriptor, confidenceScore) => {
  try {
    if (!supabase) {
      localStorage.setItem(`bioface_local_descriptor_${userId}`, JSON.stringify({
        descriptor: Array.from(descriptor),
        confidenceScore,
        criado_em: new Date().toISOString(),
      }));
      return { success: true };
    }

    const { error } = await supabase
      .from('biometria_facial')
      .insert([
        {
          id_usuario: userId,
          descritor_facial: descriptor,
          pontuacao_confianca: confidenceScore,
        },
      ]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Erro ao salvar descritor facial:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter descritores faciais do usuário
 */
export const getFaceDescriptors = async (userId) => {
  try {
    if (!supabase) {
      const descriptor = JSON.parse(localStorage.getItem(`bioface_local_descriptor_${userId}`) || 'null');
      return { success: true, descriptors: descriptor ? [descriptor] : [] };
    }

    const { data, error } = await supabase
      .from('biometria_facial')
      .select('*')
      .eq('id_usuario', userId)
      .order('criado_em', { ascending: false });

    if (error) throw error;

    return { success: true, descriptors: data };
  } catch (error) {
    console.error('Erro ao obter descritores faciais:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter dados do atleta
 */
export const getAthleteData = async (userId) => {
  try {
    if (!supabase) {
      const user = readLocalList(LOCAL_USERS_KEY).find((item) => item.id === userId);
      return { success: Boolean(user), athlete: user || null };
    }

    const { data, error } = await supabase
      .from('atletas')
      .select('*')
      .eq('id_usuario', userId)
      .single();

    if (error) throw error;

    return { success: true, athlete: data };
  } catch (error) {
    console.error('Erro ao obter dados do atleta:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter dados do fotógrafo
 */
export const getPhotographerData = async (userId) => {
  try {
    if (!supabase) {
      const user = readLocalList(LOCAL_USERS_KEY).find((item) => item.id === userId);
      return { success: Boolean(user), photographer: user || null };
    }

    const { data, error } = await supabase
      .from('fotografos')
      .select('*')
      .eq('id_usuario', userId)
      .single();

    if (error) throw error;

    return { success: true, photographer: data };
  } catch (error) {
    console.error('Erro ao obter dados do fotógrafo:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Salvar foto capturada
 */
export const saveFoto = async (fotoData) => {
  try {
    if (!supabase) {
      const fotos = readLocalList(LOCAL_FOTOS_KEY);
      const foto = {
        id: `local-foto-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        id_atleta: fotoData.id_atleta,
        id_fotografo: fotoData.id_fotografo,
        id_corrida: fotoData.id_corrida || null,
        caminho_arquivo: fotoData.caminho_arquivo || null,
        caminho_url_publico: fotoData.caminho_url_publico || null,
        tipo_captura: fotoData.tipo_captura || 'corrida',
        qualidade_imagem: fotoData.qualidade_imagem || null,
        status_processamento: fotoData.status_processamento || 'identificada',
        pontuacao_distancia: fotoData.pontuacao_distancia || null,
        criado_em: new Date().toISOString(),
      };

      fotos.unshift(foto);
      writeLocalList(LOCAL_FOTOS_KEY, fotos);
      return { success: true, foto };
    }

    const { error } = await supabase
      .from('fotos')
      .insert([
        {
          id_atleta: fotoData.id_atleta,
          id_fotografo: fotoData.id_fotografo,
          id_corrida: fotoData.id_corrida || null,
          caminho_arquivo: fotoData.caminho_arquivo || null,
          caminho_url_publico: fotoData.caminho_url_publico || null,
          tipo_captura: fotoData.tipo_captura || 'perfil',
          qualidade_imagem: fotoData.qualidade_imagem || null,
          status_processamento: fotoData.status_processamento || 'nao_processada',
        },
      ]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Erro ao salvar foto:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter todas as fotos de um atleta
 */
export const getAtletaFotos = async (idAtleta) => {
  try {
    if (!supabase) {
      const fotos = readLocalList(LOCAL_FOTOS_KEY)
        .filter((foto) => foto.id_atleta === idAtleta)
        .sort((a, b) => new Date(b.criado_em) - new Date(a.criado_em));

      return { success: true, fotos };
    }

    const { data, error } = await supabase
      .from('fotos')
      .select('*')
      .eq('id_atleta', idAtleta)
      .order('criado_em', { ascending: false });

    if (error) throw error;

    return { success: true, fotos: data };
  } catch (error) {
    console.error('Erro ao obter fotos:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter corridas
 */
export const getCorridas = async () => {
  try {
    if (!supabase) {
      return { success: true, corridas: readLocalList(LOCAL_CORRIDAS_KEY) };
    }

    const { data, error } = await supabase
      .from('corridas')
      .select('*')
      .order('data_evento', { ascending: false });

    if (error) throw error;

    return { success: true, corridas: data };
  } catch (error) {
    console.error('Erro ao obter corridas:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter detalhes de uma corrida
 */
export const getCorridaDetalhes = async (idCorrida) => {
  try {
    if (!supabase) {
      const corrida = readLocalList(LOCAL_CORRIDAS_KEY).find((item) => item.id === idCorrida);
      return { success: Boolean(corrida), corrida };
    }

    const { data, error } = await supabase
      .from('corridas')
      .select('*')
      .eq('id', idCorrida)
      .single();

    if (error) throw error;

    return { success: true, corrida: data };
  } catch (error) {
    console.error('Erro ao obter detalhes da corrida:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Criar corrida
 */
export const createCorrida = async (corridaData) => {
  try {
    if (!supabase) {
      const corridas = readLocalList(LOCAL_CORRIDAS_KEY);
      const corrida = {
        id: `local-corrida-${Date.now()}`,
        nome: corridaData.nome,
        descricao: corridaData.descricao || '',
        data_evento: corridaData.data_evento,
        local: corridaData.local,
        distancia_km: corridaData.distancia_km || null,
        criado_em: new Date().toISOString(),
      };
      corridas.unshift(corrida);
      writeLocalList(LOCAL_CORRIDAS_KEY, corridas);
      return { success: true, corrida };
    }

    const { data, error } = await supabase
      .from('corridas')
      .insert([
        {
          nome: corridaData.nome,
          descricao: corridaData.descricao || '',
          data_evento: corridaData.data_evento,
          local: corridaData.local,
          distancia_km: corridaData.distancia_km || null,
        },
      ])
      .select('*')
      .single();

    if (error) throw error;

    return { success: true, corrida: data };
  } catch (error) {
    console.error('Erro ao criar corrida:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter logs de autenticação
 */
export const getAuthLogs = async () => {
  try {
    if (!supabase) {
      return { success: true, logs: readLocalList(LOCAL_LOGS_KEY) };
    }

    const { data, error } = await supabase
      .from('registros_autenticacao')
      .select('*')
      .order('criado_em', { ascending: false })
      .limit(50);

    if (error) throw error;

    return { success: true, logs: data };
  } catch (error) {
    console.error('Erro ao obter logs de autenticação:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Inscrever atleta em corrida
 */
export const inscreverAtletaCorrida = async (idCorrida, idAtleta, numeroPeito) => {
  try {
    if (!supabase) {
      return { success: true };
    }

    const { error } = await supabase
      .from('inscricoes_corridas')
      .insert([
        {
          id_corrida: idCorrida,
          id_atleta: idAtleta,
          numero_peito: numeroPeito,
          status_inscricao: 'confirmada',
        },
      ]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Erro ao inscrever atleta:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Atribuir fotógrafo a uma corrida
 */
export const assignPhotographerToRace = async (idCorrida, idFotografo) => {
  try {
    if (!supabase) {
      return { success: true };
    }

    const { error } = await supabase
      .from('fotografos_corridas')
      .insert([
        {
          id_corrida: idCorrida,
          id_fotografo: idFotografo,
        },
      ]);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Erro ao atribuir fotógrafo à corrida:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter corridas atribuídas para um fotógrafo
 */
export const getAssignmentsFotografo = async (idFotografo) => {
  try {
    if (!supabase) {
      return { success: true, assignments: [] };
    }

    const { data, error } = await supabase
      .from('fotografos_corridas')
      .select('*, corridas(*)')
      .eq('id_fotografo', idFotografo);

    if (error) throw error;

    return { success: true, assignments: data };
  } catch (error) {
    console.error('Erro ao obter atribuições do fotógrafo:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obter inscrições de um atleta
 */
export const getInscricoesAtleta = async (idAtleta) => {
  try {
    if (!supabase) {
      return { success: true, inscricoes: [] };
    }

    const { data, error } = await supabase
      .from('inscricoes_corridas')
      .select('*, corridas(*)')
      .eq('id_atleta', idAtleta);

    if (error) throw error;

    return { success: true, inscricoes: data };
  } catch (error) {
    console.error('Erro ao obter inscrições:', error);
    return { success: false, error: error.message };
  }
};
