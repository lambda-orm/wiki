# Uso {#usage}

Uma aplicação usa um schema do λORM por meio de um Data Gateway: o gateway serve o schema (seu domínio, suas fontes,
seus stages) por REST, WebSocket e MCP, e a aplicação o chama com um cliente ou com o `dgw`. As consultas são escritas
contra o domínio, então o mesmo código funciona com os dados em um banco ou em vários.

Esta página mostra os três passos: subir o gateway com um schema, escolher um cliente e os padrões. No final, os
[labs de cada cliente](#labs-by-client).

## 1. Subir o gateway com um schema {#run-the-gateway}

Os labs usam a mesma preparação: uma pasta com o schema (`lambdaORM.yaml`), suas variáveis (`.env`), a configuração do
gateway e um `docker-compose.yaml`. O gateway é a imagem `flaviorita/data-gateway`.

```text
lab/
├── docker-compose.yaml          ← o banco de dados e o Data Gateway
├── data-gateway.config.yaml     ← o schema que ele serve, seus usuários, suas portas
├── lambdaORM.yaml               ← o schema do λORM: domínio, fontes, stages
├── .env                         ← a conexão da fonte, a API key
└── orm_state/                   ← o que o λORM sabe dos bancos (mantido pelo gateway)
```

A configuração serve o schema `lab` a partir de `/workspace/lab`, com um usuário que tem o papel `lab.default.owner`
(todas as ações sobre o schema, em todos os stages) e uma API key, em duas portas: os dados (`http`) e a administração
(`management`):

```yaml
# data-gateway.config.yaml
orm:
  schemas:
    - path: lab
      workspace: /workspace/lab
authorization:
  users:
    lab: { roles: [lab.default.owner], keys: [{ name: lab, value: $LAB_API_KEY }] }
authentication:
  adapter: local
  type: apikey
transports:
  http: { port: 9291 }
  management: { port: 9292 }
```

```yaml
# docker-compose.yaml (o serviço do gateway)
  data-gateway:
    image: flaviorita/data-gateway:latest
    env_file: .env
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./lambdaORM.yaml:/workspace/lab/lambdaORM.yaml
      - ./.env:/workspace/lab/.env:ro
      - ./orm_state:/workspace/lab/orm_state
    ports:
      - 9291:9291
      - 9292:9292
```

Depois o `dgw` cria as tabelas do schema:

```sh
docker compose up -d
set -a; . ./.env; set +a
dgw profile set lab --url http://localhost:9291/lab --admin-url http://localhost:9292 --api-key-env LAB_API_KEY
dgw profile use lab
dgw login        # a sessão da administração: push, export, import, drop
dgw push         # cria as tabelas do schema
dgw execute "Countries.map(p => count(1))"
```

`dgw build -l <linguagem> --out <pasta>` escreve o código do schema para um cliente: o modelo, os repositórios e os
metamodelos das [consultas tipadas](TypedQueries.md) (`node` por padrão; `java`, `kotlin`, `csharp`, `python`, `go`,
`rust`). O guia [Primeiros passos](../data-gateway/GettingStarted.md) faz o mesmo com o Northwind e a IDE, e
[Configuração](../data-gateway/Configuration.md) tem cada opção.

## 2. Escolher um cliente {#choose-a-client}

Todos os clientes têm a mesma API: consultas, scripts, transações, repositórios, consultas tipadas, o schema e a
administração. Veja [Clientes](../clients/index.md) e a página de cada um:

| Cliente | Pacote | Página |
| --- | --- | --- |
| Linha de comando | `dgw` | [dgw](../clients/cli/index.md) |
| Node.js | `@lambdaorm/data-gateway-client-node` (npm) | [Node.js](../clients/node/index.md) |
| Java, Kotlin | `io.github.lambda-orm:data-gateway-client` (Maven) | [Java](../clients/java/index.md) |
| C# | `LambdaOrm.DataGateway.Client` (NuGet) | [C#](../clients/csharp/index.md) |
| Python | `lambdaorm-data-gateway-client` (PyPI) | [Python](../clients/python/index.md) |
| Go | `github.com/lambda-orm/data-gateway/packages/client-go` | [Go](../clients/go/index.md) |
| Rust | `lambdaorm-data-gateway-client` (crates.io) | [Rust](../clients/rust/index.md) |

Qualquer outra linguagem pode chamar a [API REST](../data-gateway/Rest.md), e um agente de IA o
[servidor MCP](../data-gateway/Mcp.md).

## 3. Os padrões {#patterns}

O mesmo domínio de exemplo (Northwind) sobre infraestruturas e formas de trabalhar diferentes. Para manter os schemas
curtos, as propriedades, chaves, índices e relações das entidades, e os mappings, foram omitidos; os schemas completos
estão nos labs.

| Padrão | O que mostra |
| --- | --- |
| [Uma única fonte](SingleSource.md) | o domínio em um banco de dados |
| [Várias fontes](MultipleSources.md) | o domínio em três bancos de dados, a mesma consulta |
| [CQRS](Cqrs.md) | lê de uma fonte, escreve em outras, sincronizadas por um listener |
| [CQRS com Kafka](CqrsKafka.md) | o mesmo, por meio de uma fila (só o gateway de Node) |
| [Repositório](Repository.md) | os repositórios que o `dgw build` escreve |
| [Transação](Transaction.md) | várias consultas confirmadas ou desfeitas juntas |
| [Script](Script.md) | um caso de uso em uma chamada e uma transação |
| [Mudanças dos dados](DataEvents.md) | as escritas anunciadas: listeners, outbox, assinaturas |
| [Consultas tipadas](TypedQueries.md) | consultas verificadas pelo compilador, e consultas com nome |

## Labs por cliente {#labs-by-client}

Os [labs do Data Gateway](https://github.com/lambda-orm/data-gateway-labs) são completos e executáveis: cada um tem seu
schema, sua configuração, seu `docker-compose.yaml` e o código da sua aplicação, passo a passo. Veja
[Labs](../labs/index.md) para o que cada um mostra.

| Cliente | Labs | O que têm |
| --- | --- | --- |
| dgw | [labs/cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) | simple, estender o modelo, dois stages, duas fontes com a mesma consulta, Northwind, várias fontes, vários stages, CQRS, cliente (REST com `curl`), fetch, pull, introspect, incorporate |
| Node.js | [labs/node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) | básico, consultas, repositório, consultas do repositório, transação, consulta tipada, fetch, pull, introspect, incorporate |
| Java | [labs/java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java) | os mesmos do Node.js, mais JPA e Spring Data JPA |
| Kotlin | [labs/kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) | os mesmos do Node.js, com o cliente de Java |
| C# | [labs/csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) | os mesmos do Node.js |
| Python | [labs/python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) | os mesmos do Node.js |
| Go | [labs/go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) | os mesmos do Node.js |
| Rust | [labs/rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) | os mesmos do Node.js |

## Considerações {#considerations}

- As consultas são escritas contra o modelo do domínio e não dependem da infraestrutura. Um projeto pode começar com
  uma infraestrutura simples e mudá-la depois sem tocar no seu código.
- Desenvolvimento, testes e produção podem ter infraestruturas diferentes (stages) com o mesmo código.
- Uma leitura omite as propriedades cujo valor é `null`, `""` ou `[]`; `includeNull` e `includeEmpty` nas opções da
  consulta as mantêm (veja [Valores nulos e vazios](../queries/Select.md#null-and-empty-values)).
- `@lambdaorm/lib`, a biblioteca do λORM para Node, e sua linha de comando `lambdaorm` estão descontinuadas: use o Data
  Gateway, seus clientes e o `dgw`.
