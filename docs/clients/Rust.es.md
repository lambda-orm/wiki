# Cliente de Rust {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate
`lambdaorm_gateway`) es el mismo cliente en Rust: las mismas cadenas de conexión, los mismos cinco transportes, las
mismas operaciones y los mismos códigos de error, y pasa la misma suite de conformidad. Es `async`, sobre
[tokio](https://tokio.rs), y necesita Rust 1.80 o posterior; usa `reqwest` y `tokio-tungstenite` (con rustls) y
`serde_json`.

## Antes de empezar {#before-you-start}

Estos pasos usan el gateway de [Primeros pasos](../data-gateway/GettingStarted.md) (Northwind,
sus pasos 1 a 3: `docker compose up -d` y los datos importados):

| Transporte | Cadena de conexión | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | la opción por defecto |
| WebSocket | `ws://localhost:8083/` | una conexión para todas las operaciones; suscripciones y notificaciones |
| MCP | `mcp+http://localhost:8081/` | cuando solo está abierto el puerto del MCP |

El camino después del puerto es la **ruta del esquema**: `/` ahí, porque ese ejemplo sirve un solo esquema en la raíz;
en un gateway con varios, `http://gateway:8080/iot/v1`. Las credenciales son sus claves `reader-demo-key` (lee) y
`backend-demo-key` (también escribe).

## 1. Crear el proyecto {#rust-in-a-project}

```sh
cargo new shop && cd shop
```

## 2. Agregar el cliente

```sh
cargo add lambdaorm-data-gateway-client serde_json
cargo add serde --features derive
cargo add tokio --features macros,rt-multi-thread
```

## 3. Decir dónde está el gateway

Las mismas variables que en Node y Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Conectar, consultar, manejar los errores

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
    // "" toma DATA_GATEWAY_URL; la clave, DATA_GATEWAY_API_KEY (o Options::new().api_key(…))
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

## 5. Ejecutarlo

```sh
cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

y con la clave que escribe, la base rechaza la categoría repetida, con el mismo código en todas las bases:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`execute_as::<T>` decodifica el resultado en un tipo (un struct que deriva `Deserialize`, un `Vec` de ellos);
`execute` lo da como un `serde_json::Value`. `data` es cualquier cosa `Serialize`: `json!({ … })`, un struct propio,
o `()` para nada.

## 6. Otro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ cargo run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ cargo run    # MCP
```

## 7. En un servidor

Un `Client` se puede clonar: los clones comparten una conexión, así que va en el estado de la aplicación. Con
[axum](https://github.com/tokio-rs/axum) (`cargo add axum`):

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

## Qué más hace {#rust-more}

Las opciones de una consulta, `QueryOptions`, tienen desde 0.2.0 `include_null` e `include_empty`: desde el gateway 6.0.0
una lectura omite las propiedades cuyo valor es `null`, `""` o `[]`, y ellas las conservan
(`Some(&QueryOptions { include_null: Some(true), ..Default::default() })`; [las opciones](index.md#options)).

Las opciones de `connect`, como un builder: `Options::new().api_key(…)`, `.api_key_header(…)`, `.token(…)`,
`.token_fn(|| async { … })` (el token de un proveedor de identidad, pedido en cada petición), `.header(…)`,
`.timeout(…)` (30 s por defecto), `.stage(…)` y `.truncated_rows()` (MCP: las filas cortadas en `mcp.maxRows` en lugar
del error `Truncated`). El resto de la API es la de Node con los nombres de Rust: `execute_script`, `execute_queued`,
`plan`, `metadata`, `queries`, `query`, `approval`, `whoami`, `gw.schema().search(…)`, `gw.stage().export(…)`,
`gw.general().health()`, … Un error es un `lambdaorm_gateway::Error` con su `code`, `name`, `status`, `db_code` y
`suggestions`. Con una conexión `ws://`, `subscribe` se entera de los [cambios de los datos](../data-gateway/Changes.md) y `on` recibe
las [notificaciones](../data-gateway/WebSocket.md#notifications):

```rust
let sub = gw
    .subscribe(SubscribeTarget::Entity("Orders".into()), |e| {
        println!("{} {:?}", e.kind, e.params.get("action")) // en la tarea que lee el socket: no bloquearla
    })
    .await?;
// …
sub.unsubscribe().await?;
```

### El gateway, sus tipos y sus archivos {#gateway-files}

Desde 0.4.0, lo que el gateway 8 sirve además de las consultas: `gw.general().ping()`, `gw.general().schemas()` (en una conexión a la raíz del gateway, `http://localhost:8080`), `gw.schema().typings()` y `gw.files()` (`list()`, `upload(entity, property, &FileUploadRequest { name, kind, size })`, `url(entity, property, key)`; `kind` es el tipo MIME, enviado como `type`). Typings, schemas y los archivos están en REST y
WebSocket; en MCP fallan con el código `unsupported` ([las operaciones](index.md#gateway-files)).

```rust
let pong = gw.general().ping().await?;          // pong.message == "pong"
let typings = gw.schema().typings().await?;     // las declaraciones TypeScript del dominio
let files = gw.files().list().await?;           // las propiedades que guardan archivos
```

### Leer en streaming {#stream}

Desde 0.5.0, `gw.stream(query, data, options)` da un `RowStream`: las filas de una consulta de a un lote a medida
que el gateway las lee (`next_batch()`, o `next_batch_as::<T>()` decodificadas en un tipo; `None` al final), nunca el
resultado entero en memoria, `QueryOptions::batch_size` filas cada uno (de 1 a 10 000). Descartarlo (drop), o
`close()`, antes de su fin detiene la lectura en el gateway.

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

Necesita un gateway 8.2 o posterior, en REST (`POST /execute` con `Accept: application/x-ndjson`) y WebSocket
(`query.stream`); en MCP falla con el código `unsupported`. Solo lecturas: una escritura, o una consulta entre varias
fuentes, falla con el código `invalid` (`StreamNotSupportedError`). Un error después de las primeras filas llega en el
bucle, con el mismo código que el de una consulta; un stream cortado antes de su fin es el código `transport`
([todos los clientes](index.md#stream)).

Desde 0.5.0, REST pide sus respuestas comprimidas (`Accept-Encoding: gzip, br`, las features `gzip` y `brotli` de `reqwest`) y las descomprime: un resultado grande de un gateway con
`server.compression` (8.2) viaja varias veces más pequeño.
