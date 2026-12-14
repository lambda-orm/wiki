# Cliente Rust {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (0.8.0, crate
`lambdaorm_gateway`) é o cliente Rust do Data Gateway: a mesma API dos outros clientes, sobre todos os transportes,
`async` sobre o [tokio](https://tokio.rs). Precisa do Rust 1.80 ou posterior; suas dependências são `reqwest` e
`tokio-tungstenite` (com rustls), `serde`, `serde_json` e `url`.

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

## Passo a passo {#step-by-step}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind: `docker compose up -d`
e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

**1. O projeto.**

```sh
cargo new shop && cd shop
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

**2. Onde está o gateway**, no ambiente:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

**3. Conectar, consultar, tratar os erros.** `src/main.rs`:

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

**4. Executar.**

```sh
cargo run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida: `it
already exists`. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou `mcp+http://localhost:8081/` o mesmo código vai por
WebSocket ou MCP.

## Conectar {#connect}

`Client::connect(url, options)` dá um `Client` que pode ser clonado e usado por várias tarefas (os clones compartilham
a conexão); `close()` o fecha. `data` é qualquer coisa `Serialize` (`json!({ … })`, um struct, `()` para nada).

| `Options` | Ambiente | |
| --- | --- | --- |
| — | `DATA_GATEWAY_URL` | a string de conexão quando `connect` recebe `""` |
| `.api_key(key)` | `DATA_GATEWAY_API_KEY` | enviada como `X-Api-Key` |
| `.token(token)`, `.token_fn(…)` | `DATA_GATEWAY_TOKEN` | enviado como `Authorization: Bearer`; a função é consultada a cada requisição |
| `.basic(user, password)` | `DATA_GATEWAY_USER`, `DATA_GATEWAY_PASSWORD` | um usuário do gateway e sua senha, como `Authorization: Basic` |
| `.header(name, value)`, `.timeout(duration)`, `.stage(stage)` | | outro cabeçalho, o tempo de cada operação (30 s), o stage de cada consulta |
| `.traceparent(…)` | | o contexto W3C do trace de cada requisição |
| `.truncated_rows()` | | MCP: uma lista cortada em `mcp.maxRows` dá suas linhas em vez do erro `Truncated` |

## Consultas {#queries}

| | |
| --- | --- |
| `execute(query, data, options)` → `Value`, `execute_as::<T>(…)` | executa uma consulta: suas linhas, ou o que uma escrita responde |
| `execute_script(script, data, options)`, `execute_script_as::<T>` | um script de λORM em uma transação (`scripts.enabled`) |
| `queries()`, `query(name, data, options)`, `query_as::<T>` | as consultas nomeadas, e uma pelo seu nome |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | o que uma consulta executaria, leria, retornaria, precisaria e verificaria |
| `schema().entities()`, `.entity(name)`, `.search(text)`, `.describe(&[…])`, … | o schema como o gateway o carregou |
| `stage().exists(s)`, `.export(s)`, `.import(s, data)` | os dados de um stage |
| `general().version()`, `.health()`, `.ping()`, `.schemas()`, `schema().typings()`, `whoami()` | [o gateway](../index.md#gateway-files) |

## Repositórios {#repositories}

O [`dgw build -l rust`](../cli/index.md#build) escreve `model.rs` (um struct por entidade, com serde, e o metamodelo de cada
entidade para as consultas tipadas), um repositório por entidade e `mod.rs`. Um repositório é um `Repository::<T>`:
`insert`, `bulk_insert`, `update`, `merge`, `upsert`, `delete`, `bulk_delete`, `bulk_merge`, `list`, e `query()`, uma
consulta pelas suas cláusulas (`filter`, `include`, `having`, `map`, `sort`, `page`) que roda com `execute`,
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

O módulo `typed` monta as consultas com o metamodelo que o `dgw build -l rust` escreve: as propriedades e relações de
cada entidade são constantes, e uma comparação entre tipos diferentes, ou um campo de outra entidade em um filtro, não
compila. Os valores que uma consulta encontra vão para seus dados como variáveis (`_v1`, `_v2`…), nunca para o seu
texto; `var("name")` é uma variável dos seus dados. Um repositório as executa: `fetch` (suas linhas no modelo),
`fetch_as::<R>` (em um tipo próprio) e `count` (as linhas de uma escrita).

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

## Transações {#transactions}

`execute_script` executa um script de λORM em uma transação. Uma transação interativa (gateway ≥ 9.6,
`transactions.enabled` e a ação `transaction`) fica aberta entre chamadas, por REST, WebSocket e MCP: `transaction`
confirma quando o trabalho retorna `Ok` e desfaz diante de um erro; `begin` dá a `Transaction` para você fazer
`commit` ou `rollback`.

```rust
gw.transaction(None, |tx| async move {
    let category = tx.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await?;
    tx.execute("Products.insert()", json!({ "name": "Mate", "categoryId": category["id"], "price": 10 }), None).await?;
    Ok(())
})
.await?;
```

## Streams {#stream}

`stream(query, data, options)` dá um `RowStream` (REST e WebSocket): `next_batch()` ou `next_batch_as::<T>()` dão suas
linhas um lote por vez conforme o gateway as lê, `batch_size` linhas cada; descartá-lo ou `close()` antes do fim para a
leitura no gateway ([streaming](../index.md#stream)).

```rust
let options = QueryOptions { batch_size: Some(500), ..Default::default() };
let mut s = gw.stream("Orders.include(p => p.details)", (), Some(&options)).await?;
while let Some(orders) = s.next_batch_as::<Order>().await? {
    process(orders);
}
```

## Cliente de administração {#admin}

`lambdaorm_gateway::admin::AdminClient` é o cliente da porta `management`: sessões, workspaces, o `lambdaORM.yaml`, os
comandos de λORM como jobs (`command`, da sua prévia ao seu resultado), `build`, `structure`. Por REST por padrão, ou
pelo MCP de management com `with_transport(AdminTransport::Mcp)` ([o cliente de administração](../index.md#admin));
`tools()` e `call_tool(name, args)` nos dois. As ferramentas que escrevem precisam de `mcp.adminWrites: true` no
gateway: sem ele, `ErrorCode::Forbidden`.

```rust
let mut admin = AdminClient::new("http://localhost:9292")?.with_transport(AdminTransport::Mcp);
admin.login(Credential::api_key(&std::env::var("LAB_API_KEY")?, None), ClientInfo::default()).await?;   // always REST
let file = admin.read_schema("lab").await?;                                                             // admin_schema_get
let request = CommandRequest { stage: Some("default".into()), ..Default::default() };
let job = admin.command("lab", "push", &request, RunRequest::default()).await?;
admin.logout().await?;
```

## Erros {#errors}

Toda operação que falha retorna um `lambdaorm_gateway::Error`, com um `code` que é o mesmo em todos os transportes
([os códigos](../index.md#errors)): `e.is(ErrorCode::Unique)`; `name`, `status`, `db_code`, `category`, `entity`,
`action` e `suggestions` dizem mais. `code.as_str()` é o código como os outros clientes o escrevem.

## Labs {#labs}

Os [labs de Rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust):

| Lab | |
| --- | --- |
| [Basic](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/01-basic) | `dgw build`, inserir e consultar no modelo |
| [Queries](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/02-queries) | include, sort, page, map, agregados, variáveis |
| [Repository](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/03-repository) | os repositórios que o `dgw build` escreve |
| [Repository query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/04-repository-query) | as consultas de um repositório pelas suas cláusulas |
| [Transaction](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/05-transaction) | várias escritas em um script |
| [Typed query](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/06-typed-query) | o metamodelo `Countries`, verificado pelo compilador |
| [Fetch and read](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/10-fetch) | os bancos de dados frente ao schema |
| [Pull](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/11-pull) | o schema a partir dos bancos de dados |
| [Introspect](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/12-introspect) | o schema a partir de um arquivo de dados |
| [Incorporate](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust/13-incorporate) | o schema, as tabelas e os dados a partir de um arquivo de dados |
