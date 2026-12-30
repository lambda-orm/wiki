# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Dê aos seus agentes de IA e aos seus serviços acesso aos seus dados, com permissões e sem entregar a eles o banco de dados.**

O Data Gateway é um **serviço que fica entre quem usa os dados e os bancos de dados que os guardam**. Serviços escritos
em qualquer linguagem, agentes de IA e pessoas não se conectam aos bancos de dados: chamam o gateway, por REST,
WebSocket ou [MCP](data-gateway/Mcp.md), e veem **um único domínio** (`Customers`, `Orders`, `Products`) sem saber
qual banco guarda cada entidade, seu dialeto ou suas credenciais. O gateway decide, em um só lugar, quem vê e quem
muda o quê, traduz cada consulta para cada fonte e devolve o resultado.

!!! warning "A cada agente, só os dados de que precisa"
    Um agente de IA deve acessar os dados **por meio de uma [view](schema/Views.md) e um [papel](schema/Roles.md)
    feitos para ele**, limitados ao que a sua tarefa realmente precisa. **Os dados pessoais e sensíveis não devem ficar
    expostos aos agentes**: exclua-os da view, ou mascare-os quando o agente precisar reconhecê-los. Tudo o que um
    agente lê chega também ao provedor do seu modelo.

    **É justamente para isso que o Data Gateway conta com views e papéis**: a view define quais entidades e propriedades
    existem e quais são mascaradas; o papel, quais linhas são lidas e o que pode ser escrito. São definidos uma só vez,
    no esquema, e o gateway os aplica em cada consulta, peça o agente o que pedir.

    Com um exemplo e gráficos: [Views e papéis](data-gateway/ViewsAndRoles.md).

![O Data Gateway entre os agentes de IA e serviços que usam os dados e os bancos de dados e APIs que os guardam](data-gateway/images/position-v4.svg)

No exemplo, dois agentes de IA usam MCP, e um serviço em Java, um em Go, uma aplicação web e um relatório em C# usam as
APIs REST e WebSocket. Nenhum deles tem uma conexão com PostgreSQL, SQL Server, Oracle, MongoDB ou com a API de
entregas: só o gateway tem. Para eles é uma caixa-preta com um domínio dentro.

Por dentro, o gateway roda o [λORM](data-gateway/LambdaOrm.md), seu motor: o λORM converte cada consulta do domínio
nas consultas de cada fonte, junta seus resultados e aplica as views e os roles. Sua linguagem de consultas, seus
esquemas e seus dialetos estão documentados neste wiki: [Consultas](queries/Query-Language.md) e
[Esquema](schema/Schema.md).

Por que pôr um gateway no meio, o que ele traz em segurança, desempenho e operação, e a mesma consulta de cada canal e
sobre três bancos de dados: [Por que um data gateway](data-gateway/Why.md).

## Um agente sobre os seus dados {#ai-agents}

O gateway fala [MCP](data-gateway/Mcp.md): um agente explora o domínio e o consulta com o papel do seu usuário.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"Quais produtos custam mais de 50?"*: o agente lê o domínio do esquema nas ferramentas e chama `orm_execute` com
> `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. Com um papel que só lê, não pode mudar nada.

Um agente nunca faz mais do que o seu papel permite, então **o importante é qual view e qual papel você lhe dá**:

- **Só o que precisa.** A view lista as entidades e propriedades da sua tarefa, e o papel diz quais linhas ele lê e se
  pode escrever. O que a view não inclui não existe para o agente.
- **Sem dados pessoais nem sensíveis.** O que o agente não precisa é excluído (`exclude: true`); o que só precisa
  reconhecer é mascarado: `ana@example.com` é lido como `a**@example.com`. Marque os dados pessoais no domínio com `pii`:
  `pii: mask` na view só mascara o que está marcado.
- **Nunca o papel `default.owner`**, que lê e escreve todo o domínio.

```yaml
infrastructure:
  views:
    - name: support
      pii: mask                                    # mascara o que o domínio marca com pii
      entities:
        - name: Customers
          properties:
            - { name: "*" }
            - { name: taxId, exclude: true }       # não existe para o agente
        - { name: Orders }                         # e nenhuma outra entidade
      roles:
        - name: agent
          entities:
            - { name: Customers, read: true }      # só lê
            - { name: Orders, read: true }
```

Como escolher o que cada agente vê: [Papéis e usuários dos agentes](ai/Roles.md#view-or-role). O que tirar e o que
mascarar: [Segurança com IA](ai/Security.md#mask). Para conectar um, e ver a sua conexão na IDE: [IA](ai/index.md).

## Sobre os produtos que você já usa {#known-products}

O λORM traz os esquemas de **411 produtos conhecidos**, muitos deles open source: Keycloak, Grafana, Odoo, Moodle, Gitea… Com um deles, um
agente ou um serviço consulta os dados de um produto que você já tem instalado, com os papéis que você lhe der e sem
modelar as suas tabelas: [Produtos conhecidos](schema/KnownSchemas.md). Um exemplo completo, passo a passo:
[Um agente sobre o Keycloak](ai/Keycloak.md).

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

- **Você já a conhece.** Se você usa `filter` e `map` sobre um array, sabe consultar o seu negócio
  ([o que é igual e o que muda](queries/Query-Language.md#what-changes)).
- **É um texto: roda de qualquer lugar.** Você a escreve uma vez, e o mesmo texto roda a
  partir das bibliotecas cliente de Node.js, Java, Python, Go, C# e Rust, do [`dgw`](clients/cli/index.md), de HTTP (a
  [API REST](data-gateway/Rest.md), ou o [WebSocket](data-gateway/WebSocket.md)) e do [MCP](data-gateway/Mcp.md) para
  agentes de IA
  ([a mesma consulta, de qualquer lugar](data-gateway/Why.md#the-same-query-from-everywhere)).
- **Escrita com ajuda.** Em TypeScript, o editor completa entidades, propriedades e funções, e o compilador encontra os
  erros. A [IDE](ide/Queries.md) também completa e verifica, e o seu [assistente](ide/QueryWizard.md) escreve a consulta
  a partir de um diagrama.
- **Simples.** Sem SQL em strings e sem joins para escrever: `p.customer.country` segue uma relação, e o join é
  deduzido do esquema. A mesma consulta em Prisma, SQLAlchemy, Entity Framework Core ou Hasura é mais longa
  ([Comparação](data-gateway/Comparison.md)).
- **Rápida.** É compilada uma vez e guardada; o banco de dados faz os filtros, joins, agrupamentos e páginas; uma
  relação é uma consulta por nível, nunca uma por linha; uma leitura grande vai em streaming
  ([Desempenho](Performance.md)).
- **Sobre qualquer banco de dados, ou vários.** O λORM, o motor dentro do gateway, a transforma em SQL, em um pipeline
  de agregação do MongoDB, ou em chamadas a uma API, mesmo quando as entidades de uma consulta estão em **fontes
  diferentes**.

Ela alcança bancos de dados relacionais, data warehouses, documentos, chave-valor, séries temporais, busca de texto e
APIs (REST, gRPC, MCP). Os dialetos: [Bancos de dados](schema/Engines.md#dialects).

**O λORM e o Data Gateway são escritos em Rust**: um binário na imagem Docker
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), com o λORM dentro.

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

## É para você? {#is-it-for-you}

**Sim, quando** várias aplicações, em várias linguagens, ou agentes de IA compartilham dados que estão em um ou vários
bancos de dados, e você quer um modelo, uma linguagem de consultas e um conjunto de permissões para todos.

**Provavelmente não, quando:**

- A sua aplicação está em uma linguagem, fala com um banco de dados, e você quer o ORM do seu ecossistema, as suas
  migrações e a sua comunidade: um ORM.
- Você quer uma API GraphQL com subscriptions, ou uma plataforma gerenciada com auth e storage: Hasura ou Supabase.
- Os seus dados são um PostgreSQL e a sua segurança já são os seus papéis e a sua row level security: PostgREST.
- Você está no Azure com SQL Server ou Cosmos DB: Data API builder.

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
| entender por quê, e o que ele traz | [Por que um data gateway](data-gateway/Why.md), [Recursos](Features.md) |
| subir um gateway sobre um banco de dados, passo a passo | [Primeiros passos](data-gateway/GettingStarted.md) |
| explorar e administrar os esquemas pelo navegador ou pelo desktop | [IDE](ide/index.md) |
| usar o gateway do meu código ou de um terminal | [Clientes](clients/index.md) |
| aprender a linguagem de consultas | [Consultas](queries/Query-Language.md) |
| definir o domínio, as fontes e os stages | [Esquema](schema/Schema.md) |
| ver exemplos completos, para cada cliente | [Uso](usage/Usage.md) e os [laboratórios](labs/index.md) |
| configurar, proteger e implantar o gateway | [Configuração](data-gateway/Configuration.md), [Segurança](data-gateway/Security.md), [Operação](data-gateway/Operations.md) |
| saber o que está testado, e como pedir ajuda | [Testes, versões e suporte](data-gateway/Support.md) |

## Comunidade {#community}

Perguntas, ideias e comentários são bem-vindos no [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions).
Problemas e pedidos vão nas
[issues](https://github.com/lambda-orm/data-gateway/issues): [Testes, versões e suporte](data-gateway/Support.md).

## Licença {#license}

O Data Gateway, o seu IDE e o λORM são source-available sob a [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): podem ser usados,
modificados e redistribuídos gratuitamente, também em produtos comerciais e em produção, mas não oferecidos a terceiros
como serviço gerenciado (hosted ou managed). Para oferecê-los como serviço gerenciado, escreva ao autor no
[GitHub Discussions](https://github.com/lambda-orm/wiki/discussions). O `dgw` tem a mesma licença; os clientes, a Apache License 2.0. O que a licença permite: [Licença](usage/License.md).
