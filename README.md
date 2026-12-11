# Cadastro de Cidadãos

Aplicação web para cadastrar cidadãos brasileiros (nome completo e CPF) e consultá-los por nome ou CPF. O backend é escrito em Node.js com TypeScript, sem frameworks, e os dados ficam em SQLite.

## Requisitos

- Node.js 24 ou superior (a aplicação usa o módulo nativo `node:sqlite`)
- npm

Não é preciso instalar nem configurar banco de dados. O arquivo SQLite é criado automaticamente na primeira execução.

## Como executar

```bash
npm install
npm run build
npm start
```

Depois, acesse http://localhost:3000.

Para desenvolvimento, com recarga automática a cada alteração:

```bash
npm run dev
```

### Variáveis de ambiente

| Variável        | Padrão             | Descrição                    |
| --------------- | ------------------ | ---------------------------- |
| `PORT`          | `3000`             | Porta do servidor HTTP       |
| `DATABASE_PATH` | `data/citizens.db` | Caminho do arquivo do SQLite |

## Testes e qualidade

```bash
npm test              # testes unitários e de integração
npm run lint          # ESLint
npm run typecheck     # checagem de tipos do TypeScript
npm run format:check  # Prettier
```

Os testes usam o test runner nativo do Node (`node:test`). Os testes de integração sobem o servidor real numa porta livre, com o banco em memória.

## API

### `POST /api/citizens`

Cadastra um cidadão. O CPF pode ser enviado com ou sem máscara.

```bash
curl -X POST http://localhost:3000/api/citizens \
  -H "Content-Type: application/json" \
  -d '{"name": "Maria da Silva", "cpf": "529.982.247-25"}'
```

| Status | Quando                                    |
| ------ | ----------------------------------------- |
| 201    | Cadastro realizado                        |
| 400    | Corpo ausente ou que não é um objeto JSON |
| 409    | CPF já cadastrado                         |
| 422    | Nome ou CPF inválido                      |

Resposta de sucesso:

```json
{ "data": { "name": "Maria da Silva", "cpf": "529.982.247-25" } }
```

### `GET /api/citizens?q={nome ou CPF}`

Pesquisa cidadãos. Retorna `200` com a lista de encontrados, que pode estar vazia, ou `422` se o termo não for informado.

```bash
curl "http://localhost:3000/api/citizens?q=maria"
```

```json
{ "data": [{ "name": "Maria da Silva", "cpf": "529.982.247-25" }] }
```

### Formato dos erros

```json
{ "error": { "message": "CPF inválido.", "field": "cpf" } }
```

O `field` indica o campo que originou o erro, e a interface o usa para exibir a mensagem junto ao campo correspondente.

## Arquitetura

A aplicação segue uma arquitetura em camadas. Uma requisição percorre as camadas nesta ordem:

```
HTTP (HttpServer, Router) → Controller → Service → Repository → SQLite
```

```
src/
├── models/        Cpf e Citizen: regras de validação do domínio
├── errors/        Erros de domínio (validação e conflito)
├── repositories/  Interface CitizenRepository e implementação em SQLite
├── services/      CitizenService: cadastro e busca
├── controllers/   CitizenController: converte requisições em chamadas ao serviço
├── http/          Servidor HTTP, roteador e arquivos estáticos
├── database/      Conexão e criação do schema
├── App.ts         Monta as dependências e registra as rotas
└── main.ts        Lê a configuração e inicia a aplicação
public/            Interface (HTML, CSS e JavaScript, sem frameworks)
tests/
├── unit/          Modelos, serviço e roteador
├── integration/   Repositório, banco, servidor HTTP e API completa
└── doubles/       Repositório em memória usado nos testes do serviço
```

### Padrões utilizados

- **Value Object:** `Cpf` só pode ser criado por `Cpf.create()`, que valida o valor. Por isso, qualquer instância de `Cpf` no sistema é válida.
- **Repository:** o serviço depende da interface `CitizenRepository`. Nos testes, ela é substituída por uma implementação em memória.
- **Service Layer:** as regras que envolvem mais de um objeto, como a unicidade do CPF e a escolha do tipo de busca, ficam no `CitizenService`.
- **Injeção de dependência:** as dependências são recebidas pelo construtor e montadas em um único lugar (`App`).
- **Front Controller:** todas as requisições passam pelo `HttpServer`, que encaminha a chamada e trata os erros de forma centralizada.
