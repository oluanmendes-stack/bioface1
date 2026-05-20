-- Tabela de Usuários
CREATE TABLE usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  nome_completo VARCHAR(255),
  funcao VARCHAR(50) NOT NULL DEFAULT 'atleta', -- 'atleta' ou 'fotografo'
<<<<<<< HEAD
  url_foto_perfil VARCHAR(500),
=======
>>>>>>> 2a16dc553b8c7a64538aa19d50bea21f4ded51bf
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Atletas
CREATE TABLE atletas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  numero_inscricao VARCHAR(50),
  data_nascimento DATE,
  telefone VARCHAR(20),
  endereco VARCHAR(500),
  cidade VARCHAR(100),
  estado VARCHAR(2),
  cep VARCHAR(10),
  nome_time VARCHAR(255),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Fotógrafos
CREATE TABLE fotografos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome_profissional VARCHAR(255),
  telefone VARCHAR(20),
  endereco VARCHAR(500),
  especializacao VARCHAR(255),
  numero_licenca VARCHAR(100),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Corridas
CREATE TABLE corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  data_evento DATE NOT NULL,
  local VARCHAR(500),
  distancia_km DECIMAL(10, 2),
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Inscrições em Corridas
CREATE TABLE inscricoes_corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_corrida UUID NOT NULL REFERENCES corridas(id) ON DELETE CASCADE,
  id_atleta UUID NOT NULL REFERENCES atletas(id) ON DELETE CASCADE,
  numero_peito VARCHAR(50),
  status_inscricao VARCHAR(50) DEFAULT 'confirmada', -- 'confirmada', 'pendente', 'cancelada'
  tempo_conclusao VARCHAR(50),
  posicao_chegada INTEGER,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_corrida, id_atleta)
);

<<<<<<< HEAD
-- Tabela de Atribuição de Fotógrafos em Corridas
CREATE TABLE fotografos_corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_corrida UUID NOT NULL REFERENCES corridas(id) ON DELETE CASCADE,
  id_fotografo UUID NOT NULL REFERENCES fotografos(id) ON DELETE CASCADE,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id_corrida, id_fotografo)
);

=======
>>>>>>> 2a16dc553b8c7a64538aa19d50bea21f4ded51bf
-- Tabela de Fotos
CREATE TABLE fotos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_atleta UUID NOT NULL REFERENCES atletas(id) ON DELETE CASCADE,
  id_fotografo UUID NOT NULL REFERENCES fotografos(id) ON DELETE CASCADE,
  id_corrida UUID REFERENCES corridas(id) ON DELETE SET NULL,
  caminho_arquivo VARCHAR(500),
  caminho_url_publico VARCHAR(500),
  tipo_captura VARCHAR(100), -- 'inicio', 'meio', 'fim', 'perfil', etc
  qualidade_imagem DECIMAL(3, 2), -- Score 0-1
  status_processamento VARCHAR(50) DEFAULT 'nao_processada', -- 'nao_processada', 'processando', 'concluida', 'erro'
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Biometria Facial
CREATE TABLE biometria_facial (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  id_foto UUID REFERENCES fotos(id) ON DELETE SET NULL,
  descritor_facial JSONB, -- Armazena o vetor de características faciais
  pontuacao_confianca DECIMAL(5, 4), -- Score 0-1
  pontuacao_qualidade DECIMAL(5, 4), -- Score 0-1
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  atualizado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de Registros de Autenticação
CREATE TABLE registros_autenticacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  metodo_autenticacao VARCHAR(100) DEFAULT 'reconhecimento_facial',
  sucesso BOOLEAN DEFAULT FALSE,
  pontuacao_distancia DECIMAL(10, 6),
  nivel_confianca DECIMAL(5, 4),
  endereco_ip VARCHAR(50),
  agente_usuario TEXT,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para melhor performance
CREATE INDEX idx_atletas_id_usuario ON atletas(id_usuario);
CREATE INDEX idx_fotografos_id_usuario ON fotografos(id_usuario);
CREATE INDEX idx_inscricoes_id_corrida ON inscricoes_corridas(id_corrida);
CREATE INDEX idx_inscricoes_id_atleta ON inscricoes_corridas(id_atleta);
<<<<<<< HEAD
CREATE INDEX idx_fotografos_corridas_id_fotografo ON fotografos_corridas(id_fotografo);
=======
>>>>>>> 2a16dc553b8c7a64538aa19d50bea21f4ded51bf
CREATE INDEX idx_fotos_id_atleta ON fotos(id_atleta);
CREATE INDEX idx_fotos_id_fotografo ON fotos(id_fotografo);
CREATE INDEX idx_fotos_id_corrida ON fotos(id_corrida);
CREATE INDEX idx_biometria_id_usuario ON biometria_facial(id_usuario);
CREATE INDEX idx_biometria_id_foto ON biometria_facial(id_foto);
CREATE INDEX idx_registros_autenticacao_id_usuario ON registros_autenticacao(id_usuario);
CREATE INDEX idx_corridas_data_evento ON corridas(data_evento);

-- Habilitar Row Level Security (RLS)
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE atletas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fotografos ENABLE ROW LEVEL SECURITY;
ALTER TABLE corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE inscricoes_corridas ENABLE ROW LEVEL SECURITY;
<<<<<<< HEAD
ALTER TABLE fotografos_corridas ENABLE ROW LEVEL SECURITY;
=======
>>>>>>> 2a16dc553b8c7a64538aa19d50bea21f4ded51bf
ALTER TABLE fotos ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometria_facial ENABLE ROW LEVEL SECURITY;
ALTER TABLE registros_autenticacao ENABLE ROW LEVEL SECURITY;
