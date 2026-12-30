# Primeros pasos {#getting-started}

Esta guía va desde una carpeta vacía hasta la base de datos northwind publicada por un Data Gateway: su API REST, su IDE,
MCP para un agente de IA y su API WebSocket. Lleva unos diez minutos y necesita **Docker** (con Docker Compose) y, para un paso,
[`dgw`](../clients/cli/index.md#install).

![Introducción](images/architecture.svg)

## 1. Los archivos {#1-the-files}

Se crea una carpeta con esta estructura (los archivos se pueden descargar de esta wiki):

```text
northwind/
├── docker-compose.yml          ← PostgreSQL, the Data Gateway and its IDE
├── data-gateway.config.yaml    ← how the gateway exposes the schema and who can use it
├── data.json                   ← the rows of northwind, to import
└── workspace/
    └── lambdaORM.yaml          ← the λORM schema: domain, mapping, source, stage
```

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
```

### El esquema: `workspace/lambdaORM.yaml` {#the-schema-workspacelambdaormyaml}

Un [esquema](../schema/SchemaDefinition.md) normal de λORM: el **dominio** (entidades, propiedades, relaciones), el
**mapping** a las tablas, una **fuente** (PostgreSQL), el **stage** `default` y una [vista](../schema/Views.md) `shop`
con dos [roles](../schema/Roles.md), `reader` y `backend`. Un extracto:

```yaml
domain:
  entities:
  - name: Products
    primaryKey: ["id"]
    uniqueKey: ["name", "supplierId"]
    properties:
    - { name: id, type: integer, required: true, autoIncrement: true }
    - { name: name, required: true }
    - { name: categoryId, type: integer }
    - { name: price, type: decimal, default: "0" }
    relations:
    - { name: category, from: categoryId, entity: Categories, to: id, target: products }
  # … Categories, Customers, Orders, Orders.details
infrastructure:
  views:
  - name: shop                       # todas las entidades; lo que lee y escribe cada rol
    entities:
    - { name: "*" }
    roles:
    - name: reader
      entities:
      - { name: "*", read: true }
    - name: backend
      entities:
      - { name: "*", read: true, write: true }
  mappings:
  - name: default
    entities:
    - name: Products
      mapping: Products
      properties:
      - { name: id, mapping: ProductID }
      - { name: name, mapping: ProductName }
      # …
  sources:
  - name: Northwind
    dialect: PostgreSQL
    mapping: default
    connection: ${NORTHWIND_DB}      # an environment variable: the gateway gives it to this schema
  stages:
  - name: default
    sources:
    - name: Northwind
```

### El gateway: `data-gateway.config.yaml` {#the-gateway-data-gatewayconfigyaml}

```yaml
orm:
  workspacePath: /workspace            # the folder with lambdaORM.yaml (a single schema: served at the root)
  schemas:
    - path: ""                         # that schema: it receives only the variables given here
      env: { NORTHWIND_DB: $NORTHWIND_DB }
      authorization:                   # lo que el gateway agrega a los roles de λORM de lambdaORM.yaml (vista shop)
        roles:
          shop.backend: { actions: [ script, stage.import, ddl ] }
authorization:
  users:                               # cada usuario: su rol en el esquema (/.<view>.<role>: la raíz) y su clave
    reader:  { roles: [ /.shop.reader ],  keys: [ { name: reader,  value: $READER_KEY } ] }
    backend: { roles: [ /.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
  header: X-Api-Key
scripts:
  enabled: true
transports:
  http:
    port: 8080
  mcpHttp:
    port: 8081
  webSocket:
    port: 8083
  management:
    port: 9090
```

- **Dos usuarios, cada uno con su clave:** `reader` tiene el rol `shop.reader` del esquema, que solo lee; `backend` el
  rol `shop.backend`, que además escribe, y el gateway le agrega las acciones de ejecutar scripts, importar datos y cambiar las tablas (`ddl`).
  Lo que un usuario lee y escribe lo dice su [rol de λORM](Security.md#roles); el gateway agrega lo que λORM no conoce.
- **Cuatro transportes:** REST en el 8080, MCP en el 8081, WebSocket en el 8083, y `management` en el 9090: la
  administración, para el IDE y `dgw`, publicada solo en esta máquina (`127.0.0.1`).
- **Las variables del esquema:** cada esquema recibe solo sus propias variables, por seguridad; `env` le da la
  conexión.

### `docker-compose.yml` {#docker-composeyml}

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: northwind
      POSTGRES_PASSWORD: northwind
      POSTGRES_DB: northwind
    healthcheck:
      test: [ "CMD", "pg_isready", "-U", "northwind" ]
      interval: 2s
      retries: 30

  data-gateway:
    image: flaviorita/data-gateway:9.51.0
    depends_on:
      postgres: { condition: service_healthy }
    environment:
      NORTHWIND_DB: '{"host":"postgres","port":5432,"user":"northwind","password":"northwind","database":"northwind"}'
      READER_KEY: ${READER_KEY:-reader-demo-key}
      BACKEND_KEY: ${BACKEND_KEY:-backend-demo-key}
    volumes:
      - ./data-gateway.config.yaml:/config/data-gateway.config.yaml:ro
      - ./workspace:/workspace
    ports:                                  # management (9090) only on this machine, for dgw
      - "${HTTP_PORT:-8080}:8080"
      - "${MCP_PORT:-8081}:8081"
      - "${WS_PORT:-8083}:8083"
      - "127.0.0.1:${ADMIN_PORT:-9090}:9090"

  ide:
    image: flaviorita/data-gateway-ide:1.49.0
    environment:
      DATA_GATEWAY_IDE_TARGETS: "http://data-gateway:9090,http://data-gateway:8080,http://data-gateway:8081,http://data-gateway:8083"
    ports:
      - "${IDE_PORT:-8090}:8080"
```

Las claves `reader-demo-key` y `backend-demo-key` son solo para este ejemplo: en cualquier uso real, hay que dar a `READER_KEY` y
`BACKEND_KEY` valores aleatorios largos (`openssl rand -hex 24`).

El gateway corre como el usuario `1000` y escribe en `workspace/` (el estado del stage que crea `push`, y las sesiones
de `management` en `.data-gateway/state.sqlite`). Si tu usuario es otro (`id -u`), agrega `user: "<uid>:<gid>"` al servicio `data-gateway` con tus ids, o haz que la
carpeta se pueda escribir por `1000`.

## 2. Arrancarlo {#2-start-it}

```sh
docker compose up -d
curl http://localhost:8080/schemas
```

```json
[ { "path": "", "status": "ready", "since": "2026-12-13T18:39:45.147Z", "restarts": 0 } ]
```

El esquema está `ready`: se sirve en la raíz (`/execute`, `/mcp`, …). Si indica `error`, `reason` explica por qué (una
base de datos inaccesible, una variable no proporcionada); el gateway sigue reintentando.

## 3. Crear las tablas {#3-create-the-tables}

`push` crea las tablas del stage a partir del esquema. Corre en el gateway, por `management`, y la imagen no tiene otra
línea de comandos: ejecútalo con [`dgw`](../clients/cli/index.md#install), la línea de comandos del gateway (o desde el IDE,
paso 9: **Administración › push**). `backend` puede, porque su rol tiene la acción `ddl`:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind
dgw login
dgw push --schema /
```

`--schema /` es el esquema en la raíz. dgw muestra lo que push va a ejecutar y pregunta antes de ejecutarlo (`--yes` no pregunta):

```text
push on the stage default:
-- source Northwind
CREATE TABLE IF NOT EXISTS Categories (…);
…
```

## 4. Importar los datos, a través de la API REST {#4-import-the-data-through-the-rest-api}

La importación necesita la acción `stage.import`, así que `reader` no puede:

```sh
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: reader-demo-key" \
  -H "Content-Type: application/json" -d @data.json
```

```json
{ "error": "ForbiddenError", "message": "the credential \"reader\" does not have the \"stage.import\" permission" }
```

y `backend` sí puede (responde `204`):

```sh
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: backend-demo-key" \
  -H "Content-Type: application/json" -d @data.json
```

## 5. Consultar {#5-query}

```sh
curl -X POST "http://localhost:8080/execute?format=beautiful" -H "X-Api-Key: reader-demo-key" \
  -H "Content-Type: application/json" -d '{
    "query": "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)",
    "data": { "minPrice": 50 }
  }'
```

```json
[
  { "name": "Côte de Blaye", "category": "Beverages", "price": 263.5 },
  { "name": "Thüringer Rostbratwurst", "category": "Meat/Poultry", "price": 123.79 },
  { "name": "Mishi Kobe Niku", "category": "Meat/Poultry", "price": 97 }
]
```

`p.category.name` sigue la relación: λORM hace el join con `Categories`. `plan` muestra cómo, sin ejecutarla:

```sh
curl -X POST "http://localhost:8080/plan?format=beautiful" -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, category: p.category.name, price: p.price })).sort(p => desc(p.price)).page(1, 3)"}'
```

```json
{
  "entity": "Products",
  "dialect": "PostgreSQL",
  "source": "Northwind",
  "sentence": "SELECT p.ProductName AS \"name\", c.CategoryName AS \"category\", p.UnitPrice AS \"price\" FROM Products p INNER JOIN Categories c ON c.CategoryID = p.CategoryID WHERE p.UnitPrice > $1 ORDER BY p.UnitPrice desc  OFFSET 0 LIMIT 3 "
}
```

## 6. Escribir, y los roles {#6-write-and-the-permissions}

Una consulta que escribe, con `reader`:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.update(p => ({ price: price })).filter(p => p.id == id)", "data": {"id": 38, "price": 270}}'
```

```json
{ "error": "AuthorizationError", "message": "the role reader of the view shop can't write Products", "details": { "view": "shop", "role": "reader", "entity": "Products", "action": "write" } }
```

El gateway la rechazó **antes de llegar a la base de datos**, porque el rol `shop.reader` no escribe `Products`. Con
`backend` responde las filas actualizadas, `1`.

Una lectura no devuelve las propiedades cuyo valor es `null`, `""` o `[]`; `"options":
{ "includeNull": true, "includeEmpty": true }` las conserva ([REST](Rest.md#execute)).

## 7. Un script: varias consultas en una transacción {#7-a-script-several-queries-in-one-transaction}

```sh
curl -X POST "http://localhost:8080/script?format=beautiful" -H "X-Api-Key: backend-demo-key" -H "Content-Type: application/json" -d '{
  "script": "orders = orm.execute(\"Orders.filter(p => p.customerId == customerId).map(p => p.id)\", { customerId: customerId }); { customer: customerId, orders: orders.length() }",
  "data": { "customerId": "ALFKI" }
}'
```

```json
{ "customer": "ALFKI", "orders": 6 }
```

Un script elige el status de la respuesta con `throw { status, message }`: un `customer not found` con
`status: 404` responde `404`. Véase [Script](../usage/Script.md).

## 8. La documentación de la API {#8-the-api-documentation}

`http://localhost:8080/doc/` (también `/api-docs`) es el Swagger UI de la API REST: cada método del
esquema con su cuerpo y sus respuestas. **Authorize** pide la API key en el header `X-Api-Key`; después, cada método se
puede probar desde la página con **Try it out**. El documento en sí, para generar un cliente, es
`http://localhost:8080/openapi.json`.

![Swagger](images/swagger.png)

![Authorize](images/swagger-authorize.png)

## 9. La UI {#9-the-ui}

Se abre `http://localhost:8090`: el IDE se abre en una **Nueva conexión**. Se completa así:

- **Nombre:** `northwind`;
- **Dirección:** `data-gateway:9090`, el `management` del gateway tal como lo alcanza el IDE en el compose;
- **Autenticación:** API key, el header `X-Api-Key` y la clave `reader-demo-key` (**Mostrar** muestra lo que se escribió).

**Probar** dice quién es la clave; **Conectar** agrega la conexión. Su página muestra quién es la clave ahí: su rol en el
esquema, lo que lee y escribe y sus acciones. Su API REST, su WebSocket y su
MCP se prueban desde **Administración › Interfaces › Endpoints** en el explorador.

A la izquierda, el **explorador**: la conexión, su esquema, el dominio, sus entidades con sus propiedades y relaciones. El
**+** de la barra → **Nueva consulta** pide su nombre y la abre, en el esquema `/`: se escribe (el editor completa las entidades y propiedades mientras se escribe), sus datos, y se pulsa **execute**
(Ctrl+Enter). El resultado se puede ver como tabla, árbol, JSON o YAML, copiar y exportar:

![Una consulta](../ide/images/ide-query.png)

![Autocompletado](../ide/images/ide-autocomplete.png)

Se **guarda** con Ctrl+S. La que todavía no tiene nombre lo pide, con una descripción y una carpeta (las carpetas
también se crean con el **+** de la barra):

![Guardar una consulta](../ide/images/ide-save-query.png)

Un clic en una entidad muestra su **formulario**: su información, propiedades, relaciones, claves e índices, sus
filas y su diagrama.

![Formulario de entidad](../ide/images/ide-entity-properties.png)

![Relaciones de una entidad](../ide/images/ide-entity-relations.png)

**Un diagrama:** el **+** de la barra → **Nuevo diagrama**, se elige `Orders` y **Agregar sus vecinas**:

![Nuevo diagrama](../ide/images/ide-new-diagram.png)

Las cajas se distribuyen solas; tanto ellas como las líneas se pueden arrastrar, y **Guardar** las conserva donde se dejaron:

![Diagrama](../ide/images/ide-diagram.png)

Todo se explica en [UI](../ide/index.md).

## 10. Un agente de IA, a través de MCP {#10-an-ai-agent-through-mcp}

Con [Claude Code](https://claude.com/claude-code):

```sh
claude mcp add --transport http northwind http://localhost:8081/mcp --header "X-Api-Key: reader-demo-key"
```

Después se le pregunta, por ejemplo, *"¿cuántos productos tiene cada categoría?"*. El agente ve las herramientas que el usuario `reader`
puede usar (`orm_execute`, `orm_plan`, `schema_domain`, …; no las que escriben), con el dominio de
northwind en sus descripciones, y responde con una consulta como:

```json
{ "name": "orm_execute", "arguments": { "query": "Categories.map(p => ({ category: p.name, products: count(p.products.id) }))" } }
```

```json
[ { "category": "Grains/Cereals", "products": 7 }, { "category": "Beverages", "products": 12 }, … ]
```

Con `reader`, el agente no puede modificar nada, se le pida lo que se le pida. Véase [MCP](Mcp.md).

## 11. Desde tu código: Node y Go {#11-websocket}

Los [clientes](../clients/index.md) del gateway dan la misma API por REST, WebSocket y MCP: el esquema de la URL elige el
transporte. En Node:

```ts
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://localhost:8083/', { apiKey: 'reader-demo-key' })
const customers = await gateway.execute('Customers.filter(p => p.country == country).map(p => p.name)', { country: 'Argentina' })
// [ { name: 'Cactus Comidas para llevar' }, { name: 'Océano Atlántico Ltda.' }, { name: 'Rancho grande' } ]
await gateway.close()
```

y en Go, la misma consulta:

```go
gw, err := gateway.Connect(ctx, "ws://localhost:8083/", gateway.WithAPIKey("reader-demo-key"))
if err != nil {
	log.Fatal(err)
}
defer gw.Close()
customers, err := gw.Execute(ctx, "Customers.filter(p => p.country == country).map(p => p.name)", map[string]any{"country": "Argentina"}, nil)
```

Por WebSocket son mensajes JSON-RPC:

```json
→ { "jsonrpc": "2.0", "id": 1, "method": "query.execute", "params": { "query": "Customers.filter(p => p.country == country).map(p => p.name)", "data": { "country": "Argentina" } } }
← { "jsonrpc": "2.0", "id": 1, "result": [ { "name": "Cactus Comidas para llevar" }, { "name": "Océano Atlántico Ltda." }, { "name": "Rancho grande" } ] }
```

Los clientes, paso a paso en un proyecto propio: [Node](../clients/node/index.md), [Java](../clients/java/index.md),
[C#](../clients/csharp/index.md), [Python](../clients/python/index.md), [Go](../clients/go/index.md) y [Rust](../clients/rust/index.md). Los mensajes:
[API WebSocket](WebSocket.md).

## 12. Detenerlo {#12-stop-it}

```sh
docker compose down            # keeps nothing: the database is in the container
```

## Próximos pasos {#next-steps}

- Varios esquemas, una ruta cada uno, y el entorno de cada uno: [Configuración](Configuration.md#schemas).
- Los usuarios y sus roles, los límites: [Seguridad](Security.md).
- Todos los métodos REST: [API REST](Rest.md). Producción: [Operaciones](Operations.md).
