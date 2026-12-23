# Errores {#errors}

Cada operación que falla devuelve un `*gateway.Error`. Su `Code` es el mismo en todos los transportes y en todos los
clientes del Data Gateway: decida según él, no según el mensaje.

```go
_, err := gw.Execute(ctx, "Categories.insert()", map[string]any{"name": "Beverages"}, nil)
if gateway.IsCode(err, gateway.CodeUnique) {
	// ya existe
}
var e *gateway.Error
if errors.As(err, &e) {
	fmt.Println(e.Code, e.Name, e.Status, e.DBCode, e.Category, e.Entity, e.Action, e.Suggestions)
}
```

`IsCode(err, code)` también ve un `*Error` envuelto por sus propios errores (`fmt.Errorf("…: %w", err)`). `err.Error()`
es `<code> (<Name>): <message>`.

## Los códigos {#codes}

| `Code` | Constante | Cuándo |
| --- | --- | --- |
| `invalid` | `CodeInvalid` | 400, 415, 422 o 428: la consulta, el modelo o un valor está mal (`SchemaError`, `SintaxisError`, `ValidationError`…); un stream de una escritura; una transacción ya terminada |
| `unauthorized` | `CodeUnauthorized` | 401: sin credencial, o una incorrecta o expirada |
| `forbidden` | `CodeForbidden` | 403: a la credencial le falta el permiso (el rol, la acción, `mcp.adminWrites`) |
| `not_found` | `CodeNotFound` | 404: un nombre que el esquema no tiene, una transacción que no existe, o el `throw { status: 404 }` de un script |
| `unique` | `CodeUnique` | 409: la base de datos rechazó una clave única repetida |
| `foreign_key` | `CodeForeignKey` | 409: la base de datos rechazó una clave foránea |
| `conflict` | `CodeConflict` | cualquier otro 409; 412 (un archivo de management cambió desde que se leyó) |
| `timeout` | `CodeTimeout` | 408 o 504, o se agotó `WithTimeout` o el `ctx` |
| `too_large` | `CodeTooLarge` | 413 |
| `rate_limited` | `CodeRateLimited` | 429: demasiadas peticiones, o demasiadas transacciones abiertas |
| `unavailable` | `CodeUnavailable` | 503: el esquema no está listo (se está cargando, o falló al cargar) |
| `internal` | `CodeInternal` | cualquier otro status (un 500); un resultado que no se decodifica en `T` |
| `truncated` | `CodeTruncated` | MCP: la lista se cortó en `mcp.maxRows` ([`WithTruncatedRows`](Connection.md#options)) |
| `unsupported` | `CodeUnsupported` | la operación no está en ese transporte (`Stream` y `Files` en MCP, `Subscribe` y `On` fuera de WebSocket, `General.Schemas` en MCP); en `admin`, un método sin herramienta o una ruta de management que responde 501; cualquier 501, de lo que el gateway todavía no tiene |
| `transport` | `CodeTransport` | falló la conexión: rechazada, cerrada, un handshake rechazado, un stream cortado |

`gateway.CodeOf(status, dbCode)` da el código de un status (y, para un 409, del código de la base de datos), tal como lo
decide el cliente.

## Los campos {#fields}

| Campo | |
| --- | --- |
| `Code` | el código de la tabla |
| `Name` | el nombre que el gateway le dio al error: `SchemaError`, `ValidationError`, `ForbiddenError`, `NotFoundError`… |
| `Status` | el status HTTP con el que lo responde el gateway (también por WebSocket y MCP); 0 si no hay |
| `Message` | lo que pasó, para una persona |
| `DBCode` | el código de la base de datos, para un error de la base de datos (Postgres `23505`, MySQL `ER_DUP_ENTRY`…) |
| `Category` | qué tipo de fallo de la base de datos es, el mismo para todos los dialectos (gateway ≥ 9.6): `unique`, `foreign_key`, `not_null`, `check`, `lock_timeout`, `deadlock`, `serialization`, `query_timeout`; `""` si no es uno |
| `Entity`, `Action` | la entidad y lo que hacía la sentencia que falló (`insert`, `update`, `delete`, `select`) |
| `Suggestions` | para un nombre de la consulta que no existe, los más parecidos: `[{Name: "nme", DidYouMean: ["name"]}]` |
| `Details` | `json.RawMessage`: lo que el gateway añade a algunos errores (la versión y el texto de un archivo que cambió, los problemas de un esquema que no es válido); `nil` sin ellos |
| `Transport`, `Operation` | dónde pasó: `http`, `ws`, `mcp+http`…, y la operación (`execute`, `plan`…) |

`errors.Unwrap(e)` da el error que hay detrás, si lo hay: un `context.DeadlineExceeded`, un error de red.

```go
_, err := gw.Execute(ctx, "Products.filter(p => p.nme == 'Chai')", nil, nil)
var e *gateway.Error
if errors.As(err, &e) && e.Code == gateway.CodeInvalid {
	for _, s := range e.Suggestions {
		fmt.Printf("%s? quizás %v\n", s.Name, s.DidYouMean)
	}
}
```

## Antes de conectar {#connect}

`Connect` comprueba la cadena de conexión antes de abrir nada: sin URL, un esquema desconocido, un parámetro que no sea
`timeout` o `stage`, una credencial en la URL o un usuario con `:` son errores simples de Go (`errors.New`), no un
`*Error`: son errores del programa, no respuestas del gateway. Abrir el transporte (el socket, la sesión de MCP) puede
fallar después con `transport` o `unauthorized`.

## Límites de tiempo {#timeouts}

Una operación termina con lo primero que llegue entre `WithTimeout` (30 s por defecto, o `?timeout=<ms>`) y el plazo de
su `ctx`. En ambos casos el código es `timeout` y se cumple `errors.Is(err, context.DeadlineExceeded)`. Una petición que
cortó el propio gateway responde 408 o 504: el mismo código.

```go
ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
defer cancel()
_, err := gw.Execute(ctx, "Orders.include(p => p.details)", nil, nil)
if errors.Is(err, context.DeadlineExceeded) {
	// también gateway.IsCode(err, gateway.CodeTimeout)
}
```

## Reintentos {#retries}

El cliente no reintenta: una operación se envía una vez, y una escritura puede haberse hecho aunque se perdiera su
respuesta. Lo que vale la pena reintentar, y solo si la operación se puede repetir sin riesgo (una lectura, o una
escritura idempotente):

| | |
| --- | --- |
| `unavailable` | el esquema se está cargando: espere y reintente |
| `rate_limited` | espere más cada vez |
| `timeout`, `transport` | reintente una lectura; para una escritura, compruebe antes si se hizo |
| `Category` `deadlock`, `serialization`, `lock_timeout` | la base de datos abandonó la transacción: reintente toda ella (el script, o el trabajo de `Transaction`) |

Nunca reintente `invalid`, `unauthorized`, `forbidden`, `not_found`, `unique`, `foreign_key`, `conflict`: la misma
petición recibe la misma respuesta.

```go
func withRetry[T any](ctx context.Context, do func() (T, error)) (T, error) {
	var zero T
	for attempt := 1; ; attempt++ {
		v, err := do()
		var e *gateway.Error
		retry := errors.As(err, &e) && (e.Code == gateway.CodeUnavailable || e.Code == gateway.CodeRateLimited ||
			e.Category == "deadlock" || e.Category == "serialization")
		if !retry || attempt == 4 {
			return v, err
		}
		select {
		case <-time.After(time.Duration(attempt*attempt) * 200 * time.Millisecond):
		case <-ctx.Done():
			return zero, ctx.Err()
		}
	}
}
```

## MCP {#mcp}

En MCP un error llega como el resultado de una herramienta marcado `isError`, con su nombre, status, código y detalles
en su `structuredContent`: el cliente lo lee en el mismo `*Error`. Un error JSON-RPC del servidor (`gateway.RPCError`)
es `unauthorized` cuando no está autenticado (-32001) e `invalid` en otro caso (una herramienta desconocida,
argumentos inválidos). `gateway.ToolResult(transport, result)` lee igual el resultado de un `tools/call` propio.

Los códigos de todos los clientes, y los status de cada transporte: [Clientes](../index.md#errors).
