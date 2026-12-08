# ForçaMax

Aplicação web para acompanhamento de treinos, agenda, progresso e conquistas. O projeto é um monorepo com frontend React e API Node.js.

O aplicativo Android/iOS fica em [`mobile/`](./mobile/README.md), feito com React Native e Expo. Ele compartilha a API com o site; o frontend web continua na estrutura existente.

## Estado atual

- cadastro de usuário e login com JWT;
- validação da sessão ao recarregar a aplicação;
- rotas autenticadas no frontend;
- criação e listagem de fichas de treino com exercícios ordenados e prescrição;
- início e retomada de sessão com cópia das séries, carga, repetições e descanso;
- registro de repetições e carga realizadas, séries puladas e cronômetro de descanso;
- finalização e cancelamento de sessões, com histórico das últimas 50 sessões;
- usuários persistidos no PostgreSQL;
- limitação de tentativas nas rotas de cadastro e login;
- health check da API.

Dashboard, agenda, progresso, conquistas e perfil ainda exibem "Em breve...". A área de treinos está integrada à API. O visual de referência é o [Academy app no Figma Make](https://www.figma.com/make/Bt412KgsEysoraaWg1CtsC/Academy-app).

Cada usuário acessa somente as próprias fichas e sessões. O início da sessão e suas alterações são transacionais; um bloqueio da linha do usuário impede duas sessões ativas iniciadas simultaneamente pelos endpoints. As séries e a prescrição são copiadas no início, preservando os resultados mesmo se a ficha for alterada depois.

## Tecnologias

- React 19, Vite, TypeScript e Tailwind CSS;
- Node.js, Express e TypeScript;
- Prisma e PostgreSQL;
- Docker Compose para executar a API e o banco localmente.

## Executar localmente

### Requisitos

- Docker Desktop com Docker Compose.
- Node.js 22 ou superior e npm somente para executar partes do projeto fora do Docker.

### 1. Configurar o ambiente

Na raiz do projeto:

```powershell
Copy-Item .env.example .env
```

O arquivo é usado pelo Docker Compose. Troque `SECRET` e as credenciais padrão antes de usar o projeto fora do ambiente local.

### 2. Iniciar frontend, API e PostgreSQL

```bash
docker compose up --build -d
```

O Compose aguarda o banco, aplica as migrations, inicia a API e serve o frontend com Nginx. Para conferir os serviços:

```bash
docker compose ps
docker compose logs -f backend
```

A API estará em `http://localhost:3333`. `GET /health` deve responder:

```json
{"status":"ok"}
```

### 3. Acessar o aplicativo

Abra `http://localhost:5173`. O Nginx encaminha `/api` para a API na rede interna do Docker e permite recarregar rotas como `/Treinos`.

Para popular um banco local novo com o catálogo de exercícios e a conta de demonstração do seed existente, execute `docker compose run --rm migrate npx prisma db seed`. A conta de demonstração é `roberto@teste.com`, senha `12345678`. Use esse seed somente em um banco local de demonstração novo; ele cria essa conta e não foi preparado para ser executado repetidamente.

### 4. Encerrar

```bash
docker compose down
```

Isso preserva o banco. Para remover também os volumes locais:

```bash
docker compose down --volumes
```

## Frontend fora do Docker

Inicie a API e o banco com `docker compose up --build -d backend`. Em outro terminal:

```bash
cd frontend
npm ci
npm run dev
```

O frontend local usa `http://localhost:3333` por padrão. Para alterar a API, configure `VITE_API_URL` no ambiente do frontend.

## Backend fora do Docker

Inicie somente o banco com `docker compose up -d database`. Depois:

```powershell
cd backend
Copy-Item .env.example .env
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

O `DATABASE_URL` do exemplo do backend aponta para o PostgreSQL do Compose em `localhost:5432`.

## Variáveis de ambiente

| Arquivo | Variável | Finalidade |
| --- | --- | --- |
| `.env` | `POSTGRES_DB` | Nome do banco |
| `.env` | `POSTGRES_USER` | Usuário do PostgreSQL |
| `.env` | `POSTGRES_PASSWORD` | Senha do PostgreSQL |
| `.env` | `POSTGRES_PORT` | Porta local do banco |
| `.env` | `API_PORT` | Porta local da API |
| `.env` | `API_BIND_ADDRESS` | Interface da API; padrão 127.0.0.1, usar 0.0.0.0 para testes em celular na rede local |
| `.env` | `FRONTEND_PORT` | Porta local do frontend Docker, padrão 5173 |
| `.env` | `APP_ORIGIN` | Origens CORS, separadas por vírgula |
| `.env` | `SECRET` | Segredo usado nos tokens JWT |
| `frontend/.env` | `VITE_API_URL` | URL base da API |

Sem `VITE_API_URL`, o frontend usa `http://localhost:3333`.

## Endpoints disponíveis

| Método | Rota | Autenticação | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | Não | Verifica se a API está ativa |
| `POST` | `/user` | Não | Cria um usuário |
| `POST` | `/session` | Não | Autentica e devolve usuário e token |
| `GET` | `/session/validate` | Bearer token | Valida a sessão atual |
| `GET` | `/training` | Bearer token | Lista fichas do usuário |
| `POST` | `/training` | Bearer token | Cria ficha com exercícios e prescrição |
| `GET` | `/exercises` | Bearer token | Lista o catálogo de exercícios |
| `GET` | `/exercises/:trainingId` | Bearer token | Lista exercícios de uma ficha do usuário |
| `GET` / `POST` | `/targetmuscles` | Bearer token | Lista ou cria grupos musculares |
| `POST` | `/trainingSessionRouter` | Bearer token | Inicia uma sessão da própria ficha |
| `GET` | `/trainingSessionRouter` | Bearer token | Retorna sessão ativa ou `null` |
| `GET` | `/trainingSessionRouter/history` | Bearer token | Últimas 50 sessões encerradas do usuário |
| `PATCH` | `/trainingSessionRouter/:sessionId/sets/:setId` | Bearer token | Registra série concluída ou pulada |
| `PATCH` | `/trainingSessionRouter/:sessionId/finish` | Bearer token | Finaliza ou cancela a sessão |

Cadastro:

```json
{"name":"Maria","email":"maria@example.com","password":"senha-segura"}
```

Login:

```json
{"email":"maria@example.com","password":"senha-segura"}
```

## Scripts

Frontend: `npm run dev`, `npm run build` e `npm run preview`.

Backend: `npm run dev`, `npm run build`, `npm start` e `npm test`.

## Atualizar uma instalação existente

Execute `npm ci` nas pastas `backend` e `frontend`. Na pasta `backend`, execute `npx prisma generate` e `npx prisma migrate deploy` antes de iniciar a nova versão. A nova migration adiciona a posição dos exercícios; fichas existentes recebem uma ordem estável por data de criação e ID. Não é possível recuperar a ordem originalmente selecionada em fichas antigas, pois ela não era armazenada.

Os arquivos de configuração de dependências mantêm as versões principais. O override de `effect` em `backend/package.json` atualiza a dependência transitiva de `@prisma/config` dentro da versão 3 para corrigir o alerta de ReDoS, sem rebaixar o Prisma.

## Testes de integração

Os testes usam HTTP e PostgreSQL reais e criam dados próprios, removidos ao terminar. Use um banco separado cujo nome termine em `_test`. Na pasta `backend`, em PowerShell:

```powershell
$env:TEST_DATABASE_URL = "postgresql://usuario:senha@localhost:5432/forcamax_test"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
$env:SECRET = "segredo-exclusivo-do-ambiente-de-testes"
npx prisma generate
npx prisma migrate deploy
npm test
```

A suíte verifica autenticação, isolamento entre usuários, ordem e cópia da prescrição, início simultâneo, registro de resultados, finalização, cancelamento e histórico. O cronômetro de treino usa a hora de início da sessão, incluindo o tempo fora da página; o descanso é retomado após recarregar a mesma aba.

## Estrutura

```text
forcamax/
├── backend/
│   ├── prisma/               # schema e migrations
│   └── src/
│       ├── config/           # ambiente e autenticação
│       ├── controllers/      # regras dos endpoints
│       ├── lib/              # cliente Prisma
│       ├── middlewares/      # autenticação, erros e rate limit
│       └── routes/           # rotas HTTP
├── frontend/
│   └── src/
│       ├── components/
│       ├── contexts/
│       ├── pages/
│       ├── routes/
│       └── services/
├── compose.yaml
└── .env.example
```

Para publicar no Render, consulte [DEPLOY_RENDER.md](./DEPLOY_RENDER.md).
