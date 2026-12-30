# Rust-Client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (Crate `lambdaorm_gateway`)
ist der Rust-Client des Data Gateway: dieselbe API wie die anderen Clients, über jeden Transport, `async` auf
[tokio](https://tokio.rs). Das Schema des Verbindungsstrings wählt REST, WebSocket oder MCP, und dieselbe Abfrage
liefert dasselbe Ergebnis und derselbe Fehler denselben Code, egal welcher Transport.

## Installation {#install}

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

```rust
use lambdaorm_gateway::{Client, ErrorCode, Options};
```

- **Rust 1.80 oder neuer**, auf tokio. Seine Abhängigkeiten: `reqwest` und `tokio-tungstenite` (mit rustls), `serde`,
  `serde_json`, `url`, `futures-util`.
- **Version 0.11.0** (`lambdaorm_gateway::VERSION`), auf [crates.io](https://crates.io/crates/lambdaorm-data-gateway-client),
  seine API auf [docs.rs](https://docs.rs/lambdaorm-data-gateway-client).
- Das Crate hat den Client (`Client`, `Repository`, `Transaction`, `RowStream`, `Error`…) und zwei Module:
  `lambdaorm_gateway::typed` (die [typisierten Abfragen](Repositories.md#typed)) und `lambdaorm_gateway::admin` (die
  [Administration](Admin.md) des Gateways).

## Kompatibilität mit dem Gateway {#compatibility}

Das Data Gateway ist in Rust geschrieben (9.x, Image `flaviorita/data-gateway`), mit λORM, ebenfalls in Rust, als
Engine. Die typisierten Abfragen des Clients sind der Ausdrucks-Builder dieses λORM, mit derselben API. Manche
Operationen brauchen eine bestimmte Version des Gateways:

| Operation | Gateway |
| --- | --- |
| `execute`, `execute_script`, benannte Abfragen, das Schema, `plan`, `metadata`… | jede |
| `stream` (Lesen im Streaming) | ≥ 8.2 |
| Interaktive Transaktionen, `dgw build -l rust` und die typisierten Abfragen, `traceparent`, `whoami` über WebSocket und MCP | ≥ 9.6 (Client ≥ 0.6.0) |
| Die Administration über MCP | ≥ 9.6 (Client ≥ 0.8.0) |

Seit 9.8 bedient das Gateway die Abonnements und die Benachrichtigungen (`subscribe`, `on`, über WebSocket), die Dateien
(`files()`, über REST und WebSocket) und die fünf Transporte, auch `mcp+sse://` und `mcp+ws://`. Was es noch nicht kann,
beantwortet es mit 501, und der Client gibt es als Fehler zurück: die eingereihten Abfragen (`execute_queued`) und die
Freigaben (`approval`).

## Ein erstes Programm {#first-program}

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

**3. Verbinden, abfragen, Fehler behandeln.** `src/main.rs`:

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
    // "" nimmt DATA_GATEWAY_URL; den Schlüssel, DATA_GATEWAY_API_KEY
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
        Err(e) if e.is(ErrorCode::Unique) => println!("gibt es schon"),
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

Mit `DATA_GATEWAY_API_KEY=backend-demo-key` erreicht das Schreiben die Datenbank, die die doppelte Kategorie ablehnt:
`gibt es schon`. Mit `DATA_GATEWAY_URL=ws://localhost:8083/` oder `mcp+http://localhost:8081/` geht derselbe Code über
WebSocket oder MCP.

## Die API im Überblick {#api}

| | |
| --- | --- |
| `Client::connect(url, Options)`, `close`, `transport` | [die Verbindung](Connection.md) |
| `execute`, `execute_as::<T>`, `execute_script`, `execute_script_as::<T>`, `queries`, `query`, `query_as::<T>` | [Abfragen und Skripte](Queries.md) |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | [was eine Abfrage tut, ohne sie auszuführen](Queries.md#metadata) |
| `schema()`, `stage()`, `general()`, `whoami` | [das Schema, die Stages, das Gateway](Queries.md#schema) |
| `stream` → `RowStream`, `files()`, `subscribe`, `on` | [Streams, Dateien und Benachrichtigungen](Streams.md) |
| `Repository<T>`, `Query<T>`, module `typed` | [Repositories und typisierte Abfragen](Repositories.md) |
| `transaction`, `begin` → `Transaction` | [Transaktionen](Transactions.md) |
| Modul `admin` | [die Administration](Admin.md) |
| `Error`, `ErrorCode`, `Result<T>` | [Fehler](Errors.md) |

## Dieser Abschnitt {#section}

- [Verbindung](Connection.md): der Verbindungsstring, die Transporte, die Anmeldedaten, die Optionen, der Lebenszyklus.
- [Abfragen](Queries.md): Abfragen mit ihren Daten, Ergebnisse, Optionen, Metadaten, benannte Abfragen, Skripte, das
  Schema.
- [Streams und Dateien](Streams.md): Lesen im Streaming, die Dateien der Eigenschaften, die Benachrichtigungen.
- [Repositories und typisierte Abfragen](Repositories.md): `dgw build -l rust`, das Modell, die Repositories, das
  Metamodell.
- [Transaktionen](Transactions.md): interaktive Transaktionen und Skripte.
- [Administration](Admin.md): das Modul `admin`, über REST oder das MCP von management.
- [Fehler](Errors.md): die Codes, die Felder eines Fehlers, was man wiederholen sollte.
- [Vergleich](Comparison.md): die Zeiten gegen Diesel und SeaORM, und wie jede Abfrage geschrieben wird.
- [Labs](Labs.md): die zehn Rust-Labs, Schritt für Schritt.

## Tests {#tests}

```sh
cargo test                        # ohne Gateway
cargo run --example conformance   # die Konformitätssuite (packages/conformance) auf jedem Transport, gegen ein echtes Gateway
```

Jeder Fall der [Konformitätssuite](../index.md#conformance) läuft mit diesem Client auf jedem Transport.
