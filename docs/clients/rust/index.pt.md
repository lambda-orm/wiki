# Cliente Rust {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate `lambdaorm_gateway`)
é o cliente Rust do Data Gateway: a mesma API dos outros clientes, sobre todos os transportes, `async` sobre
[tokio](https://tokio.rs). O esquema da string de conexão escolhe REST, WebSocket ou MCP, e a mesma consulta dá o mesmo
resultado, e o mesmo erro o mesmo código, qualquer que seja o usado.

## Instalação {#install}

```sh
cargo add lambdaorm-data-gateway-client serde_json tokio --features tokio/full
cargo add serde --features derive
```

```rust
use lambdaorm_gateway::{Client, ErrorCode, Options};
```

- **Rust 1.80 ou posterior**, sobre tokio. Suas dependências: `reqwest` e `tokio-tungstenite` (com rustls), `serde`,
  `serde_json`, `url`, `futures-util`.
- **Versão 0.11.0** (`lambdaorm_gateway::VERSION`), no [crates.io](https://crates.io/crates/lambdaorm-data-gateway-client),
  sua API no [docs.rs](https://docs.rs/lambdaorm-data-gateway-client).
- O crate tem o cliente (`Client`, `Repository`, `Transaction`, `RowStream`, `Error`…) e dois módulos:
  `lambdaorm_gateway::typed` (as [consultas tipadas](Repositories.md#typed)) e `lambdaorm_gateway::admin` (a
  [administração](Admin.md) do gateway).

## Compatibilidade com o gateway {#compatibility}

O Data Gateway é escrito em Rust (9.x, imagem `flaviorita/data-gateway`), com o λORM, também em Rust, como motor. As
consultas tipadas do cliente são o construtor de expressões desse λORM, com a mesma API. Algumas operações precisam de
uma versão do gateway:

| Operação | Gateway |
| --- | --- |
| `execute`, `execute_script`, consultas nomeadas, o schema, `plan`, `metadata`… | qualquer |
| `stream` (leitura em streaming) | ≥ 8.2 |
| Transações interativas, `dgw build -l rust` e as consultas tipadas, `traceparent`, `whoami` por WebSocket e MCP | ≥ 9.6 (cliente ≥ 0.6.0) |
| A administração por MCP | ≥ 9.6 (cliente ≥ 0.8.0) |

Desde a 9.8 o gateway serve as assinaturas e as notificações (`subscribe`, `on`, por WebSocket), os arquivos (`files()`,
por REST e WebSocket) e os cinco transportes, também `mcp+sse://` e `mcp+ws://`. O que ainda não faz responde 501, e o
cliente o devolve como erro: as consultas enfileiradas (`execute_queued`) e as aprovações (`approval`).

## Um primeiro programa {#first-program}

Estes passos usam o gateway de [Primeiros passos](../../data-gateway/GettingStarted.md) (Northwind:
`docker compose up -d` e os dados importados). Suas chaves são `reader-demo-key` (lê) e `backend-demo-key` (também
escreve).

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
    // "" pega DATA_GATEWAY_URL; a chave, DATA_GATEWAY_API_KEY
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
        Err(e) if e.is(ErrorCode::Unique) => println!("já existe"),
        Err(e) => println!("{}: {}", e.code.as_str(), e),
        Ok(_) => {}
    }
    gw.close().await;
    Ok(())
}
```

**4. Executá-lo.**

```sh
cargo run
```

```text
Côte de Blaye 263.5
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

Com `DATA_GATEWAY_API_KEY=backend-demo-key` a escrita chega ao banco de dados, que recusa a categoria repetida:
`já existe`. Com `DATA_GATEWAY_URL=ws://localhost:8083/` ou `mcp+http://localhost:8081/` o mesmo código vai por
WebSocket ou MCP.

## A API num relance {#api}

| | |
| --- | --- |
| `Client::connect(url, Options)`, `close`, `transport` | [a conexão](Connection.md) |
| `execute`, `execute_as::<T>`, `execute_script`, `execute_script_as::<T>`, `queries`, `query`, `query_as::<T>` | [consultas e scripts](Queries.md) |
| `plan`, `metadata`, `model`, `parameters`, `constraints` | [o que uma consulta faz, sem executá-la](Queries.md#metadata) |
| `schema()`, `stage()`, `general()`, `whoami` | [o schema, os stages, o gateway](Queries.md#schema) |
| `stream` → `RowStream`, `files()`, `subscribe`, `on` | [streams, arquivos e notificações](Streams.md) |
| `Repository<T>`, `Query<T>`, module `typed` | [repositórios e consultas tipadas](Repositories.md) |
| `transaction`, `begin` → `Transaction` | [transações](Transactions.md) |
| módulo `admin` | [a administração](Admin.md) |
| `Error`, `ErrorCode`, `Result<T>` | [erros](Errors.md) |

## Esta seção {#section}

- [Conexão](Connection.md): a string de conexão, os transportes, as credenciais, as opções, o ciclo de vida.
- [Consultas](Queries.md): consultas com seus dados, resultados, opções, metadados, consultas nomeadas, scripts, o
  schema.
- [Streams e arquivos](Streams.md): a leitura em streaming, os arquivos das propriedades, as notificações.
- [Repositórios e consultas tipadas](Repositories.md): `dgw build -l rust`, o modelo, os repositórios, o metamodelo.
- [Transações](Transactions.md): transações interativas e scripts.
- [Administração](Admin.md): o módulo `admin`, por REST ou pelo MCP de management.
- [Erros](Errors.md): os códigos, os campos de um erro, o que repetir.
- [Comparação](Comparison.md): os tempos contra Diesel e SeaORM, e como cada consulta é escrita.
- [Labs](Labs.md): os dez labs de Rust, passo a passo.

## Testes {#tests}

```sh
cargo test                        # sem gateway
cargo run --example conformance   # a suíte de conformidade (packages/conformance) em cada transporte, contra um gateway real
```

Cada caso da [suíte de conformidade](../index.md#conformance) roda com este cliente em cada transporte.
