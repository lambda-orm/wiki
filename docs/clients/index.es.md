# Clientes {#clients}

Un Data Gateway es HTTP, WebSocket y MCP simples: cualquier lenguaje puede llamarlo. Esta página lista los clientes
hechos para él: los clientes de Node, Go, Rust, C# y Java, [`dgw`](Cli.md) (su línea de comandos, para terminales, scripts y
pipelines), un cliente generado a partir de su documento OpenAPI y un agente de IA por MCP. Dónde conseguir cada uno:
[Descargas](../Downloads.md#clients).

## Paso a paso {#step-by-step}

Los clientes (Node, Go, Rust, C# y Java) se usan igual: una **cadena de conexión** dice dónde está el gateway y por qué transporte,
una **credencial** dice quién llama, y cada operación responde lo que responde el gateway o un error con un `code` que
es el mismo en todos los transportes. Estos pasos usan el gateway de [Primeros pasos](../data-gateway/GettingStarted.md) (Northwind,
sus pasos 1 a 3: `docker compose up -d` y los datos importados):

| Transporte | Cadena de conexión | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | la opción por defecto |
| WebSocket | `ws://localhost:8083/` | una conexión para todas las operaciones; suscripciones y notificaciones |
| MCP | `mcp+http://localhost:8081/` | cuando solo está abierto el puerto del MCP |

El camino después del puerto es la **ruta del esquema**: `/` ahí, porque ese ejemplo sirve un solo esquema en la raíz;
en un gateway con varios, `http://gateway:8080/iot/v1`. Las credenciales son las claves de sus usuarios:
`reader-demo-key` (su rol lee) y `backend-demo-key` (también escribe).

Cada uno paso a paso, en su propia página: [Node](Node.md), [Go](Go.md), [Rust](Rust.md),
[C#](CSharp.md) y [Java](Java.md).

### Las opciones de una consulta {#options}

Desde los clientes 0.2.0 (Go, Rust, C# y Java; en Node, las `QueryOptions` de `@lambdaorm/base` 4.1.0) las opciones
de una consulta tienen `includeNull` e `includeEmpty`: desde el gateway 6.0.0 (λORM 5) una lectura no devuelve las
propiedades cuyo valor es `null`, `""` o `[]`, y ellas las conservan ([REST](../data-gateway/Rest.md#execute)). Las demás opciones son
también las del gateway: `view` y `stage`, [el rol y el stage](../data-gateway/Security.md#choice) con que trabaja el usuario, y
`context`, solo las [claves que el esquema deja elegir al cliente](../data-gateway/Security.md#context).

| Cliente | Una lectura que conserva los `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |

### El gateway, sus esquemas, sus tipos y sus archivos {#gateway-files}

Desde los clientes 0.4.0 (Node 0.5.0) también tienen lo que el gateway 8 sirve además de las consultas:

| Operación | Qué responde | Transportes |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: el gateway responde, sin revisar el esquema | todos (en MCP, el `ping` propio de MCP) |
| **schemas** | los esquemas del gateway y su estado (`path`, `status`, `since`, `restarts`, y por qué cuando no está listo), en una conexión a su raíz (`http://localhost:8080`, sin la ruta de un esquema) | REST, WebSocket |
| **typings** | las declaraciones TypeScript del dominio del esquema, como texto ([REST](../data-gateway/Rest.md)) | REST, WebSocket |
| **files** | las propiedades que guardan archivos ([Archivos](../data-gateway/Rest.md#files)): `list`, `upload` (una URL firmada por el gateway para hacer `PUT` de los bytes de un archivo, con su `key`) y `url` (una URL firmada para leer uno por su clave) | REST, WebSocket |

En MCP, schemas, typings y files fallan con el código `unsupported`; un tipo de archivo que la propiedad no acepta
(`FileTypeError`, 415) es el código `invalid`.

| Cliente | ping | schemas | typings | files |
| --- | --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` | `gw.files.list()`, `.upload(entity, property, { name, type, size })`, `.url(entity, property, key)` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` | `gw.Files.List(ctx)`, `.Upload(ctx, entity, property, gateway.FileUploadRequest{…})`, `.URL(ctx, entity, property, key)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` | `gw.files().list()`, `.upload(entity, property, &FileUploadRequest { name, kind, size })`, `.url(entity, property, key)` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` | `gw.Files.ListAsync()`, `.UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `.UrlAsync(entity, property, key)` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` | `gw.files().list()`, `.upload(entity, property, new FileUploadRequest(name, type, size))`, `.url(entity, property, key)` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` | `dgw files list`, `dgw files upload <entity> <property> <file>` (también envía los bytes), `dgw files url <entity> <property> <key>` |

Una subida son dos pasos: el cliente le pide la URL al gateway (que revisa el tipo y el tamaño del archivo contra el
almacenamiento de la propiedad), después envía los bytes al almacenamiento con un `PUT` a esa URL, y la `key` que
respondió es lo que guarda la propiedad:

```ts
const file = await readFile('chai.png')
const upload = await gw.files.upload('Products', 'photo', { name: 'chai.png', type: 'image/png', size: file.length })
await fetch(upload.url, { method: upload.method, body: file, headers: { 'Content-Type': 'image/png', ...upload.headers } })
await gw.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { key: upload.key, id: 1 })
```

### Leer en streaming {#stream}

Desde los clientes 0.5.0 (Node 0.6.0; `dgw` 0.2.0) una lectura puede llegar en streaming, de un gateway 8.2 o
posterior: sus filas de a un lote a medida que el gateway las lee, nunca el resultado entero en memoria de ningún
lado. Está en REST ([`POST /execute` con `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming)) y WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); en MCP falla
con el código `unsupported`. Las filas de cada lote son una opción de la consulta, `batchSize` (de 1 a 10 000).
Parar antes del fin (salir del bucle, cerrar el stream) detiene la lectura en el gateway. Solo lecturas: una
escritura, o una consulta entre varias fuentes, falla con el código `invalid`; un error después de las primeras filas
llega en el bucle, con el mismo código que el de una consulta, y un stream cortado antes de su fin es el código
`transport`.

| Cliente | Una lectura en streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` de a un lote |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }`, `s.Err()`, `s.Close()` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))`; `StreamBatchesAsync` de a un lote |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` hasta `null` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](Cli.md#stream)) |

Desde los clientes 0.5.0 el REST de Rust, C# y Java también pide sus respuestas comprimidas (`Accept-Encoding`): un
resultado grande de un gateway con `server.compression` (8.2) viaja varias veces más pequeño.

## Node: @lambdaorm/data-gateway-client-node {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) es el
cliente de Node: una API sobre todos los transportes de datos del gateway, elegido por el esquema de la cadena de
conexión (`http://` REST, `ws://` WebSocket, `mcp+http://` MCP Streamable HTTP, `mcp+sse://` el MCP HTTP+SSE anterior,
`mcp+ws://` MCP sobre WebSocket), y el mismo código de error en todos. Pasa la suite de conformidad del gateway en cada
uno. Necesita Node 22 o posterior.

Paso a paso: [el cliente de Node](Node.md).

Reemplaza a `@lambdaorm/client`, el cliente de Node anterior con la interfaz de la librería, que está obsoleto (su
última versión es la 1.0.4). La [CLI](Cli.md) ya no se ejecuta en un gateway: su modo REST (`-u <url>`) se
eliminó en @lambdaorm/cli 3.0.0.

## Go: github.com/lambda-orm/data-gateway-client-go {#go}

[`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go)
(paquete `gateway`) es el mismo cliente en Go: las mismas cadenas de conexión, los mismos cinco transportes, las mismas
operaciones y los mismos códigos de error, y pasa la misma suite de conformidad. Necesita Go 1.22 o posterior; su única
dependencia es [`github.com/coder/websocket`](https://github.com/coder/websocket).

Paso a paso: [el cliente de Go](Go.md).

## Rust: lambdaorm-data-gateway-client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate `lambdaorm_gateway`) es
el mismo cliente en Rust, `async` sobre tokio: las mismas cadenas de conexión, transportes, operaciones y códigos de
error, y la misma suite de conformidad. Necesita Rust 1.80 o posterior.

Paso a paso: [el cliente de Rust](Rust.md).

## C#: LambdaOrm.DataGateway.Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) es el mismo cliente en C#,
`async` con `Task`: las mismas cadenas de conexión, transportes, operaciones y códigos de error, y la misma suite de
conformidad. Necesita .NET 8 o posterior y no tiene dependencias.

Paso a paso: [el cliente de C#](CSharp.md).

## Java: io.github.lambda-orm:data-gateway-client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
es el mismo cliente en Java, sobre `java.net.http` y Jackson: las mismas cadenas de conexión, transportes, operaciones y
códigos de error, y la misma suite de conformidad. Necesita Java 17 o posterior.

Paso a paso: [el cliente de Java](Java.md).

## dgw: la línea de comandos {#dgw}

[`dgw`](Cli.md) es la línea de comandos del gateway, construida sobre el cliente de Go: un único binario estático para
Linux, macOS y Windows ([Descargas](../Downloads.md#dgw)), con las mismas cadenas de conexión y códigos de error, su
credencial en el entorno (`DATA_GATEWAY_URL`, `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN`) o en un perfil, y su salida
como JSON, YAML, una tabla, NDJSON o valores para el shell. Pasa la misma suite de conformidad, cada operación ejecutada
como su comando.

```sh
dgw x 'Products.filter(p => p.price > min).map(p => [p.name, p.price])' --var min=100 -o raw
```

Paso a paso: [la línea de comandos](Cli.md).

## Lado a lado {#side-by-side}

| | Node | Go |
| --- | --- | --- |
| Conectar | `const gw = await connect(url, { apiKey })` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| Una consulta | `await gw.execute<Product[]>(query, data)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| Un script | `await gw.executeScript(script, data)` | `gw.ExecuteScript(ctx, script, data, nil)` |
| Una consulta con nombre | `await gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| Una lectura en streaming | `for await (const row of gw.stream(query, data))` | `s, err := gw.Stream(ctx, query, data, nil)`, `for s.Next() { s.Decode(&rows) }` |
| El esquema | `await gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| Un error | `error instanceof GatewayError && error.code === 'unique'` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Cambios de los datos (`ws://`) | `await gw.subscribe({ entity }, listener)` | `gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: …}, listener)` |
| Cerrar | `await gw.close()` | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Conectar | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| Una consulta | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| Un script | `gw.execute_script(script, data, None).await?` | `await gw.ExecuteScriptAsync(script, data)` | `gw.executeScript(script, data, null)` |
| Una consulta con nombre | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| Una lectura en streaming | `gw.stream(query, data, None).await?`, `next_batch_as::<T>()` | `await foreach (var row in gw.StreamAsync<T>(query, data))` | `gw.stream(query, data, null)`, `nextBatch(type)` |
| El esquema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| Un error | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Cambios de los datos (`ws://`) | `gw.subscribe(SubscribeTarget::Entity(…), listener).await?` | `await gw.SubscribeAsync(new SubscribeTarget { Entity = … }, listener)` | `gw.subscribe(SubscribeTarget.entity(…), listener)` |
| Cerrar | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

El `name` de una consulta con nombre es el que dice su firma, `[namespace.]name`
([consultas con nombre](../data-gateway/Rest.md#named-queries), 8.0.0): `gw.query("Northwind.customersOf", { country: "Germany" })`,
igual en todos los clientes.

## Otros lenguajes {#other-languages}

El gateway sirve el documento OpenAPI 3 de la API REST en `/openapi.json` (Swagger UI en `/doc`): a partir de él se
puede generar un cliente para cualquier lenguaje con [OpenAPI Generator](https://openapi-generator.tech), o llamar a la
API con cualquier librería HTTP:

```python
import requests

rows = requests.post("http://gateway:8080/iot/v1/execute", headers={"X-Api-Key": key}, json={
    "query": "Devices.filter(p => p.status == status)",
    "data": {"status": "active"},
}).json()
```

## Agentes de IA {#ai-agents}

A través de [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http iot-v1 http://gateway:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

## Web {#web}

El [IDE](../ide/index.md) del gateway, y [`@lambdaorm/ui`](../ide/Embedding.md) para incluir la UI en una
aplicación propia. El gateway no responde CORS: una aplicación web lo llama desde su backend.
