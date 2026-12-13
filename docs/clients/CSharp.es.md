# Cliente de C# {#csharp}

[`LambdaOrm.DataGateway.Client`](https://www.nuget.org/packages/LambdaOrm.DataGateway.Client) (namespace
`LambdaOrm.DataGateway`) es el mismo cliente en C#: las mismas cadenas de conexión, los mismos cinco transportes, las
mismas operaciones y los mismos códigos de error, y pasa la misma suite de conformidad. Necesita .NET 8 o posterior y
no tiene dependencias: `HttpClient`, `ClientWebSocket` y `System.Text.Json`.

## Antes de empezar {#before-you-start}

Estos pasos usan el gateway de [Primeros pasos](../data-gateway/GettingStarted.md) (Northwind,
sus pasos 1 a 3: `docker compose up -d` y los datos importados):

| Transporte | Cadena de conexión | |
| --- | --- | --- |
| REST | `http://localhost:8080/` | la opción por defecto |
| WebSocket | `ws://localhost:8083/` | una conexión para todas las operaciones; suscripciones y notificaciones |
| MCP | `mcp+http://localhost:8081/` | cuando solo está abierto el puerto del MCP |

El camino después del puerto es la **ruta del esquema**: `/` ahí, porque ese ejemplo sirve un solo esquema en la raíz;
en un gateway con varios, `http://gateway:8080/iot/v1`. Las credenciales son sus claves `reader-demo-key` (lee) y
`backend-demo-key` (también escribe).

## 1. Crear el proyecto {#csharp-in-a-project}

```sh
dotnet new console -o Shop && cd Shop
```

## 2. Agregar el cliente

```sh
dotnet add package LambdaOrm.DataGateway.Client
```

## 3. Decir dónde está el gateway

Las mismas variables que en Node y Go:

```sh
export DATA_GATEWAY_URL=http://localhost:8080/
export DATA_GATEWAY_API_KEY=reader-demo-key
```

(en PowerShell, `$env:DATA_GATEWAY_URL = "http://localhost:8080/"`).

## 4. Conectar, consultar, manejar los errores

`Program.cs`:

```csharp
using LambdaOrm.DataGateway;

// null toma DATA_GATEWAY_URL; la clave, DATA_GATEWAY_API_KEY (o new GatewayOptions { ApiKey = … })
await using var gw = await GatewayClient.ConnectAsync(null);

var products = await gw.ExecuteAsync<List<Product>>(
    "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
    new { minPrice = 50 });
foreach (var p in products)
    Console.WriteLine(FormattableString.Invariant($"{p.Name} {p.Price:F2}"));

try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
    Console.WriteLine("added");
}
catch (GatewayException e) when (e.Code == ErrorCode.Unique)
{
    Console.WriteLine("it already exists");
}
catch (GatewayException e)
{
    Console.WriteLine($"{e.Code.Text()}: {e.Message}");
}

record Product(string Name, double Price);
```

## 5. Ejecutarlo

```sh
dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
forbidden: "reader" may not write Categories (shop.reader, stage default)
```

y con la clave que escribe, la base rechaza la categoría repetida, con el mismo código en todas las bases:

```sh
DATA_GATEWAY_API_KEY=backend-demo-key dotnet run
```

```text
Côte de Blaye 263.50
Thüringer Rostbratwurst 123.79
Mishi Kobe Niku 97.00
it already exists
```

`ExecuteAsync<T>` decodifica el resultado en un tipo (un record o una clase por sus propiedades, una lista de ellos);
sin `<T>` lo da como un `JsonNode`. `data` es cualquier objeto (`new { minPrice = 50 }`, un record, un diccionario),
escrito en camelCase como el gateway. Toda operación recibe un `CancellationToken` opcional.

## 6. Otro transporte

```sh
DATA_GATEWAY_URL=ws://localhost:8083/ dotnet run          # WebSocket
DATA_GATEWAY_URL=mcp+http://localhost:8081/ dotnet run    # MCP
```

## 7. En un servidor

Un `GatewayClient` sirve a toda la aplicación (se puede usar desde varias peticiones a la vez): un singleton de
ASP.NET Core (`dotnet new web`):

```csharp
using LambdaOrm.DataGateway;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton(await GatewayClient.ConnectAsync(builder.Configuration["DataGateway:Url"]));
var app = builder.Build();

app.MapGet("/products", async (GatewayClient gw, CancellationToken cancel) =>
{
    try
    {
        return Results.Ok(await gw.ExecuteAsync("Products.map(p => ({ name: p.name, price: p.price })).page(1, 20)", cancel: cancel));
    }
    catch (GatewayException e) when (e.Code == ErrorCode.Forbidden)
    {
        return Results.StatusCode(StatusCodes.Status403Forbidden);
    }
    catch (GatewayException e)
    {
        return Results.Problem(e.Message, statusCode: StatusCodes.Status502BadGateway);
    }
});

app.Run();
```

## Qué más hace {#csharp-more}

Las opciones de una consulta, `QueryOptions`, tienen desde 0.2.0 `IncludeNull` e `IncludeEmpty`: desde el gateway 6.0.0
una lectura omite las propiedades cuyo valor es `null`, `""` o `[]`, y ellas las conservan
(`new QueryOptions { IncludeNull = true }`; [las opciones](index.md#options)).

Las opciones de `ConnectAsync`, en `GatewayOptions`: `ApiKey`, `ApiKeyHeader`, `Token`, `TokenProvider` (el token de
un proveedor de identidad, pedido en cada petición), `Headers`, `Timeout` (30 s por defecto), `Stage`, `TruncatedRows`
(MCP: las filas cortadas en `mcp.maxRows` en lugar del error `Truncated`) y `HttpClient`. El resto de la API es la de
Node con los nombres de .NET: `ExecuteScriptAsync`, `ExecuteQueuedAsync`, `PlanAsync`, `MetadataAsync`,
`QueriesAsync`, `QueryAsync`, `ApprovalAsync`, `WhoamiAsync`, `gw.Schema.SearchAsync`, `gw.Stage.ExportAsync`,
`gw.General.HealthAsync`, … Un error es una `GatewayException` con su `Code`, `Name`, `Status`, `DbCode` y
`Suggestions`. Con una conexión `ws://`, `SubscribeAsync` se entera de los [cambios de los datos](../data-gateway/Changes.md) y `On`
recibe las [notificaciones](../data-gateway/WebSocket.md#notifications):

```csharp
await using var subscription = await gw.SubscribeAsync(new SubscribeTarget { Entity = "Orders" },
    e => Console.WriteLine($"{e.Type} {e.Params["action"]}")); // en el hilo que lee el socket: no bloquearlo
```

### El gateway, sus tipos y sus archivos {#gateway-files}

Desde 0.4.0, lo que el gateway 8 sirve además de las consultas: `gw.General.PingAsync()`, `gw.General.SchemasAsync()` (en una conexión a la raíz del gateway, `http://localhost:8080`), `gw.Schema.TypingsAsync()` y `gw.Files` (`ListAsync()`, `UploadAsync(entity, property, new FileUploadRequest { Name, Type, Size })`, `UrlAsync(entity, property, key)`). Typings, schemas y los archivos están en REST y
WebSocket; en MCP fallan con el código `unsupported` ([las operaciones](index.md#gateway-files)).

```csharp
var pong = await gw.General.PingAsync();           // pong.Message == "pong"
var typings = await gw.Schema.TypingsAsync();      // las declaraciones TypeScript del dominio
var files = await gw.Files.ListAsync();            // las propiedades que guardan archivos
```

### Leer en streaming {#stream}

Desde 0.5.0, `gw.StreamAsync<T>(query, data, options)` lee una consulta en streaming: un `IAsyncEnumerable` de sus
filas, decodificadas en `T`, a medida que el gateway las lee, nunca el resultado entero en memoria, en lotes de
`QueryOptions.BatchSize` filas (de 1 a 10 000); `StreamBatchesAsync` las da de a un lote (un `JsonArray` cada uno).
Salir del `await foreach` antes de su fin detiene la lectura en el gateway.

```csharp
var options = new QueryOptions { BatchSize = 500 };
await foreach (var p in gw.StreamAsync<Product>("Products.map(p => ({ name: p.name, price: p.price }))", null, options))
    Console.WriteLine(FormattableString.Invariant($"{p.Name} {p.Price:F2}"));
```

Necesita un gateway 8.2 o posterior, en REST (`POST /execute` con `Accept: application/x-ndjson`) y WebSocket
(`query.stream`); en MCP falla con el código `unsupported`. Solo lecturas: una escritura, o una consulta entre varias
fuentes, falla con el código `invalid` (`StreamNotSupportedError`). Un error después de las primeras filas llega en el
bucle, con el mismo código que el de una consulta; un stream cortado antes de su fin es el código `transport`
([todos los clientes](index.md#stream)).

Desde 0.5.0, REST pide sus respuestas comprimidas (`gzip`, `br`: la `AutomaticDecompression` del `HttpClient` que crea el cliente; uno dado en
`GatewayOptions.HttpClient` se usa tal como es) y las descomprime: un resultado grande de un gateway con
`server.compression` (8.2) viaja varias veces más pequeño.
