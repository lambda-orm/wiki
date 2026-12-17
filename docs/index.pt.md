# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Um único ponto de acesso aos dados da organização, para cada serviço e cada agente de IA.**

O Data Gateway é um **serviço que fica entre quem usa os dados e os bancos de dados que os guardam**. Serviços escritos
em qualquer linguagem, agentes de IA e pessoas não se conectam aos bancos de dados: chamam o gateway, por REST,
WebSocket ou [MCP](data-gateway/Mcp.md), e veem **um único domínio** (`Customers`, `Orders`, `Products`) sem saber
qual banco guarda cada entidade, seu dialeto ou suas credenciais. O gateway decide, em um só lugar, quem vê e quem
muda o quê, traduz cada consulta para cada fonte e devolve o resultado.

![O Data Gateway entre os serviços e agentes de IA que usam os dados e os bancos de dados e APIs que os guardam](data-gateway/images/position.svg)

No exemplo, um serviço em Java, um em Go, uma aplicação web e um relatório em C# usam as APIs REST e WebSocket, e dois
agentes de IA usam MCP. Nenhum deles tem uma conexão com PostgreSQL, SQL Server, Oracle, MongoDB ou com a API de
entregas: só o gateway tem. Para eles é uma caixa-preta com um domínio dentro.

Por dentro, o gateway roda o [λORM](data-gateway/LambdaOrm.md), seu motor: o λORM converte cada consulta do domínio
nas consultas de cada fonte, junta seus resultados e aplica as views e os roles. Sua linguagem de consultas, seus
esquemas e seus dialetos estão documentados neste wiki: [Consultas](queries/Query-Language.md) e
[Esquema](schema/Schema.md).

## Por que um data gateway {#why-the-data-gateway}

### Um domínio para toda a organização {#domain}

- **Um modelo sobre muitos bancos de dados.** As entidades de PostgreSQL, SQL Server, Oracle, MongoDB… e de APIs REST
  ou gRPC são vistas como um só domínio, com suas relações, enums e regras. Uma consulta traz um pedido com seu cliente
  e o produto de cada linha mesmo quando cada um está em uma engine diferente: o λORM a divide por fonte e junta os
  resultados ([Uma consulta, três bancos de dados](#one-query-three-databases)).
- **Os nomes do domínio, não os das tabelas.** Renomear uma coluna, mover uma entidade para outro banco ou dividir uma
  tabela muda os mappings e os [stages](schema/SchemaExample-MultiplesStages.md) do esquema, não o código de cada
  consumidor. O mesmo domínio roda em um SQLite no desenvolvimento e sobre três engines na produção.
- **Uma linguagem de consultas, a partir de qualquer linguagem.** A mesma consulta a partir dos
  [clientes](clients/index.md) de Node.js, Java, C#, Python, Go e Rust, do [`dgw`](clients/cli/index.md), de HTTP e
  de MCP ([Uma linguagem de consultas](#query-language)).
- **Agentes de IA sem backend.** Um agente descobre as entidades, suas relações e a linguagem de consultas por
  [MCP](data-gateway/Mcp.md), e consulta os dados com o role do seu usuário, nunca mais.

### Segurança {#security}

- **Uma visão do domínio para cada role.** Cada usuário tem, em cada esquema, um
  [role](data-gateway/Security.md#roles) de uma [view](schema/Views.md): o serviço de pedidos lê e escreve `Orders`,
  o agente de suporte vê `Customers` com os dados pessoais mascarados, os relatórios leem e nunca escrevem. O que não
  está na sua view não existe para esse usuário: nem nas suas consultas, nem nos metadados, nem no que um agente de IA
  descobre por MCP.
- **Permissões sobre entidades, propriedades e linhas.** Um [role](schema/Roles.md) diz quais entidades lê e quais
  escreve, quais propriedades vê e quais pode mudar, e filtra as linhas pelo
  [contexto](data-gateway/Security.md#context) de quem pergunta (seu tenant, seu país, seu id): um filtro que nenhuma
  aplicação pode esquecer.
- **Máscaras e criptografia.** Uma view lê uma propriedade através de uma máscara (`maskEmail`, `maskLeft`…), ou
  mascara, faz hash ou exclui todos os [dados pessoais](schema/Views.md#personal-data-pii) de uma vez; o valor
  mascarado é também o que se filtra e ordena, então um filtro não pode revelá-lo. Uma propriedade pode ser guardada
  [criptografada](schema/SchemaDefinition-Expressions.md), com uma chave que só o gateway conhece, e ser lida
  descriptografada só nas views que a descriptografam.
- **As credenciais das fontes nunca saem do gateway.** Os serviços e os agentes têm uma chave ou um token do gateway,
  ou do seu provedor de identidade ([JWT / OIDC](data-gateway/Security.md#jwt)), nunca o usuário e a senha de um banco
  de dados. Uma chave é revogada no gateway, e nenhum consumidor pode abrir uma conexão com um banco nem executar SQL
  nele.
- **Nada de SQL de fora.** O gateway só aceita consultas do λORM: cada uma é verificada contra o role antes de rodar,
  e seus valores viajam como parâmetros, nunca dentro da sentença.
- **Limites por role.** Cada role tem seu `maxRows`, assim nenhum consumidor lê uma tabela inteira por engano
  ([Segurança](data-gateway/Security.md)).

### Desempenho {#performance}

Um gateway acrescenta um salto de rede: entre um serviço e seu banco de dados há uma chamada HTTP a mais. Esse salto é
pequeno e fixo, enquanto o que o gateway economiza cresce com os dados:

- **O menor número de consultas, em paralelo.** Uma consulta com suas relações é uma sentença por nível, nunca uma
  por linha (sem "N+1"): uma página de 10 000 pedidos com seu cliente e suas linhas são três sentenças, não 20 001. As
  leituras de um nível, e as de fontes diferentes, rodam ao mesmo tempo.
- **Resultados à medida que são lidos.** Uma leitura grande vai em streaming (NDJSON por REST, `query.stream` por
  WebSocket, os streams de cada cliente): o gateway envia as linhas em lotes à medida que as lê, e o consumidor
  trabalha com as primeiras enquanto as demais chegam. No PostgreSQL lê com um cursor do banco, com a memória de um
  lote.
- **O gateway monta o JSON.** Juntar as linhas de cada nível, colocá-las debaixo dos seus pais (um pedido, suas
  linhas, o produto de cada linha, seu cliente) e escrever o JSON é feito pelo gateway, direto das linhas para os
  bytes da resposta. Cada serviço recebe o documento de que precisa, pronto para usar, em vez de montá-lo no seu
  próprio processo.
- **Em Rust.** O gateway e o λORM são um binário em Rust, sobre um runtime assíncrono em todos os núcleos e sem
  coletor de lixo: uma leitura grande ocupa uma thread enquanto as consultas pequenas de outros seguem em outras. Uma
  consulta é compilada uma vez e guardada; as execuções seguintes só ligam seus valores.
- **Um pool em vez de um por serviço.** Dez serviços com pools de 10 são 100 conexões com o banco; o gateway tem seu
  pool, dimensionado uma vez.
- **Escala horizontalmente.** REST, WebSocket e MCP sem estado não precisam de afinidade de sessão: mais réplicas
  atrás de um balanceador dão mais capacidade ([Operação](data-gateway/Operations.md)).

O que foi medido, como medir você mesmo e como ajustar: [Desempenho](Performance.md).

### Um só lugar para operar {#operations}

- **Vários esquemas por instância**, cada um na sua própria rota (`/crm`, `/iot/v2`), com suas próprias variáveis e
  conexões: duas versões de um domínio podem ser servidas lado a lado.
- **Administração sem reiniciar.** Os esquemas são editados a partir do [IDE](ide/index.md) ou do `dgw` (como YAML ou
  elemento por elemento), e os comandos do λORM (`push`, `pull`, `import`, `migrate`…) rodam depois de uma prévia do
  que vão fazer.
- **Observabilidade em um só componente.** As sondas de saúde para Kubernetes, as métricas, os logs e o trace de cada
  consulta saem de um só lugar ([Operação](data-gateway/Operations.md)).
- **Mudanças dos dados para todos.** Um consumidor se inscreve nas escritas de uma entidade ou no resultado de uma
  consulta ([Mudanças dos dados](data-gateway/Changes.md)).

Veja os [recursos](Features.md) para uma lista completa.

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

## Arquitetura {#architecture}

O gateway lê **um arquivo de configuração** (`data-gateway.config.yaml`) que diz onde estão os esquemas, como são
expostos e quem pode usá-los; cada esquema fica no seu workspace do λORM (uma pasta com o seu `lambdaORM.yaml`). Cada
transporte escuta só quando tem uma porta. Uma requisição entra por um transporte, é autenticada, chega ao esquema da
sua rota e é conferida contra o papel do seu usuário ali; depois o λORM traduz a consulta para cada fonte do stage, a
executa e junta os resultados.

Por dentro do gateway, seus dois arquivos de configuração e seus componentes: [Arquitetura](data-gateway/Architecture.md).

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
  ([Operação](data-gateway/Operations.md)); o [trace de uma execução](data-gateway/Rest.md#trace) mostra o que o λORM
  fez para uma consulta, span por span.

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

## Licença {#license}

O Data Gateway, o seu IDE e o λORM são source-available sob a [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): podem ser usados,
modificados e redistribuídos gratuitamente, também em produtos comerciais e em produção, mas não oferecidos a terceiros
como serviço gerenciado (hosted ou managed). Para oferecê-los como serviço gerenciado, contacte o autor
(flaviolrita@proton.me). Os clientes e o `dgw` estão sob a licença MIT. O que a licença permite: [Licença](usage/License.md).
