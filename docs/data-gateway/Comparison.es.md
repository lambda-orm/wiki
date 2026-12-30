# Comparación {#comparison}

<span id="comparacion"></span>λORM y el Data Gateway están escritos en **Rust**. λORM es el motor: un lenguaje de consultas sobre un dominio, y su
traducción a cada base de datos. El Data Gateway publica los esquemas de λORM por REST, WebSocket y MCP, con usuarios
y roles. Juntos se ubican entre dos familias de productos:

- **ORMs**, una librería dentro de tu aplicación, en su lenguaje: Prisma, TypeORM, Hibernate/JPA, Entity Framework
  Core, SQLAlchemy, GORM, Diesel, SeaORM.
- **Data gateways y APIs de datos**, un servicio delante de las bases de datos: Hasura, PostgREST, Supabase, Microsoft
  Data API builder, y la federación de GraphQL.

Como un ORM, λORM tiene un dominio con relaciones y un lenguaje de consultas sobre él. Como una API de datos, el Data
Gateway es un servicio al que cualquier lenguaje llega por la red, con su seguridad en un solo lugar. Esta página los
compara en la consulta, el esquema, los motores, la seguridad, los transportes y los lenguajes, y dice dónde los otros
son más fuertes.

## La misma consulta {#the-same-query}

Los pedidos de los clientes de un país desde una fecha, con el nombre del cliente, y las líneas de cada pedido con el
nombre de su producto; los más nuevos primero, la primera página de 10.

**λORM**

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

con `{ "country": "Germany", "since": "1997-01-01" }` como sus datos.

**Prisma** (TypeScript, [Prisma Client](https://www.prisma.io/docs/orm/prisma-client/queries/crud))

```typescript
const orders = await prisma.order.findMany({
  where: { customer: { country: country }, orderDate: { gte: since } },
  include: {
    customer: { select: { name: true } },
    details: { include: { product: { select: { name: true } } } },
  },
  orderBy: { orderDate: 'desc' },
  skip: 0,
  take: 10,
})
```

**SQLAlchemy** (Python, [consultas del ORM](https://docs.sqlalchemy.org/en/20/orm/queryguide/index.html))

```python
stmt = (
    select(Order)
    .join(Order.customer)
    .where(Customer.country == country, Order.order_date >= since)
    .options(
        selectinload(Order.customer).load_only(Customer.name),
        selectinload(Order.details).selectinload(OrderDetail.product).load_only(Product.name),
    )
    .order_by(Order.order_date.desc())
    .offset(0)
    .limit(10)
)
orders = session.scalars(stmt).all()
```

!!! note "Nota"
    `load_only` también carga la clave primaria del cliente y del producto, y el join con `Customer` se escribe a
    mano.

**Entity Framework Core** (C#, [LINQ](https://learn.microsoft.com/ef/core/querying/related-data/eager))

```csharp
var orders = await db.Orders
    .Where(o => o.Customer.Country == country && o.OrderDate >= since)
    .Include(o => o.Customer)
    .Include(o => o.Details).ThenInclude(d => d.Product)
    .OrderByDescending(o => o.OrderDate)
    .Skip(0).Take(10)
    .ToListAsync();
```

!!! note "Nota"
    `Include` no puede elegir campos: carga el cliente entero y el producto entero. Para traer solo su nombre la
    consulta tiene que pasar a ser una proyección con `Select`, que lista todos los campos del pedido y de sus
    líneas, y devuelve objetos sin seguimiento de cambios.

**Hasura** (GraphQL, [consultas](https://hasura.io/docs/2.0/queries/postgres/index/))

```graphql
query ($country: String!, $since: timestamptz!) {
  orders(
    where: { customer: { country: { _eq: $country } }, order_date: { _gte: $since } }
    order_by: { order_date: desc }
    limit: 10
    offset: 0
  ) {
    id
    order_date
    customer { name }
    details { quantity unit_price product { name } }
  }
}
```

!!! note "Nota"
    GraphQL no tiene "todos los campos": se lista cada campo del pedido y de sus líneas, mientras que el `include`
    de λORM los trae todos.

Lo que muestra la comparación:

- **Las relaciones se siguen por su nombre** en todos menos en SQLAlchemy, que pide el join y cómo se carga cada
  relación. En λORM el join de `p.customer.country` se deduce del esquema.
- **El LINQ de EF Core es el más parecido** a λORM: lambdas, `Where`, `Include`, `OrderBy`. Pero LINQ es C#: la
  consulta se compila con la aplicación y corre solo ahí. La consulta de Prisma es un objeto de TypeScript, la de
  SQLAlchemy uno de Python.
- **Una consulta de λORM es un texto**, corto y legible, que significa lo mismo en todas partes: el cuerpo de
  `POST /execute`, el argumento de `dgw execute`, la herramienta `orm_execute` de MCP, un mensaje por WebSocket, y
  `execute` en los [clientes](../clients/index.md) de Node.js, Java, C#, Python, Go y Rust. Un agente de IA la escribe
  como una persona. GraphQL también es un texto, y cualquier lenguaje lo envía: esa es la fortaleza de Hasura y de
  GraphQL en general. λORM agrega expresiones sobre el dominio (aritmética, funciones, `groupBy`, `having`, campos
  calculados en `map`) y las escrituras (`insert`, `update`, `delete`, `bulkInsert`, `upsert`) en el mismo lenguaje.
- **Con la ayuda del editor.** En Node.js una consulta se puede escribir como una lambda de JavaScript
  (`gateway.execute(() => Orders.filter(…))`), tipada por el modelo que genera `dgw build`: IntelliSense completa las
  entidades, sus propiedades y relaciones y las funciones de λORM, y un nombre equivocado es un error de compilación
  ([en TypeScript y JavaScript](../queries/Query-Language.md#transparent-in-typescript-and-javascript)). El [editor de consultas del IDE](../ide/Queries.md) hace lo mismo mientras escribes, a partir
  del esquema, y marca los errores.
- **Los valores viajan aparte**, como variables: λORM siempre los manda como parámetros de la sentencia, nunca dentro
  de ella.

El lenguaje completo está en [Consultas](../queries/Query-Language.md).

## ORMs {#orms}

| Producto | Lenguaje | Cómo se escribe una consulta | Bases de datos (según su documentación) |
| --- | --- | --- | --- |
| [Prisma](https://www.prisma.io/docs) | TypeScript, JavaScript | objetos de Prisma Client; SQL con `$queryRaw` | PostgreSQL, MySQL, MariaDB, SQL Server, SQLite, CockroachDB, MongoDB |
| [TypeORM](https://typeorm.io) | TypeScript, JavaScript | opciones de find, un query builder; SQL | MySQL, MariaDB, PostgreSQL, SQL Server, Oracle, SQLite, CockroachDB, MongoDB y otras |
| [Hibernate / JPA](https://hibernate.org/orm/) | Java, Kotlin | JPQL / HQL, la Criteria API; SQL | la mayoría de las bases SQL |
| [Entity Framework Core](https://learn.microsoft.com/ef/core/) | C#, .NET | LINQ; SQL | SQL Server, SQLite, PostgreSQL, MySQL, Oracle, Cosmos DB y otras, por proveedores |
| [SQLAlchemy](https://www.sqlalchemy.org) | Python | su lenguaje de expresiones SQL y su ORM; SQL | la mayoría de las bases SQL |
| [GORM](https://gorm.io) | Go | métodos encadenados con condiciones como texto SQL (`Where("country = ?", c)`) | MySQL, PostgreSQL, SQLite, SQL Server y otras |
| [Diesel](https://diesel.rs), [SeaORM](https://www.sea-ql.org/SeaORM/) | Rust | un query builder (el de Diesel lo verifica el compilador) | PostgreSQL, MySQL, SQLite |
| **λORM** | cualquiera, a través del Data Gateway | un lenguaje de expresiones lambda, un texto | servidores SQL, data warehouses, embebidas, series temporales, documentos, clave-valor, búsqueda de texto, APIs REST y gRPC ([la lista](#engines)) |

Lo que λORM hace distinto:

- **Un lenguaje para cada lenguaje de aplicación.** Un ORM tiene un lenguaje por plataforma: un equipo con servicios
  en Java, Python y Go escribe la misma consulta tres veces, con tres ORMs. Con el Data Gateway es un texto, y el
  código del dominio para cada lenguaje lo genera [`dgw build`](../clients/cli/Build.md), con
  [consultas tipadas](../usage/TypedQueries.md) que verifica el compilador en Java, Kotlin, C#, Go y Rust.
- **El dominio aparte del almacenamiento.** El esquema dice qué son los datos (`domain`), cómo se llaman en cada base
  (`mappings`), dónde están (`sources`), qué fuentes tienen qué entidades (`stages`) y qué ve cada quien que llama
  (`views` y sus roles). Un ORM suele mapear una clase a una tabla de una base de datos.
- **Varias bases de datos en una consulta, SQL y NoSQL.** Pedidos en MongoDB, clientes en PostgreSQL, productos en
  MySQL: una consulta, y λORM la divide por fuente y une los resultados ([entre fuentes](../queries/CrossSource.md)).
  Un ORM trabaja sobre una conexión a la vez.
- **Una consulta por relación, nunca una por fila.** Un include lee las claves del nivel de arriba en una consulta; el
  N+1 de una relación lazy no ocurre.
- **La seguridad no está en cada aplicación.** Los roles de las views (qué lee y escribe cada uno, qué filas, qué
  propiedades enmascaradas) los verifica el gateway en cada transporte.

Dónde los ORMs son más fuertes:

- **Madurez y ecosistema.** Hibernate, EF Core, SQLAlchemy y Prisma tienen años de uso en producción, comunidades
  grandes, libros, integraciones y soporte. λORM y el Data Gateway son jóvenes.
- **Sin un salto de red.** Un ORM habla directo con la base de datos; a través del gateway cada llamada es un pedido
  más (HTTP o WebSocket, JSON). El [lab de JPA](../clients/java/Comparison.md#by-query) lo mide: leer de a una fila cuesta
  más a través del gateway, mientras que una relación lazy cuesta menos viajes.
- **Migraciones.** Prisma Migrate, EF Core Migrations, Alembic, Flyway y Liquibase con Hibernate son herramientas
  maduras. λORM tiene `push`, `pull`, `migrate` y `seed` con una vista previa
  ([Sincronización](../schema/SchemaSynchronization.md)), más simples y más nuevos.
- **SQL cuando lo necesitas.** Todos los ORMs de arriba te dejan escribir SQL. El Data Gateway acepta solo consultas
  de λORM (y los procedimientos y funciones que declara el esquema, con `POST /call/{name}`).
- **Seguimiento de cambios.** Hibernate y EF Core siguen los cambios de los objetos cargados y los escriben al final
  (unit of work). Los clientes del gateway escriben explícitamente, salvo los
  [proveedores de JPA](../clients/java/Jpa.md) de Java.

## Data gateways y APIs de datos {#data-gateways}

| Producto | Qué publica | Consulta | Bases de datos (según su documentación) | Seguridad |
| --- | --- | --- | --- | --- |
| [Hasura](https://hasura.io/docs/2.0/) | una API GraphQL de las tablas, con relaciones entre fuentes (remote relationships) | GraphQL | PostgreSQL y otras (SQL Server, BigQuery, …) | roles con filtros de filas y permisos por columna |
| [PostgREST](https://postgrest.org) | una API REST de un esquema de PostgreSQL | la URL (`select`, filtros, embedding por claves foráneas) | PostgreSQL | los roles de PostgreSQL y su row level security |
| [Supabase](https://supabase.com/docs) | una plataforma sobre PostgreSQL: su API de datos (PostgREST, y GraphQL), auth, storage, realtime | la URL, o GraphQL | PostgreSQL | row level security |
| [Data API builder](https://learn.microsoft.com/azure/data-api-builder/) | REST y GraphQL desde un archivo de configuración; un servidor MCP (SQL MCP Server, desde 1.7) | filtros REST (tipo OData), GraphQL | SQL Server, Azure SQL, PostgreSQL, MySQL, Cosmos DB | roles con permisos y políticas por entidad |
| Federación de GraphQL ([Apollo Federation](https://www.apollographql.com/docs/federation/), …) | un grafo compuesto de servicios que escribes (subgrafos) | GraphQL | lo que use cada servicio | en cada servicio, o en el router |
| **Data Gateway** | los esquemas de λORM por REST, WebSocket y MCP | λORM, el mismo texto en cada transporte | de todo tipo, SQL y NoSQL, varias en una consulta ([la lista](#engines)) | usuarios con roles de las views de λORM: entidades, acciones, filas, propiedades enmascaradas |

Lo que el Data Gateway hace distinto:

- **Un lenguaje de consultas, no una selección.** Una URL de PostgREST o una selección de GraphQL eligen campos,
  filtros y relaciones. Una consulta de λORM además calcula: expresiones, funciones, agrupación y agregados, y las
  escrituras, en el mismo lenguaje. Los scripts corren varias consultas en una transacción, y las transacciones
  interactivas abarcan varias llamadas.
- **Un dominio, no las tablas.** PostgREST y Data API builder publican las tablas (o las entidades nombradas en la
  configuración) de una base de datos; el esquema de λORM es un dominio mapeado a una o varias bases, con stages para
  desarrollo y producción.
- **SQL y NoSQL en una consulta.** MongoDB, los motores SQL y las APIs, unidos por λORM. Hasura une entre fuentes con
  remote relationships; la federación une entre servicios que escribes.
- **Tres transportes, un juego de roles.** REST (con OpenAPI), WebSocket (JSON-RPC) y [MCP](Mcp.md) para agentes de IA
  sirven los mismos esquemas, y el rol de un usuario es el mismo en todos.
- **Las herramientas de un equipo.** Un [IDE](../ide/index.md) (web o de escritorio) para explorar, consultar, dibujar
  y administrar los esquemas, [`dgw`](../clients/cli/index.md) para terminales y pipelines, y clientes en seis
  lenguajes con una API.

Dónde los otros son más fuertes:

- **Madurez, hosting y comunidad.** Hasura y Supabase los usan en producción muchos equipos, con ofertas gestionadas
  en la nube, comunidades grandes e integraciones. Data API builder lo respalda Microsoft y está integrado con Azure.
- **Tiempo real.** Hasura tiene subscriptions de GraphQL y event triggers, y el realtime de Supabase ve también lo que
  otras aplicaciones escriben en la base de datos. Las [suscripciones](Changes.md#subscriptions) del Data Gateway ven
  solo las escrituras hechas a través de él, y todavía no entrega los cambios a otros sistemas (webhook, Kafka)
  ([abajo](#not-yet)).
- **El ecosistema de GraphQL.** Librerías cliente con cachés, generadores de código y herramientas funcionan con
  cualquier API GraphQL.
- **La seguridad en la base de datos.** PostgREST y Supabase se apoyan en los roles y la row level security de
  PostgreSQL: un juego de reglas, también para quien se conecta directo a la base. Los roles de λORM los verifica el
  gateway, no la base de datos.
- **La federación compone servicios**, con su propia lógica, no solo bases de datos.

## Los motores {#engines}

Los dialectos de λORM, por tipo: el valor de `dialect:` en una fuente del esquema. Una consulta puede leer entidades de
varios de ellos.

| Tipo | Dialectos |
| --- | --- |
| SQL relacional (servidor) | `MySQL`, `MariaDB`, `PostgreSQL`, `SqlServer`, `Oracle`; `DB2`\*, `DB2zOS`\*, `DB2iSeries`\*, `Informix`\*, `Firebird`\*, `MaxDB`\*, `Virtuoso`\*, `CrateDB`; en la nube: `AuroraMySQL`, `AuroraPostgreSQL`, `CloudSqlMySQL`, `CloudSqlPostgreSQL`, `OracleADW` |
| Analíticas, data warehouse | `Greenplum`, `Exasol`\*, `Vertica`\*, `Teradata`\*, `SapHana`\*, `Netezza`\*, `Databricks`\*, `Ocient`\*, `Kylin`\* |
| Embebidas | `SQLite` (alias `SqlLite`), `SQLjs`, `LibSQL`, `H2`, `HSQLDB`\*, `Derby`\*, `Access`\*, `Dbf`\* |
| Columnares distribuidas (CQL) | `Cassandra`\*, `ScyllaDB`\* |
| Series temporales | con SQL: `TimescaleDB`, `GreptimeDB`, `DolphinDB`\*; por HTTP: `InfluxDB`, `TDengine`, `Machbase`, `IoTDB`, `TimechoDB`, `Timestream`\* |
| Documentos | con el protocolo de MongoDB: `MongoDB`, `FerretDB`, `CosmosDB`\* (su API de MongoDB); por HTTP: `CouchDB`, `Couchbase`, `CosmosDBNoSQL`, `DynamoDB` |
| Clave-valor | `Redis`, `Valkey`, `Etcd` |
| Búsqueda de texto | `Elasticsearch`, `OpenSearch`, `Solr` |
| APIs | `Http` (REST), `Grpc`, `Mcp` (las tools de un servidor MCP) |

\* En desarrollo: ver [el estado de cada dialecto](../schema/Engines.md#dialects).

Y 411 [productos conocidos](../schema/KnownSchemas.md) (Keycloak, Grafana, Odoo…) vienen con su schema: sus entidades,
su mapping y consultas de ejemplo, para leerlos sin modelar sus tablas.

Ver [λORM](LambdaOrm.md#dialects) y [Motores](../schema/Engines.md).

## Los clientes {#clients}

La misma consulta y los mismos roles desde:

| Forma | Qué |
| --- | --- |
| Librerías cliente | [Node.js](../clients/node/index.md), [Java](../clients/java/index.md) (y Kotlin, JPA), [Python](../clients/python/index.md), [Go](../clients/go/index.md), [C#](../clients/csharp/index.md), [Rust](../clients/rust/index.md): una API sobre REST, WebSocket y MCP |
| Línea de comandos | [`dgw`](../clients/cli/index.md), para terminales, scripts y pipelines |
| HTTP | la [API REST](Rest.md), con OpenAPI, desde cualquier lenguaje; y [WebSocket](WebSocket.md) (JSON-RPC) |
| MCP | [MCP](Mcp.md), para agentes de IA |

## Escrito en Rust {#rust}

λORM y el Data Gateway están escritos en Rust: un binario, `data-gateway`, en la imagen
[`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway), con λORM y sus drivers adentro. No hay
un runtime que instalar ni workers que arrancar: cada esquema corre en el mismo proceso, en todos los núcleos. Una
consulta se compila una vez y se guarda, la base de datos hace el trabajo, y una lectura grande va en streaming con la
memoria de un lote. Ver [Rendimiento](../Performance.md).

## Todavía no disponible {#not-yet}

Lo que el Data Gateway (9.51.0) todavía no hace. Una sección de la configuración que no soporta se avisa en su log al
arrancar, nunca se ignora en silencio.

| Área | Todavía no disponible |
| --- | --- |
| Transportes | MCP con estado (`Mcp-Session-Id`); `trustedProxies`, `rateLimit` (las consultas por minuto de un usuario son [de su rol](Security.md#roles)), `server.maxConcurrent`, `server.maxStreams`, `server.maxResponseBytes`, `mcp.pageSize` y la compresión; apagar Swagger o el AsyncAPI |
| Seguridad | el vencimiento de las claves (`expiresAt`); auditar los inicios y cierres de sesión de `management` |
| Administración | escribir archivos de `data/` y `src/`; `files.zip`; cuánto puede tardar un comando (`admin.commandTimeoutMs`), y límites propios de una consulta con nombre (`orm.schemas[].queries`); mover el estado a otra base o a otro mapping (`persist`); la observabilidad y el outbox desde la administración; recargar un schema cuando sus archivos cambian en el disco (solo lo recarga una escritura por la administración) |
| Runtime | `queue` (ejecuciones encoladas, Kafka: 501), el despachador del `outbox` (λORM igual escribe sus eventos, y los listeners funcionan), aprobaciones de escrituras, `cache`, `cluster` (Valkey), `runtime` |

CQRS con un [listener](../schema/SchemaExample-Listener.md) funciona. [CQRS con Kafka](../usage/CqrsKafka.md) todavía
no está disponible. Las [suscripciones](Changes.md#subscriptions) funcionan: cada réplica avisa de las escrituras hechas
a través de ella.

## Cuándo elegir otra cosa {#choose}

- Tu aplicación está en un lenguaje, habla con una base de datos, y quieres el ORM de su ecosistema, sus migraciones y
  su comunidad: un ORM.
- Quieres una API GraphQL con subscriptions, o una plataforma gestionada con auth y storage: Hasura o Supabase.
- Tus datos son un PostgreSQL y su seguridad ya son sus roles y su row level security: PostgREST.
- Estás en Azure con SQL Server o Cosmos DB: Data API builder.

El Data Gateway encaja cuando varias aplicaciones, en varios lenguajes, y agentes de IA comparten un dominio sobre una
o varias bases de datos, con un lenguaje de consultas y un juego de roles.

Cómo se reparte el trabajo entre el gateway y los servicios que lo consumen, y sus límites: [¿Gateway u ORM?](GatewayOrOrm.md).
