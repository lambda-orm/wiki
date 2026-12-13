# Clients {#clients}

Ein Data Gateway ist schlichtes HTTP, WebSocket und MCP: Jede Sprache kann es aufrufen. Diese Seite listet die dafür
gemachten Clients auf: die Clients für Node, Go, Rust, C# und Java, [`dgw`](Cli.md) (seine Kommandozeile, für Terminals,
Skripte und Pipelines), einen aus seinem OpenAPI-Dokument generierten Client und einen KI-Agenten über MCP. Wo du jeden
bekommst: [Downloads](../Downloads.md#clients).

## Schritt für Schritt {#step-by-step}

Die Clients (Node, Go, Rust, C# und Java) werden gleich benutzt: eine **Verbindungszeichenfolge** sagt, wo das Gateway ist und über
welchen Transport, **Zugangsdaten** sagen, wer aufruft, und jede Operation antwortet, was das Gateway antwortet, oder
mit einem Fehler mit einem `code`, der auf jedem Transport gleich ist. Diese Schritte nutzen das Gateway aus
[Erste Schritte](../data-gateway/GettingStarted.md) (Northwind, seine Schritte 1 bis 3: `docker compose up -d` und die Daten
importiert):

| Transport | Verbindungszeichenfolge | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | die Standardwahl |
| WebSocket | `ws://localhost:8083/` | eine Verbindung für alle Operationen; Abonnements und Benachrichtigungen |
| MCP | `mcp+http://localhost:8081/` | wenn nur der Port des MCP offen ist |

Der Pfad nach dem Port ist die **Route des Schemas**: dort `/`, weil das Beispiel ein einziges Schema an der Wurzel
bereitstellt; in einem Gateway mit mehreren `http://gateway:8080/iot/v1`. Die Zugangsdaten sind die Schlüssel
seiner Benutzer: `reader-demo-key` (seine Rolle liest) und `backend-demo-key` (schreibt auch).

Jeder Schritt für Schritt auf seiner eigenen Seite: [Node](Node.md), [Go](Go.md), [Rust](Rust.md),
[C#](CSharp.md) und [Java](Java.md).

### Die Optionen einer Abfrage {#options}

Seit den Clients 0.2.0 (Go, Rust, C# und Java; in Node die `QueryOptions` von `@lambdaorm/base` 4.1.0) haben die
Optionen einer Abfrage `includeNull` und `includeEmpty`: seit dem Gateway 6.0.0 (λORM 5) liefert ein Lesen die
Eigenschaften nicht, deren Wert `null`, `""` oder `[]` ist, und mit diesen bleiben sie erhalten ([REST](../data-gateway/Rest.md#execute)).
Die anderen Optionen sind auch die des Gateways: `view` und `stage`, [die Rolle und die Stage](../data-gateway/Security.md#choice), mit
denen der Benutzer arbeitet, und `context`, nur die [Schlüssel, die das Schema den Client wählen lässt](../data-gateway/Security.md#context).

| Client | Ein Lesen, das die `null` behält |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |

### Das Gateway, seine Schemas, seine Typen und seine Dateien {#gateway-files}

Seit den Clients 0.4.0 (Node 0.5.0) haben sie auch das, was das Gateway 8 neben den Abfragen bereitstellt:

| Operation | Was sie antwortet | Transporte |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: das Gateway antwortet, ohne das Schema zu prüfen | alle (über MCP das eigene `ping` von MCP) |
| **schemas** | die Schemas des Gateways und ihr Zustand (`path`, `status`, `since`, `restarts` und warum, wenn es nicht bereit ist), über eine Verbindung zu seiner Wurzel (`http://localhost:8080`, ohne die Route eines Schemas) | REST, WebSocket |
| **typings** | die TypeScript-Deklarationen der Domäne des Schemas, als Text ([REST](../data-gateway/Rest.md)) | REST, WebSocket |
| **files** | die Eigenschaften, die Dateien speichern ([Dateien](../data-gateway/Rest.md#files)): `list`, `upload` (eine vom Gateway signierte URL, um die Bytes einer Datei per `PUT` zu senden, mit ihrem `key`) und `url` (eine signierte URL, um eine über ihren Schlüssel zu lesen) | REST, WebSocket |

Über MCP schlagen schemas, typings und files mit dem Code `unsupported` fehl; ein Dateityp, den die Eigenschaft nicht
annimmt (`FileTypeError`, 415), ist der Code `invalid`.

| Client | ping | schemas | typings | files |
| --- | --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` | `gw.files.list()`, `.upload(entity, property, { name, type, size })`, `.url(entity, property, key)` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` | `gw.Files.List(ctx)`, `.Upload(ctx, entity, property, gateway.FileUploadRequest{…})`, `.URL(ctx, entity, property, key)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` | `gw.files().list()`, `.upload(entity, property, &FileUploadRequest { name, kind, size })`, `.url(entity, property, key)` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` | `gw.Files.ListAsync()`, `.UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `.UrlAsync(entity, property, key)` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` | `gw.files().list()`, `.upload(entity, property, new FileUploadRequest(name, type, size))`, `.url(entity, property, key)` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` | `dgw files list`, `dgw files upload <entity> <property> <file>` (sendet auch die Bytes), `dgw files url <entity> <property> <key>` |

Ein Upload hat zwei Schritte: Der Client fragt das Gateway nach der URL (es prüft Typ und Größe der Datei gegen den
Speicher der Eigenschaft), sendet dann die Bytes mit einem `PUT` an diese URL zum Speicher, und der `key`, den es
geantwortet hat, ist das, was die Eigenschaft speichert:

```ts
const file = await readFile('chai.png')
const upload = await gw.files.upload('Products', 'photo', { name: 'chai.png', type: 'image/png', size: file.length })
await fetch(upload.url, { method: upload.method, body: file, headers: { 'Content-Type': 'image/png', ...upload.headers } })
await gw.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { key: upload.key, id: 1 })
```

### Lesen im Streaming {#stream}

Seit den Clients 0.5.0 (Node 0.6.0; `dgw` 0.2.0) kann ein Lesezugriff im Streaming kommen, von einem Gateway 8.2
oder neuer: seine Zeilen Batch für Batch, so wie das Gateway sie liest, nie das ganze Ergebnis im Speicher, auf
keiner Seite. Es gibt es über REST ([`POST /execute` mit `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming)) und WebSocket
([`query.stream`](../data-gateway/WebSocket.md#streaming)); über MCP schlägt es mit dem Code `unsupported` fehl. Die Zeilen jedes Batches sind eine Option der
Abfrage, `batchSize` (1 bis 10 000). Vor dem Ende aufzuhören (die Schleife verlassen, den Stream schließen) beendet
das Lesen im Gateway. Nur Lesezugriffe: ein Schreibzugriff oder eine Abfrage über mehrere Quellen schlägt mit dem
Code `invalid` fehl; ein Fehler nach den ersten Zeilen kommt in der Schleife, mit demselben Code wie bei einer
Abfrage, und ein vor seinem Ende abgebrochener Stream hat den Code `transport`.

| Client | Lesen im Streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` Batch für Batch |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }`, `s.Err()`, `s.Close()` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))`; `StreamBatchesAsync` Batch für Batch |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` bis `null` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](Cli.md#stream)) |

Seit den Clients 0.5.0 fordert das REST von Rust, C# und Java seine Antworten auch komprimiert an
(`Accept-Encoding`): ein großes Ergebnis eines Gateways mit `server.compression` (8.2) wird um ein Mehrfaches kleiner
übertragen.

## Node: @lambdaorm/data-gateway-client-node {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) ist der
Node-Client: eine API über jeden Datentransport des Gateways, gewählt über das Schema der Verbindungszeichenfolge
(`http://` REST, `ws://` WebSocket, `mcp+http://` MCP Streamable HTTP, `mcp+sse://` das ältere MCP HTTP+SSE,
`mcp+ws://` MCP über WebSocket), und derselbe Fehlercode auf allen. Er besteht die Konformitätssuite des Gateways auf
jedem davon. Er braucht Node 22 oder neuer.

Schritt für Schritt: [der Node-Client](Node.md).

Er ersetzt `@lambdaorm/client`, den früheren Node-Client mit der Schnittstelle der Bibliothek, der veraltet ist (seine
letzte Version ist 1.0.4). Die [CLI](Cli.md) läuft nicht mehr auf einem Gateway: Ihr REST-Modus (`-u <url>`)
wurde in @lambdaorm/cli 3.0.0 entfernt.

## Go: github.com/lambda-orm/data-gateway-client-go {#go}

[`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go)
(Paket `gateway`) ist derselbe Client in Go: dieselben Verbindungszeichenfolgen, dieselben fünf Transporte, dieselben
Operationen und dieselben Fehlercodes, und er besteht dieselbe Konformitätssuite. Er braucht Go 1.22 oder neuer; seine
einzige Abhängigkeit ist [`github.com/coder/websocket`](https://github.com/coder/websocket).

Schritt für Schritt: [der Go-Client](Go.md).

## Rust: lambdaorm-data-gateway-client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (Crate `lambdaorm_gateway`)
ist derselbe Client in Rust, `async` auf tokio: dieselben Verbindungszeichenfolgen, Transporte, Operationen und
Fehlercodes und dieselbe Konformitätssuite. Er braucht Rust 1.80 oder neuer.

Schritt für Schritt: [der Rust-Client](Rust.md).

## C#: LambdaOrm.DataGateway.Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) ist derselbe Client in C#,
`async` mit `Task`: dieselben Verbindungszeichenfolgen, Transporte, Operationen und Fehlercodes und dieselbe
Konformitätssuite. Er braucht .NET 8 oder neuer und hat keine Abhängigkeiten.

Schritt für Schritt: [der C#-Client](CSharp.md).

## Java: io.github.lambda-orm:data-gateway-client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
ist derselbe Client in Java, auf `java.net.http` und Jackson: dieselben Verbindungszeichenfolgen, Transporte,
Operationen und Fehlercodes und dieselbe Konformitätssuite. Er braucht Java 17 oder neuer.

Schritt für Schritt: [der Java-Client](Java.md).

## dgw: die Kommandozeile {#dgw}

[`dgw`](Cli.md) ist die Kommandozeile des Gateways, gebaut auf dem Go-Client: eine statische Binärdatei für Linux, macOS
und Windows ([Downloads](../Downloads.md#dgw)), mit denselben Verbindungszeichenfolgen und Fehlercodes, ihren
Anmeldedaten in der Umgebung (`DATA_GATEWAY_URL`, `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN`) oder in einem Profil und
ihrer Ausgabe als JSON, YAML, Tabelle, NDJSON oder Werte für die Shell. Sie besteht dieselbe Konformitätssuite, jede
Operation als ihr Befehl ausgeführt.

```sh
dgw x 'Products.filter(p => p.price > min).map(p => [p.name, p.price])' --var min=100 -o raw
```

Schritt für Schritt: [die Kommandozeile](Cli.md).

## Nebeneinander {#side-by-side}

| | Node | Go |
| --- | --- | --- |
| Verbinden | `const gw = await connect(url, { apiKey })` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| Eine Abfrage | `await gw.execute<Product[]>(query, data)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| Ein Skript | `await gw.executeScript(script, data)` | `gw.ExecuteScript(ctx, script, data, nil)` |
| Eine benannte Abfrage | `await gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| Lesen im Streaming | `for await (const row of gw.stream(query, data))` | `s, err := gw.Stream(ctx, query, data, nil)`, `for s.Next() { s.Decode(&rows) }` |
| Das Schema | `await gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| Ein Fehler | `error instanceof GatewayError && error.code === 'unique'` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Datenänderungen (`ws://`) | `await gw.subscribe({ entity }, listener)` | `gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: …}, listener)` |
| Schließen | `await gw.close()` | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Verbinden | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| Eine Abfrage | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| Ein Skript | `gw.execute_script(script, data, None).await?` | `await gw.ExecuteScriptAsync(script, data)` | `gw.executeScript(script, data, null)` |
| Eine benannte Abfrage | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| Lesen im Streaming | `gw.stream(query, data, None).await?`, `next_batch_as::<T>()` | `await foreach (var row in gw.StreamAsync<T>(query, data))` | `gw.stream(query, data, null)`, `nextBatch(type)` |
| Das Schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| Ein Fehler | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Datenänderungen (`ws://`) | `gw.subscribe(SubscribeTarget::Entity(…), listener).await?` | `await gw.SubscribeAsync(new SubscribeTarget { Entity = … }, listener)` | `gw.subscribe(SubscribeTarget.entity(…), listener)` |
| Schließen | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

Der `name` einer benannten Abfrage ist der, den ihre Signatur nennt, `[namespace.]name`
([benannte Abfragen](../data-gateway/Rest.md#named-queries), 8.0.0): `gw.query("Northwind.customersOf", { country: "Germany" })`,
gleich in jedem Client.

## Andere Sprachen {#other-languages}

Das OpenAPI-3-Dokument der REST API wird vom Gateway unter `/openapi.json` bereitgestellt (Swagger UI unter `/doc`):
Daraus lässt sich mit [OpenAPI Generator](https://openapi-generator.tech) ein Client für jede Sprache generieren, oder
die API wird mit einer beliebigen HTTP-Bibliothek aufgerufen:

```python
import requests

rows = requests.post("http://gateway:8080/iot/v1/execute", headers={"X-Api-Key": key}, json={
    "query": "Devices.filter(p => p.status == status)",
    "data": {"status": "active"},
}).json()
```

## KI-Agenten {#ai-agents}

Über [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http iot-v1 http://gateway:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

## Web {#web}

Die [IDE](../ide/index.md) des Gateways sowie [`@lambdaorm/ui`](../ide/Embedding.md), um sie in eine eigene Anwendung
einzubauen. Das Gateway beantwortet kein CORS: Eine Webanwendung ruft es aus ihrem Backend auf.
