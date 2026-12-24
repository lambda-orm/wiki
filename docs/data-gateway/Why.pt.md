# Por que um data gateway {#why}

Esta página explica o que uma organização ganha ao pôr o Data Gateway entre quem usa os dados e os bancos de dados: um
domínio, segurança, desempenho e um só lugar para operar. Termina com a mesma consulta de cada canal, e sobre três
bancos de dados.

## Um domínio para toda a organização {#domain}

- **Um modelo sobre muitos bancos de dados.** As entidades de PostgreSQL, SQL Server, Oracle, MongoDB… e de APIs REST
  ou gRPC são vistas como um só domínio, com suas relações, enums e regras. Uma consulta traz um pedido com seu cliente
  e o produto de cada linha mesmo quando cada um está em uma engine diferente: o λORM a divide por fonte e junta os
  resultados ([Uma consulta, três bancos de dados](#one-query-three-databases)).
- **Os nomes do domínio, não os das tabelas.** Renomear uma coluna, mover uma entidade para outro banco ou dividir uma
  tabela muda os mappings e os [stages](../schema/SchemaExample-MultiplesStages.md) do esquema, não o código de cada
  consumidor. O mesmo domínio roda em um SQLite no desenvolvimento e sobre três engines na produção.
- **Uma linguagem de consultas, a partir de qualquer linguagem.** A mesma consulta a partir dos
  [clientes](../clients/index.md) de Node.js, Java, C#, Python, Go e Rust, do [`dgw`](../clients/cli/index.md), de HTTP e
  de MCP ([Uma linguagem de consultas](../index.md#query-language)).
- **Agentes de IA sem backend.** Um agente descobre as entidades, suas relações e a linguagem de consultas por
  [MCP](Mcp.md), e consulta os dados com o role do seu usuário, nunca mais.

## Segurança {#security}

- **Uma view do domínio para cada role.** Cada usuário tem, em cada esquema, um
  [role](Security.md#roles) de uma [view](../schema/Views.md): o serviço de pedidos lê e escreve `Orders`,
  o agente de suporte vê `Customers` com os dados pessoais mascarados, os relatórios leem e nunca escrevem. O que não
  está na sua view não existe para esse usuário: nem nas suas consultas, nem nos metadados, nem no que um agente de IA
  descobre por MCP.
- **Permissões sobre entidades, propriedades e linhas.** Um [role](../schema/Roles.md) diz quais entidades lê e quais
  escreve, quais propriedades vê e quais pode mudar, e filtra as linhas pelo
  [contexto](Security.md#context) de quem pergunta (seu tenant, seu país, seu id): um filtro que nenhuma
  aplicação pode esquecer.
- **Máscaras e criptografia.** Uma view lê uma propriedade através de uma máscara (`maskEmail`, `maskLeft`…), ou
  mascara, faz hash ou exclui todos os [dados pessoais](../schema/Views.md#personal-data-pii) de uma vez; o valor
  mascarado é também o que se filtra e ordena, então um filtro não pode revelá-lo. Uma propriedade pode ser guardada
  [criptografada](../schema/SchemaDefinition-Expressions.md), com uma chave que só o gateway conhece, e ser lida
  descriptografada só nas views que a descriptografam.
- **As credenciais das fontes nunca saem do gateway.** Os serviços e os agentes têm uma chave ou um token do gateway,
  ou do seu provedor de identidade ([JWT / OIDC](Security.md#jwt)), nunca o usuário e a senha de um banco
  de dados. Uma chave é revogada no gateway, e nenhum consumidor pode abrir uma conexão com um banco nem executar SQL
  nele.
- **Nada de SQL de fora.** O gateway só aceita consultas do λORM: cada uma é verificada contra o role antes de rodar,
  e seus valores viajam como parâmetros, nunca dentro da sentença.
- **Limites por role.** Cada role tem seu `maxRows`, assim nenhum consumidor lê uma tabela inteira por engano
  ([Segurança](Security.md)).

## Desempenho {#performance}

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
  atrás de um balanceador dão mais capacidade ([Operação](Operations.md)).

O que foi medido, como medir você mesmo e como ajustar: [Desempenho](../Performance.md).

## Um só lugar para operar {#operations}

- **Vários esquemas por instância**, cada um na sua própria rota (`/crm`, `/iot/v2`), com suas próprias variáveis e
  conexões: duas versões de um domínio podem ser servidas lado a lado.
- **Administração sem reiniciar.** Os esquemas são editados a partir do [IDE](../ide/index.md) ou do `dgw` (como YAML ou
  elemento por elemento), e os comandos do λORM (`push`, `pull`, `import`, `migrate`…) rodam depois de uma prévia do
  que vão fazer.
- **Observabilidade em um só componente.** As sondas de saúde para Kubernetes, as métricas, os logs e o trace de cada
  consulta saem de um só lugar ([Operação](Operations.md)).
- **Mudanças dos dados para todos.** Um consumidor se inscreve nas escritas de uma entidade ou no resultado de uma
  consulta ([Mudanças dos dados](Changes.md)).

Veja os [recursos](../Features.md) para uma lista completa.

![Data Gateway](images/architecture.svg)

## A mesma consulta, de qualquer lugar {#the-same-query-from-everywhere}

A expressão `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` é a mesma em todos os canais.

### Um cliente do gateway {#a-client-of-the-gateway}

Uma API sobre REST, WebSocket e MCP, o transporte escolhido pelo esquema da URL, em [Node.js](../clients/node/index.md),
[Java](../clients/java/index.md), [C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) e
[Rust](../clients/rust/index.md). Em Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### A linha de comando {#the-command-line}

O [`dgw`](../clients/cli/index.md), para terminais, scripts e pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, de qualquer linguagem {#rest-from-any-language}

Veja [API REST](Rest.md); o documento OpenAPI está em `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### Agentes de IA {#ai-agents}

O gateway fala [MCP](Mcp.md): um agente explora o domínio e o consulta com o papel do seu usuário.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"Quais produtos custam mais de 50?"*: o agente lê o domínio do esquema nas ferramentas e chama `orm_execute` com
> `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. Com um papel que só lê, não pode mudar nada.

### A IDE {#the-ide}

A [IDE](../ide/index.md), no navegador ou como [aplicativo de desktop](../ide/Download.md): conectar-se a gateways, percorrer
os esquemas, ler cada entidade como um formulário, escrever consultas com autocompletar, desenhar diagramas e
administrar os esquemas.

![A IDE do Data Gateway](../ide/images/ide-query.png)

## Uma consulta, três bancos de dados {#one-query-three-databases}

Outro exemplo, com uma divisão diferente da do diagrama da [Visão geral](../index.md). Um stage que guarda o catálogo no MySQL, os clientes no PostgreSQL e os pedidos no MongoDB:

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

e seu plano, no [IDE](../ide/Plan.md), mostra o que o λORM vai executar, sem executar: cada nível da consulta no
**domínio**, a tabela ou coleção do seu **mapping**, a sentença no **dialeto** da sua fonte (um pipeline de agregação
do MongoDB, o SQL do PostgreSQL ou do MySQL) e a **fonte** onde roda:

![O plano da consulta: domínio, mapping, dialeto e fonte de cada nível](images/plan-three-databases.svg)

**Uma consulta por relação, nunca uma por linha:** cada nível lê as chaves do nível de cima com um `IN`. O resultado é
uma única árvore JSON, como se tudo estivesse em um só banco de dados. Veja [include](../queries/Include.md) e o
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

- Os mesmos papéis em todos os transportes: o que cada um lê e escreve é o [papel do λORM](../schema/Roles.md) da sua
  view, que também pode filtrar linhas e mascarar propriedades; o gateway acrescenta as ações (`script`,
  `transaction`, `stage.import`, `ddl`…).
- Cada porta sai da configuração (ou de uma variável): um transporte sem porta não é exposto.
- Sondas de saúde para Kubernetes, e o contexto de um trace W3C continuado em cada requisição
  ([Operação](Operations.md)); o [trace de uma execução](Rest.md#trace) mostra o que o λORM
  fez para uma consulta, span por span.
