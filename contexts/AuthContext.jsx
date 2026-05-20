import React, { createContext, useState, useEffect } from 'react';
import { supabase, signOut } from '../services/supabase';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    if (!supabase) {
      const localUser = JSON.parse(localStorage.getItem('user') || 'null');
      const localSession = JSON.parse(localStorage.getItem('session') || 'null');
      setUser(localUser);
      setAuthenticated(Boolean(localUser && localSession));
      setLoading(false);
      return undefined;
    }

    // 1. Busca a sessão ativa no Supabase ao montar
    const initializeAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (session?.user) {
          await loadUserFromDB(session.user.id);
        } else {
          // Fallback: limpa estado e localStorage caso não haja sessão válida
          localStorage.removeItem('user');
          localStorage.removeItem('session');
          setUser(null);
          setAuthenticated(false);
        }
      } catch (error) {
        console.error('Erro ao inicializar autenticação:', error);
        setUser(null);
        setAuthenticated(false);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // 2. Escuta mudanças de sessão em tempo real (login, logout, expiração de token)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          await loadUserFromDB(session.user.id);
        } else if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED' && !session) {
          localStorage.removeItem('user');
          localStorage.removeItem('session');
          setUser(null);
          setAuthenticated(false);
        }
      }
    );

    // Cleanup da subscrição ao desmontar
    return () => {
      subscription?.unsubscribe();
    };
  }, []);

  /**
   * Busca os dados do usuário na tabela 'usuarios' e sincroniza o estado.
   */
  const loadUserFromDB = async (userId) => {
    try {
      const { data: userData, error: userError } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', userId)
        .single();

      if (userError) throw userError;

      setUser(userData);
      setAuthenticated(true);
      localStorage.setItem('user', JSON.stringify(userData));
    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error);
      setUser(null);
      setAuthenticated(false);
    }
  };

  const logout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    } finally {
      localStorage.removeItem('user');
      localStorage.removeItem('session');
      setUser(null);
      setAuthenticated(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authenticated,
        logout,
        reloadUser: () => user && loadUserFromDB(user.id),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}
