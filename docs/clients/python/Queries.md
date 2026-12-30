# Queries {#queries}

A query is the text of a [λORM expression](../../queries/Query-Language.md) with its variables in `data`. The gateway
runs it with the permissions of the credential, on the stage and the view the options say.

## Execute {#execute}

```python
gw.execute(query: str, data=None, options=None, *, factory=None) -> Any
```

`data` is anything JSON takes, and also dataclasses (by their `to_json()` when they have one, or `asdict`), enums (their
value), dates and times (ISO 8601), decimals, UUIDs, sets and tuples (lists) and bytes (base64). The result is what the
gateway answers as JSON: `list`, `dict`, numbers, strings.

```python
# a read: its rows, dicts
products = gw.execute("Products.filter(p => p.categoryId == categoryId).sort(p => p.name)", {"categoryId": 1})

# a write: what λORM answers (an insert, the keys it generated; an update or a delete, the rows)
created = gw.execute("Categories.insert()", {"name": "Drinks", "description": "soft drinks"})
print(created["id"])
```

`factory=` makes a value of the program of each row (or of the result itself when it is not a list): a dataclass, a
`from_json` of the model of `dgw build`.

```python
from dataclasses import dataclass

@dataclass
class Total:
    country: str
    states: int

totals = gw.execute("States.map(p => { country: p.country.name, states: count(p.id) })",
                    factory=lambda row: Total(**row))
```

The query language, its clauses and its functions are in [Queries](../../queries/Query-Language.md):
[select](../../queries/Select.md), [include](../../queries/Include.md), [grouping](../../queries/Grouping.md),
[insert](../../queries/Insert.md), [update](../../queries/Update.md), [delete](../../queries/Delete.md).

## The options of a query {#options}

`options` is a `QueryOptions` (a dataclass), a `ScriptOptions`, or a `dict` with the names of the gateway
(`{"stage": "test", "batchSize": 500}`). Empty values are the defaults of the gateway.

| `QueryOptions` | |
| --- | --- |
| `stage` | the stage the query runs on (the `stage` of the connection fills it when empty) |
| `view` | the view of the schema the query sees: a `view.role` ([the role and the stage](../../data-gateway/Security.md#choice)) |
| `context` | a `dict`: the context the defaults and the constraints read (only the keys the schema lets the client choose: [context](../../data-gateway/Security.md#context)) |
| `include_null`, `include_empty` | a read keeps the properties whose value is `None`, or `""` and `[]` (by default it leaves them out) |
| `chunk_size` | the rows of each sentence of an include |
| `try_all_can` | tries every constraint and answers all that fail |
| `max_rows` | a query across sources: the rows it can bring to sort or group in memory |
| `batch_size` | only for a [read in streaming](Streams.md): the rows of each batch |

```python
from lambdaorm_gateway import QueryOptions

options = QueryOptions(stage="test", view="shop.seller", context={"region": "EU"}, include_null=True)
customers = gw.execute("Customers.filter(p => p.country == country)", {"country": "Germany"}, options)
```

## What a query would do {#plan}

These operations don't run the query:

| | Answers |
| --- | --- |
| `plan(query, options)` | `dict`: the sentences it would run, on which source and dialect |
| `metadata(query)` | `dict`: what it reads and returns |
| `model(query)` | `list`: the properties it returns, with their types |
| `parameters(query)` | `list`: the variables it needs, with their types |
| `constraints(query)` | `dict`: the constraints a write checks |

```python
plan = gw.plan("Orders.include(p => p.details).filter(p => p.id == id)")
for p in gw.parameters("Products.filter(p => p.price > minPrice)"):
    print(p["name"], p["type"])
```

More in [Metadata](../../queries/Metadata.md).

## Named queries {#named}

The projects of a schema can declare queries with a name ([the application](../../schema/SchemaDefinition-Application.md)).
A program runs them by their full name, `<project>.<query>`, with their parameters, without knowing their text:

```python
for q in gw.queries():
    print(q["name"], [p["name"] for p in q.get("parameters", [])], q.get("writes"))

beverages = gw.query("Northwind.categoryByName", {"name": "Beverages"})
```

| | |
| --- | --- |
| `queries()` | the ones the credential can use, each with `name`, `description`, `parameters`, `model` and `writes` (never its text) |
| `query(name, data, options, factory=)` | runs one by its name: `POST /queries/{name}` on REST, the tool `query_[<namespace>__]<query>` on MCP |

The gateway runs by name only the elements of `type: query`; a script of a project is called from a script with
`orm.executeQuery` ([Script](../../usage/Script.md#a-script-with-a-name-in-a-project)). Named queries on each
transport: [REST](../../data-gateway/Rest.md#named-queries), [MCP](../../data-gateway/Mcp.md#named-queries).

## Procedures {#procedures}

```python
gw.call_procedure(name: str, parameters=None, options=None) -> dict
```

Calls a procedure or a function of a database that the schema declares (`domain.procedures`; the role needs the action
`call`). `parameters` go by their names (a `dict`) or in their order (a `list`). It answers
`{ out, outList, rows, value }`: the output parameters, the rows it returned, the value of a function. Over REST it is
`POST /call/{name}`, over WebSocket `procedure.call`, over MCP the tool `orm_call` (gateway ≥ 9.6).

```python
result = gw.call_procedure("Totals", {"year": 1997})   # a procedure the schema declares
for row in result.get("rows") or []:
    print(row)
```

## Scripts {#scripts}

```python
gw.execute_script(script: str, data=None, options=None, *, factory=None) -> Any
```

A script of λORM runs in the gateway in one transaction: all its writes, or none. Its value is the one of its last
statement. The gateway needs `scripts.enabled` in its configuration ([Script](../../usage/Script.md)).

```python
categories = gw.execute_script(
    """
    orm.execute("Categories.insert()", category);
    orm.execute("Categories.filter(p => p.name == name)", { name: category.name })
    """,
    {"category": {"name": "Drinks", "description": "soft drinks"}},
)
```

In the gateway a script calls only `orm.execute(query, data)` and `orm.executeQuery(name, data, options)`, and its
limits are those of the configuration (`scripts: { maxLength, timeoutMs, maxIterations }`): the `timeout` and
`max_iterations` of `ScriptOptions` (a `QueryOptions` with those two more) are not taken. To write several things with
your own code between them, use an [interactive transaction](Transactions.md).

## The schema {#schema}

`gw.schema` reads the schema as the gateway loaded it, filtered by what the credential sees. A name that doesn't
exist raises the code `NOT_FOUND`.

| `gw.schema` | Answers |
| --- | --- |
| `get()` | the whole schema |
| `version()` | `{ version }` of the schema |
| `domain()` | the entities and the enums |
| `entities()`, `entity(name)` | the entities, or one |
| `enums()`, `enum(name)` | the enums, or one |
| `sources()`, `source(name)` | the sources (`name`, `dialect`), or one |
| `mappings()`, `mapping(name)`, `entity_mapping(mapping, entity)` | the mappings, one, or an entity of one |
| `stages()`, `stage(name)` | the stages, or one |
| `views()` | the views the credential can use |
| `search(text)` | the entities, properties and relations whose name contains the text, a line each (`matches`; `more` beyond 40, `didYouMean` when nothing matches) |
| `describe([entities])` | two lines per entity, and the names that don't exist with the closest ones (`notFound`) |
| `typings()` | the declarations of TypeScript of the domain, as text |

```python
for line in gw.schema.search("price")["matches"]:
    print(line)
print(gw.schema.describe(["Products", "Categories"]))
```

## The stages {#stages}

`gw.stage` reads and loads the data of a stage, as the `SchemaData` of λORM:

| `gw.stage` | |
| --- | --- |
| `exists(stage)` | `bool`: whether the stage has its tables |
| `export(stage)` | the data of the stage |
| `import_(stage, data)` | loads data (as `export` gives it) into the stage (`import` is a word of Python) |

```python
data = gw.stage.export("default")
gw.stage.import_("test", data)
```

The structure of the stage (push, pull, drop…) is a command of the [admin client](Admin.md#commands).

## The gateway and the credential {#gateway}

| | Answers |
| --- | --- |
| `general.version()` | `{ version }` of the gateway |
| `general.health()` | whether it is up |
| `general.ping()` | `{ message: "pong", time }`: it answers, without checking the schema (on MCP, MCP's own `ping`) |
| `general.schemas()` | the schemas and their state, on a connection to the [root](Connection.md#root) |
| `whoami()` | `{ name, permissions, schema, scripts, … }`: the credential and what it can do |

```python
me = gw.whoami()
print(me["name"], me["permissions"])
```

## Approvals {#approvals}

A write the gateway holds until a person approves it answers at once with a pending approval
([approvals](../../data-gateway/Security.md#approvals)). `is_approval_pending(result)` gives it (or `None`), and
`approval(id)` its state now (`pending`, `approved`, `done` with its `result`, `failed`, `rejected` with its `reason`,
`expired`). The approvals are not available yet: the gateway answers them with 501.

```python
from lambdaorm_gateway import is_approval_pending

result = gw.execute("Orders.delete()", {"id": 10248})
pending = is_approval_pending(result)
if pending:
    print(gw.approval(pending["approval"])["status"])
```
