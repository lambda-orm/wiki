# Consultas {#queries}

Una consulta es el texto de una [expresión de λORM](../../queries/Query-Language.md) con sus variables en `data`. El
gateway la ejecuta con los permisos de la credencial, en el stage y la view que dicen las opciones.

## Ejecutar {#execute}

```csharp
Task<JsonNode?> ExecuteAsync(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteAsync<T>(string query, object? data = null, QueryOptions? options = null, CancellationToken cancel = default)
```

`data` es cualquier objeto: uno anónimo (`new { minPrice = 50 }`), un record, una clase del modelo, un diccionario, un
`JsonNode`. El cliente lo escribe en camelCase con `GatewayClient.Json` (las `JsonSerializerOptions` de la web), y lee
un resultado en `T` con las mismas opciones: una clase o un record por sus propiedades, una lista de ellos, un número.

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

Un resultado que no se decodifica en `T` es una `GatewayException` con `ErrorCode.Internal`. El lenguaje de consultas,
sus cláusulas y sus funciones están en [Consultas](../../queries/Query-Language.md): [select](../../queries/Select.md),
[include](../../queries/Include.md), [agrupación](../../queries/Grouping.md), [insert](../../queries/Insert.md),
[update](../../queries/Update.md), [delete](../../queries/Delete.md).

## Cómo llegan las filas {#rows}

Desde la 0.11.0, con un gateway ≥ 9.50.0 y por `http(s)://`, las filas llegan en binario (`application/vnd.lambdaorm.rows`) y pasan
directo al tipo del programa: `ExecuteAsync<T>`, las consultas con nombre, las transacciones y `StreamAsync<T>`. No hay nada que cambiar: los valores son los mismos que con JSON, y con un
gateway anterior, por WebSocket y por MCP es JSON.

Se decodifican mientras llegan, así que la respuesta entera no está en memoria. Los tipos con conversores, polimorfismo o propiedades
`required` los sigue leyendo `System.Text.Json`, con los mismos valores.

## Las opciones de una consulta {#options}

`QueryOptions` es un record: toda propiedad es opcional, y `null` es el valor por defecto del gateway.

| `QueryOptions` | |
| --- | --- |
| `Stage` | el stage en que corre la consulta (el `Stage` de la conexión lo llena cuando está vacío) |
| `View` | la view del schema que ve la consulta: un `view.role` ([el rol y el stage](../../data-gateway/Security.md#choice)) |
| `Context` | un `JsonObject`: el contexto que leen los valores por defecto y las restricciones (solo las claves que el schema deja elegir al cliente: [contexto](../../data-gateway/Security.md#context)) |
| `IncludeNull`, `IncludeEmpty` | una lectura conserva las propiedades cuyo valor es `null`, o `""` y `[]` (por defecto las deja fuera) |
| `ChunkSize` | las filas de cada sentencia de un include |
| `TryAllCan` | prueba todas las restricciones y responde todas las que fallan |
| `MaxRows` | una consulta entre sources: las filas que puede traer para ordenar o agrupar en memoria |
| `BatchSize` | solo para una [lectura en streaming](Streams.md): las filas de cada lote |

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

## Qué haría una consulta {#plan}

Estas operaciones no ejecutan la consulta:

| | Responde |
| --- | --- |
| `PlanAsync(query, options)` | `JsonObject`: las sentencias que ejecutaría, en qué source y dialecto |
| `MetadataAsync(query)` | `JsonObject`: lo que lee y devuelve |
| `ModelAsync(query)` | `List<JsonObject>`: las propiedades que devuelve, con sus tipos |
| `ParametersAsync(query)` | `List<JsonObject>`: las variables que necesita, con sus tipos |
| `ConstraintsAsync(query)` | `JsonObject`: las restricciones que comprueba una escritura |

```csharp
var plan = await gw.PlanAsync("Orders.include(p => p.details).filter(p => p.id == id)");
Console.WriteLine(plan.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));

foreach (var p in await gw.ParametersAsync("Products.filter(p => p.price > minPrice)"))
    Console.WriteLine($"{p["name"]}: {p["type"]}");
```

Más en [Metadata](../../queries/Metadata.md).

## Consultas con nombre {#named}

Los proyectos de un schema pueden declarar consultas con nombre ([la aplicación](../../schema/SchemaDefinition-Application.md)).
Un programa las ejecuta por su nombre completo, `<proyecto>.<consulta>`, con sus parámetros, sin conocer su texto:

```csharp
foreach (var q in await gw.QueriesAsync())
    Console.WriteLine($"{q.Name} ({string.Join(", ", q.Parameters.Select(p => p["name"]))}) writes: {q.Writes}");

var beverages = await gw.QueryAsync<List<Category>>("Northwind.categoryByName", new { name = "Beverages" });
```

| | |
| --- | --- |
| `QueriesAsync()` | `List<NamedQuery>`: las que la credencial puede usar, cada una con `Name`, `Description`, `Parameters`, `Model` y `Writes` (nunca su texto) |
| `QueryAsync(name, data, options)`, `QueryAsync<T>(…)` | ejecuta una por su nombre: `POST /queries/{name}` en REST, la herramienta `query_[<namespace>__]<consulta>` en MCP |

El gateway ejecuta por nombre solo los elementos de `type: query`; un script de un proyecto se llama desde un
script con `orm.executeQuery` ([Script](../../usage/Script.md#a-script-with-a-name-in-a-project)). Las consultas con
nombre en cada transporte: [REST](../../data-gateway/Rest.md#named-queries), [MCP](../../data-gateway/Mcp.md#named-queries).

## Scripts {#scripts}

```csharp
Task<JsonNode?> ExecuteScriptAsync(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
Task<T> ExecuteScriptAsync<T>(string script, object? data = null, ScriptOptions? options = null, CancellationToken cancel = default)
```

Un script de λORM corre en el gateway en una transacción: todas sus escrituras, o ninguna. Su valor es el de su última
sentencia. El gateway necesita `scripts.enabled` en su configuración ([Script](../../usage/Script.md)).

```csharp
var categories = await gw.ExecuteScriptAsync<List<Category>>("""
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """, new { category = new { name = "Drinks", description = "soft drinks" } });
```

En el gateway un script llama solo a `orm.execute(query, data)` y `orm.executeQuery(name, data, options)`, y
sus límites son los de la configuración (`scripts: { maxLength, timeoutMs, maxIterations }`): el `Timeout` y el
`MaxIterations` de `ScriptOptions` (unas `QueryOptions` con esas dos más) no se toman. Para escribir varias cosas con
código propio entre ellas, usa una [transacción interactiva](Transactions.md).

## El schema {#schema}

`gw.Schema` lee el schema tal como lo cargó el gateway, filtrado por lo que ve la credencial. Un nombre que no existe
falla con `ErrorCode.NotFound`.

| `gw.Schema` | Responde |
| --- | --- |
| `GetAsync()` | `JsonObject`: el schema entero |
| `VersionAsync()` | `VersionInfo`: la versión del schema |
| `DomainAsync()` | `JsonObject`: las entidades y los enums |
| `EntitiesAsync()`, `EntityAsync(entity)` | las entidades, o una |
| `EnumsAsync()`, `EnumAsync(name)` | los enums, o uno |
| `SourcesAsync()`, `SourceAsync(source)` | `Source(Name, Dialect)`: los sources, o uno |
| `MappingsAsync()`, `MappingAsync(mapping)`, `EntityMappingAsync(mapping, entity)` | los mappings, uno, o una entidad de uno |
| `StagesAsync()`, `StageAsync(stage)` | los stages, o uno |
| `ViewsAsync()` | `List<string>`: las views que puede usar la credencial |
| `SearchAsync(text)` | `DomainSearch`: las entidades, propiedades y relaciones cuyo nombre contiene el texto, una línea cada una (`Matches`; `More` más allá de 40, `DidYouMean` cuando nada coincide) |
| `DescribeAsync(entities)` | `DescribedEntities`: dos líneas por entidad, y los nombres que no existen con los más cercanos (`NotFound`) |
| `TypingsAsync()` | `string`: las declaraciones de TypeScript del dominio |

`SearchAsync` y `DescribeAsync` dan un schema grande como texto compacto, para un programa o un agente que lo explora:

```csharp
var found = await gw.Schema.SearchAsync("price");
found.Matches.ToList().ForEach(Console.WriteLine);
var described = await gw.Schema.DescribeAsync(["Products", "Categories"]);
```

## Los stages {#stages}

`gw.Stage` lee y carga los datos de un stage, como el `SchemaData` de λORM:

| `gw.Stage` | |
| --- | --- |
| `ExistsAsync(stage)` | `bool`: si el stage tiene sus tablas |
| `ExportAsync(stage)` | `JsonObject`: los datos del stage |
| `ImportAsync(stage, data)` | carga datos (como los da `ExportAsync`) en el stage |

```csharp
var data = await gw.Stage.ExportAsync("default");
await gw.Stage.ImportAsync("test", data);
```

La estructura del stage (push, pull, drop…) es un comando del [cliente de administración](Admin.md#commands).

## El gateway y la credencial {#gateway}

| | Responde |
| --- | --- |
| `General.VersionAsync()` | `VersionInfo`: la versión del gateway |
| `General.HealthAsync()` | `Health(Message, Time, Uptime)`: si está arriba |
| `General.PingAsync()` | `Pong(Message, Time)`: responde, sin comprobar el schema (en MCP, el `ping` propio de MCP, sin `Time`) |
| `General.SchemasAsync()` | `List<SchemaState>`: los schemas y su estado, en una conexión a la [raíz](Connection.md#root) |
| `WhoamiAsync()` | `Whoami`: la credencial (`Name`), sus `Permissions`, el `Schema`, si puede ejecutar `Scripts`, y el resto en `Other` (roles, contexto…) |

```csharp
var me = await gw.WhoamiAsync();
Console.WriteLine($"{me.Name}: {string.Join(", ", me.Permissions)}");
```

## Aprobaciones {#approvals}

Una escritura que el gateway retiene hasta que una persona la aprueba responde enseguida con una aprobación pendiente
([aprobaciones](../../data-gateway/Security.md#approvals)). `GatewayClient.IsApprovalPending(result)` lo dice, y
`ApprovalAsync(id)` su estado ahora (`pending`, `approved`, `done` con su `Result`, `failed`, `rejected` con su
`Reason`, `expired`). Las aprobaciones todavía no están disponibles: el gateway las responde con 501.

```csharp
var result = await gw.ExecuteAsync("Orders.delete()", new { id = 10248 });
if (GatewayClient.IsApprovalPending(result) is { } pending)
{
    var approval = await gw.ApprovalAsync(pending.Approval);
    Console.WriteLine($"{approval.Status}, expires {approval.ExpiresAt}");
}
```
