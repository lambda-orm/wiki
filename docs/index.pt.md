# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Seus dados, um modelo, todos os canais: REST, MCP e WebSocket, por configuração.**

O Data Gateway publica os esquemas do [λORM](data-gateway/LambdaOrm.md) na rede. Você descreve o seu **domínio** uma
vez só (entidades, relações, regras) e onde vivem os seus dados (um ou vários bancos de dados de engines diferentes);
o gateway o serve a aplicações, agentes de IA e pessoas, com usuários e papéis, e sem um backend para escrever:

- uma **aplicação**, em qualquer linguagem, o consulta e o escreve por uma API REST ou uma conexão WebSocket, com os
  [clientes](clients/index.md) do gateway (Node.js, Java, C#, Python, Go, Rust) ou com HTTP puro;
- um **agente de IA** explora o domínio e o consulta por [MCP](data-gateway/Mcp.md), com o papel do seu usuário, nunca
  mais;
- uma **pessoa** explora os esquemas, lê cada entidade como um formulário, escreve consultas e desenha diagramas na
  [IDE](ide/index.md), e as executa de um terminal ou de um pipeline com [`dgw`](clients/cli/index.md).

## Uma linguagem de consultas {#query-language}

Uma consulta é uma **expressão lambda** sobre o domínio: o código que você escreveria sobre um array de objetos, com
as relações seguidas pelo nome. Os pedidos dos clientes de um país, com o nome do cliente e as linhas de cada pedido
com o seu produto, os mais novos primeiro:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Simples.** Sem SQL em strings e sem joins para escrever: `p.customer.country` segue uma relação, e o join é
  deduzido do esquema. A mesma consulta em Prisma, SQLAlchemy, Entity Framework Core ou Hasura é mais longa
  ([Comparação](data-gateway/Comparison.md)).
- **Uma linguagem para cada linguagem de cliente e cada transporte.** A consulta é um texto, e o mesmo texto roda a
  partir das bibliotecas cliente de Node.js, Java, Python, Go, C# e Rust, do [`dgw`](clients/cli/index.md), de HTTP (a
  [API REST](data-gateway/Rest.md), ou o [WebSocket](data-gateway/WebSocket.md)) e do [MCP](data-gateway/Mcp.md) para
  agentes de IA.
- **Rápida.** É compilada uma vez e guardada; o banco de dados faz os filtros, joins, agrupamentos e páginas; uma
  relação é uma consulta por nível, nunca uma por linha; uma leitura grande vai em streaming
  ([Desempenho](Performance.md)).
- **Sobre qualquer banco de dados, ou vários.** O λORM, o motor dentro do gateway, a transforma em SQL, em um pipeline
  de agregação do MongoDB, ou em chamadas a uma API, mesmo quando as entidades de uma consulta estão em **fontes
  diferentes**.

Os dialetos do λORM, por tipo (o `dialect:` de uma fonte):

| Tipo | Dialetos |
| --- | --- |
| SQL relacional (servidor) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`, `DB2zOS`, `DB2iSeries`, `Informix`, `Firebird`, `MaxDB`, `Virtuoso`, `CrateDB`; na nuvem: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analíticos, data warehouse | `Greenplum`, `Exasol`, `Vertica`, `Teradata`, `SapHana`, `Netezza`, `Databricks`, `Ocient`, `Kylin` |
| Embutidos | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`, `Derby`, `Access`, `Dbf` |
| Colunares distribuídos (CQL) | `Cassandra`, `ScyllaDB` |
| Séries temporais | com SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`; por HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream` |
| Documentos | com o protocolo do MongoDB: `MongoDB`, `FerretDB`, `CosmosDB` (a sua API do MongoDB); por HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Chave-valor | `Redis`, `Valkey`, `Etcd` |
| Busca de texto | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

**O λORM e o Data Gateway são escritos em Rust**: um binário na imagem Docker
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), com o λORM dentro.

![Data Gateway](data-gateway/images/architecture.svg)

## Por que o Data Gateway {#why-the-data-gateway}

- **Um modelo, qualquer banco de dados.** As consultas falam de `Orders` e `Customers`, não de tabelas, dialetos nem de
  onde cada entidade está guardada. O mesmo domínio em um SQLite no desenvolvimento e espalhado em três engines na
  produção é questão de [stages](schema/SchemaExample-MultiplesStages.md), não de código.
- **Uma consulta sobre vários bancos de dados.** Pedidos no MongoDB, clientes no PostgreSQL, produtos no MySQL: uma
  consulta, um resultado. O λORM a divide por fonte e junta os resultados, com uma consulta por relação, nunca uma por
  linha.
- **Uma linguagem de consultas, todos os clientes.** O mesmo texto a partir de Node.js, Java, Python, Go, C# e Rust,
  do `dgw`, de HTTP e do MCP; a IDE e os clientes tipados o completam
  ([por que importa](queries/Query-Language.md#javascript-over-your-domain)).
- **Todos os canais, um só conjunto de papéis.** REST (com OpenAPI), WebSocket (JSON-RPC) e MCP servem os mesmos
  esquemas com os mesmos [papéis das views do λORM](data-gateway/Security.md#roles): um agente cujo papel só lê pode
  consultar, nunca escrever, por nenhum transporte.
- **Vários esquemas por instância**, cada um na sua própria rota (`/crm`, `/iot/v2`), com as suas próprias variáveis e
  conexões.
- **Administração sem reiniciar.** Os esquemas são editados pela IDE ou pelo `dgw` (como YAML ou elemento por
  elemento), e os comandos do λORM (`push`, `pull`, `import`, `migrate`…) rodam depois de uma prévia do que vão fazer.
- **Rápido, em Rust.** O λORM e o gateway são escritos em Rust: uma consulta compilada uma vez, o trabalho feito pelo
  banco de dados, uma consulta por relação, streams com a memória de um lote ([Desempenho](Performance.md)).

Veja os [recursos](Features.md) para uma lista completa.

## Arquitetura {#architecture}

![Por dentro do Data Gateway: as camadas do gateway (portas e adaptadores), um λORM por esquema e seus componentes](data-gateway/images/internals.svg)

O gateway lê **um arquivo de configuração** (`data-gateway.config.yaml`) que diz onde estão os esquemas, como são
expostos e quem pode usá-los; cada esquema fica no seu workspace do λORM (uma pasta com o seu `lambdaORM.yaml`). Cada
transporte escuta só quando tem uma porta. Uma requisição entra por um transporte, é autenticada, chega ao esquema da
sua rota e é conferida contra o papel do seu usuário ali; depois o λORM traduz a consulta para cada fonte do stage, a
executa e junta os resultados.

### Por dentro {#inside}

O Data Gateway e o λORM são **escritos em Rust**: um binário (sobre `axum` e `tokio`), sem um runtime para instalar.

- **Arquitetura limpa, portas e adaptadores.** O gateway e o λORM se dividem do mesmo jeito: o **domínio** (a
  configuração, os usuários e papéis, o esquema, os tipos de consultas e sentenças), a **aplicação** (os casos de uso:
  executar, stream, transações, scripts, a administração) e a **infraestrutura** (os adaptadores: os transportes de
  entrada, as conexões de saída). A aplicação só fala com portas: um transporte ou um banco de dados é um adaptador
  atrás de uma, e adicionar um não toca o resto.
- **SOLID.** Cada componente tem uma só responsabilidade e depende de abstrações, não de um banco nem de um
  transporte: um dialeto, um transporte ou uma credencial novos são uma implementação nova de uma porta, não uma
  mudança das que já existem.
- **Um λORM por esquema.** Cada esquema que o gateway serve carrega seu próprio λORM a partir do seu workspace
  (`lambdaORM.yaml`), com suas próprias variáveis e pools de conexões: os esquemas ficam isolados entre si e são
  recarregados um a um.
- **Os dialetos são configuração.** Cada dialeto é um arquivo YAML que estende o da sua família (SQL, NoSQL, Http):
  suas palavras reservadas, seus tipos, os modelos do seu DDL e DML, seus operadores e funções. Um banco novo de uma
  família conhecida é sobretudo um YAML novo; o adaptador da sua conexão é o único código.
- **A consulta, passo a passo.** `expr3` analisa e tipa a lambda; o λORM a planeja por fonte, escreve a sentença de
  cada dialeto, as executa (em paralelo quando pode) e junta os resultados em memória.

Os componentes:

| Componente | O que faz |
| --- | --- |
| `data-gateway` | o gateway: os transportes (REST, WebSocket, MCP, management), a segurança, a administração, os esquemas que serve |
| `lambdaorm` | o motor: a linguagem de consultas, os planos, os dialetos, a execução e as conexões a cada fonte |
| `lambdaorm-base` | o esquema (domínio, mapeamento, fontes, stages, views) e os tipos de consultas e sentenças |
| `expr3` | as expressões: analisar, tipar e avaliar as lambdas |
| `typ3s` | os tipos dos dados: inferi-los, descrevê-los e validá-los |
| `h3lp` | valores dinâmicos e utilitários que os outros compartilham |

### Conceitos {#concepts}

| Conceito | O que é |
| --- | --- |
| **Esquema** | um workspace do λORM (uma pasta com `lambdaORM.yaml`): domínio, fontes, mappings, stages, views; servido em uma rota |
| **Rota** | onde se chega a um esquema: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; um esquema único pode ficar na raiz |
| **Transporte** | uma entrada, na sua própria porta: `http`, `mcpHttp`, `webSocket`, e `management` (a administração, para a IDE e o `dgw`) |
| **Usuário** | um nome com seus **papéis** e suas chaves ou senha (ou os claims de um token); o cliente envia a sua credencial em cada requisição |
| **Papel** | em um esquema, um papel de uma view do λORM (`shop.reader`): o que lê e o que escreve; o gateway acrescenta as suas ações (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | um cenário do λORM de um esquema (quais fontes guardam quais entidades); escolhido com `options.stage` |

### Uma requisição, passo a passo {#a-request-step-by-step}

1. Um cliente envia `POST /iot/v1/execute` com `X-Api-Key: …` e `{ "query": "Orders.filter(…)", "data": {…} }`.
2. O transporte `http` encontra o usuário (`agent`, cujo papel em `iot/v1` é `iot.reader`) e o esquema `iot/v1`.
3. A consulta só seleciona `Orders`, que o seu papel lê.
4. O λORM a traduz para cada fonte do stage, a executa e junta os resultados.
5. A resposta volta como JSON (ou NDJSON, em streaming). Se tivesse escrito dados, o seu papel teria de escrever
   `Orders`.

O que não faz: não aceita SQL, só consultas do λORM, traduzidas para cada fonte; e não substitui o seu provedor de
identidade: um usuário é uma chave ou uma senha da sua configuração, ou um token do seu provedor
([JWT / OIDC](data-gateway/Security.md#jwt)).

## Início rápido {#quick-start}

Com Docker (e Docker Compose), o exemplo northwind de [Primeiros passos](data-gateway/GettingStarted.md): PostgreSQL,
o gateway e a sua IDE.

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

Crie as tabelas com o [`dgw`](clients/cli/index.md#install) e importe os dados:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind && dgw login
dgw push --schema /
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" \
  -H "Content-Type: application/json" -d @data.json
```

E consulte, de onde quiser:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

A IDE está em `http://localhost:8090`. O guia explica cada passo, MCP e WebSocket:
[Primeiros passos](data-gateway/GettingStarted.md).

## A mesma consulta, de qualquer lugar {#the-same-query-from-everywhere}

A expressão `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` é a mesma em todos os canais.

### Um cliente do gateway {#a-client-of-the-gateway}

Uma API sobre REST, WebSocket e MCP, o transporte escolhido pelo esquema da URL, em [Node.js](clients/node/index.md),
[Java](clients/java/index.md), [C#](clients/csharp/index.md), [Python](clients/python/index.md), [Go](clients/go/index.md) e
[Rust](clients/rust/index.md). Em Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### A linha de comando {#the-command-line}

O [`dgw`](clients/cli/index.md), para terminais, scripts e pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, de qualquer linguagem {#rest-from-any-language}

Veja [API REST](data-gateway/Rest.md); o documento OpenAPI está em `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### Agentes de IA {#ai-agents}

O gateway fala [MCP](data-gateway/Mcp.md): um agente explora o domínio e o consulta com o papel do seu usuário.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"Quais produtos custam mais de 50?"*: o agente lê o domínio do esquema nas ferramentas e chama `orm_execute` com
> `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. Com um papel que só lê, não pode mudar nada.

### A IDE {#the-ide}

A [IDE](ide/index.md), no navegador ou como [aplicativo de desktop](ide/Download.md): conectar-se a gateways, percorrer
os esquemas, ler cada entidade como um formulário, escrever consultas com autocompletar, desenhar diagramas e
administrar os esquemas.

![A IDE do Data Gateway](ide/images/ide-query.png)

## Uma consulta, três bancos de dados {#one-query-three-databases}

Um stage que guarda o catálogo no MySQL, os clientes no PostgreSQL e os pedidos no MongoDB:

```yaml
stages:
  - name: default
    sources:
      - name: Catalog                                   # MySQL
        condition: entity.in(["Categories","Products"])
      - name: Crm                                       # PostgreSQL
        condition: entity.in(["Address","Customers"])
      - name: Ordering                                  # MongoDB
        condition: entity.in(["Orders","Orders.details"])
```

A aplicação não sabe disso. Ela pede os pedidos de um cliente com o nome do cliente e, para cada linha, o produto e a
sua categoria:

```typescript
Orders
  .filter(p => p.customerId == customerId)
  .include(p => [
    p.customer.map(c => c.name),
    p.details
      .include(d => d.product.include(pr => pr.category.map(c => c.name)).map(pr => pr.name))
      .map(d => [d.quantity, d.unitPrice])
  ])
```

e `plan` mostra o que o λORM vai executar, sem executar (resumido):

```text
Orders            MongoDB     Ordering   aggregate [{ $match: { CustomerID: … } }, { $project: … }]
├─ Customers      PostgreSQL  Crm        SELECT c.CompanyName AS "name", … FROM Customers c WHERE c.CustomerID IN ($1)
└─ Orders.details MongoDB     Ordering   aggregate [{ $unwind: … }, { $match: { OrderID: { $in: … } } }, …]
   └─ Products    MySQL       Catalog    SELECT p.ProductName AS name, … FROM Products p WHERE p.ProductID IN (?)
      └─ Categories MySQL     Catalog    SELECT c1.CategoryName AS name, … FROM Categories c1 WHERE c1.CategoryID IN (?)
```

**Uma consulta por relação, nunca uma por linha:** cada nível lê as chaves do nível de cima com um `IN`. O resultado é
uma única árvore JSON, como se tudo estivesse em um só banco de dados. Veja [include](queries/Include.md) e o
[laboratório de várias fontes](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources).

## Acesso governado {#governed-access}

```yaml
authorization:
  users:
    agent:   { roles: [ northwind.shop.reader ],  keys: [ { name: agent,   value: $AGENT_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
transports:
  http:       { port: 8080 }    # REST, OpenAPI
  mcpHttp:    { port: 8081 }    # agentes de IA
  management: { port: 9090 }    # a administração, para a IDE e o dgw (só rede interna)
```

- Os mesmos papéis em todos os transportes: o que cada um lê e escreve é o [papel do λORM](schema/Roles.md) da sua
  view, que também pode filtrar linhas e mascarar propriedades; o gateway acrescenta as ações (`script`,
  `transaction`, `stage.import`, `ddl`…).
- Cada porta sai da configuração (ou de uma variável): um transporte sem porta não é exposto.
- Sondas de saúde para Kubernetes, e o contexto de um trace W3C continuado em cada requisição
  ([Operação](data-gateway/Operations.md)).

## O ecossistema {#the-ecosystem}

| Projeto | Publicado como | O que é |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | o gateway em Rust, com o [λORM](data-gateway/LambdaOrm.md) dentro: os esquemas por REST, MCP e WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [desktop: Linux, Windows, macOS](ide/Download.md) | a IDE dos gateways: conexões, explorador, consultas, diagramas, administração |
| [dgw](clients/cli/index.md) | [binários para Linux, Windows, macOS](Downloads.md#dgw) · `go install` | a linha de comando de um Data Gateway: terminais, scripts e pipelines |
| [Clientes](clients/index.md) | npm, Maven Central, NuGet, PyPI, o proxy do Go, crates.io ([Downloads](Downloads.md#clients)) | o cliente de um Data Gateway em Node.js, Java (e JPA), C#, Python, Go e Rust: uma API sobre REST, WebSocket e MCP |
| [Componentes de UI](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | componentes React: o editor de consultas, os resultados, o explorador e os diagramas |

Tudo o que se instala ou se baixa, em uma página: [Downloads](Downloads.md). O código do gateway, da sua IDE, dos seus
clientes e do `dgw` está em [github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Por onde continuar {#where-to-go-next}

| Quero… | Comece aqui |
| --- | --- |
| subir um gateway sobre um banco de dados, passo a passo | [Primeiros passos](data-gateway/GettingStarted.md) |
| explorar e administrar os esquemas pelo navegador ou pelo desktop | [IDE](ide/index.md) |
| usar o gateway do meu código ou de um terminal | [Clientes](clients/index.md) |
| aprender a linguagem de consultas | [Consultas](queries/Query-Language.md) |
| definir o domínio, as fontes e os stages | [Esquema](schema/Schema.md) |
| ver exemplos completos, para cada cliente | [Uso](usage/Usage.md) e os [laboratórios](labs/index.md) |
| configurar, proteger e implantar o gateway | [Configuração](data-gateway/Configuration.md), [Segurança](data-gateway/Security.md), [Operação](data-gateway/Operations.md) |

## Nesta seção {#in-this-section}

- [Primeiros passos](data-gateway/GettingStarted.md): de uma pasta vazia à API REST, à IDE, ao MCP e ao WebSocket.
- [Recursos](Features.md): tudo o que o gateway e o λORM fazem, com links.
- [λORM](data-gateway/LambdaOrm.md): o motor dentro do gateway: a linguagem de consultas, o esquema, os dialetos.
- [Configuração](data-gateway/Configuration.md): o arquivo de configuração, os esquemas, o ambiente e cada chave.
- [Transportes](data-gateway/Transports.md): os transportes, suas rotas e opções.
- [API REST](data-gateway/Rest.md), [MCP](data-gateway/Mcp.md), [API WebSocket](data-gateway/WebSocket.md).
- [Segurança](data-gateway/Security.md): autenticação, usuários, papéis e ações, limites e erros.
- [Administração](data-gateway/Admin.md): os workspaces editados pela IDE e pelo `dgw`, os comandos.
- [Operação](data-gateway/Operations.md): Docker, Kubernetes, saúde e logs.
- [Comparação](data-gateway/Comparison.md): o λORM e o Data Gateway frente aos ORMs e data gateways do mercado.
- [Desempenho](Performance.md), [Downloads](Downloads.md), [Registro de mudanças](data-gateway/CHANGELOG.md).

## Comunidade {#community}

Perguntas, ideias e comentários são bem-vindos no [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions)
e no [Discord](https://discord.com/invite/yXT6XBX2); issues e pull requests em
[github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).
