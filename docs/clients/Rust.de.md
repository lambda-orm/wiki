# Rust-Client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (Crate
`lambdaorm_gateway`) ist derselbe Client in Rust: dieselben Verbindungszeichenfolgen, dieselben fünf Transporte,
dieselben Operationen und dieselben Fehlercodes, und er besteht dieselbe Konformitätssuite. Er ist `async`, auf
[tokio](https://tokio.rs), und braucht Rust 1.80 oder neuer; er nutzt `reqwest` und `tokio-tungstenite` (mit rustls)
und `serde_json`.

## Vorbereitung {#before-you-start}

Diese Schritte nutzen das Gateway aus
[Erste Schritte](../data-gateway/GettingStarted.md) (Northwind, seine Schritte 1 bis 3: `docker compose up -d` und die Daten
importiert):

| Transport | Verbindungszeichenfolge | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | die Standardwahl |
| WebSocket | `ws://localhost:8083/` | eine Verbindung für alle Operationen; Abonnements und Benachrichtigungen |
| MCP | `mcp+http://localhost:8081/` | wenn nur der Port des MCP offen ist |

Der Pfad nach dem Port ist die **Route des Schemas**: dort `/`, weil das Beispiel ein einziges Schema an der Wurzel
bereitstellt; in einem Gateway mit mehreren `http://gateway:8080/iot/v1`. Die Zugangsdaten sind seine Schlüssel
`reader-demo-key` (liest) und `backend-demo-key` (schreibt auch).

## 1. Das Projekt anlegen {#rust-in-a-project}

```sh
cargo new shop && cd shop
```

## 2. Den Client hinzufügen

```sh
cargo add lambdaorm-data-gateway-client serde_json
cargo add serde --features derive
cargo add tokio --features macros,rt-multi-thread
```

## 3. Sagen, wo das Gateway ist

Dieselben Variablen wie in Node und Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Verbinden, abfragen, die Fehler behandeln

`src/main.rs`:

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
async fn main() -> Result<(), lambdaorm_gateway::Error> {
    // "" nimmt DATA_GATEWAY_URL; den Schlüssel DATA_GATEWAY_API_KEY (oder Options::new().api_key(…))
    let gw = Client::connect("", Options::new()).await?;

    let products: Vec<Product> = gw
        .execute_as(
            "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
            json!({ "minPrice": 50 }),
            None,
        )
        .await?;
    for p in &products {
        println!("{} {:.2}", p.name, p.price);
    }

    match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
        Ok(_) => println!("added"),
        Err(e) if e.is(ErrorCode::Unique) => println!("it already exists"),
        Err(e) => println!("{}: {}", e.code, e.message),
    }
    gw.close().await;
    Ok(())
}
```

## 5. Ausführen

```sh
cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

und mit dem Schlüssel, der schreibt, lehnt die Datenbank die wiederholte Kategorie ab, mit demselben Code auf jeder
Datenbank:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`execute_as::<T>` dekodiert das Ergebnis in einen Typ (ein Struct, das `Deserialize` ableitet, ein `Vec` davon);
`execute` liefert es als `serde_json::Value`. `data` ist alles, was `Serialize` ist: `json!({ … })`, ein eigenes
Struct oder `()` für nichts.

## 6. Ein anderer Transport

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ cargo run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ cargo run    # MCP
```

## 7. In einem Server

Ein `Client` lässt sich klonen: die Klone teilen sich eine Verbindung, also gehört er in den Zustand der Anwendung.
Mit [axum](https://github.com/tokio-rs/axum) (`cargo add axum`):

```rust
use axum::{extract::State, http::StatusCode, routing::get, Json, Router};
use lambdaorm_gateway::{Client, ErrorCode, Options};
use serde_json::Value;

async fn products(State(gw): State<Client>) -> Result<Json<Value>, (StatusCode, String)> {
    gw.execute("Products.map(p => ({ name: p.name, price: p.price })).page(1, 20)", (), None)
        .await
        .map(Json)
        .map_err(|e| match e.code {
            ErrorCode::Forbidden => (StatusCode::FORBIDDEN, "forbidden".into()),
            _ => (StatusCode::BAD_GATEWAY, e.to_string()),
        })
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let gw = Client::connect("", Options::new()).await?;
    let app = Router::new().route("/products", get(products)).with_state(gw);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    axum::serve(listener, app).await?;
    Ok(())
}
```

## Was er noch kann {#rust-more}

Die Optionen einer Abfrage, `QueryOptions`, haben seit 0.2.0 `include_null` und `include_empty`: seit dem Gateway
6.0.0 lässt ein Lesen die Eigenschaften weg, deren Wert `null`, `""` oder `[]` ist, und mit diesen bleiben sie erhalten
(`Some(&QueryOptions { include_null: Some(true), ..Default::default() })`; [die Optionen](index.md#options)).

Die Optionen von `connect`, als Builder: `Options::new().api_key(…)`, `.api_key_header(…)`, `.token(…)`,
`.token_fn(|| async { … })` (das Token eines Identitätsanbieters, bei jeder Anfrage abgefragt), `.header(…)`,
`.timeout(…)` (standardmäßig 30 s), `.stage(…)` und `.truncated_rows()` (MCP: die bei `mcp.maxRows` abgeschnittenen
Zeilen statt des Fehlers `Truncated`). Der Rest der API ist die von Node mit den Namen von Rust: `execute_script`,
`execute_queued`, `plan`, `metadata`, `queries`, `query`, `approval`, `whoami`, `gw.schema().search(…)`,
`gw.stage().export(…)`, `gw.general().health()`, … Ein Fehler ist ein `lambdaorm_gateway::Error` mit seinem `code`,
`name`, `status`, `db_code` und `suggestions`. Über eine `ws://`-Verbindung erfährt `subscribe` von den
[Änderungen der Daten](../data-gateway/Changes.md), und `on` empfängt die [Benachrichtigungen](../data-gateway/WebSocket.md#notifications):

```rust
let sub = gw
    .subscribe(SubscribeTarget::Entity("Orders".into()), |e| {
        println!("{} {:?}", e.kind, e.params.get("action")) // im Task, der den Socket liest: nicht blockieren
    })
    .await?;
// …
sub.unsubscribe().await?;
```

### Das Gateway, seine Typen und seine Dateien {#gateway-files}

Seit 0.4.0 das, was das Gateway 8 neben den Abfragen bereitstellt: `gw.general().ping()`, `gw.general().schemas()` (über eine Verbindung zur Wurzel des Gateways, `http://localhost:8080`), `gw.schema().typings()` und `gw.files()` (`list()`, `upload(entity, property, &FileUploadRequest { name, kind, size })`, `url(entity, property, key)`; `kind` ist der MIME-Typ, gesendet als `type`). Typings, Schemas und die Dateien gibt es über REST und
WebSocket; über MCP schlagen sie mit dem Code `unsupported` fehl ([die Operationen](index.md#gateway-files)).

```rust
let pong = gw.general().ping().await?;          // pong.message == "pong"
let typings = gw.schema().typings().await?;     // die TypeScript-Deklarationen der Domäne
let files = gw.files().list().await?;           // die Eigenschaften, die Dateien speichern
```

### Lesen im Streaming {#stream}

Seit 0.5.0 gibt `gw.stream(query, data, options)` einen `RowStream`: die Zeilen einer Abfrage Batch für Batch, so
wie das Gateway sie liest (`next_batch()`, oder `next_batch_as::<T>()` in einen Typ dekodiert; `None` am Ende), nie
das ganze Ergebnis im Speicher, je `QueryOptions::batch_size` Zeilen (1 bis 10 000). Ihn vor dem Ende fallen zu
lassen (drop) oder `close()` beendet das Lesen im Gateway.

```rust
let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut stream = gw
    .stream("Products.map(p => ({ name: p.name, price: p.price }))", json!({}), Some(&options))
    .await?;
while let Some(products) = stream.next_batch_as::<Product>().await? {
    for p in &products {
        println!("{} {:.2}", p.name, p.price);
    }
}
```

Es braucht ein Gateway 8.2 oder neuer, über REST (`POST /execute` mit `Accept: application/x-ndjson`) und WebSocket
(`query.stream`); über MCP schlägt es mit dem Code `unsupported` fehl. Nur Lesezugriffe: ein Schreibzugriff oder eine
Abfrage über mehrere Quellen schlägt mit dem Code `invalid` fehl (`StreamNotSupportedError`). Ein Fehler nach den
ersten Zeilen kommt in der Schleife, mit demselben Code wie bei einer Abfrage; ein vor seinem Ende abgebrochener
Stream hat den Code `transport` ([alle Clients](index.md#stream)).

Seit 0.5.0 fordert REST seine Antworten komprimiert an (`Accept-Encoding: gzip, br`, die Features `gzip` und `brotli` von `reqwest`) und entpackt sie: ein großes Ergebnis eines Gateways
mit `server.compression` (8.2) wird um ein Mehrfaches kleiner übertragen.
