# Consultas {#queries}

Uma consulta é o texto de uma expressão de λORM ([a linguagem de consultas](../../queries/Query-Language.md)); suas
variáveis chegam nos seus dados. O gateway a executa com as permissões da credencial, em todos os transportes.

## Execute {#execute}

```rust
pub async fn execute(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn execute_as<T: DeserializeOwned>(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

- `data` é qualquer coisa `Serialize` que vire um objeto JSON: `json!({ … })`, um struct (o modelo de
  `dgw build -l rust`), um slice para um `bulkInsert`, ou `()` para nada.
- `execute` responde o resultado como um `serde_json::Value`; `execute_as::<T>` o decodifica em `T`: um `Vec` de
  structs, um struct, um tipo próprio para a forma de um `map`.
- Uma escrita responde o que o λORM responde: um insert, as chaves que gerou; um update ou um delete, as linhas que
  mudou.

```rust
#[derive(Deserialize)]
struct Product {
    id: i64,
    name: String,
    price: f64,
}

// uma leitura num tipo
let products: Vec<Product> = gw
    .execute_as("Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)", json!({ "minPrice": 50 }), None)
    .await?;

// um map responde sua própria forma
#[derive(Deserialize)]
struct ByCategory {
    category: String,
    total: f64,
}
let totals: Vec<ByCategory> = gw
    .execute_as("Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", (), None)
    .await?;

// um insert: as chaves que gerou
let inserted = gw.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
// um update: as linhas que mudou
let changed = gw
    .execute("Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)", json!({ "id": 1 }), None)
    .await?;
```

Dados que não são JSON são `ErrorCode::Invalid`; um resultado que não se decodifica em `T`, `ErrorCode::Internal`. Toda
a linguagem: [Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## Como as linhas chegam {#rows}

Desde a 0.11.0, com um gateway ≥ 9.50.0 e por `http(s)://`, as linhas chegam em binário (`application/vnd.lambdaorm.rows`) e vão
direto para o tipo do programa: `execute_as`, as consultas nomeadas, as transações e `stream`. Não há nada a mudar: os valores são os mesmos que com JSON, e com um
gateway anterior, por WebSocket e por MCP é JSON.

São decodificadas pelo `Deserialize` do tipo, quando a resposta está completa. Para ter as linhas enquanto chegam, use
[`stream`](Streams.md#stream).

## As opções de uma consulta {#options}

`QueryOptions` (`None`: os padrões); cada campo é um `Option`:

| Campo | |
| --- | --- |
| `stage` | o stage; `None`, o da conexão (`.stage`, `?stage=`), senão o padrão do papel |
| `view` | a `view.role` com que o usuário trabalha; `None`, a primeira que a credencial pode usar |
| `context` | `Object` (`serde_json::Map`): as chaves do contexto que o schema deixa o cliente escolher ([Segurança](../../data-gateway/Security.md#context)) |
| `include_null` | uma leitura mantém as propriedades cujo valor é `null` (omitidas por padrão) |
| `include_empty` | uma leitura mantém as propriedades cujo valor é `""` ou `[]` (um include sem linhas) |
| `max_rows` | uma consulta entre fontes: as linhas que pode trazer para ordenar ou agrupar em memória |
| `chunk_size` | as linhas de cada sentença de um bulk insert ([BulkInsert](../../queries/BulkInsert.md)) |
| `try_all_can` | passado ao λORM como sua opção `tryAllCan` |
| `batch_size` | só para [`stream`](Streams.md): as linhas de cada lote (1 a 10 000) |

```rust
let options = QueryOptions { include_null: Some(true), include_empty: Some(true), ..Default::default() };
let rows = gw.execute("Customers.include(p => p.orders)", (), Some(&options)).await?;
```

## O que uma consulta faz, sem executá-la {#metadata}

| Método | Responde |
| --- | --- |
| `plan(query, options) -> Result<Object>` | as sentenças que executaria, em que fonte e dialeto |
| `metadata(query) -> Result<Object>` | o que lê e devolve |
| `model(query) -> Result<Vec<Object>>` | as propriedades que devolve, com seus tipos |
| `parameters(query) -> Result<Vec<Object>>` | as variáveis de que precisa, com seus tipos |
| `constraints(query) -> Result<Object>` | as restrições que uma escrita verifica |

`Object` é `serde_json::Map<String, Value>`.

```rust
let plan = gw.plan("Orders.filter(p => p.customerId == id).include(p => p.details)", None).await?;
let params = gw.parameters("Products.filter(p => p.price > minPrice)").await?;   // cada um: nome e tipo
```

Mais sobre o que respondem: [Metadados](../../queries/Metadata.md).

## Consultas nomeadas {#named}

As consultas dos projetos da aplicação (`[<namespace>.]<query>`, [projetos](../../data-gateway/Admin.md#projects))
rodam pelo seu nome, com seus parâmetros; o cliente nunca vê seu texto.

```rust
pub async fn queries(&self) -> Result<Vec<NamedQuery>>
pub async fn query(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn query_as<T: DeserializeOwned>(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

`NamedQuery` tem `name`, `description`, `parameters`, `model` e `writes` (se escreve): só as consultas que a credencial
pode usar.

```rust
for q in gw.queries().await? {
    println!("{} {}", q.name, q.writes);
}
let top: Vec<Product> = gw.query_as("Shop.topProducts", json!({ "limit": 5 }), None).await?;
```

No MCP cada consulta nomeada é a ferramenta `query_[<namespace>__]<query>`, seus parâmetros como seus argumentos;
`query` a chama por você. `query` executa só os elementos de `type: query` ([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

Um script de λORM roda no gateway, **em uma transação**: tudo é escrito, ou nada. O gateway precisa de
`scripts: { enabled: true }`. Seu valor é o da sua última sentença.

```rust
pub async fn execute_script(&self, script: &str, data: impl Serialize, options: Option<&ScriptOptions>) -> Result<Value>
pub async fn execute_script_as<T: DeserializeOwned>(&self, script: &str, data: impl Serialize, options: Option<&ScriptOptions>) -> Result<T>
```

```rust
const INSERT_AND_READ: &str = r#"
    orm.execute("Countries.insert().include(p => p.states)", country);
    orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
"#;
let countries: Vec<Country> = gw.execute_script_as(INSERT_AND_READ, json!({ "country": country }), None).await?;
```

`ScriptOptions` tem `query` (um `QueryOptions`), `timeout` (ms) e `max_iterations`. O gateway ignora esses dois: seus
limites são os da sua configuração (`scripts: { maxLength, timeoutMs, maxIterations }`). Num script,
`orm.execute(query, data)` e `orm.executeQuery(name, data, options)` (uma consulta nomeada, ou um script de um projeto
depois que seus testes passam). Um `throw { status: 422, message: "…" }` o faz falhar com esse status, e o desfaz. A
linguagem dos scripts e seus limites: [Script](../../usage/Script.md).

## O schema {#schema}

`gw.schema()` é o schema como o gateway o carregou, filtrado pela view da credencial. Um nome que não existe falha com
`ErrorCode::NotFound`.

| Método | Responde |
| --- | --- |
| `get()` | o schema inteiro (`Object`) |
| `version()` | sua versão (`VersionInfo { version }`) |
| `domain()` | o domínio: suas entidades e enums |
| `entities()`, `entity(name)` | as entidades, uma entidade |
| `enums()`, `enum_(name)` | os enums, um enum |
| `sources()`, `source(name)` | as fontes (`Source { name, dialect }`) |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | os mappings, um, uma entidade de um |
| `stages()`, `stage(name)` | os stages, um stage |
| `views()` | as views que a credencial pode usar (`Vec<String>`) |
| `search(text)` | as entidades, propriedades e relações cujo nome contém o texto, uma linha compacta cada (`DomainSearch { matches, more, hint, did_you_mean }`: `more` além de 40) |
| `describe(&[…])` | algumas entidades, duas linhas cada; os nomes que não existem à parte, com os mais próximos (`DescribedEntities { entities, not_found }`) |
| `typings()` | as declarações TypeScript do domínio, como texto |

`search` e `describe` são para um schema grande: o mesmo texto compacto que um agente de IA lê pelo MCP.

```rust
let found = gw.schema().search("price").await?;
let described = gw.schema().describe(&["Products", "Prodcts"]).await?;
// described.not_found: [Suggestion { name: "Prodcts", did_you_mean: ["Products"] }]
```

## Os dados de um stage {#stage}

`gw.stage()` exporta e importa os dados de um stage (o `SchemaData` do λORM):

```rust
let exists = gw.stage().exists("default").await?;
let data = gw.stage().export("default").await?;     // Object
gw.stage().import("test", &data).await?;            // como export o dá
```

## O gateway {#gateway}

| Método | Responde | Transportes |
| --- | --- | --- |
| `general().ping()` | `Pong { message: "pong", time }`: o gateway responde, sem verificar o schema | todos (no MCP, seu próprio `ping`, sem `time`) |
| `general().health()` | `Health { message, time, uptime }` | todos |
| `general().version()` | `VersionInfo { version }` do gateway | todos |
| `general().schemas()` | `Vec<SchemaState { path, status, since, restarts, error }>`, numa conexão à raiz do gateway | REST, WebSocket |
| `whoami()` | `Whoami { name, permissions, schema, scripts, other }`: a credencial e o que pode fazer | REST; WebSocket e MCP com um gateway ≥ 9.6 |

```rust
let root = Client::connect("http://localhost:8080", Options::new()).await?;   // sem schema
let states = root.general().schemas().await?;

let me = gw.whoami().await?;
println!("{} {:?} {}", me.name, me.permissions, me.scripts);
```

## Ainda não disponíveis {#not-yet}

Duas operações do cliente ainda não estão disponíveis no gateway: ele responde 501.

- `execute_queued(query, topic, data, chunk, options)` enfileira uma consulta para o gateway executar em segundo plano
  (por WebSocket, as notificações `queue.completed` e `queue.failed` avisam quando termina: [Streams](Streams.md#on)).
- `approval(id)` and `is_approval_pending(&result)`: uma escrita que espera uma pessoa aprová-la responde na hora um
  `ApprovalPending { approval, status, expires_at, message }`; `approval` diz seu estado (`Approval { id, status,
  result, error, reason, expires_at }`: `pending`, `approved`, `done`, `failed`, `rejected`, `expired`)
  ([aprovações](../../data-gateway/Security.md#approvals)).

```rust
use lambdaorm_gateway::is_approval_pending;

let result = gw.execute("Products.deleteAll()", (), None).await?;
if let Some(pending) = is_approval_pending(&result) {
    let state = gw.approval(&pending.approval).await?;
}
```
