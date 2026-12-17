# λORM Data Gateway {#orm-data-gateway}

[![Docker image](https://img.shields.io/docker/v/flaviorita/data-gateway?sort=semver&label=flaviorita%2Fdata-gateway)](https://hub.docker.com/r/flaviorita/data-gateway)
[![License: Elastic 2.0](https://img.shields.io/badge/License-Elastic%202.0-blue.svg)](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE)

**Un único punto de acceso a los datos de la organización, para cada servicio y cada agente de IA.**

El Data Gateway es un **servicio que se ubica entre quienes usan los datos y las bases de datos que los guardan**. Los
servicios escritos en cualquier lenguaje, los agentes de IA y las personas no se conectan a las bases de datos: llaman
al gateway, por REST, WebSocket o [MCP](data-gateway/Mcp.md), y ven **un único dominio** (`Customers`, `Orders`,
`Products`) sin saber qué base de datos guarda cada entidad, su dialecto ni sus credenciales. El gateway decide, en un
solo lugar, quién ve y quién cambia qué, traduce cada consulta para cada fuente y devuelve el resultado.

![El Data Gateway entre los servicios y agentes de IA que usan los datos y las bases de datos y APIs que los guardan](data-gateway/images/position.svg)

En el ejemplo, un servicio en Java, uno en Go, una aplicación web y un reporte en C# usan las APIs REST y WebSocket, y
dos agentes de IA usan MCP. Ninguno tiene una conexión a PostgreSQL, SQL Server, Oracle, MongoDB ni a la API de envíos:
solo la tiene el gateway. Para ellos es una caja negra con un dominio adentro.

Por dentro, el gateway corre [λORM](data-gateway/LambdaOrm.md), su motor: λORM convierte cada consulta del dominio
en las consultas de cada fuente, une sus resultados y aplica las vistas y los roles. Su lenguaje de consultas, sus
esquemas y sus dialectos están documentados en este wiki: [Consultas](queries/Query-Language.md) y
[Esquema](schema/Schema.md).

## Por qué un data gateway {#why-the-data-gateway}

### Un dominio para toda la organización {#domain}

- **Un modelo sobre muchas bases de datos.** Las entidades de PostgreSQL, SQL Server, Oracle, MongoDB… y de APIs REST
  o gRPC se ven como un solo dominio, con sus relaciones, enums y reglas. Una consulta trae un pedido con su cliente y
  el producto de cada línea aunque cada uno esté en un motor distinto: λORM la divide por fuente y une los resultados
  ([Una consulta, tres bases de datos](#one-query-three-databases)).
- **Los nombres del dominio, no los de las tablas.** Renombrar una columna, mover una entidad a otra base de datos o
  dividir una tabla cambia los mappings y los [stages](schema/SchemaExample-MultiplesStages.md) del esquema, no el
  código de cada consumidor. El mismo dominio corre sobre un SQLite en desarrollo y sobre tres motores en producción.
- **Un lenguaje de consultas, desde cualquier lenguaje.** La misma consulta desde los [clientes](clients/index.md) de
  Node.js, Java, C#, Python, Go y Rust, desde [`dgw`](clients/cli/index.md), desde HTTP y desde MCP
  ([Un lenguaje de consultas](#query-language)).
- **Agentes de IA sin backend.** Un agente descubre las entidades, sus relaciones y el lenguaje de consultas por
  [MCP](data-gateway/Mcp.md), y consulta los datos con el rol de su usuario, nunca más.

### Seguridad {#security}

- **Una vista del dominio para cada rol.** Cada usuario tiene, en cada esquema, un
  [rol](data-gateway/Security.md#roles) de una [vista](schema/Views.md): el servicio de pedidos lee y escribe
  `Orders`, el agente de soporte ve `Customers` con sus datos personales enmascarados, los reportes leen y nunca
  escriben. Lo que no está en su vista no existe para ese usuario: ni en sus consultas, ni en la metadata, ni en lo que
  un agente de IA descubre por MCP.
- **Permisos sobre entidades, propiedades y filas.** Un [rol](schema/Roles.md) dice qué entidades lee y cuáles
  escribe, qué propiedades ve y cuáles puede cambiar, y filtra las filas según el
  [contexto](data-gateway/Security.md#context) de quien pregunta (su tenant, su país, su id): un filtro que ninguna
  aplicación puede olvidar.
- **Máscaras y encriptación.** Una vista lee una propiedad a través de una máscara (`maskEmail`, `maskLeft`…), o
  enmascara, hashea o excluye todos los [datos personales](schema/Views.md#personal-data-pii) de una vez; el valor
  enmascarado es también el que se filtra y ordena, así que un filtro no puede revelarlo. Una propiedad puede guardarse
  [encriptada](schema/SchemaDefinition-Expressions.md), con una clave que solo conoce el gateway, y leerse
  desencriptada solo en las vistas que la desencriptan.
- **Las credenciales de las fuentes nunca salen del gateway.** Los servicios y los agentes tienen una clave o un token
  del gateway, o de tu proveedor de identidad ([JWT / OIDC](data-gateway/Security.md#jwt)), nunca el usuario y la
  contraseña de una base de datos. Una clave se revoca en el gateway, y ningún consumidor puede abrir una conexión a
  una base de datos ni ejecutar SQL en ella.
- **Nada de SQL desde afuera.** El gateway solo acepta consultas de λORM: cada una se verifica contra el rol antes de
  ejecutarse, y sus valores viajan como parámetros, nunca dentro de la sentencia.
- **Límites por rol.** Cada rol tiene su `maxRows`, así ningún consumidor lee una tabla entera por error
  ([Seguridad](data-gateway/Security.md)).

### Rendimiento {#performance}

Un gateway agrega un salto de red: entre un servicio y su base de datos hay una llamada HTTP más. Ese salto es chico y
fijo, mientras que lo que el gateway ahorra crece con los datos:

- **La menor cantidad de consultas, en paralelo.** Una consulta con sus relaciones es una sentencia por nivel, nunca
  una por fila (sin "N+1"): una página de 10 000 pedidos con su cliente y sus líneas son tres sentencias, no 20 001.
  Las lecturas de un nivel, y las de fuentes distintas, corren al mismo tiempo.
- **Resultados a medida que se leen.** Una lectura grande va en streaming (NDJSON por REST, `query.stream` por
  WebSocket, los streams de cada cliente): el gateway envía las filas en lotes a medida que las lee, y el consumidor
  trabaja con las primeras mientras llegan las demás. En PostgreSQL lee con un cursor de la base de datos, con la
  memoria de un lote.
- **El gateway arma el JSON.** Unir las filas de cada nivel, ponerlas debajo de sus padres (un pedido, sus líneas, el
  producto de cada línea, su cliente) y escribir el JSON lo hace el gateway, directo de las filas a los bytes de la
  respuesta. Cada servicio recibe el documento que necesita, listo para usar, en lugar de armarlo en su propio proceso.
- **En Rust.** El gateway y λORM son un binario en Rust, sobre un runtime asíncrono en todos los núcleos y sin
  recolector de basura: una lectura grande ocupa un hilo mientras las consultas chicas de otros siguen en otros. Una
  consulta se compila una vez y se guarda; las ejecuciones siguientes solo ligan sus valores.
- **Un pool en lugar de uno por servicio.** Diez servicios con pools de 10 son 100 conexiones a la base de datos; el
  gateway tiene su pool, dimensionado una vez.
- **Escala horizontalmente.** REST, WebSocket y MCP sin estado no necesitan afinidad de sesión: más réplicas detrás
  de un balanceador dan más capacidad ([Operación](data-gateway/Operations.md)).

Qué se midió, cómo medirlo tú mismo y cómo ajustarlo: [Rendimiento](Performance.md).

### Un solo lugar para operar {#operations}

- **Varios esquemas por instancia**, cada uno en su propia ruta (`/crm`, `/iot/v2`), con sus propias variables y
  conexiones: dos versiones de un dominio pueden servirse lado a lado.
- **Administración sin reiniciar.** Los esquemas se editan desde el [IDE](ide/index.md) o `dgw` (como YAML o elemento
  por elemento), y los comandos de λORM (`push`, `pull`, `import`, `migrate`…) se ejecutan después de una vista previa
  de lo que van a hacer.
- **Observabilidad en un solo componente.** Las sondas de salud para Kubernetes, las métricas, los logs y la traza de
  cada consulta salen de un solo lugar ([Operación](data-gateway/Operations.md)).
- **Cambios de datos para todos.** Un consumidor se suscribe a las escrituras de una entidad o al resultado de una
  consulta ([Cambios de los datos](data-gateway/Changes.md)).

Ver las [características](Features.md) para una lista completa.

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

## Arquitectura {#architecture}

El gateway lee **un archivo de configuración** (`data-gateway.config.yaml`) que dice dónde están los esquemas, cómo se
exponen y quién puede usarlos; cada esquema queda en su workspace de λORM (una carpeta con su `lambdaORM.yaml`). Cada
transporte escucha solo cuando tiene un puerto. Una petición entra por un transporte, se autentica, llega al esquema de
su ruta y se revisa contra el rol de su usuario ahí; después λORM traduce la consulta para cada fuente del stage, la
ejecuta y une los resultados.

Por dentro del gateway, sus dos archivos de configuración y sus componentes: [Arquitectura](data-gateway/Architecture.md).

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
  ([Operación](data-gateway/Operations.md)); la [traza de una ejecución](data-gateway/Rest.md#trace) muestra lo que
  λORM hizo para una consulta, span por span.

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

## Licencia {#license}

El Data Gateway, su IDE y λORM son source-available bajo la [Elastic License 2.0](https://github.com/lambda-orm/data-gateway/blob/main/LICENSE) (ELv2): se pueden usar,
modificar y redistribuir gratis, también en productos comerciales y en producción, pero no ofrecer a terceros como
servicio gestionado (hosted o managed). Para ofrecerlos como servicio gestionado, contactar al autor
(flaviolrita@proton.me). Los clientes y `dgw` están bajo la licencia MIT. Qué permite la licencia: [Licencia](usage/License.md).
