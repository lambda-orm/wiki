# Erros {#errors}

Cada operação que falha devolve um `lambdaorm_gateway::Error` (`lambdaorm_gateway::Result<T>` é `Result<T, Error>`).
Seu `code` é o mesmo em todos os transportes e em todos os clientes do Data Gateway: decida por ele, não pela
mensagem.

```rust
use lambdaorm_gateway::ErrorCode;

match gw.execute("Categories.insert()", json!({ "name": "Beverages" }), None).await {
    Err(e) if e.is(ErrorCode::Unique) => println!("já existe"),
    Err(e) => println!("{} {:?} {} {:?} {:?}", e.code, e.name, e.status, e.db_code, e.suggestions),
    Ok(inserted) => println!("{inserted}"),
}
```

`Error` implementa `std::error::Error` e `Display` (`<code> (<name>): <message>`), então `?` o leva a um
`Box<dyn std::error::Error>`. É `Clone` e `Debug`.

## Os códigos {#codes}

| `ErrorCode` | `as_str()` | Quando |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 ou 422: a consulta, o modelo ou um valor está errado (`SchemaError`, `SintaxisError`, `ValidationError`…); dados que não são JSON; um stream de uma escrita; uma transação já terminada; uma string de conexão inválida |
| `Unauthorized` | `unauthorized` | 401: sem credencial, ou uma errada ou expirada |
| `Forbidden` | `forbidden` | 403: falta a permissão à credencial (o papel, a ação, `mcp.adminWrites`) |
| `NotFound` | `not_found` | 404: um nome que o schema não tem, uma transação que não existe, ou o `throw { status: 404 }` de um script |
| `Unique` | `unique` | 409: o banco de dados recusou uma chave única repetida |
| `ForeignKey` | `foreign_key` | 409: o banco de dados recusou uma chave estrangeira |
| `Conflict` | `conflict` | qualquer outro 409 |
| `Timeout` | `timeout` | 408 ou 504, ou se esgotou o timeout da conexão (`.timeout`, `?timeout=`) |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: requisições demais, ou transações abertas demais |
| `Unavailable` | `unavailable` | 503: o schema não está pronto (está carregando, ou falhou ao carregar) |
| `Internal` | `internal` | qualquer outro status (um 500, um 412, um 501 do que ainda não está disponível); um resultado que não se decodifica em `T` |
| `Truncated` | `truncated` | MCP: a lista foi cortada em `mcp.maxRows` ([`.truncated_rows()`](Connection.md#options)) |
| `Unsupported` | `unsupported` | a operação não existe nesse transporte (`stream` e `files()` no MCP, `subscribe` e `on` fora do WebSocket, `general().schemas()` no MCP); no `admin`, `send` por MCP ou uma rota de management que responde 501 |
| `Transport` | `transport` | a conexão falhou: recusada, fechada, um handshake recusado, um stream cortado |

`ErrorCode::of(status, db_code)` dá o código de um status (e, para um 409, do código do banco de dados), como o cliente
o decide. `ErrorCode` é `Serialize`/`Deserialize` em snake case, como `as_str()`.

## Os campos {#fields}

| Campo | |
| --- | --- |
| `code` | o código da tabela |
| `name` | `Option<String>`: o nome que o gateway deu ao erro: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `status` | `u16`: o status HTTP com que o gateway o responde (também por WebSocket e MCP); 0 quando não há |
| `message` | o que aconteceu, para uma pessoa |
| `db_code` | `Option<String>`: o código do banco de dados, para um erro do banco (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `category` | `Option<String>`: que tipo de falha do banco de dados é, a mesma para todos os dialetos (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `entity`, `action` | `Option<String>`: a entidade e o que a sentença que falhou fazia (`insert`, `update`, `delete`, `select`) |
| `suggestions` | `Vec<Suggestion { name, did_you_mean }>`: para um nome da consulta que não existe, os mais próximos |
| `transport`, `operation` | `Option`: onde aconteceu (`Transport::Http`, `Transport::WebSocket`…) e a operação (`execute`, `plan`…) |

```rust
if let Err(e) = gw.execute("Products.filter(p => p.nme == 'Chai')", (), None).await {
    for s in &e.suggestions {
        println!("{}? você quis dizer {:?}", s.name, s.did_you_mean);
    }
}
```

## Limites de tempo {#timeouts}

Cada operação é limitada pelo timeout da conexão (`Options::timeout`, 30 s por padrão, ou `?timeout=<ms>`): passado,
`ErrorCode::Timeout`. Uma requisição que o próprio gateway cortou responde 408 ou 504: o mesmo código. Para um limite
mais curto numa chamada, envolva-a em `tokio::time::timeout`; descartar o future abandona a requisição do lado do
cliente.

## Repetições {#retries}

O cliente não repete: uma operação é enviada uma vez, e uma escrita pode ter sido feita mesmo que sua resposta tenha se
perdido. O que vale a pena repetir, e só quando a operação pode ser repetida sem risco (uma leitura, ou uma escrita
idempotente):

| | |
| --- | --- |
| `Unavailable` | o schema está carregando: espere e repita |
| `RateLimited` | espere mais a cada vez |
| `Timeout`, `Transport` | repita uma leitura; para uma escrita, verifique antes se foi feita |
| `category` `deadlock`, `serialization`, `lock_timeout` | o banco de dados abandonou a transação: repita-a inteira (o script, ou o trabalho de `transaction`) |

Nunca repita `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `Conflict`: a mesma
requisição recebe a mesma resposta.

```rust
use std::time::Duration;
use lambdaorm_gateway::{Error, ErrorCode};

async fn with_retry<T, F, Fut>(mut call: F) -> Result<T, Error>
where
    F: FnMut() -> Fut,
    Fut: std::future::Future<Output = Result<T, Error>>,
{
    let mut attempt = 1u32;
    loop {
        match call().await {
            Err(e) if attempt < 4
                && (matches!(e.code, ErrorCode::Unavailable | ErrorCode::RateLimited)
                    || matches!(e.category.as_deref(), Some("deadlock" | "serialization"))) =>
            {
                tokio::time::sleep(Duration::from_millis(200 * u64::from(attempt * attempt))).await;
                attempt += 1;
            }
            other => return other,
        }
    }
}

let products = with_retry(|| gw.execute("Products.page(1, 10)", (), None)).await?;
```

## MCP {#mcp}

No MCP um erro chega como o resultado de uma ferramenta marcado `isError`, com seu nome, status e código no seu
`structuredContent`: o cliente o lê no mesmo `Error`. Um erro JSON-RPC do servidor é `Unauthorized` quando não está
autenticado e `Invalid` nos outros casos (uma ferramenta desconhecida, argumentos inválidos).

Os códigos de todos os clientes, e os status de cada transporte: [Clientes](../index.md#errors).
