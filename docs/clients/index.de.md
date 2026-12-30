# Clients

Ein Data Gateway ist schlichtes HTTP, WebSocket und MCP: Jede Sprache kann es aufrufen. Die Wege, es zu nutzen:

- **Client-Bibliotheken**, dieselbe API in jeder Sprache: [Node.js](node/index.md), [Java](java/index.md) (auch für
  Kotlin, und seine JPA-Provider), [Python](python/index.md), [Go](go/index.md), [C#](csharp/index.md) und
  [Rust](rust/index.md).
- **Kommandozeile**: [`dgw`](cli/index.md), für Terminals, Skripte und Pipelines.
- **HTTP (REST)**: jede Sprache, mit dem OpenAPI-Dokument des Gateways ([REST-API](../data-gateway/Rest.md)).
- **MCP**: KI-Agenten ([MCP](../data-gateway/Mcp.md)).

| Client | Paket | Installation | Version | Seite | Labs |
| --- | --- | --- | --- | --- | --- |
| dgw | [`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) (Go) | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, oder ein [Binary](../Downloads.md#dgw) | 0.7.0 | [dgw](cli/index.md) | [cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) |
| Node.js | npm [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | 0.13.0 | [Node.js](node/index.md) | [node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) |
| Java, Kotlin | Maven [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | `implementation("io.github.lambda-orm:data-gateway-client:0.11.0")` | 0.11.0 | [Java](java/index.md) | [java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java), [kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) |
| JPA | Maven `io.github.lambda-orm:data-gateway-jpa-3.1`, `-3.2`, `data-gateway-jpa-spring-boot-3-starter`, `-4-starter` | `implementation("io.github.lambda-orm:data-gateway-jpa-3.2:0.4.0")` | 0.4.0 | [Java: JPA](java/Jpa.md) | [20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa), [21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) |
| C# | NuGet [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | 0.10.0 | [C#](csharp/index.md) | [csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) |
| Python | PyPI [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) | `pip install lambdaorm-data-gateway-client` | 0.5.0 | [Python](python/index.md) | [python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) |
| Go | [`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go) | `go get github.com/lambda-orm/data-gateway/packages/client-go` | 0.13.0 | [Go](go/index.md) | [go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) |
| Rust | crates.io [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | 0.10.0 | [Rust](rust/index.md) | [rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) |

Wo du jeden herunterlädst: [Downloads](../Downloads.md#clients). Alle Labs: [Labs](../labs/index.md).

## Was jeder Client bietet {#what}

Dieselben Operationen, mit den Namen der jeweiligen Sprache, und dieselben Ergebnisse:

- **Eine API, jeder Transport.** Das Schema der Verbindungszeichenfolge wählt den Transport; der Code ändert sich
  nicht.
- **Abfragen**: `execute` führt eine Abfrage von λORM aus, ihre Werte getrennt, als Variablen ihrer Daten; Skripte
  (mehrere Schreibvorgänge in einer Transaktion), benannte Abfragen (die Abfragen der Projekte des Schemas) sowie Plan,
  Metadaten, Modell, Parameter und Constraints einer Abfrage.
- **Repositories**: eines pro Entität, mit den Methoden von λORM (`insert`, `update`, `delete`, `list`, `first`,
  `query()`…). [`dgw build`](cli/Build.md) schreibt das Modell und die Repositories eines Schemas für jede Sprache.
- **Typisierte Abfragen**: Abfragen, geschrieben mit dem Metamodell der Entitäten, das `dgw build` schreibt, vom
  Compiler geprüft (Java, Kotlin, C#, Go, Rust) oder mit den Operatoren der Sprache geschrieben (Python); in Node
  Lambdas, typisiert durch das Modell. Ihre Werte gehen in die Daten, nie in den Text.
- **Interaktive Transaktionen** (Gateway ≥ 9.6): eine Transaktion, die über mehrere Aufrufe offen bleibt und deren
  Abfragen sehen, was sie geschrieben hat.
- **Streams**: ein Lesevorgang, dessen Zeilen stapelweise kommen, nie das ganze Ergebnis im Speicher.
- **Das Schema, die Stages und das Gateway**: Entitäten, Enums, Sources, Mappings, Stages, Views, Suche, Beschreibung,
  Export und Import eines Stage, Version, Health, Ping, die Schemas des Gateways, `whoami`.
- **Der Admin-Client**: der Port `management` (Workspaces, die `lambdaORM.yaml`, die Befehle von λORM als Jobs, der
  Code eines Schemas), über REST oder über das MCP von management.
- **Dieselben Fehler**: ein `code`, der auf jedem Transport und in jedem Client gleich ist.
- **Die Zugangsdaten** in den Optionen oder in der Umgebung, nie in der URL: `DATA_GATEWAY_URL`,
  `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN`, `DATA_GATEWAY_USER` und `DATA_GATEWAY_PASSWORD`. Ein Token kann eine
  Funktion sein, die bei jeder Anfrage gefragt wird (das eines Identity Providers, erneuert).

## Die Verbindungszeichenfolge {#connection}

| Verbindungszeichenfolge | Transport |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | REST |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 über WebSocket |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, das ältere |
| `mcp+ws://…`, `mcp+wss://…` | MCP über WebSocket |

Der Pfad nach dem Port ist die **Route des Schemas** (`iot/v1` in einem Gateway mit mehreren, `/`, wenn es eines an
seiner Wurzel bereitstellt). Die URL kann `?timeout=<ms>` und `?stage=<stage>` tragen; Zugangsdaten darin sind ein
Fehler. Die Beispiele dieser Seiten nutzen das Gateway aus [Erste Schritte](../data-gateway/GettingStarted.md): REST
auf 8080, MCP auf 8081, WebSocket auf 8083, und die Schlüssel `reader-demo-key` (liest) und `backend-demo-key`
(schreibt auch).

Die Abonnements auf Datenänderungen (`subscribe`) und die Benachrichtigungen (`on`, `listen`) gehen über WebSocket;
die Dateien über REST und WebSocket. Was das Gateway noch nicht kann, antwortet mit 501, und die Clients geben es als
Fehler weiter: die eingereihten Abfragen (`executeQueued`) und die Freigaben.

### Die Optionen einer Abfrage {#options}

Die Optionen einer Abfrage sind die des Gateways: `stage` und `view` ([die Rolle und der Stage](../data-gateway/Security.md#choice),
mit denen der Benutzer arbeitet), `context` (nur die [Schlüssel, die das Schema den Client wählen lässt](../data-gateway/Security.md#context)),
`batchSize` für einen Stream, und `includeNull` und `includeEmpty`: Ein Lesevorgang liefert die Eigenschaften nicht,
deren Wert `null`, `""` oder `[]` ist, und diese Optionen behalten sie ([REST](../data-gateway/Rest.md#execute)).

Das Gateway (≥ 9.15) nimmt auch `trace: true`: `execute` antwortet dann `{ result, trace }`, sein Ergebnis und was λORM
dafür getan hat, als Baum von Spans mit ihren Zeiten. Noch kein Client hat es unter den Feldern seiner Optionen; die,
die die Optionen als Objekt nehmen (Node, ein `dict` in Python), senden es, wie es ist, und geben diese Antwort.

| Client | Ein Lesevorgang, der die `null` behält |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Python | `gw.execute(query, data, QueryOptions(include_null=True))` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| dgw | `dgw x <query> --include-null` |

### Das Gateway, seine Schemas und seine Typen {#gateway-files}

| Operation | Was sie antwortet | Transporte |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: Das Gateway antwortet, ohne das Schema zu prüfen | alle (auf MCP das eigene `ping` von MCP) |
| **schemas** | die Schemas des Gateways und ihr Zustand, auf einer Verbindung zu seiner Wurzel (`http://localhost:8080`, ohne die Route eines Schemas) | REST, WebSocket |
| **typings** | die TypeScript-Deklarationen der Domäne des Schemas, als Text | alle (WebSocket und MCP mit einem Gateway ≥ 9.6) |
| **whoami** | die Zugangsdaten, ihre Rollen und ihre Berechtigungen | alle (WebSocket und MCP mit einem Gateway ≥ 9.6) |
| **files** | die Eigenschaften, die Dateien speichern, und signierte URLs zum Hochladen und Lesen | REST, WebSocket |

| Client | ping | schemas | typings |
| --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` |
| Python | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` |

### Lesen im Streaming {#stream}

Ein Lesevorgang kann im Streaming kommen: seine Zeilen stapelweise, so wie das Gateway sie liest, nie das ganze
Ergebnis im Speicher, auf keiner der beiden Seiten. Das gibt es auf REST ([`POST /execute` mit `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming))
und WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); auf MCP schlägt es mit dem Code
`unsupported` fehl. Die Zeilen jedes Stapels sind die Option `batchSize` (1 bis 10 000). Vor dem Ende aufzuhören
(die Schleife verlassen, den Stream schließen) stoppt das Lesen im Gateway. Nur Lesevorgänge: Ein Schreibvorgang
schlägt mit dem Code `invalid` fehl; ein Fehler nach den ersten Zeilen kommt in der Schleife, und ein vor seinem Ende
abgebrochener Stream ist der Code `transport`.

| Client | Ein Lesevorgang im Streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` stapelweise |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` bis `null` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))` |
| Python | `with gw.stream(query, data, QueryOptions(batch_size=500)) as s:`, `for batch in s:` (oder `s.rows()`) |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](cli/Data.md#stream)) |

## Transaktionen {#transactions}

Zwei Wege, mehrere Dinge zu schreiben, alles oder nichts:

- **Ein Skript** von λORM: Das Gateway führt es in einer Transaktion aus (`scripts.enabled` in seiner Konfiguration).
  Ein Aufruf.
- **Eine interaktive Transaktion** (Gateway ≥ 9.6, `transactions.enabled` und die Aktion `transaction` für die
  Rolle): Sie bleibt über mehrere Aufrufe offen, und ihre Abfragen sehen, was sie geschrieben hat. Sie wird bestätigt,
  wenn die Arbeit endet, und zurückgerollt, wenn sie fehlschlägt. Über REST, WebSocket und MCP
  ([Transaktion](../usage/Transaction.md)).

| Client | Ein Skript | Eine interaktive Transaktion |
| --- | --- | --- |
| Node | `await gw.executeScript(script, data)` | `await gw.transaction(async tx => { await tx.execute(q, data) })`; `gw.begin()` |
| Java | `gw.executeScript(script, data, null)` | `try (Transaction tx = gw.begin(null)) { tx.execute(q, data); tx.commit(); }` |
| C# | `await gw.ExecuteScriptAsync(script, data)` | `await gw.TransactionAsync(async tx => await tx.ExecuteAsync(q, data))`; `BeginAsync()` |
| Python | `gw.execute_script(script, data)` | `with gw.begin() as tx: tx.execute(q, data)`; `gw.transaction(work)` |
| Go | `gw.ExecuteScript(ctx, script, data, nil)` | `gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error { … })`; `gw.Begin` |
| Rust | `gw.execute_script(script, data, None).await?` | `gw.transaction(None, \|tx\| async move { … }).await?`; `gw.begin(None)` |
| dgw | `dgw script @script.txt` | — |

## Typisierte Abfragen {#typed}

| Client | Eine typisierte Abfrage | Das Metamodell |
| --- | --- | --- |
| Node | `products.query().filter(p => p.price > minPrice)` (Lambdas, typisiert durch das Modell) | `model.ts` von `dgw build` |
| Java, Kotlin | `products.query(QProduct::new).filter(p -> p.price.gt(minPrice))` | `QProduct.java` von `dgw build -l java` |
| C# | `products.Query(p => new QProduct(p)).Filter(p => p.Price > minPrice)` | `Metamodel.cs` von `dgw build -l csharp` |
| Python | `query(Products).filter(Products.price > var("min"))` | `model.py` von `dgw build -l python` |
| Go | `gateway.Typed(products.Repository, domain.NewQProduct).Filter(…)` | `metamodel.go` von `dgw build -l go` |
| Rust | `Products::filter(Products::PRICE.gt(var("min")))` | `model.rs` von `dgw build -l rust` |

Sie schreiben denselben Text von λORM wie eine von Hand geschriebene Abfrage: [Typisierte Abfragen](../usage/TypedQueries.md).

## Der Admin-Client {#admin}

Jeder Client hat einen Client für den Port `management` des Gateways (`http(s)://host:port[/basePath]`): die API, die
`dgw` und die IDE nutzen ([Administration](../data-gateway/Admin.md)). Er öffnet eine Sitzung (`login` mit einem
Benutzer und seinem Passwort, einem API-Schlüssel oder einem Token), und dann: die Workspaces und ihre
`lambdaORM.yaml` (lesen, schreiben, ändern, validieren, Referenzen, Variablen), die Befehle von λORM auf einem Stage
als Jobs (`push`, `pull`, `fetch`, `import`, `export`, `introspect`…, mit ihrer Vorschau), den Code eines Schemas
(`build`) und die Struktur seiner Datenbanken.

Standardmäßig geht er über die REST-API von `/admin`, oder über das **MCP von management** (`POST {basePath}/admin/mcp`,
Gateway ≥ 9.6): Jede Methode ruft ihr Tool auf (`admin_me`, `admin_schema_get`, `admin_command_run`…) und antwortet
dasselbe wie über REST. Die Sitzung wird immer über REST geöffnet. `tools()` listet die Tools, und `callTool(name, args)`
ruft jedes davon auf. Die Tools, die schreiben (`admin_schema_put`, `admin_command_run`, `admin_variables_set`…), gibt
es nur, wenn das Gateway `mcp.adminWrites: true` hat, standardmäßig aus: Ohne das schlagen sie mit dem Code
`forbidden` fehl.

| Client | Über das MCP von management |
| --- | --- |
| Node | `createAdmin(url, { transport: 'mcp' })` |
| Java | `new AdminClient(url, AdminTransport.MCP)` |
| C# | `new AdminClient(url, new AdminOptions { Transport = AdminTransport.Mcp })` |
| Python | `AdminClient(url, transport="mcp")` |
| Go | `admin.New(url, admin.WithTransport(admin.MCP))` |
| Rust | `AdminClient::new(url)?.with_transport(AdminTransport::Mcp)` |

## Fehler {#errors}

Jede fehlgeschlagene Operation gibt einen Fehler mit einem `code`, der auf jedem Transport und in jedem Client gleich
ist (in Großbuchstaben in Java und Python, `ErrorCode.UNIQUE`; in Pascal Case in C# und Rust, `ErrorCode.Unique`):

| Code | Wann |
| --- | --- |
| `invalid` | 400, 415 oder 422: die Abfrage, das Modell oder ein Wert ist falsch |
| `unauthorized` | 401: keine Zugangsdaten, oder falsche |
| `forbidden` | 403: den Zugangsdaten fehlt die Berechtigung |
| `not_found` | 404: ein Name, den das Schema nicht hat |
| `unique`, `foreign_key`, `conflict` | 409: ein eindeutiger Schlüssel, ein Fremdschlüssel, ein anderer Konflikt |
| `timeout` | 408 oder 504, oder das Timeout der Verbindung ist abgelaufen |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (das Schema ist nicht bereit), jeder andere Status |
| `truncated` | MCP: Die Liste wurde bei `mcp.maxRows` abgeschnitten |
| `unsupported` | Die Operation gibt es auf diesem Transport nicht |
| `transport` | Die Verbindung ist fehlgeschlagen |

Der Fehler hat außerdem den Namen, den das Gateway ihm gab, seinen HTTP-Status, den Code der Datenbank und, bei einem
Fehler der Datenbank, seine `category` (`unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`,
`serialization`, `query_timeout`, für jeden Dialekt gleich) sowie `entity` und `action` des fehlgeschlagenen Satzes.
Für einen Namen, den es nicht gibt, die nächstliegenden (`suggestions`).

## Die Konformitätssuite {#conformance}

Jeder Client besteht dieselbe Suite,
[`packages/conformance`](https://github.com/lambda-orm/data-gateway/tree/main/packages/conformance) im Repository des
Gateways, gegen ein echtes Gateway mit Postgres und Northwind: Jeder Fall (Abfragen, Schreibvorgänge, Fehler, das
Schema, JWT- und Basic-Zugangsdaten, Views und Rollen, benannte Abfragen, Streams, Transaktionen…) läuft auf jedem
Transport, und dieselbe Abfrage muss dasselbe Ergebnis geben, und derselbe Fehler denselben Code, egal welcher Client
und welcher Transport. Auch `dgw` führt sie aus, jede Operation als sein Befehl. Das hält die Clients bei einer API.

## Nebeneinander {#side-by-side}

| | Node | Python | Go |
| --- | --- | --- | --- |
| Verbinden | `const gw = await connect(url, { apiKey })` | `gw = connect(url, api_key=key)` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| Eine Abfrage | `await gw.execute<Product[]>(query, data)` | `gw.execute(query, data, factory=Product.from_json)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| Eine benannte Abfrage | `await gw.query(name, data)` | `gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| Das Schema | `await gw.schema.search(text)` | `gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| Ein Fehler | `error instanceof GatewayError && error.code === 'unique'` | `except GatewayError as e: e.code is ErrorCode.UNIQUE` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Schließen | `await gw.close()` | `gw.close()` (`with connect(…)`) | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Verbinden | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| Eine Abfrage | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| Eine benannte Abfrage | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| Das Schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| Ein Fehler | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Schließen | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

Der Name einer benannten Abfrage ist `[namespace.]name` ([benannte Abfragen](../data-gateway/Rest.md#named-queries)):
`gw.query("Northwind.customersOf", { country: "Germany" })`, in jedem Client gleich.

## Andere Sprachen {#other}

Das Gateway liefert das OpenAPI-3-Dokument der REST-API unter `/openapi.json` (Swagger UI unter `/doc`): Daraus lässt
sich mit [OpenAPI Generator](https://openapi-generator.tech) ein Client für jede Sprache generieren, oder die API mit
jeder HTTP-Bibliothek aufrufen:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{ "query": "Products.filter(p => p.price > min).map(p => p.name)", "data": { "min": 100 } }'
```

## KI-Agenten {#ai}

Über [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http northwind http://localhost:8081/mcp --header "X-Api-Key: reader-demo-key"
```

## Web {#web}

Die [IDE](../ide/index.md) des Gateways, und [`@lambdaorm/ui`](../ide/Embedding.md), um sie in eine eigene Anwendung
einzubauen. Das Gateway antwortet kein CORS: Eine Webanwendung ruft es aus ihrem Backend auf.
