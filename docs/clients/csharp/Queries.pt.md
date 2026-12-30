# Consultas {#queries}

Uma consulta é o texto de uma [expressão de λORM](../../queries/Query-Language.md) com suas variáveis em `data`. O
gateway a executa com as permissões da credencial, no stage e na view que as opções dizem.

## Executar {#execute}

```csharp
Task<JsonNode?> ExecuteAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

`data` é qualquer objeto: um anônimo (`new { minPrice = 50 }`), um record, uma classe do modelo, um dicionário, um
`JsonNode`. O cliente o escreve em camelCase com `GatewayClient.Json` (as `JsonSerializerOptions` da web), e lê um
resultado em `T` com as mesmas opções: uma classe ou um record por suas propriedades, uma lista deles, um número.

```csharp
// a read: its rows
var products = await gw.ExecuteAsync<List<Product>>(
    "Products.filter(p => p.categoryId == categoryId).sort(p => p.name)", new { categoryId = 1 });

// the result as JSON, when its shape is not a type of the program
JsonNode? totals = await gw.ExecuteAsync(
    "Orders.map(p => ({ customer: p.customerId, total: sum(p.details.unitPrice * p.details.quantity) }))");

// a write: what λORM answers (an insert, the keys it generated; an update or a delete, the rows)
var created = await gw.ExecuteAsync("Categories.insert()", new { name = "Drinks", description = "soft drinks" });
long id = (long)created!["id"]!;
```

Um resultado que não decodifica em `T` é uma `GatewayException` com `ErrorCode.Internal`. A linguagem de consultas,
suas cláusulas e suas funções estão em [Consultas](../../queries/Query-Language.md): [select](../../queries/Select.md),
[include](../../queries/Include.md), [agrupamento](../../queries/Grouping.md), [insert](../../queries/Insert.md),
[update](../../queries/Update.md), [delete](../../queries/Delete.md).

## Como as linhas chegam {#rows}

Desde a 0.11.0, com um gateway ≥ 9.50.0 e por `http(s)://`, as linhas chegam em binário (`application/vnd.lambdaorm.rows`) e vão
direto para o tipo do programa: `ExecuteAsync<T>`, as consultas nomeadas, as transações e `StreamAsync<T>`. Não há nada a mudar: os valores são os mesmos que com JSON, e com um
gateway anterior, por WebSocket e por MCP é JSON.

São decodificadas enquanto chegam, então a resposta inteira não fica em memória. Os tipos com conversores, polimorfismo ou propriedades
`required` continuam sendo lidos por `System.Text.Json`, com os mesmos valores.

## As opções de uma consulta {#options}

`QueryOptions` é um record: toda propriedade é opcional, e `null` é o padrão do gateway.

| `QueryOptions` | |
| --- | --- |
| `Stage` | o stage em que a consulta roda (o `Stage` da conexão o preenche quando vazio) |
| `View` | a view do schema que a consulta vê: um `view.role` ([o papel e o stage](../../data-gateway/Security.md#choice)) |
| `Context` | um `JsonObject`: o contexto que os valores padrão e as restrições leem (só as chaves que o schema deixa o cliente escolher: [contexto](../../data-gateway/Security.md#context)) |
| `IncludeNull`, `IncludeEmpty` | uma leitura mantém as propriedades cujo valor é `null`, ou `""` e `[]` (por padrão as deixa de fora) |
| `ChunkSize` | as linhas de cada sentença de um include |
| `TryAllCan` | testa todas as restrições e responde todas as que falham |
| `MaxRows` | uma consulta entre sources: as linhas que pode trazer para ordenar ou agrupar em memória |
| `BatchSize` | só para uma [leitura em streaming](Streams.md): as linhas de cada lote |

```csharp
var options = new QueryOptions
{
    Stage = "test",
    View = "shop.seller",
    Context = new JsonObject { ["region"] = "EU" },
    IncludeNull = true,
};
var customers = await gw.ExecuteAsync<List<Customer>>("Customers.filter(p => p.country == country)",
    new { country = "Germany" }, options);
```

## O que uma consulta faria {#plan}

Estas operações não executam a consulta:

| | Responde |
| --- | --- |
| `PlanAsync(query, options)` | `JsonObject`: as sentenças que executaria, em qual source e dialeto |
| `MetadataAsync(query)` | `JsonObject`: o que lê e devolve |
| `ModelAsync(query)` | `List<JsonObject>`: as propriedades que devolve, com seus tipos |
| `ParametersAsync(query)` | `List<JsonObject>`: as variáveis de que precisa, com seus tipos |
| `ConstraintsAsync(query)` | `JsonObject`: as restrições que uma escrita verifica |

```csharp
var plan = await gw.PlanAsync("Orders.include(p => p.details).filter(p => p.id == id)");
Console.WriteLine(plan.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));

foreach (var p in await gw.ParametersAsync("Products.filter(p => p.price > minPrice)"))
    Console.WriteLine($"{p["name"]}: {p["type"]}");
```

Mais em [Metadata](../../queries/Metadata.md).

## Consultas nomeadas {#named}

Os projetos de um schema podem declarar consultas com nome ([a aplicação](../../schema/SchemaDefinition-Application.md)).
Um programa as executa pelo nome completo, `<projeto>.<consulta>`, com seus parâmetros, sem conhecer seu texto:

```csharp
foreach (var q in await gw.QueriesAsync())
    Console.WriteLine($"{q.Name} ({string.Join(", ", q.Parameters.Select(p => p["name"]))}) writes: {q.Writes}");

var beverages = await gw.QueryAsync<List<Category>>("Northwind.categoryByName", new { name = "Beverages" });
```

| | |
| --- | --- |
| `QueriesAsync()` | `List<NamedQuery>`: as que a credencial pode usar, cada uma com `Name`, `Description`, `Parameters`, `Model` e `Writes` (nunca seu texto) |
| `QueryAsync(name, data, options)`, `QueryAsync<T>(…)` | executa uma pelo nome: `POST /queries/{name}` no REST, a ferramenta `query_[<namespace>__]<consulta>` no MCP |

O gateway executa por nome só os elementos de `type: query`; um script de um projeto é chamado de um script com
`orm.executeQuery` ([Script](../../usage/Script.md#a-script-with-a-name-in-a-project)). As consultas nomeadas em cada
transporte: [REST](../../data-gateway/Rest.md#named-queries), [MCP](../../data-gateway/Mcp.md#named-queries).

## Scripts {#scripts}

```csharp
Task<JsonNode?> ExecuteScriptAsync(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteScriptAsync<T>(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
```

Um script de λORM roda no gateway em uma transação: todas as suas escritas, ou nenhuma. Seu valor é o da sua última
sentença. O gateway precisa de `scripts.enabled` na sua configuração ([Script](../../usage/Script.md)).

```csharp
var categories = await gw.ExecuteScriptAsync<List<Category>>("""
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """, new { category = new { name = "Drinks", description = "soft drinks" } });
```

No gateway um script chama só `orm.execute(query, data)` e `orm.executeQuery(name, data, options)`, e seus
limites são os da configuração (`scripts: { maxLength, timeoutMs, maxIterations }`): o `Timeout` e o `MaxIterations`
de `ScriptOptions` (umas `QueryOptions` com esses dois a mais) não são levados em conta. Para escrever várias coisas
com código seu entre elas, use uma [transação interativa](Transactions.md).

## O schema {#schema}

`gw.Schema` lê o schema como o gateway o carregou, filtrado pelo que a credencial vê. Um nome que não existe falha com
`ErrorCode.NotFound`.

| `gw.Schema` | Responde |
| --- | --- |
| `GetAsync()` | `JsonObject`: o schema inteiro |
| `VersionAsync()` | `VersionInfo`: a versão do schema |
| `DomainAsync()` | `JsonObject`: as entidades e os enums |
| `EntitiesAsync()`, `EntityAsync(entity)` | as entidades, ou uma |
| `EnumsAsync()`, `EnumAsync(name)` | os enums, ou um |
| `SourcesAsync()`, `SourceAsync(source)` | `Source(Name, Dialect)`: os sources, ou um |
| `MappingsAsync()`, `MappingAsync(mapping)`, `EntityMappingAsync(mapping, entity)` | os mappings, um, ou uma entidade de um |
| `StagesAsync()`, `StageAsync(stage)` | os stages, ou um |
| `ViewsAsync()` | `List<string>`: as views que a credencial pode usar |
| `SearchAsync(text)` | `DomainSearch`: as entidades, propriedades e relações cujo nome contém o texto, uma linha cada (`Matches`; `More` além de 40, `DidYouMean` quando nada coincide) |
| `DescribeAsync(entities)` | `DescribedEntities`: duas linhas por entidade, e os nomes que não existem com os mais próximos (`NotFound`) |
| `TypingsAsync()` | `string`: as declarações de TypeScript do domínio |

`SearchAsync` e `DescribeAsync` dão um schema grande como texto compacto, para um programa ou um agente que o explora:

```csharp
var found = await gw.Schema.SearchAsync("price");
found.Matches.ToList().ForEach(Console.WriteLine);
var described = await gw.Schema.DescribeAsync(["Products", "Categories"]);
```

## Os stages {#stages}

`gw.Stage` lê e carrega os dados de um stage, como o `SchemaData` de λORM:

| `gw.Stage` | |
| --- | --- |
| `ExistsAsync(stage)` | `bool`: se o stage tem suas tabelas |
| `ExportAsync(stage)` | `JsonObject`: os dados do stage |
| `ImportAsync(stage, data)` | carrega dados (como `ExportAsync` os dá) no stage |

```csharp
var data = await gw.Stage.ExportAsync("default");
await gw.Stage.ImportAsync("test", data);
```

A estrutura do stage (push, pull, drop…) é um comando do [cliente de administração](Admin.md#commands).

## O gateway e a credencial {#gateway}

| | Responde |
| --- | --- |
| `General.VersionAsync()` | `VersionInfo`: a versão do gateway |
| `General.HealthAsync()` | `Health(Message, Time, Uptime)`: se está no ar |
| `General.PingAsync()` | `Pong(Message, Time)`: responde, sem verificar o schema (no MCP, o `ping` próprio do MCP, sem `Time`) |
| `General.SchemasAsync()` | `List<SchemaState>`: os schemas e seu estado, numa conexão à [raiz](Connection.md#root) |
| `WhoamiAsync()` | `Whoami`: a credencial (`Name`), suas `Permissions`, o `Schema`, se pode executar `Scripts`, e o resto em `Other` (papéis, contexto…) |

```csharp
var me = await gw.WhoamiAsync();
Console.WriteLine($"{me.Name}: {string.Join(", ", me.Permissions)}");
```

## Aprovações {#approvals}

Uma escrita que o gateway retém até que uma pessoa a aprove responde na hora com uma aprovação pendente
([aprovações](../../data-gateway/Security.md#approvals)). `GatewayClient.IsApprovalPending(result)` diz isso, e
`ApprovalAsync(id)` seu estado agora (`pending`, `approved`, `done` com seu `Result`, `failed`, `rejected` com seu
`Reason`, `expired`). As aprovações ainda não estão disponíveis: o gateway as responde com 501.

```csharp
var result = await gw.ExecuteAsync("Orders.delete()", new { id = 10248 });
if (GatewayClient.IsApprovalPending(result) is { } pending)
{
    var approval = await gw.ApprovalAsync(pending.Approval);
    Console.WriteLine($"{approval.Status}, expires {approval.ExpiresAt}");
}
```
