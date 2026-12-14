# Transaktionen {#transactions}

Zwei Wege, mehrere Dinge zu schreiben, alles oder nichts:

| | Ein Aufruf | Mehrere Aufrufe |
| --- | --- | --- |
| | **ein λORM-Skript**, das das Gateway in einer Transaktion ausführt | **eine interaktive Transaktion**, offen über mehrere Aufrufe |
| Das Gateway braucht | `scripts.enabled` | Gateway ≥ 9.6, `transactions.enabled` und die Aktion `transaction` für die Rolle |
| In Rust | `execute_script`, `execute_script_as::<T>` | `transaction`, `begin`, `Transaction` |
| Wann | die Logik passt in λORM: keine Hin- und Rückwege, nichts zwischen Aufrufen gehalten | das Programm entscheidet zwischen den Schreibvorgängen (liest, prüft, ruft etwas anderes auf) |

## Interaktive Transaktionen {#interactive}

```rust
pub async fn transaction<T, F, Fut>(&self, options: Option<&TransactionOptions>, work: F) -> Result<T>
where
    F: FnOnce(Arc<Transaction>) -> Fut,
    Fut: Future<Output = Result<T>>,
pub async fn begin(&self, options: Option<&TransactionOptions>) -> Result<Transaction>
```

`transaction` führt `work` in einer Transaktion aus: **Commit**, wenn `work` `Ok` zurückgibt (und liefert dessen Wert),
und **Rollback**, wenn es ein `Err` zurückgibt (dieser Fehler wird zurückgegeben). Was darin läuft, sieht, was sie
geschrieben hat.

```rust
let inserted = gw
    .transaction(None, |tx| async move {
        tx.execute("Countries.insert().include(p => p.states)", &country, None).await?;
        // sieht das Insert, vor dem Commit
        let countries: Vec<Country> = tx
            .execute_as("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", json!({ "iso3": "ARG" }), None)
            .await?;
        // ein Err hier (das `?` eines fehlgeschlagenen execute) macht das Insert rückgängig
        tx.execute("Countries.update(p => ({ name: name })).filter(p => p.iso3 == iso3)",
            json!({ "iso3": "ARG", "name": "Argentina!" }), None).await?;
        Ok(countries)
    })
    .await?;
```

`begin` gibt die `Transaction`, die Sie selbst beenden. Sie hält eine Verbindung der Datenbank im Gateway: immer
beenden. Sie ohne `commit` oder `rollback` fallen zu lassen, lässt sie im Gateway bis zu ihrem `idleTimeout` offen.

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
| `execute(query, data, options)` | eine Abfrage in der Transaktion |
| `execute_as::<T>(query, data, options)` | dasselbe, in `T` dekodiert |
| `execute_script(script, data, options)` | ein Skript in der Transaktion (`scripts.enabled`) |
| `commit()` | macht sie dauerhaft und beendet sie |
| `rollback()` | macht sie rückgängig und beendet sie; nichts, wenn sie schon beendet ist |
| `ended()` | ob sie committet oder zurückgerollt wurde |
| `id()`, `stage()`, `view()`, `expires_at()` | was das Gateway beim Beginnen geantwortet hat |

`TransactionOptions { stage, view }`: `None`, die der Verbindung. Ein `work`, das selbst committet oder zurückrollt, ist
in Ordnung: `transaction` beendet sie nicht zweimal. Eine Panik in `work` rollt sie nicht zurück: Das tut das Gateway
bei ihrem `idleTimeout`.

Die Repositories und die typisierten Abfragen laufen auf der Verbindung, nicht in einer Transaktion; darin verwenden
Sie `tx.execute` mit dem Text der Abfrage (`query.build()` einer typisierten Abfrage liefert `text()` und `data(…)`).

### Über jeden Transport {#transports}

Über REST ist `begin` `POST /transactions`, und jeder Aufruf trägt den Header `X-Data-Gateway-Transaction`; über
WebSocket gehört die Transaktion zur Verbindung; über MCP die Tools `transaction_begin`, `transaction_commit` und
`transaction_rollback`. Der Code ist auf allen dreien derselbe.

### Die Konfiguration und ihre Fehler {#configuration}

```yaml
# data-gateway.config.yaml
transactions:
  enabled: true
  idleTimeout: 30s        # ohne Anfrage wird sie zurückgerollt
  maxLifetime: 5m         # ihre ganze Lebensdauer: dann wird sie zurückgerollt
  maxPerCredential: 5     # gleichzeitig offen pro Anmeldedaten
  maxTotal: 100           # gleichzeitig offen im Schema
```

| Was passiert | `ErrorCode` |
| --- | --- |
| Transaktionen nicht aktiviert, oder die Rolle ohne die Aktion `transaction` | `begin` schlägt fehl (`Forbidden` ohne die Aktion) |
| eine Abfrage mit anderer Stage oder View als die der Transaktion | `Invalid` (400) |
| eine weitere Anweisung, während eine läuft | `Conflict` (409) |
| die Transaktion anderer Anmeldedaten, oder eine, die das Gateway schon zurückgerollt hat (`idleTimeout`, `maxLifetime`) | `NotFound` (404) |
| mehr als `maxPerCredential` oder `maxTotal` offen | `RateLimited` (429) |
| `tx.execute` nach `commit` oder `rollback` | `Invalid`, ohne das Gateway aufzurufen |

Bei mehreren Datenbanken wird Quelle für Quelle committet: Es gibt keinen Zwei-Phasen-Commit. Mehr:
[Transaktion](../../usage/Transaction.md).

## Scripts {#scripts}

Ein Skript läuft im Gateway in einer Transaktion: Schlägt eine Anweisung fehl oder wirft das Skript, wird nichts
geschrieben.

```rust
const INSERT_AND_FAIL: &str = r#"
    orm.execute("Countries.insert()", country);
    throw { status: 422, message: "something went wrong after the insert" }
"#;
if let Err(failed) = gw.execute_script(INSERT_AND_FAIL, json!({ "country": brazil }), None).await {
    println!("{} {}", failed.status, failed.message); // 422 something went wrong after the insert
}
```

Die Optionen, die Grenzen und die Sprache: [Abfragen](Queries.md#scripts) und [Script](../../usage/Script.md).
