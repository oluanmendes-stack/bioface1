-- ============================================================
-- PATCH: Políticas RLS para o Admin poder listar todos os usuários
-- Execute este script no SQL Editor do Supabase
-- APÓS o script supabase_setup_completo.sql
-- ============================================================

-- Remove a policy restritiva que impede o admin de ver todos os usuários
DROP POLICY IF EXISTS "usuarios_select_own" ON usuarios;

-- Recria a policy: usuários veem o próprio perfil, admin vê todos
CREATE POLICY "usuarios_select" ON usuarios
  FOR SELECT USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM usuarios u
      WHERE u.id = auth.uid() AND u.funcao = 'admin'
    )
  );

-- Admin pode atualizar qualquer usuário; usuário comum só o próprio
DROP POLICY IF EXISTS "usuarios_update_own" ON usuarios;

CREATE POLICY "usuarios_update" ON usuarios
  FOR UPDATE USING (
    auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM usuarios u
      WHERE u.id = auth.uid() AND u.funcao = 'admin'
    )
  );

-- Admin pode deletar usuários
DROP POLICY IF EXISTS "usuarios_delete_admin" ON usuarios;

CREATE POLICY "usuarios_delete_admin" ON usuarios
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM usuarios u
      WHERE u.id = auth.uid() AND u.funcao = 'admin'
    )
  );

-- ============================================================
-- PATCH: Permitir que admin veja todos os logs de autenticação
-- (por padrão a policy só deixa o próprio usuário ver seus logs)
-- ============================================================
DROP POLICY IF EXISTS "registros_auth_select_own" ON registros_autenticacao;

CREATE POLICY "registros_auth_select" ON registros_autenticacao
  FOR SELECT USING (
    id_usuario = auth.uid()
    OR EXISTS (
      SELECT 1 FROM usuarios u
      WHERE u.id = auth.uid() AND u.funcao = 'admin'
    )
  );
