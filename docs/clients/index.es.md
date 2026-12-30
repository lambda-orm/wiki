# Clientes {#clients}

<span id="clientes"></span>Un Data Gateway es HTTP, WebSocket y MCP simples: cualquier lenguaje puede llamarlo. Las formas de consumirlo:

- **Librerías cliente**, la misma API en cada lenguaje: [Node.js](node/index.md), [Java](java/index.md) (también
  para Kotlin, y sus proveedores de JPA), [Python](python/index.md), [Go](go/index.md), [C#](csharp/index.md) y
  [Rust](rust/index.md).
- **Línea de comandos**: [`dgw`](cli/index.md), para terminales, scripts y pipelines.
- **HTTP (REST)**: cualquier lenguaje, con el documento OpenAPI del gateway ([API REST](../data-gateway/Rest.md)).
- **MCP**: agentes de IA ([MCP](../data-gateway/Mcp.md)).

| Cliente | Paquete | Instalación | Versión | Página | Labs |
| --- | --- | --- | --- | --- | --- |
| dgw | [`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) (Go) | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, o un [binario](../Downloads.md#dgw) | 0.7.0 | [dgw](cli/index.md) | [cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) |
| Node.js | npm [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | 0.13.0 | [Node.js](node/index.md) | [node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) |
| Java, Kotlin | Maven [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | `implementation("io.github.lambda-orm:data-gateway-client:0.11.0")` | 0.11.0 | [Java](java/index.md) | [java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java), [kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) |
| JPA | Maven `io.github.lambda-orm:data-gateway-jpa-3.1`, `-3.2`, `data-gateway-jpa-spring-boot-3-starter`, `-4-starter` | `implementation("io.github.lambda-orm:data-gateway-jpa-3.2:0.4.0")` | 0.4.0 | [Java: JPA](java/Jpa.md) | [20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa), [21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) |
| C# | NuGet [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | 0.10.0 | [C#](csharp/index.md) | [csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) |
| Python | PyPI [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) | `pip install lambdaorm-data-gateway-client` | 0.5.0 | [Python](python/index.md) | [python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) |
| Go | [`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go) | `go get github.com/lambda-orm/data-gateway/packages/client-go` | 0.13.0 | [Go](go/index.md) | [go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) |
| Rust | crates.io [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | 0.10.0 | [Rust](rust/index.md) | [rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) |

Dónde descargar cada uno: [Descargas](../Downloads.md#clients). Todos los labs: [Labs](../labs/index.md).

## Lo que ofrece cada cliente {#what}

Las mismas operaciones, con los nombres de cada lenguaje, y los mismos resultados:

- **Una API, todos los transportes.** El esquema de la cadena de conexión elige el transporte; el código no cambia.
- **Consultas**: `execute` ejecuta una consulta de λORM, con sus valores aparte, como variables de sus datos; scripts
  (varias escrituras en una transacción), consultas con nombre (las consultas de los proyectos del schema), y el plan,
  los metadatos, el modelo, los parámetros y las restricciones de una consulta.
- **Repositorios**: uno por entidad, con los métodos de λORM (`insert`, `update`, `delete`, `list`, `first`,
  `query()`…). [`dgw build`](cli/Build.md) escribe el modelo y los repositorios de un schema para cada lenguaje.
- **Consultas tipadas**: consultas escritas con el metamodelo de las entidades que escribe `dgw build`, comprobadas
  por el compilador (Java, Kotlin, C#, Go, Rust) o escritas con los operadores del lenguaje (Python); en Node, lambdas
  tipadas por el modelo. Sus valores van a los datos, nunca al texto.
- **Transacciones interactivas** (gateway ≥ 9.6): una transacción abierta entre llamadas, cuyas consultas ven lo que
  escribió.
- **Streams**: una lectura cuyas filas llegan de a un lote, nunca el resultado entero en memoria.
- **El schema, los stages y el gateway**: entidades, enums, sources, mappings, stages, views, búsqueda, descripción,
  exportación e importación de un stage, versión, salud, ping, los schemas del gateway, `whoami`.
- **El cliente de administración**: el puerto `management` (workspaces, el `lambdaORM.yaml`, los comandos de λORM
  como jobs, el código de un schema), por REST o por el MCP de management.
- **Los mismos errores**: un `code` que es el mismo en todos los transportes y en todos los clientes.
- **La credencial** en las opciones o en el entorno, nunca en la URL: `DATA_GATEWAY_URL`, `DATA_GATEWAY_API_KEY`,
  `DATA_GATEWAY_TOKEN`, `DATA_GATEWAY_USER` y `DATA_GATEWAY_PASSWORD`. Un token puede ser una función, consultada en
  cada petición (el de un proveedor de identidad, renovado).

## La cadena de conexión {#connection}

| Cadena de conexión | Transporte |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | REST |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, el antiguo |
| `mcp+ws://…`, `mcp+wss://…` | MCP sobre WebSocket |

El path después del puerto es la **ruta del schema** (`iot/v1` en un gateway con varios, `/` cuando sirve uno en su
raíz). La URL puede llevar `?timeout=<ms>` y `?stage=<stage>`; una credencial en ella es un error. Los ejemplos de
estas páginas usan el gateway de [Primeros pasos](../data-gateway/GettingStarted.md): REST en 8080, MCP en 8081,
WebSocket en 8083, y las claves `reader-demo-key` (lee) y `backend-demo-key` (también escribe).

Las suscripciones a los cambios de los datos (`subscribe`) y las notificaciones (`on`, `listen`) van por WebSocket;
los archivos, por REST y WebSocket. Lo que el gateway aún no hace responde 501, y los clientes lo dan como un error:
las consultas encoladas (`executeQueued`) y las aprobaciones.

### Las opciones de una consulta {#options}

Las opciones de una consulta son las del gateway: `stage` y `view` ([el rol y el stage](../data-gateway/Security.md#choice)
con que trabaja el usuario), `context` (solo las [claves que el schema deja elegir al cliente](../data-gateway/Security.md#context)),
`batchSize` para un stream, e `includeNull` e `includeEmpty`: una lectura no responde las propiedades cuyo valor es
`null`, `""` o `[]`, y estas las conservan ([REST](../data-gateway/Rest.md#execute)).

El gateway (≥ 9.15) también toma `trace: true`: `execute` responde entonces `{ result, trace }`, su resultado y lo que
λORM hizo para él, como un árbol de spans con sus tiempos. Ningún cliente lo tiene aún entre los campos de sus opciones;
los que toman las opciones como un objeto (Node, un `dict` en Python) lo envían tal cual, y dan esa respuesta.

| Cliente | Una lectura que conserva los `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Python | `gw.execute(query, data, QueryOptions(include_null=True))` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| dgw | `dgw x <query> --include-null` |

### El gateway, sus schemas y sus tipos {#gateway-files}

| Operación | Lo que responde | Transportes |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: el gateway responde, sin comprobar el schema | todos (en MCP, el `ping` propio de MCP) |
| **schemas** | los schemas del gateway y su estado, en una conexión a su raíz (`http://localhost:8080`, sin la ruta de un schema) | REST, WebSocket |
| **typings** | las declaraciones de TypeScript del dominio del schema, como texto | todos (WebSocket y MCP con un gateway ≥ 9.6) |
| **whoami** | la credencial, sus roles y sus permisos | todos (WebSocket y MCP con un gateway ≥ 9.6) |
| **files** | las propiedades que guardan archivos, y URLs firmadas para subirlos y leerlos | REST, WebSocket |

| Cliente | ping | schemas | typings |
| --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` |
| Python | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` |

### Lectura en streaming {#stream}

Una lectura puede llegar en streaming: sus filas de a un lote a medida que el gateway las lee, nunca el resultado
entero en memoria en ninguno de los dos lados. Está en REST ([`POST /execute` con `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming))
y WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); en MCP falla con el código `unsupported`. Las
filas de cada lote son la opción `batchSize` (1 a 10 000). Parar antes del final (salir del bucle, cerrar el stream)
detiene la lectura en el gateway. Solo lecturas: una escritura falla con el código `invalid`; un error después de las
primeras filas llega en el bucle, y un stream cortado antes de su final es el código `transport`.

| Cliente | Una lectura en streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` de a un lote |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` hasta `null` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))` |
| Python | `with gw.stream(query, data, QueryOptions(batch_size=500)) as s:`, `for batch in s:` (o `s.rows()`) |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](cli/Data.md#stream)) |

## Transacciones {#transactions}

Dos formas de escribir varias cosas, todo o nada:

- **Un script** de λORM: el gateway lo ejecuta en una transacción (`scripts.enabled` en su configuración). Una
  llamada.
- **Una transacción interactiva** (gateway ≥ 9.6, `transactions.enabled` y la acción `transaction` para el rol): queda
  abierta entre llamadas, y sus consultas ven lo que escribió. Se confirma cuando el trabajo termina y se revierte
  cuando falla. Por REST, WebSocket y MCP ([Transacción](../usage/Transaction.md)).

| Cliente | Un script | Una transacción interactiva |
| --- | --- | --- |
| Node | `await gw.executeScript(script, data)` | `await gw.transaction(async tx => { await tx.execute(q, data) })`; `gw.begin()` |
| Java | `gw.executeScript(script, data, null)` | `try (Transaction tx = gw.begin(null)) { tx.execute(q, data); tx.commit(); }` |
| C# | `await gw.ExecuteScriptAsync(script, data)` | `await gw.TransactionAsync(async tx => await tx.ExecuteAsync(q, data))`; `BeginAsync()` |
| Python | `gw.execute_script(script, data)` | `with gw.begin() as tx: tx.execute(q, data)`; `gw.transaction(work)` |
| Go | `gw.ExecuteScript(ctx, script, data, nil)` | `gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error { … })`; `gw.Begin` |
| Rust | `gw.execute_script(script, data, None).await?` | `gw.transaction(None, \|tx\| async move { … }).await?`; `gw.begin(None)` |
| dgw | `dgw script @script.txt` | — |

## Consultas tipadas {#typed}

| Cliente | Una consulta tipada | El metamodelo |
| --- | --- | --- |
| Node | `products.query().filter(p => p.price > minPrice)` (lambdas tipadas por el modelo) | `model.ts` de `dgw build` |
| Java, Kotlin | `products.query(QProduct::new).filter(p -> p.price.gt(minPrice))` | `QProduct.java` de `dgw build -l java` |
| C# | `products.Query(p => new QProduct(p)).Filter(p => p.Price > minPrice)` | `Metamodel.cs` de `dgw build -l csharp` |
| Python | `query(Products).filter(Products.price > var("min"))` | `model.py` de `dgw build -l python` |
| Go | `gateway.Typed(products.Repository, domain.NewQProduct).Filter(…)` | `metamodel.go` de `dgw build -l go` |
| Rust | `Products::filter(Products::PRICE.gt(var("min")))` | `model.rs` de `dgw build -l rust` |

Escriben el mismo texto de λORM que una consulta escrita a mano: [Consultas tipadas](../usage/TypedQueries.md).

## El cliente de administración {#admin}

Cada cliente tiene un cliente del puerto `management` del gateway (`http(s)://host:port[/basePath]`): la API que usan
`dgw` y el IDE ([Administración](../data-gateway/Admin.md)). Abre una sesión (`login` con un usuario y su contraseña,
una API key o un token), y luego: los workspaces y su `lambdaORM.yaml` (leer, escribir, modificar, validar,
referencias, variables), los comandos de λORM sobre un stage como jobs (`push`, `pull`, `fetch`, `import`, `export`,
`introspect`…, con su vista previa), el código de un schema (`build`) y la estructura de sus bases de datos.

Va por la API REST de `/admin` por defecto, o por el **MCP de management** (`POST {basePath}/admin/mcp`, gateway ≥
9.6): cada método llama a su herramienta (`admin_me`, `admin_schema_get`, `admin_command_run`…) y responde lo mismo que
por REST. La sesión siempre se abre por REST. `tools()` lista las herramientas y `callTool(name, args)` llama a
cualquiera. Las herramientas que escriben (`admin_schema_put`, `admin_command_run`, `admin_variables_set`…) existen
solo cuando el gateway tiene `mcp.adminWrites: true`, desactivado por defecto: sin él fallan con el código `forbidden`.

| Cliente | Por el MCP de management |
| --- | --- |
| Node | `createAdmin(url, { transport: 'mcp' })` |
| Java | `new AdminClient(url, AdminTransport.MCP)` |
| C# | `new AdminClient(url, new AdminOptions { Transport = AdminTransport.Mcp })` |
| Python | `AdminClient(url, transport="mcp")` |
| Go | `admin.New(url, admin.WithTransport(admin.MCP))` |
| Rust | `AdminClient::new(url)?.with_transport(AdminTransport::Mcp)` |

## Errores {#errors}

Toda operación que falla da un error con un `code` que es el mismo en todos los transportes y en todos los clientes
(en mayúsculas en Java y Python, `ErrorCode.UNIQUE`; en Pascal case en C# y Rust, `ErrorCode.Unique`):

| Código | Cuándo |
| --- | --- |
| `invalid` | 400, 415 o 422: la consulta, el modelo o un valor están mal |
| `unauthorized` | 401: sin credencial, o una equivocada |
| `forbidden` | 403: la credencial no tiene el permiso |
| `not_found` | 404: un nombre que el schema no tiene |
| `unique`, `foreign_key`, `conflict` | 409: una clave única, una clave foránea, cualquier otro conflicto |
| `timeout` | 408 o 504, o se agotó el timeout de la conexión |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (el schema no está listo), cualquier otro estado |
| `truncated` | MCP: la lista se cortó en `mcp.maxRows` |
| `unsupported` | la operación no está en ese transporte |
| `transport` | la conexión falló |

El error tiene además el nombre que le dio el gateway, su estado HTTP, el código de la base de datos y, para una falla
de la base de datos, su `category` (`unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`,
`serialization`, `query_timeout`, la misma para todos los dialectos) y la `entity` y la `action` de la sentencia que
falló. Para un nombre que no existe, los más cercanos (`suggestions`).

## La suite de conformidad {#conformance}

Todos los clientes pasan la misma suite,
[`packages/conformance`](https://github.com/lambda-orm/data-gateway/tree/main/packages/conformance) del repositorio del
gateway, contra un gateway real con Postgres y Northwind: cada caso (consultas, escrituras, errores, el schema,
credenciales JWT y basic, views y roles, consultas con nombre, streams, transacciones…) se ejecuta en cada transporte,
y la misma consulta tiene que dar el mismo resultado, y el mismo error el mismo código, sea cual sea el cliente y el
transporte. `dgw` también la ejecuta, cada operación como su comando. Es lo que mantiene a los clientes como una sola
API.

## Lado a lado {#side-by-side}

| | Node | Python | Go |
| --- | --- | --- | --- |
| Conectar | `const gw = await connect(url, { apiKey })` | `gw = connect(url, api_key=key)` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| Una consulta | `await gw.execute<Product[]>(query, data)` | `gw.execute(query, data, factory=Product.from_json)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| Una consulta con nombre | `await gw.query(name, data)` | `gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| El schema | `await gw.schema.search(text)` | `gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| Un error | `error instanceof GatewayError && error.code === 'unique'` | `except GatewayError as e: e.code is ErrorCode.UNIQUE` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Cerrar | `await gw.close()` | `gw.close()` (`with connect(…)`) | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Conectar | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| Una consulta | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| Una consulta con nombre | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| El schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| Un error | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Cerrar | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

El nombre de una consulta con nombre es `[namespace.]name` ([consultas con nombre](../data-gateway/Rest.md#named-queries)):
`gw.query("Northwind.customersOf", { country: "Germany" })`, igual en todos los clientes.

## Otros lenguajes {#other}

El gateway sirve el documento OpenAPI 3 de la API REST en `/openapi.json` (Swagger UI en `/doc`): con él se puede
generar un cliente para cualquier lenguaje con [OpenAPI Generator](https://openapi-generator.tech), o llamar a la API
con cualquier librería HTTP:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{ "query": "Products.filter(p => p.price > min).map(p => p.name)", "data": { "min": 100 } }'
```

## Agentes de IA {#ai}

Por [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http northwind http://localhost:8081/mcp --header "X-Api-Key: reader-demo-key"
```

## Web {#web}

El [IDE](../ide/index.md) del gateway, y [`@lambdaorm/ui`](../ide/Embedding.md) para ponerlo en una aplicación propia.
El gateway no responde CORS: una aplicación web lo llama desde su backend.
