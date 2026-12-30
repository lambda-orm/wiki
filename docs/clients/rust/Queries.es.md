# Consultas {#queries}

Una consulta es el texto de una expresión de λORM ([el lenguaje de consultas](../../queries/Query-Language.md)); sus
variables llegan en sus datos. El gateway la ejecuta con los permisos de la credencial, en todos los transportes.

## Execute {#execute}

```rust
pub async fn execute(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn execute_as<T: DeserializeOwned>(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

- `data` es cualquier cosa `Serialize` que se convierta en un objeto JSON: `json!({ … })`, un struct (el modelo de
  `dgw build -l rust`), un slice para un `bulkInsert`, o `()` para nada.
- `execute` responde el resultado como un `serde_json::Value`; `execute_as::<T>` lo decodifica en `T`: un `Vec` de
  structs, un struct, un tipo propio para la forma de un `map`.
- Una escritura responde lo que responde λORM: un insert, las claves que generó; un update o un delete, las filas que
  cambió.

```rust
#[derive(Deserialize)]
struct Product {
    id: i64,
    name: String,
    price: f64,
}

// una lectura en un tipo
let products: Vec<Product> = gw
    .execute_as("Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)", json!({ "minPrice": 50 }), None)
    .await?;

// un map responde su propia forma
#[derive(Deserialize)]
struct ByCategory {
    category: String,
    total: f64,
}
let totals: Vec<ByCategory> = gw
    .execute_as("Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", (), None)
    .await?;

// un insert: las claves que generó
let inserted = gw.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
// un update: las filas que cambió
let changed = gw
    .execute("Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)", json!({ "id": 1 }), None)
    .await?;
```

Datos que no son JSON son `ErrorCode::Invalid`; un resultado que no se decodifica en `T`, `ErrorCode::Internal`. Todo
el lenguaje: [Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## Cómo llegan las filas {#rows}

Desde la 0.11.0, con un gateway ≥ 9.50.0 y por `http(s)://`, las filas llegan en binario (`application/vnd.lambdaorm.rows`) y pasan
directo al tipo del programa: `execute_as`, las consultas con nombre, las transacciones y `stream`. No hay nada que cambiar: los valores son los mismos que con JSON, y con un
gateway anterior, por WebSocket y por MCP es JSON.

Las decodifica el `Deserialize` del tipo, cuando la respuesta está completa. Para tener las filas mientras llegan, use
[`stream`](Streams.md#stream).

## Las opciones de una consulta {#options}

`QueryOptions` (`None`: los valores predeterminados); cada campo es un `Option`:

| Campo | |
| --- | --- |
| `stage` | el stage; `None`, el de la conexión (`.stage`, `?stage=`), si no el predeterminado del rol |
| `view` | la `view.role` con la que trabaja el usuario; `None`, la primera que la credencial puede usar |
| `context` | `Object` (`serde_json::Map`): las claves del contexto que el esquema deja elegir al cliente ([Seguridad](../../data-gateway/Security.md#context)) |
| `include_null` | una lectura conserva las propiedades cuyo valor es `null` (por defecto se omiten) |
| `include_empty` | una lectura conserva las propiedades cuyo valor es `""` o `[]` (un include sin filas) |
| `max_rows` | una consulta entre fuentes: las filas que puede traer para ordenar o agrupar en memoria |
| `chunk_size` | las filas de cada sentencia de un bulk insert ([BulkInsert](../../queries/BulkInsert.md)) |
| `try_all_can` | se pasa a λORM como su opción `tryAllCan` |
| `batch_size` | solo para [`stream`](Streams.md): las filas de cada lote (1 a 10 000) |

```rust
let options = QueryOptions { include_null: Some(true), include_empty: Some(true), ..Default::default() };
let rows = gw.execute("Customers.include(p => p.orders)", (), Some(&options)).await?;
```

## Lo que hace una consulta, sin ejecutarla {#metadata}

| Método | Responde |
| --- | --- |
| `plan(query, options) -> Result<Object>` | las sentencias que ejecutaría, en qué fuente y dialecto |
| `metadata(query) -> Result<Object>` | lo que lee y devuelve |
| `model(query) -> Result<Vec<Object>>` | las propiedades que devuelve, con sus tipos |
| `parameters(query) -> Result<Vec<Object>>` | las variables que necesita, con sus tipos |
| `constraints(query) -> Result<Object>` | las restricciones que comprueba una escritura |

`Object` es `serde_json::Map<String, Value>`.

```rust
let plan = gw.plan("Orders.filter(p => p.customerId == id).include(p => p.details)", None).await?;
let params = gw.parameters("Products.filter(p => p.price > minPrice)").await?;   // cada uno: nombre y tipo
```

Más sobre lo que responden: [Metadatos](../../queries/Metadata.md).

## Consultas con nombre {#named}

Las consultas de los proyectos de la aplicación (`[<namespace>.]<query>`, [proyectos](../../data-gateway/Admin.md#projects))
se ejecutan por su nombre, con sus parámetros; el cliente nunca ve su texto.

```rust
pub async fn queries(&self) -> Result<Vec<NamedQuery>>
pub async fn query(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn query_as<T: DeserializeOwned>(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

`NamedQuery` tiene `name`, `description`, `parameters`, `model` y `writes` (si escribe): solo las consultas que la
credencial puede usar.

```rust
for q in gw.queries().await? {
    println!("{} {}", q.name, q.writes);
}
let top: Vec<Product> = gw.query_as("Shop.topProducts", json!({ "limit": 5 }), None).await?;
```

En MCP cada consulta con nombre es la herramienta `query_[<namespace>__]<query>`, sus parámetros como sus argumentos;
`query` la llama por usted. `query` ejecuta solo los elementos de `type: query` ([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

Un script de λORM se ejecuta en el gateway, **en una transacción**: se escribe todo, o nada. El gateway necesita
`scripts: { enabled: true }`. Su valor es el de su última sentencia.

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

`ScriptOptions` tiene `query` (un `QueryOptions`), `timeout` (ms) y `max_iterations`. El gateway ignora esos dos: sus
límites son los de su configuración (`scripts: { maxLength, timeoutMs, maxIterations }`). En un script,
`orm.execute(query, data)` y `orm.executeQuery(name, data, options)` (una consulta con nombre, o un script de un
proyecto cuando pasan sus pruebas). Un `throw { status: 422, message: "…" }` lo hace fallar con ese status, y lo
revierte. El lenguaje de los scripts y sus límites: [Script](../../usage/Script.md).

## El esquema {#schema}

`gw.schema()` es el esquema tal como lo cargó el gateway, filtrado por la vista de la credencial. Un nombre que no
existe falla con `ErrorCode::NotFound`.

| Método | Responde |
| --- | --- |
| `get()` | el esquema entero (`Object`) |
| `version()` | su versión (`VersionInfo { version }`) |
| `domain()` | el dominio: sus entidades y enums |
| `entities()`, `entity(name)` | las entidades, una entidad |
| `enums()`, `enum_(name)` | los enums, un enum |
| `sources()`, `source(name)` | las fuentes (`Source { name, dialect }`) |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | los mappings, uno, una entidad de uno |
| `stages()`, `stage(name)` | los stages, un stage |
| `views()` | las vistas que la credencial puede usar (`Vec<String>`) |
| `search(text)` | las entidades, propiedades y relaciones cuyo nombre contiene el texto, una línea compacta cada una (`DomainSearch { matches, more, hint, did_you_mean }`: `more` más allá de 40) |
| `describe(&[…])` | algunas entidades, dos líneas cada una; los nombres que no existen aparte, con los más parecidos (`DescribedEntities { entities, not_found }`) |
| `typings()` | las declaraciones TypeScript del dominio, como texto |

`search` y `describe` son para un esquema grande: el mismo texto compacto que lee un agente de IA por MCP.

```rust
let found = gw.schema().search("price").await?;
let described = gw.schema().describe(&["Products", "Prodcts"]).await?;
// described.not_found: [Suggestion { name: "Prodcts", did_you_mean: ["Products"] }]
```

## Los datos de un stage {#stage}

`gw.stage()` exporta e importa los datos de un stage (el `SchemaData` de λORM):

```rust
let exists = gw.stage().exists("default").await?;
let data = gw.stage().export("default").await?;     // Object
gw.stage().import("test", &data).await?;            // tal como lo da export
```

## El gateway {#gateway}

| Método | Responde | Transportes |
| --- | --- | --- |
| `general().ping()` | `Pong { message: "pong", time }`: el gateway responde, sin comprobar el esquema | todos (en MCP, su propio `ping`, sin `time`) |
| `general().health()` | `Health { message, time, uptime }` | todos |
| `general().version()` | `VersionInfo { version }` del gateway | todos |
| `general().schemas()` | `Vec<SchemaState { path, status, since, restarts, error }>`, en una conexión a la raíz del gateway | REST, WebSocket |
| `whoami()` | `Whoami { name, permissions, schema, scripts, other }`: la credencial y lo que puede hacer | REST; WebSocket y MCP con un gateway ≥ 9.6 |

```rust
let root = Client::connect("http://localhost:8080", Options::new()).await?;   // sin esquema
let states = root.general().schemas().await?;

let me = gw.whoami().await?;
println!("{} {:?} {}", me.name, me.permissions, me.scripts);
```

## Todavía no disponibles {#not-yet}

Dos operaciones del cliente todavía no están disponibles en el gateway: responde 501.

- `execute_queued(query, topic, data, chunk, options)` encola una consulta para que el gateway la ejecute en segundo plano
  (por WebSocket, las notificaciones `queue.completed` y `queue.failed` avisan cuando termina: [Streams](Streams.md#on)).
- `approval(id)` and `is_approval_pending(&result)`: una escritura que espera que una persona la apruebe responde en el acto un
  `ApprovalPending { approval, status, expires_at, message }`; `approval` dice su estado (`Approval { id, status,
  result, error, reason, expires_at }`: `pending`, `approved`, `done`, `failed`, `rejected`, `expired`)
  ([aprobaciones](../../data-gateway/Security.md#approvals)).

```rust
use lambdaorm_gateway::is_approval_pending;

let result = gw.execute("Products.deleteAll()", (), None).await?;
if let Some(pending) = is_approval_pending(&result) {
    let state = gw.approval(&pending.approval).await?;
}
```
