# Rust-Client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (0.8.0, Crate
`lambdaorm_gateway`) ist der Rust-Client des Data Gateways: dieselbe API wie die anderen Clients, über jeden
Transport, `async` auf [tokio](https://tokio.rs). Er braucht Rust 1.80 oder neuer; seine Abhängigkeiten sind
`reqwest` und `tokio-tungstenite` (mit rustls), `serde`, `serde_json` und `url`.

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

## Schritt für Schritt {#step-by-step}

Diese Schritte nutzen das Gateway aus [Erste Schritte](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` und die Daten importiert). Seine Schlüssel sind `reader-demo-key` (liest) und
`backend-demo-key` (schreibt auch).

**1. Das Projekt.**

```sh
cargo new shop && cd shop
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

**2. Wo das Gateway ist**, in der Umgebung:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Verbinden, abfragen, die Fehler behandeln.** `src/main.rs`:

```rust
use lambdaorm_gateway::{Client, ErrorCode, Options};
use serde::Deserialize;
use serde_json::json;

#[derive(Deserialize)]
struct Product {
    name: String,
    price: f64,
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // "" takes DATA_GATEWAY_URL; the key, DATA_GATEWAY_API_KEY
    let gw = Client::connect("", Options::new()).await?;
    let products: Vec<Product> = gw
        .execute_as(
            "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
            json!({ "minPrice": 50 }),
            None,
        )
        .await?;
    for p in &products {
        println!("{} {}", p.name, p.price);
    }
    match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
        Err(e) if e.is(ErrorCode::Unique) => println!("it already exists"),
        Err(e) => println!("{}: {}", e.code.as_str(), e),
        Ok(_) => {}
    }
    gw.close().await;
    Ok(())
}
```

**4. Ausführen.**

```sh
cargo run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die wiederholte Kategorie
ablehnt: `it already exists`. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder `mcp+http://localhost:8081/` geht
derselbe Code über WebSocket oder MCP.

## Verbinden {#connect}

`Client::connect(url, options)` gibt einen `Client`, der geklont und von mehreren Tasks genutzt werden kann (die
Klone teilen die Verbindung); `close()` schließt ihn. `data` ist alles, was `Serialize` ist (`json!({ … })`, ein
Struct, `()` für nichts).

| `Options` | Umgebung | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | die Verbindungszeichenfolge, wenn `connect` `""` bekommt |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | gesendet als `X-Api-Key` |
| `.token(token)`, `.token_fn(…)` | `DATA_GATEWAY_TOKEN` | gesendet als `Authorization: Bearer`; die Funktion wird bei jeder Anfrage gefragt |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | ein Benutzer des Gateways und sein Passwort, als `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | ein weiterer Header, die Zeit jeder Operation (30 s), der Stage jeder Abfrage |
| `.traceparent(…)` | | der W3C-Kontext des Traces jeder Anfrage |
| `.truncated_rows()` | | MCP: Eine bei `mcp.maxRows` abgeschnittene Liste gibt ihre Zeilen statt des Fehlers `Truncated` |

## Abfragen {#queries}

| | |
| --- | --- |
| `execute(query, data, options)` → `Value`, `execute_as::<T>(…)` | führt eine Abfrage aus: ihre Zeilen, oder was ein Schreibvorgang antwortet |
| `execute_script(script, data, options)`, `execute_script_as::<T>` | ein Skript von λORM in einer Transaktion (`scripts.enabled`) |
| `queries()`, `query(name, data, options)`, `query_as::<T>` | die benannten Abfragen, und eine über ihren Namen |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | was eine Abfrage ausführen, lesen, zurückgeben, brauchen und prüfen würde |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(&[…])`, … | das Schema, wie das Gateway es geladen hat |
| `stage().exists(s)`, `.export(s)`, `.import(s, data)` | die Daten eines Stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [das Gateway](../index.md#gateway-files) |

## Repositories {#repositories}

[`dgw build -l rust`](../cli/index.md#build) schreibt `model.rs` (ein Struct pro Entität, mit serde, und das Metamodell jeder
Entität für die typisierten Abfragen), ein Repository pro Entität und `mod.rs`. Ein Repository ist ein
`Repository::<T>`: `insert`, `bulk_insert`, `update`, `merge`, `upsert`, `delete`, `bulk_delete`, `bulk_merge`, `list`,
und `query()`, eine Abfrage über ihre Klauseln (`filter`, `include`, `having`, `map`, `sort`, `page`), die mit
`execute`, `execute_as::<R>`, `list`, `first`, `delete_all`, `update_all` läuft.

```sh
dgw build -l rust --out src/domain    # model.rs, country_repository.rs, state_repository.rs, mod.rs
```

```rust
let countries = CountryRepository::new(&client);
countries.insert(&country, &["p => p.states"]).await?;
let argentina = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(json!({ "iso3": "ARG" })).await?;
let page = countries.query().sort("p => p.name").page(1, 20).list(json!({})).await?;
```

## Typisierte Abfragen {#typed}

Das Modul `typed` baut die Abfragen mit dem Metamodell, das `dgw build -l rust` schreibt: Die Eigenschaften und
Beziehungen jeder Entität sind Konstanten, und ein Vergleich zwischen verschiedenen Typen oder ein Feld einer anderen
Entität in einem Filter kompiliert nicht. Die Werte, die eine Abfrage trifft, gehen als Variablen (`_v1`, `_v2`…) in
ihre Daten, nie in ihren Text; `var("name")` ist eine Variable deiner Daten. Ein Repository führt sie aus: `fetch`
(ihre Zeilen ins Modell), `fetch_as::<R>` (in einen eigenen Typ) und `count` (die Zeilen eines Schreibvorgangs).

```rust
use lambdaorm_gateway::typed::{count, select, var, Entity};

let by_letter = Countries::filter(Countries::NAME.starts_with("A"))
    .map(select().named("country", Countries::NAME).named("code", Countries::ISO3))
    .sort([Countries::NAME.asc()]);
let rows: Vec<Row> = countries.fetch_as(&by_letter, ()).await?;

let query = Countries::filter(Countries::ISO3.eq("ARG"))
    .include([Countries::STATES.with(|s| s.filter(States::NAME.starts_with("B")).sort([States::NAME.asc()]))]);
let argentina = countries.fetch(&query, ()).await?.remove(0);
```

## Transaktionen {#transactions}

`execute_script` führt ein Skript von λORM in einer Transaktion aus. Eine interaktive Transaktion (Gateway ≥ 9.6,
`transactions.enabled` und die Aktion `transaction`) bleibt über mehrere Aufrufe offen, über REST, WebSocket und MCP:
`transaction` bestätigt, wenn die Arbeit `Ok` zurückgibt, und rollt bei einem Fehler zurück; `begin` gibt die
`Transaction`, um selbst `commit` oder `rollback` aufzurufen.

```rust
gw.transaction(None, |tx| async move {
    let category = tx.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
    tx.execute("Products.insert()", json!({ "name": "Mate", "categoryId": category["id"], "price": 10 }), None).await?;
    Ok(())
})
.await?;
```

## Streams {#stream}

`stream(query, data, options)` gibt einen `RowStream` (REST und WebSocket): `next_batch()` oder `next_batch_as::<T>()`
geben seine Zeilen stapelweise, so wie das Gateway sie liest, `batch_size` Zeilen pro Stapel; ihn vor dem Ende zu
verwerfen oder `close()` stoppt das Lesen im Gateway ([Streaming](../index.md#stream)).

```rust
let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

## Admin-Client {#admin}

`lambdaorm_gateway::admin::AdminClient` ist der Client des Ports `management`: Sitzungen, Workspaces, die
`lambdaORM.yaml`, die Befehle von λORM als Jobs (`command`, von seiner Vorschau bis zu seinem Ergebnis), `build`,
`structure`. Standardmäßig über REST, oder über das MCP von management mit `with_transport(AdminTransport::Mcp)`
([der Admin-Client](../index.md#admin)); `tools()` und `call_tool(name, args)` auf beiden. Die Tools, die schreiben,
brauchen `mcp.adminWrites: true` im Gateway: ohne das `ErrorCode::Forbidden`.

```rust
let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo::default()).await?;   // always REST
let file = admin.read_schema("lab").await?;                                                             // admin_schema_get
let request = CommandRequest { stage: Some("default".into()), ..Default::default() };
let job = admin.command("lab", "push", &request, RunRequest::default()).await?;
admin.logout().await?;
```

## Fehler {#errors}

Jede fehlgeschlagene Operation gibt einen `lambdaorm_gateway::Error` zurück, mit einem `code`, der auf jedem Transport
gleich ist ([die Codes](../index.md#errors)): `e.is(ErrorCode::Unique)`; `name`, `status`, `db_code`, `category`,
`entity`, `action` und `suggestions` sagen mehr. `code.as_str()` ist der Code, wie die anderen Clients ihn schreiben.

## Labs {#labs}

Die [Rust-Labs](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) | `dgw build`, einfügen und ins Modell abfragen |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) | include, sort, page, map, Aggregate, Variablen |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) | die Repositories, die `dgw build` schreibt |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) | die Abfragen eines Repositorys über ihre Klauseln |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) | mehrere Schreibvorgänge in einem Skript |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) | das Metamodell `Countries`, vom Compiler geprüft |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) | die Datenbanken gegenüber dem Schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) | das Schema aus den Datenbanken |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) | das Schema aus einer Datendatei |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) | das Schema, die Tabellen und die Daten aus einer Datendatei |
