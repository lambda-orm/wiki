# Cliente de Rust {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate `lambdaorm_gateway`)
es el cliente de Rust del Data Gateway: la misma API que los otros clientes, sobre todos los transportes, `async` sobre
[tokio](https://tokio.rs). El esquema de la cadena de conexión elige REST, WebSocket o MCP, y la misma consulta da el
mismo resultado, y el mismo error el mismo código, use el que use.

## Instalación {#install}

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

```rust
use lambdaorm_gateway::{Client, ErrorCode, Options};
```

- **Rust 1.80 o posterior**, sobre tokio. Sus dependencias: `reqwest` y `tokio-tungstenite` (con rustls), `serde`,
  `serde_json`, `url`, `futures-util`.
- **Versión 0.10.0** (`lambdaorm_gateway::VERSION`), en [crates.io](https://crates.io/crates/lambdaorm-data-gateway-client),
  su API en [docs.rs](https://docs.rs/lambdaorm-data-gateway-client).
- El crate tiene el cliente (`Client`, `Repository`, `Transaction`, `RowStream`, `Error`…) y dos módulos:
  `lambdaorm_gateway::typed` (las [consultas tipadas](Repositories.md#typed)) y `lambdaorm_gateway::admin` (la
  [administración](Admin.md) del gateway).

## Compatibilidad con el gateway {#compatibility}

El Data Gateway está escrito en Rust (9.x, imagen `flaviorita/data-gateway`), con λORM, también en Rust, como motor.
Las consultas tipadas del cliente son el constructor de expresiones de ese λORM, con la misma API. Algunas operaciones
necesitan una versión del gateway:

| Operación | Gateway |
| --- | --- |
| `execute`, `execute_script`, consultas con nombre, el esquema, `plan`, `metadata`… | cualquiera |
| `stream` (lectura en streaming) | ≥ 8.2 |
| Transacciones interactivas, `dgw build -l rust` y las consultas tipadas, `traceparent`, `whoami` por WebSocket y MCP | ≥ 9.6 (cliente ≥ 0.6.0) |
| La administración por MCP | ≥ 9.6 (cliente ≥ 0.8.0) |

Desde la 9.8 el gateway sirve las suscripciones y las notificaciones (`subscribe`, `on`, por WebSocket), los archivos
(`files()`, por REST y WebSocket) y los cinco transportes, también `mcp+sse://` y `mcp+ws://`. Lo que todavía no hace
responde 501, y el cliente lo da como error: las consultas encoladas (`execute_queued`) y las aprobaciones (`approval`).

## Un primer programa {#first-program}

Estos pasos usan el gateway de [Primeros pasos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
y los datos importados). Sus claves son `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

**1. El proyecto.**

```sh
cargo new shop && cd shop
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

**2. Dónde está el gateway**, en el entorno:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, tratar los errores.** `src/main.rs`:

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
    // "" toma DATA_GATEWAY_URL; la clave, DATA_GATEWAY_API_KEY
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
        Err(e) if e.is(ErrorCode::Unique) => println!("ya existe"),
        Err(e) => println!("{}: {}", e.code.as_str(), e),
        Ok(_) => {}
    }
    gw.close().await;
    Ok(())
}
```

**4. Ejecutarlo.**

```sh
cargo run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Con `DATA_GATEWAY_API_KEY=backend-demo-key` la escritura llega a la base de datos, que rechaza la categoría repetida:
`ya existe`. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o `mcp+http://localhost:8081/` el mismo código va por
WebSocket o MCP.

## La API de un vistazo {#api}

| | |
| --- | --- |
| `Client::connect(url, Options)`, `close`, `transport` | [la conexión](Connection.md) |
| `execute`, `execute_as::<T>`, `execute_script`, `execute_script_as::<T>`, `queries`, `query`, `query_as::<T>` | [consultas y scripts](Queries.md) |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | [lo que hace una consulta, sin ejecutarla](Queries.md#metadata) |
| `schema()`, `stage()`, `general()`, `whoami` | [el esquema, los stages, el gateway](Queries.md#schema) |
| `stream` → `RowStream`, `files()`, `subscribe`, `on` | [streams, archivos y notificaciones](Streams.md) |
| `Repository<T>`, `Query<T>`, module `typed` | [repositorios y consultas tipadas](Repositories.md) |
| `transaction`, `begin` → `Transaction` | [transacciones](Transactions.md) |
| módulo `admin` | [la administración](Admin.md) |
| `Error`, `ErrorCode`, `Result<T>` | [errores](Errors.md) |

## Esta sección {#section}

- [Conexión](Connection.md): la cadena de conexión, los transportes, las credenciales, las opciones, el ciclo de vida.
- [Consultas](Queries.md): consultas con sus datos, resultados, opciones, metadatos, consultas con nombre, scripts, el
  esquema.
- [Streams y archivos](Streams.md): la lectura en streaming, los archivos de las propiedades, las notificaciones.
- [Repositorios y consultas tipadas](Repositories.md): `dgw build -l rust`, el modelo, los repositorios, el metamodelo.
- [Transacciones](Transactions.md): transacciones interactivas y scripts.
- [Administración](Admin.md): el módulo `admin`, por REST o por el MCP de management.
- [Errores](Errors.md): los códigos, los campos de un error, qué reintentar.
- [Comparación](Comparison.md): los tiempos contra Diesel y SeaORM, y cómo se escribe cada consulta.
- [Labs](Labs.md): los diez labs de Rust, paso a paso.

## Pruebas {#tests}

```sh
cargo test                        # sin gateway
cargo run --example conformance   # la suite de conformidad (packages/conformance) en cada transporte, contra un gateway real
```

Cada caso de la [suite de conformidad](../index.md#conformance) se ejecuta con este cliente en cada transporte.
