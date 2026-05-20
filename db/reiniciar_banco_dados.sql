-- ============================================================
-- SCRIPT DE REINICIALIZAÇÃO TOTAL DO BANCO DE DADOS
-- BioFaceAuth - Sistema de Autenticação Facial para Corridas
-- ============================================================
-- ATENÇÃO: Este script irá DELETAR todos os dados das tabelas
-- do schema 'public'. Não afeta os usuários no Supabase Auth.
-- ============================================================

-- 1. LIMPEZA TOTAL (DROP)
-- Deletar triggers primeiro
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS trigger_usuarios_atualizado_em ON public.usuarios;
DROP TRIGGER IF EXISTS trigger_atletas_atualizado_em ON public.atletas;
DROP TRIGGER IF EXISTS trigger_fotografos_atualizado_em ON public.fotografos;
DROP TRIGGER IF EXISTS trigger_corridas_atualizado_em ON public.corridas;
DROP TRIGGER IF EXISTS trigger_inscricoes_corridas_atualizado_em ON public.inscricoes_corridas;
DROP TRIGGER IF EXISTS trigger_fotos_atualizado_em ON public.fotos;
DROP TRIGGER IF EXISTS trigger_biometria_facial_atualizado_em ON public.biometria_facial;

-- Deletar políticas de storage (schema storage)
DROP POLICY IF EXISTS "Upload Autenticado Atletas" ON storage.objects;
DROP POLICY IF EXISTS "Visualização Pública Atletas" ON storage.objects;
DROP POLICY IF EXISTS "Upload Autenticado Corridas" ON storage.objects;
DROP POLICY IF EXISTS "Visualização Pública Corridas" ON storage.objects;

-- Deletar funções
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.atualizar_timestamp() CASCADE;

-- Deletar tabelas (em ordem de dependência)
DROP TABLE IF EXISTS public.registros_autenticacao CASCADE;
DROP TABLE IF EXISTS public.biometria_facial CASCADE;
DROP TABLE IF EXISTS public.fotos CASCADE;
DROP TABLE IF EXISTS public.inscricoes_corridas CASCADE;
DROP TABLE IF EXISTS public.corridas CASCADE;
DROP TABLE IF EXISTS public.fotografos CASCADE;
DROP TABLE IF EXISTS public.atletas CASCADE;
DROP TABLE IF EXISTS public.usuarios CASCADE;

-- 2. CONFIGURAÇÃO INICIAL
-- Habilitar extensão para UUIDs se não estiver ativa
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 3. CRIAÇÃO DAS TABELAS (SCHEMA PUBLIC)

-- Tabela de Usuários (Sincronizada com auth.users)
CREATE TABLE public.usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  nome_completo VARCHAR(255),
  funcao VARCHAR(50) NOT NULL DEFAULT 'atleta',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Atletas
CREATE TABLE public.atletas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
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
CREATE TABLE public.fotografos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  nome_profissional VARCHAR(255),
  telefone VARCHAR(20),
  endereco VARCHAR(500),
  especializacao VARCHAR(255),
  numero_licenca VARCHAR(100),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Corridas
CREATE TABLE public.corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  data_evento DATE NOT NULL,
  local VARCHAR(500),
  distancia_km DECIMAL(10, 2),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Inscrições
CREATE TABLE public.inscricoes_corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_corrida UUID NOT NULL REFERENCES public.corridas(id) ON DELETE CASCADE,
  id_atleta UUID NOT NULL REFERENCES public.atletas(id) ON DELETE CASCADE,
  numero_peito VARCHAR(50),
  status_inscricao VARCHAR(50) DEFAULT 'confirmada',
  tempo_conclusao VARCHAR(50),
  posicao_chegada INTEGER,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(id_corrida, id_atleta)
);

-- Tabela de Atribuição de Fotógrafos em Corridas
CREATE TABLE public.fotografos_corridas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_corrida UUID NOT NULL REFERENCES public.corridas(id) ON DELETE CASCADE,
  id_fotografo UUID NOT NULL REFERENCES public.fotografos(id) ON DELETE CASCADE,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(id_corrida, id_fotografo)
);

-- Tabela de Fotos
CREATE TABLE public.fotos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_atleta UUID NOT NULL REFERENCES public.atletas(id) ON DELETE CASCADE,
  id_fotografo UUID NOT NULL REFERENCES public.fotografos(id) ON DELETE CASCADE,
  id_corrida UUID REFERENCES public.corridas(id) ON DELETE SET NULL,
  caminho_arquivo VARCHAR(500),
  caminho_url_publico VARCHAR(500),
  tipo_captura VARCHAR(100),
  qualidade_imagem DECIMAL(3, 2),
  status_processamento VARCHAR(50) DEFAULT 'nao_processada',
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Biometria Facial
CREATE TABLE public.biometria_facial (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  id_foto UUID REFERENCES public.fotos(id) ON DELETE SET NULL,
  descritor_facial JSONB,
  pontuacao_confianca DECIMAL(5, 4),
  pontuacao_qualidade DECIMAL(5, 4),
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  atualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de Logs de Autenticação
CREATE TABLE public.registros_autenticacao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id_usuario UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  metodo_autenticacao VARCHAR(100) DEFAULT 'reconhecimento_facial',
  sucesso BOOLEAN DEFAULT FALSE,
  pontuacao_distancia DECIMAL(10, 6),
  nivel_confianca DECIMAL(5, 4),
  endereco_ip VARCHAR(50),
  agente_usuario TEXT,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. ÍNDICES
CREATE INDEX idx_atletas_id_usuario ON public.atletas(id_usuario);
CREATE INDEX idx_fotografos_id_usuario ON public.fotografos(id_usuario);
CREATE INDEX idx_fotografos_corridas_id_fotografo ON public.fotografos_corridas(id_fotografo);
CREATE INDEX idx_fotos_id_atleta ON public.fotos(id_atleta);
CREATE INDEX idx_fotos_id_fotografo ON public.fotos(id_fotografo);
CREATE INDEX idx_biometria_id_usuario ON public.biometria_facial(id_usuario);
CREATE INDEX idx_corridas_data_evento ON public.corridas(data_evento);

-- 5. FUNÇÕES E TRIGGERS AUTOMÁTICOS

-- Função para atualizar timestamps
CREATE OR REPLACE FUNCTION public.atualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar triggers de timestamp
DROP TRIGGER IF EXISTS trigger_usuarios_atualizado_em ON public.usuarios;
CREATE TRIGGER trigger_usuarios_atualizado_em BEFORE UPDATE ON public.usuarios FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
DROP TRIGGER IF EXISTS trigger_atletas_atualizado_em ON public.atletas;
CREATE TRIGGER trigger_atletas_atualizado_em BEFORE UPDATE ON public.atletas FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
DROP TRIGGER IF EXISTS trigger_fotografos_atualizado_em ON public.fotografos;
CREATE TRIGGER trigger_fotografos_atualizado_em BEFORE UPDATE ON public.fotografos FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
DROP TRIGGER IF EXISTS trigger_corridas_atualizado_em ON public.corridas;
CREATE TRIGGER trigger_corridas_atualizado_em BEFORE UPDATE ON public.corridas FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
DROP TRIGGER IF EXISTS trigger_inscricoes_corridas_atualizado_em ON public.inscricoes_corridas;
CREATE TRIGGER trigger_inscricoes_corridas_atualizado_em BEFORE UPDATE ON public.inscricoes_corridas FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
DROP TRIGGER IF EXISTS trigger_fotos_atualizado_em ON public.fotos;
CREATE TRIGGER trigger_fotos_atualizado_em BEFORE UPDATE ON public.fotos FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();
DROP TRIGGER IF EXISTS trigger_biometria_facial_atualizado_em ON public.biometria_facial;
CREATE TRIGGER trigger_biometria_facial_atualizado_em BEFORE UPDATE ON public.biometria_facial FOR EACH ROW EXECUTE FUNCTION public.atualizar_timestamp();

-- Função para sincronizar auth.users -> public.usuarios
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

-- Trigger de criação de usuário
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Sincronizar usuários existentes (caso já existam usuários no Auth)
INSERT INTO public.usuarios (id, email, nome_completo, funcao)
SELECT 
    id, 
    email, 
    COALESCE(raw_user_meta_data->>'nome_completo', ''), 
    COALESCE(raw_user_meta_data->>'funcao', 'atleta')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- 6. SEGURANÇA (RLS)
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.atletas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fotografos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inscricoes_corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fotografos_corridas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fotos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometria_facial ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registros_autenticacao ENABLE ROW LEVEL SECURITY;

-- Políticas de Usuários
CREATE POLICY "Usuários - Seleção Própria" ON public.usuarios FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Usuários - Atualização Própria" ON public.usuarios FOR UPDATE USING (auth.uid() = id);

-- Políticas de Atletas
CREATE POLICY "Atletas - Visualização Própria" ON public.atletas FOR SELECT USING (id_usuario = auth.uid());
CREATE POLICY "Atletas - Inserção" ON public.atletas FOR INSERT WITH CHECK (true); -- Permitir inserção (seguro devido à FK com usuarios)
CREATE POLICY "Atletas - Atualização Própria" ON public.atletas FOR UPDATE USING (id_usuario = auth.uid());

-- Políticas de Fotógrafos
CREATE POLICY "Fotógrafos - Visualização Própria" ON public.fotografos FOR SELECT USING (id_usuario = auth.uid());
CREATE POLICY "Fotógrafos - Inserção" ON public.fotografos FOR INSERT WITH CHECK (true); -- Permitir inserção (seguro devido à FK com usuarios)
CREATE POLICY "Fotógrafos - Atualização Própria" ON public.fotografos FOR UPDATE USING (id_usuario = auth.uid());
-- Políticas de Corridas
CREATE POLICY "Corridas Visualização Pública" ON public.corridas FOR SELECT TO authenticated USING (true);
CREATE POLICY "Corridas Admin Gerenciamento" ON public.corridas FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND funcao = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND funcao = 'admin'));

-- Políticas de Inscrições
CREATE POLICY "Inscrições Acesso Próprio" ON public.inscricoes_corridas FOR ALL USING (id_atleta IN (SELECT id FROM public.atletas WHERE id_usuario = auth.uid()));
CREATE POLICY "Inscrições Admin Gerenciamento" ON public.inscricoes_corridas FOR ALL TO authenticated 
  USING (EXISTS (SELECT 1 FROM public.usuarios WHERE id = auth.uid() AND funcao = 'admin'));
CREATE POLICY "Fotos - Visualização Própria" ON public.fotos FOR SELECT USING (id_atleta IN (SELECT id FROM public.atletas WHERE id_usuario = auth.uid()) OR id_fotografo IN (SELECT id FROM public.fotografos WHERE id_usuario = auth.uid()));
CREATE POLICY "Fotos - Inserção" ON public.fotos FOR INSERT WITH CHECK (true);
CREATE POLICY "Biometria - Visualização Própria" ON public.biometria_facial FOR SELECT USING (id_usuario = auth.uid());
CREATE POLICY "Biometria - Inserção" ON public.biometria_facial FOR INSERT WITH CHECK (true);

CREATE POLICY "Logs Auth - Visualização Própria" ON public.registros_autenticacao FOR SELECT USING (id_usuario = auth.uid());
CREATE POLICY "Logs Auth - Inserção" ON public.registros_autenticacao FOR INSERT WITH CHECK (true);

-- 7. STORAGE BUCKETS
-- (Nota: Inserir buckets via SQL pode exigir permissões de admin/service_role)
INSERT INTO storage.buckets (id, name, public) VALUES ('fotos-atletas', 'fotos-atletas', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('fotos-corridas', 'fotos-corridas', true) ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage
CREATE POLICY "Upload Autenticado Atletas" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'fotos-atletas');
CREATE POLICY "Visualização Pública Atletas" ON storage.objects FOR SELECT USING (bucket_id = 'fotos-atletas');
CREATE POLICY "Upload Autenticado Corridas" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'fotos-corridas');
CREATE POLICY "Visualização Pública Corridas" ON storage.objects FOR SELECT USING (bucket_id = 'fotos-corridas');
