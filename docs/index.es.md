# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Tus datos, un modelo, todos los canales: REST, MCP y WebSocket, por configuración.**

El Data Gateway publica los esquemas de [λORM](data-gateway/LambdaOrm.md) en la red. Describes tu **dominio** una
sola vez (entidades, relaciones, reglas) y dónde viven sus datos (una o varias bases de datos de motores distintos);
el gateway lo sirve a aplicaciones, agentes de IA y personas, con usuarios y roles, y sin un backend que escribir:

- una **aplicación**, en cualquier lenguaje, lo consulta y lo escribe por una API REST o una conexión WebSocket, con
  los [clientes](clients/index.md) del gateway (Node.js, Java, C#, Python, Go, Rust) o con HTTP a secas;
- un **agente de IA** explora el dominio y lo consulta por [MCP](data-gateway/Mcp.md), con el rol de su usuario,
  nunca más;
- una **persona** explora los esquemas, lee cada entidad como un formulario, escribe consultas y dibuja diagramas en
  el [IDE](ide/index.md), y las ejecuta desde una terminal o un pipeline con [`dgw`](clients/cli/index.md).

## Un lenguaje de consultas {#query-language}

Una consulta es una **expresión lambda** sobre el dominio: el código que escribirías sobre un array de objetos, con las
relaciones seguidas por su nombre. Los pedidos de los clientes de un país, con el nombre del cliente y las líneas de
cada pedido con su producto, los más nuevos primero:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Simple.** Sin SQL en strings y sin joins que escribir: `p.customer.country` sigue una relación, y el join se
  deduce del esquema. La misma consulta en Prisma, SQLAlchemy, Entity Framework Core o Hasura es más larga
  ([Comparación](data-gateway/Comparison.md)).
- **Un lenguaje para cada lenguaje de cliente y cada transporte.** La consulta es un texto, y el mismo texto corre
  desde las librerías cliente de Node.js, Java, Python, Go, C# y Rust, desde [`dgw`](clients/cli/index.md), desde HTTP
  (la [API REST](data-gateway/Rest.md), o [WebSocket](data-gateway/WebSocket.md)) y desde [MCP](data-gateway/Mcp.md)
  para agentes de IA.
- **Rápida.** Se compila una vez y se guarda; la base de datos hace los filtros, joins, agrupaciones y páginas; una
  relación es una consulta por nivel, nunca una por fila; una lectura grande va en streaming
  ([Rendimiento](Performance.md)).
- **Sobre cualquier base de datos, o varias.** λORM, el motor dentro del gateway, la convierte en SQL, en un pipeline
  de agregación de MongoDB, o en llamadas a una API, incluso cuando las entidades de una consulta están en **fuentes
  distintas**.

Los dialectos de λORM, por tipo (el `dialect:` de una fuente):

| Tipo | Dialectos |
| --- | --- |
| SQL relacional (servidor) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`, `DB2zOS`, `DB2iSeries`, `Informix`, `Firebird`, `MaxDB`, `Virtuoso`, `CrateDB`; en la nube: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analíticas, data warehouse | `Greenplum`, `Exasol`, `Vertica`, `Teradata`, `SapHana`, `Netezza`, `Databricks`, `Ocient`, `Kylin` |
| Embebidas | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`, `Derby`, `Access`, `Dbf` |
| Columnares distribuidas (CQL) | `Cassandra`, `ScyllaDB` |
| Series temporales | con SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`; por HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream` |
| Documentos | con el protocolo de MongoDB: `MongoDB`, `FerretDB`, `CosmosDB` (su API de MongoDB); por HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Clave-valor | `Redis`, `Valkey`, `Etcd` |
| Búsqueda de texto | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc` |

**λORM y el Data Gateway están escritos en Rust**: un binario en la imagen de Docker
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), con λORM adentro.

![Data Gateway](data-gateway/images/architecture.svg)

## Por qué el Data Gateway {#why-the-data-gateway}

- **Un modelo, cualquier base de datos.** Las consultas hablan de `Orders` y `Customers`, no de tablas, dialectos ni
  de dónde está guardada cada entidad. El mismo dominio en un SQLite en desarrollo y repartido en tres motores en
  producción es cuestión de [stages](schema/SchemaExample-MultiplesStages.md), no de código.
- **Una consulta sobre varias bases de datos.** Pedidos en MongoDB, clientes en PostgreSQL, productos en MySQL: una
  consulta, un resultado. λORM la divide por fuente y une los resultados, con una consulta por relación, nunca una por
  fila.
- **Un lenguaje de consultas, todos los clientes.** El mismo texto desde Node.js, Java, Python, Go, C# y Rust, desde
  `dgw`, desde HTTP y desde MCP; el IDE y los clientes tipados lo completan
  ([por qué importa](queries/Query-Language.md#javascript-over-your-domain)).
- **Todos los canales, un solo juego de roles.** REST (con OpenAPI), WebSocket (JSON-RPC) y MCP sirven los mismos
  esquemas con los mismos [roles de las views de λORM](data-gateway/Security.md#roles): un agente cuyo rol solo lee
  puede consultar, nunca escribir, por ningún transporte.
- **Varios esquemas por instancia**, cada uno en su propia ruta (`/crm`, `/iot/v2`), con sus propias variables y
  conexiones.
- **Administración sin reiniciar.** Los esquemas se editan desde el IDE o `dgw` (como YAML o elemento por elemento), y
  los comandos de λORM (`push`, `pull`, `import`, `migrate`…) se ejecutan después de una vista previa de lo que van a
  hacer.
- **Rápido, en Rust.** λORM y el gateway están escritos en Rust: una consulta compilada una vez, el trabajo lo hace
  la base de datos, una consulta por relación, streams con la memoria de un lote ([Rendimiento](Performance.md)).

Ver las [características](Features.md) para una lista completa.

## Arquitectura {#architecture}

![Dentro del Data Gateway: las capas del gateway (puertos y adaptadores), un λORM por esquema y sus componentes](data-gateway/images/internals.svg)

El gateway lee **un archivo de configuración** (`data-gateway.config.yaml`) que dice dónde están los esquemas, cómo se
exponen y quién puede usarlos; cada esquema queda en su workspace de λORM (una carpeta con su `lambdaORM.yaml`). Cada
transporte escucha solo cuando tiene un puerto. Una petición entra por un transporte, se autentica, llega al esquema de
su ruta y se revisa contra el rol de su usuario ahí; después λORM traduce la consulta para cada fuente del stage, la
ejecuta y une los resultados.

### Por dentro {#inside}

El Data Gateway y λORM están **escritos en Rust**: un binario (sobre `axum` y `tokio`), sin un runtime que instalar.

- **Arquitectura limpia, puertos y adaptadores.** El gateway y λORM se dividen igual: el **dominio** (la
  configuración, los usuarios y roles, el esquema, los tipos de consultas y sentencias), la **aplicación** (los casos
  de uso: ejecutar, stream, transacciones, scripts, la administración) y la **infraestructura** (los adaptadores: los
  transportes de entrada, las conexiones de salida). La aplicación solo habla con puertos: un transporte o una base de
  datos es un adaptador detrás de uno, y agregar uno no toca el resto.
- **SOLID.** Cada componente tiene una sola responsabilidad y depende de abstracciones, no de una base de datos ni de
  un transporte: un dialecto, un transporte o una credencial nuevos son una implementación nueva de un puerto, no un
  cambio de los que ya están.
- **Un λORM por esquema.** Cada esquema que sirve el gateway carga su propio λORM desde su workspace
  (`lambdaORM.yaml`), con sus propias variables y pools de conexiones: los esquemas están aislados entre sí y se
  recargan de a uno.
- **Los dialectos son configuración.** Cada dialecto es un archivo YAML que extiende el de su familia (SQL, NoSQL,
  Http): sus palabras reservadas, sus tipos, las plantillas de su DDL y DML, sus operadores y funciones. Una base nueva
  de una familia conocida es sobre todo un YAML nuevo; el adaptador de su conexión es el único código.
- **La consulta, paso a paso.** `expr3` parsea y tipa la lambda; λORM la planifica por fuente, escribe la sentencia de
  cada dialecto, las ejecuta (en paralelo cuando puede) y une los resultados en memoria.

Los componentes:

| Componente | Qué hace |
| --- | --- |
| `data-gateway` | el gateway: los transportes (REST, WebSocket, MCP, management), la seguridad, la administración, los esquemas que sirve |
| `lambdaorm` | el motor: el lenguaje de consultas, los planes, los dialectos, la ejecución y las conexiones a cada fuente |
| `lambdaorm-base` | el esquema (dominio, mapeo, fuentes, stages, vistas) y los tipos de consultas y sentencias |
| `expr3` | las expresiones: parsear, tipar y evaluar las lambdas |
| `typ3s` | los tipos de los datos: inferirlos, describirlos y validarlos |
| `h3lp` | valores dinámicos y utilidades que comparten los demás |

### Conceptos {#concepts}

| Concepto | Qué es |
| --- | --- |
| **Esquema** | un workspace de λORM (una carpeta con `lambdaORM.yaml`): dominio, fuentes, mappings, stages, views; servido en una ruta |
| **Ruta** | dónde se llega a un esquema: `/iot/v1/execute`, `/iot/v1/mcp`, `ws://host/iot/v1`; un esquema único puede estar en la raíz |
| **Transporte** | una entrada, en su propio puerto: `http`, `mcpHttp`, `webSocket`, y `management` (la administración, para el IDE y `dgw`) |
| **Usuario** | un nombre con sus **roles** y sus claves o contraseña (o los claims de un token); el cliente envía su credencial en cada petición |
| **Rol** | en un esquema, un rol de una view de λORM (`shop.reader`): qué lee y qué escribe; el gateway le agrega sus acciones (`script`, `transaction`, `stage.import`, `ddl`, …) |
| **Stage** | un escenario de λORM de un esquema (qué fuentes guardan qué entidades); se elige con `options.stage` |

### Una petición, paso a paso {#a-request-step-by-step}

1. Un cliente envía `POST /iot/v1/execute` con `X-Api-Key: …` y `{ "query": "Orders.filter(…)", "data": {…} }`.
2. El transporte `http` encuentra al usuario (`agent`, cuyo rol en `iot/v1` es `iot.reader`) y el esquema `iot/v1`.
3. La consulta solo selecciona `Orders`, que su rol lee.
4. λORM la traduce para cada fuente del stage, la ejecuta y une los resultados.
5. La respuesta vuelve como JSON (o NDJSON, en streaming). Si hubiera escrito datos, su rol habría tenido que escribir
   `Orders`.

Lo que no hace: no acepta SQL, solo consultas de λORM, traducidas para cada fuente; y no reemplaza a tu proveedor de
identidad: un usuario es una clave o una contraseña de su configuración, o un token de tu proveedor
([JWT / OIDC](data-gateway/Security.md#jwt)).

## Inicio rápido {#quick-start}

Con Docker (y Docker Compose), el ejemplo northwind de [Primeros pasos](data-gateway/GettingStarted.md): PostgreSQL,
el gateway y su IDE.

```sh
mkdir -p northwind/workspace && cd northwind
W=https://lambda-orm.github.io/wiki/data-gateway/northwind
curl -sO $W/docker-compose.yml
curl -sO $W/data-gateway.config.yaml
curl -sO $W/data.json
curl -s $W/lambdaORM.yaml -o workspace/lambdaORM.yaml
docker compose up -d
```

Crea las tablas con [`dgw`](clients/cli/index.md#install) e importa los datos:

```sh
export BACKEND_KEY=backend-demo-key
dgw profile set northwind --url http://localhost:8080 --admin-url http://localhost:9090 --api-key-env BACKEND_KEY
dgw profile use northwind && dgw login
dgw push --schema /
curl -X POST http://localhost:8080/stages/default/import -H "X-Api-Key: $BACKEND_KEY" \
  -H "Content-Type: application/json" -d @data.json
```

Y consúltalo, desde donde sea:

```sh
curl -X POST http://localhost:8080/execute -H "X-Api-Key: reader-demo-key" -H "Content-Type: application/json" \
  -d '{"query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])", "data": {"minPrice": 50}}'
```

El IDE está en `http://localhost:8090`. La guía explica cada paso, MCP y WebSocket:
[Primeros pasos](data-gateway/GettingStarted.md).

## La misma consulta, desde todas partes {#the-same-query-from-everywhere}

La expresión `Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])` es la misma en todos los canales.

### Un cliente del gateway {#a-client-of-the-gateway}

Una API sobre REST, WebSocket y MCP, el transporte elegido por el esquema de la URL, en [Node.js](clients/node/index.md),
[Java](clients/java/index.md), [C#](clients/csharp/index.md), [Python](clients/python/index.md), [Go](clients/go/index.md) y
[Rust](clients/rust/index.md). En Node.js:

```typescript
import { connect } from '@lambdaorm/data-gateway-client-node'

const gateway = await connect('ws://gateway:8083/northwind', { apiKey: key })
const products = await gateway.execute('Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])', { minPrice: 50 })
```

### La línea de comandos {#the-command-line}

[`dgw`](clients/cli/index.md), para terminales, scripts y pipelines:

```sh
dgw execute 'Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])' --var minPrice=50 -o table
```

### REST, desde cualquier lenguaje {#rest-from-any-language}

Ver [API REST](data-gateway/Rest.md); el documento OpenAPI está en `/openapi.json`.

```python
import requests

products = requests.post("http://gateway:8080/northwind/execute", headers={"X-Api-Key": key}, json={
    "query": "Products.filter(p => p.price > minPrice).map(p => [p.name, p.price])",
    "data": {"minPrice": 50},
}).json()
```

### Agentes de IA {#ai-agents}

El gateway habla [MCP](data-gateway/Mcp.md): un agente explora el dominio y lo consulta con el rol de su usuario.

```sh
claude mcp add --transport http northwind http://gateway:8081/northwind/mcp --header "X-Api-Key: $KEY"
```

> *"¿Qué productos cuestan más de 50?"*: el agente lee el dominio del esquema desde las herramientas y llama a
> `orm_execute` con `Products.filter(p => p.price > 50).map(p => [p.name, p.price])`. Con un rol que solo lee, no
> puede cambiar nada.

### El IDE {#the-ide}

El [IDE](ide/index.md), en el navegador o como [aplicación de escritorio](ide/Download.md): conectarse a gateways,
recorrer los esquemas, leer cada entidad como un formulario, escribir consultas con autocompletado, dibujar diagramas
y administrar los esquemas.

![El IDE del Data Gateway](ide/images/ide-query.png)

## Una consulta, tres bases de datos {#one-query-three-databases}

Un stage que guarda el catálogo en MySQL, los clientes en PostgreSQL y los pedidos en MongoDB:

```yaml
stages:
  - name: default
    sources:
      - name: Catalog                                   # MySQL
        condition: entity.in(["Categories","Products"])
      - name: Crm                                       # PostgreSQL
        condition: entity.in(["Address","Customers"])
      - name: Ordering                                  # MongoDB
        condition: entity.in(["Orders","Orders.details"])
```

La aplicación no lo sabe. Pide los pedidos de un cliente con el nombre del cliente y, para cada línea, el producto y
su categoría:

```typescript
Orders
  .filter(p => p.customerId == customerId)
  .include(p => [
    p.customer.map(c => c.name),
    p.details
      .include(d => d.product.include(pr => pr.category.map(c => c.name)).map(pr => pr.name))
      .map(d => [d.quantity, d.unitPrice])
  ])
```

y `plan` muestra lo que λORM va a ejecutar, sin ejecutarlo (abreviado):

```text
Orders            MongoDB     Ordering   aggregate [{ $match: { CustomerID: … } }, { $project: … }]
├─ Customers      PostgreSQL  Crm        SELECT c.CompanyName AS "name", … FROM Customers c WHERE c.CustomerID IN ($1)
└─ Orders.details MongoDB     Ordering   aggregate [{ $unwind: … }, { $match: { OrderID: { $in: … } } }, …]
   └─ Products    MySQL       Catalog    SELECT p.ProductName AS name, … FROM Products p WHERE p.ProductID IN (?)
      └─ Categories MySQL     Catalog    SELECT c1.CategoryName AS name, … FROM Categories c1 WHERE c1.CategoryID IN (?)
```

**Una consulta por relación, nunca una por fila:** cada nivel lee las claves del nivel de arriba con un `IN`. El
resultado es un único árbol JSON, como si todo estuviera en una sola base de datos. Ver [include](queries/Include.md)
y el [laboratorio de varias fuentes](https://github.com/lambda-orm/data-gateway-labs/tree/main/labs/cli/06-northwind-multiples-datasources).

## Acceso gobernado {#governed-access}

```yaml
authorization:
  users:
    agent:   { roles: [ northwind.shop.reader ],  keys: [ { name: agent,   value: $AGENT_KEY } ] }
    backend: { roles: [ northwind.shop.backend ], keys: [ { name: backend, value: $BACKEND_KEY } ] }
authentication:
  adapter: local
  type: apikey
transports:
  http:       { port: 8080 }    # REST, OpenAPI
  mcpHttp:    { port: 8081 }    # agentes de IA
  management: { port: 9090 }    # la administración, para el IDE y dgw (solo red interna)
```

- Los mismos roles en todos los transportes: lo que cada uno lee y escribe es el [rol de λORM](schema/Roles.md) de su
  view, que además puede filtrar filas y enmascarar propiedades; el gateway agrega las acciones (`script`,
  `transaction`, `stage.import`, `ddl`…).
- Cada puerto sale de la configuración (o de una variable): un transporte sin puerto no se expone.
- Sondas de salud para Kubernetes, y el contexto de una traza W3C continuado en cada petición
  ([Operación](data-gateway/Operations.md)).

## El ecosistema {#the-ecosystem}

| Proyecto | Publicado como | Qué es |
| --- | --- | --- |
| [Data Gateway](data-gateway/GettingStarted.md) | Docker [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) | el gateway en Rust, con [λORM](data-gateway/LambdaOrm.md) adentro: los esquemas por REST, MCP y WebSocket |
| [Data Gateway IDE](ide/index.md) | Docker [`flaviorita/data-gateway-ide`](https://hub.docker.com/r/flaviorita/data-gateway-ide) · [escritorio: Linux, Windows, macOS](ide/Download.md) | el IDE de los gateways: conexiones, explorador, consultas, diagramas, administración |
| [dgw](clients/cli/index.md) | [binarios para Linux, Windows, macOS](Downloads.md#dgw) · `go install` | la línea de comandos de un Data Gateway: terminales, scripts y pipelines |
| [Clientes](clients/index.md) | npm, Maven Central, NuGet, PyPI, el proxy de Go, crates.io ([Descargas](Downloads.md#clients)) | el cliente de un Data Gateway en Node.js, Java (y JPA), C#, Python, Go y Rust: una API sobre REST, WebSocket y MCP |
| [Componentes de UI](ide/Embedding.md) | [`@lambdaorm/ui`](https://www.npmjs.com/package/@lambdaorm/ui) | componentes de React: el editor de consultas, los resultados, el explorador y los diagramas |

Todo lo que se instala o se descarga, en una página: [Descargas](Downloads.md). El código del gateway, su IDE, sus
clientes y `dgw` está en [github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).

## Por dónde seguir {#where-to-go-next}

| Quiero… | Empieza aquí |
| --- | --- |
| levantar un gateway sobre una base de datos, paso a paso | [Primeros pasos](data-gateway/GettingStarted.md) |
| explorar y administrar los esquemas desde un navegador o el escritorio | [IDE](ide/index.md) |
| usar el gateway desde mi código o una terminal | [Clientes](clients/index.md) |
| aprender el lenguaje de consultas | [Consultas](queries/Query-Language.md) |
| definir el dominio, las fuentes y los stages | [Esquema](schema/Schema.md) |
| ver ejemplos completos, para cada cliente | [Uso](usage/Usage.md) y los [laboratorios](labs/index.md) |
| configurar, asegurar y desplegar el gateway | [Configuración](data-gateway/Configuration.md), [Seguridad](data-gateway/Security.md), [Operación](data-gateway/Operations.md) |

## En esta sección {#in-this-section}

- [Primeros pasos](data-gateway/GettingStarted.md): de una carpeta vacía a la API REST, el IDE, MCP y WebSocket.
- [Características](Features.md): todo lo que hacen el gateway y λORM, con enlaces.
- [λORM](data-gateway/LambdaOrm.md): el motor dentro del gateway: el lenguaje de consultas, el esquema, los dialectos.
- [Configuración](data-gateway/Configuration.md): el archivo de configuración, los esquemas, el entorno y cada clave.
- [Transportes](data-gateway/Transports.md): los transportes, sus rutas y opciones.
- [API REST](data-gateway/Rest.md), [MCP](data-gateway/Mcp.md), [API WebSocket](data-gateway/WebSocket.md).
- [Seguridad](data-gateway/Security.md): autenticación, usuarios, roles y acciones, límites y errores.
- [Administración](data-gateway/Admin.md): los workspaces editados desde el IDE y `dgw`, los comandos.
- [Operación](data-gateway/Operations.md): Docker, Kubernetes, salud y logs.
- [Comparación](data-gateway/Comparison.md): λORM y el Data Gateway frente a los ORMs y data gateways del mercado.
- [Rendimiento](Performance.md), [Descargas](Downloads.md), [Registro de cambios](data-gateway/CHANGELOG.md).

## Comunidad {#community}

Las preguntas, ideas y comentarios son bienvenidos en [GitHub Discussions](https://github.com/lambda-orm/wiki/discussions)
y en [Discord](https://discord.com/invite/yXT6XBX2); los issues y pull requests, en
[github.com/lambda-orm/data-gateway](https://github.com/lambda-orm/data-gateway).
