# λORM {#orm}

λORM es el motor dentro del Data Gateway: un **lenguaje de consultas** sobre el dominio de un esquema, y su traducción
a cada base de datos. Lee el esquema de cada workspace (`lambdaORM.yaml`), convierte cada consulta al lenguaje de cada
fuente (SQL, un pipeline de MongoDB, llamadas a una API), la ejecuta y une los resultados. Como el gateway, está
escrito en **Rust**: la imagen [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway) tiene un
binario, `data-gateway`, con λORM y sus drivers adentro. No hay nada más que instalar.

```text
  una consulta (texto)      el esquema (lambdaORM.yaml)              las fuentes del stage
  Orders.filter(…)   ──►   parsear · validar contra el dominio ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · aplicar el rol de la view             una sentencia por fuente y nivel
                           · plan por fuente · caché               │
                                                                   ▼
                     ◄──  un árbol JSON (o NDJSON, en streaming) ◄── unir los resultados
```

Paso a paso, con un diagrama de secuencia: [Una consulta, del cliente a las fuentes](Architecture.md#query). Dónde actúa
cada parte del esquema: [El hexágono](Architecture.md#hexagon).

## El lenguaje de consultas {#query-language}

Una consulta es una **expresión lambda** sobre las entidades del dominio, el código que escribirías sobre un array de
objetos: `filter`, `map`, `sort`, `page`, `include`, `groupBy`, y las escrituras `insert`, `update`, `delete`,
`bulkInsert`, `upsert`. Los pedidos de los clientes de un país, con el nombre del cliente y las líneas de cada pedido
con su producto, los más nuevos primero:

```typescript
Orders
  .filter(p => p.customer.country == country && p.orderDate >= since)
  .include(p => [p.customer.map(c => c.name), p.details.include(d => d.product.map(q => q.name))])
  .sort(p => desc(p.orderDate))
  .page(1, 10)
```

- **Simple.** Sin SQL en strings, sin una sintaxis nueva que aprender: las arrow functions de JavaScript o las lambdas
  de C# y Java, sobre el dominio. Las relaciones se siguen por su nombre (`p.customer.country`): el join se deduce del
  esquema. Un include trae una relación como un objeto anidado, con las propiedades que elijas.
- **Un lenguaje para cada lenguaje de cliente y cada transporte.** La consulta es un texto, y el mismo texto es el
  cuerpo de `POST /execute`, el argumento de `dgw execute`, la herramienta `orm_execute` de MCP, un mensaje por
  WebSocket, y `execute` en los [clientes](../clients/index.md) de Node.js, Java, C#, Python, Go y Rust. El IDE la
  completa mientras escribes, un agente de IA la escribe como una persona, y las
  [consultas tipadas](../usage/TypedQueries.md) la arman desde el modelo de cada lenguaje.
- **Segura.** Los valores viajan como variables, siempre como parámetros de la sentencia, nunca dentro de ella. El rol
  de quien llama decide a qué entidades, propiedades y filas llega la consulta.
- **Rápida.** Una consulta se compila una vez y se guarda; los filtros, joins, agrupaciones, ordenamientos y páginas
  corren en la base de datos; una relación es una consulta por nivel, nunca una por fila; una lectura grande va en
  streaming. Ver [Rendimiento](../Performance.md).
- **Entre bases de datos.** Una consulta puede leer entidades de varias fuentes, SQL y NoSQL: λORM la divide por
  fuente y une los resultados.

El lenguaje completo está en [Consultas](../queries/Query-Language.md):
[select](../queries/Select.md), [join](../queries/Join.md), [agrupación](../queries/Grouping.md),
[include](../queries/Include.md), [insert](../queries/Insert.md), [update](../queries/Update.md),
[delete](../queries/Delete.md), [entre fuentes](../queries/CrossSource.md) y los
[operadores y funciones](../queries/operatorsAndFunctions/OperatorsAndFunctions.md). Cómo se ve la misma consulta en
Prisma, SQLAlchemy, Entity Framework Core y Hasura: [Comparación](Comparison.md).

Sin ejecutar una consulta, λORM responde qué haría: `plan` (la sentencia de cada fuente), `model` (la forma de su
resultado), `parameters`, `constraints` y `metadata` ([Metadatos](../queries/Metadata.md)). A través del gateway son
métodos de la [API REST](Rest.md), de [WebSocket](WebSocket.md) y herramientas de [MCP](Mcp.md).

## El esquema {#schema}

Un esquema es un archivo YAML (o JSON), `lambdaORM.yaml`, en la carpeta de su workspace. Separa **qué** son los datos
de **dónde** se guardan:

| Sección | Qué dice | Ver |
| --- | --- | --- |
| `domain` | las entidades, sus propiedades, claves, índices, relaciones, restricciones y valores por defecto; los enums; las entidades abstractas y `extends` | [Definición](../schema/SchemaDefinition.md), [compuestas](../schema/SchemaDefinition-Composite.md) |
| `infrastructure.mappings` | cómo se llama cada entidad y propiedad en una base de datos (`Products` → `Products`, `price` → `UnitPrice`) | [Definición](../schema/SchemaDefinition.md) |
| `infrastructure.sources` | cada base de datos o API: su dialecto, su mapping y su conexión (normalmente una variable, `${NORTHWIND_DB}`) | [Motores](../schema/Engines.md), [variables](../schema/SchemaDefinition-EnvironmentVariables.md) |
| `infrastructure.stages` | qué fuentes guardan qué entidades: un stage para desarrollo, otro para producción, un lado de escritura y uno de lectura | [varios stages](../schema/SchemaExample-MultiplesStages.md), [varias fuentes](../schema/SchemaExample-StageMultiplesSources.md) |
| `infrastructure.views` | qué ve cada quien: entidades, propiedades, máscaras, y los **roles** de cada view (qué lee y escribe cada uno, qué filas) | [Views](../schema/Views.md), [Roles](../schema/Roles.md), [Contexto](../schema/Context.md) |
| `application` | proyectos con consultas con nombre, scripts, listeners, tareas y funciones | [Aplicación](../schema/SchemaDefinition-Application.md), [listeners](../schema/SchemaExample-Listener.md) |

El gateway toma los roles de las views tal como son: un usuario del gateway tiene, en cada esquema, un rol de una view
de λORM, y el gateway solo agrega las acciones que λORM no conoce (`script`, `transaction`, `stage.import`, `ddl`…).
Ver [Seguridad](Security.md#roles).

El esquema se edita en el IDE ([Administración](../ide/Administration.md)), con `dgw schema …`, o como archivo en su
workspace. Todo sobre él está en [Esquema](../schema/Schema.md).

## Los dialectos {#dialects}

Cada fuente de un esquema tiene un `dialect`, el valor de `dialect:` en su definición. λORM, con sus propios drivers en Rust, habla estos, por tipo:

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
| APIs | `Http` (REST), `Grpc` |

\* En desarrollo: ver [el estado de cada dialecto](../schema/Engines.md#dialects).

Las capacidades de los más usados:

| Dialecto | Fuente | Transacciones | Bloqueos | Joins en la base | Secuencias |
| --- | --- | --- | --- | --- | --- |
| `PostgreSQL` | PostgreSQL | sí | sí | sí | sí |
| `MySQL` | MySQL | sí | sí | sí | no |
| `MariaDB` | MariaDB | sí | sí | sí | sí |
| `SqlServer` | SQL Server | sí | sí | sí | sí |
| `Oracle` | Oracle (la imagen trae su cliente) | sí | sí | sí | sí |
| `SQLjs` | SQLite, un archivo en el workspace | sí | no | sí | no |
| `MongoDB` | MongoDB | no | no | no | no |
| `Http` | una API REST ([fuente API REST](../schema/HttpSource.md)) | no | no | no | no |
| `Grpc` | una API gRPC ([fuente API gRPC](../schema/GrpcSource.md)) | no | no | no | no |

La tabla es lo que `GET /sources` responde para cada fuente (`capabilities`), para que un cliente verifique una
operación antes de enviarla: un bloqueo pesimista sobre MongoDB falla con un mensaje claro en vez del error de la
fuente. Los detalles de cada motor (tipos, cadenas vacías, `upsert`, claves) están en [Motores](../schema/Engines.md).

Una consulta puede abarcar varias fuentes, incluso de dialectos distintos: λORM la divide por fuente y une los
resultados ([entre fuentes](../queries/CrossSource.md)).

## Qué hace λORM en el gateway {#in-the-gateway}

| Qué | Cómo se llega |
| --- | --- |
| consultas y escrituras | `POST /execute` (JSON, o NDJSON en streaming), `query.execute` por WebSocket, `orm_execute` en MCP, `execute` en los clientes, `dgw execute` |
| las consultas con nombre de los proyectos | `POST /queries/{name}`, `dgw query`, los repositorios de los clientes |
| scripts: varias consultas en una transacción | `POST /script` con `scripts.enabled` ([Script](../usage/Script.md)) |
| transacciones interactivas | `POST /transactions` con `transactions.enabled` ([Transacción](../usage/Transaction.md)) |
| procedimientos y funciones que el esquema declara | `POST /call/{name}` |
| el stage: exportar e importar sus datos | `/stages/{stage}/export`, `/stages/{stage}/import`, `dgw stage …` |
| los comandos: `push`, `pull`, `fetch`, `drop`, `introspect`, `incorporate`, `migrate`, `seed`, `test` | el IDE ([Administración](../ide/Administration.md)) y `dgw`, cada uno con una vista previa ([Sincronización](../schema/SchemaSynchronization.md)) |
| el código de un dominio para un cliente: Node, Java, Kotlin, C#, Python, Go, Rust | `dgw build -l <lenguaje>`, el IDE ([Consultas tipadas](../usage/TypedQueries.md)) |

## Consultas y Esquema, en esta wiki {#queries-and-schema}

Las secciones [Consultas](../queries/Query-Language.md) y [Esquema](../schema/Schema.md) describen el lenguaje y el
esquema de λORM. Algunos de sus ejemplos llaman a `orm.execute(query, data)`: a través del gateway, eso es `execute`
de un [cliente](../clients/index.md), `POST /execute` de la [API REST](Rest.md) o `dgw execute`, con la misma consulta
y los mismos datos.
