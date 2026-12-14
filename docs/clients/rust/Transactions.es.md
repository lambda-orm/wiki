# Transacciones {#transactions}

Dos formas de escribir varias cosas, todo o nada:

| | Una llamada | Varias llamadas |
| --- | --- | --- |
| | **un script** de λORM, que el gateway ejecuta en una transacción | **una transacción interactiva**, abierta entre llamadas |
| El gateway necesita | `scripts.enabled` | gateway ≥ 9.6, `transactions.enabled` y la acción `transaction` para el rol |
| En Rust | `execute_script`, `execute_script_as::<T>` | `transaction`, `begin`, `Transaction` |
| Cuándo | la lógica cabe en λORM: sin idas y vueltas, nada retenido entre llamadas | el programa decide entre las escrituras (lee, comprueba, llama a otra cosa) |

## Transacciones interactivas {#interactive}

```rust
pub async fn transaction<T, F, Fut>(&self, options: Option<&TransactionOptions>, work: F) -> Result<T>
where
    F: FnOnce(Arc<Transaction>) -> Fut,
    Fut: Future<Output = Result<T>>,
pub async fn begin(&self, options: Option<&TransactionOptions>) -> Result<Transaction>
```

`transaction` ejecuta `work` en una transacción: hace **commit** cuando `work` devuelve `Ok` (y responde su valor), y
**rollback** cuando devuelve un `Err` (se devuelve ese error). Lo que se ejecuta en ella ve lo que escribió.

```rust
let inserted = gw
    .transaction(None, |tx| async move {
        tx.execute("Countries.insert().include(p => p.states)", &country, None).await?;
        // ve el insert, antes del commit
        let countries: Vec<Country> = tx
            .execute_as("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", json!({ "iso3": "ARG" }), None)
            .await?;
        // un Err aquí (el `?` de un execute que falló) revierte el insert
        tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
            json!({ "iso3": "ARG", "name": "Argentina!" }), None).await?;
        Ok(countries)
    })
    .await?;
```

`begin` da la `Transaction` para terminarla usted. Retiene una conexión de la base de datos en el gateway: termínela
siempre. Soltarla sin `commit` ni `rollback` la deja abierta en el gateway hasta su `idleTimeout`.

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
| `execute(query, data, options)` | una consulta en la transacción |
| `execute_as::<T>(query, data, options)` | lo mismo, decodificado en `T` |
| `execute_script(script, data, options)` | un script en la transacción (`scripts.enabled`) |
| `commit()` | la hace durable, y la termina |
| `rollback()` | la deshace, y la termina; nada si ya terminó |
| `ended()` | si se hizo commit o rollback |
| `id()`, `stage()`, `view()`, `expires_at()` | lo que respondió el gateway al empezarla |

`TransactionOptions { stage, view }`: `None`, los de la conexión. Un `work` que hace commit o rollback por sí mismo está
bien: `transaction` no la termina dos veces. Un pánico en `work` no la revierte: lo hace el gateway al llegar a su
`idleTimeout`.

Los repositorios y las consultas tipadas se ejecutan en la conexión, no en una transacción; dentro de una, use
`tx.execute` con el texto de la consulta (`query.build()` de una consulta tipada da `text()` y `data(…)`).

### Por cada transporte {#transports}

Por REST, `begin` es `POST /transactions` y cada llamada lleva la cabecera `X-Data-Gateway-Transaction`; por WebSocket
la transacción pertenece a la conexión; por MCP, las herramientas `transaction_begin`, `transaction_commit` y
`transaction_rollback`. El código es el mismo en los tres.

### La configuración y sus errores {#configuration}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # sin una petición, se revierte
  maxLifetime: 5m         # toda su vida: luego se revierte
  maxPerCredential: 5     # abiertas a la vez por una credencial
  maxTotal: 100           # abiertas a la vez en el esquema
```

| Qué pasa | `ErrorCode` |
| --- | --- |
| transacciones no habilitadas, o el rol sin la acción `transaction` | `begin` falla (`Forbidden` sin la acción) |
| una consulta con otro stage o vista que los de la transacción | `Invalid` (400) |
| otra sentencia mientras se ejecuta una | `Conflict` (409) |
| la transacción de otra credencial, o una que el gateway ya revirtió (`idleTimeout`, `maxLifetime`) | `NotFound` (404) |
| más de `maxPerCredential` o `maxTotal` abiertas | `RateLimited` (429) |
| `tx.execute` después de `commit` o `rollback` | `Invalid`, sin llamar al gateway |

Con varias bases de datos el commit se hace fuente por fuente: no hay commit en dos fases. Más:
[Transacción](../../usage/Transaction.md).

## Scripts {#scripts}

Un script se ejecuta en el gateway en una transacción: si alguna sentencia falla, o el script lanza un error, no se
escribe nada.

```rust
const INSERT_AND_FAIL: &str = r#"
    orm.execute("Countries.insert()", country);
    throw { status: 422, message: "something went wrong after the insert" }
"#;
if let Err(failed) = gw.execute_script(INSERT_AND_FAIL, json!({ "country": brazil }), None).await {
    println!("{} {}", failed.status, failed.message); // 422 something went wrong after the insert
}
```

Las opciones, los límites y el lenguaje: [Consultas](Queries.md#scripts) y [Script](../../usage/Script.md).
