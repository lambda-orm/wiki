# Streams y archivos {#streams}

## Lectura en streaming {#stream}

```go
func (c *Client) Stream(ctx context.Context, query string, data any, options *QueryOptions) (*Stream, error)
```

`Stream` lee una consulta un lote a la vez, a medida que el gateway la lee: el resultado entero nunca está en memoria,
ni en el gateway ni en el programa. Funciona como `sql.Rows`:

| Método | |
| --- | --- |
| `Next() bool` | avanza al lote siguiente; `false` al final, o ante un error |
| `Decode(v any) error` | decodifica las filas del lote actual en `v`, un puntero a un slice (`*[]Order`, `*[]map[string]any`…) |
| `Batch() []json.RawMessage` | las filas del lote actual, cada una como su JSON |
| `Err() error` | el error que terminó el stream; `nil` si terminó bien, o se cerró |
| `Close() error` | detiene el stream; antes de su final, también se detiene la lectura en el gateway |

```go
s, err := gw.Stream(ctx, "Orders.include(p => p.details)", nil, &gateway.QueryOptions{BatchSize: 500})
if err != nil {
	return err
}
defer s.Close()
for s.Next() {
	var orders []Order
	if err := s.Decode(&orders); err != nil {
		return err
	}
	process(orders)
}
return s.Err()
```

- `QueryOptions.BatchSize` son las filas de cada lote, de 1 a 10 000 (0: el predeterminado del gateway).
- Por REST es `POST /execute` con `Accept: application/x-ndjson` ([REST](../../data-gateway/Rest.md#streaming)); por
  WebSocket, `query.stream` ([WebSocket](../../data-gateway/WebSocket.md#streaming)). En MCP falla con el código
  `unsupported`.
- Solo lecturas: una escritura falla con el código `invalid` (`StreamNotSupportedError`).
- Un error antes de las primeras filas puede venir de `Stream` o de `Err`; uno posterior (el del gateway, con el mismo
  código que el de `Execute`) viene de `Err`. Un stream cortado antes de su final es el código `transport`.
- Salir del bucle antes está bien: `defer s.Close()` detiene la lectura en el gateway.

## Archivos de las propiedades {#files}

`gw.Files` es para las propiedades cuyo valor es la clave de un archivo en un almacenamiento (`files.properties` del
gateway, [Archivos de propiedades](../../data-gateway/Configuration.md#files)). El gateway firma URLs de vida corta y
los bytes van entre el programa y el almacenamiento, nunca por el gateway. REST y WebSocket (en MCP, `unsupported`).

!!! note
    Los archivos todavía no están disponibles en el gateway: estos métodos responden 501 (el código `internal`,
    status 501).

| Método | Responde |
| --- | --- |
| `Files.List(ctx)` | `[]FileProperty{Entity, Property, Storage, MaxBytes, Types}`: las propiedades que guardan archivos que ve la credencial |
| `Files.Upload(ctx, entity, property, FileUploadRequest{Name, Type, Size})` | `FileUpload{Key, URL, Method, Headers, ExpiresAt}`: una URL firmada para subir un archivo (escritura sobre la entidad; su tipo y tamaño dentro de lo que acepta su almacenamiento) |
| `Files.URL(ctx, entity, property, key)` | `FileURL{URL, ExpiresAt}`: una URL firmada para leer el archivo que guarda una fila |

```go
up, err := gw.Files.Upload(ctx, "Products", "photo", gateway.FileUploadRequest{Name: "mate.jpg", Type: "image/jpeg", Size: size})
// una petición con up.Method y up.Headers a up.URL, con los bytes como cuerpo; luego guardar up.Key con un update
_, err = gw.Execute(ctx, "Products.update(p => ({ photo: key })).filter(p => p.id == id)", map[string]any{"key": up.Key, "id": 77}, nil)
link, err := gw.Files.URL(ctx, "Products", "photo", up.Key)
```

## Notificaciones y suscripciones {#on}

!!! note
    Las suscripciones a los cambios de los datos y las notificaciones todavía no están disponibles en el gateway:
    responde 501 ([Cambios](../../data-gateway/Changes.md)). La API del cliente ya está, por WebSocket.

Necesitan una conexión `ws://` o `wss://`; en cualquier otro transporte fallan con el código `unsupported`.

```go
func (c *Client) Subscribe(ctx context.Context, to SubscribeTarget, listener func(Event)) (*Subscription, error)
func (c *Client) On(event string, listener func(params json.RawMessage)) (off func(), err error)
```

- `SubscribeTarget{Entity: "Orders"}` sigue las escrituras de una entidad (cada escritura: su acción, las claves que
  ve su vista, la cantidad); `SubscribeTarget{Query: …, Data: …}` el resultado de una consulta, y
  `SubscribeTarget{Name: …, Data: …}` el de una consulta con nombre (su resultado ahora en `Subscription.Result`, y de
  nuevo cuando cambia).
- El listener recibe `Event{Type, Subscription, Params}`; `Type` es `gateway.EventDataChanged` (`data.changed`),
  `EventQueryChanged` (`query.changed`) o `EventSubscriptionFailed` (`subscription.failed`).
- `sub.Unsubscribe(ctx)` termina una suscripción.
- `On` escucha una notificación del gateway: `EventQueueCompleted` y `EventQueueFailed` (cuando termina un
  `ExecuteQueued` de esta conexión), `EventSchemaStatusChanged`. Responde la función que deja de escuchar.
- Los listeners se ejecutan en la goroutine que lee el socket: no deben bloquear (pase el trabajo a un canal).

```go
gw, err := gateway.Connect(ctx, "ws://localhost:8083/northwind", gateway.WithAPIKey(key))
sub, err := gw.Subscribe(ctx, gateway.SubscribeTarget{Entity: "Orders"}, func(e gateway.Event) {
	events <- e
})
defer sub.Unsubscribe(ctx)
```
