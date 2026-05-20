import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp, signIn } from '../services/supabase';

function CadastroAdmin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await signUp(formData.email, formData.password, {
        nome_completo: formData.name,
        funcao: 'admin'
      });

      if (result.success) {
        const loginResult = await signIn(formData.email, formData.password);
        if (loginResult.success) {
          localStorage.setItem('user', JSON.stringify(loginResult.user));
          localStorage.setItem('session', JSON.stringify(loginResult.session));
          navigate('/admin');
          return;
        } else {
          // Mostra o erro em vez de travar
          setError('Conta criada! Mas houve erro no login automático: ' + loginResult.error);
          setLoading(false); // ← garante que sai do "Conectando..."
          return;
        }
      } else {
        setError(result.error || 'Erro ao criar conta de administrador.');
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor. Tente novamente.');
      console.error('Erro:', err);
    } finally {
      setLoading(false);
    }
  };



  const handleLoginClick = () => {
    navigate('/');
  };

  return (
    <div className="cadastro-page">
      <div className="cadastro-header">
        <div className="cadastro-header-content">
          <div className="cadastro-header-text">
            <h1 className="cadastro-title">Cadastrar Admin</h1>
            <p className="cadastro-subtitle">Cadastro de administrador disponível apenas em fase de teste.</p>
          </div>
        </div>
      </div>

      <div className="form-container">
        <div className="form-header">
          <div className="form-header-text">
            <h2>Cadastro de Administrador</h2>
            <p>Preencha os dados abaixo para criar a conta de administrador.</p>
          </div>
        </div>

        {error && (
          <div className="error-message" style={{ marginBottom: '16px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nome Completo</label>
            <input
              type="text"
              name="name"
              placeholder="Seu nome completo"
              value={formData.name}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>E-mail</label>
            <input
              type="email"
              name="email"
              placeholder="seu.email@exemplo.com"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group password-toggle">
            <label>Senha</label>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Crie uma senha segura"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Criando admin...' : 'Cadastrar Admin'}
          </button>
        </form>

        <div className="login-link-section">
          <p>Já tem uma conta? <a href="#login" onClick={(e) => { e.preventDefault(); handleLoginClick(); }}>Fazer login</a></p>
        </div>
      </div>
    </div>
  );
}
export default CadastroAdmin;
