<<<<<<< HEAD
# Banco de Dados - BioFaceAuth

## Configuração do Banco de Dados

### Variáveis de Ambiente
As credenciais do Supabase já foram configuradas automaticamente:
- `REACT_APP_SUPABASE_URL` - URL do projeto Supabase
- `REACT_APP_SUPABASE_ANON_KEY` - Chave pública do Supabase

### Executar o Script SQL

Para criar todas as tabelas do banco de dados, siga estes passos:

#### 1. Acessar o Supabase SQL Editor
- Acesse https://app.supabase.com
- Faça login com suas credenciais
- Selecione seu projeto: `hmjbpsohkzkguixwafov`
- No menu lateral, clique em **SQL Editor**

#### 2. Copiar e Colar o Script
- Abra o arquivo `src/db/script_criacao_tabelas_pt_br.sql`
- Copie todo o conteúdo do arquivo
- No SQL Editor do Supabase, clique em **+ New Query**
- Cole o conteúdo do script
- Clique em **RUN** para executar

#### 3. Validar Criação das Tabelas
Após executar o script com sucesso:
- No menu do Supabase, vá em **Table Editor**
- Você deve ver todas as seguintes tabelas:
  - `usuarios`
  - `atletas`
  - `fotografos`
  - `corridas`
  - `inscricoes_corridas`
  - `fotos`
  - `biometria_facial`
  - `registros_autenticacao`

## Descrição das Tabelas

### usuarios
Armazena todos os usuários do sistema (atletas e fotógrafos)
- `id` - ID único do usuário
- `email` - Email único
- `nome_completo` - Nome completo do usuário
- `funcao` - Tipo de usuário ('atleta' ou 'fotografo')
- `criado_em` - Data de criação
- `atualizado_em` - Data da última atualização

### atletas
Dados específicos de atletas
- `id_usuario` - Referência ao usuário
- `numero_inscricao` - Número de inscrição na corrida
- `data_nascimento` - Data de nascimento
- `telefone` - Contato telefônico
- Campos de endereço: `endereco`, `cidade`, `estado`, `cep`
- `nome_time` - Nome do time/clube

### fotografos
Dados específicos de fotógrafos
- `id_usuario` - Referência ao usuário
- `nome_profissional` - Nome profissional
- `telefone` - Contato telefônico
- `endereco` - Endereço
- `especializacao` - Área de especialização
- `numero_licenca` - Número da licença profissional

### corridas
Informações sobre eventos/corridas
- `nome` - Nome da corrida
- `descricao` - Descrição detalhada
- `data_evento` - Data do evento
- `local` - Local da corrida
- `distancia_km` - Distância em quilômetros

### inscricoes_corridas
Registro de inscrições de atletas em corridas
- `id_corrida` - Referência à corrida
- `id_atleta` - Referência ao atleta
- `numero_peito` - Número do dorsal
- `status_inscricao` - Status ('confirmada', 'pendente', 'cancelada')
- `tempo_conclusao` - Tempo final da corrida
- `posicao_chegada` - Posição de chegada

### fotos
Armazena metadados das fotos capturadas
- `id_atleta` - Atleta na foto
- `id_fotografo` - Fotografo que capturou
- `id_corrida` - Corrida associada (opcional)
- `caminho_arquivo` - Caminho local do arquivo
- `caminho_url_publico` - URL pública da foto
- `tipo_captura` - Tipo de captura ('inicio', 'meio', 'fim', etc)
- `qualidade_imagem` - Score de qualidade (0-1)
- `status_processamento` - Status do processamento

### biometria_facial
Dados biométricos faciais dos usuários
- `id_usuario` - Usuário
- `id_foto` - Foto associada
- `descritor_facial` - Vetor de características faciais (JSONB)
- `pontuacao_confianca` - Score de confiança (0-1)
- `pontuacao_qualidade` - Score de qualidade (0-1)

### registros_autenticacao
Log de todas as tentativas de autenticação facial
- `id_usuario` - Usuário que tentou autenticar
- `metodo_autenticacao` - Método usado
- `sucesso` - Se foi bem-sucedido
- `pontuacao_distancia` - Score de distância facial
- `nivel_confianca` - Nível de confiança
- `endereco_ip` - IP do cliente
- `agente_usuario` - User agent do navegador

## Segurança

Todas as tabelas têm **Row Level Security (RLS)** habilitado. Você pode configurar políticas de acesso no Supabase conforme necessário.
=======
## Arquivo .sql

Adicione aqui os scripts SQL.
>>>>>>> 2a16dc553b8c7a64538aa19d50bea21f4ded51bf
