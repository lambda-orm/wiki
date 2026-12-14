# λORM {#orm}

λORM es el motor dentro del Data Gateway. Lee el esquema de cada workspace (`lambdaORM.yaml`), convierte cada consulta
al lenguaje de cada fuente (SQL, un pipeline de MongoDB, llamadas a una API), la ejecuta y une los resultados. Está
escrito en Rust y viene en el gateway: la imagen [`flaviorita/data-gateway`](https://hub.docker.com/r/flaviorita/data-gateway)
tiene un binario, `data-gateway`, con λORM adentro. No hay nada más que instalar.

```text
  una consulta (texto)      el esquema (lambdaORM.yaml)              las fuentes del stage
  Orders.filter(…)   ──►   parsear · validar contra el dominio ──►   PostgreSQL · MySQL · MongoDB · …
  .include(…)              · aplicar el rol de la view             una sentencia por fuente y nivel
                           · plan por fuente · caché               │
                                                                   ▼
                     ◄──  un árbol JSON (o NDJSON, en streaming) ◄── unir los resultados
```

## El lenguaje de consultas {#query-language}

Una consulta es una **expresión lambda** sobre las entidades del dominio, el código que escribirías sobre un arreglo de
objetos: `filter`, `map`, `sort`, `page`, `include`, `groupBy`, y las escrituras `insert`, `update`, `delete`,
`bulkInsert`, `upsert`. Las relaciones se siguen por su nombre (`p.customer.name`): el join se deduce del esquema. Los
valores viajan como variables, siempre como parámetros de la sentencia.

```typescript
Products
  .filter(p => p.price > minPrice && p.category.name == category)
  .map(p => ({ name: p.name, price: p.price }))
  .sort(p => desc(p.price))
  .page(1, 10)
```

La misma consulta es el texto de `POST /execute`, de `dgw execute`, de `orm_execute` en MCP, de `execute` en cada
cliente, y la consulta que el IDE autocompleta mientras escribes. Todo el lenguaje está en
[Consultas](../queries/Query-Language.md): [select](../queries/Select.md), [join](../queries/Join.md),
[agrupación](../queries/Grouping.md), [include](../queries/Include.md), [insert](../queries/Insert.md),
[update](../queries/Update.md), [delete](../queries/Delete.md), [entre fuentes](../queries/CrossSource.md) y los
[operadores y funciones](../queries/operatorsAndFunctions/OperatorsAndFunctions.md).

Sin ejecutar una consulta, λORM responde qué haría: `plan` (la sentencia de cada fuente), `model` (la forma de su
resultado), `parameters`, `constraints` y `metadata` ([Metadatos](../queries/Metadata.md)). En el gateway son métodos de
la [API REST](Rest.md), de [WebSocket](WebSocket.md) y herramientas de [MCP](Mcp.md).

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

Cada fuente de un esquema tiene un `dialect`. El λORM del gateway, con sus propios drivers en Rust, ejecuta estos:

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
esquema de λORM, los mismos a través del gateway. Algunos de sus ejemplos vienen de la época de la librería de Node y
llaman a `orm.execute(query, data)`: a través del gateway, eso es `execute` de un [cliente](../clients/index.md),
`POST /execute` de la [API REST](Rest.md) o `dgw execute`, con la misma consulta y los mismos datos. Un comando como
`lambdaorm push` es `dgw push` o **push** en el IDE.

## La librería de Node y su CLI están deprecadas {#deprecated}

λORM empezó como una librería de Node, [`@lambdaorm/lib`](https://www.npmjs.com/package/@lambdaorm/lib), con una línea
de comandos, [`@lambdaorm/cli`](https://www.npmjs.com/package/@lambdaorm/cli) (el comando `lambdaorm`). Ambas están
**deprecadas**, y el gateway construido sobre ellas, `flaviorita/data-gateway-node`, está archivado. λORM sigue en
Rust, dentro del gateway:

| Antes (Node) | Ahora |
| --- | --- |
| `orm.execute(query, data)` en tu proceso | `execute(query, data)` de un [cliente](../clients/index.md) del gateway, en Node.js, Java, C#, Python, Go o Rust |
| `lambdaorm execute`, `lambdaorm push`, `pull`, `import`, `export`… | [`dgw`](../clients/cli/index.md) (`dgw execute`, `dgw push`…), o el IDE |
| `lambdaorm build` (el modelo y los repositorios en TypeScript) | `dgw build -l node` (y `java`, `kotlin`, `csharp`, `python`, `go`, `rust`) |
| `flaviorita/data-gateway-node` | `flaviorita/data-gateway` ([Node y Rust](Rust.md)) |

Los esquemas (`lambdaORM.yaml`) y las consultas no cambian.
