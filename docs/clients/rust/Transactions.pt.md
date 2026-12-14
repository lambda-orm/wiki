# Transações {#transactions}

Duas formas de escrever várias coisas, tudo ou nada:

| | Uma chamada | Várias chamadas |
| --- | --- | --- |
| | **um script** de λORM, que o gateway executa em uma transação | **uma transação interativa**, aberta entre chamadas |
| O gateway precisa de | `scripts.enabled` | gateway ≥ 9.6, `transactions.enabled` e a ação `transaction` para o papel |
| Em Rust | `execute_script`, `execute_script_as::<T>` | `transaction`, `begin`, `Transaction` |
| Quando | a lógica cabe no λORM: sem idas e voltas, nada retido entre chamadas | o programa decide entre as escritas (lê, verifica, chama outra coisa) |

## Transações interativas {#interactive}

```rust
pub async fn transaction<T, F, Fut>(&self, options: Option<&TransactionOptions>, work: F) -> Result<T>
where
    F: FnOnce(Arc<Transaction>) -> Fut,
    Fut: Future<Output = Result<T>>,
pub async fn begin(&self, options: Option<&TransactionOptions>) -> Result<Transaction>
```

`transaction` executa `work` em uma transação: faz **commit** quando `work` devolve `Ok` (e responde seu valor), e
**rollback** quando devolve um `Err` (esse erro é devolvido). O que roda nela vê o que ela escreveu.

```rust
let inserted = gw
    .transaction(None, |tx| async move {
        tx.execute("Countries.insert().include(p => p.states)", &country, None).await?;
        // vê o insert, antes do commit
        let countries: Vec<Country> = tx
            .execute_as("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", json!({ "iso3": "ARG" }), None)
            .await?;
        // um Err aqui (o `?` de um execute que falhou) desfaz o insert
        tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
            json!({ "iso3": "ARG", "name": "Argentina!" }), None).await?;
        Ok(countries)
    })
    .await?;
```

`begin` dá a `Transaction` para você terminá-la. Ela retém uma conexão do banco de dados no gateway: termine-a sempre.
Descartá-la sem `commit` nem `rollback` a deixa aberta no gateway até seu `idleTimeout`.

```rust
use lambdaorm_gateway::TransactionOptions;

let tx = gw.begin(Some(&TransactionOptions { stage: Some("default".into()), ..Default::default() })).await?;
match tx.execute("Categories.insert()", json!({ "name": "Drinks" }), None).await {
    Ok(_) => tx.commit().await?,
    Err(e) => {
        tx.rollback().await?;
        return Err(e.into());
    }
}
```

| `Transaction` | |
| --- | --- |
| `execute(query, data, options)` | uma consulta na transação |
| `execute_as::<T>(query, data, options)` | o mesmo, decodificado em `T` |
| `execute_script(script, data, options)` | um script na transação (`scripts.enabled`) |
| `commit()` | a torna durável, e a termina |
| `rollback()` | a desfaz, e a termina; nada se já terminou |
| `ended()` | se foi feito commit ou rollback |
| `id()`, `stage()`, `view()`, `expires_at()` | o que o gateway respondeu ao iniciá-la |

`TransactionOptions { stage, view }`: `None`, os da conexão. Um `work` que faz commit ou rollback sozinho está certo:
`transaction` não a termina duas vezes. Um pânico em `work` não a desfaz: o gateway o faz no seu `idleTimeout`.

Os repositórios e as consultas tipadas rodam na conexão, não em uma transação; dentro de uma, use `tx.execute` com o
texto da consulta (`query.build()` de uma consulta tipada dá `text()` e `data(…)`).

### Por transporte {#transports}

Por REST, `begin` é `POST /transactions` e cada chamada leva o cabeçalho `X-Data-Gateway-Transaction`; por WebSocket a
transação pertence à conexão; por MCP, as ferramentas `transaction_begin`, `transaction_commit` e
`transaction_rollback`. O código é o mesmo nos três.

### A configuração e seus erros {#configuration}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # sem uma requisição, é desfeita
  maxLifetime: 5m         # toda a sua vida: depois é desfeita
  maxPerCredential: 5     # abertas ao mesmo tempo por uma credencial
  maxTotal: 100           # abertas ao mesmo tempo no schema
```

| O que acontece | `ErrorCode` |
| --- | --- |
| transações não habilitadas, ou o papel sem a ação `transaction` | `begin` falha (`Forbidden` sem a ação) |
| uma consulta com outro stage ou view que os da transação | `Invalid` (400) |
| outra sentença enquanto uma roda | `Conflict` (409) |
| a transação de outra credencial, ou uma que o gateway já desfez (`idleTimeout`, `maxLifetime`) | `NotFound` (404) |
| mais de `maxPerCredential` ou `maxTotal` abertas | `RateLimited` (429) |
| `tx.execute` depois de `commit` ou `rollback` | `Invalid`, sem chamar o gateway |

Com vários bancos de dados o commit é feito fonte por fonte: não há commit em duas fases. Mais:
[Transação](../../usage/Transaction.md).

## Scripts {#scripts}

Um script roda no gateway em uma transação: se alguma sentença falha, ou o script lança um erro, nada é escrito.

```rust
const INSERT_AND_FAIL: &str = r#"
    orm.execute("Countries.insert()", country);
    throw { status: 422, message: "something went wrong after the insert" }
"#;
if let Err(failed) = gw.execute_script(INSERT_AND_FAIL, json!({ "country": brazil }), None).await {
    println!("{} {}", failed.status, failed.message); // 422 something went wrong after the insert
}
```

As opções, os limites e a linguagem: [Consultas](Queries.md#scripts) e [Script](../../usage/Script.md).
