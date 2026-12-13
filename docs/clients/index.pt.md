# Clientes {#clients}

Um Data Gateway é HTTP, WebSocket e MCP comuns: qualquer linguagem pode chamá-lo. Esta página lista os clientes feitos
para ele: os clientes Node, Go, Rust, C# e Java, [`dgw`](Cli.md) (sua linha de comando, para terminais, scripts e
pipelines), um cliente gerado a partir do seu documento OpenAPI e um agente de IA por MCP. Onde obter cada um:
[Downloads](../Downloads.md#clients).

## Passo a passo {#step-by-step}

Os clientes (Node, Go, Rust, C# e Java) são usados do mesmo jeito: uma **string de conexão** diz onde está o gateway e por qual
transporte, uma **credencial** diz quem chama, e cada operação responde o que o gateway responde ou um erro com um
`code` que é o mesmo em todos os transportes. Estes passos usam o gateway de [Primeiros passos](../data-gateway/GettingStarted.md)
(Northwind, seus passos 1 a 3: `docker compose up -d` e os dados importados):

| Transporte | String de conexão | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | a escolha padrão |
| WebSocket | `ws://localhost:8083/` | uma conexão para todas as operações; assinaturas e notificações |
| MCP | `mcp+http://localhost:8081/` | quando só a porta do MCP está aberta |

O caminho depois da porta é a **rota do esquema**: `/` ali, porque esse exemplo serve um só esquema na raiz; num gateway
com vários, `http://gateway:8080/iot/v1`. As credenciais são as chaves dos seus usuários: `reader-demo-key`
(seu papel lê) e `backend-demo-key` (também grava).

Cada um passo a passo, na sua própria página: [Node](Node.md), [Go](Go.md), [Rust](Rust.md),
[C#](CSharp.md) e [Java](Java.md).

### As opções de uma consulta {#options}

Desde os clientes 0.2.0 (Go, Rust, C# e Java; no Node, as `QueryOptions` do `@lambdaorm/base` 4.1.0) as opções de uma
consulta têm `includeNull` e `includeEmpty`: desde o gateway 6.0.0 (λORM 5) uma leitura não responde as propriedades
cujo valor é `null`, `""` ou `[]`, e elas as mantêm ([REST](../data-gateway/Rest.md#execute)). As outras opções também são as do
gateway: `view` e `stage`, [o papel e o stage](../data-gateway/Security.md#choice) com que o usuário trabalha, e `context`, só as
[chaves que o esquema deixa o cliente escolher](../data-gateway/Security.md#context).

| Cliente | Uma leitura que mantém os `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |

### O gateway, seus esquemas, seus tipos e seus arquivos {#gateway-files}

Desde os clientes 0.4.0 (Node 0.5.0) eles também têm o que o gateway 8 serve além das consultas:

| Operação | O que responde | Transportes |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: o gateway responde, sem verificar o esquema | todos (em MCP, o próprio `ping` do MCP) |
| **schemas** | os esquemas do gateway e seu estado (`path`, `status`, `since`, `restarts`, e o porquê quando não está pronto), numa conexão à sua raiz (`http://localhost:8080`, sem a rota de um esquema) | REST, WebSocket |
| **typings** | as declarações TypeScript do domínio do esquema, como texto ([REST](../data-gateway/Rest.md)) | REST, WebSocket |
| **files** | as propriedades que guardam arquivos ([Arquivos](../data-gateway/Rest.md#files)): `list`, `upload` (uma URL assinada pelo gateway para fazer `PUT` dos bytes de um arquivo, com sua `key`) e `url` (uma URL assinada para ler um pela sua chave) | REST, WebSocket |

Em MCP, schemas, typings e files falham com o código `unsupported`; um tipo de arquivo que a propriedade não aceita
(`FileTypeError`, 415) é o código `invalid`.

| Cliente | ping | schemas | typings | files |
| --- | --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` | `gw.files.list()`, `.upload(entity, property, { name, type, size })`, `.url(entity, property, key)` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` | `gw.Files.List(ctx)`, `.Upload(ctx, entity, property, gateway.FileUploadRequest{…})`, `.URL(ctx, entity, property, key)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` | `gw.files().list()`, `.upload(entity, property, &FileUploadRequest { name, kind, size })`, `.url(entity, property, key)` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` | `gw.Files.ListAsync()`, `.UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `.UrlAsync(entity, property, key)` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` | `gw.files().list()`, `.upload(entity, property, new FileUploadRequest(name, type, size))`, `.url(entity, property, key)` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` | `dgw files list`, `dgw files upload <entity> <property> <file>` (também envia os bytes), `dgw files url <entity> <property> <key>` |

Um upload são dois passos: o cliente pede a URL ao gateway (que verifica o tipo e o tamanho do arquivo contra o
armazenamento da propriedade), depois envia os bytes ao armazenamento com um `PUT` a essa URL, e a `key` que ele
respondeu é o que a propriedade guarda:

```ts
const file = await readFile('chai.png')
const upload = await gw.files.upload('Products', 'photo', { name: 'chai.png', type: 'image/png', size: file.length })
await fetch(upload.url, { method: upload.method, body: file, headers: { 'Content-Type': 'image/png', ...upload.headers } })
await gw.execute('Products.update(p => ({ photo: key })).filter(p => p.id == id)', { key: upload.key, id: 1 })
```

### Ler em streaming {#stream}

Desde os clientes 0.5.0 (Node 0.6.0; `dgw` 0.2.0) uma leitura pode vir em streaming, de um gateway 8.2 ou
posterior: as linhas um lote de cada vez, à medida que o gateway as lê, nunca o resultado inteiro em memória de
nenhum lado. Está em REST ([`POST /execute` com `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming)) e WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); em MCP
falha com o código `unsupported`. As linhas de cada lote são uma opção da consulta, `batchSize` (de 1 a 10 000).
Parar antes do fim (sair do laço, fechar o stream) interrompe a leitura no gateway. Só leituras: uma escrita, ou uma
consulta entre várias fontes, falha com o código `invalid`; um erro depois das primeiras linhas chega no laço, com o
mesmo código que o de uma consulta, e um stream cortado antes do fim é o código `transport`.

| Cliente | Uma leitura em streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` um lote de cada vez |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }`, `s.Err()`, `s.Close()` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))`; `StreamBatchesAsync` um lote de cada vez |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` até `null` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](Cli.md#stream)) |

Desde os clientes 0.5.0 o REST de Rust, C# e Java também pede as respostas comprimidas (`Accept-Encoding`): um
resultado grande de um gateway com `server.compression` (8.2) viaja várias vezes menor.

## Node: @lambdaorm/data-gateway-client-node {#node}

[`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) é o
cliente Node: uma API sobre todos os transportes de dados do gateway, escolhido pelo esquema da string de conexão
(`http://` REST, `ws://` WebSocket, `mcp+http://` MCP Streamable HTTP, `mcp+sse://` o MCP HTTP+SSE antigo, `mcp+ws://`
MCP sobre WebSocket), e o mesmo código de erro em todos. Passa a suíte de conformidade do gateway em cada um. Precisa
do Node 22 ou posterior.

Passo a passo: [o cliente Node](Node.md).

Ele substitui o `@lambdaorm/client`, o cliente Node anterior com a interface da biblioteca, que está obsoleto (a sua
última versão é a 1.0.4). A [CLI](Cli.md) não é mais executada em um gateway: o seu modo REST (`-u <url>`) foi
removido no @lambdaorm/cli 3.0.0.

## Go: github.com/lambda-orm/data-gateway-client-go {#go}

[`github.com/lambda-orm/data-gateway-client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway-client-go)
(pacote `gateway`) é o mesmo cliente em Go: as mesmas strings de conexão, os mesmos cinco transportes, as mesmas
operações e os mesmos códigos de erro, e passa a mesma suíte de conformidade. Precisa do Go 1.22 ou posterior; sua
única dependência é [`github.com/coder/websocket`](https://github.com/coder/websocket).

Passo a passo: [o cliente Go](Go.md).

## Rust: lambdaorm-data-gateway-client {#rust}

[`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) (crate `lambdaorm_gateway`) é
o mesmo cliente em Rust, `async` sobre tokio: as mesmas strings de conexão, transportes, operações e códigos de erro, e
a mesma suíte de conformidade. Precisa de Rust 1.80 ou posterior.

Passo a passo: [o cliente Rust](Rust.md).

## C#: LambdaOrm.DataGateway.Client {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) é o mesmo cliente em C#,
`async` com `Task`: as mesmas strings de conexão, transportes, operações e códigos de erro, e a mesma suíte de
conformidade. Precisa de .NET 8 ou posterior e não tem dependências.

Passo a passo: [o cliente C#](CSharp.md).

## Java: io.github.lambda-orm:data-gateway-client {#java}

[`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client)
é o mesmo cliente em Java, sobre `java.net.http` e Jackson: as mesmas strings de conexão, transportes, operações e
códigos de erro, e a mesma suíte de conformidade. Precisa de Java 17 ou posterior.

Passo a passo: [o cliente Java](Java.md).

## dgw: a linha de comando {#dgw}

[`dgw`](Cli.md) é a linha de comando do gateway, construída sobre o cliente Go: um binário estático para Linux, macOS e
Windows ([Downloads](../Downloads.md#dgw)), com as mesmas strings de conexão e códigos de erro, sua credencial no
ambiente (`DATA_GATEWAY_URL`, `DATA_GATEWAY_API_KEY`, `DATA_GATEWAY_TOKEN`) ou num perfil, e sua saída como JSON,
YAML, uma tabela, NDJSON ou valores para o shell. Passa a mesma suíte de conformidade, cada operação executada como seu comando.

```sh
dgw x 'Products.filter(p => p.price > min).map(p => [p.name, p.price])' --var min=100 -o raw
```

Passo a passo: [a linha de comando](Cli.md).

## Lado a lado {#side-by-side}

| | Node | Go |
| --- | --- | --- |
| Conectar | `const gw = await connect(url, { apiKey })` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| Uma consulta | `await gw.execute<Product[]>(query, data)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| Um script | `await gw.executeScript(script, data)` | `gw.ExecuteScript(ctx, script, data, nil)` |
| Uma consulta nomeada | `await gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| Uma leitura em streaming | `for await (const row of gw.stream(query, data))` | `s, err := gw.Stream(ctx, query, data, nil)`, `for s.Next() { s.Decode(&rows) }` |
| O esquema | `await gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| Um erro | `error instanceof GatewayError && error.code === 'unique'` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Mudanças dos dados (`ws://`) | `await gw.subscribe({ entity }, listener)` | `gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: …}, listener)` |
| Fechar | `await gw.close()` | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Conectar | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| Uma consulta | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| Um script | `gw.execute_script(script, data, None).await?` | `await gw.ExecuteScriptAsync(script, data)` | `gw.executeScript(script, data, null)` |
| Uma consulta nomeada | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| Uma leitura em streaming | `gw.stream(query, data, None).await?`, `next_batch_as::<T>()` | `await foreach (var row in gw.StreamAsync<T>(query, data))` | `gw.stream(query, data, null)`, `nextBatch(type)` |
| O esquema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| Um erro | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Mudanças dos dados (`ws://`) | `gw.subscribe(SubscribeTarget::Entity(…), listener).await?` | `await gw.SubscribeAsync(new SubscribeTarget { Entity = … }, listener)` | `gw.subscribe(SubscribeTarget.entity(…), listener)` |
| Fechar | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

O `name` de uma consulta nomeada é o que diz sua assinatura, `[namespace.]name`
([consultas nomeadas](../data-gateway/Rest.md#named-queries), 8.0.0): `gw.query("Northwind.customersOf", { country: "Germany" })`,
igual em todos os clientes.

## Outras linguagens {#other-languages}

O documento OpenAPI 3 da API REST é servido pelo gateway em `/openapi.json` (Swagger UI em `/doc`): a partir dele é
possível gerar um cliente para qualquer linguagem com o [OpenAPI Generator](https://openapi-generator.tech), ou chamar a
API com qualquer biblioteca HTTP:

```python
import requests

rows = requests.post("http://gateway:8080/iot/v1/execute", headers={"X-Api-Key": key}, json={
    "query": "Devices.filter(p => p.status == status)",
    "data": {"status": "active"},
}).json()
```

## Agentes de IA {#ai-agents}

Por meio do [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http iot-v1 http://gateway:8081/iot/v1/mcp --header "X-Api-Key: $KEY"
```

## Web {#web}

A [IDE](../ide/index.md) do gateway e o [`@lambdaorm/ui`](../ide/Embedding.md) para colocá-la em uma aplicação
própria. O gateway não responde CORS: uma aplicação web o chama pelo seu backend.
