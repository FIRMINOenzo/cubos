# API Cubos

API backend para sistema de contas bancárias desenvolvida com Node.js, TypeScript, Express e TypeORM.

## 🚀 Inicialização da Aplicação

### Pré-requisitos

- Node.js 20+
- pnpm
- Docker e Docker Compose

### Configuração

1. Clone o repositório e instale as dependências:

```bash
pnpm install
# Ou npm install
```

2. Configure o ambiente:

```bash
cp env.example .env
```

3. Execute o script de desenvolvimento:

```bash
pnpm run start:dev
# Ou npm run start:dev:npm
```

O script irá:

- Criar arquivo `.env` se não existir
- Subir o banco PostgreSQL via Docker
- Aguardar o banco ficar disponível
- Executar as migrations
- Iniciar a aplicação em modo de desenvolvimento

A aplicação estará disponível em `http://localhost:3000`

## 🧪 Testes

### Comandos de teste

```bash
# Executar todos os testes (Banco de dados precisa estar rodando)
pnpm test
```

## 📚 Endpoints da API

Base URL: `http://localhost:3000`

### Status da API

**GET /** - Verificar status da API

```bash
curl -X GET http://localhost:3000/
```

### Pessoas (People)

**POST /people** - Criar pessoa

```bash
curl -X POST http://localhost:3000/people \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "document": "12345678901",
    "password": "senha123"
  }'
```

### Login

**POST /login** - Fazer login

```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{
    "document": "12345678901",
    "password": "senha123"
  }'
```

### Contas (Accounts)

> **Nota:** Os endpoints de contas requerem autenticação JWT no header `Authorization: Bearer {token}`

**GET /accounts** - Listar contas

```bash
curl -X GET http://localhost:3000/accounts \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**POST /accounts** - Criar conta

```bash
curl -X POST http://localhost:3000/accounts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "branch": "001",
    "account": "1234567-8"
  }'
```

**GET /accounts/:accountId/balance** - Consultar saldo

```bash
curl -X GET http://localhost:3000/accounts/1/balance \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**GET /accounts/:accountId/transactions** - Listar transações

```bash
curl -X GET http://localhost:3000/accounts/1/transactions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**POST /accounts/:accountId/transactions** - Criar transação

```bash
curl -X POST http://localhost:3000/accounts/1/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "value": 100.50,
    "description": "Depósito"
  }'
```

**POST /accounts/:accountId/transactions/internal** - Transferência interna

```bash
curl -X POST http://localhost:3000/accounts/1/transactions/internal \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "targetAccountId": 2,
    "value": 50.00,
    "description": "Transferência para conta 2"
  }'
```

**POST /accounts/:accountId/transactions/:transactionId/revert** - Reverter transação

```bash
curl -X POST http://localhost:3000/accounts/1/transactions/123/revert \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Cartões (Cards)

**GET /cards** - Listar todos os cartões

```bash
curl -X GET http://localhost:3000/cards \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**GET /accounts/:accountId/cards** - Listar cartões da conta

```bash
curl -X GET http://localhost:3000/accounts/1/cards \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**POST /accounts/:accountId/cards** - Criar cartão

```bash
curl -X POST http://localhost:3000/accounts/1/cards \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "type": "physical",
    "number": "1234567890123456",
    "cvv": "123"
  }'
```

## 📦 Tecnologias Utilizadas

- **Runtime:** Node.js
- **Linguagem:** TypeScript
- **Framework:** Express.js
- **ORM:** TypeORM
- **Banco de dados:** PostgreSQL
- **Autenticação:** JWT
- **Validação:** class-validator
- **Injeção de dependência:** tsyringe
- **Testes:** Jest
- **Containerização:** Docker
