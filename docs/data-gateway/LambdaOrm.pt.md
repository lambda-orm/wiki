# λORM {#orm}

O λORM é o motor dentro do Data Gateway. Ele lê o esquema de cada workspace (`lambdaORM.yaml`), transforma cada
consulta na linguagem de cada fonte (SQL, um pipeline do MongoDB, chamadas a uma API), a executa e junta os resultados.
É escrito em Rust e vem no gateway: a imagem [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway)
tem um binário, `data-gateway`, com o λORM dentro. Não há mais nada para instalar.

```text
  uma consulta (texto)      o esquema (lambdaORM.yaml)               as fontes do stage
  Orders.filter(…)   ──►   parsear · validar contra o domínio  ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · aplicar o papel da view               uma sentença por fonte e nível
                           · plano por fonte · cache               │
                                                                   ▼
                     ◄──  uma árvore JSON (ou NDJSON, em streaming) ◄── juntar os resultados
```

## A linguagem de consultas {#query-language}

Uma consulta é uma **expressão lambda** sobre as entidades do domínio, o código que você escreveria sobre um array de
objetos: `filter`, `map`, `sort`, `page`, `include`, `groupBy`, e as escritas `insert`, `update`, `delete`,
`bulkInsert`, `upsert`. As relações são seguidas pelo nome (`p.customer.name`): o join é deduzido do esquema. Os valores
viajam como variáveis, sempre como parâmetros da sentença.

```typescript
Products
  .filter(p => p.price > minPrice && p.category.name == category)
  .map(p => ({ name: p.name, price: p.price }))
  .sort(p => desc(p.price))
  .page(1, 10)
```

A mesma consulta é o texto de `POST /execute`, de `dgw execute`, de `orm_execute` no MCP, de `execute` em cada cliente,
e a consulta que a IDE completa enquanto você digita. Toda a linguagem está em [Consultas](../queries/Query-Language.md):
[select](../queries/Select.md), [join](../queries/Join.md), [agrupamento](../queries/Grouping.md),
[include](../queries/Include.md), [insert](../queries/Insert.md), [update](../queries/Update.md),
[delete](../queries/Delete.md), [entre fontes](../queries/CrossSource.md) e os
[operadores e funções](../queries/operatorsAndFunctions/OperatorsAndFunctions.md).

Sem executar uma consulta, o λORM responde o que faria: `plan` (a sentença de cada fonte), `model` (a forma do seu
resultado), `parameters`, `constraints` e `metadata` ([Metadados](../queries/Metadata.md)). No gateway são métodos da
[API REST](Rest.md), do [WebSocket](WebSocket.md) e ferramentas do [MCP](Mcp.md).

## O esquema {#schema}

Um esquema é um arquivo YAML (ou JSON), `lambdaORM.yaml`, na pasta do seu workspace. Ele separa **o que** são os dados
de **onde** eles são guardados:

| Seção | O que diz | Veja |
| --- | --- | --- |
| `domain` | as entidades, suas propriedades, chaves, índices, relações, restrições e valores padrão; os enums; as entidades abstratas e `extends` | [Definição](../schema/SchemaDefinition.md), [compostas](../schema/SchemaDefinition-Composite.md) |
| `infrastructure.mappings` | como cada entidade e propriedade se chama em um banco de dados (`Products` → `Products`, `price` → `UnitPrice`) | [Definição](../schema/SchemaDefinition.md) |
| `infrastructure.sources` | cada banco de dados ou API: seu dialeto, seu mapping e sua conexão (em geral uma variável, `${NORTHWIND_DB}`) | [Engines](../schema/Engines.md), [variáveis](../schema/SchemaDefinition-EnvironmentVariables.md) |
| `infrastructure.stages` | quais fontes guardam quais entidades: um stage para desenvolvimento, outro para produção, um lado de escrita e um de leitura | [vários stages](../schema/SchemaExample-MultiplesStages.md), [várias fontes](../schema/SchemaExample-StageMultiplesSources.md) |
| `infrastructure.views` | o que cada um vê: entidades, propriedades, máscaras, e os **papéis** de cada view (o que cada um lê e escreve, quais linhas) | [Views](../schema/Views.md), [Papéis](../schema/Roles.md), [Contexto](../schema/Context.md) |
| `application` | projetos com consultas nomeadas, scripts, listeners, tarefas e funções | [Aplicação](../schema/SchemaDefinition-Application.md), [listeners](../schema/SchemaExample-Listener.md) |

O gateway usa os papéis das views como são: um usuário do gateway tem, em cada esquema, um papel de uma view do λORM, e
o gateway só acrescenta as ações que o λORM não conhece (`script`, `transaction`, `stage.import`, `ddl`…). Veja
[Segurança](Security.md#roles).

O esquema é editado na IDE ([Administração](../ide/Administration.md)), com `dgw schema …`, ou como arquivo no seu
workspace. Tudo sobre ele está em [Esquema](../schema/Schema.md).

## Os dialetos {#dialects}

Cada fonte de um esquema tem um `dialect`. O λORM do gateway, com seus próprios drivers em Rust, executa estes:

| Dialeto | Fonte | Transações | Bloqueios | Joins no banco | Sequências |
| --- | --- | --- | --- | --- | --- |
| `PostgreSQL` | PostgreSQL | sim | sim | sim | sim |
| `MySQL` | MySQL | sim | sim | sim | não |
| `MariaDB` | MariaDB | sim | sim | sim | sim |
| `SqlServer` | SQL Server | sim | sim | sim | sim |
| `Oracle` | Oracle (a imagem traz o seu cliente) | sim | sim | sim | sim |
| `SQLjs` | SQLite, um arquivo no workspace | sim | não | sim | não |
| `MongoDB` | MongoDB | não | não | não | não |
| `Http` | uma API REST ([fonte API REST](../schema/HttpSource.md)) | não | não | não | não |
| `Grpc` | uma API gRPC ([fonte API gRPC](../schema/GrpcSource.md)) | não | não | não | não |

A tabela é o que `GET /sources` responde para cada fonte (`capabilities`), para que um cliente verifique uma operação
antes de enviá-la: um bloqueio pessimista no MongoDB falha com uma mensagem clara em vez do erro da fonte. Os detalhes
de cada engine (tipos, strings vazias, `upsert`, chaves) estão em [Engines](../schema/Engines.md).

Uma consulta pode envolver várias fontes, mesmo de dialetos diferentes: o λORM a divide por fonte e junta os
resultados ([entre fontes](../queries/CrossSource.md)).

## O que o λORM faz no gateway {#in-the-gateway}

| O quê | Como se chega |
| --- | --- |
| consultas e escritas | `POST /execute` (JSON, ou NDJSON em streaming), `query.execute` por WebSocket, `orm_execute` no MCP, `execute` nos clientes, `dgw execute` |
| as consultas nomeadas dos projetos | `POST /queries/{name}`, `dgw query`, os repositórios dos clientes |
| scripts: várias consultas em uma transação | `POST /script` com `scripts.enabled` ([Script](../usage/Script.md)) |
| transações interativas | `POST /transactions` com `transactions.enabled` ([Transação](../usage/Transaction.md)) |
| procedimentos e funções que o esquema declara | `POST /call/{name}` |
| o stage: exportar e importar os seus dados | `/stages/{stage}/export`, `/stages/{stage}/import`, `dgw stage …` |
| os comandos: `push`, `pull`, `fetch`, `drop`, `introspect`, `incorporate`, `migrate`, `seed`, `test` | a IDE ([Administração](../ide/Administration.md)) e o `dgw`, cada um com uma prévia ([Sincronização](../schema/SchemaSynchronization.md)) |
| o código de um domínio para um cliente: Node, Java, Kotlin, C#, Python, Go, Rust | `dgw build -l <linguagem>`, a IDE ([Consultas tipadas](../usage/TypedQueries.md)) |

## Consultas e Esquema, nesta wiki {#queries-and-schema}

As seções [Consultas](../queries/Query-Language.md) e [Esquema](../schema/Schema.md) descrevem a linguagem e o esquema
do λORM, os mesmos através do gateway. Alguns dos seus exemplos vêm da época da biblioteca de Node e chamam
`orm.execute(query, data)`: através do gateway, isso é `execute` de um [cliente](../clients/index.md), `POST /execute`
da [API REST](Rest.md) ou `dgw execute`, com a mesma consulta e os mesmos dados. Um comando como `lambdaorm push` é
`dgw push` ou **push** na IDE.

## A biblioteca de Node e a sua CLI estão obsoletas {#deprecated}

O λORM começou como uma biblioteca de Node, [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), com uma
linha de comando, [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) (o comando `lambdaorm`). As duas
estão **obsoletas**, e o gateway construído sobre elas, `flaviorita/data-gateway-node`, está arquivado. O λORM continua
em Rust, dentro do gateway:

| Antes (Node) | Agora |
| --- | --- |
| `orm.execute(query, data)` no seu processo | `execute(query, data)` de um [cliente](../clients/index.md) do gateway, em Node.js, Java, C#, Python, Go ou Rust |
| `lambdaorm execute`, `lambdaorm push`, `pull`, `import`, `export`… | [`dgw`](../clients/cli/index.md) (`dgw execute`, `dgw push`…), ou a IDE |
| `lambdaorm build` (o modelo e os repositórios em TypeScript) | `dgw build -l node` (e `java`, `kotlin`, `csharp`, `python`, `go`, `rust`) |
| `flaviorita/data-gateway-node` | `flaviorita/data-gateway` ([Node e Rust](Rust.md)) |

Os esquemas (`lambdaORM.yaml`) e as consultas não mudam.
