# Abfragen {#queries}

Eine Abfrage ist der Text eines λORM-Ausdrucks ([die Abfragesprache](../../queries/Query-Language.md)); ihre Variablen
kommen in ihren Daten. Das Gateway führt sie mit den Berechtigungen der Anmeldedaten aus, auf jedem Transport.

## Execute {#execute}

```rust
pub async fn execute(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn execute_as<T: DeserializeOwned>(&self, query: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

- `data` ist alles `Serialize`, was zu einem JSON-Objekt wird: `json!({ … })`, ein Struct (das Modell von
  `dgw build -l rust`), ein Slice für ein `bulkInsert`, oder `()` für nichts.
- `execute` liefert das Ergebnis als `serde_json::Value`; `execute_as::<T>` dekodiert es in `T`: ein `Vec` von Structs,
  ein Struct, ein eigener Typ für die Form eines `map`.
- Ein Schreiben liefert, was λORM liefert: ein Insert die erzeugten Schlüssel; ein Update oder Delete die geänderten
  Zeilen.

```rust
#[derive(Deserialize)]
struct Product {
    id: i64,
    name: String,
    price: f64,
}

// ein Lesen in einen Typ
let products: Vec<Product> = gw
    .execute_as("Products.filter(p => p.price > minPrice).sort(p => desc(p.price)).page(1, 10)", json!({ "minPrice": 50 }), None)
    .await?;

// ein map liefert seine eigene Form
#[derive(Deserialize)]
struct ByCategory {
    category: String,
    total: f64,
}
let totals: Vec<ByCategory> = gw
    .execute_as("Products.map(p => ({ category: p.category.name, total: sum(p.price) }))", (), None)
    .await?;

// ein Insert: die erzeugten Schlüssel
let inserted = gw.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
// ein Update: die geänderten Zeilen
let changed = gw
    .execute("Products.updateAll(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)", json!({ "id": 1 }), None)
    .await?;
```

Daten, die kein JSON sind, ergeben `ErrorCode::Invalid`; ein Ergebnis, das sich nicht in `T` dekodieren lässt,
`ErrorCode::Internal`. Die ganze Sprache: [Select](../../queries/Select.md), [Insert](../../queries/Insert.md), [Update](../../queries/Update.md),
[Delete](../../queries/Delete.md), [Include](../../queries/Include.md), [Grouping](../../queries/Grouping.md).

## Wie die Zeilen ankommen {#rows}

Seit 0.11.0, mit einem Gateway ≥ 9.50.0 und über `http(s)://`, kommen die Zeilen binär an (`application/vnd.lambdaorm.rows`) und gehen
direkt in den Typ des Programms: `execute_as`, die benannten Abfragen, die Transaktionen und `stream`. Es ist nichts zu ändern: Die Werte sind dieselben wie mit JSON, und mit einem
älteren Gateway, über WebSocket und über MCP ist es JSON.

Das `Deserialize` des Typs dekodiert sie, wenn die Antwort vollständig ist. Um die Zeilen zu haben, während sie ankommen, dient
[`stream`](Streams.md#stream).

## Die Optionen einer Abfrage {#options}

`QueryOptions` (`None`: die Standardwerte); jedes Feld ist eine `Option`:

| Feld | |
| --- | --- |
| `stage` | die Stage; `None`, die der Verbindung (`.stage`, `?stage=`), sonst die Standard-Stage der Rolle |
| `view` | die `view.role`, mit der der Benutzer arbeitet; `None`, die erste, die die Anmeldedaten nutzen dürfen |
| `context` | `Object` (`serde_json::Map`): die Schlüssel des Kontexts, die das Schema den Client wählen lässt ([Sicherheit](../../data-gateway/Security.md#context)) |
| `include_null` | ein Lesen behält die Eigenschaften mit dem Wert `null` (standardmäßig weggelassen) |
| `include_empty` | ein Lesen behält die Eigenschaften mit dem Wert `""` oder `[]` (ein Include ohne Zeilen) |
| `max_rows` | eine quellenübergreifende Abfrage: die Zeilen, die sie zum Sortieren oder Gruppieren in den Speicher holen darf |
| `chunk_size` | die Zeilen jeder Anweisung eines Bulk-Inserts ([BulkInsert](../../queries/BulkInsert.md)) |
| `try_all_can` | wird an λORM als dessen Option `tryAllCan` übergeben |
| `batch_size` | nur für [`stream`](Streams.md): die Zeilen jedes Batches (1 bis 10 000) |

```rust
let options = QueryOptions { include_null: Some(true), include_empty: Some(true), ..Default::default() };
let rows = gw.execute("Customers.include(p => p.orders)", (), Some(&options)).await?;
```

## Was eine Abfrage tut, ohne sie auszuführen {#metadata}

| Methode | Liefert |
| --- | --- |
| `plan(query, options) -> Result<Object>` | die Anweisungen, die sie ausführen würde, auf welcher Quelle und in welchem Dialekt |
| `metadata(query) -> Result<Object>` | was sie liest und zurückgibt |
| `model(query) -> Result<Vec<Object>>` | die Eigenschaften, die sie zurückgibt, mit ihren Typen |
| `parameters(query) -> Result<Vec<Object>>` | die Variablen, die sie braucht, mit ihren Typen |
| `constraints(query) -> Result<Object>` | die Constraints, die ein Schreiben prüft |

`Object` ist `serde_json::Map<String, Value>`.

```rust
let plan = gw.plan("Orders.filter(p => p.customerId == id).include(p => p.details)", None).await?;
let params = gw.parameters("Products.filter(p => p.price > minPrice)").await?;   // jeweils: Name und Typ
```

Mehr dazu, was sie liefern: [Metadaten](../../queries/Metadata.md).

## Benannte Abfragen {#named}

Die Abfragen der Projekte der Anwendung (`[<namespace>.]<query>`, [Projekte](../../data-gateway/Admin.md#projects))
laufen über ihren Namen, mit ihren Parametern; der Client sieht nie ihren Text.

```rust
pub async fn queries(&self) -> Result<Vec<NamedQuery>>
pub async fn query(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<Value>
pub async fn query_as<T: DeserializeOwned>(&self, name: &str, data: impl Serialize, options: Option<&QueryOptions>) -> Result<T>
```

`NamedQuery` hat `name`, `description`, `parameters`, `model` und `writes` (ob sie schreibt): nur die Abfragen, die die
Anmeldedaten nutzen dürfen.

```rust
for q in gw.queries().await? {
    println!("{} {}", q.name, q.writes);
}
let top: Vec<Product> = gw.query_as("Shop.topProducts", json!({ "limit": 5 }), None).await?;
```

Über MCP ist jede benannte Abfrage das Tool `query_[<namespace>__]<query>`, ihre Parameter als seine Argumente; `query`
ruft es für Sie auf. `query` führt nur die Elemente vom `type: query` aus ([REST](../../data-gateway/Rest.md#named-queries)).

## Scripts {#scripts}

Ein λORM-Skript läuft im Gateway, **in einer Transaktion**: Alles wird geschrieben oder nichts. Das Gateway braucht
`scripts: { enabled: true }`. Sein Wert ist der seiner letzten Anweisung.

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

`ScriptOptions` hat `query` (ein `QueryOptions`), `timeout` (ms) und `max_iterations`. Das Gateway ignoriert diese
beiden: Seine Grenzen sind die seiner Konfiguration (`scripts: { maxLength, timeoutMs, maxIterations }`). In einem
Skript gibt es `orm.execute(query, data)` und `orm.executeQuery(name, data, options)` (eine benannte Abfrage oder ein
Skript eines Projekts, sobald seine Tests bestehen). Ein `throw { status: 422, message: "…" }` lässt es mit diesem
Status fehlschlagen und macht es rückgängig. Die Sprache der Skripte und ihre Grenzen: [Script](../../usage/Script.md).

## Das Schema {#schema}

`gw.schema()` ist das Schema, wie das Gateway es geladen hat, gefiltert nach der View der Anmeldedaten. Ein Name, den
es nicht gibt, schlägt mit `ErrorCode::NotFound` fehl.

| Methode | Liefert |
| --- | --- |
| `get()` | das ganze Schema (`Object`) |
| `version()` | seine Version (`VersionInfo { version }`) |
| `domain()` | die Domäne: ihre Entitäten und Enums |
| `entities()`, `entity(name)` | die Entitäten, eine Entität |
| `enums()`, `enum_(name)` | die Enums, ein Enum |
| `sources()`, `source(name)` | die Quellen (`Source { name, dialect }`) |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | die Mappings, eines, eine Entität eines Mappings |
| `stages()`, `stage(name)` | die Stages, eine Stage |
| `views()` | die Views, die die Anmeldedaten nutzen dürfen (`Vec<String>`) |
| `search(text)` | die Entitäten, Eigenschaften und Relationen, deren Name den Text enthält, je eine kompakte Zeile (`DomainSearch { matches, more, hint, did_you_mean }`: `more` über 40 hinaus) |
| `describe(&[…])` | einige Entitäten, je zwei Zeilen; die Namen, die es nicht gibt, getrennt, mit den ähnlichsten (`DescribedEntities { entities, not_found }`) |
| `typings()` | die TypeScript-Deklarationen der Domäne, als Text |

`search` und `describe` sind für ein großes Schema: derselbe kompakte Text, den ein KI-Agent über MCP liest.

```rust
let found = gw.schema().search("price").await?;
let described = gw.schema().describe(&["Products", "Prodcts"]).await?;
// described.not_found: [Suggestion { name: "Prodcts", did_you_mean: ["Products"] }]
```

## Die Daten einer Stage {#stage}

`gw.stage()` exportiert und importiert die Daten einer Stage (das `SchemaData` von λORM):

```rust
let exists = gw.stage().exists("default").await?;
let data = gw.stage().export("default").await?;     // Object
gw.stage().import("test", &data).await?;            // so wie export es liefert
```

## Das Gateway {#gateway}

| Methode | Liefert | Transporte |
| --- | --- | --- |
| `general().ping()` | `Pong { message: "pong", time }`: Das Gateway antwortet, ohne das Schema zu prüfen | alle (über MCP dessen eigenes `ping`, ohne `time`) |
| `general().health()` | `Health { message, time, uptime }` | alle |
| `general().version()` | `VersionInfo { version }` des Gateways | alle |
| `general().schemas()` | `Vec<SchemaState { path, status, since, restarts, error }>`, bei einer Verbindung zur Wurzel des Gateways | REST, WebSocket |
| `whoami()` | `Whoami { name, permissions, schema, scripts, other }`: die Anmeldedaten und was sie dürfen | REST; WebSocket und MCP mit einem Gateway ≥ 9.6 |

```rust
let root = Client::connect("http://localhost:8080", Options::new()).await?;   // ohne Schema
let states = root.general().schemas().await?;

let me = gw.whoami().await?;
println!("{} {:?} {}", me.name, me.permissions, me.scripts);
```

## Noch nicht verfügbar {#not-yet}

Zwei Operationen des Clients sind im Gateway noch nicht verfügbar: Es antwortet mit 501.

- `execute_queued(query, topic, data, chunk, options)` reiht eine Abfrage ein, die das Gateway im Hintergrund ausführt
  (über WebSocket melden die Benachrichtigungen `queue.completed` und `queue.failed` ihr Ende: [Streams](Streams.md#on)).
- `approval(id)` and `is_approval_pending(&result)`: Ein Schreiben, das auf die Freigabe durch eine Person wartet, liefert sofort ein
  `ApprovalPending { approval, status, expires_at, message }`; `approval` nennt seinen Zustand (`Approval { id, status,
  result, error, reason, expires_at }`: `pending`, `approved`, `done`, `failed`, `rejected`, `expired`)
  ([Freigaben](../../data-gateway/Security.md#approvals)).

```rust
use lambdaorm_gateway::is_approval_pending;

let result = gw.execute("Products.deleteAll()", (), None).await?;
if let Some(pending) = is_approval_pending(&result) {
    let state = gw.approval(&pending.approval).await?;
}
```
