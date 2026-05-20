import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signUp } from '../services/supabase';

function CadastroAtleta() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    cpf: '',
    email: '',
    dataNascimento: '',
    modalidade: '',
    numero: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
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
        funcao: 'atleta',
        data_nascimento: formData.dataNascimento,
        numero_inscricao: formData.numero,
      });

      if (result.success) {
        // Armazenar usuário no localStorage
        localStorage.setItem('user', JSON.stringify(result.user));
        navigate('/autenticacao');
      } else {
        setError(result.error || 'Erro ao criar conta. Tente novamente.');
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
            <h1 className="cadastro-title">Cadastre-se como Atleta</h1>
            <p className="cadastro-subtitle">Comece sua jornada biométrica conosco</p>
          </div>
        </div>
      </div>

      <div className="form-container">
        <div className="form-header">
          <div className="form-header-text">
            <h2>Cadastro de Atleta</h2>
            <p>Preencha os dados abaixo para criar sua conta de atleta.</p>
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
            <label>CPF</label>
            <input
              type="text"
              name="cpf"
              placeholder="000.000.000-00"
              value={formData.cpf}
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

          <div className="form-group">
            <label>Data de Nascimento</label>
            <input
              type="date"
              name="dataNascimento"
              value={formData.dataNascimento}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Modalidade Esportiva</label>
            <select
              name="modalidade"
              value={formData.modalidade}
              onChange={handleChange}
              required
              disabled={loading}
              style={{ appearance: 'none', backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 12 12%27%3E%3Cpath fill=%271E5EFF%27 d=%27M10.293 3.293L6 7.586 1.707 3.293A1 1 0 00.293 4.707l5 5a1 1 0 001.414 0l5-5a1 1 0 10-1.414-1.414z%27/%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '36px' }}
            >
              <option value="">Selecione uma modalidade</option>
              <option value="atletismo">Atletismo</option>
              <option value="corrida">Corrida</option>
              <option value="futebol">Futebol</option>
              <option value="natacao">Natação</option>
              <option value="ciclismo">Ciclismo</option>
              <option value="volei">Vôlei</option>
              <option value="basquete">Basquete</option>
              <option value="outros">Outros</option>
            </select>
          </div>

          <div className="form-group">
            <label>Número da Identidade (RG ou Passaporte)</label>
            <input
              type="text"
              name="numero"
              placeholder="Seu número de identidade"
              value={formData.numero}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group password-toggle">
            <label>Senha</label>
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Crie uma senha forte"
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

          <div className="terms-text">
            Ao criar sua conta, você concorda com nossos <a href="#terms">Termos de Uso e Política de Privacidade</a>.
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Criando conta...' : 'Criar Conta'}
          </button>
        </form>

        <div className="login-link-section">
          <p>Já tem uma conta? <a href="#login" onClick={(e) => { e.preventDefault(); handleLoginClick(); }}>Fazer login</a></p>
        </div>
      </div>
    </div>
  );
}

export default CadastroAtleta;
