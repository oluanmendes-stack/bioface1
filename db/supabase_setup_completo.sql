-- ============================================================
-- SCRIPT COMPLETO DE CRIAÇÃO DO BANCO DE DADOS - BioFaceAuth
-- Execute este script no SQL Editor do Supabase
-- ============================================================

-- ============================================================
-- 1. CRIAÇÃO DAS TABELAS
-- ============================================================

-- Tabela de Usuários
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  nome_completo VARCHAR(255),
  funcao VARCHAR(50) NOT NULL DEFAULT 'atleta',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Atletas
CREATE TABLE IF NOT EXISTS atletas (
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
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Fotógrafos
CREATE TABLE IF NOT EXISTS fotografos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome_profissional VARCHAR(255),
  telefone VARCHAR(20),
  endereco VARCHAR(500),
  especializacao VARCHAR(255),
  numero_licenca VARCHAR(100),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Corridas
CREATE TABLE IF NOT EXISTS corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  data_evento DATE NOT NULL,
  local VARCHAR(500),
  distancia_km DECIMAL(10, 2),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Inscrições em Corridas
CREATE TABLE IF NOT EXISTS inscricoes_corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_corrida UUID NOT NULL REFERENCES corridas(id) ON DELETE CASCADE,
  id_atleta UUID NOT NULL REFERENCES atletas(id) ON DELETE CASCADE,
  numero_peito VARCHAR(50),
  status_inscricao VARCHAR(50) DEFAULT 'confirmada',
  tempo_conclusao VARCHAR(50),
  posicao_chegada INTEGER,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(id_corrida, id_atleta)
);

-- Tabela de Atribuição de Fotógrafos em Corridas
CREATE TABLE IF NOT EXISTS fotografos_corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_corrida UUID NOT NULL REFERENCES corridas(id) ON DELETE CASCADE,
  id_fotografo UUID NOT NULL REFERENCES fotografos(id) ON DELETE CASCADE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(id_corrida, id_fotografo)
);

-- Tabela de Fotos
CREATE TABLE IF NOT EXISTS fotos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_atleta UUID NOT NULL REFERENCES atletas(id) ON DELETE CASCADE,
  id_fotografo UUID NOT NULL REFERENCES fotografos(id) ON DELETE CASCADE,
  id_corrida UUID REFERENCES corridas(id) ON DELETE SET NULL,
  caminho_arquivo VARCHAR(500),
  caminho_url_publico VARCHAR(500),
  tipo_captura VARCHAR(100),
  qualidade_imagem DECIMAL(3, 2),
  status_processamento VARCHAR(50) DEFAULT 'nao_processada',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Biometria Facial
CREATE TABLE IF NOT EXISTS biometria_facial (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  id_foto UUID REFERENCES fotos(id) ON DELETE SET NULL,
  descritor_facial JSONB,
  pontuacao_confianca DECIMAL(5, 4),
  pontuacao_qualidade DECIMAL(5, 4),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Registros de Autenticação
CREATE TABLE IF NOT EXISTS registros_autenticacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  metodo_autenticacao VARCHAR(100) DEFAULT 'reconhecimento_facial',
  sucesso BOOLEAN DEFAULT FALSE,
  pontuacao_distancia DECIMAL(10, 6),
  nivel_confianca DECIMAL(5, 4),
  endereco_ip VARCHAR(50),
  agente_usuario TEXT,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 2. ÍNDICES PARA MELHOR PERFORMANCE
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_atletas_id_usuario ON atletas(id_usuario);
CREATE INDEX IF NOT EXISTS idx_fotografos_id_usuario ON fotografos(id_usuario);
CREATE INDEX IF NOT EXISTS idx_inscricoes_id_corrida ON inscricoes_corridas(id_corrida);
CREATE INDEX IF NOT EXISTS idx_inscricoes_id_atleta ON inscricoes_corridas(id_atleta);
CREATE INDEX IF NOT EXISTS idx_fotografos_corridas_id_fotografo ON fotografos_corridas(id_fotografo);
CREATE INDEX IF NOT EXISTS idx_fotos_id_atleta ON fotos(id_atleta);
CREATE INDEX IF NOT EXISTS idx_fotos_id_fotografo ON fotos(id_fotografo);
CREATE INDEX IF NOT EXISTS idx_fotos_id_corrida ON fotos(id_corrida);
CREATE INDEX IF NOT EXISTS idx_biometria_id_usuario ON biometria_facial(id_usuario);
CREATE INDEX IF NOT EXISTS idx_biometria_id_foto ON biometria_facial(id_foto);
CREATE INDEX IF NOT EXISTS idx_registros_autenticacao_id_usuario ON registros_autenticacao(id_usuario);
CREATE INDEX IF NOT EXISTS idx_corridas_data_evento ON corridas(data_evento);

-- ============================================================
-- 3. FUNÇÃO TRIGGER PARA CRIAR USUÁRIO AUTOMATICAMENTE
--    Quando um novo usuário se registra via Supabase Auth,
--    esta função cria automaticamente o registro na tabela
--    'usuarios', usando os metadados passados no signUp().
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.usuarios (id, email, nome_completo, funcao)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nome_completo', ''),
    COALESCE(NEW.raw_user_meta_data->>'funcao', 'atleta')
  );
  RETURN NEW;
END;
$$;

-- Trigger que dispara quando um novo usuário é criado no Auth
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 4. HABILITAR ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE atletas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fotografos ENABLE ROW LEVEL SECURITY;
ALTER TABLE corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE inscricoes_corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fotografos_corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE fotos ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometria_facial ENABLE ROW LEVEL SECURITY;
ALTER TABLE registros_autenticacao ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 5. POLÍTICAS DE SEGURANÇA (RLS POLICIES)
-- ============================================================

-- ---- USUARIOS ----
-- Usuários autenticados podem ver seu próprio perfil
CREATE POLICY "usuarios_select_own" ON usuarios
  FOR SELECT USING (auth.uid() = id);

-- Usuários autenticados podem atualizar seu próprio perfil
CREATE POLICY "usuarios_update_own" ON usuarios
  FOR UPDATE USING (auth.uid() = id);

-- NOTA: A inserção na tabela 'usuarios' é feita automaticamente
-- pelo trigger 'handle_new_user' com SECURITY DEFINER,
-- portanto NÃO precisamos de uma política INSERT para 'usuarios'.

-- ---- ATLETAS ----
-- Atletas podem ver seus próprios dados
CREATE POLICY "atletas_select_own" ON atletas
  FOR SELECT USING (id_usuario = auth.uid());

-- Usuários autenticados podem inserir seus dados de atleta
CREATE POLICY "atletas_insert_own" ON atletas
  FOR INSERT WITH CHECK (id_usuario = auth.uid());

-- Atletas podem atualizar seus dados
CREATE POLICY "atletas_update_own" ON atletas
  FOR UPDATE USING (id_usuario = auth.uid());

-- ---- FOTOGRAFOS ----
-- Fotógrafos podem ver seus próprios dados
CREATE POLICY "fotografos_select_own" ON fotografos
  FOR SELECT USING (id_usuario = auth.uid());

-- Usuários autenticados podem inserir seus dados de fotógrafo
CREATE POLICY "fotografos_insert_own" ON fotografos
  FOR INSERT WITH CHECK (id_usuario = auth.uid());

-- Fotógrafos podem atualizar seus dados
CREATE POLICY "fotografos_update_own" ON fotografos
  FOR UPDATE USING (id_usuario = auth.uid());

-- ---- CORRIDAS ----
-- Todos os usuários autenticados podem ver corridas
CREATE POLICY "corridas_select_all" ON corridas
  FOR SELECT USING (auth.role() = 'authenticated');

-- Apenas admins podem inserir corridas
CREATE POLICY "corridas_insert" ON corridas
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios WHERE id = auth.uid() AND funcao = 'admin'
    )
  );

-- Apenas admins podem atualizar corridas
CREATE POLICY "corridas_update" ON corridas
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM usuarios WHERE id = auth.uid() AND funcao = 'admin'
    )
  );

-- ---- INSCRICOES_CORRIDAS ----
-- Atletas podem ver suas próprias inscrições
CREATE POLICY "inscricoes_select_own" ON inscricoes_corridas
  FOR SELECT USING (
    id_atleta IN (SELECT id FROM atletas WHERE id_usuario = auth.uid())
  );

-- Atletas podem se inscrever
CREATE POLICY "inscricoes_insert_own" ON inscricoes_corridas
  FOR INSERT WITH CHECK (
    id_atleta IN (SELECT id FROM atletas WHERE id_usuario = auth.uid())
  );

-- ---- FOTOS ----
-- Atletas podem ver suas fotos, fotógrafos podem ver as que enviaram
CREATE POLICY "fotos_select" ON fotos
  FOR SELECT USING (
    id_atleta IN (SELECT id FROM atletas WHERE id_usuario = auth.uid())
    OR
    id_fotografo IN (SELECT id FROM fotografos WHERE id_usuario = auth.uid())
  );

-- Fotógrafos podem inserir fotos
CREATE POLICY "fotos_insert" ON fotos
  FOR INSERT WITH CHECK (
    id_fotografo IN (SELECT id FROM fotografos WHERE id_usuario = auth.uid())
  );

-- ---- BIOMETRIA_FACIAL ----
-- Usuários podem ver sua própria biometria
CREATE POLICY "biometria_select_own" ON biometria_facial
  FOR SELECT USING (id_usuario = auth.uid());

-- Usuários podem inserir sua própria biometria
CREATE POLICY "biometria_insert_own" ON biometria_facial
  FOR INSERT WITH CHECK (id_usuario = auth.uid());

-- ---- REGISTROS_AUTENTICACAO ----
-- Usuários podem ver seus próprios registros de autenticação
CREATE POLICY "registros_auth_select_own" ON registros_autenticacao
  FOR SELECT USING (id_usuario = auth.uid());

-- Usuários podem inserir seus próprios registros de autenticação
CREATE POLICY "registros_auth_insert_own" ON registros_autenticacao
  FOR INSERT WITH CHECK (id_usuario = auth.uid());

-- ============================================================
-- 6. FUNÇÃO PARA ATUALIZAR TIMESTAMP AUTOMATICAMENTE
-- ============================================================

CREATE OR REPLACE FUNCTION atualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 7. TRIGGERS PARA AUTO-ATUALIZAR TIMESTAMPS
-- ============================================================

DROP TRIGGER IF EXISTS trigger_usuarios_atualizado_em ON usuarios;
CREATE TRIGGER trigger_usuarios_atualizado_em
  BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trigger_atletas_atualizado_em ON atletas;
CREATE TRIGGER trigger_atletas_atualizado_em
  BEFORE UPDATE ON atletas
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trigger_fotografos_atualizado_em ON fotografos;
CREATE TRIGGER trigger_fotografos_atualizado_em
  BEFORE UPDATE ON fotografos
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trigger_corridas_atualizado_em ON corridas;
CREATE TRIGGER trigger_corridas_atualizado_em
  BEFORE UPDATE ON corridas
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trigger_inscricoes_corridas_atualizado_em ON inscricoes_corridas;
CREATE TRIGGER trigger_inscricoes_corridas_atualizado_em
  BEFORE UPDATE ON inscricoes_corridas
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trigger_fotos_atualizado_em ON fotos;
CREATE TRIGGER trigger_fotos_atualizado_em
  BEFORE UPDATE ON fotos
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

DROP TRIGGER IF EXISTS trigger_biometria_facial_atualizado_em ON biometria_facial;
CREATE TRIGGER trigger_biometria_facial_atualizado_em
  BEFORE UPDATE ON biometria_facial
  FOR EACH ROW EXECUTE FUNCTION atualizar_timestamp();

-- ============================================================
-- 8. STORAGE BUCKETS PARA FOTOS (executar separadamente se necessário)
-- ============================================================

-- Criar bucket para fotos de perfil e corridas
INSERT INTO storage.buckets (id, name, public)
VALUES ('fotos-atletas', 'fotos-atletas', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('fotos-corridas', 'fotos-corridas', true)
ON CONFLICT (id) DO NOTHING;

-- Política de storage: usuários autenticados podem fazer upload
CREATE POLICY "fotos_atletas_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'fotos-atletas' AND auth.role() = 'authenticated'
  );

CREATE POLICY "fotos_atletas_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'fotos-atletas');

CREATE POLICY "fotos_corridas_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'fotos-corridas' AND auth.role() = 'authenticated'
  );

CREATE POLICY "fotos_corridas_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'fotos-corridas');
