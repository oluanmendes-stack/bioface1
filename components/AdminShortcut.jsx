import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession } from '../services/supabase';

function AdminShortcut() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const syncAdminState = async () => {
      const session = await getCurrentSession();
      setIsAdmin(Boolean(session.authenticated && session.user?.funcao === 'admin'));
    };

    syncAdminState();
    window.addEventListener('storage', syncAdminState);
    window.addEventListener('focus', syncAdminState);
    window.addEventListener('bioface-auth-change', syncAdminState);

    return () => {
      window.removeEventListener('storage', syncAdminState);
      window.removeEventListener('focus', syncAdminState);
      window.removeEventListener('bioface-auth-change', syncAdminState);
    };
  }, []);

  if (!isAdmin) return null;

  return (
    <button
      type="button"
      className="admin-shortcut"
      onClick={() => navigate('/admin')}
    >
      Admin
    </button>
  );
}

export default AdminShortcut;
