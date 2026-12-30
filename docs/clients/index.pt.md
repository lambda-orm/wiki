# Clientes {#clients}

<span id="clientes"></span>

Um Data Gateway é HTTP, WebSocket e MCP comuns: qualquer linguagem pode chamá-lo. As formas de consumi-lo:

- **Bibliotecas cliente**, a mesma API em cada linguagem: [Node.js](node/index.md), [Java](java/index.md) (também
  para Kotlin, e seus provedores de JPA), [Python](python/index.md), [Go](go/index.md), [C#](csharp/index.md) e
  [Rust](rust/index.md).
- **Linha de comando**: [`dgw`](cli/index.md), para terminais, scripts e pipelines.
- **HTTP (REST)**: qualquer linguagem, com o documento OpenAPI do gateway ([API REST](../data-gateway/Rest.md)).
- **MCP**: agentes de IA ([MCP](../data-gateway/Mcp.md)).

| Cliente | Pacote | Instalação | Versão | Página | Labs |
| --- | --- | --- | --- | --- | --- |
| dgw | [`packages/cli`](https://github.com/lambda-orm/data-gateway/tree/main/packages/cli) (Go) | `go install github.com/lambda-orm/data-gateway/packages/cli/cmd/dgw@latest`, ou um [binário](../Downloads.md#dgw) | 0.7.0 | [dgw](cli/index.md) | [cli](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli) |
| Node.js | npm [`@lambdaorm/data-gateway-client-node`](https://www.npmjs.com/package/@lambdaorm/data-gateway-client-node) | `npm install @lambdaorm/data-gateway-client-node` | 0.13.0 | [Node.js](node/index.md) | [node](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/node) |
| Java, Kotlin | Maven [`io.github.lambda-orm:data-gateway-client`](https://central.sonatype.com/artifact/io.github.lambda-orm/data-gateway-client) | `implementation("io.github.lambda-orm:data-gateway-client:0.11.0")` | 0.11.0 | [Java](java/index.md) | [java](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java), [kotlin](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/kotlin) |
| JPA | Maven `io.github.lambda-orm:data-gateway-jpa-3.1`, `-3.2`, `data-gateway-jpa-spring-boot-3-starter`, `-4-starter` | `implementation("io.github.lambda-orm:data-gateway-jpa-3.2:0.4.0")` | 0.4.0 | [Java: JPA](java/Jpa.md) | [20-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/20-jpa), [21-spring-data-jpa](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/java/21-spring-data-jpa) |
| C# | NuGet [`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) | `dotnet add package LambdaOrm.DataGateway.Client` | 0.10.0 | [C#](csharp/index.md) | [csharp](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/csharp) |
| Python | PyPI [`lambdaorm-data-gateway-client`](https://pypi.org/project/lambdaorm-data-gateway-client) | `pip install lambdaorm-data-gateway-client` | 0.5.0 | [Python](python/index.md) | [python](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/python) |
| Go | [`github.com/lambda-orm/data-gateway/packages/client-go`](https://pkg.go.dev/github.com/lambda-orm/data-gateway/packages/client-go) | `go get github.com/lambda-orm/data-gateway/packages/client-go` | 0.13.0 | [Go](go/index.md) | [go](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/go) |
| Rust | crates.io [`lambdaorm-data-gateway-client`](https://crates.io/crates/lambdaorm-data-gateway-client) | `cargo add lambdaorm-data-gateway-client` | 0.10.0 | [Rust](rust/index.md) | [rust](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/rust) |

Onde baixar cada um: [Downloads](../Downloads.md#clients). Todos os labs: [Labs](../labs/index.md).

## O que todo cliente oferece {#what}

As mesmas operações, com os nomes de cada linguagem, e os mesmos resultados:

- **Uma API, todos os transportes.** O esquema da string de conexão escolhe o transporte; o código não muda.
- **Consultas**: `execute` executa uma consulta de λORM, com seus valores à parte, como variáveis dos seus dados;
  scripts (várias escritas em uma transação), consultas nomeadas (as consultas dos projetos do schema), e o plano, os
  metadados, o modelo, os parâmetros e as restrições de uma consulta.
- **Repositórios**: um por entidade, com os métodos de λORM (`insert`, `update`, `delete`, `list`, `first`,
  `query()`…). [`dgw build`](cli/Build.md) escreve o modelo e os repositórios de um schema para cada linguagem.
- **Consultas tipadas**: consultas escritas com o metamodelo das entidades que o `dgw build` escreve, verificadas pelo
  compilador (Java, Kotlin, C#, Go, Rust) ou escritas com os operadores da linguagem (Python); no Node, lambdas
  tipadas pelo modelo. Seus valores vão para os dados, nunca para o texto.
- **Transações interativas** (gateway ≥ 9.6): uma transação aberta entre chamadas, cujas consultas veem o que ela
  escreveu.
- **Streams**: uma leitura cujas linhas chegam um lote por vez, nunca o resultado inteiro na memória.
- **O schema, os stages e o gateway**: entidades, enums, sources, mappings, stages, views, busca, descrição,
  exportação e importação de um stage, versão, saúde, ping, os schemas do gateway, `whoami`.
- **O cliente de administração**: a porta `management` (workspaces, o `lambdaORM.yaml`, os comandos de λORM como
  jobs, o código de um schema), por REST ou pelo MCP de management.
- **Os mesmos erros**: um `code` que é o mesmo em todos os transportes e em todos os clientes.
- **A credencial** nas opções ou no ambiente, nunca na URL: `DATA_GATEWAY_URL`, `DATA_GATEWAY_API_KEY`,
  `DATA_GATEWAY_TOKEN`, `DATA_GATEWAY_USER` e `DATA_GATEWAY_PASSWORD`. Um token pode ser uma função, consultada a cada
  requisição (o de um provedor de identidade, renovado).

## A string de conexão {#connection}

| String de conexão | Transporte |
| --- | --- |
| `http://host:8080/northwind`, `https://…` | REST |
| `ws://host:8083/northwind`, `wss://…` | JSON-RPC 2.0 sobre WebSocket |
| `mcp+http://host:8081/northwind`, `mcp+https://…` | MCP Streamable HTTP |
| `mcp+sse://…`, `mcp+sses://…` | MCP HTTP+SSE, o antigo |
| `mcp+ws://…`, `mcp+wss://…` | MCP sobre WebSocket |

O caminho depois da porta é a **rota do schema** (`iot/v1` em um gateway com vários, `/` quando ele serve um na sua
raiz). A URL pode levar `?timeout=<ms>` e `?stage=<stage>`; uma credencial nela é um erro. Os exemplos destas páginas
usam o gateway de [Primeiros passos](../data-gateway/GettingStarted.md): REST na 8080, MCP na 8081, WebSocket na 8083,
e as chaves `reader-demo-key` (lê) e `backend-demo-key` (também escreve).

As assinaturas das mudanças dos dados (`subscribe`) e as notificações (`on`, `listen`) vão por WebSocket; os
arquivos, por REST e WebSocket. O que o gateway ainda não faz responde 501, e os clientes o dão como um erro: as
consultas enfileiradas (`executeQueued`) e as aprovações.

### As opções de uma consulta {#options}

As opções de uma consulta são as do gateway: `stage` e `view` ([o papel e o stage](../data-gateway/Security.md#choice)
com que o usuário trabalha), `context` (só as [chaves que o schema deixa o cliente escolher](../data-gateway/Security.md#context)),
`batchSize` para um stream, e `includeNull` e `includeEmpty`: uma leitura não responde as propriedades cujo valor é
`null`, `""` ou `[]`, e elas as mantêm ([REST](../data-gateway/Rest.md#execute)).

O gateway (≥ 9.15) também aceita `trace: true`: `execute` responde então `{ result, trace }`, seu resultado e o que o
λORM fez para ele, como uma árvore de spans com seus tempos. Nenhum cliente o tem ainda entre os campos de suas opções;
os que recebem as opções como um objeto (Node, um `dict` em Python) o enviam como está, e dão essa resposta.

| Cliente | Uma leitura que mantém os `null` |
| --- | --- |
| Node | `await gw.execute(query, data, { includeNull: true })` |
| Java | `gw.execute(query, data, new QueryOptions().includeNull(true))` |
| C# | `await gw.ExecuteAsync(query, data, new QueryOptions { IncludeNull = true })` |
| Python | `gw.execute(query, data, QueryOptions(include_null=True))` |
| Go | `gw.Execute(ctx, query, data, &gateway.QueryOptions{IncludeNull: true})` |
| Rust | `gw.execute(query, data, Some(&QueryOptions { include_null: Some(true), ..Default::default() })).await?` |
| dgw | `dgw x <query> --include-null` |

### O gateway, seus schemas e seus tipos {#gateway-files}

| Operação | O que responde | Transportes |
| --- | --- | --- |
| **ping** | `{ message: "pong", time }`: o gateway responde, sem verificar o schema | todos (no MCP, o `ping` do próprio MCP) |
| **schemas** | os schemas do gateway e seu estado, em uma conexão à sua raiz (`http://localhost:8080`, sem a rota de um schema) | REST, WebSocket |
| **typings** | as declarações TypeScript do domínio do schema, como texto | todos (WebSocket e MCP com um gateway ≥ 9.6) |
| **whoami** | a credencial, seus papéis e suas permissões | todos (WebSocket e MCP com um gateway ≥ 9.6) |
| **files** | as propriedades que guardam arquivos, e URLs assinadas para enviá-los e lê-los | REST, WebSocket |

| Cliente | ping | schemas | typings |
| --- | --- | --- | --- |
| Node | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Java | `gw.general().ping()` | `gw.general().schemas()` | `gw.schema().typings()` |
| C# | `await gw.General.PingAsync()` | `await gw.General.SchemasAsync()` | `await gw.Schema.TypingsAsync()` |
| Python | `gw.general.ping()` | `gw.general.schemas()` | `gw.schema.typings()` |
| Go | `gw.General.Ping(ctx)` | `gw.General.Schemas(ctx)` | `gw.Schema.Typings(ctx)` |
| Rust | `gw.general().ping().await?` | `gw.general().schemas().await?` | `gw.schema().typings().await?` |
| dgw | `dgw ping` | `dgw schemas` | `dgw schema typings > model.d.ts` |

### Leitura em streaming {#stream}

Uma leitura pode chegar em streaming: suas linhas um lote por vez conforme o gateway as lê, nunca o resultado inteiro
na memória em nenhum dos lados. Está no REST ([`POST /execute` com `Accept: application/x-ndjson`](../data-gateway/Rest.md#streaming))
e no WebSocket ([`query.stream`](../data-gateway/WebSocket.md#streaming)); no MCP falha com o código `unsupported`. As
linhas de cada lote são a opção `batchSize` (1 a 10 000). Parar antes do fim (sair do laço, fechar o stream) para a
leitura no gateway. Só leituras: uma escrita falha com o código `invalid`; um erro depois das primeiras linhas chega no
laço, e um stream cortado antes do fim é o código `transport`.

| Cliente | Uma leitura em streaming |
| --- | --- |
| Node | `for await (const row of gw.stream(query, data, { batchSize: 500 }))`; `gw.streamBatches(…)` um lote por vez |
| Java | `try (RowStream s = gw.stream(query, data, new QueryOptions().batchSize(500)))`, `s.nextBatch(T.class)` até `null` |
| C# | `await foreach (var row in gw.StreamAsync<T>(query, data, new QueryOptions { BatchSize = 500 }))` |
| Python | `with gw.stream(query, data, QueryOptions(batch_size=500)) as s:`, `for batch in s:` (ou `s.rows()`) |
| Go | `s, err := gw.Stream(ctx, query, data, &gateway.QueryOptions{BatchSize: 500})`, `for s.Next() { s.Decode(&rows) }` |
| Rust | `let mut s = gw.stream(query, data, Some(&options)).await?`, `while let Some(rows) = s.next_batch_as::<T>().await? { … }` |
| dgw | `dgw stream <query> --batch-size 500 > rows.ndjson` ([dgw](cli/Data.md#stream)) |

## Transações {#transactions}

Duas formas de escrever várias coisas, tudo ou nada:

- **Um script** de λORM: o gateway o executa em uma transação (`scripts.enabled` na sua configuração). Uma chamada.
- **Uma transação interativa** (gateway ≥ 9.6, `transactions.enabled` e a ação `transaction` para o papel): fica
  aberta entre chamadas, e suas consultas veem o que ela escreveu. É confirmada quando o trabalho termina e desfeita
  quando ele falha. Por REST, WebSocket e MCP ([Transação](../usage/Transaction.md)).

| Cliente | Um script | Uma transação interativa |
| --- | --- | --- |
| Node | `await gw.executeScript(script, data)` | `await gw.transaction(async tx => { await tx.execute(q, data) })`; `gw.begin()` |
| Java | `gw.executeScript(script, data, null)` | `try (Transaction tx = gw.begin(null)) { tx.execute(q, data); tx.commit(); }` |
| C# | `await gw.ExecuteScriptAsync(script, data)` | `await gw.TransactionAsync(async tx => await tx.ExecuteAsync(q, data))`; `BeginAsync()` |
| Python | `gw.execute_script(script, data)` | `with gw.begin() as tx: tx.execute(q, data)`; `gw.transaction(work)` |
| Go | `gw.ExecuteScript(ctx, script, data, nil)` | `gw.Transaction(ctx, nil, func(tx *gateway.Transaction) error { … })`; `gw.Begin` |
| Rust | `gw.execute_script(script, data, None).await?` | `gw.transaction(None, \|tx\| async move { … }).await?`; `gw.begin(None)` |
| dgw | `dgw script @script.txt` | — |

## Consultas tipadas {#typed}

| Cliente | Uma consulta tipada | O metamodelo |
| --- | --- | --- |
| Node | `products.query().filter(p => p.price > minPrice)` (lambdas tipadas pelo modelo) | `model.ts` do `dgw build` |
| Java, Kotlin | `products.query(QProduct::new).filter(p -> p.price.gt(minPrice))` | `QProduct.java` do `dgw build -l java` |
| C# | `products.Query(p => new QProduct(p)).Filter(p => p.Price > minPrice)` | `Metamodel.cs` do `dgw build -l csharp` |
| Python | `query(Products).filter(Products.price > var("min"))` | `model.py` do `dgw build -l python` |
| Go | `gateway.Typed(products.Repository, domain.NewQProduct).Filter(…)` | `metamodel.go` do `dgw build -l go` |
| Rust | `Products::filter(Products::PRICE.gt(var("min")))` | `model.rs` do `dgw build -l rust` |

Elas escrevem o mesmo texto de λORM que uma consulta escrita à mão: [Consultas tipadas](../usage/TypedQueries.md).

## O cliente de administração {#admin}

Cada cliente tem um cliente da porta `management` do gateway (`http(s)://host:port[/basePath]`): a API que o `dgw` e a
IDE usam ([Administração](../data-gateway/Admin.md)). Ele abre uma sessão (`login` com um usuário e sua senha, uma API
key ou um token), e então: os workspaces e seu `lambdaORM.yaml` (ler, escrever, alterar, validar, referências,
variáveis), os comandos de λORM em um stage como jobs (`push`, `pull`, `fetch`, `import`, `export`, `introspect`…, com
sua prévia), o código de um schema (`build`) e a estrutura dos seus bancos de dados.

Ele vai pela API REST de `/admin` por padrão, ou pelo **MCP de management** (`POST {basePath}/admin/mcp`, gateway ≥
9.6): cada método chama sua ferramenta (`admin_me`, `admin_schema_get`, `admin_command_run`…) e responde o mesmo que
por REST. A sessão sempre é aberta por REST. `tools()` lista as ferramentas e `callTool(name, args)` chama qualquer
uma. As ferramentas que escrevem (`admin_schema_put`, `admin_command_run`, `admin_variables_set`…) existem só quando o
gateway tem `mcp.adminWrites: true`, desligado por padrão: sem ele falham com o código `forbidden`.

| Cliente | Pelo MCP de management |
| --- | --- |
| Node | `createAdmin(url, { transport: 'mcp' })` |
| Java | `new AdminClient(url, AdminTransport.MCP)` |
| C# | `new AdminClient(url, new AdminOptions { Transport = AdminTransport.Mcp })` |
| Python | `AdminClient(url, transport="mcp")` |
| Go | `admin.New(url, admin.WithTransport(admin.MCP))` |
| Rust | `AdminClient::new(url)?.with_transport(AdminTransport::Mcp)` |

## Erros {#errors}

Toda operação que falha dá um erro com um `code` que é o mesmo em todos os transportes e em todos os clientes (em
maiúsculas em Java e Python, `ErrorCode.UNIQUE`; em Pascal case em C# e Rust, `ErrorCode.Unique`):

| Código | Quando |
| --- | --- |
| `invalid` | 400, 415 ou 422: a consulta, o modelo ou um valor está errado |
| `unauthorized` | 401: sem credencial, ou uma errada |
| `forbidden` | 403: a credencial não tem a permissão |
| `not_found` | 404: um nome que o schema não tem |
| `unique`, `foreign_key`, `conflict` | 409: uma chave única, uma chave estrangeira, qualquer outro conflito |
| `timeout` | 408 ou 504, ou o timeout da conexão se esgotou |
| `too_large`, `rate_limited`, `unavailable`, `internal` | 413, 429, 503 (o schema não está pronto), qualquer outro status |
| `truncated` | MCP: a lista foi cortada em `mcp.maxRows` |
| `unsupported` | a operação não está nesse transporte |
| `transport` | a conexão falhou |

O erro também tem o nome que o gateway lhe deu, seu status HTTP, o código do banco de dados e, para uma falha do banco
de dados, sua `category` (`unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`,
`query_timeout`, a mesma para todos os dialetos) e a `entity` e a `action` da sentença que falhou. Para um nome que não
existe, os mais próximos (`suggestions`).

## A suíte de conformidade {#conformance}

Todos os clientes passam a mesma suíte,
[`packages/conformance`](https://github.com/lambda-orm/data-gateway/tree/main/packages/conformance) do repositório do
gateway, contra um gateway real com Postgres e Northwind: cada caso (consultas, escritas, erros, o schema, credenciais
JWT e basic, views e papéis, consultas nomeadas, streams, transações…) roda em cada transporte, e a mesma consulta tem
que dar o mesmo resultado, e o mesmo erro o mesmo código, seja qual for o cliente e o transporte. O `dgw` também a
roda, cada operação como seu comando. É o que mantém os clientes como uma só API.

## Lado a lado {#side-by-side}

| | Node | Python | Go |
| --- | --- | --- | --- |
| Conectar | `const gw = await connect(url, { apiKey })` | `gw = connect(url, api_key=key)` | `gw, err := gateway.Connect(ctx, url, gateway.WithAPIKey(key))` |
| Uma consulta | `await gw.execute<Product[]>(query, data)` | `gw.execute(query, data, factory=Product.from_json)` | `gateway.ExecuteInto[[]Product](ctx, gw, query, data, nil)` |
| Uma consulta nomeada | `await gw.query(name, data)` | `gw.query(name, data)` | `gw.Query(ctx, name, data, nil)` |
| O schema | `await gw.schema.search(text)` | `gw.schema.search(text)` | `gw.Schema.Search(ctx, text)` |
| Um erro | `error instanceof GatewayError && error.code === 'unique'` | `except GatewayError as e: e.code is ErrorCode.UNIQUE` | `gateway.IsCode(err, gateway.CodeUnique)` |
| Fechar | `await gw.close()` | `gw.close()` (`with connect(…)`) | `gw.Close()` |

| | Rust | C# | Java |
| --- | --- | --- | --- |
| Conectar | `Client::connect(url, Options::new().api_key(key)).await?` | `await GatewayClient.ConnectAsync(url, new() { ApiKey = key })` | `GatewayClient.connect(url, GatewayOptions.builder().apiKey(key).build())` |
| Uma consulta | `gw.execute_as::<Vec<Product>>(query, data, None).await?` | `await gw.ExecuteAsync<List<Product>>(query, data)` | `gw.execute(query, data, null, new TypeReference<List<Product>>() {})` |
| Uma consulta nomeada | `gw.query(name, data, None).await?` | `await gw.QueryAsync(name, data)` | `gw.query(name, data, null)` |
| O schema | `gw.schema().search(text).await?` | `await gw.Schema.SearchAsync(text)` | `gw.schema().search(text)` |
| Um erro | `e.is(ErrorCode::Unique)` | `catch (GatewayException e) when (e.Code == ErrorCode.Unique)` | `e.is(ErrorCode.UNIQUE)` |
| Fechar | `gw.close().await` | `await gw.DisposeAsync()` (`await using`) | `gw.close()` (`try (…)`) |

O nome de uma consulta nomeada é `[namespace.]name` ([consultas nomeadas](../data-gateway/Rest.md#named-queries)):
`gw.query("Northwind.customersOf", { country: "Germany" })`, igual em todos os clientes.

## Outras linguagens {#other}

O gateway serve o documento OpenAPI 3 da API REST em `/openapi.json` (Swagger UI em `/doc`): com ele dá para gerar um
cliente para qualquer linguagem com o [OpenAPI Generator](https://openapi-generator.tech), ou chamar a API com qualquer
biblioteca HTTP:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{ "query": "Products.filter(p => p.price > min).map(p => p.name)", "data": { "min": 100 } }'
```

## Agentes de IA {#ai}

Pelo [MCP](../data-gateway/Mcp.md):

```sh
claude mcp add --transport http northwind http://localhost:8081/mcp --header "X-Api-Key: reader-demo-key"
```

## Web {#web}

A [IDE](../ide/index.md) do gateway, e [`@lambdaorm/ui`](../ide/Embedding.md) para colocá-la em uma aplicação sua. O
gateway não responde CORS: uma aplicação web o chama a partir do seu backend.
