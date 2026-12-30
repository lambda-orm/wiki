# API REST {#rest-api}

El transporte `http` ([Transportes](Transports.md#http)) expone todas las operaciones de λORM sobre un esquema como REST, con JSON
de entrada y de salida: la vía de entrada para una aplicación en cualquier lenguaje, o para una herramienta que habla
HTTP. El gateway sirve su documento OpenAPI 3 en `/openapi.json` y Swagger UI, para leer y probar cada método, en `/doc`
(y `/api-docs`).

## Rutas {#routes}

Los ejemplos usan un gateway en `http://localhost:8080` con una API key. Los métodos de cada esquema están bajo su ruta:

| Gateway | Esquema `iot/v1` | Único esquema en la raíz |
| --- | --- | --- |
| `http://localhost:8080` | `http://localhost:8080/iot/v1/execute` | `http://localhost:8080/execute` |

Con `transports.http.basePath: /data-gateway`, todas las rutas quedan bajo ella: `/data-gateway/iot/v1/execute`.

- Todas las peticiones necesitan la credencial, excepto `/ping`, `/health`, `/metrics` y `/version` (en la raíz y bajo
  cada esquema), `/schemas`, `/transports` y la documentación (`/openapi.json`, `/doc`, `/api-docs`). Cómo se envía
  depende de la [autenticación](Security.md):
  `X-Api-Key: <key>`, `Authorization: Bearer <token>` o `Authorization: Basic <base64>`.
- `?format=beautiful` indenta el JSON de la respuesta.
- `data` (los parámetros de una consulta) y `options` (por ejemplo `{ "stage": "default" }`) son objetos JSON; también se acepta
  texto JSON (`"data": "{\"id\": 10}"`).
- Un error responde un status y `{ "error", "code"?, "message" }` ([Errores](Security.md#errors)).
- Una respuesta desde `server.compression.threshold` (8 KB) va comprimida cuando la petición envía
  `Accept-Encoding` (`br`, si no `gzip`); `curl --compressed` la pide.
- Una consulta con un nombre que el esquema no tiene responde `400` con los nombres más cercanos, en el mensaje (`nam is
  neither a property nor a relation of Areas; did you mean name?`) y como datos: `"suggestions": [{ "name": "nam", "didYouMean": ["name"] }]`.
- Una ruta que no existe responde `404` en JSON, con las rutas más cercanas en el mensaje.

## Métodos del gateway {#gateway-methods}

| Método | Ruta | Responde | Credencial |
| --- | --- | --- | --- |
| `GET` | `/ping` | `{ "message": "pong", "time" }` | no |
| `GET` | `/health` | `{ "message", "time", "uptime", "schemas" }`: `OK` cuando todos los esquemas están `ready`, `DEGRADED` si no; siempre `200` mientras el gateway responde | no |
| `GET` | `/metrics` | las métricas de todos los workers, en texto Prometheus | no |
| `GET` | `/version` | `{ "version" }`, la versión del gateway | no |
| `GET` | `/schemas` | cada esquema con su estado | no |
| `GET` | `/transports` | los transportes del gateway: puerto, base path, cómo se llega a un esquema, su documento ([Transportes](Transports.md#http)) | no |
| `GET` | `/openapi.json` | el documento OpenAPI 3 | no |

Con un único esquema en la raíz, sus propias rutas (abajo) ocupan el lugar de `/ping`, `/health` y `/version`, y
`/whoami` también está en la raíz.

```sh
curl http://localhost:8080/schemas
```

```json
[
  { "path": "iot/v1", "status": "ready", "since": "2026-11-18T13:35:56.407Z", "restarts": 0 },
  { "path": "iot/v2", "status": "error", "reason": "connect ECONNREFUSED 10.0.0.5:5432", "since": "…", "restarts": 3 }
]
```

Los estados son `starting`, `ready`, `error` y `restarting`; `reason` dice por qué un esquema no está `ready`, y
`pending` por qué no arrancó una versión nueva de su workspace mientras la última sigue sirviendo
([Administración](Admin.md#workspaces-in-the-volume)).

## Estado de un esquema {#state-of-a-schema}

Bajo la ruta de cada esquema (`/iot/v1/…`), estos métodos responden solo sobre ese esquema:

| Método | Ruta | Responde |
| --- | --- | --- |
| `GET` | `/{schema}/ping` | `200` si el esquema está `ready`, `503` si no |
| `GET` | `/{schema}/health` | `{ "message": "OK", "time", "uptime" }`; `503` si el esquema no está `ready` |
| `GET` | `/{schema}/metrics` | las métricas de ese esquema |
| `GET` | `/{schema}/version` | `{ "version" }`, la versión del gateway (la versión del esquema es `GET /{schema}/schema/version`) |
| `GET` | `/{schema}/whoami` | el usuario con la autenticación de ese esquema y si el esquema tiene los scripts habilitados; su rol de λORM aquí y su stage (`view`, `stage`), todos los roles y stages que puede elegir (`views`, `stages`), sus acciones (`permissions`), lo que lee y escribe por entidad (`access`) y su `maxRows` (necesita la credencial) |

```sh
curl http://localhost:8080/iot/v1/whoami -H "X-Api-Key: $KEY"
```

```json
{ "name": "ana", "permissions": ["read"], "view": "shop.reporter", "views": ["shop.reporter", "shop.tenant"],
  "stage": "reporting", "stages": ["reporting"], "roles": ["iot/v1.shop.reporter"],
  "access": { "Customers": { "read": true, "write": false } }, "maxRows": 5, "schema": "iot/v1", "scripts": true }
```

`options.view` y `options.stage` de un pedido eligen entre ellos ([el rol y el stage de un
pedido](Security.md#choice)): un stage que su rol no tiene es `403`; una `view` que no es uno de sus roles no cambia
nada. Sin un rol en el esquema, `refused` dice por qué.

El secreto de la credencial nunca se devuelve.

## Métodos de consulta {#query-methods}

### execute {#execute}

`POST /{schema}/execute` ejecuta una consulta. El cuerpo es `{ query, data?, options? }`.

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.details)", "data": {"customerId": "CENTC"}}'
```

```json
[
  {
    "id": 12,
    "customerId": "CENTC",
    "orderDate": "1996-07-18T00:00:00.000Z",
    "details": [
      { "orderId": 12, "productId": 21, "unitPrice": 8, "quantity": 10 },
      { "orderId": 12, "productId": 37, "unitPrice": 20.8, "quantity": 1 }
    ]
  }
]
```

- Un select responde las filas; `update` y `delete` responden el número de filas afectadas (`0` cuando ninguna coincidió);
  `insert` responde los datos insertados.
- La respuesta de una lectura tiene un `ETag` (y `Cache-Control: private, no-cache`); una petición
  con el mismo `If-None-Match` se responde `304` sin cuerpo. También `POST /queries/{name}`. Con el
  [caché](Configuration.md#cache), una lectura repetida no llega a la base.
- Todavía no disponible (`501`): una escritura que [espera a una persona](Security.md#approvals) responde `202` con su aprobación;
  `GET /{schema}/approvals/{id}` dice su estado.
- Lo que el [rol de λORM](Security.md#views) del usuario no escribe (o no lee) se rechaza con `403` antes de llegar a
  la base de datos, con todo lo que falta (`"reader" may not write Orders (shop.reader, stage default)`); una fila
  fuera de su `writeExp` es un `403 AuthorizationError` de λORM.
- **Una lectura no devuelve las propiedades cuyo valor es `null`, `""` o `[]`** (tampoco en las
  filas de sus includes). Las opciones las conservan, en todos los transportes y en los [clientes](../clients/index.md):

| Opción | Conserva |
| --- | --- |
| `includeNull: true` | las propiedades que son `null` |
| `includeEmpty: true` | las propiedades que son `""` o `[]` (un include sin filas) |

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Customers.map(p => ({ id: p.id, region: p.region }))", "options": {"includeNull": true}}'
```

Otras dicen cómo se ejecuta:

| `options` | Qué hace |
| --- | --- |
| `maxRows` | una lectura da como máximo estas filas; una más es un error |
| `maxTotalRows` | una lectura trae como máximo estas filas, sumando las de sus includes; una más es un error |
| `includeCacheSize` | cuántos hijos de includes de uno guarda una lectura, para no volver a leerlos (200 000; `0`, ninguno) |
| `maxConnections`, `maxConnectionsPerSource` | cuántas conexiones toma la consulta a la vez, en total y de cada source; con más, sus includes se leen en paralelo. Sin ellas, las que los pools tienen libres |
| `transactional` | `true` en una transacción, `false` sin ella (cada sentencia hace su propio commit). Sin ella, λORM decide: una escritura de un agregado y un script, sí; una lectura, no |
| `chunkSize`, `tryAllCan` | las filas de cada lote de una operación bulk; seguir cuando falla una sentencia |
| `timeout`, `maxIterations`, `rollback` | de un [script](#script): cuándo se detiene (ms), sus vueltas de bucle en total, y si lo que hizo se deshace cuando da su valor |

Llegan a λORM como las envía el cliente, y el [caché](Configuration.md#cache) las distingue. Las demás opciones
también, salvo las que decide el gateway: `view` y `stage` entre las del rol, `context` (solo las
[claves que declara el esquema](Security.md#context)), `maxRows` hasta el del rol, `actor`.

**El `maxRows` del rol vale para toda lectura** (antes, solo entre fuentes): la base de datos trae como
mucho `maxRows + 1` filas, y una más es `422 TooManyRowsError`, nunca un corte en silencio. Pida una página
(`.page(1, n)`), o léala [en streaming](#streaming).

```json
{ "error": "TooManyRowsError", "message": "…", "details": { "entity": "Orders", "maxRows": 5000 } }
```

Un resultado mayor que el `maxBytes` del [rol](Security.md#roles) es `413 ResponseTooLargeError`. Un límite para todo el gateway
(`server.maxResponseBytes`) todavía no está disponible.

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.update(p => ({ freight: freight })).filter(p => p.id == id)", "data": {"id": 10248, "freight": 40}}'
```

```json
1
```

### Streaming {#streaming}

`POST /{schema}/execute` responde una lectura en streaming cuando la petición lleva `Accept: application/x-ndjson`: una fila
por línea, según λORM las lee (un cursor de la base de datos en PostgreSQL, MySQL y MongoDB), y una última línea que
dice cómo terminó. El gateway nunca tiene el resultado entero, y el cliente puede usar cada fila según llega.

```sh
curl -N -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -H "Accept: application/x-ndjson" \
  -d '{"query": "Products.map(p => ({ id: p.id, name: p.name })).sort(p => p.id)", "options": {"batchSize": 500}}'
```

```
{"id":1,"name":"Chai"}
{"id":2,"name":"Chang"}
…
{"@end":{"rows":77}}
```

- El cuerpo y las opciones son los de `execute`, con el mismo rol, stage y contexto. `options.batchSize` (1–10 000; el
  de λORM por defecto, 1 000) es el tamaño de los lotes; el siguiente se lee cuando el cliente tomó el anterior, así un
  cliente lento no llena la memoria del gateway.
- **La última línea** es `{"@end":{"rows":n}}` cuando terminó bien. Un error antes de la primera fila es la respuesta de
  siempre (su status y su JSON); después, el status ya fue `200`, así que el error es la última línea,
  `{"@error":{"error":"TooManyRowsError","message":"…","details":{…},"status":422}}`. Un stream sin `@end` no está
  completo.
- **Solo una lectura de una fuente:** una escritura, o una consulta que λORM resuelve en memoria (entre fuentes, una
  transformación), es `422 StreamNotSupportedError`: ejecútela sin la cabecera.
- El `maxRows` del rol vale (su error es la última línea). Nunca pasa por el [caché](Configuration.md#cache) y no tiene
  `ETag` (`Cache-Control: no-store`).
- Comprimido lote a lote con `Accept-Encoding` (`br`, `gzip`). Un cliente que cierra la conexión lo detiene: λORM cierra
  su cursor.
- Por [WebSocket](WebSocket.md#streaming), `query.stream` y `query.cancel`. MCP no hace streaming.

### A archivos de un storage {#exports}

(9.48.0) `POST /{schema}/exports` ejecuta una consulta que solo lee y deja sus filas en archivos de un
[storage](Configuration.md#storages): los escribe el gateway, y no pasan por quien los pide. Necesita `read`, como la
consulta, y la acción `export`.

```json
{ "query": "Orders.include(p => p.details)", "data": {}, "options": { "stage": "default" },
  "to": { "storage": "archive", "path": "daily", "folder": "monthly" },
  "name": "Orders_20261228-101500", "split": { "rows": 100000 },
  "compression": "zstd", "encrypt": true }
```

- `to`: un storage y, opcionales, uno de sus paths y una carpeta adentro. Los archivos van a
  `<path>/<folder>/<ruta>/exports`.
- `split`, opcional: un archivo nuevo cada tantas `rows` o tantos `bytes` (antes de comprimir). Un archivo nunca tiene más
  de 128 MB antes de comprimirse: lo que pasa de ahí sigue en otro.
- `compression` y `encrypt`, opcionales: sin ellos, como digan el storage y su path. Uno que exige cifrado rechaza
  `encrypt: false` (`409`).
- Los archivos son [JSON Lines](https://jsonlines.org/): `Orders_20261228-101500-1a2b3c4d_1.jsonl.zst.age`. El gateway
  agrega ocho caracteres al nombre, así que uno nunca pisa a otro; `.gz` o `.zst` cuando va comprimido y `.age` cuando va
  cifrado. Uno cifrado se abre con `age` o `rage` y la clave privada. No van firmados.

Responde en NDJSON cómo va, un evento por línea: `{"@start":{"id":…}}`, `{"@progress":{"rows":…,"files":…}}` y, al final,
`{"@end":{…}}` con `place`, `files`, `rows`, `bytes`, `stopped`, `compression`, `encrypted` y `elapsedMs`; o
`{"@error":{…}}`, cuyo `saved` dice lo que quedó. `POST /{schema}/exports/{id}/stop` la termina conservando las filas
escritas, y cerrar la conexión también.

`GET /{schema}/exports`: los storages a los que puede ir, con sus paths, su cifrado y su compresión, nunca dónde están.

### La traza de una ejecución {#trace}

Con `options.trace: true`, `execute` da además lo que λORM hizo para la consulta: un árbol de spans
con sus tiempos. Es para quien corre la consulta (el IDE, un desarrollador mirando una consulta lenta o equivocada), no
para un colector: no necesita `observability`. Sin `options.trace` nada cambia, y no cuesta nada.

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.include(p => p.details)", "options": {"trace": true}}'
```

```json
{
  "result": [ { "id": 10248, "customerId": "VINET", "details": [ "…" ] } ],
  "trace": [
    { "id": 1, "name": "execute", "startMs": 0, "durationMs": 12.4, "attributes": { "expression": "Orders.include(p => p.details)", "stage": "default", "rows": 830 } },
    { "id": 2, "parent": 1, "name": "compile", "startMs": 0.1, "durationMs": 0.3, "attributes": { "cacheHit": true, "entity": "Orders", "action": "select" } },
    { "id": 3, "parent": 1, "name": "sentence", "startMs": 0.6, "durationMs": 11.7, "attributes": { "entity": "Orders", "action": "select", "source": "default", "dialect": "PostgreSQL", "sentence": "SELECT o.OrderID AS \"id\", … FROM Orders o ", "rows": 830 } },
    { "id": 4, "parent": 3, "name": "connection", "startMs": 0.6, "durationMs": 0.3, "attributes": { "source": "default" } },
    { "id": 5, "parent": 3, "name": "includes", "startMs": 6.1, "durationMs": 6.2, "attributes": { "includes": ["details"], "parents": 830, "mode": "sequential" } },
    { "id": 6, "parent": 5, "name": "sentence", "startMs": 6.2, "durationMs": 5.9, "attributes": { "entity": "Orders.details", "action": "select", "source": "default", "dialect": "PostgreSQL", "sentence": "SELECT o1.OrderID AS \"orderId\", … FROM \"Order Details\" o1  WHERE  o1.OrderID IN ($1) ", "parameters": { "LambdaOrmParentId": [10248, 10249, "…", "… 810 more"] }, "rows": 2155 } }
  ]
}
```

| Span | Qué | Atributos |
| --- | --- | --- |
| `execute` | la expresión (la raíz; una dentro de otra cuando λORM corre antes una consulta, entre fuentes) | `expression`, `stage`, `view`, `rows` (al terminar), `stream` |
| `compile` | su compilación, o la consulta compilada desde la caché | `cacheHit`, `entity`, `action` |
| `connection` | una conexión tomada de un pool (su tiempo es la espera) | `source`, `parallel` (una más, para includes) |
| `sentence` | una sentencia enviada a una source; su tiempo incluye sus includes | `entity`, `action`, `source`, `dialect`, `sentence`, `parameters`, `rows` |
| `includes` | los includes de las filas de un nivel | `includes`, `parents`, `mode` (`spread`, `parallel`, `sequential`) |
| `transaction` | una transacción (una escritura de un agregado, listeners) | `result` (`commit`) |
| `cursor`, `fetch` | el cursor de una lectura en streaming y cada lote que trae | `cursor`, `size`, `rows` |

- Un span es `{ id, parent?, name, startMs, durationMs?, attributes, error? }`; `startMs` cuenta desde el inicio de la
  traza. De una lista larga de `parameters` (los ids de un include) van solo los primeros 20 valores, y cuántos más
  hay.
- **El árbol:** un span es hijo de aquel en el que corrió. La `connection` que toma una sentencia y sus `includes` son
  hijos de esa `sentence`; la sentencia de cada include es hija de sus `includes`; un `execute` puede estar dentro de
  otro (λORM corre antes una consulta, entre fuentes). Los spans vienen en el orden en que empezaron.
- Un atributo sin valor no va (`view` cuando la consulta no tiene); de un texto de `parameters` van sus primeros 200
  caracteres.
- **Un error** es el error de siempre, con la traza en `details.trace`.
- **En streaming** (NDJSON), una línea por evento entre las filas, a medida que pasa: `{"@trace":{"event":"start", …span}}`
  y `{"@trace":{"event":"end","id":…,"durationMs":…,"attributes":{…}}}`, y después `{"@end":…}`. La raíz es un
  `execute` con `stream: true`.
- Por [WebSocket](WebSocket.md#notifications), `query.execute` responde `{ result, trace }`, y `query.stream` manda los
  eventos como notificaciones `query.trace` entre los `query.rows`.
- El IDE tiene un check **trace** junto a run, y una pestaña **trace** con los spans como un árbol, en vivo mientras
  corre una lectura en streaming ([Trace](../ide/Trace.md)).

### plan {#plan}

`POST /{schema}/plan` responde cómo se ejecuta la consulta: el dialecto, la fuente y la sentencia de cada parte, sin
ejecutarla. Cuerpo `{ query, options? }`.

```sh
curl -X POST http://localhost:8080/plan -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Orders.filter(p => p.customerId == customerId).include(p => p.details)"}'
```

```json
{
  "entity": "Orders",
  "dialect": "PostgreSQL",
  "source": "default",
  "sentence": "SELECT o.OrderID AS \"id\", o.CustomerID AS \"customerId\", o.OrderDate AS \"orderDate\", o.OrderID AS \"__id\" FROM Orders o  WHERE o.CustomerID = $1 ",
  "children": [
    {
      "entity": "Orders.details",
      "dialect": "PostgreSQL",
      "source": "default",
      "sentence": "SELECT o1.OrderID AS \"orderId\", o1.ProductID AS \"productId\", o1.UnitPrice AS \"unitPrice\", o1.Quantity AS \"quantity\", o1.OrderID AS \"LambdaOrmParentId\" FROM \"Order Details\" o1  WHERE  o1.OrderID IN ($1) "
    }
  ]
}
```

| Campo | Qué |
| --- | --- |
| `entity` | la entidad de la sentencia: la raíz, o la entidad de un include (`Orders.details`, `Customers`) |
| `dialect` | el dialecto de su fuente (`PostgreSQL`, `MySQL`, `MongoDB`…) |
| `source` | la fuente en la que corre, en el stage de las opciones |
| `sentence` | el SQL (o el pipeline de MongoDB) que manda, con sus parámetros como `$1`, `?`…; la de un include lee los ids de sus padres (`IN ($1)`) |
| `children` | un plan por include, en el orden de la consulta; no está cuando no tiene includes |
| `inMemory` | en la raíz: los pasos que λORM corre en memoria después de las sentencias, los de una consulta entre fuentes o de una transformación (`["map", "sort"]`); no está cuando todo corre en las fuentes |

Necesita `read`. Todo lo que λORM hace con cada campo, mapping y filtro está en [metadata](#metadata); el
[IDE](../ide/Plan.md) dibuja ambos.

### model {#model}

`POST /{schema}/model` responde la forma del resultado: sus propiedades y sus tipos.

```json
[
  { "name": "id", "type": "integer" },
  { "name": "customerId", "type": "string" },
  { "name": "orderDate", "type": "dateTime" },
  { "name": "details", "type": "Orders.details[]", "children": [
    { "name": "orderId", "type": "integer" },
    { "name": "productId", "type": "integer" },
    { "name": "unitPrice", "type": "decimal" },
    { "name": "quantity", "type": "decimal" }
  ] }
]
```

### parameters {#parameters}

`POST /{schema}/parameters` responde las variables que usa la consulta, que van en `data`. Si falta una en `data`, la consulta es un `400` ([Las variables y los datos](../queries/Query-Language.md#variables)).

```json
[ { "name": "customerId", "type": "string" } ]
```

### constraints {#constraints}

`POST /{schema}/constraints` responde las restricciones que se aplican a las entidades de la consulta.

```json
{ "entity": "Orders", "constraints": [], "children": [ { "entity": "Orders.details", "constraints": [] } ] }
```

### metadata {#metadata}

`POST /{schema}/metadata` responde todo lo que λORM hace con una consulta, una lectura o una escritura, sin ejecutarla.
Cuerpo `{ query, options? }`: se resuelve con el `stage` y la `view` de la petición. Cada sentencia (la raíz, y cada
include en `children`) tiene su acción (`select`, `insert`, …), entidad, columnas, parámetros y restricciones, y
:

| Campo | Qué |
| --- | --- |
| `stage`, `view` | el stage y la view con que se resolvió |
| `source` | `{ name, dialect, mapping }`: la source a la que va la sentencia en ese stage |
| `mapping` | `{ name, entity, table, dbSchema }`: la tabla o colección de la entidad |
| `sentence` | el SQL o el pipeline, el texto que da `plan` |
| `relation` | en un include: la relación por la que se lee |
| `clauses` | cada cláusula en orden, `{ name, pos, expression, resolved }`: como se escribió, y después de las expresiones del mapping y de la view y de los filtros agregados |
| `filters` | los filtros que agregó λORM, cada uno con su `origin` (`entity.readFilter`, `entity.writeFilter`, `view.filter`, `view.readFilter`, `view.writeFilter`, `role.writeFilter`, `context`) |
| `fields` | cómo se lee o se escribe cada campo: su `property`, `column`, `dbType`, `pii`, `readMappingExp`, `readExp`, `viewReadExp` (la máscara de la view), `writeExp`, `default`, `resolved` |
| `context` | las claves del contexto que necesita la consulta |
| `inMemory` | en la raíz: lo que corre en memoria (una transformación, una consulta entre fuentes) |

```yaml
entity: Orders
clause: select
stage: default
view: customer
source: { name: Postgres, dialect: PostgreSQL, mapping: default }
mapping: { name: default, entity: Orders, table: orders, dbSchema: public }
sentence: SELECT o.OrderID AS "id", … FROM orders o … WHERE (o.CustomerID = $1) AND …
clauses:
  - name: filter
    expression: o => o.customerId == customerId
    resolved: o => o.customerId == customerId && o.customerId == context.customerId
filters:
  - { origin: view.filter, expression: o => o.customerId == context.customerId }
fields:
  - { name: phone, property: Customers.phone, column: Phone, pii: phone, viewReadExp: mask(phone), resolved: mask(o.customer.phone) }
```

Necesita la acción **`metadata.read`** del rol ([Acciones](Security.md#permissions)), no `read`: dice cómo se guarda y
se protege cada dato. `plan`, `model`, `parameters` y `constraints` siguen con `read`. Un campo que no se puede saber
(un esquema sin sources) no viene; no es un error.

### script {#script}

`POST /{schema}/script` ejecuta un [script](../usage/Script.md): varias consultas y lógica en una sola transacción. Cuerpo
`{ script, data?, options? }`. Necesita `scripts.enabled` (si no, `403`) y el permiso `script`; se aplican los límites de
`scripts` (`maxLength`, `timeoutMs`, `maxIterations`).

```sh
curl -X POST http://localhost:8080/script -H "X-Api-Key: $KEY" -H "Content-Type: application/json" -d '{
  "script": "order = orm.execute(\"Orders.filter(p => p.id == id)\", { id: id }); if (order.length() == 0) { throw { status: 404, message: \"order not found\" }; } order[0]",
  "data": { "id": 10248 }
}'
```

Un script puede elegir el status de la respuesta con `throw { status, message }`.

### call {#call}

`POST /{schema}/call/{name}` llama a un procedimiento o una función de la base que el esquema declara ([`domain.procedures`](../schema/SchemaDefinition-Domain.md#procedure)),
por su nombre en el dominio. Cuerpo `{ parameters?, options? }`: los parámetros por nombre, o una lista en el orden en que
los declara el esquema. Necesita la acción `call`.

```sh
curl -X POST http://localhost:8080/call/countCustomers -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "parameters": { "country": "Germany" } }'
# {"out":{"total":2},"outList":[null,2],"rows":[]}
```

Responde los parámetros de salida por nombre (`out`) y por posición (`outList`), las filas (`rows`) y el valor (`value`) de
una función.

### Transacciones interactivas {#transactions}

Varias peticiones en una sola [transacción](../usage/Transaction.md): cada `execute` o `script` de ella lleva su `id` en la
cabecera `X-Data-Gateway-Transaction`. Necesitan `transactions.enabled` (si no, `403`) y la acción `transaction`.

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `POST` | `/{schema}/transactions` | inicia una: `{ stage?, view? }` → `{ id, stage, view, expiresAt }` |
| `POST` | `/{schema}/transactions/{id}/commit` | confirma lo que se hizo en ella |
| `POST` | `/{schema}/transactions/{id}/rollback` | lo deshace |

Una sentencia a la vez: otra mientras tanto es `409 TransactionBusyError`. Demasiadas abiertas es
`429 TooManyTransactionsError`, y una que terminó, venció o es de otro usuario, `404`. Los límites están en la
[configuración](Configuration.md#reference).

### execute-queued {#execute-queued}

!!! note "Nota"
    Todavía no disponible: el gateway responde `501`. Lo que sigue describe cómo está pensado que funcione ([Todavía no disponible](Comparison.md#not-yet)).

`POST /{schema}/execute-queued` ejecuta una consulta en segundo plano y envía su resultado a un topic de Kafka, en bloques.
Responde de inmediato el id de la ejecución, como un string JSON (`"…"`); los mensajes llevan las claves `<queueId>-<chunk>`. Cuerpo
`{ topic, query, data?, chunk?, options? }`. Necesita el permiso `queue` (y `write` si la consulta escribe) y una
`infrastructure.queue` en el `lambdaORM.yaml` del esquema.

```sh
curl -X POST http://localhost:8080/execute-queued -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{"query": "Countries.map(p => [p.iso3, p.name])", "topic": "countries", "chunk": 1000}'
```

La cola de un esquema se configura en su `lambdaORM.yaml` (`config` es la configuración de [kafkajs](https://kafka.js.org/docs/configuration)),
donde también se pueden declarar consumidores:

```yaml
infrastructure:
  queue:
    config: $QUEUE_CONFIG
    consumers:
      - name: syncInsights
        config: { groupId: group1 }
        subscribe: { topic: insights-sync, fromBeginning: true }
        execute: orm.execute(message.query, message.data, { stage: "insights" })
```

A través de la [API WebSocket](WebSocket.md), `query.executeQueued` con `notify: true` además avisa a la conexión cuando la
ejecución termina.

### Consultas con nombre {#named-queries}

Las consultas de los [proyectos de la aplicación](../schema/SchemaDefinition-Application.md#queries)
(`type: query`) se sirven por su nombre: un cliente (o un agente) usa una consulta curada en lugar de escribir la suya,
y nunca ve su texto.

```yaml
# projects/northwind.yaml (application.projects of the lambdaORM.yaml)
name: Northwind
content:
  - name: customersOf
    type: query
    signature: Northwind.customersOf(country:string)
    description: the customers of a country, by their id
    body: Customers.filter(p => p.country == country).map(p => [p.id, p.city]).sort(p => p.id)
```

```sh
curl http://localhost:8080/queries -H "X-Api-Key: $KEY"
# [{ "name": "Northwind.customersOf", "description": "…", "parameters": [{ "name": "country", "type": "string" }],
#    "model": [{ "name": "id", "type": "string" }, { "name": "city", "type": "string" }],
#    "signature": "Northwind.customersOf(country:string)", "entity": "Customers", "writes": false, "reads": ["Customers"] }]
curl -X POST http://localhost:8080/queries/Northwind.customersOf -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "data": { "country": "Germany" } }'
```

- **Su nombre** es el que dice su `signature`, `[namespace.]name` (λORM 7): `Northwind.customersOf`. Una
  consulta sin firma, o con una sin namespace, es global: `customersOf`. El namespace es libre (no tiene que ser el
  proyecto), y un nombre está una sola vez en la aplicación. En 7.x era siempre `<project>.<query>`; antes de 7.0.0,
  las consultas eran `application.queries`.
- `GET /queries` da, para cada una, sus `parameters`, el `model` de sus filas, si escribe (`writes`) y qué lee
  (`reads`); también su `signature` y la `entity` de sus filas (aquella de la que parte su cuerpo).
- En el [rol de quien llama](Security.md#views): una consulta que usa lo que su rol no tiene no se le lista, y sus
  filas son las de su rol.
- Se ejecuta como `execute`: una consulta que escribe necesita `write`, y la [auditoría](Security.md#audit) dice su
  `name`.
- Sus límites son los de su [rol](Security.md#roles) y los del gateway. Los límites propios (`orm.schemas[].queries`) todavía no están
  disponibles: el gateway avisa de ellos al arrancar y los ignora.
- Por [WebSocket](WebSocket.md#methods), `queries.list` y `queries.execute`; por [MCP](Mcp.md#named-queries), una
  herramienta `query_[<namespace>__]<query>` cada una (`query_Northwind__customersOf`: el nombre de una herramienta no
  tiene punto).
- Los scripts de los proyectos (`type: script`) se guardan y se prueban desde la
  [administración](Admin.md#projects), pero REST, WebSocket y MCP todavía no los sirven.

### Archivos {#files}

Las propiedades que guardan [archivos](Configuration.md#files): URLs firmadas para el almacenamiento
(S3 con SigV4, Azure Blob con una SAS), nunca los bytes.

```sh
curl http://localhost:8080/files -H "X-Api-Key: $KEY"
curl -X POST http://localhost:8080/files/Products/photo/upload -H "X-Api-Key: $KEY" -H "Content-Type: application/json" \
  -d '{ "name": "chai.png", "type": "image/png", "size": 48213 }'
# { "key": "products/Products/photo/0b1e….png", "url": "https://…", "method": "PUT", "headers": { … }, "expiresAt": "…" }
curl -X PUT "<url>" -H "Content-Type: image/png" --data-binary @chai.png
curl "http://localhost:8080/files/Products/photo/url?key=products/Products/photo/0b1e….png" -H "X-Api-Key: $KEY"
```

- Subir necesita `write` y queda dentro de los `types` y el `maxBytes` del almacenamiento; la clave la arma la gateway
  (nadie pisa el archivo de otro). Después, la clave va en la fila con un `update`.
- Una URL para leer se firma solo para una clave que guarda una fila del [rol](Security.md#views) de quien pide;
  una propiedad que su rol no tiene es `403`.
- Un tipo fuera de los `types` del almacenamiento es `415 FileTypeError`; un tamaño mayor que su `maxBytes`,
  `413 FileTooLargeError`.

## Métodos del esquema {#schema-methods}

El modelo del esquema. Necesitan `read`. Las conexiones de las fuentes nunca se devuelven.

| Método | Ruta | Responde |
| --- | --- | --- |
| `GET` | `/{schema}/schema` | la versión y el dominio del esquema |
| `GET` | `/{schema}/schema/version` | la versión del esquema |
| `GET` | `/{schema}/domain` | el dominio: entidades (propiedades, relaciones, claves, índices, restricciones) y enums |
| `GET` | `/{schema}/entities` | las entidades |
| `GET` | `/{schema}/entities/{entity}` | una entidad |
| `GET` | `/{schema}/enums` | los enums |
| `GET` | `/{schema}/enums/{enum}` | un enum |
| `GET` | `/{schema}/sources` | las fuentes, con su nombre y dialecto |
| `GET` | `/{schema}/sources/{source}` | una fuente |
| `GET` | `/{schema}/mappings` | los mappings (entidades a tablas y columnas) |
| `GET` | `/{schema}/mappings/{mapping}` | un mapping |
| `GET` | `/{schema}/mappings/{mapping}/{entity}` | el mapping de una entidad |
| `GET` | `/{schema}/views` | las vistas |
| `GET` | `/{schema}/stages` | los stages, con sus fuentes |
| `GET` | `/{schema}/stages/{stage}` | un stage |
| `GET` | `/{schema}/typings` | el dominio como declaraciones de TypeScript (`text/plain`), para el autocompletado de un editor |
| `GET` | `/{schema}/search?q={texto}` | las entidades, propiedades y relaciones cuyo nombre contiene el texto, compacto ([esquemas grandes](#large-schemas)) |
| `GET` | `/{schema}/describe?entities={A,B}` | algunas entidades en dos líneas cada una, y los nombres que no conoce con los más cercanos |

```sh
curl http://localhost:8080/sources -H "X-Api-Key: $KEY"
```

```json
[ { "name": "catalog", "dialect": "PostgreSQL" }, { "name": "accounts", "dialect": "PostgreSQL" } ]
```

```sh
curl http://localhost:8080/entities/Categories -H "X-Api-Key: $KEY"
```

```json
{
  "name": "Categories",
  "primaryKey": ["id"],
  "uniqueKey": ["name"],
  "properties": [
    { "name": "id", "type": "integer", "required": true, "autoIncrement": true },
    { "name": "name", "type": "string", "length": 80, "required": true },
    { "name": "description", "type": "string", "length": 1000 }
  ],
  "relations": []
}
```

### Los backups de un source {#backups}

(9.45.0) A donde dice el source: un [storage del gateway](Configuration.md#storages), `backup: { storage, path?, folder? }` (9.47.0), o un destino
propio, `backup: { type: file | ftp | s3, … }` (9.46.0; antes, solo en su conexión), con las claves de los storages.

| Método | Ruta | Hace | Acciones |
| --- | --- | --- | --- |
| `GET` | `/{schema}/sources/{source}/backups` | los backups, el último primero, a dónde van y las restauraciones de este gateway | `backup` |
| `POST` | `/{schema}/sources/{source}/backups` | empieza uno (`{ objects?, encrypt? }`) | `backup` |
| `GET` | `/{schema}/sources/{source}/backups/{id}` | cómo va | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/stop` | lo detiene; se conserva lo que terminó | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/resume` | sigue desde el último objeto completo (`{ identity? }`) | `backup` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/cancel` | lo detiene y borra lo que escribió | `backup` |
| `DELETE` | `/{schema}/sources/{source}/backups/{id}` | borra uno | `backup`, `destructive` |
| `POST` | `/{schema}/sources/{source}/backups/{id}/restore` | lo restaura (`{ target?, replace?, objects?, identity?, unsigned? }`) | `restore`; con `replace` o `unsigned`, `destructive` |
| `GET` | `/{schema}/sources/{source}/restores/{id}` | cómo va una restauración (`source`: el destino) | `backup` |
| `POST` | `/{schema}/sources/{source}/restores/{id}/cancel` | cancela una restauración | `restore` |

- Empezar, reanudar y restaurar responden **202** enseguida, con el estado: `running`, `stopping`, `stopped`,
  `cancelling`, `cancelled`, `completed`, `failed`.
- **409**: el source ya tiene un backup o una restauración en curso, el backup no está en un estado para eso, o la base de
  datos ya tiene objetos del backup y no se pidió `replace`. **400**: el source no tiene backup (por su dialecto), o
  no dice a dónde van.
- Un backup reanudado ya no es de un mismo instante: `consistent` es `false`.

#### Cifrado y firma {#backup-encryption}

(9.48.0) Con `encryption` en el [storage o en su path](Configuration.md#storages), los backups se cifran antes de salir
del gateway y se firman. `encrypt`, al empezar uno, dice si va cifrado; sin él, como diga el source (`backup.encrypt`) o,
si no dice nada, como digan el storage y su path. Sin cifrar, solo va firmado; donde el cifrado es obligatorio, `false` se
rechaza (409). Para restaurar uno cifrado, `identity` es su clave privada: se usa en memoria, y no se guarda ni se escribe
en el log. Hay que usar HTTPS.

**Cada backup dice con qué se hizo**, también en la lista y sin abrirlo: `compression` (`{ algorithm, level }`),
`encrypted`, y `encryption`: su algoritmo y, en `keys`, el SHA256 de cada clave pública para la que se cifró.
`lambdaorm backup-keys` muestra esa misma referencia al lado de cada clave: lo abre la privada de cualquiera de ellas. No
se escribe ninguna clave. Uno hecho por un gateway anterior a la 9.48.0 es de gzip.

También dice `by`, quién lo pidió (el usuario o la clave con que se pidió, nunca lo que diga la petición), y `elapsedMs`,
cuánto tardó sin las pausas entre detenerlo y reanudarlo. El nombre queda a la vista donde se guardan los backups.

`compression`, al empezar uno, elige cómo se comprime (`zstd`, o `{ "algorithm": "zstd", "level": 9 }`); sin él, como diga
su destino. Se hace antes de cifrar.

La firma se comprueba antes de tocar la base de datos. En un storage que firma, un backup sin firma solo se restaura con
`unsigned: true` (necesita `destructive`): una restauración ejecuta las sentencias que trae el backup. `encrypted` y
`signature` (`valid`, `invalid`, `untrusted`) están en su estado.

### Los backups de un stage {#stage-backups}

(9.45.0) Todos sus sources a la vez, cada uno a su destino y con el mismo id.

| Método | Ruta | Hace | Acciones |
| --- | --- | --- | --- |
| `GET` | `/{schema}/stages/{stage}/backups` | los backups del stage, el último primero | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups` | empieza el de todos sus sources en paralelo (`{ encrypt? }`, 202) | `backup` |
| `GET` | `/{schema}/stages/{stage}/backups/{id}` | cómo va: los totales, y cada source en `sources` | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/stop` | los detiene todos; se conserva lo que terminó cada uno | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/resume` | sigue con los que no están completos (`{ identity? }`, 202) | `backup` |
| `POST` | `/{schema}/stages/{stage}/backups/{id}/cancel` | los cancela todos: no se conserva nada, tampoco de los que habían terminado | `backup` |
| `DELETE` | `/{schema}/stages/{stage}/backups/{id}` | lo borra, de todos sus sources | `backup`, `destructive` |

- **Empiezan todos o ninguno**: 400 si uno no dice a dónde va, 409 si uno está ocupado. Los sources sin backup (una API)
  están en `skipped`.
- Está `completed` cuando lo están todos los sources. Si uno falla, los demás siguen, y el stage se puede reanudar.
- Cada source es de su propio instante: no hay uno común a varias bases de datos.
- Un source se restaura por separado, con el mismo id: `POST /{schema}/sources/{source}/backups/{id}/restore`.

### Esquemas grandes {#large-schemas}

Con cientos de entidades, el dominio entero es demasiado para leer antes de escribir una consulta. `/search` encuentra
nombres por una parte de ellos (`Products.cat` busca solo en Products; sin coincidencias, los nombres más cercanos) y
`/describe` da algunas entidades en dos líneas cada una. MCP tiene lo mismo en [`schema_search` y `schema_describe`](Mcp.md#large-schemas).

```sh
curl "http://localhost:8080/search?q=Products.cat" -H "X-Api-Key: $KEY"
```

```json
{ "matches": [ "Products.categoryId: integer", "Products.category → Categories" ] }
```

```sh
curl "http://localhost:8080/describe?entities=Categories,Categorie" -H "X-Api-Key: $KEY"
```

```json
{
  "entities": [ "- Categories: id: integer (pk, auto); name: string (required)\n  relations: products → Products[]" ],
  "notFound": [ { "name": "Categorie", "didYouMean": [ "Categories" ] } ]
}
```

## Métodos de stage {#stage-methods}

| Método | Ruta | Responde | Permiso |
| --- | --- | --- | --- |
| `GET` | `/{schema}/stages/{stage}/exists` | `{ "exists": true }` cuando el stage fue creado y existe su archivo de estado | `read` |
| `GET` | `/{schema}/stages/{stage}/export` | las filas de todas las entidades del stage | `stage.export` |
| `POST` | `/{schema}/stages/{stage}/import` | importa filas (el cuerpo es una exportación) en las entidades del stage | `stage.import` |

```sh
curl http://localhost:8080/stages/default/export -H "X-Api-Key: $KEY" > data.json
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" -H "Content-Type: application/json" -d @data.json
```

## Resumen {#summary}

| Operación | REST | [Herramienta MCP](Mcp.md#tools) | [Método WebSocket](WebSocket.md#methods) | Permiso |
| --- | --- | --- | --- | --- |
| execute | `POST /execute` | `orm_execute` | `query.execute` | `read` (selects) / `write` |
| [streaming](#streaming) | `POST /execute` con `Accept: application/x-ndjson` | — | `query.stream`, `query.cancel` | `read` |
| script | `POST /script` | `orm_execute_script` | `query.script` | `script` |
| [procedimientos](#call) | `POST /call/{name}` | `orm_call` | `procedure.call` | `call` |
| [transacciones](#transactions) | `POST /transactions`, `…/{id}/commit`, `…/{id}/rollback` | `transaction_*` | `transaction.*` | `transaction` |
| ejecución encolada (todavía no disponible) | `POST /execute-queued` | `orm_execute_queued` | `query.executeQueued` | `queue` |
| plan | `POST /plan` | `orm_plan` | `query.plan` | `read` |
| metadata | `POST /metadata` | `orm_metadata` | `query.metadata` | `metadata.read` |
| model | `POST /model` | `orm_model` | `query.model` | `read` |
| parameters | `POST /parameters` | `orm_parameters` | `query.parameters` | `read` |
| constraints | `POST /constraints` | `orm_constraints` | `query.constraints` | `read` |
| [consultas con nombre](#named-queries) | `GET /queries`, `POST /queries/{name}` | `query_[<namespace>__]<query>` | `queries.list`, `queries.execute` | `read` / `write` |
| [suscribirse](Changes.md#subscriptions) | `GET /subscribe` (SSE) | — | `subscribe.entity`, `subscribe.query`, `unsubscribe` | `read` |
| [una aprobación](Security.md#approvals) (todavía no disponible) | `GET /approvals/{id}` | `approval_status` | `approvals.status` | `read` / `write` |
| [archivos](#files) | `GET /files`, `POST /files/{Entity}/{property}/upload`, `GET /files/{Entity}/{property}/url` | — | `files.list`, `files.upload`, `files.url` | `read` / `write` |
| esquema | `GET /schema` | `schema_get` | `schema.schema` | `read` |
| versión del esquema | `GET /schema/version` | `schema_version` | `schema.version` | `read` |
| dominio | `GET /domain` | `schema_domain` | `schema.domain` | `read` |
| entidades | `GET /entities[/{entity}]` | `schema_entities` | `schema.entities`, `schema.entity` | `read` |
| enums | `GET /enums[/{enum}]` | `schema_enums` | `schema.enums`, `schema.enum` | `read` |
| backups | `/sources/{source}/backups…`, `/sources/{source}/restores…` | `backup_*` | `backups.*` | `backup`, `restore`, `destructive` |
| backups de un stage | `/stages/{stage}/backups…` | `stage_backup_*` | `stageBackups.*` | `backup`, `destructive` |
| fuentes | `GET /sources[/{source}]` | `schema_sources` | `schema.sources`, `schema.source` | `read` |
| mappings | `GET /mappings[/{mapping}[/{entity}]]` | `schema_mappings` | `schema.mappings`, `schema.mapping`, `schema.entityMapping` | `read` |
| vistas | `GET /views` | `schema_views` | `schema.views` | `read` |
| stages | `GET /stages[/{stage}]` | `schema_stages` | `schema.stages`, `schema.stage` | `read` |
| typings | `GET /typings` | — | `schema.typings` | `read` |
| search | `GET /search?q=` | `schema_search` | `schema.search` | `read` |
| describe | `GET /describe?entities=` | `schema_describe` | `schema.describe` | `read` |
| existencia de stage | `GET /stages/{stage}/exists` | `stage_exists` | `stage.exists` | `read` |
| exportación de stage | `GET /stages/{stage}/export` | `stage_export` | `stage.export` | `stage.export` |
| importación de stage | `POST /stages/{stage}/import` | `stage_import` | `stage.import` | `stage.import` |
| versión | `GET /version` | `gateway_version` | `general.version` | — |
| salud | `GET /health` | `gateway_health` | `general.health` | — |
| ping | `GET /ping` | — | `general.ping` | — |

## Administración {#administration}

En el [transporte `management`](Transports.md#management) ([Administración](Admin.md)), bajo `/admin`. Un workspace se nombra por su ruta en un segmento (`iot%2Fv1`; `~` la raíz). Cada lectura devuelve su versión (`ETag`); cada escritura dice cuál cambia (`If-Match`, o el elemento como se leyó): otra versión es un `412` con lo que hay ahora.

| Método | Ruta | | Permiso |
| --- | --- | --- | --- |
| `GET` | `/admin` | `{ enabled, can }`: lo que puede hacer este usuario | — |
| `GET` / `POST` | `/admin/workspaces` | los workspaces / uno nuevo (`{ path, template?, copyOf?, name?, description?, text?, variables? }`: `text` su `lambdaORM.yaml`, `variables` su `.env`) | un `.read` de una sección / `schema.admin` |
| `DELETE` | `/admin/workspaces/{route}?confirm={route}` | a `.trash` | `schema.admin` |
| `GET` / `PUT` / `PATCH` | `/admin/workspaces/{route}/schema` | el `lambdaORM.yaml`; reemplazado; un elemento cambiado (`{ op, at, value?, to?, expected? }`), o varios a la vez (`{ patches: [ … ] }`: todos, o ninguno). `?complete=true` da completas las views con archivo propio | un `.read` de una sección (el archivo entero, `config.read`) / `config.write`; un elemento, el `.write` de su sección |
| `GET` / `PUT` | `/admin/workspaces/{route}/view-file?file=` | el archivo de una [view](../schema/Views.md#file) / reemplazado | `infrastructure.read` / `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/stages/{stage}/routing` | cada source de un stage, con su condición y las entidades que toma | `infrastructure.read` |
| `GET` | `/admin/known-schemas[/{name}]` | los [productos conocidos](Admin.md#schema-wizard) | cualquiera |
| `POST` | `/admin/schema-wizard/structure`, `…/preview`, `…/project` | las tablas de un source, y el esquema con las elegidas ([un source desde una base de datos](Admin.md#schema-wizard)); no se escribe nada | `infrastructure.write`, `config.write` |
| `POST` | `/admin/workspaces/{route}/references` | quién usa un elemento | el `.read` de su sección |
| `POST` | `/admin/workspaces/{route}/sources/check` | abre una conexión de cada source del esquema: cuál abrió, en cuánto tiempo, y por qué no (`{ stage?, sources?, timeout? }`) | `infrastructure.read` |
| `POST` | `/admin/workspaces/{route}/sources/test` | lo mismo para una conexión que todavía no se guardó (`{ dialect, connection, name?, timeout? }`) | `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/structure?stage=`, `…/sources/{source}/structure?stage=` | las tablas, columnas, claves y relaciones que tienen ahora las bases de un stage, o de un source; no se escribe nada | `infrastructure.read` |
| `POST` | `/admin/workspaces/{route}/agents-view` | agrega al esquema la [vista de los agentes](../ai/Roles.md); `added: false` cuando ya la tiene | `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/sources/{source}/related` | lo que es solo de un source: sus reglas en los stages, sus entidades, su mapping, y las vistas, roles y proyectos que no trabajan con nada más; lo que usan también otros se dice aparte | `infrastructure.read`, `domain.read`, `application.read` |
| `POST` | `/admin/workspaces/{route}/sources/{source}/remove` | quita un source, sus reglas en los stages, y lo que se elija de lo que es solo suyo (`{ views?, projects?, entities?, mapping?, version? }`), en una sola escritura o nada. Las entidades se llevan sus vistas; los archivos de los proyectos se borran; 412 cuando el esquema no es la `version` leída. Las bases de datos no se tocan | `infrastructure.write`; `domain.write` para las entidades; `application.write` para los proyectos |
| `POST` | `/admin/validate` | `{ text }` → `{ valid, issues }` | `config.read` |
| `GET` / `PUT` | `/admin/workspaces/{route}/variables` | las variables de las conexiones (nunca su valor) / definidas o quitadas (`{ set?, remove? }`) | `infrastructure.read` / `infrastructure.write` |
| `GET` | `/admin/workspaces/{route}/files?dir=`, `…/files/content?path=` | los archivos de `data/` y `src/` / el texto de uno (nunca `.env`, `orm_state/` ni un archivo oculto) | `state.read` (`data/`), `sourceCode.read` (`src/`) |
| `GET` / `POST` | `/admin/expressions`, `/admin/expressions/check` | el lenguaje de las expresiones (3xpr) / una expresión verificada (`{ expression, context? }`), para la condición de un source de un stage | un `.read` de una sección |
| `GET` / `PUT` | `/admin/session` | dónde estaba el IDE de este usuario (sus pestañas, lo desplegado) / guardado | cualquiera |
| `GET` / `PUT` / `POST` | `/admin/workbench`, `/admin/workbench/remove` | lo guardado / guardar / eliminar | `read` / `workbench.write` |
| `GET` | `/admin/workspaces/{route}/commands` | los stages y lo que se puede ejecutar | `read` |
| `POST` | `/admin/workspaces/{route}/commands/{command}/preview` | lo que hará | el del comando |
| `POST` | `/admin/workspaces/{route}/commands/{command}` | lo ejecuta (`{ stage?, previewId?, force?, save? }`) → un job | el del comando |
| `GET` | `/admin/workspaces/{route}/jobs[/{id}]` | los últimos jobs / uno con su resultado | `read` |
| `POST` / `GET` | `/admin/workspaces/{route}/build`, `…/build.zip` | el código del dominio en `src/` / como zip | `sourceCode.write` |

El [historial de un esquema](Admin.md#history): `GET /admin/workspaces/{route}/history` (`since`, `target`, `kind`,
`limit`, `cursor`; `config.read`). Todavía no disponible: `GET …/files.zip?dir=` (una carpeta de `data/` o `src/` como
zip) y `DELETE …/files?dir=src/…` (quita un código generado).

Los [usuarios y roles](Admin.md#roles): `/admin/users`, `/admin/roles`, `/admin/schemas/{path}/roles`, `…/keys`,
`…/revert`, `/admin/changes`, `/admin/access`, `/admin/scopes` (`roles`) y `/admin/state` (`roles` o `persist`); y de
una sesión, `PUT /sessions/current/schemas/{schema}` ([Sesiones](Transports.md#sessions)).

Los [settings](Admin.md#settings) del gateway: `/admin/settings…`, y sus [storages](Admin.md#storages): `/admin/storages…`
(`settings`).

Los [proyectos de la aplicación](Admin.md#projects): `GET …/projects`, `GET` / `PUT …/projects/{name}` y
`…/project-file?file=` (el archivo de un proyecto; `config.read` / `config.write`), `POST …/projects` (uno nuevo),
`POST` / `PUT …/project-elements` (un elemento agregado o reemplazado; una función o un script solo si pasan sus
tests, si no `422 FunctionTestsError`) y `POST …/function-tests` (`application.write`); el comando `test`. También
`POST …/project-elements/rename` y `DELETE …/project-elements` (`{ project, folders?, name, to?, expected? }`: `412` si
cambió, `409` si el nombre nuevo ya está).
