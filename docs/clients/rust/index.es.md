# Cliente de Rust {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (0.8.0, crate
`lambdaorm_gateway`) es el cliente de Rust del Data Gateway: la misma API que los otros clientes, sobre todos los
transportes, `async` sobre [tokio](https://tokio.rs). Necesita Rust 1.80 o posterior; sus dependencias son `reqwest` y
`tokio-tungstenite` (con rustls), `serde`, `serde_json` y `url`.

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

## Paso a paso {#step-by-step}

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

**3. Conectar, consultar, manejar los errores.** `src/main.rs`:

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
`it already exists`. Con `DATA_GATEWAY_URL=ws://localhost:8083/` o `mcp+http://localhost:8081/` el mismo código va por
WebSocket o MCP.

## Conectar {#connect}

`Client::connect(url, options)` da un `Client` que se puede clonar y usar desde varias tareas (los clones comparten la
conexión); `close()` lo cierra. `data` es cualquier cosa `Serialize` (`json!({ … })`, un struct, `()` para nada).

| `Options` | Entorno | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | la cadena de conexión cuando `connect` recibe `""` |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `.token(token)`, `.token_fn(…)` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; la función se consulta en cada petición |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | un usuario del gateway y su contraseña, como `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | otra cabecera, el tiempo de cada operación (30 s), el stage de cada consulta |
| `.traceparent(…)` | | el contexto W3C de la traza de cada petición |
| `.truncated_rows()` | | MCP: una lista cortada en `mcp.maxRows` da sus filas en lugar del error `Truncated` |

## Consultas {#queries}

| | |
| --- | --- |
| `execute(query, data, options)` → `Value`, `execute_as::<T>(…)` | ejecuta una consulta: sus filas, o lo que responde una escritura |
| `execute_script(script, data, options)`, `execute_script_as::<T>` | un script de λORM en una transacción (`scripts.enabled`) |
| `queries()`, `query(name, data, options)`, `query_as::<T>` | las consultas con nombre, y una por su nombre |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | lo que una consulta ejecutaría, leería, devolvería, necesitaría y comprobaría |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(&[…])`, … | el schema tal como lo cargó el gateway |
| `stage().exists(s)`, `.export(s)`, `.import(s, data)` | los datos de un stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [el gateway](../index.md#gateway-files) |

## Repositorios {#repositories}

[`dgw build -l rust`](../cli/index.md#build) escribe `model.rs` (un struct por entidad, con serde, y el metamodelo de cada
entidad para las consultas tipadas), un repositorio por entidad y `mod.rs`. Un repositorio es un `Repository::<T>`:
`insert`, `bulk_insert`, `update`, `merge`, `upsert`, `delete`, `bulk_delete`, `bulk_merge`, `list`, y `query()`, una
consulta por sus cláusulas (`filter`, `include`, `having`, `map`, `sort`, `page`) que se ejecuta con `execute`,
`execute_as::<R>`, `list`, `first`, `delete_all`, `update_all`.

```sh
dgw build -l rust --out src/domain    # model.rs, country_repository.rs, state_repository.rs, mod.rs
```

```rust
let countries = CountryRepository::new(&client);
countries.insert(&country, &["p => p.states"]).await?;
let argentina = countries.query().filter("p => p.iso3 == iso3").include("p => p.states").first(json!({ "iso3": "ARG" })).await?;
let page = countries.query().sort("p => p.name").page(1, 20).list(json!({})).await?;
```

## Consultas tipadas {#typed}

El módulo `typed` construye las consultas con el metamodelo que escribe `dgw build -l rust`: las propiedades y
relaciones de cada entidad son constantes, y una comparación entre tipos distintos, o un campo de otra entidad en un
filtro, no compila. Los valores que encuentra una consulta van a sus datos como variables (`_v1`, `_v2`…), nunca a su
texto; `var("name")` es una variable de tus datos. Un repositorio las ejecuta: `fetch` (sus filas en el modelo),
`fetch_as::<R>` (en un tipo propio) y `count` (las filas de una escritura).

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

## Transacciones {#transactions}

`execute_script` ejecuta un script de λORM en una transacción. Una transacción interactiva (gateway ≥ 9.6,
`transactions.enabled` y la acción `transaction`) queda abierta entre llamadas, por REST, WebSocket y MCP:
`transaction` confirma cuando el trabajo devuelve `Ok` y revierte ante un error; `begin` da la `Transaction` para hacer
`commit` o `rollback` uno mismo.

```rust
gw.transaction(None, |tx| async move {
    let category = tx.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
    tx.execute("Products.insert()", json!({ "name": "Mate", "categoryId": category["id"], "price": 10 }), None).await?;
    Ok(())
})
.await?;
```

## Streams {#stream}

`stream(query, data, options)` da un `RowStream` (REST y WebSocket): `next_batch()` o `next_batch_as::<T>()` dan sus
filas de a un lote a medida que el gateway las lee, `batch_size` filas cada uno; soltarlo o `close()` antes del final
detiene la lectura en el gateway ([streaming](../index.md#stream)).

```rust
let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

## Cliente de administración {#admin}

`lambdaorm_gateway::admin::AdminClient` es el cliente del puerto `management`: sesiones, workspaces, el
`lambdaORM.yaml`, los comandos de λORM como jobs (`command`, de su vista previa a su resultado), `build`, `structure`.
Por REST por defecto, o por el MCP de management con `with_transport(AdminTransport::Mcp)`
([el cliente de administración](../index.md#admin)); `tools()` y `call_tool(name, args)` en ambos. Las herramientas que
escriben necesitan `mcp.adminWrites: true` en el gateway: sin él, `ErrorCode::Forbidden`.

```rust
let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo::default()).await?;   // always REST
let file = admin.read_schema("lab").await?;                                                             // admin_schema_get
let request = CommandRequest { stage: Some("default".into()), ..Default::default() };
let job = admin.command("lab", "push", &request, RunRequest::default()).await?;
admin.logout().await?;
```

## Errores {#errors}

Toda operación que falla devuelve un `lambdaorm_gateway::Error`, con un `code` que es el mismo en todos los
transportes ([los códigos](../index.md#errors)): `e.is(ErrorCode::Unique)`; `name`, `status`, `db_code`, `category`,
`entity`, `action` y `suggestions` dicen más. `code.as_str()` es el código como lo escriben los otros clientes.

## Labs {#labs}

Los [labs de Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) | `dgw build`, insertar y consultar en el modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) | include, sort, page, map, agregados, variables |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) | los repositorios que escribe `dgw build` |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) | las consultas de un repositorio por sus cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) | varias escrituras en un script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) | el metamodelo `Countries`, comprobado por el compilador |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) | las bases de datos frente al schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) | el schema desde las bases de datos |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) | el schema desde un archivo de datos |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) | el schema, las tablas y los datos desde un archivo de datos |
