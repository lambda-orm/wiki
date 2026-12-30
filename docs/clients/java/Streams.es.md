# Streams y archivos {#streams}

## Filas en streaming {#stream}

`execute` trae todo el resultado de una vez. Para una lectura grande, `stream(query, data, options)` da un
`RowStream`: sus filas de a un lote, a medida que el gateway las lee, nunca el resultado entero en memoria en ninguno
de los dos lados ([Lectura en streaming](../index.md#stream)).

| | |
| --- | --- |
| `gw.stream(query, data, options)` → `RowStream` | inicia la lectura; `QueryOptions.batchSize(n)` filas por lote (de 1 a 10 000; sin indicarlo, el del gateway) |
| `stream.nextBatch()` → `ArrayNode` | espera el lote siguiente; `null` al final |
| `stream.nextBatch(Order.class)` → `List<Order>` | el lote siguiente decodificado en una clase; `null` al final |
| `stream.close()` | lo detiene: antes de su final, también se detiene la lectura en el gateway |

`gw.forEachRow(query, data, options, row -> …)` (0.11.0) ejecuta una consulta y da sus filas de a una, sin todo el
resultado en memoria como JSON. La respuesta está completa antes de la primera fila, así que un error llega antes que
cualquiera de ellas; también lo tiene una transacción.

`gw.readRows(query, data, options, row -> …)` (0.12.0) hace lo mismo, pero da cada fila mientras llegan las otras: lo más rápido para un
resultado grande. Un error de la consulta sigue llegando antes que cualquier fila; uno de la conexión puede llegar después de algunas. De una
transacción: `tx.readRows(query, data, row -> …)`.

```java
try (RowStream s = gw.stream("Orders.include(p => p.details)", null, new QueryOptions().batchSize(500))) {
	for (List<Order> batch; (batch = s.nextBatch(Order.class)) != null; ) {
		process(batch);
	}
}
```

Como JSON:

```java
try (RowStream s = gw.stream("Products.filter(p => p.price > min)", Map.of("min", 10), null)) {
	for (ArrayNode batch = s.nextBatch(); batch != null; batch = s.nextBatch()) {
		batch.forEach(row -> System.out.println(row.get("name").asText()));
	}
}
```

- **Transportes**: REST (`POST /execute` con `Accept: application/x-ndjson`, una línea por lote) y WebSocket
  (`query.stream`, los lotes como `query.rows`). En MCP es `UNSUPPORTED`.
- **Solo lecturas**: una escritura es `INVALID` (`StreamNotSupportedError`).
- **Errores**: uno antes de las primeras filas viene de `stream`; uno después (con el mismo código que en `execute`)
  viene de `nextBatch`. Un stream cortado antes de su final es `TRANSPORT`.
- **Detenerlo**: salir del bucle y cerrar el stream (try-with-resources) detiene la lectura en el gateway: por REST se
  cierra el cuerpo, por WebSocket el cliente envía `query.cancel`.

## Archivos de propiedades {#files}

Una propiedad puede guardar un archivo en un almacenamiento (`files.properties` del gateway): el gateway firma URLs de
vida corta y los bytes van entre quien llama y el almacenamiento ([Archivos](../../data-gateway/Rest.md#files)). REST
y WebSocket.

| `gw.files()` | |
| --- | --- |
| `.list()` → `List<FileProperty>` | las propiedades con archivos que ve la credencial: `entity`, `property`, `storage`, `maxBytes`, `types` |
| `.upload(entity, property, new FileUploadRequest(name, type, size))` → `FileUpload` | una URL firmada para subir un archivo (escritura sobre la entidad; su tipo y tamaño dentro de lo que acepta el almacenamiento): `key`, `url`, `method`, `headers`, `expiresAt` |
| `.url(entity, property, key)` → `FileUrl` | una URL firmada para leer el archivo de una fila: `url`, `expiresAt` |

```java
FileUpload up = gw.files().upload("Products", "photo", new FileUploadRequest("mate.png", "image/png", bytes.length));
HttpRequest.Builder put = HttpRequest.newBuilder(URI.create(up.url())).method(up.method(), BodyPublishers.ofByteArray(bytes));
up.headers().forEach(put::header);
http.send(put.build(), BodyHandlers.discarding());
gw.execute("Products.update(p => ({ photo: key })).filter(p => p.id == id)", Map.of("key", up.key(), "id", 1), null);
FileUrl read = gw.files().url("Products", "photo", up.key());
```

Un archivo de un tipo que su almacenamiento no acepta es `INVALID` (status 415).

## Notificaciones y suscripciones {#notifications}

!!! note "Todavía no disponible"
    El gateway responde `501` a las ejecuciones encoladas (`executeQueued`), así que `QUEUE_COMPLETED` y `QUEUE_FAILED`
    todavía no llegan. Las suscripciones ([Cambios de datos](../../data-gateway/Changes.md)) y `SCHEMA_STATUS_CHANGED`
    funcionan.

Por un WebSocket (`ws://`, `wss://`) el gateway puede enviar notificaciones; en los demás transportes `on` y
`subscribe` son `UNSUPPORTED`. Los listeners corren en el hilo que lee el socket: no deben bloquear (pasa el trabajo a
un executor).

| | |
| --- | --- |
| `gw.on(event, listener)` → `AutoCloseable` | escucha una notificación: `GatewayClient.QUEUE_COMPLETED`, `QUEUE_FAILED` (terminó un `executeQueued` de esta conexión), `SCHEMA_STATUS_CHANGED`; `close()` deja de escuchar |
| `gw.subscribe(SubscribeTarget.entity("Orders"), listener)` → `Subscription` | las escrituras de una entidad: cada escritura, su acción, las claves que ve su vista, la cantidad |
| `gw.subscribe(SubscribeTarget.query(query, data), listener)` | el resultado de una consulta, ahora y de nuevo cuando cambia |
| `gw.subscribe(SubscribeTarget.named(name, data), listener)` | lo mismo con una consulta con nombre |
| `subscription.id()`, `.result()`, `.unsubscribe()`, `.close()` | su id, el resultado actual (de una consulta), el final |

El listener de `subscribe` recibe solo los `GatewayEvent` de esa suscripción (`type`: `data.changed`,
`query.changed`, `subscription.failed`; `subscription`; `params`).

```java
try (Subscription s = gw.subscribe(SubscribeTarget.entity("Orders"),
		e -> executor.submit(() -> refresh(e.params())))) {
	// … while the application runs
}
```
