<div align="center">

<img src="assets/banner.svg" alt="API de Transações" width="100%">

<br>
<br>

**API REST para registrar transações, feita com Node.js e TypeScript.**

<br>

![Status](https://img.shields.io/badge/status-em%20desenvolvimento-f59e0b?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?style=for-the-badge&logo=fastify&logoColor=white)
![Knex](https://img.shields.io/badge/Knex-3-D26B38?style=for-the-badge&logo=knexdotjs&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Licença](https://img.shields.io/badge/licen%C3%A7a-ISC-2dd4bf?style=for-the-badge)

[Tecnologias](#-tecnologias) •
[Como executar](#-como-executar) •
[Variáveis de ambiente](#-variáveis-de-ambiente) •
[Rotas](#-rotas) •
[Testes](#-testes) •
[Banco de dados](#-banco-de-dados) •
[Estrutura](#-estrutura-do-projeto)

</div>

---

> [!NOTE]
> **Em desenvolvimento:** já é possível criar transações, listá-las, buscar uma transação pelo `id` e ver o resumo (saldo). Cada usuário é identificado por um cookie de sessão, e as rotas têm testes e2e.

> ### 🧰 Tecnologias

- [Node.js](https://nodejs.org/) e [TypeScript](https://www.typescriptlang.org/)
- [Fastify](https://fastify.dev/): servidor HTTP
- [@fastify/cookie](https://github.com/fastify/fastify-cookie): cookie de sessão
- [Knex](https://knexjs.org/): query builder e migrations
- [Zod](https://zod.dev/): validação das variáveis de ambiente e dos dados das requisições
- [SQLite](https://www.sqlite.org/): banco de dados
- [tsx](https://tsx.is/): execução do TypeScript em desenvolvimento
- [Vitest](https://vitest.dev/) e [Supertest](https://github.com/ladjs/supertest): testes e2e
- [ESLint](https://eslint.org/) e [Prettier](https://prettier.io/): qualidade e formatação do código

> ### 📋 Pré-requisitos

- Node.js 24 (versão usada no desenvolvimento)
- [pnpm](https://pnpm.io/)

> ### 🚀 Como executar

```bash
# 1. Instale as dependências
pnpm install

# 2. Crie o arquivo .env (veja a seção "Variáveis de ambiente")

# 3. Crie o banco e aplique as migrations
pnpm knex migrate:latest

# 4. Inicie o servidor em modo de desenvolvimento
pnpm dev
```

O servidor fica disponível em `http://localhost:<PORT>`, usando a porta definida no `.env`.

> ### 🔐 Variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto, usando o `.env.example` como modelo. O servidor não inicia se `DATABASE_URL` estiver ausente ou se `NODE_ENV` tiver um valor inválido.

```env
DATABASE_URL="./db/app.db"
PORT=3333
NODE_ENV="development"
```

| Variável       | Descrição                                                              |
| -------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL` | Obrigatória. Caminho do arquivo SQLite                                 |
| `PORT`         | Opcional. Porta do servidor (padrão: `3333`)                           |
| `NODE_ENV`     | Opcional. `development`, `test` ou `production` (padrão: `production`) |

Quando `NODE_ENV` é `test` (o Vitest define isso automaticamente), as variáveis são lidas do arquivo `.env.test` em vez do `.env`. Use o `.env.test.example` como modelo:

```env
DATABASE_URL="./db/test.db"
```

> ### 📜 Scripts

| Comando          | Descrição                                               |
| ---------------- | ------------------------------------------------------- |
| `pnpm dev`       | Inicia o servidor e reinicia a cada alteração no código |
| `pnpm build`     | Compila o TypeScript para a pasta `dist`                |
| `pnpm start`     | Executa a versão compilada                              |
| `pnpm typecheck` | Verifica os tipos sem gerar arquivos                    |
| `pnpm test`      | Executa os testes e2e com o Vitest                      |
| `pnpm knex`      | Executa a CLI do Knex                                   |

> ### 🧭 Rotas

| Método | Rota                    | Descrição                               | Exige sessão |
| ------ | ----------------------- | --------------------------------------- | ------------ |
| `POST` | `/transactions`         | Cria uma transação                      | Não          |
| `GET`  | `/transactions`         | Lista as transações da sessão           | Sim          |
| `GET`  | `/transactions/:id`     | Busca uma transação da sessão           | Sim          |
| `GET`  | `/transactions/summary` | Mostra o saldo das transações da sessão | Sim          |

> ### 🍪 Sessão

Ao criar a primeira transação, a API gera um `sessionId` e o envia no cookie `sessionId`, válido por 7 dias. As próximas requisições devem enviar esse cookie: as rotas de leitura só retornam transações da mesma sessão e respondem `401` com `{ "error": "Unauthorized" }` quando o cookie não é enviado.

**`POST /transactions`**

```json
{
    "title": "Salário",
    "amount": 5000,
    "type": "credit"
}
```

| Campo    | Tipo     | Descrição                                                    |
| -------- | -------- | ------------------------------------------------------------ |
| `title`  | `string` | Título da transação                                          |
| `amount` | `number` | Valor da transação                                           |
| `type`   | `string` | `credit` ou `debit`. Débitos são salvos com o valor negativo |

Em caso de sucesso, responde `201` sem corpo. Se a requisição não tiver o cookie `sessionId`, um novo é criado.

**`GET /transactions`**

```json
{
    "transactions": [
        {
            "id": "b1f3c2d4-...",
            "session_id": "9a8e7f6d-...",
            "title": "Salário",
            "amount": 5000,
            "created_at": "2026-11-15 12:00:00"
        }
    ]
}
```

**`GET /transactions/:id`**

O `id` precisa ser um UUID. Responde `{ "transaction": { ... } }` ou `404` com `{ "message": "Transaction not found" }` se a transação não existir ou for de outra sessão.

**`GET /transactions/summary`**

```json
{
    "summary": {
        "amount": 3000
    }
}
```

O `amount` é a soma de créditos e débitos da sessão.

> ### 🧪 Testes

Os testes e2e ficam em `test/` e usam o Supertest para fazer requisições à aplicação. Antes de cada teste as migrations são desfeitas e aplicadas de novo no banco de testes, então cada teste começa com o banco vazio.

```bash
# 1. Crie o arquivo .env.test (veja a seção "Variáveis de ambiente")

# 2. Rode os testes
pnpm test
```

> ### 💾 Banco de dados

O banco é um arquivo SQLite no caminho definido em `DATABASE_URL`, criado ao rodar as migrations. O caminho `db/app.db` é ignorado pelo Git.

> ### 🧾 Tabela `transactions`

| Coluna       | Tipo            | Regras                               |
| ------------ | --------------- | ------------------------------------ |
| `id`         | `uuid`          | Chave primária                       |
| `session_id` | `uuid`          | Opcional, com índice                 |
| `title`      | `text`          | Obrigatório                          |
| `amount`     | `decimal(10,2)` | Obrigatório                          |
| `created_at` | `timestamp`     | Obrigatório, padrão: data/hora atual |

> ### 🔄 Migrations

```bash
# Criar uma nova migration
pnpm knex migrate:make nome-da-migration

# Aplicar as migrations pendentes
pnpm knex migrate:latest

# Desfazer o último lote de migrations
pnpm knex migrate:rollback

# Listar as migrations aplicadas e pendentes
pnpm knex migrate:list
```

> ### 📁 Estrutura do projeto

```text
.
├── assets/
│   └── banner.svg      # Banner do README
├── db/
│   └── migrations/     # Migrations do Knex
├── src/
│   ├── @types/         # Tipagens extras (Knex)
│   ├── env/
│   │   └── index.ts    # Validação das variáveis de ambiente
│   ├── middlewares/
│   │   └── check-session-id-exist.ts # Exige o cookie de sessão
│   ├── routes/
│   │   └── transactions.ts # Rotas de transações
│   ├── app.ts          # Instância do Fastify e registro das rotas
│   ├── database.ts     # Configuração e conexão do Knex
│   └── server.ts       # Inicia o servidor
├── test/
│   └── transactions.spec.ts # Testes e2e das rotas de transações
├── .env.example        # Modelo das variáveis de ambiente
├── .env.test.example   # Modelo das variáveis do ambiente de testes
├── eslint.config.mjs   # Configuração do ESLint
├── knexfile.ts         # Configuração usada pela CLI do Knex
├── .prettierrc.json    # Configuração do Prettier
└── tsconfig.json       # Configuração do TypeScript
```

> ### 📄 Licença

ISC
