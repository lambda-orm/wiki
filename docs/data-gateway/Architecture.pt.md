# Arquitetura

O Data Gateway é **um processo escrito em Rust** que serve vários esquemas. Cada esquema tem seu próprio λORM; o
gateway coloca em volta deles os transportes, a segurança e a administração.

![Por dentro do Data Gateway: as camadas do gateway (portas e adaptadores), um λORM por esquema e seus componentes](images/internals.svg)

## Por dentro: Rust, portas e adaptadores {#inside}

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

## O hexágono: o Data Gateway e o λORM {#hexagon}

O gateway com um esquema do λORM é um hexágono: o domínio no centro, a aplicação em volta dele e a infraestrutura por
fora. Tudo o que toca o exterior está na borda, e as dependências apontam para dentro: o domínio não sabe quem pergunta nem onde estão os
dados.

![O Data Gateway como um hexágono: o domínio no centro, a aplicação em volta dele e, por fora, a infraestrutura: de entrada, os transportes, as views e os papéis; de saída, os stages, os mapeamentos e as fontes](images/position-hexagonal.svg)

- **Domínio.** As [entidades](../schema/SchemaDefinition-Domain.md#domain), suas relações, enums e regras. Uma consulta só
  nomeia o que está aqui: `Orders`, `p.customer`, nunca uma tabela nem um banco de dados.
- **Aplicação.** O que se constrói sobre o domínio, em [projetos](../schema/SchemaDefinition-Application.md): consultas
  com nome, scripts, listeners, tarefas e funções. Só usa os nomes do domínio.
- **Infraestrutura, de entrada.** Os transportes são as portas do gateway. Atrás deles, toda requisição cruza dois filtros
  do esquema: sua [view](../schema/Views.md) diz o que existe, e seu [papel](../schema/Roles.md) o que pode fazer com isso
  e sobre quais linhas.
- **Infraestrutura, de saída.** O caminho de cada entidade até seus dados: o
  [stage](../schema/SchemaDefinition-Infrastructure.md#stage) escolhe sua fonte, o [mapeamento](../schema/SchemaDefinition-Infrastructure.md#mapping)
  dá sua tabela e suas colunas, e a [fonte](../schema/SchemaDefinition-Infrastructure.md#source) é a porta para um banco de dados ou uma
  API, com seu dialeto e sua conexão.

Os transportes são do gateway (`data-gateway.config.yaml`); o resto, do esquema (`lambdaORM.yaml`). Nesse arquivo as
views, os papéis, os stages, os mapeamentos e as fontes estão todos em `infrastructure`: *entrada* e *saída* são o sentido
em que uma requisição os percorre. Assim, cada mudança fica no seu lugar:

| O que muda | O que se edita |
| --- | --- |
| Uma tabela ou uma coluna é renomeada | o mapeamento |
| Uma entidade passa para outro banco de dados | a fonte e a regra do stage |
| Alguém deve ver menos, ou outras linhas | a view ou o papel |
| Os clientes usam outro protocolo | os transportes do gateway |

Em nenhum deles muda o domínio, e as consultas continuam iguais. A exceção é uma view ou um papel que oculta uma entidade
ou uma propriedade: uma consulta que a nomeia falha.

## Uma consulta, do cliente às fontes {#query}

O percurso de uma consulta pelo hexágono. Um usuário com o papel `sales.clerk` pede os pedidos com seu cliente, em um
stage que guarda os pedidos no SQL Server e os clientes no PostgreSQL:

```typescript
Orders.include(p => p.customer)
```

![Sequência de uma consulta: o cliente, o transporte, o gateway, o λORM e as duas fontes, em nove passos](images/query-sequence.svg)

1. O cliente envia a consulta e seus valores com sua credencial. Por WebSocket ou MCP o percurso é o mesmo.
2. O transporte encontra o esquema da rota e autentica o usuário, cujo papel ali é `sales.clerk`.
3. O gateway aplica o que ele acrescenta a esse papel: os [stages, as ações e `maxRows`](Security.md#roles).
4. O λORM compila a consulta **só na primeira vez**: analisa e tipa a lambda, confere-a com o domínio do papel, encontra a
   fonte e a tabela de cada entidade, e escreve a sentença de cada dialeto. Guarda o resultado
   [em um cache](../Performance.md#compiled-once).
5. Vincula os valores, e o contexto dos filtros do papel, como parâmetros: nunca dentro da sentença.
6. Lê os pedidos da sua fonte.
7. Com as chaves desses pedidos lê seus clientes da outra:
   [uma sentença por relação](../Performance.md#one-query-per-relation), nunca uma por linha.
8. Coloca cada cliente no seu pedido, em memória.
9. A resposta volta pelo mesmo transporte: uma árvore JSON, ou NDJSON em streaming.

**Uma escrita** (`insert`, `update`, `delete`…) faz o mesmo percurso, com estas diferenças:

- O papel precisa de `write` sobre a entidade, e seu [`writeExp`](../schema/Roles.md) diz quais linhas pode escrever.
- Os [listeners](../schema/SchemaExample-Listener.md) da escrita são executados, por padrão, na sua transação: se um
  falha, nada é escrito.
- Várias escritas vão juntas em uma [transação](../usage/Transaction.md) ou em um [script](../usage/Script.md). Com vários
  bancos de dados o commit é feito fonte por fonte: não há commit em duas fases.

Se o esquema tem [listeners](../schema/SchemaDefinition-Application.md#listeners) para a entidade, eles são executados
antes e depois da sentença. Para ver os passos de uma consulta sua, peça seu [plano](../queries/Metadata.md), que não a
executa, ou o [trace](Rest.md#trace) da sua execução.

## Os componentes {#components}

| Componente | O que faz |
| --- | --- |
| `data-gateway` | o gateway: os transportes (REST, WebSocket, MCP, management), a segurança, a administração, os esquemas que serve |
| `lambdaorm` | o motor: a linguagem de consultas, os planos, os dialetos, a execução e as conexões a cada fonte |
| `lambdaorm-base` | o esquema (domínio, mapeamento, fontes, stages, views) e os tipos de consultas e sentenças |
| `expr3` | as expressões: analisar, tipar e avaliar as lambdas |
| `typ3s` | os tipos dos dados: inferi-los, descrevê-los e validá-los |
| `h3lp` | valores dinâmicos e utilitários que os outros compartilham |

## Dois arquivos de configuração {#configuration}

O que o gateway serve é dito por dois tipos de arquivos YAML: **um por esquema** (`lambdaORM.yaml`, o que são os
dados e onde vivem) e **um do gateway** (`data-gateway.config.yaml`, como os esquemas são expostos e quem os usa). O
esquema não conhece o gateway: o mesmo `lambdaORM.yaml` serve em qualquer gateway.

### O esquema: `lambdaORM.yaml` {#schema-file}

Cada esquema é um workspace (uma pasta) com seu `lambdaORM.yaml`, organizado como o código: **domain**,
**application** e **infrastructure**.

| Seção | O que diz | Mais |
| --- | --- | --- |
| `domain` | o modelo do negócio: entidades, suas propriedades, relações, chaves, índices e restrições; enums; entidades abstratas | [Domain](../schema/SchemaDefinition-Domain.md#domain) |
| `application` | os projetos da aplicação: consultas com nome, scripts, listeners, tarefas e funções | [Application](../schema/SchemaDefinition-Application.md) |
| `infrastructure` | onde e como os dados são guardados: mapeamentos, fontes (com seu dialeto e conexão), stages, views e seus papéis, migrações, outbox | [Infrastructure](../schema/SchemaDefinition-Infrastructure.md#infrastructure) |

O domínio nunca nomeia um banco de dados: uma consulta fala de `Orders`, e a infraestrutura diz que, neste stage,
`Orders` é uma tabela do PostgreSQL e `Customers` uma coleção do MongoDB.

### O gateway: `data-gateway.config.yaml` {#gateway-file}

Um arquivo para todo o gateway: quais esquemas serve e em qual rota, por quais transportes, com quais usuários e
papéis, e seus limites.

| Seção | O que diz |
| --- | --- |
| `orm` | os workspaces e os esquemas servidos: `path` (sua rota), `workspace`, `env` (suas variáveis), os transportes e limites de cada um |
| `transports` | as portas: `http`, `webSocket`, `mcpHttp` e `management` (cada um escuta só se tiver porta) |
| `authentication` | como uma requisição prova quem é: API key, Bearer, Basic, JWT |
| `authorization` | os usuários, suas chaves ou senhas e seus papéis em cada esquema (papéis das views do λORM) |
| `scripts`, `transactions`, `mcp`, `server` | os limites dos scripts, das transações interativas, do MCP e das requisições |
| `admin`, `state` | a administração (sessões, o que pode escrever) e onde o gateway guarda seu estado |

O detalhe e cada chave: [Configuração](Configuration.md) e [Segurança](Security.md).

## Conceitos {#concepts}

| Conceito | O que é |
| --- | --- |
| **Esquema** | um workspace do λORM (uma pasta com `lambdaORM.yaml`): domínio, fontes, mappings, stages, views; servido em uma rota |
| **Rota** | onde se chega a um esquema: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; um esquema único pode ficar na raiz |
| **Transporte** | uma entrada, na sua própria porta: `http`, `mcpHttp`, `webSocket`, e `management` (a administração, para a IDE e o `dgw`) |
| **Usuário** | um nome com seus **papéis** e suas chaves ou senha (ou os claims de um token); o cliente envia a sua credencial em cada requisição |
| **Papel** | em um esquema, um papel de uma view do λORM (`shop.reader`): o que lê e o que escreve; o gateway acrescenta as suas ações (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | um cenário do λORM de um esquema (quais fontes guardam quais entidades); escolhido com `options.stage` |

## Uma requisição, passo a passo {#a-request-step-by-step}

1. Um cliente envia `POST /iot/v1/execute` com `X-Api-Key: …` e `{ "query": "Orders.filter(…)", "data": {…} }`.
2. O transporte `http` encontra o usuário (`agent`, cujo papel em `iot/v1` é `iot.reader`) e o esquema `iot/v1`.
3. A consulta só seleciona `Orders`, que o seu papel lê.
4. O λORM a traduz para cada fonte do stage, a executa e junta os resultados.
5. A resposta volta como JSON (ou NDJSON, em streaming). Se tivesse escrito dados, o seu papel teria de escrever
   `Orders`.

O que não faz: não aceita SQL, só consultas do λORM, traduzidas para cada fonte; e não substitui o seu provedor de
identidade: um usuário é uma chave ou uma senha da sua configuração, ou um token do seu provedor
([JWT / OIDC](Security.md#jwt)).
