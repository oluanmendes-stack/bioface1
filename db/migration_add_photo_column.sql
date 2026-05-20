-- Migration: Adicionar coluna url_foto_perfil à tabela usuarios
-- Data: 2024
-- Descrição: Adiciona coluna para armazenar URL da foto de perfil do usuário

-- Verificar se a coluna já existe antes de adicionar
ALTER TABLE usuarios
ADD COLUMN IF NOT EXISTS url_foto_perfil VARCHAR(500);

-- Comentário da coluna
COMMENT ON COLUMN usuarios.url_foto_perfil IS 'URL pública da foto de perfil do usuário armazenada no Supabase Storage';
