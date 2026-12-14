# Errores {#errors}

Toda operación que falla lanza una `GatewayException`, en cualquier transporte. Decide por su `Code`: es el mismo en
REST, WebSocket y MCP, y en todos los clientes del Data Gateway ([los códigos](../index.md#errors)).

```csharp
try
{
    await gw.ExecuteAsync("Categories.insert()", new { name = "Beverages" });
}
catch (GatewayException e) when (e.Code == ErrorCode.Unique)
{
    Console.WriteLine($"already exists ({e.Category} on {e.Entity}, database code {e.DbCode})");
}
catch (GatewayException e) when (e.Is(ErrorCode.Forbidden))
{
    Console.WriteLine($"not allowed: {e.Message}");
}
catch (GatewayException e)
{
    Console.WriteLine(e);   // "invalid (SchemaError): …": the code, the name and the message
}
```

## GatewayException {#exception}

| Propiedad | |
| --- | --- |
| `Code` | el `ErrorCode`, el mismo en todo transporte |
| `Message` | lo que dijo el gateway |
| `Name` | el nombre que el gateway le dio al error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | el status HTTP que respondió el gateway (también en WebSocket y MCP); 0 cuando no hay |
| `DbCode` | el código de la base de datos para un error de la base de datos (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | qué tipo de falla de la base de datos es, la misma para todo dialecto (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout` |
| `Entity`, `Action` | la entidad y la acción (`insert`, `update`, `delete`, `select`) de la sentencia que falló |
| `Suggestions` | para nombres de la consulta que no existen: `Suggestion(Name, DidYouMean)` con los más cercanos del schema |
| `Transport` | el transporte por el que fue la operación |
| `Operation` | la operación de la API que falló: `execute`, `entities`, … |

`e.Is(code)` es `e.Code == code`. `ToString()` da `code (Name): message`.

## Los códigos {#codes}

| `ErrorCode` | `Text()` | Cuándo |
| --- | --- | --- |
| `Invalid` | `invalid` | 400, 415 o 422: la consulta, el modelo o un valor está mal (`SchemaError`, `SintaxisError`, `ValidationError`…); un stream de una escritura; un archivo de un tipo que su almacenamiento no acepta |
| `Unauthorized` | `unauthorized` | 401: sin credencial, o una incorrecta |
| `Forbidden` | `forbidden` | 403: a la credencial le falta el permiso; transacciones interactivas deshabilitadas; una herramienta de management que escribe sin `mcp.adminWrites` |
| `NotFound` | `not_found` | 404: un nombre que el schema no tiene, una transacción que no existe, o un `throw { status: 404 }` de un script |
| `Unique` | `unique` | 409: una clave única |
| `ForeignKey` | `foreign_key` | 409: una clave foránea |
| `Conflict` | `conflict` | cualquier otro 409: una transacción ocupada, un comando mientras corre otro, un `lambdaORM.yaml` escrito mientras tanto |
| `Timeout` | `timeout` | 408 o 504, o la operación tardó más que el `Timeout` de la conexión |
| `TooLarge` | `too_large` | 413 |
| `RateLimited` | `rate_limited` | 429: demasiadas peticiones, o demasiadas transacciones abiertas |
| `Unavailable` | `unavailable` | 503: el schema no está listo (está cargando, o falló) |
| `Internal` | `internal` | cualquier otro status (500, 501 de lo que [todavía no está disponible](Streams.md#not-yet)), o un resultado que no se decodifica en `T` |
| `Truncated` | `truncated` | MCP: la lista se cortó en `mcp.maxRows` (ver [`TruncatedRows`](Connection.md#options)) |
| `Unsupported` | `unsupported` | la operación no está en ese transporte: un stream en MCP, `On` y `SubscribeAsync` fuera de WebSocket, `SchemasAsync` y `Files` en MCP, `RequestAsync` de un cliente de administración sobre MCP |
| `Transport` | `transport` | falló la conexión: rechazada, cerrada, un handshake rechazado, un stream cortado antes de su fin |

`Unique` y `ForeignKey` salen de la `Category` que da el gateway; sin ella, de los códigos de las bases de datos
(`ErrorCodes.Of(status, dbCode, category)` es la regla). `code.Text()` es el código como lo escriben los otros
clientes y `dgw`.

## Cancelación y timeout {#cancel}

Una cancelación de tu `CancellationToken` sigue siendo una `OperationCanceledException`: es tu decisión, no un error
del gateway. Cuando se agota el `Timeout` de la conexión, el cliente lanza una `GatewayException` con
`ErrorCode.Timeout`.

```csharp
using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
try
{
    await gw.ExecuteAsync("Orders.include(p => p.details)", null, null, cts.Token);
}
catch (OperationCanceledException) { /* cancelled by us */ }
catch (GatewayException e) when (e.Code == ErrorCode.Timeout) { /* the timeout of the connection */ }
```

## Un nombre que no existe {#suggestions}

Una consulta con una entidad o una propiedad que el schema no tiene falla con `Invalid` o `NotFound`, y `Suggestions`
da los nombres más cercanos:

```csharp
catch (GatewayException e) when (e.Suggestions.Count > 0)
{
    foreach (var s in e.Suggestions)
        Console.WriteLine($"{s.Name}? did you mean {string.Join(", ", s.DidYouMean ?? [])}");
}
```

## Reintentos {#retries}

El cliente no reintenta: un reintento es una decisión del programa, porque una escritura que falló puede haberse
hecho.

| Código | ¿Reintentar? |
| --- | --- |
| `Unavailable`, `RateLimited`, `Transport` | sí, con una espera que crece: el gateway o la red volverán |
| `Timeout` | una lectura, sí; una escritura, solo si es idempotente (un `UpsertAsync`, un `MergeAsync`), o después de leer si se hizo |
| `Conflict` con `Category` `deadlock`, `serialization` o `lock_timeout` | sí, la transacción o el script entero otra vez |
| `Invalid`, `Unauthorized`, `Forbidden`, `NotFound`, `Unique`, `ForeignKey`, `TooLarge`, `Truncated`, `Unsupported` | no: la misma petición vuelve a fallar |

```csharp
async Task<T> WithRetry<T>(Func<Task<T>> call, int attempts = 4)
{
    for (var i = 1; ; i++)
    {
        try { return await call(); }
        catch (GatewayException e) when (i < attempts && e.Code is ErrorCode.Unavailable or ErrorCode.RateLimited or ErrorCode.Transport)
        {
            await Task.Delay(TimeSpan.FromMilliseconds(200 * Math.Pow(2, i)));
        }
    }
}

var products = await WithRetry(() => gw.ExecuteAsync<List<Product>>("Products.sort(p => p.name)"));
```

Con `Microsoft.Extensions.Http.Resilience` o Polly la misma regla va en una política que maneja `GatewayException` por
su `Code`.

## Errores del cliente de administración {#admin}

`AdminClient` lanza la misma `GatewayException`. `CommandAsync` convierte un job que falló en una, con el status y el
mensaje del job (`JobError`), y el nombre del comando como `Operation`. Una vista previa vencida o un `lambdaORM.yaml`
que cambió es `Conflict` (409): pide la vista previa de nuevo.
