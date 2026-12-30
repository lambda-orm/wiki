# Consultas {#queries}

Una consulta es un texto del [lenguaje de consultas de λORM](../../queries/Query-Language.md)
(`Products.filter(p => p.price > minPrice)`), y sus datos son sus variables. El gateway la comprueba contra el esquema
y los permisos de la credencial, la planifica sobre las fuentes del stage y la ejecuta.

## execute {#execute}

| | |
| --- | --- |
| `execute(query)` | una consulta sin variables: su resultado como `JsonNode` |
| `execute(query, data, options)` | con sus variables y opciones (ambas pueden ser null): `JsonNode` |
| `execute(query, data, options, Product.class)` | su resultado decodificado en una clase (un array, `Product[].class`, para una lista) |
| `execute(query, data, options, new TypeReference<List<Product>>() {})` | su resultado decodificado en un tipo genérico |

`data` es un `Map`, un record, un POJO o un `JsonNode`: Jackson lo escribe como las variables de la consulta. El
resultado es lo que responde la consulta: las filas de una lectura (una lista, o un objeto con `first()`), las claves
de un `insert`, el número de filas de un `update` o un `delete`.

```java
record Product(String name, double price) {}

// a read into a list of records
List<Product> expensive = gw.execute(
	"Products.filter(p => p.price > minPrice).map(p => ({ name: p.name, price: p.price })).sort(p => desc(p.price))",
	Map.of("minPrice", 50), null, new TypeReference<List<Product>>() {});

// a read as JSON
JsonNode beverages = gw.execute("Categories.filter(p => p.name == name).include(p => p.products)",
	Map.of("name", "Beverages"), null);
System.out.println(beverages.get(0).get("products").size());

// a write: what it answers
JsonNode keys = gw.execute("Categories.insert()", Map.of("name", "Drinks", "description", "Soft drinks"), null);
JsonNode count = gw.execute("Products.update(p => ({ price: p.price * 1.1 })).filter(p => p.categoryId == id)",
	Map.of("id", 1), null);
```

Una lectura de λORM omite las propiedades cuyo valor es null, `""` o `[]`: mapea tus clases para que una propiedad que
falta sea null (Jackson lo hace por defecto), o pídelas con `includeNull` e `includeEmpty`.

## Cómo llegan las filas {#rows}

Desde la 0.12.0, con un gateway ≥ 9.50.0 y por `http(s)://`, las filas llegan en binario (`application/vnd.lambdaorm.rows`) y pasan
directo a sus clases: `execute`, las consultas con nombre, las transacciones y los streams. No hay nada que cambiar: los valores son los mismos que con JSON, y con un
gateway anterior, por WebSocket y por MCP es JSON.

Se leen mientras llegan. Para resultados grandes:

- Un objeto que está en varias filas (el cliente de sus pedidos) llega una vez. Un **record** es entonces el mismo objeto en todas; una
  clase que puede cambiar es uno por fila, salvo que `.sharedObjects()` diga que se pueden compartir.
- Las fechas de `java.time` no necesitan ningún módulo de Jackson. Un campo con su propio `@JsonDeserialize` funciona, pero es más lento.
- Para recorrer las filas sin guardarlas: [`readRows`](Streams.md#stream).

## Las opciones de una consulta {#options}

`QueryOptions` es un builder; null toma las opciones de la conexión.

| `new QueryOptions()` | |
| --- | --- |
| `.stage(stage)` | el stage donde corre la consulta (por defecto el de la conexión) |
| `.view(view)` | la vista del esquema que ve la consulta: un `view.role` de la credencial ([Conexión](Connection.md#stage-view)) |
| `.context(map)` | las claves del contexto que el esquema deja elegir a un cliente ([El contexto](../../data-gateway/Security.md#context)) (gateway ≥ 9.8) |
| `.chunkSize(n)` | las filas de cada sentencia de un include |
| `.maxRows(n)` | una consulta entre fuentes: las filas que puede traer para ordenar o agrupar en memoria ([Entre fuentes](../../queries/CrossSource.md)) |
| `.tryAllCan(true)` | una escritura prueba todas las restricciones y responde todas las que fallan, no solo la primera |
| `.includeNull(true)` | una lectura conserva las propiedades cuyo valor es null |
| `.includeEmpty(true)` | una lectura conserva las propiedades cuyo valor es `""` o `[]` (un include sin filas) |
| `.batchSize(n)` | solo para `stream`: las filas de cada lote, de 1 a 10 000 ([Streams](Streams.md)) |

```java
JsonNode rows = gw.execute("Orders.include(p => p.details).page(1, 50)", null,
	new QueryOptions().stage("reports").view("shop.auditor").includeNull(true));
```

## Lo que haría una consulta {#plan}

Sin ejecutarla, el gateway dice lo que una consulta necesita y lo que ejecutaría ([Metadatos](../../queries/Metadata.md)):

| | |
| --- | --- |
| `plan(query, options)` → `ObjectNode` | las sentencias que ejecutaría, en qué fuente y dialecto |
| `metadata(query)` → `ObjectNode` | lo que lee y devuelve |
| `model(query)` → `List<ObjectNode>` | las propiedades que devuelve, con sus tipos |
| `parameters(query)` → `List<ObjectNode>` | las variables que necesita, con sus tipos |
| `constraints(query)` → `ObjectNode` | las restricciones que comprueba una escritura |

```java
ObjectNode plan = gw.plan("Customers.filter(p => p.country == country).include(p => p.orders)", null);
System.out.println(plan.toPrettyString());          // the SELECT of each source, by its dialect
gw.parameters("Customers.filter(p => p.country == country)")
	.forEach(p -> System.out.println(p.get("name").asText() + ": " + p.get("type").asText()));   // country: string
```

## Consultas con nombre {#named}

Los proyectos de la aplicación de un esquema declaran consultas con nombre
([Proyectos](../../data-gateway/Admin.md#projects)): `[<namespace>.]<query>`, como `Northwind.customersOf`. Una
credencial ve las que su rol puede ejecutar.

| | |
| --- | --- |
| `queries()` → `List<NamedQuery>` | las consultas con nombre: `name`, `description`, `parameters`, `model`, `writes` |
| `query(name, data, options)` → `JsonNode` | ejecuta una por su nombre, con sus parámetros |
| `query(name, data, options, Customer[].class)` | lo mismo, decodificado en una clase |

```java
for (NamedQuery q : gw.queries()) System.out.println(q.name() + (q.writes() ? " (writes)" : ""));
Customer[] customers = gw.query("Northwind.customersOf", Map.of("country", "Argentina"), null, Customer[].class);
```

En MCP cada consulta con nombre es la herramienta `query_[<namespace>__]<query>` (el nombre de una herramienta no tiene
punto); el cliente la llama por ti. `queries()` funciona por REST, y por WebSocket y MCP con un gateway ≥ 9.6.
`POST /queries/{name}` ejecuta solo los elementos de `type: query`; un script de un proyecto se ejecuta desde un
script con `orm.executeQuery` ([Scripts](#scripts)).

## Procedimientos {#procedures}

`callProcedure(name, parameters, options)` llama a un procedimiento o una función de una base de datos que el esquema
declara (`domain.procedures`; el rol necesita la acción `call`). Responde `{ out, rows, value }`: sus parámetros de
salida, sus filas y el valor de una función. Por REST (`POST /call/{name}`), WebSocket (`procedure.call`) y MCP
(`orm_call`, gateway ≥ 9.6). Las opciones dan el stage y la vista.

```java
JsonNode result = gw.callProcedure("customerTotals", Map.of("customerId", "ALFKI"), null);
double total = result.path("out").path("total").asDouble();
JsonNode rows = result.path("rows");
```

## Scripts {#scripts}

`executeScript(script, data, options)` ejecuta un [script de λORM](../../usage/Script.md) en una transacción: se
escribe todo, o nada. Responde el valor de su última sentencia (`JsonNode`, o una clase con
`executeScript(script, data, options, type)`). El gateway necesita `scripts: { enabled: true }` y el rol la acción
`script`.

```java
// a script of λORM: its statements run in the gateway, in one transaction
String script = """
	orm.execute("Countries.insert().include(p => p.states)", country);
	orm.execute("Countries.updateAll(p => ({ name: name })).filter(p => p.iso3 == iso3)", { name: "Argentina!", iso3: country.iso3 });
	orm.execute("Countries.filter(p => p.iso3 == iso3).include(p => p.states)", { iso3: country.iso3 })
	""";
Country[] committed = gw.executeScript(script, Map.of("country", argentina), null, Country[].class);
```

En un script están `orm.execute(query, data)` y `orm.executeQuery(name, data, options)` (una consulta con nombre, o
un script de un proyecto una vez que pasan sus tests). Sus límites son los de la configuración del gateway
(`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`): `ScriptOptions` tiene `timeout(ms)` y
`maxIterations(n)`, además de todas las opciones de `QueryOptions`, pero el gateway mantiene sus propios límites. Un
script que lanza (`throw { status: 422, message: "…" }`) es una `GatewayException` con ese status, y no queda nada de
él. Más en [Transacciones](Transactions.md).

## El esquema {#schema}

`gw.schema()` lee el esquema tal como lo cargó el gateway, con lo que la credencial puede ver. Un nombre que no existe
es `NOT_FOUND`.

| `gw.schema()` | |
| --- | --- |
| `.get()` | el esquema completo |
| `.version()` | su versión (`VersionInfo`) |
| `.domain()` | el dominio: entidades y enums |
| `.entities()`, `.entities(view)` | las entidades del dominio; las del dominio de una vista (gateway ≥ 9.5): las que tiene, con las propiedades que muestra |
| `.entity(name)` | una entidad |
| `.enums()`, `.enumOf(name)` | los enums, un enum |
| `.sources()`, `.source(name)` | las fuentes (`Source`: `name`, `dialect`, `mapping`, `capabilities`, `entities`) |
| `.mappings()`, `.mapping(name)`, `.entityMapping(mapping, entity)` | los mappings, un mapping, una entidad de un mapping |
| `.stages()`, `.stage(name)` | los stages, un stage |
| `.views()` | las vistas que puede usar la credencial |
| `.typings()` | las declaraciones TypeScript del dominio (REST; WebSocket y MCP con un gateway ≥ 9.6) |
| `.search(text)` → `DomainSearch` | las entidades, propiedades y relaciones cuyo nombre contiene el texto, como líneas compactas (`matches`, `more`, `hint`, `didYouMean`) |
| `.describe(List.of(…))` → `DescribedEntities` | algunas entidades, dos líneas cada una; los nombres que no existen aparte, con los más cercanos |

`search` y `describe` son para esquemas grandes: un agente, o una herramienta, lee lo que necesita sin el dominio
entero.

```java
for (Source s : gw.schema().sources()) {
	System.out.println(s.name() + " " + s.dialect() + (s.capabilities() != null && s.capabilities().transactions() ? " (transactions)" : ""));
}
gw.schema().search("customer").matches().forEach(System.out::println);
```

`Source.capabilities()` (gateway ≥ 9.6) dice lo que puede hacer la fuente: `transactions`, `locks`, `joins`,
`sequences`.

## Los stages {#stages}

`gw.stage()` trabaja sobre los datos de un stage (el rol necesita las acciones de cada uno):

| `gw.stage()` | |
| --- | --- |
| `.exists(stage)` | si el stage tiene sus tablas |
| `.export(stage)` → `ObjectNode` | los datos del stage (el `SchemaData` de λORM) |
| `.importData(stage, data)` | carga datos, como los da `export`, en el stage |

```java
ObjectNode data = gw.stage().export("default");
gw.stage().importData("test", data);
```

Crear las tablas de un stage (`push`), borrarlas y los demás comandos son del [cliente de administración](Admin.md).

## El gateway {#gateway}

| | |
| --- | --- |
| `gw.general().version()` | la versión del gateway (`VersionInfo`) |
| `gw.general().health()` | si está levantado (`Health`: `message`, `time`, `uptime`) |
| `gw.general().ping()` | que responde, sin comprobar el esquema (`Pong`); en MCP, el `ping` propio de MCP |
| `gw.general().schemas()` | los esquemas del gateway y su estado (`SchemaState`: `path`, `status`, `since`, `restarts`, `error`), en una conexión a su raíz (una URL sin esquema); REST y WebSocket |
| `gw.whoami()` | la credencial: `name`, `permissions`, `schema`, `scripts`, y el resto en `other()` (la vista y el stage elegidos, los que puede elegir, lo que su rol lee y escribe por entidad); REST, y WebSocket y MCP con un gateway ≥ 9.6 |

```java
try (GatewayClient root = GatewayClient.connect("http://localhost:8080", options)) {
	root.general().schemas().forEach(s -> System.out.println(s.path() + " " + s.status()));
}
Whoami me = gw.whoami();
System.out.println(me.name() + " " + me.permissions() + " " + me.other().get("view"));
```

## Todavía no disponible {#not-yet}

El cliente tiene estas operaciones, pero el gateway les responde `501` (una `GatewayException` con `status()`
501):

- `executeQueued(query, topic, data, chunk, options)`: una consulta encolada para ejecutarse en segundo plano.
- `approval(id)` y `GatewayClient.isApprovalPending(result)`: una escritura que espera a que una persona la apruebe.
