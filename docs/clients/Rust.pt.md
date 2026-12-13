# Cliente Rust {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate
`lambdaorm_gateway`) é o mesmo cliente em Rust: as mesmas strings de conexão, os mesmos cinco transportes, as mesmas
operações e os mesmos códigos de erro, e passa na mesma suíte de conformidade. É `async`, sobre
[tokio](https://tokio.rs), e precisa de Rust 1.80 ou posterior; usa `reqwest` e `tokio-tungstenite` (com rustls) e
`serde_json`.

## Antes de começar {#before-you-start}

Estes passos usam o gateway de [Primeiros passos](../data-gateway/GettingStarted.md)
(Northwind, seus passos 1 a 3: `docker compose up -d` e os dados importados):

| Transporte | String de conexão | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | a escolha padrão |
| WebSocket | `ws://localhost:8083/` | uma conexão para todas as operações; assinaturas e notificações |
| MCP | `mcp+http://localhost:8081/` | quando só a porta do MCP está aberta |

O caminho depois da porta é a **rota do esquema**: `/` ali, porque esse exemplo serve um só esquema na raiz; num gateway
com vários, `http://gateway:8080/iot/v1`. As credenciais são suas chaves `reader-demo-key` (lê) e `backend-demo-key`
(também grava).

## 1. Criar o projeto {#rust-in-a-project}

```sh
cargo new shop && cd shop
```

## 2. Adicionar o cliente

```sh
cargo add lambdaorm-data-gateway-client serde_json
cargo add serde --features derive
cargo add tokio --features macros,rt-multi-thread
```

## 3. Dizer onde está o gateway

As mesmas variáveis que em Node e Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

## 4. Conectar, consultar, tratar os erros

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
    // "" usa DATA_GATEWAY_URL; a chave, DATA_GATEWAY_API_KEY (ou Options::new().api_key(…))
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

## 5. Executar

```sh
cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

e com a chave que grava, o banco recusa a categoria repetida, com o mesmo código em todos os bancos:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key cargo run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`execute_as::<T>` decodifica o resultado num tipo (um struct que deriva `Deserialize`, um `Vec` deles); `execute` o
dá como um `serde_json::Value`. `data` é qualquer coisa `Serialize`: `json!({ … })`, um struct seu, ou `()` para
nada.

## 6. Outro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ cargo run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ cargo run    # MCP
```

## 7. Num servidor

Um `Client` pode ser clonado: os clones compartilham uma conexão, então ele vai no estado da aplicação. Com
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

## O que mais faz {#rust-more}

As opções de uma consulta, `QueryOptions`, têm desde a 0.2.0 `include_null` e `include_empty`: desde o gateway 6.0.0
uma leitura omite as propriedades cujo valor é `null`, `""` ou `[]`, e elas as mantêm
(`Some(&QueryOptions { include_null: Some(true), ..Default::default() })`; [as opções](index.md#options)).

As opções de `connect`, como um builder: `Options::new().api_key(…)`, `.api_key_header(…)`, `.token(…)`,
`.token_fn(|| async { … })` (o token de um provedor de identidade, pedido a cada requisição), `.header(…)`,
`.timeout(…)` (30 s por padrão), `.stage(…)` e `.truncated_rows()` (MCP: as linhas cortadas em `mcp.maxRows` em vez do
erro `Truncated`). O resto da API é o do Node com os nomes de Rust: `execute_script`, `execute_queued`, `plan`,
`metadata`, `queries`, `query`, `approval`, `whoami`, `gw.schema().search(…)`, `gw.stage().export(…)`,
`gw.general().health()`, … Um erro é um `lambdaorm_gateway::Error` com seu `code`, `name`, `status`, `db_code` e
`suggestions`. Com uma conexão `ws://`, `subscribe` fica sabendo das [mudanças dos dados](../data-gateway/Changes.md) e `on` recebe as
[notificações](../data-gateway/WebSocket.md#notifications):

```rust
let sub = gw
    .subscribe(SubscribeTarget::Entity("Orders".into()), |e| {
        println!("{} {:?}", e.kind, e.params.get("action")) // na tarefa que lê o socket: não bloqueá-la
    })
    .await?;
// …
sub.unsubscribe().await?;
```

### O gateway, seus tipos e seus arquivos {#gateway-files}

Desde a 0.4.0, o que o gateway 8 serve além das consultas: `gw.general().ping()`, `gw.general().schemas()` (numa conexão à raiz do gateway, `http://localhost:8080`), `gw.schema().typings()` e `gw.files()` (`list()`, `upload(entity, property, &FileUploadRequest { name, kind, size })`, `url(entity, property, key)`; `kind` é o tipo MIME, enviado como `type`). Os tipos, os esquemas e os arquivos estão em REST e
WebSocket; em MCP falham com o código `unsupported` ([as operações](index.md#gateway-files)).

```rust
let pong = gw.general().ping().await?;          // pong.message == "pong"
let typings = gw.schema().typings().await?;     // as declarações TypeScript do domínio
let files = gw.files().list().await?;           // as propriedades que guardam arquivos
```

### Ler em streaming {#stream}

Desde a 0.5.0, `gw.stream(query, data, options)` dá um `RowStream`: as linhas de uma consulta um lote de cada vez,
à medida que o gateway as lê (`next_batch()`, ou `next_batch_as::<T>()` decodificadas num tipo; `None` no fim),
nunca o resultado inteiro em memória, `QueryOptions::batch_size` linhas cada um (de 1 a 10 000). Descartá-lo (drop),
ou `close()`, antes do fim interrompe a leitura no gateway.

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

Precisa de um gateway 8.2 ou posterior, em REST (`POST /execute` com `Accept: application/x-ndjson`) e WebSocket
(`query.stream`); em MCP falha com o código `unsupported`. Só leituras: uma escrita, ou uma consulta entre várias
fontes, falha com o código `invalid` (`StreamNotSupportedError`). Um erro depois das primeiras linhas chega no laço,
com o mesmo código que o de uma consulta; um stream cortado antes do fim é o código `transport`
([todos os clientes](index.md#stream)).

Desde a 0.5.0, o REST pede as respostas comprimidas (`Accept-Encoding: gzip, br`, as features `gzip` e `brotli` do `reqwest`) e as descomprime: um resultado grande de um gateway com
`server.compression` (8.2) viaja várias vezes menor.
