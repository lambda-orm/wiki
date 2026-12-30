# Queries {#queries}

A query is a text of the [query language of λORM](../../queries/Query-Language.md)
(`Products.filter(p => p.price > minPrice)`), and its data are its variables. The gateway checks it against the
schema and the permissions of the credential, plans it on the sources of the stage and runs it.

## execute {#execute}

| | |
| --- | --- |
| `execute(query)` | a query without variables: its result as `JsonNode` |
| `execute(query, data, options)` | with its variables and options (both may be null): `JsonNode` |
| `execute(query, data, options, Product.class)` | its result decoded into a class (an array, `Product[].class`, for a list) |
| `execute(query, data, options, new TypeReference<List<Product>>() {})` | its result decoded into a generic type |

`data` is a `Map`, a record, a POJO or a `JsonNode`: Jackson writes it as the variables of the query. The result is
what the query answers: the rows of a read (a list, or one object with `first()`), the keys of an `insert`, the number
of rows of an `update` or a `delete`.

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

A read of λORM leaves out the properties whose value is null, `""` or `[]`: map your classes so that a missing
property is null (Jackson does it by default), or ask for them with `includeNull` and `includeEmpty`.

## How the rows arrive {#rows}

Since 0.12.0, with a gateway ≥ 9.50.0 and over `http(s)://`, the rows come in binary (`application/vnd.lambdaorm.rows`) and go straight
into your classes: `execute`, the named queries, the transactions and the streams. There is nothing to change: the values are the same as with JSON, and with an
older gateway, over WebSocket and over MCP it is JSON.

They are read while they arrive. For large results:

- An object that is in several rows (the customer of its orders) comes once. A **record** is then the same object in all of them; a
  class that can change is one for each row, unless `.sharedObjects()` says they can be shared.
- The dates of `java.time` need no module of Jackson. A field with its own `@JsonDeserialize` works, but it is slower.
- To go through the rows without keeping them: [`readRows`](Streams.md#stream).

## The options of a query {#options}

`QueryOptions` is a builder; null takes the options of the connection.

| `new QueryOptions()` | |
| --- | --- |
| `.stage(stage)` | the stage the query runs on (by default the one of the connection) |
| `.view(view)` | the view of the schema the query sees: a `view.role` of the credential ([Connection](Connection.md#stage-view)) |
| `.context(map)` | the keys of the context the schema lets a client choose ([The context](../../data-gateway/Security.md#context)) (gateway ≥ 9.8) |
| `.chunkSize(n)` | the rows of each sentence of an include |
| `.maxRows(n)` | a query across sources: the rows it can bring to sort or group in memory ([Cross source](../../queries/CrossSource.md)) |
| `.tryAllCan(true)` | a write tries every constraint and answers all that fail, not only the first |
| `.includeNull(true)` | a read keeps the properties whose value is null |
| `.includeEmpty(true)` | a read keeps the properties whose value is `""` or `[]` (an include without rows) |
| `.batchSize(n)` | only for `stream`: the rows of each batch, 1 to 10 000 ([Streams](Streams.md)) |

```java
JsonNode rows = gw.execute("Orders.include(p => p.details).page(1, 50)", null,
	new QueryOptions().stage("reports").view("shop.auditor").includeNull(true));
```

## What a query would do {#plan}

Without running it, the gateway says what a query needs and what it would run
([Metadata](../../queries/Metadata.md)):

| | |
| --- | --- |
| `plan(query, options)` → `ObjectNode` | the sentences it would run, on which source and dialect |
| `metadata(query)` → `ObjectNode` | what it reads and returns |
| `model(query)` → `List<ObjectNode>` | the properties it returns, with their types |
| `parameters(query)` → `List<ObjectNode>` | the variables it needs, with their types |
| `constraints(query)` → `ObjectNode` | the constraints a write checks |

```java
ObjectNode plan = gw.plan("Customers.filter(p => p.country == country).include(p => p.orders)", null);
System.out.println(plan.toPrettyString());          // the SELECT of each source, by its dialect
gw.parameters("Customers.filter(p => p.country == country)")
	.forEach(p -> System.out.println(p.get("name").asText() + ": " + p.get("type").asText()));   // country: string
```

## Named queries {#named}

The projects of the application of a schema declare queries by name
([Projects](../../data-gateway/Admin.md#projects)): `[<namespace>.]<query>`, as `Northwind.customersOf`. A credential
sees those its role may run.

| | |
| --- | --- |
| `queries()` → `List<NamedQuery>` | the named queries: `name`, `description`, `parameters`, `model`, `writes` |
| `query(name, data, options)` → `JsonNode` | runs one by its name, with its parameters |
| `query(name, data, options, Customer[].class)` | the same, decoded into a class |

```java
for (NamedQuery q : gw.queries()) System.out.println(q.name() + (q.writes() ? " (writes)" : ""));
Customer[] customers = gw.query("Northwind.customersOf", Map.of("country", "Argentina"), null, Customer[].class);
```

On MCP each named query is the tool `query_[<namespace>__]<query>` (a tool name has no dot); the client calls it for
you. `queries()` works over REST, and over WebSocket and MCP with a gateway ≥ 9.6. `POST /queries/{name}` runs only the
elements of `type: query`; a script of a project is run from a script with `orm.executeQuery` ([Scripts](#scripts)).

## Procedures {#procedures}

`callProcedure(name, parameters, options)` calls a procedure or a function of a database that the schema declares
(`domain.procedures`; the role needs the action `call`). It answers `{ out, rows, value }`: its out parameters, its
rows and the value of a function. Over REST (`POST /call/{name}`), WebSocket (`procedure.call`) and MCP (`orm_call`,
gateway ≥ 9.6). The options give the stage and the view.

```java
JsonNode result = gw.callProcedure("customerTotals", Map.of("customerId", "ALFKI"), null);
double total = result.path("out").path("total").asDouble();
JsonNode rows = result.path("rows");
```

## Scripts {#scripts}

`executeScript(script, data, options)` runs a [script of λORM](../../usage/Script.md) in one transaction: all of it is
written, or none. It answers the value of its last statement (`JsonNode`, or a class with
`executeScript(script, data, options, type)`). The gateway needs `scripts: { enabled: true }` and the role the action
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

In a script there are `orm.execute(query, data)` and `orm.executeQuery(name, data, options)` (a named query, or a
script of a project once its tests pass). Its limits are those of the configuration of the gateway
(`scripts: { maxLength: 20000, timeoutMs: 30000, maxIterations: 100000 }`): `ScriptOptions` has `timeout(ms)` and
`maxIterations(n)`, plus every option of `QueryOptions`, but the gateway keeps its own limits. A script that throws
(`throw { status: 422, message: "…" }`) is a `GatewayException` with that status, and nothing of it stays.
More on [Transactions](Transactions.md).

## The schema {#schema}

`gw.schema()` reads the schema as the gateway loaded it, with what the credential may see. A name that doesn't exist
is `NOT_FOUND`.

| `gw.schema()` | |
| --- | --- |
| `.get()` | the whole schema |
| `.version()` | its version (`VersionInfo`) |
| `.domain()` | the domain: entities and enums |
| `.entities()`, `.entities(view)` | the entities of the domain; of the domain of a view (gateway ≥ 9.5): those it has, with the properties it shows |
| `.entity(name)` | one entity |
| `.enums()`, `.enumOf(name)` | the enums, one enum |
| `.sources()`, `.source(name)` | the sources (`Source`: `name`, `dialect`, `mapping`, `capabilities`, `entities`) |
| `.mappings()`, `.mapping(name)`, `.entityMapping(mapping, entity)` | the mappings, one mapping, an entity of a mapping |
| `.stages()`, `.stage(name)` | the stages, one stage |
| `.views()` | the views the credential can use |
| `.typings()` | the declarations of TypeScript of the domain (REST; WebSocket and MCP with a gateway ≥ 9.6) |
| `.search(text)` → `DomainSearch` | the entities, properties and relations whose name contains the text, as compact lines (`matches`, `more`, `hint`, `didYouMean`) |
| `.describe(List.of(…))` → `DescribedEntities` | some entities, two lines each; the names that don't exist apart, with the closest ones |

`search` and `describe` are for large schemas: an agent, or a tool, reads what it needs without the whole domain.

```java
for (Source s : gw.schema().sources()) {
	System.out.println(s.name() + " " + s.dialect() + (s.capabilities() != null && s.capabilities().transactions() ? " (transactions)" : ""));
}
gw.schema().search("customer").matches().forEach(System.out::println);
```

`Source.capabilities()` (gateway ≥ 9.6) says what the source can do: `transactions`, `locks`, `joins`, `sequences`.

## The stages {#stages}

`gw.stage()` works on the data of a stage (the role needs the actions of each one):

| `gw.stage()` | |
| --- | --- |
| `.exists(stage)` | whether the stage has its tables |
| `.export(stage)` → `ObjectNode` | the data of the stage (the `SchemaData` of λORM) |
| `.importData(stage, data)` | loads data, as `export` gives it, into the stage |

```java
ObjectNode data = gw.stage().export("default");
gw.stage().importData("test", data);
```

Creating the tables of a stage (`push`), dropping them and the other commands are of the [admin client](Admin.md).

## The gateway {#gateway}

| | |
| --- | --- |
| `gw.general().version()` | the version of the gateway (`VersionInfo`) |
| `gw.general().health()` | whether it is up (`Health`: `message`, `time`, `uptime`) |
| `gw.general().ping()` | that it answers, without checking the schema (`Pong`); on MCP, MCP's own `ping` |
| `gw.general().schemas()` | the schemas of the gateway and their state (`SchemaState`: `path`, `status`, `since`, `restarts`, `error`), on a connection to its root (a URL without a schema); REST and WebSocket |
| `gw.whoami()` | the credential: `name`, `permissions`, `schema`, `scripts`, and the rest in `other()` (the view and stage chosen, those it may choose, what its role reads and writes by entity); REST, and WebSocket and MCP with a gateway ≥ 9.6 |

```java
try (GatewayClient root = GatewayClient.connect("http://localhost:8080", options)) {
	root.general().schemas().forEach(s -> System.out.println(s.path() + " " + s.status()));
}
Whoami me = gw.whoami();
System.out.println(me.name() + " " + me.permissions() + " " + me.other().get("view"));
```

## Not available yet {#not-yet}

The client has these operations, but the gateway answers `501` to them (a `GatewayException` with `status()`
501):

- `executeQueued(query, topic, data, chunk, options)`: a query queued to run in the background.
- `approval(id)` and `GatewayClient.isApprovalPending(result)`: a write that waits for a person to approve it.
